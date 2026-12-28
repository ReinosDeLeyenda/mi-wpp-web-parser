import http.client
import ipaddress
import json
import logging
import os
import re
import socket
import ssl
import urllib.request
from contextlib import closing
from copy import deepcopy
from datetime import datetime, timezone
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from paths import STATE_DIR
from routers.private_data import WRITE_LOCK, read_json, save_json

notifications_router = APIRouter()
CFG_FILE = STATE_DIR / "data/notifications.json"
UPLOADERS_FILE = STATE_DIR / "data/sniff_uploaders.json"

DEFAULT_CFG = {
    "events": {
        "on_upload": False,
        "auto_parse_on_upload": False,
        "on_parse_start": False,
        "on_parse_done": False,
        "on_parse_error": False,
        "on_cleanup": False
    },
    "telegram": {
        "enabled": False,
        "bot_token": "",
        "chat_id": ""
    },
    "discord": {
        "enabled": False,
        "webhook_url": "",
        "username": "WPP Web Parser"
    },
    "custom": {
        "enabled": False,
        "url": "",
        "method": "POST",
        "headers_json": "{\"Content-Type\": \"application/json\"}",
        "payload_template": "{\"event\": \"{event}\", \"title\": \"{title}\", \"message\": \"{message}\", \"timestamp\": \"{timestamp}\"}"
    }
}

MASK = "********"
PRIVATE_FIELDS = {
    ("telegram", "bot_token"), ("telegram", "chat_id"), ("discord", "webhook_url"),
    ("custom", "url"), ("custom", "headers_json"), ("custom", "payload_template"),
}


def record_sniff_uploader(rel_path: str, uploader: str):
    if not rel_path:
        return
    try:
        with WRITE_LOCK:
            data = read_json(UPLOADERS_FILE, {})
            data[rel_path.replace("\\", "/")] = uploader or "Anonymous"
            save_json(UPLOADERS_FILE, data)
    except (OSError, ValueError):
        logging.warning("Unable to update uploader metadata.")


def get_sniff_uploader(rel_path: str) -> str:
    try:
        data = read_json(UPLOADERS_FILE, {})
        name = rel_path.replace("\\", "/")
        return data.get(name) or data.get(name.split(" -> ", 1)[0]) or "Local"
    except (OSError, ValueError):
        logging.warning("Unable to read uploader metadata.")
        return "Local"


def _merged(cfg, overrides, *, redacted=False):
    for section, fields in overrides.items():
        if section not in DEFAULT_CFG or not isinstance(fields, dict):
            raise ValueError("Unsupported notification section.")
        for key, value in fields.items():
            if key not in cfg[section] or type(value) is not type(DEFAULT_CFG[section][key]):
                raise ValueError("Invalid notification field.")
            if redacted and (section, key) in PRIVATE_FIELDS and value == MASK:
                continue
            cfg[section][key] = value
    return cfg


def load_notif_config(*, strict=False):
    try:
        return _merged(deepcopy(DEFAULT_CFG), read_json(CFG_FILE, {}))
    except (OSError, ValueError):
        if strict:
            raise HTTPException(500, "Check the saved notification configuration.") from None
        logging.warning("Notifications disabled. Check the saved notification configuration.")
        return deepcopy(DEFAULT_CFG)


def _redact(config):
    result = deepcopy(config)
    for section, key in PRIVATE_FIELDS:
        if result[section][key] and result[section][key] != DEFAULT_CFG[section][key]:
            result[section][key] = MASK
    return result


def _send(req, address=None):
    # Use the exact validated address with the original TLS hostname and never follow redirects.
    parts = urlsplit(req.full_url)
    with closing(http.client.HTTPSConnection(parts.hostname, parts.port or 443, timeout=10)) as conn:
        if address:
            raw = socket.create_connection((address, conn.port), timeout=10)
            try:
                conn.sock = ssl.create_default_context().wrap_socket(raw, server_hostname=parts.hostname)
            except Exception:
                raw.close()
                raise
        conn.request(req.get_method(), req.selector, body=req.data, headers=dict(req.header_items()))
        with conn.getresponse() as response:
            if not 200 <= response.status < 300:
                raise ValueError("Provider rejected the notification.")
            return response.status


def _send_telegram(tg: dict, title: str, message: str):
    token = tg["bot_token"].strip()
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token) or not tg["chat_id"].strip():
        raise ValueError("Invalid Telegram configuration.")
    body = json.dumps({"chat_id": tg["chat_id"], "text": f"{title}\n\n{message}"[:4096]}).encode()
    return _send(urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=body,
                                        headers={"Content-Type": "application/json"}))


def _send_discord(dc: dict, title: str, message: str, fields=None, color=5814783):
    url = dc["webhook_url"].strip()
    parts = urlsplit(url)
    if (parts.scheme != "https" or parts.netloc not in {"discord.com", "discordapp.com",
            "canary.discord.com", "ptb.discord.com"} or not parts.path.startswith("/api/webhooks/")):
        raise ValueError("Invalid Discord webhook.")
    embed = {"title": title[:256], "description": message[:4096], "color": color,
             "timestamp": datetime.now(timezone.utc).isoformat()}
    if fields:
        embed["fields"] = fields
    body = json.dumps({"username": dc["username"].strip() or "WPP Web Parser", "embeds": [embed],
                       "allowed_mentions": {"parse": []}}).encode()
    return _send(urllib.request.Request(url, data=body, headers={"Content-Type": "application/json",
                                                                "User-Agent": "WPP-Parser/1.0"}))


def _check_custom_host(url):
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.hostname or parts.username is not None:
        raise ValueError("Custom webhooks require an HTTPS URL.")
    allowed = {h.strip().lower() for h in os.getenv("WPP_WEBHOOK_HOSTS", "").split(",") if h.strip()}
    if allowed:
        if parts.hostname not in allowed:
            raise ValueError("Custom webhook host is not allowed.")
    else:
        addresses = [ipaddress.ip_address(entry[4][0]) for entry in
                     socket.getaddrinfo(parts.hostname, parts.port or 443, type=socket.SOCK_STREAM)]
        if not addresses or any(not ip.is_global or ip.is_multicast or ip.is_reserved for ip in addresses):
            raise ValueError("Configure the permitted private webhook host on the server.")
        return str(addresses[0])


def _send_custom(cu: dict, event_key: str, title: str, message: str):
    url = cu["url"].strip()
    address = _check_custom_host(url)
    method = cu["method"].upper()
    if method not in {"GET", "POST", "PUT"}:
        raise ValueError("Unsupported HTTP method.")
    headers = json.loads(cu["headers_json"] or "{}")
    if not isinstance(headers, dict) or any(
        key.lower() in {"host", "content-length", "transfer-encoding", "connection"} or not isinstance(value, str)
        or not re.fullmatch(r"[A-Za-z0-9_-]+", key) or "\r" in value or "\n" in value
        for key, value in headers.items()
    ):
        raise ValueError("Invalid webhook headers.")
    headers = {k.title(): v for k, v in headers.items()}
    headers.setdefault("Content-Type", "application/json")
    values = {"event": event_key, "title": title, "message": message,
              "timestamp": datetime.now(timezone.utc).isoformat()}
    template = cu["payload_template"] or DEFAULT_CFG["custom"]["payload_template"]
    rendered = re.sub(r"\{(event|title|message|timestamp)\}",
                      lambda m: json.dumps(values[m[1]], ensure_ascii=False)[1:-1], template)
    if method != "GET" and "json" in headers["Content-Type"].lower():
        json.loads(rendered)
    return _send(urllib.request.Request(url, data=rendered.encode() if method != "GET" else None,
                                        headers=headers, method=method), address)


def _deliver(cfg, channel, event_key, title, message, fields=None, color=5814783):
    if channel == "telegram":
        return _send_telegram(cfg["telegram"], title, message)
    if channel == "discord":
        return _send_discord(cfg["discord"], title, message, fields, color)
    if channel == "custom":
        return _send_custom(cfg["custom"], event_key, title, message)
    raise ValueError("Unknown channel.")


def notify_event(event_key: str, title: str, message: str, fields: list | None = None, color: int = 5814783):
    cfg = load_notif_config()
    if event_key != "test" and not cfg["events"].get(event_key):
        return
    for channel in ("telegram", "discord", "custom"):
        if cfg[channel]["enabled"]:
            try:
                _deliver(cfg, channel, event_key, title, message, fields, color)
            except (OSError, ValueError, TypeError, http.client.HTTPException):
                logging.warning("Delivery failed for %s. Check the integration settings.", channel)


@notifications_router.get("/api/notifications")
def get_notifications():
    return _redact(load_notif_config(strict=True))


@notifications_router.post("/api/notifications")
def update_notifications(body: dict):
    with WRITE_LOCK:
        cfg = load_notif_config(strict=True)
        old_custom = cfg["custom"].copy()
        try:
            _merged(cfg, body, redacted=True)
            if cfg["custom"]["url"] != old_custom["url"]:
                for field in ("headers_json", "payload_template"):
                    if body["custom"].get(field, MASK) == MASK:
                        cfg["custom"][field] = DEFAULT_CFG["custom"][field]
        except ValueError as exc:
            raise HTTPException(400, "Invalid notification settings.") from exc
        save_json(CFG_FILE, cfg)
    return {"status": "ok", "config": _redact(cfg)}


class TestNotifReq(BaseModel):
    channel: str


@notifications_router.post("/api/notifications/test")
def test_notification(req: TestNotifReq):
    cfg = load_notif_config(strict=True)
    try:
        _deliver(cfg, req.channel.lower(), "test", "WoW Packet Parser", "Test notification.")
    except (OSError, ValueError, TypeError, http.client.HTTPException):
        raise HTTPException(400, "Delivery failed. Check the destination and credentials.") from None
    return {"status": "ok"}
