from audit_logger import log_audit_event
from pathlib import Path
import logging
import threading
import anyio
from starlette.formparsers import MultiPartException
from fastapi import BackgroundTasks, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse
from starlette.datastructures import Headers
from paths import within_root
from fastapi import Request
from routers import auth_routes
from routers.notifications_routes import load_notif_config, notify_event, record_sniff_uploader
import os
import re
import shutil
import struct
import tempfile
import subprocess
from fastapi import APIRouter, UploadFile, File, Form
from database import load_config
from routers.library import capture_upload, library_change
from parsers.archives import ARCHIVE_EXTS, SNIFF_EXTS, SQLITE_EXTS, SEVEN_ZIP_EXE, extract_all_nested
from parsers.awps_converter import awps_records
from parsers.sqlite_handler import SIDECAR_HINT, open_capture, sidecar_owner
from parsers.txt_pkt_handler import HEADER_REGEX

upload_router = APIRouter()
MAX_UPLOAD = int(os.getenv("WPP_MAX_UPLOAD_MIB", "512")) * 1024**2
MAX_FILES = 50
log = logging.getLogger(__name__)


class UploadLimits:
    """Require bounded requests before FastAPI spools multipart files."""

    def __init__(self, app):
        self.app = app
        self.slots = threading.BoundedSemaphore(int(os.getenv("WPP_UPLOAD_SLOTS", "2")))

    async def __call__(self, scope, receive, send):
        if (scope["type"] != "http" or scope["method"] not in ("POST", "PUT")
                or not scope["path"].startswith(("/api/upload-sniffs", "/api/programs"))):
            return await self.app(scope, receive, send)
        headers = Headers(scope=scope)
        size = headers.get("content-length", "")
        if not size.isdecimal() or len(size) > 19 or "transfer-encoding" in headers:
            error = JSONResponse({"detail": "A known upload size is required."}, 411)
        elif int(size) > MAX_UPLOAD:
            error = JSONResponse({"detail": "Upload exceeds the server limit."}, 413)
        elif not self.slots.acquire(blocking=False):
            error = JSONResponse({"detail": "Upload queue full. Try again shortly."}, 429)
        else:
            remaining = int(size)

            async def read_chunk():
                nonlocal remaining
                try:
                    with anyio.fail_after(60):
                        message = await receive()
                except TimeoutError as exc:
                    raise MultiPartException("Upload timed out.") from exc
                remaining -= len(message.get("body", b""))
                if remaining < 0:
                    raise MultiPartException("Upload exceeded the declared length.")
                return message

            try:
                return await self.app(scope, read_chunk, send)
            finally:
                self.slots.release()
        await error(scope, receive, send)


def _count_pkt_packets(pkt_path: str) -> int:
    try:
        sz = os.path.getsize(pkt_path)
        if sz < 66:
            return 0
        with open(pkt_path, "rb") as f:
            hdr = f.read(66)
            if not hdr.startswith(b"PKT"):
                return 0
            opt_len = struct.unpack("<I", hdr[62:66])[0]
            pos = 66 + opt_len
            if pos > sz:
                return 0
            f.seek(pos)
            cnt = 0
            while pos + 20 <= sz:
                rh = f.read(20)
                if len(rh) < 20:
                    break
                direction, _c, _t, ropt, dlen = struct.unpack("<4sIIII", rh)
                if direction not in (b"SMSG", b"CMSG", b"BN  ") or dlen < 4 or ropt > 1024 * 1024 or dlen > 32 * 1024 * 1024:
                    break
                nxt = pos + 20 + ropt + dlen
                if nxt > sz:
                    break
                f.seek(nxt)
                pos = nxt
                cnt += 1
            return cnt if pos == sz else 0
    except Exception:
        return 0
def packet_count(path: Path) -> int:
    ext = path.suffix.lower()
    if ext == ".txt":
        with path.open(encoding="utf-8-sig", errors="replace") as f:
            return sum(1 for line in f if HEADER_REGEX.match(line))
    if ext in (".pkt", ".bin"):
        return _count_pkt_packets(path)
    if ext == ".awps":
        return sum(1 for _ in awps_records(path))
    if ext in SQLITE_EXTS:
        with open_capture(path) as conn:
            tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            for table in ("packets", "packet", "sniff_data", "packet_index"):
                if table in tables:
                    cols = {r[1].lower() for r in conn.execute(f"PRAGMA table_info({table})")}
                    if not cols.intersection({"opcode", "opcode_id", "name"}):
                        return 0
                    return conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    return 0


def _detect_destination_folder(sdir: str, filename: str, manual_subdir: str = "") -> str:
    if manual_subdir and manual_subdir.strip():
        dest = within_root(sdir, manual_subdir.strip())
        os.makedirs(dest, exist_ok=True)
        return dest

    m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", filename)
    if m:
        b = m.group(1)
        for root, dirs, _ in os.walk(sdir):
            for d in dirs:
                if d.endswith(f"_{b}") or d == b:
                    return within_root(sdir, os.path.relpath(os.path.join(root, d), sdir))
        dest = within_root(sdir, f"Uploaded/Build_{b}")
        os.makedirs(dest, exist_ok=True)
        return dest

    dest = within_root(sdir, "Uploaded")
    os.makedirs(dest, exist_ok=True)
    return dest

def _publish(source, folder, name):
    """Publish only complete uploads and never replace an existing capture."""
    dest = Path(folder) / name
    with tempfile.NamedTemporaryFile(dir=folder, suffix=".partial", delete=False) as staged:
        try:
            with open(source, "rb") as f:
                shutil.copyfileobj(f, staged, length=1024**2)
            staged.close()
            n = 0
            while True:
                target = dest if not n else dest.with_name(f"{dest.stem}_{n}{dest.suffix}")
                try:
                    if os.name == "nt":
                        # Windows rename fails atomically when the target already exists.
                        os.rename(staged.name, target)
                    else:
                        os.link(staged.name, target)
                    return target
                except FileExistsError:
                    n += 1
        finally:
            staged.close()
            try:
                Path(staged.name).unlink(missing_ok=True)
            except OSError:
                log.warning("Cannot remove upload staging file", exc_info=True)


def _save_capture(item, work, sdir, subdir, intact):
    dest = _detect_destination_folder(sdir, item.name, subdir)
    relative = Path(dest).relative_to(sdir)
    if intact:
        return str(relative / _publish(item, dest, item.name).name)
    with tempfile.TemporaryDirectory(dir=work, ignore_cleanup_errors=True) as scratch:
        archive = Path(scratch) / "capture.7z"
        if SEVEN_ZIP_EXE:
            subprocess.run([SEVEN_ZIP_EXE, "a", "-t7z", "-mx=5", "-spd", "--", str(archive), str(item)],
                           check=True, timeout=600, capture_output=True)
        else:
            import py7zr
            with py7zr.SevenZipFile(archive, "w") as z:
                z.write(item, arcname=item.name)
        return str(relative / _publish(archive, dest, item.stem + ".7z").name)


def _process_upload(up, work, sdir, subdir):
    name = up.filename or ""
    if not name or "/" in name or "\\" in name or " -> " in name:
        raise HTTPException(400, "Invalid upload name.")
    source = Path(within_root(work, name))
    if not name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
        raise HTTPException(422, "Unsupported capture format.")
    with source.open("xb") as out:
        shutil.copyfileobj(up.file, out, length=1024**2)
    packed = name.lower().endswith(ARCHIVE_EXTS)
    if packed:
        extracted = Path(work).resolve() / "extracted"
        extracted.mkdir()
        contents = [Path(p) for p in extract_all_nested(source, extracted)]
    else:
        contents = [source]
    if not contents:
        raise HTTPException(422, "Empty archive.")
    accepted = []
    for path in contents:
        count = packet_count(path)
        if count >= 100:
            member = path.relative_to(extracted / "step_0").as_posix() if packed else name
            accepted.append((path, count, member))
    if not accepted:
        raise HTTPException(422, "No supported captures with at least 100 valid packets.")
    intact = packed and len(contents) == 1
    saved = []
    for path, count, _ in accepted:
        try:
            output = _save_capture(source if intact else path, work, sdir, subdir, intact)
        except Exception:
            if not saved:
                raise
            log.exception("Stopped after saving %d archive members", len(saved))
            break
        saved.append((output, count))
    result = {"file": name, "status": "accepted", "packets": sum(n for _, n in saved),
              "saved_as": [relative for relative, _ in saved], "skipped": len(contents) - len(accepted)}
    if len(saved) < len(accepted):
        result.update(status="partial", reason="Could not save all captures. Check storage and permissions.",
                      not_saved=[member for _, _, member in accepted[len(saved):]])
    return result, saved


@upload_router.post("/api/upload-sniffs")
@capture_upload()
def upload_sniffs(request: Request, background: BackgroundTasks, files: list[UploadFile] = File(...),
                  target_subdir: str = Form("")):
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    if not sdir or not os.path.isdir(sdir):
        raise HTTPException(503, "The owner must configure a capture folder first.")
    sdir = str(Path(sdir).resolve())
    if len(files) > MAX_FILES:
        raise HTTPException(413, f"Upload at most {MAX_FILES} files per batch.")
    try:
        os.makedirs(cfg["temp_dir"], exist_ok=True)
    except OSError as exc:
        raise HTTPException(503, "Temporary storage is unavailable.") from exc
    u = auth_routes.get_current_user(request)
    uploader_name = u["username"] if u else "Guest"
    results, accepted_rel_paths = [], []
    active = {name.casefold() for up in files if (name := sidecar_owner(up.filename or ""))}
    for up in files:
        try:
            if sidecar_owner(up.filename or "") or (up.filename or "").casefold() in active:
                raise HTTPException(409, SIDECAR_HINT)
            with tempfile.TemporaryDirectory(dir=cfg["temp_dir"], ignore_cleanup_errors=True) as work:
                result, saved = _process_upload(up, work, sdir, target_subdir)
            results.append(result)
            accepted_rel_paths.extend(saved)
        except HTTPException as exc:
            results.append({"file": up.filename, "status": "rejected", "reason": exc.detail})
        except Exception:
            log.exception("Failed to process uploaded capture")
            results.append({"file": up.filename, "status": "rejected", "reason": "Cannot process this capture."})

    for rel_p, _ in accepted_rel_paths:
        record_sniff_uploader(rel_p, uploader_name)
        log_audit_event(request, "upload_sniff", uploader_name, (u.get("role") if u else "guest"), rel_p)

    if accepted_rel_paths:
        ncfg = load_notif_config()
        ev = ncfg.get("events", {})
        if ev.get("on_upload", False):
            lines = []
            fields = [{"name": "👤 Uploader", "value": uploader_name, "inline": True}]
            for rel_p, pkts in accepted_rel_paths:
                full_p = os.path.join(sdir, rel_p)
                try:
                    sz_mb = round(os.path.getsize(full_p) / (1024 * 1024), 2)
                except OSError:
                    sz_mb = "?"
                lines.append(f"• `{rel_p}` ({pkts:,} paq. | {sz_mb} MB)")
            msg_txt = f"Subido por: **{uploader_name}**\n" + "\n".join(lines)
            try:
                notify_event("on_upload", "⬆️ Nuevo Sniff Subido", msg_txt, fields=fields, color=3066993)
            except Exception:
                log.exception("Unable to send upload notification")

        if ev.get("auto_parse_on_upload", False):
            @library_change(wait=True)
            def _bg_auto_parse(paths_list):
                from parser_engine import process_single_entry
                current = load_config()
                if not current["sniffs_dir"] or Path(current["sniffs_dir"]).resolve() != Path(sdir):
                    log.warning("Library changed. Import the uploaded captures manually.")
                    return
                for rp, _ in paths_list:
                    try:
                        process_single_entry(rp, current["wpp_path"], sdir, current["temp_dir"])
                    except Exception:
                        log.exception("Automatic indexing failed")

            background.add_task(_bg_auto_parse, accepted_rel_paths)

    return {"status": "ok", "results": results}

@upload_router.get("/search", response_class=HTMLResponse)
def serve_search_page():
    with open("search.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read(), headers={"Cache-Control": "no-store"})

@upload_router.get("/upload", response_class=HTMLResponse)
def serve_upload_page():
    with open("upload.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read(), headers={"Cache-Control": "no-store"})

