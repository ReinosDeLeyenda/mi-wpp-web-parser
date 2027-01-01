import sys
from contextlib import closing
from functools import lru_cache
import sqlite3
import threading
import json
import tempfile
import os

from paths import STATE_DIR

DB_PATH = STATE_DIR / "sniffs.db"
CONFIG_PATH = STATE_DIR / "config.json"
DB_WRITE_LOCK = threading.Lock()
_INDEX_MIGRATED = False
_INDEX_RUNNING = False
DB_OPTIMIZATION_STATE = {"running": False, "pct": 100, "step": 0, "total": 5, "label": "", "elapsed": 0.0}

def _ensure_search_indexes(conn):
    global _INDEX_MIGRATED, _INDEX_RUNNING
    if _INDEX_MIGRATED or _INDEX_RUNNING:
        return
    if not DB_WRITE_LOCK.acquire(blocking=False):
        return
    _INDEX_RUNNING = True
    try:
        if _INDEX_MIGRATED:
            return
        try:
            existing_idx = {
                r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='index'").fetchall()
            }
            has_stat = bool(
                conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sqlite_stat1'").fetchone()
            )
            need_idx = not {"idx_fo_op_file_cnt", "idx_fe_ent", "idx_sf_exp_id"}.issubset(existing_idx)
            need_drop = "idx_fo_op" in existing_idx
            if need_idx or need_drop or not has_stat:
                import time
                t0 = time.time()
                steps = [
                    ("Indexing file_opcodes (opcode_id, file_id, pkt_count)...", "CREATE INDEX IF NOT EXISTS idx_fo_op_file_cnt ON file_opcodes(opcode_id, file_id, pkt_count);"),
                    ("Indexing file_entities (entity)...", "CREATE INDEX IF NOT EXISTS idx_fe_ent ON file_entities(entity);"),
                    ("Indexing sniff_files (expansion, id)...", "CREATE INDEX IF NOT EXISTS idx_sf_exp_id ON sniff_files(expansion, id);"),
                    ("Removing redundant idx_fo_op...", "DROP INDEX IF EXISTS idx_fo_op;"),
                    ("Updating query planner statistics (ANALYZE)...", "PRAGMA analysis_limit = 400; ANALYZE;"),
                ]
                total = len(steps)
                DB_OPTIMIZATION_STATE.update({"running": True, "pct": 0, "step": 0, "total": total, "label": "Starting...", "elapsed": 0.0})
                sys.stderr.write("\n[DB] Optimizing database search indexes (one-time upgrade)...\n"); sys.stderr.flush()
                for idx_i, (label, sql_stmt) in enumerate(steps, 1):
                    pct = int((idx_i - 1) * 100 / total)
                    DB_OPTIMIZATION_STATE.update({"running": True, "pct": pct, "step": idx_i, "total": total, "label": label, "elapsed": round(time.time() - t0, 1)})
                    bar = "#" * (pct // 5) + "-" * (20 - pct // 5)
                    sys.stderr.write(f"\r[DB] [{bar}] {pct:3d}% ({idx_i}/{total}) {label:<54}"); sys.stderr.flush()
                    conn.executescript(sql_stmt)
                conn.execute("PRAGMA analysis_limit = 400;")
                conn.execute("PRAGMA optimize;")
                conn.commit()
                elapsed = round(time.time() - t0, 1)
                DB_OPTIMIZATION_STATE.update({"running": False, "pct": 100, "step": total, "total": total, "label": "Optimization complete!", "elapsed": elapsed})
                sys.stderr.write(f"\r[DB] [{'#' * 20}] 100% ({total}/{total}) Optimization complete in {elapsed:.1f}s!{' ' * 24}\n"); sys.stderr.flush()
            else:
                conn.execute("PRAGMA analysis_limit = 400;")
                conn.execute("PRAGMA optimize;")
                print("[DB] Search indexes verified - server ready at http://127.0.0.1:8000", file=sys.__stderr__, flush=True)
        except Exception as exc:
            DB_OPTIMIZATION_STATE.update({"running": False, "label": f"Warning: {exc}"})
            sys.stderr.write(f"\n[DB] Index optimization warning: {exc}\n"); sys.stderr.flush()
        _INDEX_MIGRATED = True
    finally:
        _INDEX_RUNNING = False
        DB_WRITE_LOCK.release()

def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=60.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA cache_size=-262144")
    conn.execute("PRAGMA mmap_size=2147483648")
    conn.execute("PRAGMA temp_store=MEMORY")
    if conn.execute("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='remove_packet_payloads'").fetchone():
        _ensure_search_indexes(conn)
        return conn
    conn.executescript('''
        PRAGMA journal_mode = WAL;
        BEGIN IMMEDIATE;
        CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS sniff_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT UNIQUE,
            expansion TEXT DEFAULT 'all',
            patch TEXT DEFAULT '',
            parsed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS index_metadata (
            file_id INTEGER PRIMARY KEY,
            revision INTEGER NOT NULL,
            full_text INTEGER NOT NULL DEFAULT 0,
            first_time TEXT,
            last_time TEXT
        );
        CREATE TRIGGER IF NOT EXISTS remove_index_metadata AFTER DELETE ON sniff_files
        BEGIN
            DELETE FROM index_metadata WHERE file_id=old.id;
        END;
        CREATE TABLE IF NOT EXISTS packet_payloads (
            id INTEGER PRIMARY KEY,
            file_id INTEGER NOT NULL,
            opcode_id INTEGER NOT NULL,
            payload TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_payload_file ON packet_payloads(file_id);
        CREATE TRIGGER IF NOT EXISTS remove_packet_payloads AFTER DELETE ON sniff_files
        BEGIN
            DELETE FROM packet_payloads WHERE file_id=old.id;
        END;
        CREATE TABLE IF NOT EXISTS opcodes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            direction TEXT,
            opcode TEXT,
            opcode_hex TEXT,
            UNIQUE(direction, opcode, opcode_hex)
        );
        CREATE TABLE IF NOT EXISTS file_opcodes (
            file_id INTEGER,
            opcode_id INTEGER,
            pkt_count INTEGER,
            PRIMARY KEY (file_id, opcode_id)
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS file_entities (
            file_id INTEGER,
            entity TEXT,
            PRIMARY KEY (file_id, entity)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS idx_fo_op_file_cnt ON file_opcodes(opcode_id, file_id, pkt_count);
        CREATE INDEX IF NOT EXISTS idx_fe_ent ON file_entities(entity);
        CREATE INDEX IF NOT EXISTS idx_sf_exp_id ON sniff_files(expansion, id);
        DROP INDEX IF EXISTS idx_fo_op;
        CREATE TABLE IF NOT EXISTS unsupported_builds (
            build TEXT PRIMARY KEY,
            wpp_mtime REAL DEFAULT 0,
            detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS parse_stats (
            filename TEXT PRIMARY KEY,
            status TEXT,
            error_msg TEXT DEFAULT '',
            parsed_ok INTEGER DEFAULT 0,
            parsed_err INTEGER DEFAULT 0,
            skipped INTEGER DEFAULT 0,
            no_struct INTEGER DEFAULT 0,
            total_wpp INTEGER DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        COMMIT;
    ''')
    _ensure_search_indexes(conn)
    return conn


@lru_cache(maxsize=1)
def full_text_available() -> bool:
    with closing(sqlite3.connect(":memory:")) as conn:
        try:
            conn.execute("CREATE VIRTUAL TABLE f USING fts5(payload, tokenize='trigram')")
        except sqlite3.OperationalError:
            return False
        return True


def ensure_full_text(conn):
    # Use external content so each payload is stored once and file-specific deletes are indexed.
    if conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='packet_fts'").fetchone():
        return
    conn.execute("""
        CREATE VIRTUAL TABLE packet_fts USING fts5(
            payload, content='packet_payloads', content_rowid='id', tokenize='trigram'
        )
    """)
    conn.execute("INSERT INTO packet_fts(packet_fts) VALUES('rebuild')")
    conn.execute("""
        CREATE TRIGGER IF NOT EXISTS add_packet_text AFTER INSERT ON packet_payloads BEGIN
            INSERT INTO packet_fts(rowid, payload) VALUES(new.id, new.payload);
        END
    """)
    conn.execute("""
        CREATE TRIGGER IF NOT EXISTS remove_packet_text AFTER DELETE ON packet_payloads BEGIN
            INSERT INTO packet_fts(packet_fts, rowid, payload) VALUES('delete', old.id, old.payload);
        END
    """)


def load_config():
    default_cfg = {"wpp_path": "", "sniffs_dir": "", "temp_dir": os.path.abspath("temp"), "workers": 8, "max_ram_gb": 8, "full_text_index": False, "auto_delete_verified": False, "config_error": ""}
    if os.path.isfile(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8-sig") as f:
                raw = f.read().strip()
            if not raw:
                return {**default_cfg, "config_error": "config.json esta vacio."}
            data = json.loads(raw)
            if not isinstance(data, dict):
                return {**default_cfg, "config_error": "config.json no tiene un objeto JSON valido."}
            return {**default_cfg, **data, "config_error": ""}
        except json.JSONDecodeError as e:
            err_msg = f"Error de sintaxis en config.json (linea {e.lineno}, columna {e.colno}): {e.msg}"
            print(f"[ERROR CONFIG] {err_msg}", flush=True)
            return {**default_cfg, "config_error": err_msg}
        except Exception as e:
            return {**default_cfg, "config_error": f"No se pudo leer config.json: {e}"}

    try:
        conn = get_db()
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        conn.close()
        if rows:
            migrated = {"wpp_path": "", "sniffs_dir": "", "temp_dir": os.path.abspath("temp"), "workers": 8, "max_ram_gb": 8}
            migrated.update({r["key"]: r["value"] for r in rows})
            with open(CONFIG_PATH, "w", encoding="utf-8") as f:
                json.dump(migrated, f, indent=4, ensure_ascii=False)
            return {**default_cfg, **migrated}
    except Exception:
        pass
    return default_cfg
def save_config(wpp_path: str, sniffs_dir: str, temp_dir: str, workers: int = 8, max_ram_gb: float = 8.0,
                full_text_index: bool = False, auto_delete_verified: bool = False, **options):
    data = {
        **options,
        "full_text_index": full_text_index,
        "auto_delete_verified": auto_delete_verified,
        "wpp_path": wpp_path.strip('" '),
        "sniffs_dir": sniffs_dir.strip('" '),
        "temp_dir": temp_dir.strip('" '),
        "workers": max(1, int(workers or 8)), "max_ram_gb": max(1.0, float(max_ram_gb or 8.0))
    }
    f = tempfile.NamedTemporaryFile(dir=os.path.dirname(os.path.abspath(CONFIG_PATH)), mode="w",
                                    encoding="utf-8", delete=False)
    try:
        with f:
            json.dump(data, f, indent=4, ensure_ascii=False)
        os.replace(f.name, CONFIG_PATH)
    finally:
        if os.path.exists(f.name):
            os.unlink(f.name)
    if not full_text_index and os.path.isfile(DB_PATH):
        with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
            conn.execute("DELETE FROM packet_payloads")
            conn.execute("UPDATE index_metadata SET full_text=0 WHERE full_text=1")

def get_or_create_opcode(c, cache, direction, opcode, opcode_hex):
    key = (direction, opcode, opcode_hex)
    if key in cache:
        return cache[key]
    with DB_WRITE_LOCK:
        c.execute("INSERT OR IGNORE INTO opcodes (direction, opcode, opcode_hex) VALUES (?, ?, ?)", key)
        c.execute("SELECT id FROM opcodes WHERE direction=? AND opcode=? AND opcode_hex=?", key)
        op_id = c.fetchone()[0]
    cache[key] = op_id
    return op_id

def save_grouped_index(file_id: int, op_counts: dict, entities_set: set, conn):
    with DB_WRITE_LOCK:
        c = conn.cursor()
        c.execute("DELETE FROM file_opcodes WHERE file_id = ?", (file_id,))
        c.execute("DELETE FROM file_entities WHERE file_id = ?", (file_id,))
        if op_counts:
            c.executemany("INSERT INTO file_opcodes (file_id, opcode_id, pkt_count) VALUES (?, ?, ?)", [(file_id, oid, cnt) for oid, cnt in op_counts.items()])
        if entities_set:
            c.executemany("INSERT INTO file_entities (file_id, entity) VALUES (?, ?)", [(file_id, ent) for ent in entities_set])
        conn.commit()

def get_unsupported_builds(wpp_path: str) -> set:
    if not wpp_path or not os.path.isfile(wpp_path):
        return set()
    cur_mtime = round(os.path.getmtime(wpp_path), 2)
    conn = get_db()
    try:
        rows = conn.execute("SELECT build, wpp_mtime FROM unsupported_builds").fetchall()
        if not rows:
            return set()
        # Si WowPacketParser.exe se ha actualizado (distinto mtime), limpiar cache automaticamente
        if any(abs((r["wpp_mtime"] or 0) - cur_mtime) > 1.0 for r in rows):
            with DB_WRITE_LOCK:
                conn.execute("DELETE FROM unsupported_builds")
                conn.execute("DELETE FROM parse_stats WHERE status = 'error'")
                conn.commit()
            print(">>> [WPP ACTUALIZADO] Se detecto un WowPacketParser.exe nuevo. Cache de builds y archivos fallidos limpiada.", flush=True)
            return set()
        return {r["build"] for r in rows}
    finally:
        conn.close()

def mark_build_unsupported(build_tag: str, wpp_path: str):
    if not build_tag or not wpp_path or not os.path.isfile(wpp_path):
        return
    cur_mtime = round(os.path.getmtime(wpp_path), 2)
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute(
                "INSERT INTO unsupported_builds (build, wpp_mtime) VALUES (?, ?) ON CONFLICT(build) DO UPDATE SET wpp_mtime=excluded.wpp_mtime, detected_at=CURRENT_TIMESTAMP",
                (build_tag, cur_mtime)
            )
            conn.commit()
        finally:
            conn.close()

def get_previously_failed_files() -> set:
    conn = get_db()
    try:
        rows = conn.execute("SELECT filename FROM parse_stats WHERE status = 'error'").fetchall()
        return {r["filename"] for r in rows}
    except Exception:
        return set()
    finally:
        conn.close()


def _bg_index_warmup():
    try:
        _w_conn = get_db()
        _w_conn.close()
    except Exception:
        pass

threading.Thread(target=_bg_index_warmup, daemon=True).start()
