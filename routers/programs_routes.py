from audit_logger import log_audit_event
import os, json, uuid, shutil
from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException
from routers import auth_routes
from database import get_db

programs_router = APIRouter()
DATA_FILE = os.path.join("data", "programs.json")
DIRS_FILE = os.path.join("data", "program_dirs.json")
UPLOAD_DIR = os.path.join("static", "programs")
os.makedirs("data", exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)

DEFAULT_PROGRAMS = [
    {
        "id": "ymir-default",
        "name": "Ymir",
        "tag": "Sniffer",
        "description": "Herramienta de captura de paquetes de red (sniffer) para World of Warcraft compatible con múltiples versiones y expansiones.",
        "url": "https://github.com",
        "file_path": "",
        "visibility": "user",
        "dir_id": "",
        "uploaded_by": "system"
    }
]

def _load_programs():
    if not os.path.isfile(DATA_FILE):
        _save_programs(DEFAULT_PROGRAMS)
        return list(DEFAULT_PROGRAMS)
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return list(DEFAULT_PROGRAMS)

def _save_programs(items):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)

def _load_dirs():
    if not os.path.isfile(DIRS_FILE):
        return []
    try:
        with open(DIRS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []

def _save_dirs(dirs):
    with open(DIRS_FILE, "w", encoding="utf-8") as f:
        json.dump(dirs, f, ensure_ascii=False, indent=2)

def _role_level(role: str) -> int:
    r = (role or "user").lower()
    if r in ("owner", "propietario"):
        return 3
    if r == "admin":
        return 2
    return 1

def _is_admin_or_owner(user: dict | None) -> bool:
    return bool(user and _role_level(user.get("role", "user")) >= 2)

def _can_view(user: dict | None, visibility: str) -> bool:
    if not user:
        return False
    lvl = _role_level(user.get("role", "user"))
    vis = (visibility or "user").lower()
    if vis in ("owner", "propietario"):
        return lvl >= 3
    if vis == "admin":
        return lvl >= 2
    return lvl >= 1

def _can_manage(user: dict | None, item: dict) -> bool:
    if not user:
        return False
    if _is_admin_or_owner(user):
        return True
    return (item.get("uploaded_by") or "").lower() == (user.get("username") or "").lower()


def _get_program_download_counts() -> dict[str, int]:
    counts: dict[str, int] = {}
    try:
        conn = get_db()
        rows = conn.execute(
            "SELECT target_item, COUNT(*) AS cnt FROM server_audit_logs WHERE event_type = 'download_program' GROUP BY target_item"
        ).fetchall()
        conn.close()
        for r in rows:
            key = (r["target_item"] or "").strip()
            if key:
                counts[key] = int(r["cnt"] or 0)
    except Exception:
        pass
    return counts

@programs_router.post("/api/programs/{prog_id}/track-download")
def track_external_program_download(prog_id: str, request: Request):
    user = auth_routes.get_current_user(request)
    items = _load_programs()
    target = next((x for x in items if x["id"] == prog_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Programa no encontrado")
    url = (target.get("url") or "").strip()
    if not url.startswith("/static/programs/"):
        uname = user.get("username") if user else "Invitado"
        urole = user.get("role") if user else "guest"
        log_audit_event(request, "download_program", uname, urole, target["name"])
    return {"status": "ok"}

@programs_router.get("/api/programs")
def list_programs(request: Request):
    user = auth_routes.get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="No autenticado")
    items = _load_programs()
    dirs = _load_dirs()
    can_manage_dirs = _is_admin_or_owner(user)

    visible_dirs = []
    allowed_dir_ids = set()
    for d in dirs:
        if _can_view(user, d.get("visibility", "user")):
            entry = dict(d)
            entry["parent_id"] = (entry.get("parent_id") or "").strip()
            entry["can_manage"] = can_manage_dirs
            visible_dirs.append(entry)
            allowed_dir_ids.add(d["id"])
    for entry in visible_dirs:
        if entry["parent_id"] and entry["parent_id"] not in allowed_dir_ids:
            entry["parent_id"] = ""

    dl_counts = _get_program_download_counts()
    visible = []
    for it in items:
        if _can_view(user, it.get("visibility", "user")):
            entry = dict(it)
            did = entry.get("dir_id") or ""
            if did and did not in allowed_dir_ids:
                entry["dir_id"] = ""
            entry["can_manage"] = _can_manage(user, it)
            if not entry.get("download_url") and entry.get("url"):
                entry["download_url"] = entry["url"]
            raw_fn = os.path.basename((entry.get("url") or "").split("?")[0])
            clean_fn = raw_fn.split("_", 1)[1] if "_" in raw_fn and len(raw_fn.split("_", 1)[0]) == 10 else raw_fn
            cnt = dl_counts.get(clean_fn, 0)
            if clean_fn != entry["name"]:
                cnt += dl_counts.get(entry["name"], 0)
            entry["download_count"] = cnt
            visible.append(entry)

    return {
        "programs": visible,
        "directories": visible_dirs,
        "can_manage_dirs": can_manage_dirs,
        "user": user
    }

def _is_descendant(dirs: list, candidate_parent_id: str, node_id: str) -> bool:
    seen = set()
    cur = candidate_parent_id
    by_id = {d["id"]: (d.get("parent_id") or "") for d in dirs}
    while cur and cur not in seen:
        if cur == node_id:
            return True
        seen.add(cur)
        cur = by_id.get(cur, "")
    return False

@programs_router.post("/api/program-dirs")
async def create_program_dir(
    request: Request,
    name: str = Form(...),
    description: str = Form(""),
    visibility: str = Form("user"),
    parent_id: str = Form("")
):
    user = auth_routes.get_current_user(request)
    if not _is_admin_or_owner(user):
        raise HTTPException(status_code=403, detail="Solo administradores pueden crear directorios")
    if not name.strip():
        raise HTTPException(status_code=400, detail="El nombre del directorio es obligatorio")

    dirs = _load_dirs()
    pid = parent_id.strip()
    if pid and not any(d["id"] == pid for d in dirs):
        pid = ""

    new_dir = {
        "id": "dir-" + uuid.uuid4().hex[:8],
        "name": name.strip(),
        "description": description.strip(),
        "visibility": visibility if visibility in ("owner", "admin", "user") else "user",
        "parent_id": pid,
        "created_by": user["username"]
    }
    dirs.append(new_dir)
    _save_dirs(dirs)
    log_audit_event(request, "create_program_dir", user["username"], user.get("role", "admin"), new_dir["name"])
    return {"status": "ok", "directory": new_dir}

@programs_router.put("/api/program-dirs/{dir_id}")
async def update_program_dir(
    dir_id: str,
    request: Request,
    name: str = Form(...),
    description: str = Form(""),
    visibility: str = Form("user"),
    parent_id: str = Form("")
):
    user = auth_routes.get_current_user(request)
    if not _is_admin_or_owner(user):
        raise HTTPException(status_code=403, detail="Solo administradores pueden editar directorios")

    dirs = _load_dirs()
    target = next((x for x in dirs if x["id"] == dir_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Directorio no encontrado")

    pid = parent_id.strip()
    if pid == dir_id or (pid and _is_descendant(dirs, pid, dir_id)):
        raise HTTPException(status_code=400, detail="No puedes mover un directorio dentro de sí mismo o de un subdirectorio suyo")
    if pid and not any(d["id"] == pid for d in dirs):
        pid = ""

    target["name"] = name.strip()
    target["description"] = description.strip()
    target["parent_id"] = pid
    if visibility in ("owner", "admin", "user"):
        target["visibility"] = visibility
    _save_dirs(dirs)
    return {"status": "ok", "directory": target}

@programs_router.delete("/api/program-dirs/{dir_id}")
def delete_program_dir(dir_id: str, request: Request):
    user = auth_routes.get_current_user(request)
    if not _is_admin_or_owner(user):
        raise HTTPException(status_code=403, detail="Solo administradores pueden borrar directorios")

    dirs = _load_dirs()
    target = next((x for x in dirs if x["id"] == dir_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Directorio no encontrado")

    parent_fallback = (target.get("parent_id") or "").strip()
    dirs = [x for x in dirs if x["id"] != dir_id]
    for d in dirs:
        if (d.get("parent_id") or "") == dir_id:
            d["parent_id"] = parent_fallback
    _save_dirs(dirs)

    items = _load_programs()
    changed = False
    for it in items:
        if it.get("dir_id") == dir_id:
            it["dir_id"] = parent_fallback
            changed = True
    if changed:
        _save_programs(items)

    log_audit_event(request, "delete_program_dir", user["username"], user.get("role", "admin"), target["name"])
    return {"status": "ok"}

@programs_router.post("/api/programs")
async def create_program(
    request: Request,
    name: str = Form(...),
    tag: str = Form("Utilidad"),
    description: str = Form(""),
    url: str = Form(""),
    visibility: str = Form("user"),
    dir_id: str = Form(""),
    file: UploadFile | None = File(None)
):
    user = auth_routes.get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="No autenticado")

    prog_id = uuid.uuid4().hex[:10]
    saved_url = url.strip()
    saved_file_path = ""

    if file and file.filename:
        safe_name = f"{prog_id}_{os.path.basename(file.filename)}"
        dest = os.path.join(UPLOAD_DIR, safe_name)
        with open(dest, "wb") as out:
            shutil.copyfileobj(file.file, out)
        saved_file_path = dest
        saved_url = f"/static/programs/{safe_name}"

    if not saved_url:
        raise HTTPException(status_code=400, detail="Debes subir un archivo o indicar una URL.")

    items = _load_programs()
    new_item = {
        "id": prog_id,
        "name": name.strip(),
        "tag": tag.strip() or "Utilidad",
        "description": description.strip(),
        "url": saved_url,
        "file_path": saved_file_path,
        "visibility": visibility if visibility in ("owner", "admin", "user") else "user",
        "dir_id": dir_id.strip(),
        "uploaded_by": user["username"]
    }
    items.append(new_item)
    _save_programs(items)
    log_audit_event(request, "upload_program", user["username"], user.get("role", "admin"), new_item["name"])
    return {"status": "ok", "program": new_item}

@programs_router.put("/api/programs/{prog_id}")
async def update_program(
    prog_id: str,
    request: Request,
    name: str = Form(...),
    tag: str = Form("Utilidad"),
    description: str = Form(""),
    url: str = Form(""),
    visibility: str = Form("user"),
    dir_id: str = Form(""),
    file: UploadFile | None = File(None)
):
    user = auth_routes.get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="No autenticado")

    items = _load_programs()
    target = next((x for x in items if x["id"] == prog_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Programa no encontrado")
    if not _can_manage(user, target):
        raise HTTPException(status_code=403, detail="Sin permisos para editar este programa")

    target["name"] = name.strip()
    target["tag"] = tag.strip() or "Utilidad"
    target["description"] = description.strip()
    target["dir_id"] = dir_id.strip()
    if visibility in ("owner", "admin", "user"):
        target["visibility"] = visibility

    if file and file.filename:
        if target.get("file_path") and os.path.isfile(target["file_path"]):
            try: os.remove(target["file_path"])
            except Exception: pass
        safe_name = f"{prog_id}_{os.path.basename(file.filename)}"
        dest = os.path.join(UPLOAD_DIR, safe_name)
        with open(dest, "wb") as out:
            shutil.copyfileobj(file.file, out)
        target["file_path"] = dest
        target["url"] = f"/static/programs/{safe_name}"
    elif url.strip():
        target["url"] = url.strip()

    _save_programs(items)
    return {"status": "ok", "program": target}

@programs_router.delete("/api/programs/{prog_id}")
def delete_program(prog_id: str, request: Request):
    user = auth_routes.get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="No autenticado")

    items = _load_programs()
    target = next((x for x in items if x["id"] == prog_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Programa no encontrado")
    if not _can_manage(user, target):
        raise HTTPException(status_code=403, detail="Sin permisos para borrar este programa")

    if target.get("file_path") and os.path.isfile(target["file_path"]):
        try: os.remove(target["file_path"])
        except Exception: pass

    items = [x for x in items if x["id"] != prog_id]
    _save_programs(items)
    return {"status": "ok"}
