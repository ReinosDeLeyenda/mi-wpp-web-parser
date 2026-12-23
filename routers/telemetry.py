import statistics
import os, shutil, asyncio, threading
from fastapi import APIRouter
from database import get_db, load_config
from parser_engine import SNIFF_EXTS, ARCHIVE_EXTS
from routers.ram_utils import get_process_ram_gb, record_and_summarize_ram, clear_ram_history, cleanup_orphan_temps
from routers.junk_cleaner import junk_router, is_non_sniff_junk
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
                if entry.startswith("idx_"):
                    sub = os.path.join(temp_dir, entry)
                    if os.path.isdir(sub):
                        found_name = entry
                        for _, _, fs in os.walk(sub):
                            for fn in fs:
                                if fn.lower().endswith((".pkt", ".txt", ".7z", ".zip")) and not fn.endswith("_parsed.txt"):
                                    found_name = fn
                                    break
                        items.append(found_name)
    except Exception:
        pass
    if not batch_items:
        return []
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
    parsed_count, indexed_bases, partial_errors_count, partial_errors_list = 0, set(), 0, []
    sep = " -" + chr(62) + " "
    try:
        conn = get_db()
        rows = conn.execute("SELECT filename FROM sniff_files").fetchall()
        parsed_count = len(rows)
        for r in rows:
            fn = r["filename"]
            if fn:
                indexed_bases.add(fn)
                if sep in fn:
                    indexed_bases.add(fn.split(sep, 1)[0])
        cols = [r[1] for r in conn.execute("PRAGMA table_info(sniff_files)").fetchall()]
        conds = []
        if "status" in cols: conds.append("LOWER(COALESCE(status,'')) IN ('partial','error','incomplete','warn','warning')")
        if "error" in cols: conds.append("COALESCE(error,'') != ''")
        if "errors" in cols: conds.append("COALESCE(errors,0) > 0")
        if "progress" in cols: conds.append("(progress IS NOT NULL AND progress > 0 AND progress < 100)")
        if "packets" in cols: conds.append("(packets IS NOT NULL AND packets = 0)")
        try:
            ps_bad = conn.execute("SELECT filename, error_msg FROM parse_stats WHERE status = 'error' ORDER BY updated_at DESC").fetchall()
            if ps_bad:
                partial_errors_count = len(ps_bad)
                partial_errors_list = [f"{r['filename']} ({r['error_msg'] or 'Error'})" for r in ps_bad[:300] if r["filename"]]
        except Exception:
            pass
        if not partial_errors_count and conds:
            bad = conn.execute(f"SELECT filename FROM sniff_files WHERE {' OR '.join(conds)}").fetchall()
            partial_errors_count = len(bad)
            partial_errors_list = [str(r["filename"]) for r in bad[:200] if r["filename"]]
        conn.close()
    except Exception:
        pass
    unparsed_count = 0
    try:
        sniffs_dir = cfg.get("sniffs_dir", "")
        if sniffs_dir and os.path.isdir(sniffs_dir):
            for root_d, _, fnames in os.walk(sniffs_dir):
                for fn in fnames:
                    low = fn.lower()
                    if low.endswith(SNIFF_EXTS + ARCHIVE_EXTS) and not is_non_sniff_junk(low):
                        if os.path.relpath(os.path.join(root_d, fn), sniffs_dir) not in indexed_bases:
                            unparsed_count += 1
    except Exception:
        pass

    packet_stats = {"min": 0, "max": 0, "avg": 0, "median": 0, "files": 0, "tiny_count": 0, "tiny_list": []}
    try:
        conn = get_db()
        rows_p = conn.execute("""
            SELECT sf.id, sf.filename, SUM(fo.pkt_count) AS pkts
            FROM sniff_files sf
            JOIN file_opcodes fo ON sf.id = fo.file_id
            GROUP BY sf.id
            HAVING pkts > 0
        """).fetchall()
        valid_vals = [int(r["pkts"]) for r in rows_p if int(r["pkts"]) > 5]
        tiny_rows = [r for r in rows_p if int(r["pkts"]) <= 5]
        base_vals = valid_vals if valid_vals else [int(r["pkts"]) for r in rows_p]
        if base_vals:
            packet_stats = {
                "min": min(base_vals),
                "max": max(base_vals),
                "avg": round(statistics.mean(base_vals)),
                "median": round(statistics.median(base_vals)),
                "files": len(base_vals),
                "tiny_count": len(tiny_rows),
                "tiny_list": [f"[{r['pkts']} pkts] {r['filename']}" for r in sorted(tiny_rows, key=lambda x: int(x["pkts"]))[:200]],
            }
        conn.close()
    except Exception:
        pass


    format_counts = {}
    try:
        conn = get_db()
        for r in conn.execute("SELECT filename FROM sniff_files").fetchall():
            fn = (r["filename"] or "").lower()
            target = fn.split(sep, 1)[1] if sep in fn else fn
            if ".awps" in target:
                k = "AWPS"
            elif ".sqlite" in target or ".db" in target:
                k = "SQLITE"
            elif ".bin" in target:
                k = "BIN"
            elif ".txt" in target:
                k = "TXT"
            else:
                k = "PKT"
            format_counts[k] = format_counts.get(k, 0) + 1
        conn.close()
    except Exception:
        pass

    return {
        "ram_used_gb": ram_used_gb, "ram_avail_gb": ram_avail_gb, "ram_limit_gb": ram_limit_gb,
        "ram_stats": record_and_summarize_ram(ram_used_gb), "packet_stats": packet_stats, "format_counts": format_counts,
        "active_workers": active_workers, "max_workers": max_workers,
        "active_sniffs": get_real_active_tasks(temp_dir),
        "temp_total_gb": temp_total_gb, "temp_free_gb": temp_free_gb,
        "parsed_sniffs": parsed_count, "unparsed_sniffs": unparsed_count,
        "partial_errors": partial_errors_count, "partial_errors_list": partial_errors_list,
    }

@telemetry_router.post("/api/graceful-shutdown")
async def graceful_shutdown():
    SHUTDOWN_FLAG["requested"] = True
    td = load_config().get("temp_dir", "")
    last_shown = None
    waited = 0.0
    while waited < 15.0:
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
    cleanup_orphan_temps(td, max_age_sec=0)
    threading.Timer(0.8, lambda: os._exit(0)).start()
    return {"status": "ok"}

@telemetry_router.get("/api/build-stats")
def get_build_stats():
    builds_map = {}
    try:
        conn = get_db()
        rows = conn.execute("SELECT filename, parsed_ok, parsed_err, skipped, no_struct FROM parse_stats").fetchall()
        conn.close()
        for r in rows:
            fn = str(r["filename"] or "")
            m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", fn)
            b_tag = m.group(1) if m else "Desconocida"
            if b_tag not in builds_map:
                builds_map[b_tag] = {"build": b_tag, "sniffs": 0, "ok": 0, "skipped": 0, "errors": 0, "no_struct": 0}
            e = builds_map[b_tag]
            e["sniffs"] += 1
            e["ok"] += int(r["parsed_ok"] or 0)
            e["skipped"] += int(r["skipped"] or 0)
            e["errors"] += int(r["parsed_err"] or 0)
            e["no_struct"] += int(r["no_struct"] or 0)
    except Exception:
        pass
    res = list(builds_map.values())
    res.sort(key=lambda x: (x["errors"] + x["skipped"] + x["no_struct"], x["sniffs"]), reverse=True)
    return {"builds": res}
