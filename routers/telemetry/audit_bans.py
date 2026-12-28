from routers.library import library_change, library_busy
import json
import logging
import time
import psutil
from contextlib import closing
from functools import lru_cache
from fastapi import HTTPException, Request
from paths import within_root
import re
from routers.ram_utils import save_ram_samples
import statistics
import os, shutil, asyncio, threading
from fastapi import APIRouter
from database import get_db, load_config
from parser_engine import SNIFF_EXTS, ARCHIVE_EXTS
from routers.ram_utils import get_process_ram_gb, record_and_summarize_ram, clear_ram_history, cleanup_orphan_temps
from routers.junk_cleaner import junk_router, is_non_sniff_junk, quarantine, CLEANUP_LOCK
from routers.corrupt_repair import repair_router

telemetry_router = APIRouter()
telemetry_router.include_router(junk_router)
telemetry_router.include_router(repair_router)

ACTIVE_BATCH_FILES = set()
ACTIVE_BATCH_LOCK = threading.Lock()
SHUTDOWN_FLAG = {"requested": False}

from fastapi import APIRouter
audit_router = APIRouter()

@audit_router.get("/api/audit-stats")
def get_server_audit_stats(request: Request):
    from fastapi import HTTPException
    from routers import auth_routes
    from audit_logger import ensure_audit_tables
    user = auth_routes.get_current_user(request)
    role = (user.get("role") if user else "").lower()
    if role not in ("owner", "admin"):
        raise HTTPException(status_code=403, detail="Acceso restringido a administradores y propietario.")
    ensure_audit_tables()
    from audit_logger import extract_client_ip, log_audit_event
    cur_ip = extract_client_ip(request)
    conn = get_db()
    recent = conn.execute(
        "SELECT id FROM server_audit_logs WHERE event_type = 'login' AND username = ? AND ip = ? AND created_at >= datetime('now', 'localtime', '-30 minutes')",
        (user.get("username", ""), cur_ip)
    ).fetchone()
    if not recent:
        conn.close()
        log_audit_event(request, "login", user.get("username", ""), role, "Sesión activa en servidor")
        conn = get_db()
    logins = [dict(r) for r in conn.execute("SELECT id, username, role, ip, isp, country, created_at FROM server_audit_logs WHERE event_type = 'login' ORDER BY id DESC LIMIT 250").fetchall()]
    sniffs = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'upload_sniff' ORDER BY id DESC LIMIT 250").fetchall()]
    programs = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'upload_program' ORDER BY id DESC LIMIT 250").fetchall()]
    sniff_downloads = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'download_sniff' ORDER BY id DESC LIMIT 250").fetchall()]
    program_downloads = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'download_program' ORDER BY id DESC LIMIT 250").fetchall()]
    failed_logins = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'failed_login' ORDER BY id DESC LIMIT 250").fetchall()]
    bans = [dict(r) for r in conn.execute("SELECT id, ban_type, target, reason, created_by, created_at FROM security_bans ORDER BY id DESC").fetchall()]
    conn.close()
    return {"status": "ok", "logins": logins, "failed_logins": failed_logins, "sniffs": sniffs, "programs": programs, "sniff_downloads": sniff_downloads, "program_downloads": program_downloads, "bans": bans}

@audit_router.post("/api/audit-bans")
async def add_security_ban(request: Request):
    from fastapi import HTTPException
    from routers import auth_routes
    from audit_logger import ensure_audit_tables, invalidate_bans_cache, _normalize_asn
    from database import get_db, DB_WRITE_LOCK
    from datetime import datetime
    import ipaddress

    user = auth_routes.get_current_user(request)
    if not user or user.get("role") not in ("admin", "owner"):
        raise HTTPException(status_code=403, detail="Solo administradores.")

    body = await request.json()
    ban_type = str(body.get("ban_type") or "ip").strip().lower()
    raw_target = str(body.get("target") or "").strip()
    reason = str(body.get("reason") or "").strip()

    if not raw_target:
        raise HTTPException(status_code=400, detail="Debes indicar una IP, rango CIDR o ASN.")

    if ban_type == "asn":
        target = _normalize_asn(raw_target)
        if not target:
            raise HTTPException(status_code=400, detail="Formato de ASN inválido (ej: AS14061 o 14061).")
    else:
        ban_type = "ip"
        try:
            if "/" in raw_target:
                target = str(ipaddress.ip_network(raw_target, strict=False))
            else:
                ip_obj = ipaddress.ip_address(raw_target)
                if ip_obj.is_loopback:
                    raise HTTPException(status_code=400, detail="No puedes banear localhost (127.0.0.1).")
                target = str(ip_obj)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=400, detail="Dirección IP o rango CIDR inválido.")

    ensure_audit_tables()
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO security_bans (ban_type, target, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?)",
                (ban_type, target, reason or "Bloqueado desde Auditoría", user["username"], now_str)
            )
            conn.commit()
        finally:
            conn.close()
    invalidate_bans_cache()
    return {"status": "ok", "ban_type": ban_type, "target": target}

@audit_router.delete("/api/audit-bans/{ban_id}")
def remove_security_ban(ban_id: int, request: Request):
    from fastapi import HTTPException
    from routers import auth_routes
    from audit_logger import ensure_audit_tables, invalidate_bans_cache
    from database import get_db, DB_WRITE_LOCK

    user = auth_routes.get_current_user(request)
    if not user or user.get("role") not in ("admin", "owner"):
        raise HTTPException(status_code=403, detail="Solo administradores.")

    ensure_audit_tables()
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("DELETE FROM security_bans WHERE id = ?", (ban_id,))
            conn.commit()
        finally:
            conn.close()
    invalidate_bans_cache()
    return {"status": "ok"}
