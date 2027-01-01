from datetime import datetime, timezone
import logging
import os
import shutil
import uuid
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse

from access import ADMIN, ROLES
from audit_logger import ensure_audit_tables, log_audit_event
from database import get_db
from paths import STATE_DIR
from routers.auth_routes import get_current_user
from routers.private_data import WRITE_LOCK, read_json, save_json

programs_router = APIRouter()
DATA_FILE = STATE_DIR / "data/programs.json"
DIRS_FILE = STATE_DIR / "data/program_dirs.json"
UPLOAD_DIR = STATE_DIR / "data/programs"
LEGACY_DIR = Path("static/programs")


def _load_programs():
    return read_json(DATA_FILE, [])


def _directories():
    return {item["id"]: item for item in read_json(DIRS_FILE, [])}


def _visible(user, item, dirs):
    # Older installations wrote a sample entry pointing to the GitHub home page.
    # Keep the metadata intact and show it only once a real destination is set.
    if (item and item.get("id") == "ymir-default" and item.get("name") == "Ymir"
            and item.get("url") == "https://github.com" and item.get("uploaded_by") == "system"
            and not item.get("file_path") and not item.get("dir_id")):
        return False
    seen = set()
    while item:
        if item["id"] in seen or ROLES.get(item.get("visibility", "user"), 99) > ROLES[user["role"]]:
            return False
        seen.add(item["id"])
        parent = item.get("dir_id") or item.get("parent_id")
        if not parent:
            return True
        item = dirs.get(parent)
    return False


def _require_item(user, items, item_id, dirs):
    item = next((x for x in items if x["id"] == item_id), None)
    if not _visible(user, item, dirs):
        raise HTTPException(404, "Item not found.")
    return item


def _check_destination(user, entry, dirs):
    if not entry["name"]:
        raise HTTPException(400, "Enter a name.")
    if not _visible(user, entry, dirs):
        raise HTTPException(403, "Check the visibility, destination and directory hierarchy.")


def _external_url(url):
    url = (url or "").strip()
    try:
        parts = urlsplit(url)
        if parts.scheme in {"https", "http"} and parts.hostname and parts.username is None:
            return url
    except ValueError:
        pass
    # A malformed legacy link should not hide the rest of the catalog.
    return ""


def _has_upload(item):
    # Older versions retained file_path after replacing an upload with an external link.
    # Only the active destination can authorize serving or deleting a stored file.
    path = (item.get("file_path") or "").replace("\\", "/")
    legacy_url = "/static/programs/" + os.path.basename(path)
    return bool(path) and item.get("url") in (legacy_url, _download_url(item))


def _disk_path(item):
    if not _has_upload(item):
        raise HTTPException(404, "Program file not found.")
    path = Path(item.get("file_path", "").replace("\\", "/"))
    if not path.is_file() or path.is_symlink() or path.resolve().parent not in (
        UPLOAD_DIR.resolve(), LEGACY_DIR.resolve()
    ):
        raise HTTPException(404, "Program file not found.")
    return path


def _remove_previous(path):
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logging.warning("Program catalog saved, but its previous file could not be removed.")


def _download_url(item):
    return f"/api/programs/{item['id']}/download"


def _public_item(item):
    result = dict(item)
    result.pop("file_path", None)
    if _has_upload(item):
        result["url"] = _download_url(item)
    else:
        result.pop("filename", None)
        result["url"] = _external_url(item.get("url", ""))
    result["download_url"] = result["url"]
    return result


def _record_download(request, user, item):
    log_audit_event(request, "download_program", user["username"], user["role"], item["name"])


@programs_router.get("/api/programs/{prog_id}/download")
def download_program(prog_id: str, request: Request):
    user = get_current_user(request)
    item = _require_item(user, _load_programs(), prog_id, _directories())
    path = _disk_path(item)
    _record_download(request, user, item)
    filename = item.get("filename") or path.name.removeprefix(prog_id + "_")
    return FileResponse(path, filename=filename, media_type="application/octet-stream")


@programs_router.post("/api/programs/{prog_id}/track-download")
def track_external_program_download(prog_id: str, request: Request):
    user = get_current_user(request)
    item = _require_item(user, _load_programs(), prog_id, _directories())
    if not _has_upload(item) and _external_url(item.get("url", "")):
        _record_download(request, user, item)
    return {"status": "ok"}


from pydantic import BaseModel as _BatchLocalBaseModel

class _LocalWowDirReq(_BatchLocalBaseModel):
    folder_path: str
    visibility: str = "user"

class _CommitWowLocalReq(_BatchLocalBaseModel):
    paths: list[str]
    visibility: str = "user"

def _pe_arch_tag(path_obj: Path) -> str:
    try:
        with open(path_obj, "rb") as f:
            hdr = f.read(4096)
        if hdr[:2] == b"MZ" and len(hdr) >= 0x40:
            pe_off = int.from_bytes(hdr[0x3C:0x40], "little")
            if pe_off + 6 <= len(hdr) and hdr[pe_off:pe_off+4] == b"PE\x00\x00":
                machine = int.from_bytes(hdr[pe_off+4:pe_off+6], "little")
                if machine == 0x8664:
                    return "x64"
                if machine == 0x014C:
                    return "x86"
    except Exception:
        pass
    return ""

def _sha256_file(path_obj: Path) -> str:
    import hashlib
    h = hashlib.sha256()
    with open(path_obj, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def _existing_program_hashes() -> dict[str, str]:
    hashes = {}
    items = _load_programs()
    dirs = _directories()
    for it in items:
        folder_lbl = dirs.get(it.get("dir_id") or "", {}).get("name") or "Root"
        label = f"{it.get('name') or it.get('id')} in [{folder_lbl}]"
        h = (it.get("sha256") or "").lower()
        if h:
            hashes[h] = label
            continue
        fp_str = it.get("file_path") or ""
        if fp_str:
            fp = Path(fp_str)
            if fp.is_file():
                try:
                    h = _sha256_file(fp)
                    hashes[h] = label
                except OSError:
                    pass
    return hashes

@programs_router.get("/api/programs/browse-local-folder")
def browse_local_programs_folder():
    import os, subprocess
    if os.name != "nt":
        return {"path": ""}
    ps = (
        "Add-Type -AssemblyName System.Windows.Forms; "
        "$d = New-Object System.Windows.Forms.FolderBrowserDialog; "
        "$d.Description = 'Select WoW Executables Folder'; "
        "if ($d.ShowDialog() -eq 'OK') { Write-Output $d.SelectedPath }"
    )
    res = subprocess.run(["powershell", "-NoProfile", "-STA", "-Command", ps], capture_output=True, text=True, timeout=120)
    return {"path": (res.stdout or "").strip()}

@programs_router.post("/api/programs/preview-wow-binaries-local")
async def preview_wow_binaries_local(req: _LocalWowDirReq, request: Request):
    from wow_binary_version import detect_wow_binary_version
    import os, re

    user = get_current_user(request)
    if not user or ROLES.get(user["role"], 0) < ADMIN:
        raise HTTPException(403, "Admin role required.")

    src_root = Path(req.folder_path.strip('" ')).resolve()
    if not src_root.is_dir():
        raise HTTPException(400, "Directory does not exist on server.")

    existing_hashes = _existing_program_hashes()
    candidates = []

    for root, _, files in os.walk(src_root):
        for fn in sorted(files):
            low = fn.lower()
            if not low.endswith((".exe", ".app")):
                continue
            if any(skip in low for skip in ("patcher", "uninstall", "updater", "repair", "downloader", "crash", "error", "voiceproxy", "browser")):
                continue
            if not re.match(r"^(wow|world\s*of\s*warcraft)", low):
                continue
            fp = Path(root) / fn
            try:
                size = fp.stat().st_size
                file_hash = _sha256_file(fp)
                info = detect_wow_binary_version(fp)
            except OSError:
                continue

            dup_name = existing_hashes.get(file_hash)
            candidates.append({
                "path": str(fp),
                "filename": fn,
                "size": size,
                "sha256": file_hash,
                "version": info["version"],
                "expansion": info["folder_name"],
                "duplicate_of": dup_name or "",
            })

    if not candidates:
        raise HTTPException(404, "No valid WoW client executables found in that folder.")

    candidates.sort(key=lambda x: (bool(x["duplicate_of"]), x["version"], x["filename"].lower()))
    return {"ok": True, "items": candidates}

@programs_router.post("/api/programs/preview-wow-binaries")
async def preview_wow_binaries_remote(
    request: Request,
    files: list[UploadFile] = File(...),
    user=Depends(get_current_user),
):
    from wow_binary_version import detect_wow_binary_version
    import tempfile

    if ROLES.get(user["role"], 0) < ADMIN:
        raise HTTPException(403, "Admin role required.")

    existing_hashes = _existing_program_hashes()
    candidates = []

    for idx, uf in enumerate(files):
        orig_name = Path(uf.filename or "Wow.exe").name
        suffix = Path(orig_name).suffix.lower() or ".exe"
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            shutil.copyfileobj(uf.file, tmp)
            tmp_path = Path(tmp.name)
        try:
            size = tmp_path.stat().st_size
            file_hash = _sha256_file(tmp_path)
            info = detect_wow_binary_version(tmp_path)
        finally:
            try:
                tmp_path.unlink()
            except OSError:
                pass

        dup_name = existing_hashes.get(file_hash)
        candidates.append({
            "index": idx,
            "filename": orig_name,
            "size": size,
            "sha256": file_hash,
            "version": info["version"],
            "expansion": info["folder_name"],
            "duplicate_of": dup_name or "",
        })

    return {"ok": True, "items": candidates}

@programs_router.post("/api/programs/commit-wow-binaries-local")
async def commit_wow_binaries_local(req: _CommitWowLocalReq, request: Request):
    from fastapi.responses import StreamingResponse
    from wow_binary_version import detect_wow_binary_version
    import json

    user = get_current_user(request)
    if not user or ROLES.get(user["role"], 0) < ADMIN:
        raise HTTPException(403, "Admin role required.")

    if not req.paths:
        raise HTTPException(400, "No files selected for import.")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    vis = req.visibility if req.visibility in ROLES else "user"
    total = len(req.paths)

    def _stream_generator():
        imported = 0
        for idx, raw_p in enumerate(req.paths, start=1):
            src_fp = Path(raw_p)
            if not src_fp.is_file():
                yield json.dumps({"type": "skip", "index": idx, "total": total, "filename": src_fp.name, "reason": "File not found"}) + "\n"
                continue
            try:
                info = detect_wow_binary_version(src_fp)
                file_hash = _sha256_file(src_fp)
                size = src_fp.stat().st_size
            except OSError as exc:
                yield json.dumps({"type": "skip", "index": idx, "total": total, "filename": src_fp.name, "reason": str(exc)}) + "\n"
                continue

            orig_name = src_fp.name
            ext = src_fp.suffix.lower() or ".exe"
            ver_clean = str(info.get("version") or "").strip()
            pid = uuid.uuid4().hex[:12]

            if ver_clean and ver_clean != "unknown":
                safe_ver = "".join(c for c in ver_clean if c.isalnum() or c in "._-")
                suffix_arch = _pe_arch_tag(src_fp if "src_fp" in locals() else dest_path); candidate = f"wow.{safe_ver}{suffix_arch}{ext}"
                counter = 2
                while (UPLOAD_DIR / candidate).exists():
                    candidate = f"wow.{safe_ver}{suffix_arch}_{counter}{ext}"
                    counter += 1
                stored_name = candidate
                orig_name = candidate
            else:
                stored_name = f"{pid}{ext}"

            dest_path = UPLOAD_DIR / stored_name
            try:
                shutil.copy2(src_fp, dest_path)
            except OSError as exc:
                yield json.dumps({"type": "skip", "index": idx, "total": total, "filename": src_fp.name, "reason": str(exc)}) + "\n"
                continue

            now_iso = datetime.now(timezone.utc).isoformat()
            folder_name = info["folder_name"]

            with WRITE_LOCK:
                dirs_list = read_json(DIRS_FILE, [])
                items_list = _load_programs()
                dir_obj = next((d for d in dirs_list if not d.get("parent_id") and d.get("name") == folder_name), None)
                if not dir_obj:
                    dir_obj = {
                        "id": f"wow-{info['exp_code'].lower()}",
                        "name": folder_name,
                        "parent_id": None,
                        "visibility": vis,
                        "created_at": now_iso,
                        "created_by": user["username"],
                    }
                    dirs_list.append(dir_obj)
                    save_json(DIRS_FILE, dirs_list)

                display_name = f"{info['version']} - {orig_name}" if info["version"] != "unknown" else orig_name
                entry = {
                    "id": pid,
                    "name": display_name,
                    "description": f"WoW {info['version']} (Build {info['build']}) - {orig_name}",
                    "dir_id": dir_obj["id"],
                    "file_path": str(dest_path),
                    "url": f"/api/programs/{pid}/download",
                    "original_filename": orig_name,
                    "sha256": file_hash,
                    "size": size,
                    "visibility": vis,
                    "uploaded_at": now_iso,
                    "uploaded_by": user["username"],
                }
                items_list.append(entry)
                save_json(DATA_FILE, items_list)

            imported += 1
            yield json.dumps({
                "type": "item",
                "index": idx,
                "total": total,
                "filename": orig_name,
                "version": info["version"],
                "expansion": folder_name,
            }) + "\n"

        yield json.dumps({"type": "done", "count": imported, "total": total}) + "\n"

    return StreamingResponse(_stream_generator(), media_type="application/x-ndjson")


class _CheckHashesReq(_BatchLocalBaseModel):
    items: list[dict]

@programs_router.post("/api/programs/check-wow-hashes")
async def check_wow_hashes(req: _CheckHashesReq, request: Request):
    user = get_current_user(request)
    if not user or ROLES.get(user["role"], 0) < ADMIN:
        raise HTTPException(403, "Admin role required.")
    existing = _existing_program_hashes()
    out = []
    for it in req.items:
        h = (it.get("sha256") or "").lower()
        out.append({
            "index": it.get("index"),
            "filename": it.get("filename"),
            "size": it.get("size", 0),
            "sha256": h,
            "version": it.get("version") or "pending",
            "expansion": it.get("expansion") or "Auto-detect on upload",
            "duplicate_of": existing.get(h, ""),
        })
    return {"ok": True, "items": out}

@programs_router.get("/api/programs")
def list_programs(request: Request):
    user = get_current_user(request)
    dirs = _directories()
    manage = ROLES[user["role"]] >= ADMIN
    ensure_audit_tables()
    with closing(get_db()) as conn:
        counts = dict(conn.execute("""SELECT target_item, COUNT(*) FROM server_audit_logs
            WHERE event_type='download_program' GROUP BY target_item"""))
    programs = []
    for item in _load_programs():
        if _visible(user, item, dirs):
            name = item["name"]
            legacy = os.path.basename((item.get("url") or "").split("?")[0]).removeprefix(item["id"] + "_")
            count = sum(counts.get(key, 0) for key in {name, legacy} if key)
            programs.append(dict(_public_item(item), can_manage=manage, download_count=count))
    return {
        "programs": programs,
        "directories": [dict(d, can_manage=manage) for d in dirs.values() if _visible(user, d, dirs)],
        "can_manage_dirs": manage,
        "user": {"username": user["username"], "role": user["role"]},
    }


def _directory_fields(name: str = Form(...), description: str = Form(""),
                      visibility: str = Form("user"), parent_id: str = Form("")):
    return dict(name=name.strip(), description=description.strip(), visibility=visibility, parent_id=parent_id.strip())


@programs_router.post("/api/program-dirs")
def create_program_dir(request: Request, fields: dict = Depends(_directory_fields)):
    user = get_current_user(request)
    with WRITE_LOCK:
        dirs = _directories()
        item = dict(fields, id="dir-" + uuid.uuid4().hex[:12], created_by=user["username"], created_at=datetime.now(timezone.utc).isoformat())
        _check_destination(user, item, dirs)
        save_json(DIRS_FILE, [*dirs.values(), item])
    log_audit_event(request, "create_program_dir", user["username"], user["role"], item["name"])
    return {"status": "ok", "directory": item}


@programs_router.put("/api/program-dirs/{dir_id}")
def update_program_dir(dir_id: str, request: Request, fields: dict = Depends(_directory_fields)):
    user = get_current_user(request)
    with WRITE_LOCK:
        dirs = _directories()
        item = _require_item(user, dirs.values(), dir_id, dirs)
        item.update(fields)
        _check_destination(user, item, dirs)
        save_json(DIRS_FILE, list(dirs.values()))
    return {"status": "ok", "directory": item}


@programs_router.delete("/api/program-dirs/{dir_id}")
def delete_program_dir(dir_id: str, request: Request):
    user = get_current_user(request)
    with WRITE_LOCK:
        dirs = _directories()
        item = _require_item(user, dirs.values(), dir_id, dirs)
        if any(d.get("parent_id") == dir_id for d in dirs.values()) or any(
            p.get("dir_id") == dir_id for p in _load_programs()
        ):
            raise HTTPException(409, "Move the contents out before deleting this directory.")
        del dirs[dir_id]
        save_json(DIRS_FILE, list(dirs.values()))
    log_audit_event(request, "delete_program_dir", user["username"], user["role"], item["name"])
    return {"status": "ok"}


def _program_fields(name: str = Form(...), tag: str = Form("Utility"), description: str = Form(""),
                    visibility: str = Form("user"), dir_id: str = Form("")):
    return dict(name=name.strip(), tag=tag.strip() or "Utility", description=description.strip(),
                visibility=visibility, dir_id=dir_id.strip())


def _store_item(request, fields, url, file, prog_id=None):
    user = get_current_user(request)
    with WRITE_LOCK:
        dirs = _directories()
        items = _load_programs()
        if prog_id:
            target = _require_item(user, items, prog_id, dirs)
        else:
            target = dict(id=uuid.uuid4().hex[:12], uploaded_by=user["username"], created_at=datetime.now(timezone.utc).isoformat())
            items.append(target)
        target.update(fields)
        _check_destination(user, target, dirs)
        url = url.strip()
        replacement = bool(file and file.filename)
        change_url = bool(url and url != _download_url(target))
        previous = _disk_path(target) if _has_upload(target) and (replacement or change_url) else None
        if replacement:
            UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
            dest = UPLOAD_DIR / uuid.uuid4().hex
            name = file.filename.replace("\\", "/").split("/")[-1]
            if not name or any(ord(c) < 32 for c in name):
                raise HTTPException(400, "Invalid file name.")
            stream = dest.open("xb")
            try:
                with stream:
                    shutil.copyfileobj(file.file, stream)
                    stream.flush()
                    os.fsync(stream.fileno())
                target.update(file_path=str(dest), filename=name, url=_download_url(target))
                save_json(DATA_FILE, items)
            except Exception:
                dest.unlink(missing_ok=True)
                raise
        else:
            if change_url or not _has_upload(target):
                link = _external_url(url or target.get("url", ""))
                if not link:
                    raise HTTPException(400, "Provide an HTTP(S) link or upload a file.")
                target.update(url=link, file_path="")
                target.pop("filename", None)
            save_json(DATA_FILE, items)
        if previous:
            _remove_previous(previous)
    if not prog_id:
        log_audit_event(request, "upload_program", user["username"], user["role"], target["name"])
    return {"status": "ok", "program": _public_item(target)}


@programs_router.post("/api/programs")
def create_program(request: Request, fields: dict = Depends(_program_fields), url: str = Form(""),
                   file: UploadFile | None = File(None)):
    return _store_item(request, fields, url, file)


@programs_router.put("/api/programs/{prog_id}")
def update_program(prog_id: str, request: Request, fields: dict = Depends(_program_fields),
                   url: str = Form(""), file: UploadFile | None = File(None)):
    return _store_item(request, fields, url, file, prog_id)


@programs_router.delete("/api/programs/{prog_id}")
def delete_program(prog_id: str, request: Request):
    with WRITE_LOCK:
        items = _load_programs()
        target = _require_item(get_current_user(request), items, prog_id, _directories())
        path = _disk_path(target) if _has_upload(target) else None
        items.remove(target)
        save_json(DATA_FILE, items)
        if path:
            _remove_previous(path)
    return {"status": "ok"}

from pydantic import BaseModel

class ProgramsBatchReq(BaseModel):
    action: str
    program_ids: list[str] = []
    dir_ids: list[str] = []
    target_dir_id: str = ""
    visibility: str = ""

@programs_router.post("/api/programs/batch")
def batch_programs_action(req: ProgramsBatchReq, request: Request):
    user = get_current_user(request)
    if req.action not in ("move", "visibility", "delete"):
        raise HTTPException(400, "Unsupported batch action.")
    prog_set = set(req.program_ids)
    dir_set = set(req.dir_ids)
    if not prog_set and not dir_set:
        raise HTTPException(400, "Select at least one item.")

    with WRITE_LOCK:
        dirs = _directories()
        items = _load_programs()
        target_progs = [_require_item(user, items, pid, dirs) for pid in prog_set]
        target_dirs = [_require_item(user, dirs.values(), did, dirs) for did in dir_set]

        if req.action == "move":
            dest_id = req.target_dir_id.strip()
            if dest_id and dest_id not in dirs:
                raise HTTPException(404, "Target folder not found.")
            for d in target_dirs:
                if d["id"] == dest_id:
                    raise HTTPException(400, "Cannot move a folder into itself.")
                d["parent_id"] = dest_id
                _check_destination(user, d, dirs)
            for p in target_progs:
                p["dir_id"] = dest_id
                _check_destination(user, p, dirs)
            save_json(DIRS_FILE, list(dirs.values()))
            save_json(DATA_FILE, items)

        elif req.action == "visibility":
            vis = req.visibility.strip().lower()
            if vis not in ("user", "admin", "owner"):
                raise HTTPException(400, "Invalid visibility.")
            for d in target_dirs:
                d["visibility"] = vis
                _check_destination(user, d, dirs)
            for p in target_progs:
                p["visibility"] = vis
                _check_destination(user, p, dirs)
            save_json(DIRS_FILE, list(dirs.values()))
            save_json(DATA_FILE, items)

        elif req.action == "delete":
            # Expand all descendant directories so deleting a folder removes its selected subtree cleanly
            expanded_dirs = set(dir_set)
            changed = True
            while changed:
                changed = False
                for d in dirs.values():
                    if d["id"] not in expanded_dirs and (d.get("parent_id") or "") in expanded_dirs:
                        _require_item(user, dirs.values(), d["id"], dirs)
                        expanded_dirs.add(d["id"])
                        changed = True
            extra_progs = [p for p in items if (p.get("dir_id") or "") in expanded_dirs and p["id"] not in prog_set]
            for p in extra_progs:
                _require_item(user, items, p["id"], dirs)
            all_del_progs = target_progs + extra_progs
            files_to_remove = [_disk_path(p) for p in all_del_progs if _has_upload(p)]
            del_prog_ids = {p["id"] for p in all_del_progs}
            items = [p for p in items if p["id"] not in del_prog_ids]
            for did in expanded_dirs:
                dirs.pop(did, None)
            save_json(DATA_FILE, items)
            save_json(DIRS_FILE, list(dirs.values()))
            for fp in files_to_remove:
                _remove_previous(fp)

    return {"status": "ok"}

@programs_router.post("/api/programs/batch-wow-binaries")
async def batch_upload_wow_binaries(
    request: Request,
    files: list[UploadFile] = File(...),
    visibility: str = Form("user"),
    user=Depends(get_current_user),
):
    from wow_binary_version import detect_wow_binary_version
    if ROLES.get(user["role"], 0) < ADMIN:
        raise HTTPException(403, "Admin role required.")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    now_iso = datetime.now(timezone.utc).isoformat()

    with WRITE_LOCK:
        dirs_list = read_json(DIRS_FILE, [])
        items_list = _load_programs()
        dirs_by_name = {d.get("name"): d for d in dirs_list if not d.get("parent_id")}

        for uf in files:
            orig_name = Path(uf.filename or "Wow.exe").name
            ext = Path(orig_name).suffix.lower() or ".exe"
            pid = uuid.uuid4().hex[:12]
            stored_name = f"{pid}{ext}"
            dest_path = UPLOAD_DIR / stored_name
            with dest_path.open("wb") as out_f:
                shutil.copyfileobj(uf.file, out_f)

            info = detect_wow_binary_version(dest_path)
            folder_name = info["folder_name"]
            dir_obj = dirs_by_name.get(folder_name)
            if not dir_obj:
                dir_obj = {
                    "id": f"wow-{info['exp_code'].lower()}",
                    "name": folder_name,
                    "parent_id": None,
                    "visibility": visibility if visibility in ROLES else "user",
                    "created_at": now_iso,
                    "created_by": user["username"],
                }
                dirs_list.append(dir_obj)
                dirs_by_name[folder_name] = dir_obj

            display_name = f"{info['version']} - {orig_name}" if info["version"] != "unknown" else orig_name
            entry = {
                "id": pid,
                "name": display_name,
                "description": f"WoW {info['version']} (Build {info['build']}) - {orig_name}",
                "dir_id": dir_obj["id"],
                "file_path": str(dest_path),
                "url": f"/api/programs/{pid}/download",
                "original_filename": orig_name,
                "size": dest_path.stat().st_size,
                "visibility": visibility if visibility in ROLES else "user",
                "uploaded_at": now_iso,
                "uploaded_by": user["username"],
            }
            items_list.append(entry)
            results.append({
                "filename": orig_name,
                "version": info["version"],
                "expansion": folder_name,
                "display_name": display_name,
            })

        save_json(DIRS_FILE, dirs_list)
        save_json(DATA_FILE, items_list)

    return {"ok": True, "count": len(results), "items": results}