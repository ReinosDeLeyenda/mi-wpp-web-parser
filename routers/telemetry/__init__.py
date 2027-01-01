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

def get_real_active_tasks(temp_dir: str) -> list[str]:
    with ACTIVE_BATCH_LOCK:
        batch_items = [os.path.basename(p) for p in sorted(ACTIVE_BATCH_FILES)]
    items = []
    try:
        if temp_dir and os.path.isdir(temp_dir):
            for entry in os.listdir(temp_dir):
                if entry.startswith("idx_") and os.path.isfile(os.path.join(temp_dir, entry, ".wpp-index-owner")):
                    sub = os.path.join(temp_dir, entry)
                    if os.path.isdir(sub):
                        with open(os.path.join(sub, ".wpp-index-owner"), encoding="ascii") as marker:
                            if not psutil.pid_exists(int(marker.read())):
                                continue
                        found_name = entry
                        for _, _, fs in os.walk(sub):
                            for fn in fs:
                                if fn.lower().endswith((".pkt", ".txt", ".7z", ".zip")) and not fn.endswith("_parsed.txt"):
                                    found_name = fn
                                    break
                        items.append(found_name)
    except Exception:
        pass
    if not batch_items and not items:
        return ["Library update"] if library_busy() else []
    if not items:
        items = batch_items
    return list(dict.fromkeys(items))

@telemetry_router.post("/api/reset-ram-stats")
def reset_ram_stats():
    clear_ram_history()
    return {"status": "ok"}

@telemetry_router.get("/api/system-stats")
def get_system_stats():
    cfg = load_config()
    ram_used_gb = get_process_ram_gb()
    ram_limit_gb = float(cfg.get("max_ram_gb", 8.0) or 8.0)
    ram_avail_gb = round(max(0.0, ram_limit_gb - ram_used_gb), 2)
    max_workers = max(1, int(cfg.get("workers", 8) or 8))
    temp_dir = cfg.get("temp_dir", "")
    with ACTIVE_BATCH_LOCK:
        batch_active_cnt = len(ACTIVE_BATCH_FILES)
    idx_dirs_cnt = sum(1 for e in os.listdir(temp_dir) if e.startswith("idx_") and os.path.isdir(os.path.join(temp_dir, e))) if temp_dir and os.path.isdir(temp_dir) else 0
    active_workers = min(max_workers, max(batch_active_cnt, idx_dirs_cnt))
    temp_total_gb, temp_free_gb = 0.0, 0.0
    try:
        if temp_dir and os.path.isdir(temp_dir):
            du = shutil.disk_usage(temp_dir)
            temp_total_gb = round(du.total / (1024 ** 3), 2)
            temp_free_gb = round(du.free / (1024 ** 3), 2)
    except Exception:
        pass
    return {
        "ram_used_gb": ram_used_gb, "ram_avail_gb": ram_avail_gb, "ram_limit_gb": ram_limit_gb,
        "ram_stats": record_and_summarize_ram(ram_used_gb),
        "active_workers": active_workers, "max_workers": max_workers,
        "active_sniffs": get_real_active_tasks(temp_dir),
        "temp_total_gb": temp_total_gb, "temp_free_gb": temp_free_gb,
        **_library_stats(cfg.get("sniffs_dir", ""), int(time.monotonic() // 15)),
    }

@lru_cache(maxsize=1)
def _library_stats(root, interval):
    """Share the expensive disk scan between dashboard requests for 15 seconds."""
    with closing(get_db()) as conn:
        counts = conn.execute("""
            SELECT f.filename, SUM(fo.pkt_count) AS pkts
            FROM sniff_files f LEFT JOIN file_opcodes fo ON f.id=fo.file_id
            GROUP BY f.id
        """).fetchall()
        failures = conn.execute("""
            SELECT filename, error_msg FROM parse_stats WHERE status='error' ORDER BY updated_at DESC
        """).fetchall()
    indexed = set()
    fmt = {}
    values, tiny = [], []
    for row in counts:
        filename = row["filename"]
        indexed.add(filename.split(" -> ", 1)[0])
        ext = os.path.splitext(filename)[1].lower()
        kind = {".txt":"TXT", ".awps":"AWPS", ".db":"SQLITE", ".sqlite":"SQLITE",
                ".sqlite3":"SQLITE", ".bin":"BIN"}.get(ext, "PKT")
        fmt[kind] = fmt.get(kind, 0) + 1
        if row["pkts"]:
            values.append(row["pkts"])
            if row["pkts"] <= 5:
                tiny.append((row["pkts"], filename))
    base = [n for n in values if n > 5] or values or [0]
    unparsed = 0
    if root and os.path.isdir(root):
        for folder, dirs, names in os.walk(root):
            dirs[:] = [d for d in dirs if d != ".wpp-quarantine"]
            for name in names:
                if name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and not is_non_sniff_junk(name):
                    if os.path.relpath(os.path.join(folder, name), root) not in indexed:
                        unparsed += 1
    return {
        "parsed_sniffs": len(counts), "unparsed_sniffs": unparsed, "format_counts": fmt,
        "partial_errors": len(failures),
        "partial_error_items": [{"filename": r["filename"], "reason": r["error_msg"] or "Error"} for r in failures[:300]],
        "partial_errors_list": [f"{r['filename']} ({r['error_msg'] or 'Error'})" for r in failures[:300]],
        "packet_stats": {
            "min": min(base), "max": max(base), "avg": round(statistics.mean(base)),
            "median": round(statistics.median(base)), "files": len(values), "tiny_count": len(tiny),
            "tiny_list": [f"[{n} pkts] {name}" for n, name in sorted(tiny)[:200]],
        },
    }


@telemetry_router.post("/api/graceful-shutdown")
async def graceful_shutdown():
    SHUTDOWN_FLAG["requested"] = True
    try:
        save_ram_samples()
    except OSError:
        logging.exception("Cannot persist RAM history")
    td = load_config().get("temp_dir", "")
    last_shown = None
    waited = 0.0
    while waited < 600.0:
        active = get_real_active_tasks(td)
        if active != last_shown:
            if active:
                print(f"[Apagado] Esperando a que acaben ({len(active)}): " + ", ".join(active), flush=True)
            else:
                print("[Apagado] Todos los sniffs activos han finalizado. Cerrando servidor...", flush=True)
            last_shown = list(active)
        if not active:
            await asyncio.sleep(1.5)
            if not get_real_active_tasks(td):
                break
        await asyncio.sleep(0.8)
        waited += 0.8
    if get_real_active_tasks(td):
        SHUTDOWN_FLAG["requested"] = False
        raise HTTPException(409, "Work is still in progress. Please retry later.")
    cleanup_orphan_temps(td, max_age_sec=0)
    threading.Timer(0.8, lambda: os._exit(0)).start()
    return {"status": "ok"}


from routers.telemetry.diagnostics import diagnostics_router
from routers.telemetry.html_report import html_report_router
from routers.telemetry.build_opcodes import build_opcodes_router, BUILD_OP_PROGRESS
from routers.telemetry.audit_bans import audit_router

telemetry_router.include_router(diagnostics_router)
telemetry_router.include_router(html_report_router)
telemetry_router.include_router(build_opcodes_router)
telemetry_router.include_router(audit_router)


@telemetry_router.get("/api/small-sniffs")
def get_small_sniffs(max_pkts: int = 20, limit: int = 500):
    from database import load_config
    cap = max(1, min(int(max_pkts), 10000))
    lim = max(1, min(int(limit), 2000))
    sdir = load_config().get("sniffs_dir") or ""
    with closing(get_db()) as conn:
        rows = conn.execute(
            """
            SELECT f.filename,
                   COALESCE(SUM(fo.pkt_count), 0) AS pkts,
                   MAX(CASE WHEN op.opcode IN ('SMSG_LOGIN_VERIFY_WORLD', 'SMSG_UPDATE_OBJECT') THEN 1 ELSE 0 END) AS has_world
            FROM sniff_files f
            LEFT JOIN file_opcodes fo ON f.id = fo.file_id
            LEFT JOIN opcodes op ON op.id = fo.opcode_id
            GROUP BY f.id
            HAVING pkts > 0 AND pkts <= ?
            ORDER BY pkts ASC, f.filename ASC
            LIMIT ?
            """,
            (cap, lim)
        ).fetchall()
    details = []
    for r in rows:
        fn = r["filename"]
        pk = int(r["pkts"] or 0)
        sz = 0
        if sdir:
            outer = fn.split(" -> ")[0].strip()
            fp = os.path.join(sdir, outer)
            if os.path.isfile(fp):
                try:
                    sz = os.path.getsize(fp)
                except OSError:
                    sz = 0
        details.append({"filename": fn, "pkts": pk, "size_bytes": sz, "has_world": bool(r["has_world"])})
    return {
        "max_pkts": cap,
        "count": len(details),
        "items": [f"[{d['pkts']} pkts] {d['filename']}" for d in details],
        "details": details
    }

from pydantic import BaseModel

class DeleteSmallBatchReq(BaseModel):
    rel_paths: list[str]

@telemetry_router.post("/api/delete-small-sniffs-batch")
def delete_small_sniffs_batch(req: DeleteSmallBatchReq):
    from routers.telemetry.diagnostics import delete_error_sniff, DeleteErrorSniffReq
    deleted = 0
    errors = []
    for rp in (req.rel_paths or []):
        try:
            delete_error_sniff(DeleteErrorSniffReq(rel_path=rp, delete_disk=True, force=True))
            deleted += 1
        except Exception as exc:
            errors.append(f"{rp}: {exc}")
    _library_stats.cache_clear()
    return {"deleted": deleted, "errors": errors}
