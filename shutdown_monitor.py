from __future__ import annotations

import os
import re
import shutil
import subprocess
from pathlib import Path


def count_wpp_children(parent_pid: int | None = None) -> int:
    """Conteo rapido de hijos WowPacketParser.exe (evita WMI pesado en cada tick)."""
    try:
        import psutil

        proc = psutil.Process(parent_pid or os.getpid())
        return sum(
            1
            for child in proc.children(recursive=True)
            if "wowpacketparser" in (child.name() or "").lower()
        )
    except Exception:
        return -1


def list_active_wpp_processes(parent_pid: int | None = None) -> list[tuple[int, int]]:
    """Devuelve [(pid, ppid)] de WowPacketParser.exe activos (uso puntual al apagar)."""
    filter_expr = (
        f"Name = 'WowPacketParser.exe' AND ParentProcessId = {int(parent_pid)}"
        if parent_pid
        else "Name = 'WowPacketParser.exe'"
    )
    ps_cmd = (
        f"Get-CimInstance Win32_Process -Filter \"{filter_expr}\" "
        "| Select-Object ProcessId,ParentProcessId | ConvertTo-Csv -NoTypeInformation"
    )
    try:
        out = subprocess.check_output(
            ["powershell", "-NoProfile", "-Command", ps_cmd],
            text=True,
            stderr=subprocess.DEVNULL,
            timeout=3,
        )
        rows: list[tuple[int, int]] = []
        for line in out.splitlines()[1:]:
            parts = [x.strip().strip('"') for x in line.split(",")]
            if len(parts) == 2 and parts[0].isdigit() and parts[1].isdigit():
                rows.append((int(parts[0]), int(parts[1])))
        return rows
    except Exception:
        return []


def free_drive_gb(path_or_drive: str = "R:\\") -> float:
    try:
        usage = shutil.disk_usage(path_or_drive)
        return round(usage.free / (1024**3), 2)
    except Exception:
        return -1.0


def format_shutdown_status(
    wpp_threads: int,
    web_requests: int,
    parent_pid: int | None = None,
    temp_drive: str = "R:\\",
) -> str:
    children = count_wpp_children(parent_pid)
    free_gb = free_drive_gb(temp_drive)
    child_txt = str(children) if children >= 0 else "?"
    free_txt = f"{free_gb:.2f} GB" if free_gb >= 0 else "N/A"
    return (
        f"Hilos WPP: {wpp_threads} | Web: {web_requests} | "
        f"Hijos WPP: {child_txt} | Temp libre: {free_txt}"
    )


def make_temp_view_dir(
    base_temp: Path,
    sniff_id: str,
    index: int,
    total: int,
    pad: int = 4,
) -> Path:
    total_safe = max(1, int(total))
    index_safe = max(1, min(int(index), total_safe))
    tag = f"{index_safe:0{pad}d}-{total_safe:0{pad}d}"
    safe_id = re.sub(r"[^A-Za-z0-9_-]", "_", sniff_id)
    target = Path(base_temp) / f"view_{tag}_{safe_id}"
    target.mkdir(parents=True, exist_ok=True)
    return target


def parse_view_progress(name: str) -> tuple[int, int] | None:
    match = re.search(r"view_(\d+)-(\d+)_", name)
    if not match:
        return None
    return int(match.group(1)), int(match.group(2))


STOP_FLAG_PATH = Path(__file__).resolve().parent / ".wpp_shutdown_requested"
_STOP_MEM = False


def request_shutdown_gate() -> None:
    global _STOP_MEM
    _STOP_MEM = True
    try:
        STOP_FLAG_PATH.write_text("1", encoding="utf-8")
    except Exception:
        pass


def clear_shutdown_gate() -> None:
    global _STOP_MEM
    _STOP_MEM = False
    try:
        if STOP_FLAG_PATH.exists():
            STOP_FLAG_PATH.unlink()
    except Exception:
        pass


def is_shutdown_requested() -> bool:
    if _STOP_MEM:
        return True
    try:
        return STOP_FLAG_PATH.exists()
    except Exception:
        return False
