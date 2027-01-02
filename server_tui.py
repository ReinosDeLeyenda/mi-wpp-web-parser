def _tui_status_tail(active_threads: int, pending_reqs: int, shutting_down: bool) -> str:
    if shutting_down:
        return f"Apagando: esperando {active_threads} hilo(s) y {pending_reqs} peticion(es)..."
    return f"Esperando {active_threads} hilo(s) y {pending_reqs} peticion(es)..."

def _wpp_active_subprocesses() -> list[str]:
    try:
        import subprocess
        cmd = [
            "powershell", "-NoProfile", "-Command",
            "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'wowpacketparser|dotnet|python|uvicorn' } | Select-Object -ExpandProperty Name"
        ]
        out = subprocess.check_output(cmd, text=True, stderr=subprocess.DEVNULL, timeout=4)
        names = [ln.strip() for ln in out.splitlines() if ln.strip()]
        return names
    except Exception:
        return []

import builtins
import collections
import os
import shutil
import socket
import sys
import threading
import time
import webbrowser
from datetime import datetime

import uvicorn

if sys.platform == "win32":
    os.system("")
    import msvcrt

import app as app_module
from database import load_config
from routers import parse_routes
from shutdown_monitor import request_shutdown_gate, is_shutdown_requested

try:
    from routers.telemetry import SHUTDOWN_FLAG, ACTIVE_BATCH_FILES, ACTIVE_BATCH_LOCK, cleanup_orphan_temps, get_real_active_tasks
except Exception:
    SHUTDOWN_FLAG = {"requested": False}
    ACTIVE_BATCH_FILES = {}
    ACTIVE_BATCH_LOCK = threading.Lock()
    cleanup_orphan_temps = None

LOG_BUFFER = collections.deque(maxlen=10)
ACTIVE_HTTP = {"count": 0, "last_path": "-"}
HTTP_LOCK = threading.Lock()
UI_STATE = {"shutting_down": False, "status_msg": "Listo"}

_prev_print = builtins.print


def _tui_print(*args, **kwargs):
    msg = " ".join(str(a) for a in args).strip()
    if msg:
        for line in msg.splitlines():
            LOG_BUFFER.append(line[:110])


builtins.print = _tui_print


class ActivityMiddleware:
    def __init__(self, asgi_app):
        self.asgi_app = asgi_app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.asgi_app(scope, receive, send)
        path = scope.get("path", "")
        is_heavy = not path.startswith("/static/") and path not in ("/api/auth/status", "/api/parse-progress")
        if is_heavy:
            with HTTP_LOCK:
                ACTIVE_HTTP["count"] += 1
                ACTIVE_HTTP["last_path"] = path[:60]
        try:
            await self.asgi_app(scope, receive, send)
        finally:
            if is_heavy:
                with HTTP_LOCK:
                    ACTIVE_HTTP["count"] = max(0, ACTIVE_HTTP["count"] - 1)


wrapped_app = ActivityMiddleware(app_module.app)


def _get_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def _progress_bar(done: int, total: int, width: int = 28) -> str:
    if total <= 0:
        return "[" + ("-" * width) + "]   0%"
    ratio = min(1.0, max(0.0, done / total))
    filled = int(width * ratio)
    pct = int(ratio * 100)
    return f"[{'#' * filled}{'.' * (width - filled)}] {pct:3d}%"


def _render_loop(server: uvicorn.Server, lan_ip: str):
    sys.stdout.write("\033[?25l\033[2J")
    try:
        while not server.should_exit:
            try:
                cfg = load_config()
                prog = getattr(parse_routes, "PARSE_PROGRESS", {}) or {}
                is_parsing = bool(prog.get("active"))
                done = int(prog.get("done") or prog.get("processed") or 0)
                total = int(prog.get("total") or 0)

                temp_dir = cfg.get("temp_dir") or "R:\\"
                try:
                    raw_tasks = get_real_active_tasks(temp_dir)
                except Exception:
                    with ACTIVE_BATCH_LOCK:
                        raw_tasks = list(ACTIVE_BATCH_FILES.keys())

                if isinstance(raw_tasks, dict):
                    task_names = [str(k) for k in raw_tasks.keys()]
                elif isinstance(raw_tasks, (list, tuple, set)):
                    task_names = [
                        t.get("filename", str(t)) if isinstance(t, dict) else str(t)
                        for t in raw_tasks
                    ]
                else:
                    task_names = []

                active_workers = len(task_names)
                max_workers = int(cfg.get("workers") or 8)
                first_task = task_names[0] if task_names else "-"
                cur_file = str(prog.get("current_file") or prog.get("current") or first_task)

                with HTTP_LOCK:
                    http_cnt = ACTIVE_HTTP["count"]
                    last_http = ACTIVE_HTTP["last_path"]

                try:
                    usage = shutil.disk_usage(temp_dir)
                    free_gb = usage.free / (1024 ** 3)
                    tot_gb = usage.total / (1024 ** 3)
                    temp_str = f"{free_gb:.2f} GB libres / {tot_gb:.1f} GB ({temp_dir})"
                except Exception:
                    temp_str = f"N/A ({temp_dir})"

                if UI_STATE["shutting_down"]:
                    state_badge = "\033[91;1m[ APAGANDO DE FORMA SEGURA... ESPERANDO HILOS ]\033[0m"
                elif is_parsing or active_workers > 0:
                    state_badge = "\033[93;1m[ PARSEANDO SNIFFS (NO CERRAR A LO BRUTO) ]\033[0m"
                elif http_cnt > 0:
                    state_badge = f"\033[96;1m[ RENDERIZANDO / PROCESANDO PETICIONES ({http_cnt}) ]\033[0m"
                else:
                    state_badge = "\033[92;1m[ IDLE - EN REPOSO (SEGURO PARA APAGAR) ]\033[0m"

                now_str = datetime.now().strftime("%H:%M:%S")
                lines = [
                    "\033[H",
                    "\033[96m================================================================================\033[0m",
                    f"  \033[1mWoW Packet Parser — Consola de Control\033[0m              Hora: {now_str}",
                    f"  Local: http://127.0.0.1:8000   |   LAN: http://{lan_ip}:8000",
                    "\033[96m================================================================================\033[0m",
                    f"  ESTADO ACTUAL : {state_badge}",
                    f"  HILOS WPP     : {active_workers} / {max_workers} activos   |   PETICIONES PENDIENTES: {http_cnt}",
                    f"  ESPACIO TEMP  : {temp_str}",
                    f"  ACTIVIDAD WEB : {http_cnt} peticion(es) activa(s) | Ultima: {last_http}",
                    "--------------------------------------------------------------------------------",
                    f"  PROGRESO SNIFFS: {_progress_bar(done, total)}  ({done} / {total})",
                    f"  ARCHIVO ACTUAL : {cur_file[:62]}",
                    "--------------------------------------------------------------------------------",
                    "  \033[1mULTIMOS EVENTOS:\033[0m",
                ]

                recent = list(LOG_BUFFER)
                for i in range(10):
                    txt = recent[i] if i < len(recent) else ""
                    lines.append(f"  {txt:<78}")

                lines.extend([
                    "\033[96m================================================================================\033[0m",
                    f"  CONTROLES: \033[93m[Q]\033[0m Apagar seguro   \033[93m[C]\033[0m Limpiar Temp   \033[93m[O]\033[0m Abrir Web   | {UI_STATE['status_msg']}",
                    "\033[96m================================================================================\033[0m",
                ])

                sys.stdout.write("\n".join(lines) + "\033[J")
                sys.stdout.flush()
            except Exception as exc:
                LOG_BUFFER.append(f"[TUI WARN] {exc}")
            time.sleep(0.5)
    finally:
        sys.stdout.write("\033[?25h\n")
        sys.stdout.flush()

def _keyboard_loop(server: uvicorn.Server):
    if sys.platform != "win32":
        return
    while not server.should_exit:
        if msvcrt.kbhit():
            ch = msvcrt.getch()
            if ch in (b"q", b"Q", b"\x1b"):
                if not UI_STATE["shutting_down"]:
                    UI_STATE["shutting_down"] = True
                    UI_STATE["status_msg"] = "Deteniendo cola y cerrando..."
                    SHUTDOWN_FLAG["requested"] = True
                    try:
                        parse_routes.CANCEL_REQUESTED = True
                    except Exception:
                        pass
                    threading.Thread(target=_graceful_shutdown, args=(server,), daemon=True).start()
            elif ch in (b"c", b"C"):
                cfg = load_config()
                if cleanup_orphan_temps and cfg.get("temp_dir"):
                    cleanup_orphan_temps(cfg["temp_dir"], max_age_sec=60)
                    UI_STATE["status_msg"] = "Temp limpiado!"
            elif ch in (b"o", b"O"):
                webbrowser.open("http://127.0.0.1:8000")
                UI_STATE["status_msg"] = "Navegador abierto"
        time.sleep(0.1)


def _graceful_shutdown(server: uvicorn.Server):
    for _ in range(30):
        cfg_sd = load_config()
        try:
            busy_workers = len(get_real_active_tasks(cfg_sd.get("temp_dir") or "R:\\"))
        except Exception:
            with ACTIVE_BATCH_LOCK:
                busy_workers = len(ACTIVE_BATCH_FILES)
        with HTTP_LOCK:
            busy_http = ACTIVE_HTTP["count"]
        if busy_workers == 0 and busy_http == 0:
            break
        UI_STATE["status_msg"] = f"Esperando {busy_workers} hilo(s) y {busy_http} peticion(es)..."
        time.sleep(0.5)

    cfg = load_config()
    if cleanup_orphan_temps and cfg.get("temp_dir"):
        try:
            cleanup_orphan_temps(cfg["temp_dir"], max_age_sec=0)
        except Exception:
            pass
    server.should_exit = True


def main():
    lan_ip = _get_lan_ip()
    config = uvicorn.Config(
        wrapped_app,
        host="0.0.0.0",
        port=8000,
        workers=1,
        proxy_headers=True,
        access_log=False,
        log_level="warning",
    )
    server = uvicorn.Server(config)

    t_ui = threading.Thread(target=_render_loop, args=(server, lan_ip), daemon=True)
    t_kb = threading.Thread(target=_keyboard_loop, args=(server,), daemon=True)
    t_ui.start()
    t_kb.start()

    try:
        server.run()
    except KeyboardInterrupt:
        SHUTDOWN_FLAG["requested"] = True
        server.should_exit = True
    finally:
        builtins.print = _prev_print
        _prev_print("request_shutdown_gate(); Servidor apagado (revisando subprocesos). Si quedan WowPacketParser/dotnet activos, el parseo continua en segundo plano.")


if __name__ == "__main__":
    main()
