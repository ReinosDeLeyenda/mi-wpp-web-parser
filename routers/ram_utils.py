import logging
import shutil
import statistics
import threading
import time
from pathlib import Path

import psutil

from paths import STATE_DIR
from routers.private_data import read_json, save_json

RAM_HISTORY_FILE = STATE_DIR / "ram_stats_history.json"
RAM_HISTORY_LOCK = threading.Lock()
try:
    RAM_HISTORY = [float(n) for n in read_json(RAM_HISTORY_FILE, [])[-10000:] if isinstance(n, (float, int))]
except (OSError, ValueError):
    logging.warning("Invalid RAM history. Starting with no samples.")
    RAM_HISTORY = []


def record_and_summarize_ram(current_gb: float) -> dict:
    with RAM_HISTORY_LOCK:
        if current_gb > 0:
            RAM_HISTORY.append(current_gb)
            if len(RAM_HISTORY) > 10000:
                del RAM_HISTORY[:len(RAM_HISTORY) - 10000]
        samples = RAM_HISTORY.copy() or [current_gb]
    return {
        "current_gb": round(current_gb, 2),
        "min_gb": round(min(samples), 2),
        "max_gb": round(max(samples), 2),
        "avg_gb": round(statistics.mean(samples), 2),
        "median_gb": round(statistics.median(samples), 2),
        "samples": len(samples),
    }


def save_ram_samples() -> None:
    with RAM_HISTORY_LOCK:
        save_json(RAM_HISTORY_FILE, RAM_HISTORY)


def clear_ram_history() -> None:
    with RAM_HISTORY_LOCK:
        RAM_HISTORY.clear()
        save_json(RAM_HISTORY_FILE, [])


def get_process_ram_gb() -> float:
    process = psutil.Process()
    rss = process.memory_info().rss
    try:
        children = process.children(recursive=True)
    except psutil.Error:
        children = []
    for child in children:
        try:
            rss += child.memory_info().rss
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    return round(rss / (1024 ** 3), 3)


def cleanup_orphan_temps(temp_dir: str, max_age_sec: int = 900) -> None:
    if not temp_dir:
        return
    for folder in Path(temp_dir).glob("idx_*"):
        marker = folder / ".wpp-index-owner"
        try:
            if not marker.is_file() or folder.is_symlink() or marker.is_symlink():
                continue
            pid = int(marker.read_text(encoding="ascii"))
            if time.time() - marker.stat().st_mtime > max_age_sec and pid > 0 and not psutil.pid_exists(pid):
                shutil.rmtree(folder)
        except (OSError, ValueError, OverflowError):
            logging.warning("Cannot clean abandoned parser workspace %s", folder)
