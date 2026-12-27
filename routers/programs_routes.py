from audit_logger import log_audit_event
import os, json, uuid, shutil
from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException
from routers import auth_routes

programs_router = APIRouter()
DATA_FILE = os.path.join("data", "programs.json")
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

def _role_level(role: str) -> int:
    r = (role or "user").lower()
    if r in ("owner", "propietario"):
        return 3
    if r == "admin":
        return 2
    return 1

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
    lvl = _role_level(user.get("role", "user"))
    if lvl >= 2:
        return True
    return (item.get("uploaded_by") or "").lower() == (user.get("username") or "").lower()

@programs_router.get("/api/programs")
def list_programs(request: Request):
    user = auth_routes.get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="No autenticado")
    items = _load_programs()
    visible = []
    for it in items:
        if _can_view(user, it.get("visibility", "user")):
            entry = dict(it)
            entry["can_manage"] = _can_manage(user, it)
            visible.append(entry)
    return {"programs": visible, "user": user}

@programs_router.post("/api/programs")
async def create_program(
    request: Request,
    name: str = Form(...),
    tag: str = Form("Utilidad"),
    description: str = Form(""),
    url: str = Form(""),
    visibility: str = Form("user"),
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
