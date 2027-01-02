import sqlite3
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from world_db_sources import SCHEMA_PROFILES, _connect_mysql, load_sources
from world_db_compare import _query_rows

router = APIRouter()

class PoolMemberIn(BaseModel):
    kind: str
    guid: int
    chance: float = 0.0
    description: str = ""

class PoolSaveReq(BaseModel):
    source_id: str
    pool_entry: int
    max_limit: int = 1
    description: str = ""
    members: list[PoolMemberIn] = []
    execute_db: bool = False


# === POOL_CACHE_HELPER ===
import copy
import threading
import time
from collections import OrderedDict

_POOL_CACHE_LOCK = threading.Lock()
_POOL_CACHE = OrderedDict()
_POOL_CACHE_MAX = 256
_POOL_CACHE_TTL_SEC = 300

def _pool_db_mtime(source_id: str) -> int:
    try:
        from world_db_sources import get_source_by_id
        src = get_source_by_id(source_id) or {}
        sp = src.get("sqlite_path")
        if sp:
            path = Path(sp)
            if not path.is_absolute():
                path = Path(__file__).resolve().parent.parent / path
            if path.exists():
                return path.stat().st_mtime_ns
    except Exception:
        pass
    return 0

def _pool_cache_get(key):
    now = time.monotonic()
    with _POOL_CACHE_LOCK:
        item = _POOL_CACHE.get(key)
        if not item:
            return None
        exp_at, val = item
        if exp_at < now:
            _POOL_CACHE.pop(key, None)
            return None
        _POOL_CACHE.move_to_end(key)
        return copy.deepcopy(val)

def _pool_cache_set(key, val):
    now = time.monotonic() + _POOL_CACHE_TTL_SEC
    with _POOL_CACHE_LOCK:
        _POOL_CACHE[key] = (now, copy.deepcopy(val))
        _POOL_CACHE.move_to_end(key)
        while len(_POOL_CACHE) > _POOL_CACHE_MAX:
            _POOL_CACHE.popitem(last=False)

def _pool_cache_invalidate(source_id: str | None = None):
    with _POOL_CACHE_LOCK:
        if not source_id:
            _POOL_CACHE.clear()
            return
        keys = [k for k in _POOL_CACHE if len(k) > 1 and k[1] == source_id]
        for k in keys:
            _POOL_CACHE.pop(k, None)
# === END POOL_CACHE_HELPER ===

def _pool_map_ids_sqlite(src: dict, target_map: int | None = None) -> dict[int, set[int]]:
    if src.get("type") == "mysql" or not src.get("sqlite_path"):
        return {}
    conn = sqlite3.connect(src["sqlite_path"])
    try:
        tbl = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='pool_members'"
        ).fetchone()
        if not tbl:
            return {}
        rows = conn.execute("""
            WITH RECURSIVE pool_map(pool_id, map_id) AS (
                SELECT pm.poolSpawnId, c.map
                FROM pool_members pm
                JOIN creature c ON pm.type = 0 AND c.guid = pm.spawnId
                WHERE c.map IS NOT NULL
                UNION ALL
                SELECT pm.poolSpawnId, g.map
                FROM pool_members pm
                JOIN gameobject g ON pm.type = 1 AND g.guid = pm.spawnId
                WHERE g.map IS NOT NULL
                UNION ALL
                SELECT pm.poolSpawnId, m.map_id
                FROM pool_members pm
                JOIN pool_map m ON pm.type = 2 AND m.pool_id = pm.spawnId
            )
            SELECT DISTINCT pool_id, map_id FROM pool_map
        """).fetchall()
        out: dict[int, set[int]] = {}
        for pid, mid in rows:
            if pid is None or mid is None:
                continue
            out.setdefault(int(pid), set()).add(int(mid))
        if target_map is not None:
            tm = int(target_map)
            return {k: v for k, v in out.items() if tm in v}
        return out
    finally:
        conn.close()

def _get_source(source_id: str) -> dict:
    src = next((s for s in load_sources() if s["id"] == source_id), None)
    if not src:
        raise HTTPException(404, "World DB source not found.")
    return src

def _ensure_sqlite_pool_tables(src: dict):
    if src.get("type") == "mysql" or not src.get("sqlite_path"):
        return
    conn = sqlite3.connect(src["sqlite_path"])
    try:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS pool_template (entry INTEGER PRIMARY KEY, max_limit INTEGER DEFAULT 1, description TEXT DEFAULT '');
            CREATE TABLE IF NOT EXISTS pool_creature (guid INTEGER PRIMARY KEY, pool_entry INTEGER, chance REAL DEFAULT 0, description TEXT DEFAULT '');
            CREATE TABLE IF NOT EXISTS pool_gameobject (guid INTEGER PRIMARY KEY, pool_entry INTEGER, chance REAL DEFAULT 0, description TEXT DEFAULT '');
            CREATE TABLE IF NOT EXISTS pool_pool (pool_id INTEGER PRIMARY KEY, mother_pool INTEGER, chance REAL DEFAULT 0, description TEXT DEFAULT '');
        """)
        conn.commit()
    finally:
        conn.close()


def _has_pool_members_data(src: dict) -> bool:
    if src.get("type") == "mysql" or not src.get("sqlite_path"):
        return False
    conn = sqlite3.connect(src["sqlite_path"])
    try:
        tbl = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='pool_members'"
        ).fetchone()
        if not tbl:
            return False
        return conn.execute("SELECT 1 FROM pool_members LIMIT 1").fetchone() is not None
    finally:
        conn.close()

def _sql_esc(val: str) -> str:
    return str(val or "").replace("\\", "\\\\").replace("'", "''")

@router.get("/api/world-db/pools/search")
def api_search_pools(source_id: str = Query(...), q: str = Query(""), limit: int = Query(5000), map_id: int | None = Query(None)):
    _ck = ('search', source_id, _pool_db_mtime(source_id), (q or '').strip().lower(), map_id, int(limit or 0))
    _hit = _pool_cache_get(_ck)
    if _hit is not None:
        return _hit
    src = _get_source(source_id); _ensure_sqlite_pool_tables(src)
    q_clean = q.strip()
    if q_clean.isdigit():
        num = int(q_clean)
        if _has_pool_members_data(src):
            sql = """
                SELECT DISTINCT pt.entry AS pool_entry, pt.max_limit, COALESCE(pt.description, '') AS description
                FROM pool_template pt
                LEFT JOIN pool_members pm ON pm.poolSpawnId = pt.entry
                WHERE pt.entry = ? OR pm.spawnId = ? OR pm.poolSpawnId = ?
                ORDER BY pt.entry ASC LIMIT ?
            """
            rows = _query_rows(src, sql, (num, num, num, int(limit)))
        else:
            sql = """
                SELECT DISTINCT pt.entry AS pool_entry, pt.max_limit, COALESCE(pt.description, '') AS description
                FROM pool_template pt
                LEFT JOIN pool_creature pc ON pc.pool_entry = pt.entry
                LEFT JOIN pool_gameobject pg ON pg.pool_entry = pt.entry
                LEFT JOIN pool_pool pp ON pp.mother_pool = pt.entry OR pp.pool_id = pt.entry
                WHERE pt.entry = ? OR pc.guid = ? OR pg.guid = ? OR pp.pool_id = ?
                ORDER BY pt.entry ASC LIMIT ?
            """
            rows = _query_rows(src, sql, (num, num, num, num, int(limit)))
    elif q_clean:
        like = f"%{q_clean}%"
        sql = "SELECT entry AS pool_entry, max_limit, COALESCE(description, '') AS description FROM pool_template WHERE description LIKE ? ORDER BY entry ASC LIMIT ?"
        rows = _query_rows(src, sql, (like, int(limit)))
    else:
        sql = "SELECT entry AS pool_entry, max_limit, COALESCE(description, '') AS description FROM pool_template ORDER BY entry ASC LIMIT ?"
        rows = _query_rows(src, sql, (int(limit),))
    if map_id is not None and src.get("type") != "mysql" and src.get("sqlite_path"):
        allowed = set(_pool_map_ids_sqlite(src, target_map=int(map_id)).keys())
        rows = [r for r in rows if int(r.get("pool_entry", -1)) in allowed]
    _res = {"pools": rows}
    _pool_cache_set(_ck, _res)
    return _res

@router.get("/api/world-db/pools/next-id")
def api_next_pool_id(source_id: str = Query(...), start: int = Query(10000)):
    src = _get_source(source_id); _ensure_sqlite_pool_tables(src)
    rows = _query_rows(src, "SELECT MAX(entry) AS max_id FROM pool_template WHERE entry >= ?", (int(start),))
    cur = rows[0].get("max_id") if rows else None
    return {"next_id": (int(cur) + 1) if cur is not None else int(start)}
@router.get("/api/world-db/pools/spawns/area")
def api_pool_candidate_spawns(
    source_id: str = Query(...),
    map_id: int = Query(...),
    kind: str = Query("gameobject"),
    entry: int | None = Query(None),
    center_x: float | None = Query(None),
    center_y: float | None = Query(None),
    radius: float = Query(250.0),
    limit: int = Query(500),
):
    src = _get_source(source_id); _ensure_sqlite_pool_tables(src)
    prof = SCHEMA_PROFILES.get(src.get("schema", "trinity_335"), SCHEMA_PROFILES["trinity_335"])
    is_go = kind == "gameobject"
    tbl = prof["go_table"] if is_go else prof["cr_table"]
    tpl = prof["go_tpl"] if is_go else prof["cr_tpl"]
    pool_tbl = "pool_gameobject" if is_go else "pool_creature"

    conds = ["t.map = ?"]
    params: list = [int(map_id)]
    if entry:
        conds.append("t.id = ?")
        params.append(int(entry))
    if center_x is not None and center_y is not None and radius > 0:
        r = float(radius)
        conds.append("t.position_x BETWEEN ? AND ? AND t.position_y BETWEEN ? AND ?")
        params.extend([float(center_x) - r, float(center_x) + r, float(center_y) - r, float(center_y) + r])
    params.append(int(limit))

    where_sql = " AND ".join(conds)
    sql = f"""
        SELECT t.guid AS guid, t.id AS entry, COALESCE(tpl.name, '') AS name,
               t.map AS map_id, ROUND(t.position_x, 3) AS x, ROUND(t.position_y, 3) AS y, ROUND(t.position_z, 3) AS z,
               p.pool_entry AS existing_pool
        FROM {tbl} t
        LEFT JOIN {tpl} tpl ON tpl.entry = t.id
        LEFT JOIN {pool_tbl} p ON p.guid = t.guid
        WHERE {where_sql}
        LIMIT ?
    """
    return {"spawns": _query_rows(src, sql, tuple(params))}

@router.get("/api/world-db/pools/{pool_entry}")
def api_get_pool_detail(pool_entry: int, source_id: str = Query(...)):
    _ck = ('detail', source_id, _pool_db_mtime(source_id), int(pool_entry))
    _hit = _pool_cache_get(_ck)
    if _hit is not None:
        return _hit
    src = _get_source(source_id); _ensure_sqlite_pool_tables(src)
    prof = SCHEMA_PROFILES.get(src.get("schema", "trinity_335"), SCHEMA_PROFILES["trinity_335"])
    cr_tbl, cr_tpl = prof["cr_table"], prof["cr_tpl"]
    go_tbl, go_tpl = prof["go_table"], prof["go_tpl"]

    tpl_rows = _query_rows(src, "SELECT entry AS pool_entry, max_limit, COALESCE(description, '') AS description FROM pool_template WHERE entry = ?", (int(pool_entry),))
    if not tpl_rows:
        raise HTTPException(404, f"Pool {pool_entry} not found.")

    if _has_pool_members_data(src):
        creatures = _query_rows(src, f"""
            SELECT 'creature' AS kind, pm.spawnId AS guid, pm.chance AS chance, COALESCE(pm.description, '') AS description,
                   c.id AS entry, COALESCE(ct.name, '') AS name, c.map AS map_id,
                   ROUND(c.position_x, 3) AS x, ROUND(c.position_y, 3) AS y, ROUND(c.position_z, 3) AS z
            FROM pool_members pm
            LEFT JOIN {cr_tbl} c ON c.guid = pm.spawnId
            LEFT JOIN {cr_tpl} ct ON ct.entry = c.id
            WHERE pm.poolSpawnId = ? AND pm.type = 0 ORDER BY pm.spawnId ASC
        """, (int(pool_entry),))

        gameobjects = _query_rows(src, f"""
            SELECT 'gameobject' AS kind, pm.spawnId AS guid, pm.chance AS chance, COALESCE(pm.description, '') AS description,
                   g.id AS entry, COALESCE(gt.name, '') AS name, g.map AS map_id,
                   ROUND(g.position_x, 3) AS x, ROUND(g.position_y, 3) AS y, ROUND(g.position_z, 3) AS z
            FROM pool_members pm
            LEFT JOIN {go_tbl} g ON g.guid = pm.spawnId
            LEFT JOIN {go_tpl} gt ON gt.entry = g.id
            WHERE pm.poolSpawnId = ? AND pm.type = 1 ORDER BY pm.spawnId ASC
        """, (int(pool_entry),))

        subpools = _query_rows(src, """
            SELECT 'pool' AS kind, pm.spawnId AS guid, pm.chance AS chance, COALESCE(pm.description, '') AS description,
                   pm.spawnId AS entry, COALESCE(pt.description, '') AS name, NULL AS map_id, NULL AS x, NULL AS y, NULL AS z
            FROM pool_members pm
            LEFT JOIN pool_template pt ON pt.entry = pm.spawnId
            WHERE pm.poolSpawnId = ? AND pm.type = 2 ORDER BY pm.spawnId ASC
        """, (int(pool_entry),))
    else:
        creatures = _query_rows(src, f"""
            SELECT 'creature' AS kind, pc.guid AS guid, pc.chance AS chance, COALESCE(pc.description, '') AS description,
                   c.id AS entry, COALESCE(ct.name, '') AS name, c.map AS map_id,
                   ROUND(c.position_x, 3) AS x, ROUND(c.position_y, 3) AS y, ROUND(c.position_z, 3) AS z
            FROM pool_creature pc
            LEFT JOIN {cr_tbl} c ON c.guid = pc.guid
            LEFT JOIN {cr_tpl} ct ON ct.entry = c.id
            WHERE pc.pool_entry = ? ORDER BY pc.guid ASC
        """, (int(pool_entry),))

        gameobjects = _query_rows(src, f"""
            SELECT 'gameobject' AS kind, pg.guid AS guid, pg.chance AS chance, COALESCE(pg.description, '') AS description,
                   g.id AS entry, COALESCE(gt.name, '') AS name, g.map AS map_id,
                   ROUND(g.position_x, 3) AS x, ROUND(g.position_y, 3) AS y, ROUND(g.position_z, 3) AS z
            FROM pool_gameobject pg
            LEFT JOIN {go_tbl} g ON g.guid = pg.guid
            LEFT JOIN {go_tpl} gt ON gt.entry = g.id
            WHERE pg.pool_entry = ? ORDER BY pg.guid ASC
        """, (int(pool_entry),))

        subpools = _query_rows(src, """
            SELECT 'pool' AS kind, pp.pool_id AS guid, pp.chance AS chance, COALESCE(pp.description, '') AS description,
                   pp.pool_id AS entry, COALESCE(pt.description, '') AS name, NULL AS map_id, NULL AS x, NULL AS y, NULL AS z
            FROM pool_pool pp
            LEFT JOIN pool_template pt ON pt.entry = pp.pool_id
            WHERE pp.mother_pool = ? ORDER BY pp.pool_id ASC
        """, (int(pool_entry),))

    _res = {"template": tpl_rows[0], "members": creatures + gameobjects + subpools}
    _pool_cache_set(_ck, _res)
    return _res

@router.post("/api/world-db/pools/generate-sql")
def api_generate_or_apply_pool_sql(req: PoolSaveReq):
    _pool_cache_invalidate(getattr(req, 'source_id', None))
    src = _get_source(req.source_id); _ensure_sqlite_pool_tables(src)
    pe = int(req.pool_entry)
    ml = max(1, int(req.max_limit))
    desc = _sql_esc(req.description)

    cr_m = [m for m in req.members if m.kind == "creature"]
    go_m = [m for m in req.members if m.kind == "gameobject"]
    pp_m = [m for m in req.members if m.kind == "pool"]

    stmts = [
        f"-- Pool {pe}: {req.description}",
        f"DELETE FROM `pool_template` WHERE `entry` = {pe};",
        f"INSERT INTO `pool_template` (`entry`, `max_limit`, `description`) VALUES ({pe}, {ml}, '{desc}');",
    ]
    if _has_pool_members_data(src):
        all_members = (
            [(0, m) for m in cr_m]
            + [(1, m) for m in go_m]
            + [(2, m) for m in pp_m]
        )
        stmts.append(f"DELETE FROM `pool_members` WHERE `poolSpawnId` = {pe};")
        if all_members:
            conds = " OR ".join(f"(`type` = {t} AND `spawnId` = {int(m.guid)})" for t, m in all_members)
            stmts.append(f"DELETE FROM `pool_members` WHERE {conds};")
            vals = ",\n".join(
                f"({t}, {int(m.guid)}, {pe}, {float(m.chance):g}, '{_sql_esc(m.description)}')"
                for t, m in all_members
            )
            stmts.append(
                f"INSERT INTO `pool_members` (`type`, `spawnId`, `poolSpawnId`, `chance`, `description`) VALUES\n{vals};"
            )
    else:
        if cr_m:
            g_list = ", ".join(str(int(m.guid)) for m in cr_m)
            stmts.append(f"DELETE FROM `pool_creature` WHERE `pool_entry` = {pe} OR `guid` IN ({g_list});")
            vals = ",\n".join(f"({int(m.guid)}, {pe}, {float(m.chance):g}, '{_sql_esc(m.description)}')" for m in cr_m)
            stmts.append(f"INSERT INTO `pool_creature` (`guid`, `pool_entry`, `chance`, `description`) VALUES\n{vals};")
        else:
            stmts.append(f"DELETE FROM `pool_creature` WHERE `pool_entry` = {pe};")

        if go_m:
            g_list = ", ".join(str(int(m.guid)) for m in go_m)
            stmts.append(f"DELETE FROM `pool_gameobject` WHERE `pool_entry` = {pe} OR `guid` IN ({g_list});")
            vals = ",\n".join(f"({int(m.guid)}, {pe}, {float(m.chance):g}, '{_sql_esc(m.description)}')" for m in go_m)
            stmts.append(f"INSERT INTO `pool_gameobject` (`guid`, `pool_entry`, `chance`, `description`) VALUES\n{vals};")
        else:
            stmts.append(f"DELETE FROM `pool_gameobject` WHERE `pool_entry` = {pe};")

        if pp_m:
            p_list = ", ".join(str(int(m.guid)) for m in pp_m)
            stmts.append(f"DELETE FROM `pool_pool` WHERE `mother_pool` = {pe} OR `pool_id` IN ({p_list});")
            vals = ",\n".join(f"({int(m.guid)}, {pe}, {float(m.chance):g}, '{_sql_esc(m.description)}')" for m in pp_m)
            stmts.append(f"INSERT INTO `pool_pool` (`pool_id`, `mother_pool`, `chance`, `description`) VALUES\n{vals};")
        else:
            stmts.append(f"DELETE FROM `pool_pool` WHERE `mother_pool` = {pe};")

    sql_text = "\n".join(stmts) + "\n"
    if req.execute_db:
        exec_stmts = [s for s in stmts if not s.startswith("--")]
        if src.get("type") == "mysql":
            conn = _connect_mysql(src)
            try:
                cur = conn.cursor()
                for s in exec_stmts:
                    cur.execute(s)
                conn.commit()
            finally:
                conn.close()
        else:
            conn = sqlite3.connect(src["sqlite_path"])
            try:
                for s in exec_stmts:
                    conn.execute(s.replace("`", ""))
                conn.commit()
            finally:
                conn.close()
    return {"ok": True, "executed": bool(req.execute_db), "sql": sql_text}
