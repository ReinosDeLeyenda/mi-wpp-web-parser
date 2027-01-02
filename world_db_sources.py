import json
import re
import sqlite3
import subprocess
import tempfile
import zipfile
from pathlib import Path
from paths import STATE_DIR

SOURCES_CFG = STATE_DIR / "world_sources.json"
REFS_DIR = STATE_DIR / "world_refs"

SCHEMA_PROFILES = {
    "trinity_335": {"label": "TrinityCore 3.3.5a", "go_table": "gameobject", "go_tpl": "gameobject_template", "cr_table": "creature", "cr_tpl": "creature_template", "wp_table": "waypoint_data", "wp_id_col": "id", "wp_pt_col": "point", "gossip_opt": "gossip_menu_option", "gossip_id_col": "MenuID", "gossip_opt_idx": "OptionID", "gossip_text_col": "OptionText"},
    "azerothcore": {"label": "AzerothCore 3.3.5a", "go_table": "gameobject", "go_tpl": "gameobject_template", "cr_table": "creature", "cr_tpl": "creature_template", "wp_table": "waypoint_data", "wp_id_col": "id", "wp_pt_col": "point", "gossip_opt": "gossip_menu_option", "gossip_id_col": "MenuID", "gossip_opt_idx": "OptionID", "gossip_text_col": "OptionText"},
    "trinity_master": {"label": "TrinityCore Master", "go_table": "gameobject", "go_tpl": "gameobject_template", "cr_table": "creature", "cr_tpl": "creature_template", "wp_table": "waypoint_data", "wp_id_col": "id", "wp_pt_col": "point", "gossip_opt": "gossip_menu_option", "gossip_id_col": "MenuID", "gossip_opt_idx": "OptionIndex", "gossip_text_col": "OptionText"},
    "cmangos": {"label": "CMaNGOS", "go_table": "gameobject", "go_tpl": "gameobject_template", "cr_table": "creature", "cr_tpl": "creature_template", "wp_table": "creature_movement", "wp_id_col": "id", "wp_pt_col": "point", "gossip_opt": "gossip_menu_option", "gossip_id_col": "menu_id", "gossip_opt_idx": "id", "gossip_text_col": "option_text"},
}

TARGET_TABLES = {"gameobject", "gameobject_template", "creature", "creature_template", "waypoint_data", "waypoints", "creature_movement", "gossip_menu", "gossip_menu_option", "pool_template", "pool_creature", "pool_gameobject", "pool_pool", "quest_pool_members", "quest_pool_template", "game_event_pool", "pool_members"}

def load_sources() -> list[dict]:
    REFS_DIR.mkdir(parents=True, exist_ok=True)
    if not SOURCES_CFG.exists():
        return []
    try:
        data = json.loads(SOURCES_CFG.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []

def save_sources(items: list[dict]):
    REFS_DIR.mkdir(parents=True, exist_ok=True)
    SOURCES_CFG.write_text(json.dumps(items, indent=2, ensure_ascii=False), encoding="utf-8")

def _connect_mysql(src: dict):
    try:
        import pymysql
        return pymysql.connect(host=src.get("host", "127.0.0.1"), port=int(src.get("port", 3306)), user=src.get("user", "trinity"), password=src.get("password", "trinity"), database=src.get("database", "world"), charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor, connect_timeout=5)
    except ImportError:
        import mysql.connector
        return mysql.connector.connect(host=src.get("host", "127.0.0.1"), port=int(src.get("port", 3306)), user=src.get("user", "trinity"), password=src.get("password", "trinity"), database=src.get("database", "world"), connection_timeout=5)

def test_source(src: dict) -> dict:
    stype = src.get("type", "sqlite")
    prof = SCHEMA_PROFILES.get(src.get("schema", "trinity_335"), SCHEMA_PROFILES["trinity_335"])
    try:
        if stype == "mysql":
            conn = _connect_mysql(src)
            cur = conn.cursor()
            cur.execute(f"SELECT COUNT(*) AS cnt FROM `{prof['go_table']}`")
            row = cur.fetchone()
            cnt = row["cnt"] if isinstance(row, dict) else row[0]
            conn.close()
            return {"ok": True, "message": f"MySQL conectado ({cnt} GameObjects)"}
        db_file = Path(src.get("sqlite_path", ""))
        if not db_file.exists():
            return {"ok": False, "message": f"No existe: {db_file}"}
        conn = sqlite3.connect(db_file)
        cnt = conn.execute(f"SELECT COUNT(*) FROM {prof['go_table']}").fetchone()[0]
        conn.close()
        return {"ok": True, "message": f"SQLite listo ({cnt} GameObjects)"}
    except Exception as ex:
        return {"ok": False, "message": str(ex)}

def _split_sql_tuples(values_str: str) -> list[list]:
    rows, cur_row, cur_val = [], [], []
    in_str, escape, depth = False, False, 0
    for ch in values_str:
        if escape:
            cur_val.append(ch); escape = False; continue
        if ch == "\\":
            escape = True; continue
        if ch == "'":
            in_str = not in_str; continue
        if in_str:
            cur_val.append(ch); continue
        if ch == "(":
            if depth == 0: cur_row, cur_val = [], []
            else: cur_val.append(ch)
            depth += 1
        elif ch == ")":
            depth -= 1
            if depth == 0:
                raw = "".join(cur_val).strip()
                cur_row.append(None if raw.upper() == "NULL" else raw)
                rows.append(cur_row); cur_val = []
            else: cur_val.append(ch)
        elif ch == "," and depth == 1:
            raw = "".join(cur_val).strip()
            cur_row.append(None if raw.upper() == "NULL" else raw)
            cur_val = []
        elif depth >= 1:
            cur_val.append(ch)
    return rows

def _extract_sql_stream(sql_path: Path):
    if sql_path.suffix.lower() == ".zip":
        with zipfile.ZipFile(sql_path, "r") as zf:
            sql_names = [n for n in zf.namelist() if n.lower().endswith(".sql")]
            if not sql_names: raise ValueError("El .zip no contiene ningun .sql")
            with zf.open(sql_names[0], "r") as f:
                for raw_line in f: yield raw_line.decode("utf-8", errors="ignore")
    elif sql_path.suffix.lower() in {".7z", ".rar"}:
        tmp = Path(tempfile.mkdtemp(prefix="wpp_sql_"))
        subprocess.run(["7z", "x", "-y", f"-o{tmp}", str(sql_path)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        found = list(tmp.rglob("*.sql"))
        if not found: raise ValueError("El archivo comprimido no contiene ningun .sql")
        with found[0].open("r", encoding="utf-8", errors="ignore") as f:
            for line in f: yield line
    else:
        with sql_path.open("r", encoding="utf-8", errors="ignore") as f:
            for line in f: yield line

def _coerce_sql_val(v):
    if v is None:
        return None
    try:
        if "." in v:
            return float(v)
        return int(v)
    except ValueError:
        return v

def import_sql_to_sqlite(sql_file: str, out_sqlite: Path, progress_cb=None) -> dict:
    src_path = Path(sql_file)
    if not src_path.exists():
        raise FileNotFoundError(f"No existe: {src_path}")
    if out_sqlite.exists():
        out_sqlite.unlink()

    conn = sqlite3.connect(out_sqlite)
    conn.execute("PRAGMA journal_mode=OFF")
    conn.execute("PRAGMA synchronous=OFF")
    conn.execute("PRAGMA cache_size=-65536")
    conn.execute("PRAGMA temp_store=MEMORY")

    active_table, col_defs, created_tables, counts, buf = None, [], set(), {}, []
    batch_rows: dict[tuple[str, tuple[str, ...] | None, int], list[list]] = {}
    BATCH_LIMIT = 5000

    def _flush_batch(key):
        rows = batch_rows.get(key)
        if not rows:
            return
        tname, cols_t, n_cols = key
        ph = ",".join("?" * n_cols)
        if cols_t and len(cols_t) == n_cols:
            col_list = ",".join(f'"{c}"' for c in cols_t)
            sql_ins = f'INSERT OR IGNORE INTO "{tname}" ({col_list}) VALUES ({ph})'
        else:
            sql_ins = f'INSERT OR IGNORE INTO "{tname}" VALUES ({ph})'
        conn.executemany(sql_ins, rows)
        rows.clear()

    create_re = re.compile(r"^\s*CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?", re.IGNORECASE)
    insert_re = re.compile(r"^\s*INSERT\s+(?:IGNORE\s+)?INTO\s+`?(\w+)`?\s*(?:\(([^)]+)\))?\s*VALUES\s*(.+)$", re.IGNORECASE)

    for line_no, line in enumerate(_extract_sql_stream(src_path), 1):
        st = line.strip()
        if not st or st.startswith("--") or st.startswith("/*"):
            continue
        if active_table:
            if st.startswith(")"):
                if col_defs:
                    conn.execute(f'CREATE TABLE IF NOT EXISTS "{active_table}" ({", ".join(f"\"{c}\"" for c in col_defs)})')
                    created_tables.add(active_table)
                active_table, col_defs = None, []
            else:
                cm = re.match(r"^`?(\w+)`?\s+", st)
                if cm and cm.group(1).upper() not in {"PRIMARY", "KEY", "UNIQUE", "INDEX", "CONSTRAINT", "FULLTEXT"}:
                    col_defs.append(cm.group(1))
            continue

        mc = create_re.match(st)
        if mc:
            tname = mc.group(1).lower()
            if tname in TARGET_TABLES:
                active_table, col_defs = tname, []
            continue

        if buf or insert_re.match(st):
            buf.append(st)
            if not st.endswith(";"):
                continue
            full_stmt = " ".join(buf)[:-1]
            buf = []
            mi = insert_re.match(full_stmt)
            if not mi:
                continue
            tname = mi.group(1).lower()
            if tname not in TARGET_TABLES or tname not in created_tables:
                continue
            cols = tuple(c.strip(" `") for c in mi.group(2).split(",")) if mi.group(2) else None
            tuples = _split_sql_tuples(mi.group(3))
            if not tuples:
                continue
            n_cols = len(tuples[0])
            bkey = (tname, cols, n_cols)
            bucket = batch_rows.setdefault(bkey, [])
            for r in tuples:
                if len(r) >= n_cols:
                    bucket.append([_coerce_sql_val(v) for v in r[:n_cols]])
            counts[tname] = counts.get(tname, 0) + len(tuples)
            if len(bucket) >= BATCH_LIMIT:
                _flush_batch(bkey)
                if progress_cb:
                    progress_cb(tname, counts[tname])

    for bkey in list(batch_rows.keys()):
        _flush_batch(bkey)

    if "gameobject" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ref_go_map ON gameobject (map, id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ref_go_map_cast ON gameobject (CAST(map AS INTEGER), CAST(id AS INTEGER))")
    if "creature" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ref_cr_map ON creature (map, id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ref_cr_map_cast ON creature (CAST(map AS INTEGER), CAST(id AS INTEGER))")
    if "waypoint_data" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ref_wp_id ON waypoint_data (id)")
    if "gossip_menu_option" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ref_gossip ON gossip_menu_option (MenuID)")

    if "pool_gameobject" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_pool_go_entry ON pool_gameobject (pool_entry)")
    if "pool_creature" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_pool_cr_entry ON pool_creature (pool_entry)")
    if "pool_members" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_pool_members_pool ON pool_members (poolSpawnId)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_pool_members_type_spawn ON pool_members (type, spawnId)")
    if "pool_pool" in created_tables:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_pool_pp_mother ON pool_pool (mother_pool)")
    conn.commit()
    conn.close()
    return counts
