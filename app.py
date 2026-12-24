from routers.notifications_routes import notifications_router
from routers.programs_routes import programs_router
from datetime import datetime
from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import builtins
import asyncio
import threading
import time
import sys
import os

from database import load_config, save_config
from parsers.versions import load_wow_versions
from routers import parse_routes, search_routes, upload_routes, auth_routes
from fastapi import Request
from fastapi.responses import RedirectResponse, JSONResponse

_orig_print = builtins.print
def ts_print(*args, **kwargs):
    now = datetime.now().strftime("%H:%M:%S")
    if args and isinstance(args[0], str) and args[0].startswith("[") and len(args[0]) > 9 and args[0][9] == "]":
        _orig_print(*args, **kwargs)
    else:
        _orig_print(f"[{now}]", *args, **kwargs)
builtins.print = ts_print

if sys.platform == "win32":
    os.system("")
    def _silence_win_sock_err(loop, context):
        exc = context.get("exception")
        if isinstance(exc, OSError) and getattr(exc, "winerror", None) == 10022:
            return
        loop.default_exception_handler(context)
    try:
        asyncio.get_event_loop().set_exception_handler(_silence_win_sock_err)
    except Exception:
        pass

_boot_cfg = load_config()
if _boot_cfg.get("config_error"):
    print("============================================================", flush=True)
    print(f"[AVISO CRITICO] {_boot_cfg['config_error']}", flush=True)
    print("Corrige config.json o vuelve a guardar tus rutas en la web.", flush=True)
    print("============================================================", flush=True)
else:
    print(f"Configuracion cargada OK (Hilos: {_boot_cfg.get('workers', 8)} | RAM Max: {_boot_cfg.get('max_ram_gb', 8)} GB)", flush=True)
def apply_memory_limit(max_gb: float):
    if sys.platform != "win32":
        return
    try:
        import ctypes
        max_bytes = int(max(1.0, float(max_gb)) * (1024 ** 3))
        min_bytes = min(256 * 1024 * 1024, max_bytes // 4)
        kernel32 = ctypes.windll.kernel32
        handle = kernel32.GetCurrentProcess()
        # QUOTA_LIMITS_HARDWS_MAX_ENABLE = 0x00000004
        kernel32.SetProcessWorkingSetSizeEx(handle, ctypes.c_size_t(min_bytes), ctypes.c_size_t(max_bytes), ctypes.c_ulong(0x00000004))
    except Exception:
        pass

apply_memory_limit(_boot_cfg.get("max_ram_gb", 8.0))

app = FastAPI()
os.makedirs("logos", exist_ok=True)
os.makedirs("static", exist_ok=True)
app.mount("/logos", StaticFiles(directory="logos"), name="logos")
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.middleware("http")
async def add_no_cache_header(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    return response

class SettingsModel(BaseModel):
    wpp_path: str
    sniffs_dir: str
    temp_dir: str
    workers: int = 8
    max_ram_gb: float = 8.0

@app.get("/api/versions")
def api_get_versions():
    return load_wow_versions()

@app.get("/api/settings")
def api_get_settings():
    return load_config()

@app.post("/api/settings")
def api_save_settings(settings: SettingsModel):
    save_config(settings.wpp_path, settings.sniffs_dir, settings.temp_dir, settings.workers, settings.max_ram_gb)
    apply_memory_limit(settings.max_ram_gb)
    return {"status": "ok"}


@app.post("/api/open-sniffs-folder")
async def open_sniffs_folder(request: Request):
    user = auth_routes.get_current_user(request)
    if not user or (user.get("role") or "").lower() not in ("admin", "owner", "propietario"):
        raise HTTPException(status_code=403, detail="Solo administradores o propietario.")
    body = await request.json()
    sub = (body.get("subpath") or "").strip().lstrip("/\\")
    cfg = load_config()
    base_dir = os.path.abspath(cfg.get("sniffs_dir", ""))
    target = os.path.abspath(os.path.join(base_dir, sub)) if sub else base_dir
    if not target.startswith(base_dir) or not os.path.isdir(target):
        target = base_dir
    if os.path.isdir(target):
        os.startfile(target)
        return {"status": "ok", "opened": target}
    raise HTTPException(status_code=404, detail="Carpeta no encontrada.")

@app.get("/api/browse-file")
def browse_file():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk(); root.withdraw(); root.attributes("-topmost", True)
    path = filedialog.askopenfilename(title="Seleccionar WowPacketParser.exe", filetypes=[("Ejecutables", "*.exe"), ("Todos", "*.*")])
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.get("/api/browse-folder")
def browse_folder():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk(); root.withdraw(); root.attributes("-topmost", True)
    path = filedialog.askdirectory(title="Seleccionar carpeta")
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.post("/api/shutdown")
def shutdown_server():
    threading.Thread(target=lambda: (time.sleep(0.3), os._exit(0)), daemon=True).start()
    return {"status": "shutting_down"}

@app.on_event("startup")
async def _configure_win_loop():
    if sys.platform == "win32":
        os.system("")
        loop = asyncio.get_running_loop()
        def _silence_win_sock_err(l, context):
            exc = context.get("exception")
            if isinstance(exc, OSError) and getattr(exc, "winerror", None) == 10022:
                return
            l.default_exception_handler(context)
        loop.set_exception_handler(_silence_win_sock_err)
app.include_router(parse_routes.router)
app.include_router(search_routes.router)
app.include_router(upload_routes.upload_router)
app.include_router(auth_routes.auth_router)
app.include_router(programs_router)
app.include_router(notifications_router)

@app.middleware("http")
async def auth_guard_middleware(request: Request, call_next):
    path = request.url.path
    # Rutas publicas: portada (/), subida (/upload, /api/upload-sniffs), auth (/api/auth/*) y estaticos
    if (
        path in ("/", "/upload", "/api/upload-sniffs")
        or path.startswith("/api/auth/")
        or path.startswith("/static/")
        or path.startswith("/logos/")
    ):
        return await call_next(request)

    user = auth_routes.get_current_user(request)
    if not user:
        if path.startswith("/api/"):
            return JSONResponse(status_code=401, content={"detail": "Debes iniciar sesion para acceder."})
        return RedirectResponse(url="/?login=1", status_code=302)

    return await call_next(request)


@app.get("/", response_class=HTMLResponse)
def index():
    with open("index.html", "r", encoding="utf-8") as f:
        return f.read()


