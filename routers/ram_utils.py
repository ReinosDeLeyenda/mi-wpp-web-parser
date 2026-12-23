import os, csv, io, time, shutil, threading, subprocess, statistics

RAM_HISTORY = []
RAM_HISTORY_LOCK = threading.Lock()

def record_and_summarize_ram(current_gb: float) -> dict:
    with RAM_HISTORY_LOCK:
        if current_gb > 0:
            RAM_HISTORY.append(current_gb)
            if len(RAM_HISTORY) > 50000:
                del RAM_HISTORY[:10000]
        samples = list(RAM_HISTORY) if RAM_HISTORY else [current_gb]
    return {
        "current_gb": round(current_gb, 2),
        "min_gb": round(min(samples), 2),
        "max_gb": round(max(samples), 2),
        "avg_gb": round(statistics.mean(samples), 2),
        "median_gb": round(statistics.median(samples), 2),
        "samples": len(samples),
    }

def clear_ram_history() -> None:
    with RAM_HISTORY_LOCK:
        RAM_HISTORY.clear()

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