import sqlite3
import threading
import json
import os

DB_PATH = "sniffs.db"
CONFIG_PATH = "config.json"
DB_WRITE_LOCK = threading.Lock()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.executescript('''
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS sniff_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT UNIQUE,
            expansion TEXT DEFAULT 'all',
            patch TEXT DEFAULT '',
            parsed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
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
        CREATE INDEX IF NOT EXISTS idx_fo_op ON file_opcodes(opcode_id);
        CREATE INDEX IF NOT EXISTS idx_fe_ent ON file_entities(entity);
    ''')
    return conn

def load_config():
    default_cfg = {"wpp_path": "", "sniffs_dir": "", "temp_dir": os.path.abspath("temp"), "workers": 8}
    if os.path.isfile(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8-sig") as f:
                return {**default_cfg, **json.load(f)}
        except Exception:
            pass
    try:
        conn = get_db()
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        conn.close()
        if rows:
            migrated = {**default_cfg, **{r["key"]: r["value"] for r in rows}}
            with open(CONFIG_PATH, "w", encoding="utf-8") as f:
                json.dump(migrated, f, indent=4, ensure_ascii=False)
            return migrated
    except Exception:
        pass
    return default_cfg

def save_config(wpp_path: str, sniffs_dir: str, temp_dir: str, workers: int = 8):
    data = {
        "wpp_path": wpp_path.strip('" '),
        "sniffs_dir": sniffs_dir.strip('" '),
        "temp_dir": temp_dir.strip('" '),
        "workers": max(1, min(64, int(workers or 8)))
    }
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)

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
