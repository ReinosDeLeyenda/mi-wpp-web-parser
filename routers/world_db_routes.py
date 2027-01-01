import threading
import uuid
from pathlib import Path
from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from pydantic import BaseModel, ConfigDict, Field
from world_db_sources import REFS_DIR, SCHEMA_PROFILES, import_sql_to_sqlite, load_sources, save_sources, test_source
from world_db_compare import compare_spawn_sets, fetch_gossips, fetch_spawns, fetch_waypoints
from routers.gameobjects_routes import _extract_file_gameobjects

router = APIRouter()
_IMPORT_JOBS: dict[str, dict] = {}

class WorldSourceIn(BaseModel):
    id: str | None = None
    name: str
    type: str
    model_config = ConfigDict(populate_by_name=True)
    db_schema: str = Field(default="trinity_335", alias="schema")
    host: str = "127.0.0.1"
    port: int = 3306
    user: str = "trinity"
    password: str = "trinity"
    database: str = "world"
    sql_path: str = ""
    sqlite_path: str = ""

@router.get("/api/world-db/sources")
def api_list_world_sources():
    safe_sources = []
    for s in load_sources():
        item = dict(s)
        if item.get("password"):
            item["password"] = "********"
        safe_sources.append(item)
    return {"sources": safe_sources, "schemas": SCHEMA_PROFILES}

@router.post("/api/world-db/sources")
def api_save_world_source(payload: WorldSourceIn):
    items = load_sources()
    sid = payload.id or uuid.uuid4().hex[:10]
    entry = payload.model_dump(by_alias=True)
    entry["id"] = sid
    prev = next((it for it in items if it["id"] == sid), None)
    if prev and entry.get("password") == "********":
        entry["password"] = prev.get("password", "")
    if entry["type"] == "sqlite" and not entry.get("sqlite_path"):
        entry["sqlite_path"] = str(REFS_DIR / f"world_{sid}.db")
    items = [it for it in items if it["id"] != sid] + [entry]
    save_sources(items)
    job_id = None
    if entry["type"] == "sqlite" and entry.get("sql_path"):
        job_id = sid
        _IMPORT_JOBS[job_id] = {"running": True, "table": "iniciando", "rows": 0, "error": ""}
        def _bg():
            try:
                counts = import_sql_to_sqlite(entry["sql_path"], Path(entry["sqlite_path"]), lambda t, c: _IMPORT_JOBS[job_id].update({"table": t, "rows": c}))
                _IMPORT_JOBS[job_id].update({"running": False, "counts": counts})
            except Exception as ex:
                _IMPORT_JOBS[job_id].update({"running": False, "error": str(ex)})
        threading.Thread(target=_bg, daemon=True).start()
    return {"ok": True, "source": entry, "job_id": job_id}

@router.delete("/api/world-db/sources/{source_id}")
def api_delete_world_source(source_id: str):
    save_sources([s for s in load_sources() if s["id"] != source_id])
    return {"ok": True}

@router.post("/api/world-db/test")
def api_test_world_source(payload: WorldSourceIn):
    return test_source(payload.model_dump(by_alias=True))

@router.get("/api/world-db/import-status/{job_id}")
def api_world_import_status(job_id: str):
    return _IMPORT_JOBS.get(job_id, {"running": False, "rows": 0})

@router.get("/api/world-db/compare-spawns")
def api_compare_spawns(map_id: int = Query(...), kind: str = Query("gameobject"), source_a: str = Query(...), source_b: str = Query(...), entry: int | None = Query(None), tolerance: float = Query(2.5)):
    if source_a.startswith("sniff:"):
        fid = int(source_a.split(":", 1)[1])
        _, items = _extract_file_gameobjects(fid, 180000)
        set_a = [g for g in items if int(g["map_id"]) == int(map_id) and (not entry or int(g["entry"]) == int(entry))]
    elif source_a.startswith("sniffs_exp:"):
        exp_code = source_a.split(":", 1)[1].strip()
        from routers.gameobjects_routes import get_global_gameobjects
        res_g = get_global_gameobjects(expansions=exp_code, map_id=int(map_id), max_files_per_exp=2000, limit=250000)
        items = res_g.get("gameobjects", [])
        set_a = [g for g in items if int(g["map_id"]) == int(map_id) and (not entry or int(g["entry"]) == int(entry))]
    else:
        set_a = fetch_spawns(source_a, kind, map_id, entry)
    return compare_spawn_sets(set_a, fetch_spawns(source_b, kind, map_id, entry), tolerance)

@router.get("/api/world-db/compare-waypoints")
def api_compare_waypoints(path_id: int = Query(...), source_a: str = Query(...), source_b: str = Query(...)):
    return {"path_id": path_id, "a": fetch_waypoints(source_a, path_id), "b": fetch_waypoints(source_b, path_id)}

@router.get("/api/world-db/compare-gossips")
def api_compare_gossips(menu_id: int = Query(...), source_a: str = Query(...), source_b: str = Query(...)):
    return {"menu_id": menu_id, "a": fetch_gossips(source_a, menu_id), "b": fetch_gossips(source_b, menu_id)}

@router.get("/api/world-db/browse-sql")
def api_browse_sql_file():
    import os
    import subprocess
    if os.name != "nt":
        return {"path": "", "headless": True}
    ps_cmd = (
        "Add-Type -AssemblyName System.Windows.Forms; "
        "$f = New-Object System.Windows.Forms.OpenFileDialog; "
        "$f.Title = 'Seleccionar archivo SQL / TDB (TrinityCore / SQL / 7z / ZIP)'; "
        "$f.Filter = 'SQL y Comprimidos (*.sql;*.7z;*.zip;*.rar)|*.sql;*.7z;*.zip;*.rar|Todos (*.*)|*.*'; "
        "$f.ShowHelp = $true; "
        "if ($f.ShowDialog() -eq 'OK') { Write-Output $f.FileName }"
    )
    res = subprocess.run(["powershell", "-NoProfile", "-STA", "-Command", ps_cmd], capture_output=True, text=True, timeout=120)
    return {"path": (res.stdout or "").strip(), "headless": False}

@router.post("/api/world-db/upload-sql")
async def api_upload_sql_file(file: UploadFile = File(...)):
    import shutil
    fname = Path(file.filename or "world_dump.sql").name
    if not fname.lower().endswith((".sql", ".7z", ".zip", ".rar")):
        raise HTTPException(400, "Formato no soportado (usa .sql, .7z, .zip o .rar)")
    imp_dir = REFS_DIR / "sql_uploads"
    imp_dir.mkdir(parents=True, exist_ok=True)
    dest = imp_dir / fname
    with dest.open("wb") as out_f:
        shutil.copyfileobj(file.file, out_f)
    return {"path": str(dest)}
