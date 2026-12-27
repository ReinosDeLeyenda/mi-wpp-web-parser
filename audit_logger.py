import ipaddress
import json
import threading
import time
import urllib.request
from datetime import datetime
from database import get_db

_GEO_MEM_CACHE = {}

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
    conn.execute("CREATE INDEX IF NOT EXISTS idx_audit_type_date ON server_audit_logs(event_type, id DESC)")
    conn.commit()
    conn.close()

def extract_client_ip(request) -> str:
    if not request:
        return "0.0.0.0"
    headers = getattr(request, "headers", {}) or {}
    for h in ("cf-connecting-ip", "x-real-ip", "x-forwarded-for"):
        val = headers.get(h)
        if val:
            first_ip = val.split(",")[0].strip()
            if first_ip:
                return first_ip
    client = getattr(request, "client", None)
    return (client.host if client and getattr(client, "host", None) else "0.0.0.0")

def _is_private_ip(ip_str: str) -> bool:
    try:
        ip_obj = ipaddress.ip_address(ip_str)
        return ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_reserved
    except Exception:
        return True

def _lookup_ip_geo(ip_str: str):
    if not ip_str or ip_str == "0.0.0.0" or _is_private_ip(ip_str):
        return ("Red Local (LAN)", "Local")
    if ip_str in _GEO_MEM_CACHE:
        return _GEO_MEM_CACHE[ip_str]
    try:
        conn = get_db()
        row = conn.execute("SELECT isp, country FROM ip_geo_cache WHERE ip = ?", (ip_str,)).fetchone()
        conn.close()
        if row and row["isp"]:
            res = (row["isp"], row["country"] or "Desconocido")
            _GEO_MEM_CACHE[ip_str] = res
            return res
    except Exception:
        pass
    isp, country = "Desconocido", "Desconocido"
    try:
        url = "http://ip-api.com" + "/json/" + ip_str + "?fields=status,country,isp,org"
        req = urllib.request.Request(url, headers={"User-Agent": "WPP-WebParser-Audit/1.0"})
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="replace"))
            if data.get("status") == "success":
                isp = data.get("isp") or data.get("org") or "Desconocido"
                country = data.get("country") or "Desconocido"
    except Exception:
        pass
    _GEO_MEM_CACHE[ip_str] = (isp, country)
    try:
        conn = get_db()
        conn.execute(
            "INSERT OR REPLACE INTO ip_geo_cache (ip, isp, country, updated_at) VALUES (?, ?, ?, ?)",
            (ip_str, isp, country, int(time.time()))
        )
        conn.commit()
        conn.close()
    except Exception:
        pass
    return (isp, country)

def log_audit_event(request, event_type: str, username: str, role: str = "user", target_item: str = ""):
    try:
        ensure_audit_tables()
        ip_str = extract_client_ip(request)
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        init_isp, init_country = ("Red Local (LAN)", "Local") if _is_private_ip(ip_str) else _GEO_MEM_CACHE.get(ip_str, ("Consultando...", "Consultando..."))
        conn = get_db()
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO server_audit_logs (event_type, username, role, target_item, ip, isp, country, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (event_type, username or "anon", role or "user", target_item or "", ip_str, init_isp, init_country, now_str)
        )
        row_id = cur.lastrowid
        conn.commit()
        conn.close()
        if init_isp == "Consultando...":
            def _bg_resolve(rid: int, ip_val: str):
                isp_val, country_val = _lookup_ip_geo(ip_val)
                try:
                    c2 = get_db()
                    c2.execute("UPDATE server_audit_logs SET isp = ?, country = ? WHERE id = ?", (isp_val, country_val, rid))
                    c2.commit()
                    c2.close()
                except Exception:
                    pass
            threading.Thread(target=_bg_resolve, args=(row_id, ip_str), daemon=True).start()
    except Exception:
        pass
