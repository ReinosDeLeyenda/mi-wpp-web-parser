import math
import sqlite3
from world_db_sources import SCHEMA_PROFILES, _connect_mysql, load_sources

def _query_rows(src: dict, sql: str, params: tuple = ()) -> list[dict]:
    if src.get("type") == "mysql":
        conn = _connect_mysql(src)
        try:
            cur = conn.cursor()
            cur.execute(sql.replace("?", "%s"), params)
            rows = cur.fetchall()
            if rows and not isinstance(rows[0], dict):
                cols = [d[0] for d in cur.description]
                return [dict(zip(cols, r)) for r in rows]
            return list(rows)
        finally:
            conn.close()
    conn = sqlite3.connect(src["sqlite_path"])
    conn.row_factory = sqlite3.Row
    try:
        return [dict(r) for r in conn.execute(sql, params).fetchall()]
    finally:
        conn.close()

def fetch_spawns(source_id: str, kind: str, map_id: int, entry_filter: int | None = None, limit: int = 100000) -> list[dict]:
    src = next((s for s in load_sources() if s["id"] == source_id), None)
    if not src: return []
    prof = SCHEMA_PROFILES.get(src.get("schema", "trinity_335"), SCHEMA_PROFILES["trinity_335"])
    tbl = prof["go_table"] if kind == "gameobject" else prof["cr_table"]
    tpl = prof["go_tpl"] if kind == "gameobject" else prof["cr_tpl"]
    if src.get("type") == "mysql":
        where = "t.map = ?" + (" AND t.id = ?" if entry_filter else "")
        params = [int(map_id), int(entry_filter), int(limit)] if entry_filter else [int(map_id), int(limit)]
        sql = f"SELECT t.guid AS guid, t.id AS entry, COALESCE(tpl.name, '') AS name, t.map AS map_id, ROUND(t.position_x, 3) AS x, ROUND(t.position_y, 3) AS y, ROUND(t.position_z, 3) AS z, ROUND(t.orientation, 4) AS o FROM `{tbl}` t LEFT JOIN `{tpl}` tpl ON tpl.entry = t.id WHERE {where} LIMIT ?"
    else:
        where = "CAST(t.map AS INTEGER) = ?" + (" AND CAST(t.id AS INTEGER) = ?" if entry_filter else "")
        params = [int(map_id), int(entry_filter), int(limit)] if entry_filter else [int(map_id), int(limit)]
        sql = f"SELECT CAST(t.guid AS INTEGER) AS guid, CAST(t.id AS INTEGER) AS entry, COALESCE(tpl.name, '') AS name, CAST(t.map AS INTEGER) AS map_id, ROUND(CAST(t.position_x AS REAL), 3) AS x, ROUND(CAST(t.position_y AS REAL), 3) AS y, ROUND(CAST(t.position_z AS REAL), 3) AS z, ROUND(CAST(t.orientation AS REAL), 4) AS o FROM {tbl} t LEFT JOIN {tpl} tpl ON CAST(tpl.entry AS INTEGER) = CAST(t.id AS INTEGER) WHERE {where} LIMIT ?"
    return _query_rows(src, sql, tuple(params))

def compare_spawn_sets(set_a: list[dict], set_b: list[dict], tolerance_yards: float = 2.5) -> dict:
    by_entry_b = {}
    for item in set_b: by_entry_b.setdefault(int(item["entry"]), []).append(item)
    matched_b_idx, only_a, matched, moved = set(), [], [], []
    for a in set_a:
        eid = int(a["entry"])
        cands = by_entry_b.get(eid, [])
        best_j, best_dist = None, 999999.0
        for j, b in enumerate(cands):
            if (eid, j) in matched_b_idx: continue
            d = math.dist((float(a["x"]), float(a["y"]), float(a["z"])), (float(b["x"]), float(b["y"]), float(b["z"])))
            if d < best_dist: best_dist, best_j = d, j
        if best_j is not None and best_dist <= tolerance_yards:
            matched_b_idx.add((eid, best_j)); matched.append({**a, "status": "matched", "dist": round(best_dist, 2), "ref": cands[best_j]})
        elif best_j is not None and best_dist <= 25.0:
            matched_b_idx.add((eid, best_j)); moved.append({**a, "status": "moved", "dist": round(best_dist, 2), "ref": cands[best_j]})
        else:
            only_a.append({**a, "status": "only_a"})
    only_b = [{**b, "status": "only_b"} for eid, cands in by_entry_b.items() for j, b in enumerate(cands) if (eid, j) not in matched_b_idx]
    return {"summary": {"only_a": len(only_a), "only_b": len(only_b), "matched": len(matched), "moved": len(moved)}, "only_a": only_a, "only_b": only_b, "matched": matched, "moved": moved}

def fetch_waypoints(source_id: str, path_id: int) -> list[dict]:
    src = next((s for s in load_sources() if s["id"] == source_id), None)
    if not src: return []
    prof = SCHEMA_PROFILES.get(src.get("schema", "trinity_335"), SCHEMA_PROFILES["trinity_335"])
    tbl, ic, pc = prof["wp_table"], prof["wp_id_col"], prof["wp_pt_col"]
    sql = f"SELECT `{ic}` AS id, `{pc}` AS point, position_x AS x, position_y AS y, position_z AS z FROM `{tbl}` WHERE `{ic}` = ? ORDER BY `{pc}` ASC" if src.get("type") == "mysql" else f'SELECT CAST("{ic}" AS INTEGER) AS id, CAST("{pc}" AS INTEGER) AS point, CAST(position_x AS REAL) AS x, CAST(position_y AS REAL) AS y, CAST(position_z AS REAL) AS z FROM "{tbl}" WHERE CAST("{ic}" AS INTEGER) = ? ORDER BY CAST("{pc}" AS INTEGER) ASC'
    return _query_rows(src, sql, (int(path_id),))

def fetch_gossips(source_id: str, menu_id: int) -> list[dict]:
    src = next((s for s in load_sources() if s["id"] == source_id), None)
    if not src: return []
    prof = SCHEMA_PROFILES.get(src.get("schema", "trinity_335"), SCHEMA_PROFILES["trinity_335"])
    tbl, ic, oc, tc = prof["gossip_opt"], prof["gossip_id_col"], prof["gossip_opt_idx"], prof["gossip_text_col"]
    sql = f"SELECT `{ic}` AS menu_id, `{oc}` AS option_id, `{tc}` AS text FROM `{tbl}` WHERE `{ic}` = ? ORDER BY `{oc}` ASC" if src.get("type") == "mysql" else f'SELECT CAST("{ic}" AS INTEGER) AS menu_id, CAST("{oc}" AS INTEGER) AS option_id, "{tc}" AS text FROM "{tbl}" WHERE CAST("{ic}" AS INTEGER) = ? ORDER BY CAST("{oc}" AS INTEGER) ASC'
    return _query_rows(src, sql, (int(menu_id),))
