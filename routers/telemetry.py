import os, csv, io, time, shutil, asyncio, threading, subprocess
from fastapi import APIRouter
from database import get_db, load_config
from parser_engine import SNIFF_EXTS, ARCHIVE_EXTS

telemetry_router = APIRouter()
ACTIVE_BATCH_FILES = set()
ACTIVE_BATCH_LOCK = threading.Lock()
SHUTDOWN_FLAG = {"requested": False}

def get_process_ram_gb() -> float:
    total_bytes = 0
    try:
        import psutil
        for proc in psutil.process_iter(["name", "memory_info"]):
            pname = (proc.info.get("name") or "").lower()
            if proc.pid == os.getpid() or any(k in pname for k in ("wowpacketparser", "7z", "nanazip")):
                mi = proc.info.get("memory_info")
                if mi:
                    total_bytes += mi.rss
        if total_bytes > 0:
            return round(total_bytes / (1024 ** 3), 2)
    except Exception:
        pass
    try:
        if os.name == "nt":
            out = subprocess.check_output(["tasklist", "/FO", "CSV", "/NH"], text=True, errors="ignore", creationflags=0x08000000)
            my_pid = str(os.getpid())
            for row in csv.reader(io.StringIO(out)):
                if len(row) >= 5:
                    img, pid, mem_str = row[0].lower(), row[1].strip(), row[4]
                    if pid == my_pid or any(k in img for k in ("wowpacketparser", "7z.exe", "7za.exe", "nanazip")):
                        digits = "".join(ch for ch in mem_str if ch.isdigit())
                        if digits:
                            total_bytes += int(digits) * 1024
            if total_bytes > 0:
                return round(total_bytes / (1024 ** 3), 2)
    except Exception:
        pass
    return 0.0

def cleanup_orphan_temps(temp_dir: str, max_age_sec: int = 900) -> None:
    try:
        if not temp_dir or not os.path.isdir(temp_dir):
            return
        now = time.time()
        for entry in os.listdir(temp_dir):
            if entry.startswith(("idx_", "ram_")):
                full = os.path.join(temp_dir, entry)
                try:
                    if max_age_sec <= 0 or (now - os.path.getmtime(full)) > max_age_sec:
                        shutil.rmtree(full, ignore_errors=True)
                except Exception:
                    pass
    except Exception:
        pass

def get_real_active_tasks(temp_dir: str) -> list[str]:
    with ACTIVE_BATCH_LOCK:
        items = [os.path.basename(p) for p in sorted(ACTIVE_BATCH_FILES)]
    try:
        if os.name == "nt":
            out = subprocess.check_output(["tasklist", "/FO", "CSV", "/NH"], text=True, errors="ignore", creationflags=0x08000000)
            for row in csv.reader(io.StringIO(out)):
                if len(row) >= 2 and any(k in row[0].lower() for k in ("wowpacketparser", "7z.exe", "7za.exe", "nanazip")):
                    items.append(f"{row[0]} (PID {row[1].strip()})")
    except Exception:
        pass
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
    return list(dict.fromkeys(items))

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
        if conds:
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
                    if low.endswith(SNIFF_EXTS + ARCHIVE_EXTS) and "wowsql" not in low:
                        if os.path.relpath(os.path.join(root_d, fn), sniffs_dir) not in indexed_bases:
                            unparsed_count += 1
    except Exception:
        pass
    return {
        "ram_used_gb": ram_used_gb, "ram_avail_gb": ram_avail_gb, "ram_limit_gb": ram_limit_gb,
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
    while True:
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
    cleanup_orphan_temps(td, max_age_sec=0)
    threading.Timer(0.8, lambda: os._exit(0)).start()
    return {"status": "ok"}
