from routers.pages_routes import router as pages_router
from routers.world_db_routes import router as world_db_router
import asyncio, sys
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from routers.notifications_routes import notifications_router
from routers.programs_routes import programs_router
from datetime import datetime
from fastapi import FastAPI, HTTPException
import re
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from static_files import CompressedText
from pydantic import BaseModel, Field
from functools import lru_cache
from paths import within_root
import builtins
import asyncio
import sys
import os

from contextlib import closing
from database import get_db, load_config, save_config
from routers.library import library_change
from parsers.versions import load_wow_versions
from routers import parse_routes, search_routes, upload_routes, auth_routes
from fastapi import Request
from access import access_guard

_orig_print = builtins.print
_USER_HOME = os.path.expanduser("~")
def _redact_path(v):
    return v.replace(_USER_HOME, "~") if (isinstance(v, str) and _USER_HOME) else v

def ts_print(*args, **kwargs):
    args = tuple(_redact_path(a) for a in args)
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
app.mount("/static", CompressedText(StaticFiles(directory="static")), name="static")

app.add_middleware(upload_routes.UploadLimits)
app.middleware("http")(access_guard)


class SettingsModel(BaseModel):
    wpp_path: str
    sniffs_dir: str
    temp_dir: str
    workers: int = Field(8, ge=1, le=61 if sys.platform == "win32" else 256)
    max_ram_gb: float = Field(8.0, ge=1, allow_inf_nan=False)
    auto_delete_verified: bool = False
    full_text_index: bool = False

@app.get("/api/versions")
def api_get_versions():
    return load_wow_versions()

@app.get("/api/settings")
def api_get_settings():
    config = load_config()
    return {key: config[key] for key in (*SettingsModel.model_fields, "config_error") if key in config}

@app.post("/api/settings")
@library_change(settings=True)
def api_save_settings(settings: SettingsModel):
    if settings.full_text_index:
        from database import full_text_available
        if not full_text_available():
            raise HTTPException(422, "This SQLite installation lacks FTS5 trigram support.")
    settings.sniffs_dir = settings.sniffs_dir.strip('" ')
    settings.wpp_path = settings.wpp_path.strip('" ')
    settings.temp_dir = settings.temp_dir.strip('" ')
    if not os.path.isdir(settings.sniffs_dir):
        raise HTTPException(422, "Choose an existing capture directory.")
    if settings.wpp_path and not os.path.isfile(settings.wpp_path):
        raise HTTPException(422, "Cannot find the WowPacketParser executable.")
    updated = load_config()
    previous = updated.get("sniffs_dir", "")
    root = os.path.normcase(os.path.realpath(settings.sniffs_dir))
    if not previous or root != os.path.normcase(os.path.realpath(previous)):
        from parsers.archives import SNIFF_EXTS, ARCHIVE_EXTS
        with closing(get_db()) as conn:
            indexed = conn.execute("SELECT 1 FROM sniff_files UNION ALL SELECT 1 FROM parse_stats LIMIT 1").fetchone()
        if indexed or (previous and any(
            ".wpp-quarantine" in dirs or any(name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) for name in files)
            for _, dirs, files in os.walk(previous)
        )):
            raise HTTPException(409, "The current library still has captures or index records. Use a separate installation for another library.")
    temp = os.path.normcase(os.path.realpath(settings.temp_dir))
    try:
        shared = os.path.commonpath([root, temp])
    except ValueError:
        shared = None  # Different Windows drives.
    if shared in (root, temp):
        raise HTTPException(422, "Choose separate capture and temporary directories without nesting them.")
    try:
        os.makedirs(settings.temp_dir, exist_ok=True)
    except OSError as exc:
        raise HTTPException(422, "Cannot create the temporary directory.") from exc
    updated.pop("config_error", None)
    updated.update(settings.model_dump())
    save_config(**updated)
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
    target = within_root(cfg["sniffs_dir"], sub, allow_root=True)
    if not hasattr(os, "startfile"):
        raise HTTPException(400, "Opening folders requires a local Windows desktop.")
    if os.path.isdir(target):
        os.startfile(target)
        return {"status": "ok", "opened": target}
    raise HTTPException(status_code=404, detail="Carpeta no encontrada.")


@app.get("/api/packet-raw-hex")
def get_packet_raw_hex(file_id: int = 0, packet_number: int = 0, opcode_hex: str = "", filename: str = ""):
    import tempfile, shutil, struct, mmap
    from parser_engine import ARCHIVE_EXTS, RAW_SNIFF_EXTS, extract_sniffs_from_archive, choose_archive_member
    db_filename = filename.strip()
    if not db_filename and file_id:
        conn = get_db()
        row = conn.execute("SELECT filename FROM sniff_files WHERE id = ?", (file_id,)).fetchone()
        conn.close()
        if row:
            db_filename = row[0]
    if not db_filename:
        raise HTTPException(status_code=404, detail="Archivo no encontrado")
    cfg = load_config()
    sdir = cfg["sniffs_dir"]
    db_filename = db_filename.replace("\\", "/")
    arch_rel, inner_name = db_filename.split(" -> ", 1) if " -> " in db_filename else (db_filename, None)
    src_path = within_root(sdir, arch_rel)
    if not os.path.isfile(src_path):
        raise HTTPException(status_code=404, detail="Archivo fuente no encontrado en disco")

    os.makedirs(cfg["temp_dir"], exist_ok=True)
    wdir = tempfile.mkdtemp(dir=cfg["temp_dir"])
    try:
        pkt_file = None
        low = src_path.lower()
        if low.endswith(RAW_SNIFF_EXTS):
            pkt_file = src_path
        elif low.endswith(ARCHIVE_EXTS):
            extracted = extract_sniffs_from_archive(src_path, wdir)
            if extracted:
                candidate = choose_archive_member(extracted, wdir, inner_name)
                if candidate.lower().endswith(RAW_SNIFF_EXTS):
                    pkt_file = candidate

        if not pkt_file or not os.path.isfile(pkt_file):
            return {"status": "no_raw_pkt", "hex": ""}

        if not os.path.getsize(pkt_file):
            return {"status": "no_frames", "hex": ""}
        with open(pkt_file, "rb") as f, mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ) as raw:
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
                    if data_len > 32 * 1024**2:
                        raise HTTPException(422, "Packet exceeds the preview size limit.")
                    if abs(idx - packet_number) <= 1:
                        payload_bytes = raw[data_start + op_size : data_start + data_len]
                        candidates[idx] = (op_val, payload_bytes)
                    if idx > packet_number:
                        break
                    idx += 1
                    pos = data_start + data_len
                else:
                    pos += 4

            for cand_idx in (packet_number, packet_number - 1, packet_number + 1):
                if cand_idx in candidates:
                    op_v, p_bytes = candidates[cand_idx]
                    if target_op is None or op_v == target_op:
                        return {"status": "ok", "hex": p_bytes.hex(" ").upper(), "length": len(p_bytes)}

            return {"status": "not_found", "hex": ""}
    finally:
        shutil.rmtree(wdir, ignore_errors=True)

def _browse_path(*, folder: bool):
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    try:
        root.withdraw()
        root.attributes("-topmost", True)
        if folder:
            path = filedialog.askdirectory(title="Select folder")
        else:
            filters = [("Executables", "*.exe")] if os.name == "nt" else []
            path = filedialog.askopenfilename(title="Select WowPacketParser", filetypes=filters + [("All files", "*")])
        return {"path": os.path.normpath(path) if path else ""}
    finally:
        root.destroy()


@app.get("/api/browse-file")
def browse_file():
    return _browse_path(folder=False)

@app.get("/api/browse-folder")
def browse_folder():
    return _browse_path(folder=True)

@app.post("/api/shutdown")
async def shutdown_server():
    from routers.telemetry import graceful_shutdown
    return await graceful_shutdown()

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
app.include_router(pages_router)
app.include_router(world_db_router)
from routers import pools_routes
app.include_router(pools_routes.router)
app.include_router(search_routes.router)
from routers import gameobjects_routes
app.include_router(gameobjects_routes.router)
app.include_router(upload_routes.upload_router)
app.include_router(auth_routes.auth_router)
app.include_router(programs_router)
app.include_router(notifications_router)

@app.get("/", response_class=HTMLResponse)
def index():
    with open("index.html", "r", encoding="utf-8") as f:
        return f.read()


@app.get("/api/ai-guessed-catalog")
@lru_cache(maxsize=1)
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
                    catalog[build][clean_op] = {"isGuessed": True, "guessedName": guessed_name, "version": ver}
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
    from routers.search_routes import match_boolean_text
    from parser_engine import iter_packets_on_demand

    conn = get_db()
    cur = conn.cursor()

    if file_id and (not file_id.isdecimal() or len(file_id) > 18):
        conn.close()
        raise HTTPException(422, "Invalid file identifier.")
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
        if re.fullmatch(r"[a-zA-Z0-9_]+", op_clean) and op_clean.upper() != "NOT":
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

    from io import BytesIO
    op_label = opcode.strip() or "ALL_OPCODES"
    scope_label = f"file_id={file_id}" if file_id else f"expansion={expansion or 'ALL'} patch={patch or 'ALL'}"
    output = BytesIO()
    output.write(f"# WPP Web Parser | Filter: {op_label} | Scope: {scope_label}\n".encode())
    total_exported = 0
    stop_reason = ""
    for frow in file_rows:
        with closing(iter_packets_on_demand(frow["id"])) as packets:
            for pkt in packets:
                if (direction and pkt["direction"] != direction
                        or not match_boolean_text(opcode, f"{pkt['opcode']} {pkt['opcode_hex']}")
                        or not match_boolean_text(search, pkt["payload"])):
                    continue
                heading = (f"[{frow['filename']}] (Build: {frow['patch'] or '?'}) "
                           f"Packet #{pkt['packet_number']} | {pkt['direction']} | {pkt['opcode']} "
                           f"({pkt['opcode_hex']}) | {pkt['timestamp']}\n").encode()
                payload = (pkt["payload"] or "").encode()
                if output.tell() + len(payload) + len(heading) + 256 > search_routes.MAX_PACKET_BYTES:
                    stop_reason = "# Export size limit reached. Narrow the filters.\n"
                    break
                output.write(heading)
                output.write(payload)
                output.write(b"\n" + b"-" * 90 + b"\n")
                total_exported += 1
                if total_exported >= 25000:
                    stop_reason = "# Export limited to the first 25,000 matches.\n"
                    break
        if stop_reason:
            break
    output.write(f"# Packets exported: {total_exported}\n{stop_reason}".encode())
    safe_op = re.sub(r"[^A-Za-z0-9_-]+", "_", op_label)[:80]
    fname = f"export_{safe_op}_{'file_' + str(file_id) if file_id else 'all_sniffs'}.txt"
    content = output.getvalue()
    return Response(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'}
    )


@app.get("/favicon.ico", include_in_schema=False)
def favicon_empty():
    from fastapi.responses import Response
    return Response(status_code=204)
