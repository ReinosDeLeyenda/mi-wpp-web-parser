import asyncio, sys
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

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


@app.get("/api/packet-raw-hex")
def get_packet_raw_hex(file_id: int = 0, packet_number: int = 0, opcode_hex: str = "", filename: str = ""):
    import sqlite3, tempfile, shutil, struct
    from parser_engine import ARCHIVE_EXTS, RAW_SNIFF_EXTS, extract_sniffs_from_archive
    db_filename = filename.strip()
    if not db_filename and file_id:
        conn = sqlite3.connect("sniffs.db")
        row = conn.execute("SELECT filename FROM sniff_files WHERE id = ?", (file_id,)).fetchone()
        conn.close()
        if row:
            db_filename = row[0]
    if not db_filename:
        raise HTTPException(status_code=404, detail="Archivo no encontrado")
    cfg = load_config()
    sdir = os.path.abspath(cfg.get("sniffs_dir", ""))
    db_filename = db_filename.replace("\\", "/")
    arch_rel, inner_name = db_filename.split(" -> ", 1) if " -> " in db_filename else (db_filename, None)
    src_path = os.path.abspath(os.path.join(sdir, arch_rel))
    if not os.path.isfile(src_path):
        raise HTTPException(status_code=404, detail="Archivo fuente no encontrado en disco")

    wdir = tempfile.mkdtemp(dir=cfg.get("temp_dir") or None)
    try:
        pkt_file = None
        low = src_path.lower()
        if low.endswith(RAW_SNIFF_EXTS):
            pkt_file = src_path
        elif low.endswith(ARCHIVE_EXTS):
            extracted = extract_sniffs_from_archive(src_path, wdir)
            pkts = [p for p in extracted if p.lower().endswith(RAW_SNIFF_EXTS)]
            if inner_name:
                stem = os.path.splitext(os.path.basename(inner_name))[0].lower()
                pkt_file = next((p for p in pkts if os.path.splitext(os.path.basename(p))[0].lower() == stem), pkts[0] if pkts else None)
            elif pkts:
                pkt_file = pkts[0]

        if not pkt_file or not os.path.isfile(pkt_file):
            return {"status": "no_raw_pkt", "hex": ""}

        with open(pkt_file, "rb") as f:
            raw = f.read()

        if len(raw) < 20 or raw[:3] != b"PKT":
            return {"status": "unsupported_format", "hex": ""}

        pos = -1
        for probe in range(10, min(len(raw) - 20, 512)):
            if raw[probe:probe+4] in (b"SMSG", b"CMSG"):
                pos = probe
                break
        if pos < 0:
            return {"status": "no_frames", "hex": ""}

        target_op = None
        if opcode_hex:
            try:
                target_op = int(opcode_hex.strip(), 16)
            except Exception:
                target_op = None

        n = len(raw)
        idx = 0
        candidates = {}
        op_matches = []
        while pos + 20 <= n:
            direction = raw[pos:pos+4]
            if direction not in (b"SMSG", b"CMSG"):
                nxt_s = raw.find(b"SMSG", pos + 1)
                nxt_c = raw.find(b"CMSG", pos + 1)
                nxts = [x for x in (nxt_s, nxt_c) if x >= 0]
                if not nxts:
                    break
                pos = min(nxts)
                continue
            pkt_opt_len = struct.unpack("<I", raw[pos+12:pos+16])[0]
            data_len = struct.unpack("<I", raw[pos+16:pos+20])[0]
            data_start = pos + 20 + pkt_opt_len
            if data_start + data_len <= n and data_len >= 2:
                op_val4 = struct.unpack("<I", raw[data_start:data_start+4])[0] if data_len >= 4 else 0xFFFFFFFF
                op_val2 = struct.unpack("<H", raw[data_start:data_start+2])[0]
                op_size = 4 if (raw[:5] == b'PKT\x01\x03' or op_val4 < 0x10000) else 2
                op_val = op_val4 if op_size == 4 else op_val2
                payload_bytes = raw[data_start + op_size : data_start + data_len]
                candidates[idx] = (op_val, payload_bytes)
                if target_op is not None and op_val == target_op:
                    op_matches.append((idx, payload_bytes))
                idx += 1
                pos = data_start + data_len
            else:
                pos += 4

        for cand_idx in (packet_number, packet_number - 1, packet_number + 1):
            if cand_idx in candidates:
                op_v, p_bytes = candidates[cand_idx]
                if target_op is None or op_v == target_op:
                    return {"status": "ok", "hex": p_bytes.hex(" ").upper(), "length": len(p_bytes)}

        if op_matches:
            best_bytes = min(op_matches, key=lambda x: abs(x[0] - packet_number))[1]
            return {"status": "ok_by_opcode", "hex": best_bytes.hex(" ").upper(), "length": len(best_bytes)}

        return {"status": f"not_found(total={idx})", "hex": ""}
    finally:
        shutil.rmtree(wdir, ignore_errors=True)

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
    try:
        from audit_logger import is_request_banned
        banned, ban_msg = is_request_banned(request)
        if banned:
            from fastapi.responses import JSONResponse
            return JSONResponse(status_code=403, content={"detail": f"Access denied: {ban_msg}"})
    except Exception:
        pass
    path = request.url.path
    # Rutas publicas: portada (/), subida (/upload, /api/upload-sniffs), auth (/api/auth/*) y estaticos
    if (
        path in ("/", "/upload", "/api/upload-sniffs")
        or path.startswith("/api/auth/")
        or path.startswith("/logos/")
        or path.startswith("/static/")
    ):
        if path.startswith("/static/programs/") and request.method == "GET":
            try:
                from audit_logger import log_audit_event
                _pu = auth_routes.get_current_user(request)
                _raw_fn = os.path.basename(path)
                _clean_fn = _raw_fn.split("_", 1)[1] if "_" in _raw_fn and len(_raw_fn.split("_", 1)[0]) == 10 else _raw_fn
                log_audit_event(request, "download_program", (_pu.get("username") if _pu else "Invitado"), (_pu.get("role") if _pu else "guest"), _clean_fn)
            except Exception:
                pass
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


@app.get("/api/ai-guessed-catalog")
def get_ai_guessed_catalog():
    import os, re
    base_dir = os.path.join("static", "ai_guess")
    catalog = {}
    if not os.path.isdir(base_dir):
        return catalog
    for ver in os.listdir(base_dir):
        ver_p = os.path.join(base_dir, ver)
        if not os.path.isdir(ver_p):
            continue
        for build in os.listdir(ver_p):
            build_p = os.path.join(ver_p, build)
            if not os.path.isdir(build_p):
                continue
            catalog.setdefault(build, {})
            for d_type in ("SMSG", "CMSG"):
                dir_p = os.path.join(build_p, d_type)
                if not os.path.isdir(dir_p):
                    continue
                for fn in os.listdir(dir_p):
                    if not fn.endswith(".js"):
                        continue
                    raw_op = fn[:-3]
                    clean_op = raw_op[3:] if raw_op.startswith("OP_") else raw_op
                    guessed_name = clean_op
                    try:
                        txt = open(os.path.join(dir_p, fn), "r", encoding="utf-8", errors="ignore").read()
                        m_title = re.search(r'title\s*:\s*["\']([^"\'\[]+)', txt)
                        if m_title:
                            guessed_name = m_title.group(1).strip()
                    except Exception:
                        pass
                    catalog[build][clean_op] = {"isGuessed": True, "guessedName": guessed_name}
    return catalog


@app.get("/api/export-opcode")
def export_opcode_packets(
    expansion: str = "",
    patch: str = "",
    file_id: str = "",
    opcode: str = "",
    search: str = "",
    direction: str = ""
):
    from fastapi.responses import Response
    from database import get_db
    from routers.search_routes import load_packets_list_on_demand, match_boolean_text

    conn = get_db()
    cur = conn.cursor()

    if file_id:
        file_rows = cur.execute(
            "SELECT id, filename, expansion, patch FROM sniff_files WHERE id = ?",
            (int(file_id),)
        ).fetchall()
    else:
        where = ["1=1"]
        params = []
        if expansion and expansion != "all":
            where.append("f.expansion = ?")
            params.append(expansion)
        if patch:
            where.append("f.patch = ?")
            params.append(patch)

        op_clean = opcode.strip()
        if op_clean and not any(tok in op_clean for tok in ("|", "&", "!", "(", ")")):
            where.append("""
                EXISTS (
                    SELECT 1 FROM file_opcodes fo
                    JOIN opcodes o ON o.id = fo.opcode_id
                    WHERE fo.file_id = f.id
                      AND (LOWER(o.opcode) LIKE LOWER(?) OR LOWER(o.opcode_hex) LIKE LOWER(?))
                      AND (? = '' OR o.direction = ?)
                )
            """)
            params.extend([f"%{op_clean}%", f"%{op_clean}%", direction, direction])

        sql = f"SELECT f.id, f.filename, f.expansion, f.patch FROM sniff_files f WHERE {' AND '.join(where)} ORDER BY f.id ASC"
        file_rows = cur.execute(sql, params).fetchall()

    conn.close()

    lines = []
    op_label = opcode.strip() or "ALL_OPCODES"
    scope_label = f"file_id={file_id}" if file_id else f"expansion={expansion or 'ALL'} patch={patch or 'ALL'}"
    total_exported = 0

    for frow in file_rows:
        fid = frow["id"]
        all_pkts = load_packets_list_on_demand(fid)
        matched = [
            pkt for pkt in all_pkts
            if match_boolean_text(opcode, f"{pkt['opcode']} {pkt['opcode_hex']}")
            and (not direction or pkt["direction"] == direction)
            and match_boolean_text(search, pkt["payload"])
        ]
        for pkt in matched:
            total_exported += 1
            lines.append(
                f"[{frow['filename']}] (Build: {frow['patch'] or '?'}) "
                f"Packet #{pkt['packet_number']} | {pkt['direction']} | {pkt['opcode']} ({pkt['opcode_hex']}) | {pkt['timestamp']}"
            )
            lines.append(pkt["payload"] or "")
            lines.append("-" * 90)
            if total_exported >= 25000:
                break
        if total_exported >= 25000:
            break

    header = [
        f"# Exportacion WPP Web Parser | Filtro: {op_label} | Alcance: {scope_label} | Total paquetes: {total_exported}",
        "=" * 90
    ]
    safe_op = re.sub(r"[^A-Za-z0-9_-]+", "_", op_label)
    fname = f"export_{safe_op}_{'file_' + str(file_id) if file_id else 'all_sniffs'}.txt"
    content = chr(10).join(header + lines)
    return Response(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'}
    )



@app.get("/favicon.ico", include_in_schema=False)
def favicon_empty():
    from fastapi.responses import Response
    return Response(status_code=204)
