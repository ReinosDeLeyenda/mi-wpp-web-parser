import os, json, urllib.request
from datetime import datetime
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from routers import auth_routes

notifications_router = APIRouter()
CFG_FILE = os.path.join("data", "notifications.json")
UPLOADERS_FILE = os.path.join("data", "sniff_uploaders.json")
os.makedirs("data", exist_ok=True)

DEFAULT_CFG = {
    "events": {
        "on_upload": False,
        "auto_parse_on_upload": False,
        "on_parse_start": False,
        "on_parse_done": False,
        "on_parse_error": False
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

def record_sniff_uploader(rel_path: str, uploader: str):
    if not rel_path:
        return
    try:
        data = {}
        if os.path.isfile(UPLOADERS_FILE):
            with open(UPLOADERS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
        data[rel_path.replace("\\", "/")] = uploader or "Anónimo"
        with open(UPLOADERS_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
    except Exception:
        pass

def get_sniff_uploader(rel_path: str) -> str:
    if not rel_path:
        return "Local / Servidor"
    try:
        if os.path.isfile(UPLOADERS_FILE):
            with open(UPLOADERS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            norm = rel_path.replace("\\", "/")
            if norm in data:
                return data[norm]
            base = norm.split(" -> ", 1)[0]
            if base in data:
                return data[base]
    except Exception:
        pass
    return "Local / Servidor"

def load_notif_config() -> dict:
    if not os.path.isfile(CFG_FILE):
        save_notif_config(DEFAULT_CFG)
        return json.loads(json.dumps(DEFAULT_CFG))
    try:
        with open(CFG_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        merged = json.loads(json.dumps(DEFAULT_CFG))
        for k in merged:
            if isinstance(data.get(k), dict):
                merged[k].update(data[k])
        return merged
    except Exception:
        return json.loads(json.dumps(DEFAULT_CFG))

def save_notif_config(cfg: dict):
    with open(CFG_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)

def _require_admin(request: Request):
    user = auth_routes.get_current_user(request)
    if not user or (user.get("role") or "").lower() not in ("admin", "owner", "propietario"):
        raise HTTPException(status_code=403, detail="Solo administradores o propietario.")
    return user

def _send_telegram(tg: dict, title: str, message: str):
    token = (tg.get("bot_token") or "").strip()
    chat_id = (tg.get("chat_id") or "").strip()
    if not token or not chat_id:
        raise ValueError("Falta Bot Token o Chat ID de Telegram.")
    url = f"https://telegram.org{token}/sendMessage"
    text = f"*{title}*\n\n{message}"
    body = json.dumps({"chat_id": chat_id, "text": text, "parse_mode": "Markdown"}).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=10) as r:
        return r.status

def _send_discord(dc: dict, title: str, message: str, fields: list | None = None, color: int = 5814783):
    url = (dc.get("webhook_url") or "").strip()
    if not url:
        raise ValueError("Falta Webhook URL de Discord.")
    embed = {
        "title": title,
        "description": message,
        "color": color,
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }
    if fields:
        embed["fields"] = fields
    payload = {
        "username": (dc.get("username") or "WPP Web Parser").strip(),
        "embeds": [embed]
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json", "User-Agent": "WPP-Parser/1.0"}, method="POST")
    with urllib.request.urlopen(req, timeout=10) as r:
        return r.status

def _send_custom(cu: dict, event_key: str, title: str, message: str):
    url = (cu.get("url") or "").strip()
    if not url:
        raise ValueError("Falta URL del webhook personalizado.")
    method = (cu.get("method") or "POST").upper()
    headers = {"Content-Type": "application/json"}
    try:
        custom_h = json.loads(cu.get("headers_json") or "{}")
        if isinstance(custom_h, dict):
            headers.update({str(k): str(v) for k, v in custom_h.items()})
    except Exception:
        pass

    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    tpl = cu.get("payload_template") or '{"title":"{title}","message":"{message}"}'
    rendered = (
        tpl.replace("{event}", event_key.replace('"', '\\"'))
           .replace("{title}", title.replace('"', '\\"'))
           .replace("{message}", message.replace('"', '\\"').replace("\n", "\\n"))
           .replace("{timestamp}", ts)
    )
    data = rendered.encode("utf-8") if method != "GET" else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=10) as r:
        return r.status

def notify_event(event_key: str, title: str, message: str, fields: list | None = None, color: int = 5814783):
    cfg = load_notif_config()
    if event_key != "test" and not cfg.get("events", {}).get(event_key, False):
        return
    if cfg.get("telegram", {}).get("enabled"):
        try: _send_telegram(cfg["telegram"], title, message)
        except Exception: pass
    if cfg.get("discord", {}).get("enabled"):
        try: _send_discord(cfg["discord"], title, message, fields=fields, color=color)
        except Exception: pass
    if cfg.get("custom", {}).get("enabled"):
        try: _send_custom(cfg["custom"], event_key, title, message)
        except Exception: pass

@notifications_router.get("/api/notifications")
def get_notifications(request: Request):
    _require_admin(request)
    return load_notif_config()

@notifications_router.post("/api/notifications")
async def update_notifications(request: Request):
    _require_admin(request)
    body = await request.json()
    cfg = load_notif_config()
    for section in ("events", "telegram", "discord", "custom"):
        if isinstance(body.get(section), dict):
            cfg[section].update(body[section])
    save_notif_config(cfg)
    return {"status": "ok", "config": cfg}

class TestNotifReq(BaseModel):
    channel: str

@notifications_router.post("/api/notifications/test")
def test_notification(req: TestNotifReq, request: Request):
    _require_admin(request)
    cfg = load_notif_config()
    ch = req.channel.lower()
    title = "🔔 Prueba de Notificación — WoW Packet Parser"
    msg = "Conexión verificada correctamente desde el panel web."
    try:
        if ch == "telegram":
            _send_telegram(cfg["telegram"], title, msg)
        elif ch == "discord":
            _send_discord(cfg["discord"], title, msg)
        elif ch == "custom":
            _send_custom(cfg["custom"], "test", title, msg)
        else:
            raise HTTPException(status_code=400, detail="Canal no válido")
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))