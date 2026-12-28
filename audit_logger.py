import ipaddress
import os
import logging
import urllib.parse
import json
import threading
import time
import urllib.request
from datetime import datetime
from database import get_db

_GEO_MEM_CACHE = {}
_BANS_CACHE = {"ts": 0.0, "ips": set(), "cidrs": [], "asns": set()}

def _normalize_asn(raw: str) -> str:
    s = str(raw or "").strip().upper()
    if not s:
        return ""
    first = s.split()[0]
    if first.startswith("AS") and first[2:].isdigit():
        return first
    if first.isdigit():
        return "AS" + first
    return ""

def ensure_audit_tables():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS server_audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            username TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            target_item TEXT DEFAULT '',
            ip TEXT DEFAULT '',
            isp TEXT DEFAULT 'Consultando...',
            country TEXT DEFAULT 'Consultando...',
            created_at TEXT NOT NULL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS ip_geo_cache (
            ip TEXT PRIMARY KEY,
            isp TEXT,
            country TEXT,
            updated_at INTEGER
        )
    """)
    cols = [r[1] for r in conn.execute("PRAGMA table_info(server_audit_logs)").fetchall()]
    if "asn" not in cols:
        conn.execute("ALTER TABLE server_audit_logs ADD COLUMN asn TEXT DEFAULT ''")
    gcols = [r[1] for r in conn.execute("PRAGMA table_info(ip_geo_cache)").fetchall()]
    if "asn" not in gcols:
        conn.execute("ALTER TABLE ip_geo_cache ADD COLUMN asn TEXT DEFAULT ''")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS security_bans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ban_type TEXT NOT NULL,
            target TEXT NOT NULL UNIQUE,
            reason TEXT DEFAULT '',
            created_by TEXT DEFAULT 'admin',
            created_at TEXT NOT NULL
        )
    """)
    conn.execute("CREATE INDEX IF NOT EXISTS idx_audit_type_date ON server_audit_logs(event_type, id DESC)")
    conn.commit()
    conn.close()

def trusted_proxy(address: str) -> bool:
    networks = os.getenv("WPP_TRUSTED_PROXIES", "").split(",")
    return any(ipaddress.ip_address(address) in ipaddress.ip_network(net.strip(), strict=False)
               for net in networks if net.strip())


def extract_client_ip(request) -> str:
    peer = request.client.host if request and request.client else "0.0.0.0"
    if trusted_proxy(peer):
        chain = request.headers.get("x-forwarded-for", "")
        if not chain:
            raise ValueError("Trusted proxy must supply X-Forwarded-For")
        for address in reversed(chain.split(",")):
            peer = str(ipaddress.ip_address(address.strip()))
            if not trusted_proxy(peer):
                break
    return peer


def _is_private_ip(ip_str: str) -> bool:
    try:
        ip_obj = ipaddress.ip_address(ip_str)
        return ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_reserved
    except Exception:
        return True

def _lookup_ip_geo(ip_str: str):
    if not ip_str or ip_str == "0.0.0.0" or _is_private_ip(ip_str):
        return ("Red Local (LAN)", "Local", "")
    api_key = os.getenv("WPP_GEO_API_KEY")
    if not api_key:
        return ("Disabled", "", "")
    if ip_str in _GEO_MEM_CACHE and len(_GEO_MEM_CACHE[ip_str]) == 3:
        return _GEO_MEM_CACHE[ip_str]
    try:
        conn = get_db()
        row = conn.execute("SELECT isp, country, asn FROM ip_geo_cache WHERE ip = ?", (ip_str,)).fetchone()
        conn.close()
        if row and row["isp"]:
            res = (row["isp"], row["country"] or "Desconocido", row["asn"] or "")
            _GEO_MEM_CACHE[ip_str] = res
            return res
    except Exception:
        pass
    isp, country, asn = "Desconocido", "Desconocido", ""
    try:
        url = f"https://pro.ip-api.com/json/{ip_str}?" + urllib.parse.urlencode({
            "fields": "status,country,isp,org,as", "key": api_key,
        })
        req = urllib.request.Request(url, headers={"User-Agent": "WPP-WebParser-Audit/1.0"})
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="replace"))
            if data.get("status") == "success":
                isp = data.get("isp") or data.get("org") or "Desconocido"
                country = data.get("country") or "Desconocido"
                asn = _normalize_asn(data.get("as") or "")
    except Exception:
        pass
    _GEO_MEM_CACHE[ip_str] = (isp, country, asn)
    try:
        conn = get_db()
        conn.execute(
            "INSERT OR REPLACE INTO ip_geo_cache (ip, isp, country, asn, updated_at) VALUES (?, ?, ?, ?, ?)",
            (ip_str, isp, country, asn, int(time.time()))
        )
        conn.commit()
        conn.close()
    except Exception:
        pass
    return (isp, country, asn)

def log_audit_event(request, event_type: str, username: str, role: str = "user", target_item: str = ""):
    try:
        ensure_audit_tables()
        ip_str = extract_client_ip(request)
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if _is_private_ip(ip_str) or not os.getenv("WPP_GEO_API_KEY"):
            cached = _lookup_ip_geo(ip_str)
        else:
            cached = _GEO_MEM_CACHE.get(ip_str, ("Consultando...", "Consultando...", ""))
        init_isp, init_country, init_asn = cached[0], cached[1], (cached[2] if len(cached) > 2 else "")
        conn = get_db()
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO server_audit_logs (event_type, username, role, target_item, ip, isp, country, asn, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (event_type, username or "anon", role or "user", target_item or "", ip_str, init_isp, init_country, init_asn, now_str)
        )
        row_id = cur.lastrowid
        conn.commit()
        conn.close()
        if init_isp == "Consultando...":
            def _bg_resolve(rid: int, ip_val: str):
                isp_val, country_val, asn_val = _lookup_ip_geo(ip_val)
                try:
                    c2 = get_db()
                    c2.execute("UPDATE server_audit_logs SET isp = ?, country = ?, asn = ? WHERE id = ?", (isp_val, country_val, asn_val, rid))
                    c2.commit()
                    c2.close()
                except Exception:
                    pass
            threading.Thread(target=_bg_resolve, args=(row_id, ip_str), daemon=True).start()
    except Exception:
        logging.warning("Failed to record audit event %s", event_type)

def invalidate_bans_cache():
    _BANS_CACHE["ts"] = 0.0

def _get_active_bans():
    now = time.time()
    if now - _BANS_CACHE["ts"] < 5.0:
        return _BANS_CACHE
    ensure_audit_tables()
    ips, cidrs, asns = set(), [], set()
    try:
        conn = get_db()
        rows = conn.execute("SELECT ban_type, target FROM security_bans").fetchall()
        conn.close()
        for r in rows:
            bt = (r["ban_type"] or "").lower()
            tg = (r["target"] or "").strip()
            if not tg:
                continue
            if bt == "asn":
                norm = _normalize_asn(tg)
                if norm:
                    asns.add(norm)
            elif "/" in tg:
                try:
                    cidrs.append(ipaddress.ip_network(tg, strict=False))
                except Exception:
                    pass
            else:
                ips.add(tg)
    except Exception:
        logging.exception("Unable to load active bans")
        raise
    _BANS_CACHE.update({"ts": now, "ips": ips, "cidrs": cidrs, "asns": asns})
    return _BANS_CACHE

def is_request_banned(request) -> tuple[bool, str]:
    ip_str = extract_client_ip(request)
    if not ip_str or ip_str in ("127.0.0.1", "::1", "localhost"):
        return False, ""
    bans = _get_active_bans()
    if not bans["ips"] and not bans["cidrs"] and not bans["asns"]:
        return False, ""
    if ip_str in bans["ips"]:
        return True, f"IP banned ({ip_str})"
    if bans["cidrs"]:
        try:
            ip_obj = ipaddress.ip_address(ip_str)
            for net in bans["cidrs"]:
                if ip_obj in net:
                    return True, f"IP range banned ({net})"
        except Exception:
            pass
    if bans["asns"] and not _is_private_ip(ip_str):
        _, _, asn_val = _lookup_ip_geo(ip_str)
        if asn_val and asn_val in bans["asns"]:
            return True, f"ASN banned ({asn_val})"
    return False, ""
