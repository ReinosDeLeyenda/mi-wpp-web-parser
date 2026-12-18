from fastapi import FastAPI, Query, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import sqlite3
import subprocess
import zipfile
import gzip
import shutil
import zlib
import re
import os

app = FastAPI()
os.makedirs('static', exist_ok=True)
app.mount('/static', StaticFiles(directory='static'), name='static')
@app.middleware('http')
async def add_no_cache_header(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith('/api/'):
        response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate'
    return response
os.makedirs("logos", exist_ok=True)
app.mount("/logos", StaticFiles(directory="logos"), name="logos")
DB_PATH = "sniffs.db"

SNIFF_EXTS = (".pkt", ".bin")
ARCHIVE_EXTS = (".zip", ".7z", ".rar", ".gz")

class SettingsModel(BaseModel):
    wpp_path: str
    sniffs_dir: str
    temp_dir: str

BUILD_PATCH_RANGES = [
    (5875, "classic", "1.12"), (6005, "classic", "1.x"),
    (6180, "tbc", "2.0"), (6546, "tbc", "2.0"), (6739, "tbc", "2.1"),
    (7359, "tbc", "2.2"), (7799, "tbc", "2.3"), (8606, "tbc", "2.4"),
    (9551, "wotlk", "3.0"), (9947, "wotlk", "3.1"), (10505, "wotlk", "3.2"), (12340, "wotlk", "3.3"),
    (13623, "cata", "4.0"), (14007, "cata", "4.1"), (14480, "cata", "4.2"), (15595, "cata", "4.3"),
    (16135, "mop", "5.0"), (16357, "mop", "5.1"), (16826, "mop", "5.2"), (17128, "mop", "5.3"), (18414, "mop", "5.4"),
    (19342, "wod", "6.0"), (20173, "wod", "6.1"), (21742, "wod", "6.2"),
    (22996, "legion", "7.0"), (23420, "legion", "7.1"), (24742, "legion", "7.2"), (26972, "legion", "7.3"),
    (28153, "bfa", "8.0"), (29600, "bfa", "8.1"), (32494, "bfa", "8.2"), (35662, "bfa", "8.3"),
    (37474, "sl", "9.0"), (40725, "sl", "9.1"), (46181, "sl", "9.2"),
    (48069, "df", "10.0"), (50793, "df", "10.1"), (55666, "df", "10.2"),
    (57689, "tww", "11.0"), (60000, "tww", "11.1"), (65389, "tww", "11.2"),
    (68000, "midnight", "12.0"), (999999, "midnight", "12.x")
]

EXP_PREFIX_MAP = {
    "1": "classic", "2": "tbc", "3": "wotlk", "4": "cata",
    "5": "mop", "6": "wod", "7": "legion", "8": "bfa",
    "9": "sl", "10": "df", "11": "tww", "12": "midnight"
}

def map_build_info(build: int) -> tuple[str, str]:
    for max_b, exp, patch in BUILD_PATCH_RANGES:
        if build <= max_b:
            return exp, patch
    return "midnight", "12.0"

def detect_expansion_and_patch(text: str) -> tuple[str, str]:
    m_ver = re.search(r"\b(1[0-2]|[1-9])\.(\d{1,2})\.\d+\b", text)
    if m_ver:
        maj, minor = m_ver.group(1), m_ver.group(2)
        exp = EXP_PREFIX_MAP.get(maj, "all")
        return exp, f"{maj}.{minor}"
    m_paren = re.search(r"\((\d{4,6})\)", text)
    if m_paren:
        return map_build_info(int(m_paren.group(1)))
    m_build = re.search(r"(?:build|version)[:\s=]+(?:[\d\.]+[\s\._-]+)?(\d{4,6})\b", text, re.IGNORECASE)
    if m_build:
        return map_build_info(int(m_build.group(1)))
    m_file = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", text)
    if m_file:
        b = int(m_file.group(1))
        if 3000 <= b <= 99999:
            return map_build_info(b)
    return "all", ""

def detect_expansion_from_header(txt_path: str, rel_name: str = "") -> tuple[str, str]:
    exp, patch = detect_expansion_and_patch(rel_name or os.path.basename(txt_path))
    if exp != "all":
        return exp, patch
    try:
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            head = "".join(f.readline() for _ in range(50))
            return detect_expansion_and_patch(head)
    except Exception:
        pass
    return "all", ""
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.executescript('''
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
        );
        CREATE TABLE IF NOT EXISTS sniff_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT UNIQUE,
            expansion TEXT DEFAULT 'all',
            parsed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS opcodes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            direction TEXT,
            opcode TEXT,
            opcode_hex TEXT,
            UNIQUE(direction, opcode, opcode_hex)
        );
        CREATE TABLE IF NOT EXISTS packets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER,
            packet_number INTEGER,
            opcode_id INTEGER,
            timestamp TEXT,
            payload_z BLOB,
            FOREIGN KEY(file_id) REFERENCES sniff_files(id),
            FOREIGN KEY(opcode_id) REFERENCES opcodes(id)
        );
        CREATE INDEX IF NOT EXISTS idx_packets_file_op ON packets(file_id, opcode_id);
        CREATE INDEX IF NOT EXISTS idx_packets_op ON packets(opcode_id);
    ''')
    cols = [r[1] for r in conn.execute("PRAGMA table_info(sniff_files)").fetchall()]
    if "patch" not in cols:
        conn.execute("ALTER TABLE sniff_files ADD COLUMN patch TEXT DEFAULT ''")
    if "expansion" not in cols:
        conn.execute("ALTER TABLE sniff_files ADD COLUMN expansion TEXT DEFAULT 'all'")
    return conn

@app.get("/api/settings")
def get_settings():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT key, value FROM settings")
    data = {row["key"]: row["value"] for row in c.fetchall()}
    conn.close()
    return {
        "wpp_path": data.get("wpp_path", ""),
        "sniffs_dir": data.get("sniffs_dir", ""),
        "temp_dir": data.get("temp_dir", os.path.abspath("temp"))
    }

@app.post("/api/settings")
def save_settings(settings: SettingsModel):
    conn = get_db()
    c = conn.cursor()
    c.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('wpp_path', ?)", (settings.wpp_path.strip('" '),))
    c.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('sniffs_dir', ?)", (settings.sniffs_dir.strip('" '),))
    c.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('temp_dir', ?)", (settings.temp_dir.strip('" '),))
    conn.commit()
    conn.close()
    return {"status": "ok"}

def inspect_archive_contents(file_path: str) -> str:
    low = file_path.lower()
    counts = {}
    try:
        names = []
        if low.endswith(".zip"):
            with zipfile.ZipFile(file_path, "r") as zf:
                names = [n for n in zf.namelist() if not n.endswith("/")]
        elif low.endswith(".7z"):
            import py7zr
            with py7zr.SevenZipFile(file_path, mode="r") as z:
                names = z.getnames()
        elif low.endswith(".rar"):
            import rarfile
            with rarfile.RarFile(file_path) as rf:
                names = [m.filename for m in rf.infolist() if not m.isdir()]
        elif low.endswith(".gz"):
            inner = os.path.splitext(os.path.basename(file_path))[0]
            ext = os.path.splitext(inner)[1].lower() or ".pkt"
            return f"1 {ext}"

        for n in names:
            ext = os.path.splitext(n)[1].lower()
            if ext in (".pkt", ".bin", ".txt", ".zip", ".7z", ".rar", ".gz"):
                counts[ext] = counts.get(ext, 0) + 1
    except Exception:
        return "Comprimido (sin vista previa)"

    if not counts:
        return "0 sniffs"
    return ", ".join(f"{v} {k}" for k, v in sorted(counts.items()))

@app.get("/api/local-sniffs")
def list_local_sniffs(subpath: str = Query("")):
    cfg = get_settings()
    sniffs_dir = cfg["sniffs_dir"]
    if not sniffs_dir or not os.path.exists(sniffs_dir):
        return {"error": f"No se puede acceder a la ruta: {sniffs_dir}", "folders": [], "files": []}

    target_dir = os.path.normpath(os.path.join(sniffs_dir, subpath)) if subpath else os.path.normpath(sniffs_dir)
    if not os.path.isdir(target_dir):
        return {"error": f"Subcarpeta no valida: {target_dir}", "folders": [], "files": []}

    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, filename, expansion FROM sniff_files")
    imported = {row["filename"]: {"id": row["id"], "expansion": row["expansion"]} for row in c.fetchall()}
    conn.close()

    folders, files = [], []
    try:
        entries = sorted(os.scandir(target_dir), key=lambda e: e.name.lower())
    except Exception as ex:
        return {"error": f"Error leyendo directorio: {ex}", "folders": [], "files": []}

    for entry in entries:
        rel_path = os.path.relpath(entry.path, sniffs_dir)
        if entry.is_dir():
            sub_cnt = 0
            try:
                for _, _, fnames in os.walk(entry.path):
                    for fn in fnames:
                        if fn.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                            sub_cnt += 1
                    if sub_cnt >= 10000:
                        break
            except Exception:
                pass
            folders.append({
                "name": entry.name,
                "rel_path": rel_path,
                "items_count": sub_cnt
            })
        elif entry.is_file():
            low = entry.name.lower()
            if low.endswith((".pkt", ".bin", ".zip", ".7z", ".rar", ".gz")):
                size_mb = round(entry.stat().st_size / (1024 * 1024), 2)
                info = imported.get(rel_path)
                files.append({
                    "name": entry.name,
                    "filename": rel_path,
                    "is_archive": low.endswith((".zip", ".7z", ".rar", ".gz")),
                    "size_mb": size_mb,
                    "imported": info is not None,
                    "file_id": info["id"] if info else None,
                    "expansion": info["expansion"] if info else "all"
                })
    return {"current_subpath": subpath, "folders": folders, "files": files}
def get_or_create_opcode(c, cache, direction, opcode, opcode_hex):
    key = (direction, opcode, opcode_hex)
    if key in cache:
        return cache[key]
    c.execute("INSERT OR IGNORE INTO opcodes (direction, opcode, opcode_hex) VALUES (?, ?, ?)", key)
    c.execute("SELECT id FROM opcodes WHERE direction=? AND opcode=? AND opcode_hex=?", key)
    op_id = c.fetchone()[0]
    cache[key] = op_id
    return op_id

def extract_single_archive(archive_path: str, dest_dir: str):
    low = archive_path.lower()
    os.makedirs(dest_dir, exist_ok=True)
    if low.endswith(".zip"):
        with zipfile.ZipFile(archive_path, "r") as zf:
            for member in zf.infolist():
                if member.is_dir():
                    continue
                try:
                    zf.extract(member, dest_dir)
                except Exception as e:
                    print(f"[AVISO] Saltando entrada corrupta en ZIP ({member.filename}): {e}")
    elif low.endswith(".gz"):
        out_name = os.path.splitext(os.path.basename(archive_path))[0]
        if not out_name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
            out_name += ".pkt"
        out_path = os.path.join(dest_dir, out_name)
        with gzip.open(archive_path, "rb") as f_in, open(out_path, "wb") as f_out:
            shutil.copyfileobj(f_in, f_out)
    elif low.endswith(".7z"):
        try:
            import py7zr
            with py7zr.SevenZipFile(archive_path, mode="r") as z:
                z.extractall(path=dest_dir)
        except ImportError:
            raise HTTPException(status_code=500, detail="Falta libreria py7zr. Ejecuta: pip install py7zr")
    elif low.endswith(".rar"):
        try:
            import rarfile
            with rarfile.RarFile(archive_path) as rf:
                for member in rf.infolist():
                    if member.isdir():
                        continue
                    try:
                        rf.extract(member, dest_dir)
                    except Exception as e:
                        print(f"[AVISO] Saltando entrada corrupta en RAR ({member.filename}): {e}")
        except ImportError:
            raise HTTPException(status_code=500, detail="Falta libreria rarfile. Ejecuta: pip install rarfile")
def extract_sniffs_from_archive(archive_path: str, work_dir: str) -> list:
    initial_dir = os.path.join(work_dir, "step_0")
    extract_single_archive(archive_path, initial_dir)

    step = 1
    while True:
        nested_archives = []
        for root, _, files in os.walk(work_dir):
            for f in files:
                if f.lower().endswith(ARCHIVE_EXTS):
                    nested_archives.append(os.path.join(root, f))

        if not nested_archives or step > 10:
            break

        for arch in nested_archives:
            sub_out = os.path.join(work_dir, f"step_{step}_{abs(hash(arch))}")
            extract_single_archive(arch, sub_out)
            os.remove(arch)
        step += 1

    extracted_sniffs = []
    for root, _, files in os.walk(work_dir):
        for f in sorted(files):
            full_p = os.path.join(root, f)
            low_f = f.lower()
            if low_f.endswith(SNIFF_EXTS):
                extracted_sniffs.append(full_p)
            elif low_f.endswith(".txt") and is_valid_wpp_txt(full_p):
                extracted_sniffs.append(full_p)

    return extracted_sniffs
HEADER_REGEX = re.compile(
    r"^(ServerToClient|ClientToServer):\s+(\S+)\s+\((0x[0-9A-Fa-f]+)\).*?Time:\s+([\d/:\.\s]+)\s+Number:\s+(\d+)"
)

def is_valid_wpp_txt(txt_path: str) -> bool:
    try:
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            for _ in range(80):
                line = f.readline()
                if not line:
                    break
                if HEADER_REGEX.match(line):
                    return True
    except Exception:
        pass
    return False

def import_txt_to_db(txt_path: str, db_filename: str) -> int:
    if not os.path.exists(txt_path):
        raise HTTPException(status_code=500, detail=f"No se encontro el archivo de texto para {db_filename}.")

    exp_code, patch_code = detect_expansion_from_header(txt_path, db_filename)
    conn = get_db()
    c = conn.cursor()

    c.execute("SELECT id FROM sniff_files WHERE filename = ?", (db_filename,))
    row = c.fetchone()
    if row:
        c.execute("DELETE FROM packets WHERE file_id = ?", (row[0],))
        c.execute("UPDATE sniff_files SET expansion = ?, patch = ? WHERE id = ?", (exp_code, patch_code, row[0]))
        file_id = row[0]
    else:
        c.execute("INSERT INTO sniff_files (filename, expansion, patch) VALUES (?, ?, ?)", (db_filename, exp_code, patch_code))
        file_id = c.lastrowid
    conn.commit()

    opcode_cache = {}
    packets_batch = []
    current_meta = None
    payload_lines = []
    total_inserted = 0

    def flush_batch():
        nonlocal total_inserted
        if packets_batch:
            c.executemany('''
                INSERT INTO packets (file_id, packet_number, opcode_id, timestamp, payload_z)
                VALUES (?, ?, ?, ?, ?)
            ''', packets_batch)
            total_inserted += len(packets_batch)
            packets_batch.clear()

    with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
        for line in f:
            match = HEADER_REGEX.match(line)
            if match:
                if current_meta:
                    raw_text = "\n".join(payload_lines).strip().encode("utf-8")
                    packets_batch.append((*current_meta, zlib.compress(raw_text, level=6)))
                if len(packets_batch) >= 5000:
                    flush_batch()
                direction, opcode, opcode_hex, timestamp, number = match.groups()
                op_id = get_or_create_opcode(c, opcode_cache, direction, opcode, opcode_hex)
                current_meta = (file_id, int(number), op_id, timestamp.strip())
                payload_lines = []
            else:
                if current_meta is not None:
                    payload_lines.append(line.rstrip())

        if current_meta:
            raw_text = "\n".join(payload_lines).strip().encode("utf-8")
            packets_batch.append((*current_meta, zlib.compress(raw_text, level=6)))
        flush_batch()

    conn.commit()
    conn.close()
    return total_inserted

def parse_pkt_to_db(pkt_path: str, db_filename: str, wpp_path: str) -> int:
    base_name = os.path.splitext(pkt_path)[0]
    temp_txt = f"{base_name}_parsed.txt"
    subprocess.run([wpp_path, pkt_path], check=True)
    if not os.path.exists(temp_txt):
        raise HTTPException(status_code=500, detail=f"WPP no genero _parsed.txt para {db_filename}.")
    return import_txt_to_db(temp_txt, db_filename)
def process_single_entry(rel_path: str, wpp_path: str, sniffs_dir: str, temp_dir: str) -> int:
    src_file = os.path.join(sniffs_dir, rel_path)
    if not os.path.isfile(src_file):
        raise HTTPException(status_code=404, detail=f"Archivo {rel_path} no encontrado.")

    work_dir = os.path.join(temp_dir, f"job_{os.getpid()}_{abs(hash(rel_path))}")
    os.makedirs(work_dir, exist_ok=True)
    total = 0

    try:
        low = rel_path.lower()
        if low.endswith(ARCHIVE_EXTS):
            extracted = extract_sniffs_from_archive(src_file, work_dir)
            if not extracted:
                raise HTTPException(status_code=400, detail=f"No se encontraron .pkt/.bin dentro de {rel_path}.")
            for item_file in extracted:
                db_name = rel_path if len(extracted) == 1 else f"{rel_path} -> {os.path.basename(item_file)}"
                if item_file.lower().endswith(".txt"):
                    total += import_txt_to_db(item_file, db_name)
                else:
                    total += parse_pkt_to_db(item_file, db_name, wpp_path)
        else:
            temp_pkt = os.path.join(work_dir, os.path.basename(src_file))
            shutil.copy2(src_file, temp_pkt)
            total += parse_pkt_to_db(temp_pkt, rel_path, wpp_path)
        return total
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

@app.post("/api/parse")
def parse_sniff(filename: str = Query(...)):
    cfg = get_settings()
    if not os.path.isfile(cfg["wpp_path"]):
        raise HTTPException(status_code=400, detail="Ruta a WowPacketParser.exe no valida.")
    count = process_single_entry(filename, cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"])
    return {"status": "ok", "packets_imported": count}

class BatchParseRequest(BaseModel):
    paths: list[str]

@app.post("/api/parse-selected")
def parse_selected_items(req: BatchParseRequest):
    cfg = get_settings()
    wpp_path, sniffs_dir, temp_dir = cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"]
    if not os.path.isfile(wpp_path) or not os.path.isdir(sniffs_dir):
        raise HTTPException(status_code=400, detail="Rutas no validas.")

    base_dir = os.path.normpath(sniffs_dir)
    files_to_process = []

    for rel in req.paths:
        full_target = os.path.normpath(os.path.join(base_dir, rel))
        if not full_target.startswith(base_dir):
            continue
        if os.path.isfile(full_target):
            if full_target.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                files_to_process.append(os.path.relpath(full_target, base_dir))
        elif os.path.isdir(full_target):
            for root, _, filenames in os.walk(full_target):
                for f in sorted(filenames):
                    if f.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                        files_to_process.append(os.path.relpath(os.path.join(root, f), base_dir))

    # Eliminar duplicados manteniendo el orden
    unique_files = list(dict.fromkeys(files_to_process))
    total_packets = 0
    processed_ok = 0
    errors = []
    for rel_path in unique_files:
        try:
            total_packets += process_single_entry(rel_path, wpp_path, sniffs_dir, temp_dir)
            processed_ok += 1
        except Exception as ex:
            msg = ex.detail if hasattr(ex, "detail") else str(ex)
            print(f"[ERROR] Fallo procesando {rel_path}: {msg}")
            errors.append(f"{rel_path}: {msg}")

    return {"status": "ok", "files_processed": processed_ok, "packets_imported": total_packets, "errors": errors}

@app.post("/api/parse-all")
def parse_all_sniffs(only_new: bool = Query(True)):
    cfg = get_settings()
    wpp_path, sniffs_dir, temp_dir = cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"]
    if not os.path.isfile(wpp_path) or not os.path.isdir(sniffs_dir):
        raise HTTPException(status_code=400, detail="Rutas no validas.")

    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT filename FROM sniff_files")
    imported = {row["filename"] for row in c.fetchall()}
    conn.close()

    total_files, total_packets = 0, 0
    for root, _, filenames in os.walk(sniffs_dir):
        for f in sorted(filenames):
            low = f.lower()
            if low.endswith(SNIFF_EXTS) or low.endswith(ARCHIVE_EXTS):
                rel_path = os.path.relpath(os.path.join(root, f), sniffs_dir)
                if only_new and rel_path in imported:
                    continue
                total_packets += process_single_entry(rel_path, wpp_path, sniffs_dir, temp_dir)
                total_files += 1

    return {"status": "ok", "files_processed": total_files, "packets_imported": total_packets}

@app.delete("/api/files/{file_id}")
def delete_sniff_file(file_id: int):
    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM packets WHERE file_id = ?", (file_id,))
    c.execute("DELETE FROM sniff_files WHERE id = ?", (file_id,))
    conn.commit()
    conn.execute("VACUUM")
    conn.close()
    return {"status": "ok"}

@app.patch("/api/files/{file_id}/expansion")
def update_file_expansion(file_id: int, expansion: str = Query(...)):
    conn = get_db()
    conn.execute("UPDATE sniff_files SET expansion = ? WHERE id = ?", (expansion, file_id))
    conn.commit()
    conn.close()
    return {"status": "ok"}

@app.get("/api/opcode-suggestions")
def get_opcode_suggestions(q: str = Query("")):
    term = q.strip()
    if not term:
        return {"suggestions": []}
    conn = get_db()
    c = conn.cursor()
    c.execute("""
        SELECT DISTINCT opcode, opcode_hex, direction
        FROM opcodes
        WHERE opcode LIKE ? OR opcode_hex LIKE ?
        ORDER BY
            CASE WHEN opcode LIKE ? THEN 0 ELSE 1 END,
            opcode ASC
        LIMIT 30
    """, (f"%{term}%", f"%{term}%", f"{term}%"))
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return {"suggestions": rows}

@app.get("/api/duplicates")
def find_duplicate_sniffs():
    conn = get_db()
    c = conn.cursor()
    c.execute("""
        SELECT
            f.id,
            f.filename,
            f.expansion,
            f.patch,
            f.parsed_at,
            COUNT(p.id) as pkt_count,
            MIN(p.timestamp) as first_ts,
            MAX(p.timestamp) as last_ts,
            SUM(LENGTH(p.payload_z)) as total_bytes
        FROM sniff_files f
        LEFT JOIN packets p ON f.id = p.file_id
        GROUP BY f.id
        ORDER BY f.id ASC
    """)
    files = [dict(r) for r in c.fetchall()]

    # Calcular una huella rapida usando los primeros 15 y ultimos 15 opcodes+numeros de cada sniff
    for f in files:
        c.execute("""
            SELECT packet_number, opcode_id, timestamp
            FROM (
                SELECT packet_number, opcode_id, timestamp FROM packets WHERE file_id = ? ORDER BY packet_number ASC LIMIT 15
            )
            UNION ALL
            SELECT packet_number, opcode_id, timestamp
            FROM (
                SELECT packet_number, opcode_id, timestamp FROM packets WHERE file_id = ? ORDER BY packet_number DESC LIMIT 15
            )
        """, (f["id"], f["id"]))
        sig_rows = [(r["packet_number"], r["opcode_id"], r["timestamp"]) for r in c.fetchall()]
        f["signature"] = hash(tuple(sig_rows))
        f["size_mb"] = round((f["total_bytes"] or 0) / (1024 * 1024), 2)

    conn.close()

    groups = {}
    for f in files:
        if f["pkt_count"] == 0:
            continue
        key = (f["pkt_count"], f["first_ts"], f["last_ts"], f["signature"])
        groups.setdefault(key, []).append(f)

    duplicate_groups = []
    for key, items in groups.items():
        if len(items) > 1:
            # Sugerir conservar el que no venga de un comprimido ("->") o el de nombre mas corto/limpio
            items_sorted = sorted(items, key=lambda x: ("->" in x["filename"], len(x["filename"]), x["id"]))
            keep = items_sorted[0]
            delete_candidates = items_sorted[1:]
            duplicate_groups.append({
                "reason": f"Contenido identico ({keep['pkt_count']} paquetes | {keep['first_ts']} -> {keep['last_ts']})",
                "keep": keep,
                "duplicates": delete_candidates
            })

    return {"groups": duplicate_groups, "total_redundant": sum(len(g["duplicates"]) for g in duplicate_groups)}

@app.get("/api/expansion-counts")
def get_expansion_counts(
    opcode: str = Query(""),
    search: str = Query(""),
    direction: str = Query("")
):
    conn = get_db()
    c = conn.cursor()
    has_filter = bool(opcode.strip() or search.strip() or direction.strip())

    if not has_filter:
        c.execute("SELECT expansion, COUNT(*) as cnt FROM sniff_files GROUP BY expansion")
        counts = {row["expansion"]: row["cnt"] for row in c.fetchall()}
        c.execute("SELECT COUNT(*) FROM sniff_files")
        counts["all"] = c.fetchone()[0]
        conn.close()
        return {"counts": counts, "filtered": False}

    c.execute("SELECT id, expansion FROM sniff_files")
    all_files = c.fetchall()
    counts = {"all": 0}

    for f in all_files:
        fid, exp = f["id"], f["expansion"]
        q = "SELECT p.payload_z FROM packets p JOIN opcodes o ON p.opcode_id = o.id WHERE p.file_id = ?"
        p = [fid]
        if opcode:
            q += " AND (o.opcode LIKE ? OR o.opcode_hex LIKE ?)"
            p.extend([f"%{opcode}%", f"%{opcode}%"])
        if direction:
            q += " AND o.direction = ?"
            p.append(direction)

        matched = False
        if not search:
            c.execute(q.replace("SELECT p.payload_z", "SELECT 1") + " LIMIT 1", p)
            matched = c.fetchone() is not None
        else:
            c.execute(q, p)
            s_low = search.lower()
            for r in c:
                if s_low in zlib.decompress(r["payload_z"]).decode("utf-8", errors="replace").lower():
                    matched = True
                    break
        if matched:
            counts[exp] = counts.get(exp, 0) + 1
            counts["all"] += 1

    conn.close()
    return {"counts": counts, "filtered": True}
@app.get("/api/files")
def get_files(expansion: str = Query(""), patch: str = Query("")):
    conn = get_db()
    c = conn.cursor()
    q = "SELECT id, filename, expansion, patch, parsed_at FROM sniff_files WHERE 1=1"
    p = []
    if expansion and expansion != "all":
        q += " AND expansion = ?"
        p.append(expansion)
    if patch:
        q += " AND patch = ?"
        p.append(patch)
    q += " ORDER BY parsed_at DESC"
    c.execute(q, p)
    files = [dict(row) for row in c.fetchall()]
    conn.close()
    return {"files": files}

@app.get("/api/search-files")
def search_files_with_matches(
    expansion: str = Query(""),
    patch: str = Query(""),
    opcode: str = Query(""),
    search: str = Query(""),
    direction: str = Query("")
):
    conn = get_db()
    c = conn.cursor()

    q_files = "SELECT id, filename, expansion, patch, parsed_at FROM sniff_files WHERE 1=1"
    p_files = []
    if expansion and expansion != "all":
        q_files += " AND expansion = ?"
        p_files.append(expansion)
    if patch:
        q_files += " AND patch = ?"
        p_files.append(patch)
    q_files += " ORDER BY filename ASC"

    c.execute(q_files, p_files)
    all_files = [dict(row) for row in c.fetchall()]

    has_filter = bool(opcode.strip() or search.strip() or direction.strip())
    results = []

    for f in all_files:
        fid = f["id"]
        if not has_filter:
            c.execute("SELECT COUNT(*) FROM packets WHERE file_id = ?", (fid,))
            f["match_count"] = c.fetchone()[0]
            results.append(f)
            continue

        q_pkt = """
            SELECT p.payload_z
            FROM packets p
            JOIN opcodes o ON p.opcode_id = o.id
            WHERE p.file_id = ?
        """
        p_pkt = [fid]
        if opcode:
            q_pkt += " AND o.opcode LIKE ?"
            p_pkt.append(f"%{opcode}%")
        if direction:
            q_pkt += " AND o.direction = ?"
            p_pkt.append(direction)

        if not search:
            q_count = q_pkt.replace("SELECT p.payload_z", "SELECT COUNT(*)")
            c.execute(q_count, p_pkt)
            cnt = c.fetchone()[0]
        else:
            c.execute(q_pkt, p_pkt)
            cnt = 0
            s_low = search.lower()
            for r in c:
                text = zlib.decompress(r["payload_z"]).decode("utf-8", errors="replace")
                if s_low in text.lower():
                    cnt += 1

        if cnt > 0:
            f["match_count"] = cnt
            results.append(f)

    conn.close()
    return {"files": results, "filtered": has_filter}

@app.get("/api/packets")
def search_packets(
    expansion: str = Query(""),
    patch: str = Query(""),
    file_id: str = Query(""),
    opcode: str = Query(""),
    search: str = Query(""),
    direction: str = Query(""),
    limit: int = Query(50, le=500),
    offset: int = Query(0)
):
    conn = get_db()
    c = conn.cursor()
    query = """
        SELECT p.id, p.packet_number, o.direction, o.opcode, o.opcode_hex, p.timestamp, p.payload_z
        FROM packets p
        JOIN opcodes o ON p.opcode_id = o.id
        JOIN sniff_files f ON p.file_id = f.id
        WHERE 1=1
    """
    params = []
    if expansion and expansion != "all":
        query += " AND f.expansion = ?"
        params.append(expansion)
    if file_id:
        query += " AND p.file_id = ?"
        params.append(int(file_id))
    if opcode:
        query += " AND o.opcode LIKE ?"
        params.append(f"%{opcode}%")
    if direction:
        query += " AND o.direction = ?"
        params.append(direction)

    query += " ORDER BY p.packet_number ASC"

    if not search:
        query += " LIMIT ? OFFSET ?"
        params.extend([limit, offset])
        c.execute(query, params)
        rows = [{
            "id": r["id"], "packet_number": r["packet_number"], "direction": r["direction"],
            "opcode": r["opcode"], "opcode_hex": r["opcode_hex"], "timestamp": r["timestamp"],
            "payload": zlib.decompress(r["payload_z"]).decode("utf-8", errors="replace")
        } for r in c.fetchall()]
        conn.close()
        return {"packets": rows}

    c.execute(query, params)
    matched, skipped, search_lower = [], 0, search.lower()
    for r in c:
        text = zlib.decompress(r["payload_z"]).decode("utf-8", errors="replace")
        if search_lower in text.lower():
            if skipped < offset:
                skipped += 1
                continue
            matched.append({
                "id": r["id"], "packet_number": r["packet_number"], "direction": r["direction"],
                "opcode": r["opcode"], "opcode_hex": r["opcode_hex"], "timestamp": r["timestamp"],
                "payload": text
            })
            if len(matched) >= limit:
                break
    conn.close()
    return {"packets": matched}

@app.get("/api/browse-file")
def browse_file():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    path = filedialog.askopenfilename(title="Seleccionar WowPacketParser.exe", filetypes=[("Ejecutables", "*.exe"), ("Todos", "*.*")])
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.get("/api/browse-folder")
def browse_folder():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    path = filedialog.askdirectory(title="Seleccionar carpeta")
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.post("/api/shutdown")
def shutdown_server():
    import threading, time
    def kill_soon():
        time.sleep(0.3)
        os._exit(0)
    threading.Thread(target=kill_soon, daemon=True).start()
    return {"status": "shutting_down"}

@app.get("/", response_class=HTMLResponse)
def index():
    with open("index.html", "r", encoding="utf-8") as f:
        return f.read()


















