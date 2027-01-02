import re
from fastapi import APIRouter, Query
from database import get_db
from parser_engine import iter_packets_on_demand
from parsers.versions import expansion_code
from shutdown_monitor import is_shutdown_requested

router = APIRouter()

NAME_TO_V = {
    "CLASSIC": "V1", "VANILLA": "V1", "V1": "V1",
    "TBC": "V2", "BURNING CRUSADE": "V2", "V2": "V2",
    "WOTLK": "V3", "WRATH": "V3", "V3": "V3",
    "CATA": "V4", "CATACLYSM": "V4", "V4": "V4",
    "MOP": "V5", "PANDARIA": "V5", "V5": "V5",
    "WOD": "V6", "DRAENOR": "V6", "V6": "V6",
    "LEGION": "V7", "V7": "V7",
    "BFA": "V8", "V8": "V8",
    "SL": "V9", "SHADOWLANDS": "V9", "V9": "V9",
    "DF": "V10", "DRAGONFLIGHT": "V10", "V10": "V10",
    "TWW": "V11", "V11": "V11",
    "MIDNIGHT": "V12", "V12": "V12",
}

EXP_LABELS = {
    "V1": "Classic (1.12)",
    "V1_CLASSIC": "Classic Era / SoD (1.13-1.15)",
    "V2": "TBC (2.0-2.4.3)",
    "V2_CLASSIC": "TBC Classic (2.5.x)",
    "V3": "WotLK (3.0-3.3.5)",
    "V3_CLASSIC": "WotLK Classic (3.4.x)",
    "V4": "Cataclysm (4.0-4.3.4)",
    "V4_CLASSIC": "Cataclysm Classic (4.4.x)",
    "V5": "MoP (5.0-5.4.8)",
    "V5_CLASSIC": "MoP Classic (5.5.x)",
    "V6": "WoD (6.x)",
    "V7": "Legion (7.x)",
    "V8": "BfA (8.x)",
    "V9": "Shadowlands (9.x)",
    "V10": "Dragonflight (10.x)",
    "V11": "The War Within (11.x)",
    "V12": "Midnight (12.x)",
}

EXP_ORDER = list(EXP_LABELS.keys())

def _extract_build_num(text: str) -> int:
    for m in re.finditer(r"(?:_|build\s*|\b)(\d{4,6})(?:_|\b)", text or "", re.IGNORECASE):
        val = int(m.group(1))
        if 3000 <= val <= 99999:
            return val
    return 0

def _norm_exp(raw_exp: str, filename: str = "", patch: str = "") -> str:
    combined = f"{raw_exp or ''} {patch or ''} {filename or ''}"
    up = combined.upper()
    build = _extract_build_num(combined)

    # Detectar base V1..V12
    base = ""
    c = (expansion_code(raw_exp, filename) or "").strip().upper()
    if c in NAME_TO_V:
        base = NAME_TO_V[c]
    elif (raw_exp or "").strip().upper() in NAME_TO_V:
        base = NAME_TO_V[(raw_exp or "").strip().upper()]
    else:
        m = re.search(r"(?:^|[^A-Z0-9])(V1[0-2]|V[1-9])(?:[^0-9]|$)", up)
        base = m.group(1).upper() if m else "V3"

    # Distinguir Classic Moderno (2019+, builds >= 30000 o versiones 1.13+/2.5+/3.4+/4.4+/5.5+)
    if base in {"V1", "V2", "V3", "V4", "V5"}:
        is_modern_classic = (
            build >= 30000
            or re.search(r"\b(?:1\.1[3-9]|2\.5\.|3\.4\.|4\.4\.|5\.5\.)", up) is not None
            or "CLASSIC_ERA" in up
            or "BCC" in up
            or "WOTLKC" in up
            or "CATAC" in up
        )
        if is_modern_classic:
            return f"{base}_CLASSIC"
    return base

def _ensure_go_cache_table(conn):
    conn.execute("""
        CREATE TABLE IF NOT EXISTS gameobject_spawns_cache (
            file_id INTEGER NOT NULL,
            expansion TEXT NOT NULL,
            guid TEXT NOT NULL,
            entry INTEGER NOT NULL,
            name TEXT DEFAULT '',
            map_id INTEGER NOT NULL,
            x REAL NOT NULL,
            y REAL NOT NULL,
            z REAL NOT NULL,
            o REAL DEFAULT 0,
            display_id INTEGER DEFAULT 0,
            pkt INTEGER DEFAULT 0,
            PRIMARY KEY (file_id, guid)
        )
    """)
    conn.execute("CREATE INDEX IF NOT EXISTS idx_go_cache_exp_map ON gameobject_spawns_cache (expansion, map_id, entry)")
    conn.execute("CREATE TABLE IF NOT EXISTS gameobject_cache_indexed (file_id INTEGER PRIMARY KEY)")

def _extract_file_gameobjects(file_id: int, limit_packets: int = 180000):
    map_re = re.compile(r"\bMap(?:\s*ID)?\s*:\s*(\d+)", re.IGNORECASE)
    blk_re = re.compile(r"(?=^\s*\[\d+\]\s*(?:UpdateType|Object\s*Guid):)", re.MULTILINE)
    guid_re = re.compile(r"(?:Object\s*Guid|GUID|Full):\s*(?:Full:\s*)?(0x[0-9A-Fa-f]{8,32})", re.IGNORECASE)
    obj_type_go_re = re.compile(r"(?:Object\s*Type:\s*\d+\s*\(GameObject\)|Type:\s*GameObject\b|\bGameObject/)", re.IGNORECASE)
    entry_re = re.compile(r"\b(?:Entry|OBJECT_FIELD_ENTRY):\s*(\d+)\b", re.IGNORECASE)
    pos_re = re.compile(r"\b(?:Stationary\s+Position|Position|Stationary):\s*X:\s*(-?\d+(?:\.\d+)?)\s+Y:\s*(-?\d+(?:\.\d+)?)\s+Z:\s*(-?\d+(?:\.\d+)?)", re.IGNORECASE)
    ori_re = re.compile(r"\b(?:Stationary\s+Orientation|Orientation|Facing):\s*(-?\d+(?:\.\d+)?)", re.IGNORECASE)
    disp_re = re.compile(r"(?:GAMEOBJECT_DISPLAYID|DisplayID):\s*(\d+)", re.IGNORECASE)
    q_entry_re = re.compile(r"\bEntry:\s*(\d+)", re.IGNORECASE)
    q_name_re = re.compile(r"^\s*(?:\[0\]\s*)?Name:\s*(.+)$", re.MULTILINE)

    cur_map, first_map = None, None
    gos, names_by_entry = {}, {}
    scanned = 0
    for pkt in iter_packets_on_demand(int(file_id), include_movement=True):
        scanned += 1
        if scanned > int(limit_packets):
            break
        op = pkt.get("opcode") or ""
        body = pkt.get("payload") or ""
        if "GAMEOBJECT_QUERY_RESPONSE" in op:
            me = q_entry_re.search(body)
            mn = q_name_re.search(body)
            if me and mn and mn.group(1).strip():
                names_by_entry[int(me.group(1))] = mn.group(1).strip()
            continue
        if any(k in op for k in ("NEW_WORLD", "LOGIN_VERIFY_WORLD", "TRANSFER_PENDING", "INIT_WORLD_STATES", "INSTANCE_INFO", "DUNGEON_DIFFICULTY", "WORLD_STATE")):
            mm = map_re.search(body)
            if mm:
                cur_map = int(mm.group(1))
                if first_map is None:
                    first_map = cur_map
            continue
        if "UPDATE_OBJECT" not in op:
            continue
        mm_pre = map_re.search(body)
        if mm_pre:
            cur_map = int(mm_pre.group(1))
            if first_map is None:
                first_map = cur_map
        for blk in blk_re.split(body):
            
            if not obj_type_go_re.search(blk):
                continue
            mg = guid_re.search(blk)
            if not mg:
                continue
            guid = mg.group(1)
            mp = pos_re.search(blk)
            if not mp:
                continue
            me = entry_re.search(blk)
            eid = int(me.group(1)) if me else 0
            mo = ori_re.search(blk)
            md = disp_re.search(blk)
            if eid > 0 and not (float(mp.group(1)) == 0.0 and float(mp.group(2)) == 0.0) and guid not in gos:
                gos[guid] = {
                    "file_id": int(file_id), "guid": guid, "entry": eid,
                    "name": names_by_entry.get(eid, ""),
                    "map_id": cur_map if cur_map is not None else first_map,
                    "x": round(float(mp.group(1)), 3), "y": round(float(mp.group(2)), 3),
                    "z": round(float(mp.group(3)), 3),
                    "o": round(float(mo.group(1)), 4) if mo else 0.0,
                    "display_id": int(md.group(1)) if md else 0,
                    "pkt": pkt.get("packet_number") or 0,
                }

    exp = "V3"
    conn = get_db()
    try:
        sfr = conn.execute("SELECT expansion, filename, patch FROM sniff_files WHERE id = ?", (int(file_id),)).fetchone()
        if sfr:
            exp = _norm_exp(sfr["expansion"], sfr["filename"], sfr["patch"] if "patch" in sfr.keys() else "")
        if first_map is None:
            try:
                mr = conn.execute("SELECT map FROM sniff_entities WHERE file_id = ? AND map IS NOT NULL LIMIT 1", (int(file_id),)).fetchone()
                if mr and mr[0] is not None:
                    first_map = int(mr[0])
            except Exception:
                pass
        eids = sorted({g["entry"] for g in gos.values() if g["entry"] > 0 and not g["name"]})
        if eids:
            ph = ",".join("?" * len(eids))
            for dr in conn.execute(f"SELECT entry, name FROM entity_names WHERE kind = 'gameobject' AND entry IN ({ph})", eids).fetchall():
                if dr["name"]:
                    names_by_entry[int(dr["entry"])] = dr["name"]
    except Exception as ex: c_err = get_db(); _ensure_go_cache_table(c_err); c_err.execute("INSERT OR IGNORE INTO gameobject_cache_indexed (file_id) VALUES (?)", (int(file_id),)); c_err.commit(); c_err.close()
    finally:
        conn.close()

    items = list(gos.values())
    for g in items:
        g["expansion"] = exp
        if g["map_id"] is None:
            g["map_id"] = first_map if first_map is not None else 0
        if not g["name"] and g["entry"] in names_by_entry:
            g["name"] = names_by_entry[g["entry"]]
    return exp, items

@router.get("/api/indexed-captures")
def get_indexed_captures(limit: int = Query(1000, le=5000), expansion: str = Query(""), q: str = Query("")):
    conn = get_db()
    try:
        rows = conn.execute("SELECT id, filename, expansion, patch FROM sniff_files ORDER BY id DESC").fetchall()
        exp_u = (expansion or "").strip().upper()
        q_l = (q or "").strip().lower()
        out = []
        for r in rows:
            d = dict(r)
            fn = d.get("filename") or ""
            code = _norm_exp(d.get("expansion") or "", fn, d.get("patch") or "")
            d["norm_exp"] = code
            if exp_u and code != exp_u:
                continue
            if q_l and q_l not in f"#{d['id']} {fn}".lower():
                continue
            out.append(d)
            if len(out) >= int(limit):
                break
        return {"captures": out}
    finally:
        conn.close()


@router.get("/api/gameobject-expansions")
def get_gameobject_expansions():
    conn = get_db()
    try:
        rows = conn.execute("SELECT expansion, filename, patch FROM sniff_files").fetchall()
        counts = {}
        for r in rows:
            code = _norm_exp(r["expansion"], r["filename"] or "", r["patch"] or "")
            counts[code] = counts.get(code, 0) + 1
        if not counts:
            counts = {k: 0 for k in EXP_ORDER}
        ordered = sorted(counts.keys(), key=lambda c: EXP_ORDER.index(c) if c in EXP_ORDER else 99)
        return {"expansions": [{"id": c, "label": EXP_LABELS.get(c, c), "sniff_count": counts[c]} for c in ordered]}
    finally:
        conn.close()

@router.get("/api/capture-gameobjects")
def get_capture_gameobjects(file_id: int = Query(...), limit_packets: int = Query(180000)):
    exp, items = _extract_file_gameobjects(int(file_id), int(limit_packets))
    items.sort(key=lambda r: (r["map_id"], r["entry"], r["pkt"] or 0))
    maps = sorted({r["map_id"] for r in items})
    _save_to_cache(int(file_id), exp, items); return {"file_id": int(file_id), "expansion": exp, "maps": maps, "total": len(items), "gameobjects": items}

@router.get("/api/global-gameobjects")
def get_global_gameobjects(
    expansions: str = Query(...),
    map_id: int | None = Query(None),
    max_files_per_exp: int = Query(8, le=100),
    limit: int = Query(5000, ge=1, le=100000),
    offset: int = Query(0, ge=0),
):
    wanted = {e.strip().upper() for e in (expansions or "").split(",") if e.strip()}
    if not wanted:
        return {"expansions": [], "maps": [], "total": 0, "gameobjects": []}
    conn = get_db()
    try:
        _ensure_go_cache_table(conn)
        indexed_ids = {r["file_id"] for r in conn.execute("SELECT file_id FROM gameobject_cache_indexed").fetchall()}
        all_sniffs = conn.execute("SELECT id, expansion, filename, patch FROM sniff_files ORDER BY id DESC").fetchall()
        target_files, per_exp = [], {}
        for r in all_sniffs:
            code = _norm_exp(r["expansion"], r["filename"], r["patch"] if "patch" in r.keys() else "")
            if code in wanted and per_exp.get(code, 0) < int(max_files_per_exp):
                per_exp[code] = per_exp.get(code, 0) + 1
                target_files.append((int(r["id"]), code))
        missing_files = []
        conn.close()
        conn = None
        for fid, code in missing_files:
            try:
                exp_detected, items = _extract_file_gameobjects(fid, 25000)
                c_w = get_db()
                _ensure_go_cache_table(c_w)
                if items:
                    c_w.executemany(
                        "INSERT OR IGNORE INTO gameobject_spawns_cache (file_id, expansion, guid, entry, name, map_id, x, y, z, o, display_id, pkt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        [(fid, exp_detected, g["guid"], g["entry"], g["name"], g["map_id"], g["x"], g["y"], g["z"], g["o"], g["display_id"], g["pkt"]) for g in items],
                    )
                c_w.execute("INSERT OR IGNORE INTO gameobject_cache_indexed (file_id) VALUES (?)", (fid,))
                c_w.commit()
                c_w.close()
            except Exception as ex: c_err = get_db(); _ensure_go_cache_table(c_err); c_err.execute("INSERT OR IGNORE INTO gameobject_cache_indexed (file_id) VALUES (?)", (fid,)); c_err.commit(); c_err.close()
        conn = get_db()
        ph = ",".join("?" for _ in wanted)
        map_rows = conn.execute(f"SELECT DISTINCT map_id FROM gameobject_spawns_cache WHERE expansion IN ({ph}) ORDER BY map_id ASC", list(wanted)).fetchall()
        maps = [int(r["map_id"]) for r in map_rows]
        active_map = int(map_id) if (map_id is not None and int(map_id) in maps) else (maps[0] if maps else 0)
        rows = conn.execute(
            f"SELECT MIN(guid) AS guid, entry, MAX(name) AS name, expansion, MAX(file_id) AS file_id, MAX(pkt) AS pkt, map_id, ROUND(x, 3) AS x, ROUND(y, 3) AS y, ROUND(z, 3) AS z, ROUND(o, 4) AS o, MAX(display_id) AS display_id FROM gameobject_spawns_cache WHERE expansion IN ({ph}) AND map_id = ? GROUP BY entry, expansion, ROUND(x, 1), ROUND(y, 1) ORDER BY entry ASC LIMIT ? OFFSET ?",
            [*list(wanted), active_map, int(limit), int(offset)],
        ).fetchall()
        gos = [dict(r) for r in rows]
        matched_total = conn.execute(
            f"SELECT COUNT(*) AS c FROM (SELECT 1 FROM gameobject_spawns_cache WHERE expansion IN ({ph}) AND map_id = ? GROUP BY entry, expansion, ROUND(x, 1), ROUND(y, 1))",
            [*list(wanted), active_map],
        ).fetchone()["c"]
        return {"expansions": sorted(wanted), "maps": maps, "active_map": active_map, "total": len(gos), "matched_total": int(matched_total), "gameobjects": gos}
    finally:
        if conn:
            conn.close()









import threading
import time

_BG_STATE = {"running": False, "done": 0, "total": 0, "current": ""}
_BG_LOCK = threading.Lock()

def _save_to_cache(file_id: int, exp: str, items: list[dict]):
    c = get_db()
    try:
        _ensure_go_cache_table(c)
        if items:
            c.executemany(
                "INSERT OR IGNORE INTO gameobject_spawns_cache (file_id, expansion, guid, entry, name, map_id, x, y, z, o, display_id, pkt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [(int(file_id), exp, g["guid"], g["entry"], g["name"], g["map_id"], g["x"], g["y"], g["z"], g["o"], g["display_id"], g["pkt"]) for g in items],
            )
        c.execute("INSERT OR IGNORE INTO gameobject_cache_indexed (file_id) VALUES (?)", (int(file_id),))
        c.commit()
    finally:
        c.close()

def _run_bg_indexer(wanted_exps: set[str], max_per_exp: int = 200):
    from concurrent.futures import ThreadPoolExecutor, as_completed
    db_write_lock = threading.Lock()
    try:
        c = get_db()
        _ensure_go_cache_table(c)
        indexed = {r["file_id"] for r in c.execute("SELECT file_id FROM gameobject_cache_indexed").fetchall()}
        rows = c.execute("SELECT id, expansion, filename, patch FROM sniff_files ORDER BY id DESC").fetchall()
        c.close()

        per_exp, queue = {}, []
        for r in rows:
            code = _norm_exp(r["expansion"], r["filename"], r["patch"] if "patch" in r.keys() else "")
            if (not wanted_exps or code in wanted_exps) and per_exp.get(code, 0) < max_per_exp:
                per_exp[code] = per_exp.get(code, 0) + 1
                if int(r["id"]) not in indexed:
                    queue.append((int(r["id"]), code, r["filename"]))

        with _BG_LOCK:
            _BG_STATE["total"] = len(queue)
            _BG_STATE["done"] = 0

        def _process_one(job):
            fid, code, fn = job
            with _BG_LOCK:
                if not _BG_STATE["running"]:
                    return
                _BG_STATE["current"] = f"#{fid} ({code})"
            try:
                exp_d, items = _extract_file_gameobjects(fid, 15000)
            except Exception:
                exp_d, items = code, []
            with db_write_lock:
                _save_to_cache(fid, exp_d, items)
            with _BG_LOCK:
                _BG_STATE["done"] += 1

        with ThreadPoolExecutor(max_workers=8) as pool:
            futs = [pool.submit(_process_one, j) for j in queue]
            for f in as_completed(futs):
                with _BG_LOCK:
                    if not _BG_STATE["running"]:
                        break
    finally:
        with _BG_LOCK:
            _BG_STATE["running"] = False
            _BG_STATE["current"] = ""

@router.post("/api/gameobjects/index-bg")
def start_bg_index(expansions: str = Query(""), max_per_exp: int = Query(150, le=5000)):
    if is_shutdown_requested():
        return {"ok": False, "stopped": True, "detail": "Shutdown requested"}
    wanted = {e.strip().upper() for e in (expansions or "").split(",") if e.strip()}
    with _BG_LOCK:
        if _BG_STATE["running"]:
            return {"started": False, "state": dict(_BG_STATE)}
        _BG_STATE["running"] = True
        _BG_STATE["done"] = 0
        _BG_STATE["total"] = 0
    t = threading.Thread(target=_run_bg_indexer, args=(wanted, int(max_per_exp)), daemon=True)
    t.start()
    return {"started": True, "state": dict(_BG_STATE)}

@router.get("/api/gameobjects/index-status")
def get_bg_index_status():
    with _BG_LOCK:
        return dict(_BG_STATE)
