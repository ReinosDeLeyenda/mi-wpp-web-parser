import json
from datetime import datetime
from fastapi import FastAPI, Query, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import sqlite3
import subprocess
import zipfile
import gzip
import shutil
import re
import os

app = FastAPI()
os.makedirs("logos", exist_ok=True)
os.makedirs("static", exist_ok=True)
app.mount("/logos", StaticFiles(directory="logos"), name="logos")
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.middleware("http")
async def add_no_cache_header(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    return response

DB_PATH = "sniffs.db"
CONFIG_PATH = "config.json"
SNIFF_EXTS = (".pkt", ".bin")
ARCHIVE_EXTS = (".zip", ".7z", ".rar", ".gz")
ON_DEMAND_CACHE = {}

IGNORED_OPCODES = {
    "SMSG_ON_MONSTER_MOVE", "SMSG_MOVE_UPDATE", "CMSG_MOVE_HEARTBEAT",
    "CMSG_MOVE_SET_FACING", "CMSG_MOVE_START_FORWARD", "CMSG_MOVE_STOP",
    "CMSG_MOVE_START_TURN_LEFT", "CMSG_MOVE_START_TURN_RIGHT", "CMSG_MOVE_STOP_TURN",
    "SMSG_TIME_SYNC_REQUEST", "CMSG_TIME_SYNC_RESPONSE", "SMSG_WARDEN_DATA", "CMSG_WARDEN_DATA"
}

HEADER_REGEX = re.compile(
    r"^(ServerToClient|ClientToServer):\s+(\S+)\s+\((0x[0-9A-Fa-f]+)\).*?Time:\s+([\d/:\.\s]+)\s+Number:\s+(\d+)"
)

ENTITY_REGEX = re.compile(
    r"\b(SpellID|Spell|Entry|QuestID|Quest|ItemID|Item|MapID|Map|AreaID|Area|Creature|GameObject)\b[:\s=]+(\d{1,8})\b",
    re.IGNORECASE
)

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

class SettingsModel(BaseModel):
    wpp_path: str
    sniffs_dir: str
    temp_dir: str

class BatchParseRequest(BaseModel):
    paths: list[str]

def map_build_info(build: int) -> tuple[str, str]:
    for max_b, exp, patch in BUILD_PATCH_RANGES:
        if build <= max_b:
            return exp, patch
    return "midnight", "12.0"

def detect_expansion_and_patch(text: str) -> tuple[str, str]:
    m_ver = re.search(r"\b(1[0-2]|[1-9])\.(\d{1,2})\.\d+\b", text)
    if m_ver:
        maj, minor = m_ver.group(1), m_ver.group(2)
        return EXP_PREFIX_MAP.get(maj, "all"), f"{maj}.{minor}"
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
        CREATE TABLE IF NOT EXISTS packet_index (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER,
            packet_number INTEGER,
            opcode_id INTEGER,
            timestamp TEXT,
            entities TEXT,
            FOREIGN KEY(file_id) REFERENCES sniff_files(id),
            FOREIGN KEY(opcode_id) REFERENCES opcodes(id)
        );
        CREATE INDEX IF NOT EXISTS idx_pidx_file_op ON packet_index(file_id, opcode_id);
        CREATE INDEX IF NOT EXISTS idx_pidx_op ON packet_index(opcode_id);
    ''')
    return conn
@app.get("/api/settings")
def get_settings():
    default_cfg = {
        "wpp_path": "",
        "sniffs_dir": "",
        "temp_dir": os.path.abspath("temp")
    }
    if os.path.isfile(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
            return {**default_cfg, **data}
        except Exception:
            pass

    # Migracion automatica si existian rutas en la tabla settings de SQLite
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

@app.post("/api/settings")
def save_settings(settings: SettingsModel):
    data = {
        "wpp_path": settings.wpp_path.strip('" '),
        "sniffs_dir": settings.sniffs_dir.strip('" '),
        "temp_dir": settings.temp_dir.strip('" ')
    }
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)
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
            return f"1 {os.path.splitext(inner)[1].lower() or '.pkt'}"
        for n in names:
            ext = os.path.splitext(n)[1].lower()
            if ext in (".pkt", ".bin", ".txt", ".zip", ".7z", ".rar", ".gz"):
                counts[ext] = counts.get(ext, 0) + 1
    except Exception:
        return "Comprimido"
    return ", ".join(f"{v} {k}" for k, v in sorted(counts.items())) if counts else "0 sniffs"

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
    imported = {r["filename"]: {"id": r["id"], "expansion": r["expansion"]} for r in conn.execute("SELECT id, filename, expansion FROM sniff_files").fetchall()}
    conn.close()

    folders, files = [], []
    for entry in sorted(os.scandir(target_dir), key=lambda e: e.name.lower()):
        rel_path = os.path.relpath(entry.path, sniffs_dir)
        if entry.is_dir():
            sub_cnt = 0
            try:
                for _, _, fnames in os.walk(entry.path):
                    sub_cnt += sum(1 for fn in fnames if fn.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS))
                    if sub_cnt >= 10000:
                        break
            except Exception:
                pass
            folders.append({"name": entry.name, "rel_path": rel_path, "items_count": sub_cnt})
        elif entry.is_file() and entry.name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
            low = entry.name.lower()
            is_arch = low.endswith(ARCHIVE_EXTS)
            info = imported.get(rel_path)
            files.append({
                "name": entry.name, "filename": rel_path, "is_archive": is_arch,
                "archive_summary": inspect_archive_contents(entry.path) if is_arch else "",
                "size_mb": round(entry.stat().st_size / (1024 * 1024), 2),
                "imported": info is not None, "file_id": info["id"] if info else None,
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
                if not member.is_dir():
                    try:
                        zf.extract(member, dest_dir)
                    except Exception:
                        pass
    elif low.endswith(".gz"):
        out_name = os.path.splitext(os.path.basename(archive_path))[0]
        if not out_name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
            out_name += ".pkt"
        with gzip.open(archive_path, "rb") as f_in, open(os.path.join(dest_dir, out_name), "wb") as f_out:
            shutil.copyfileobj(f_in, f_out)
    elif low.endswith(".7z"):
        import py7zr
        with py7zr.SevenZipFile(archive_path, mode="r") as z:
            z.extractall(path=dest_dir)
    elif low.endswith(".rar"):
        import rarfile
        with rarfile.RarFile(archive_path) as rf:
            for member in rf.infolist():
                if not member.isdir():
                    try:
                        rf.extract(member, dest_dir)
                    except Exception:
                        pass

def extract_sniffs_from_archive(archive_path: str, work_dir: str) -> list:
    extract_single_archive(archive_path, os.path.join(work_dir, "step_0"))
    step = 1
    while step <= 10:
        nested = [os.path.join(r, f) for r, _, fs in os.walk(work_dir) for f in fs if f.lower().endswith(ARCHIVE_EXTS)]
        if not nested:
            break
        for arch in nested:
            extract_single_archive(arch, os.path.join(work_dir, f"step_{step}_{abs(hash(arch))}"))
            os.remove(arch)
        step += 1

    res = []
    for r, _, fs in os.walk(work_dir):
        for f in sorted(fs):
            fp = os.path.join(r, f)
            if f.lower().endswith(SNIFF_EXTS) or (f.lower().endswith(".txt") and is_valid_wpp_txt(fp)):
                res.append(fp)
    return res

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
def index_txt_to_db(txt_path: str, db_filename: str) -> int:
    exp_code, patch_code = detect_expansion_from_header(txt_path, db_filename)
    conn = get_db()
    c = conn.cursor()

    c.execute("SELECT id FROM sniff_files WHERE filename = ?", (db_filename,))
    row = c.fetchone()
    if row:
        c.execute("DELETE FROM packet_index WHERE file_id = ?", (row[0],))
        c.execute("UPDATE sniff_files SET expansion = ?, patch = ? WHERE id = ?", (exp_code, patch_code, row[0]))
        file_id = row[0]
    else:
        c.execute("INSERT INTO sniff_files (filename, expansion, patch) VALUES (?, ?, ?)", (db_filename, exp_code, patch_code))
        file_id = c.lastrowid
    conn.commit()

    opcode_cache, batch, current_meta, found_entities, total = {}, [], None, set(), 0

    def flush():
        nonlocal total
        if batch:
            c.executemany("INSERT INTO packet_index (file_id, packet_number, opcode_id, timestamp, entities) VALUES (?, ?, ?, ?, ?)", batch)
            total += len(batch)
            batch.clear()

    with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
        for line in f:
            match = HEADER_REGEX.match(line)
            if match:
                if current_meta:
                    batch.append((*current_meta, " ".join(sorted(found_entities))))
                    if len(batch) >= 10000:
                        flush()
                direction, opcode, opcode_hex, timestamp, number = match.groups()
                if opcode in IGNORED_OPCODES:
                    current_meta = None
                    found_entities.clear()
                    continue
                op_id = get_or_create_opcode(c, opcode_cache, direction, opcode, opcode_hex)
                current_meta = (file_id, int(number), op_id, timestamp.strip())
                found_entities.clear()
            elif current_meta is not None:
                for k, v in ENTITY_REGEX.findall(line):
                    found_entities.add(f"{k}:{v}")

        if current_meta:
            batch.append((*current_meta, " ".join(sorted(found_entities))))
        flush()

    conn.commit()
    conn.close()
    return total

def parse_pkt_to_index(pkt_path: str, db_filename: str, wpp_path: str) -> int:
    temp_txt = f"{os.path.splitext(pkt_path)[0]}_parsed.txt"
    subprocess.run([wpp_path, pkt_path], check=True)
    if not os.path.exists(temp_txt):
        raise HTTPException(status_code=500, detail=f"WPP no genero _parsed.txt para {db_filename}.")
    return index_txt_to_db(temp_txt, db_filename)

def process_single_entry(rel_path: str, wpp_path: str, sniffs_dir: str, temp_dir: str) -> int:
    src_file = os.path.join(sniffs_dir, rel_path)
    if not os.path.isfile(src_file):
        raise HTTPException(status_code=404, detail=f"Archivo {rel_path} no encontrado.")
    work_dir = os.path.join(temp_dir, f"idx_{os.getpid()}_{abs(hash(rel_path))}")
    os.makedirs(work_dir, exist_ok=True)
    total = 0
    try:
        if rel_path.lower().endswith(ARCHIVE_EXTS):
            extracted = extract_sniffs_from_archive(src_file, work_dir)
            is_standalone = not PARSE_PROGRESS["active"]
            if is_standalone and len(extracted) > 0:
                PARSE_PROGRESS.update({"active": True, "current": 0, "total": len(extracted), "current_file": rel_path, "packets": 0})
            try:
                for idx_in, item in enumerate(extracted, 1):
                    if is_standalone:
                        PARSE_PROGRESS["current"] = idx_in
                        PARSE_PROGRESS["current_file"] = os.path.basename(item)
                    db_name = rel_path if len(extracted) == 1 else f"{rel_path} -> {os.path.basename(item)}"
                    pkts = index_txt_to_db(item, db_name) if item.lower().endswith(".txt") else parse_pkt_to_index(item, db_name, wpp_path)
                    total += pkts
                    if is_standalone:
                        PARSE_PROGRESS["packets"] = total
            finally:
                if is_standalone:
                    PARSE_PROGRESS["active"] = False
        else:
            temp_pkt = os.path.join(work_dir, os.path.basename(src_file))
            shutil.copy2(src_file, temp_pkt)
            total += parse_pkt_to_index(temp_pkt, rel_path, wpp_path)
        return total
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

def load_full_packets_on_demand(file_id: int) -> dict:
    if file_id in ON_DEMAND_CACHE:
        return ON_DEMAND_CACHE[file_id]

    conn = get_db()
    row = conn.execute("SELECT filename FROM sniff_files WHERE id = ?", (file_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Archivo no encontrado en BD.")

    db_filename = row["filename"]
    cfg = get_settings()
    wpp_path, sniffs_dir, temp_dir = cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"]

    if " -> " in db_filename:
        arch_rel, inner_name = db_filename.split(" -> ", 1)
    else:
        arch_rel, inner_name = db_filename, None

    src_path = os.path.join(sniffs_dir, arch_rel)
    if not os.path.isfile(src_path):
        raise HTTPException(status_code=404, detail=f"El archivo origen ya no existe en disco: {src_path}")

    work_dir = os.path.join(temp_dir, f"view_{file_id}")
    shutil.rmtree(work_dir, ignore_errors=True)
    os.makedirs(work_dir, exist_ok=True)

    try:
        target_txt = ""
        if src_path.lower().endswith(ARCHIVE_EXTS):
            extracted = extract_sniffs_from_archive(src_path, work_dir)
            chosen = next((x for x in extracted if os.path.basename(x) == inner_name), extracted[0] if extracted else None)
            if not chosen:
                raise HTTPException(status_code=404, detail="No se pudo extraer el sniff del comprimido.")
            if chosen.lower().endswith(".txt"):
                target_txt = chosen
            else:
                subprocess.run([wpp_path, chosen], check=True)
                target_txt = f"{os.path.splitext(chosen)[0]}_parsed.txt"
        else:
            temp_pkt = os.path.join(work_dir, os.path.basename(src_path))
            shutil.copy2(src_path, temp_pkt)
            subprocess.run([wpp_path, temp_pkt], check=True)
            target_txt = f"{os.path.splitext(temp_pkt)[0]}_parsed.txt"

        packets_map = {}
        cur_num, lines = None, []
        with open(target_txt, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                m = HEADER_REGEX.match(line)
                if m:
                    if cur_num is not None:
                        packets_map[cur_num] = "\n".join(lines).strip()
                    cur_num = int(m.group(5))
                    lines = []
                elif cur_num is not None:
                    lines.append(line.rstrip())
            if cur_num is not None:
                packets_map[cur_num] = "\n".join(lines).strip()

        if len(ON_DEMAND_CACHE) >= 3:
            ON_DEMAND_CACHE.pop(next(iter(ON_DEMAND_CACHE)))
        ON_DEMAND_CACHE[file_id] = packets_map
        return packets_map
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
PARSE_PROGRESS = {"active": False, "current": 0, "total": 0, "current_file": "", "packets": 0}

@app.get("/api/progress")
def get_parse_progress():
    return PARSE_PROGRESS

@app.post("/api/parse")
def parse_sniff(filename: str = Query(...)):
    cfg = get_settings()
    t0 = datetime.now()
    print(f"[{t0.strftime('%H:%M:%S')}] >>> INICIO indexado: {filename}", flush=True)
    count = process_single_entry(filename, cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"])
    elapsed = round((datetime.now() - t0).total_seconds(), 2)
    print(f"[{datetime.now().strftime('%H:%M:%S')}] <<< FIN indexado: {filename} ({count:,} pkts en {elapsed:.2f}s)", flush=True)
    return {"status": "ok", "files_processed": 1, "packets_imported": count, "elapsed_seconds": elapsed, "processed_files": [filename], "errors": []}

@app.post("/api/parse-selected")
def parse_selected_items(req: BatchParseRequest):
    cfg = get_settings()
    base_dir = os.path.normpath(cfg["sniffs_dir"])
    files = []
    for rel in req.paths:
        ft = os.path.normpath(os.path.join(base_dir, rel))
        if os.path.isfile(ft) and ft.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
            files.append(os.path.relpath(ft, base_dir))
        elif os.path.isdir(ft):
            for r, _, fs in os.walk(ft):
                for f in sorted(fs):
                    if f.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                        files.append(os.path.relpath(os.path.join(r, f), base_dir))
    unique_files = list(dict.fromkeys(files))
    t0 = datetime.now()
    print(f"[{t0.strftime('%H:%M:%S')}] >>> INICIO bloque: {len(unique_files)} archivos", flush=True)
    PARSE_PROGRESS.update({"active": True, "current": 0, "total": len(unique_files), "current_file": "", "packets": 0})
    total_pkts, ok, errors = 0, 0, []
    try:
        for idx, rp in enumerate(unique_files, 1):
            PARSE_PROGRESS["current"], PARSE_PROGRESS["current_file"] = idx, rp
            try:
                p = process_single_entry(rp, cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"])
                total_pkts += p
                PARSE_PROGRESS["packets"] = total_pkts
                ok += 1
            except Exception as ex:
                errors.append(f"{rp}: {getattr(ex, 'detail', str(ex))}")
    finally:
        PARSE_PROGRESS["active"] = False
    elapsed_b = round((datetime.now() - t0).total_seconds(), 2)
    print(f"[{datetime.now().strftime('%H:%M:%S')}] <<< FIN bloque: {ok}/{len(unique_files)} ({total_pkts:,} pkts en {elapsed_b:.2f}s)", flush=True)
    return {"status": "ok", "files_processed": ok, "packets_imported": total_pkts, "elapsed_seconds": elapsed_b, "processed_files": unique_files, "errors": errors}

@app.post("/api/parse-all")
def parse_all_sniffs(only_new: bool = Query(True), subpath: str = Query("")):
    cfg = get_settings()
    target_dir = os.path.normpath(os.path.join(cfg["sniffs_dir"], subpath)) if subpath else os.path.normpath(cfg["sniffs_dir"])
    conn = get_db()
    imported = {r["filename"] for r in conn.execute("SELECT filename FROM sniff_files").fetchall()}
    conn.close()
    cands = [os.path.relpath(e.path, cfg["sniffs_dir"]) for e in sorted(os.scandir(target_dir), key=lambda x: x.name.lower()) if e.is_file() and e.name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and not (only_new and os.path.relpath(e.path, cfg["sniffs_dir"]) in imported)]
    return parse_selected_items(BatchParseRequest(paths=cands))

@app.delete("/api/files/{file_id}")
def delete_sniff_file(file_id: int):
    ON_DEMAND_CACHE.pop(file_id, None)
    conn = get_db()
    conn.execute("DELETE FROM packet_index WHERE file_id = ?", (file_id,))
    conn.execute("DELETE FROM sniff_files WHERE id = ?", (file_id,))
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
    rows = [dict(r) for r in conn.execute("SELECT DISTINCT opcode, opcode_hex, direction FROM opcodes WHERE opcode LIKE ? OR opcode_hex LIKE ? ORDER BY CASE WHEN opcode LIKE ? THEN 0 ELSE 1 END, opcode ASC LIMIT 30", (f"%{term}%", f"%{term}%", f"{term}%")).fetchall()]
    conn.close()
    return {"suggestions": rows}
@app.get("/api/expansion-counts")
def get_expansion_counts(opcode: str = Query(""), search: str = Query(""), direction: str = Query("")):
    conn = get_db()
    c = conn.cursor()
    has_filter = bool(opcode.strip() or search.strip() or direction.strip())
    if not has_filter:
        counts = {r["expansion"]: r["cnt"] for r in c.execute("SELECT expansion, COUNT(*) as cnt FROM sniff_files GROUP BY expansion").fetchall()}
        counts["all"] = c.execute("SELECT COUNT(*) FROM sniff_files").fetchone()[0]
        conn.close()
        return {"counts": counts, "filtered": False}

    counts = {"all": 0}
    for f in c.execute("SELECT id, expansion FROM sniff_files").fetchall():
        q = "SELECT 1 FROM packet_index p JOIN opcodes o ON p.opcode_id = o.id WHERE p.file_id = ?"
        p = [f["id"]]
        if opcode:
            q += " AND (o.opcode LIKE ? OR o.opcode_hex LIKE ?)"
            p.extend([f"%{opcode}%", f"%{opcode}%"])
        if direction:
            q += " AND o.direction = ?"
            p.append(direction)
        if search:
            q += " AND p.entities LIKE ?"
            p.append(f"%{search}%")
        if c.execute(q + " LIMIT 1", p).fetchone():
            counts[f["expansion"]] = counts.get(f["expansion"], 0) + 1
            counts["all"] += 1
    conn.close()
    return {"counts": counts, "filtered": True}

@app.get("/api/patch-counts")
def get_patch_counts(expansion: str = Query("")):
    conn = get_db()
    q = "SELECT patch, COUNT(*) as cnt FROM sniff_files" + (" WHERE expansion = ?" if expansion and expansion != "all" else "") + " GROUP BY patch"
    rows = conn.execute(q, (expansion,) if expansion and expansion != "all" else ()).fetchall()
    conn.close()
    return {"counts": {(r["patch"] or ""): r["cnt"] for r in rows}}

@app.get("/api/search-files")
def search_files_with_matches(expansion: str = Query(""), patch: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query("")):
    conn = get_db()
    c = conn.cursor()
    qf, pf = "SELECT id, filename, expansion, patch, parsed_at FROM sniff_files WHERE 1=1", []
    if expansion and expansion != "all":
        qf += " AND expansion = ?"
        pf.append(expansion)
    if patch:
        qf += " AND patch = ?"
        pf.append(patch)
    files = [dict(r) for r in c.execute(qf + " ORDER BY filename ASC", pf).fetchall()]
    has_filter = bool(opcode.strip() or search.strip() or direction.strip())
    res = []
    for f in files:
        qp = "SELECT COUNT(*) FROM packet_index p JOIN opcodes o ON p.opcode_id = o.id WHERE p.file_id = ?"
        pp = [f["id"]]
        if opcode:
            qp += " AND (o.opcode LIKE ? OR o.opcode_hex LIKE ?)"
            pp.extend([f"%{opcode}%", f"%{opcode}%"])
        if direction:
            qp += " AND o.direction = ?"
            pp.append(direction)
        if search:
            qp += " AND p.entities LIKE ?"
            pp.append(f"%{search}%")
        cnt = c.execute(qp, pp).fetchone()[0]
        if not has_filter or cnt > 0:
            f["match_count"] = cnt
            res.append(f)
    conn.close()
    return {"files": res, "filtered": has_filter}

@app.get("/api/packets")
def search_packets(file_id: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query(""), limit: int = Query(50, le=500), offset: int = Query(0)):
    if not file_id:
        return {"packets": []}
    fid = int(file_id)
    payloads_map = load_full_packets_on_demand(fid)
    conn = get_db()
    q = "SELECT p.id, p.packet_number, o.direction, o.opcode, o.opcode_hex, p.timestamp FROM packet_index p JOIN opcodes o ON p.opcode_id = o.id WHERE p.file_id = ?"
    p = [fid]
    if opcode:
        q += " AND (o.opcode LIKE ? OR o.opcode_hex LIKE ?)"
        p.extend([f"%{opcode}%", f"%{opcode}%"])
    if direction:
        q += " AND o.direction = ?"
        p.append(direction)
    if search:
        q += " AND p.entities LIKE ?"
        p.append(f"%{search}%")
    q += " ORDER BY p.packet_number ASC LIMIT ? OFFSET ?"
    p.extend([limit, offset])
    rows = [{"id": r["id"], "packet_number": r["packet_number"], "direction": r["direction"], "opcode": r["opcode"], "opcode_hex": r["opcode_hex"], "timestamp": r["timestamp"], "payload": payloads_map.get(r["packet_number"], "(Payload no disponible)")} for r in conn.execute(q, p).fetchall()]
    conn.close()
    return {"packets": rows}

@app.get("/api/duplicates")
def find_duplicate_sniffs():
    conn = get_db()
    c = conn.cursor()
    files = [dict(r) for r in c.execute("SELECT f.id, f.filename, COUNT(p.id) as pkt_count, MIN(p.timestamp) as first_ts, MAX(p.timestamp) as last_ts FROM sniff_files f LEFT JOIN packet_index p ON f.id = p.file_id GROUP BY f.id").fetchall()]
    for f in files:
        sigs = [(r["packet_number"], r["opcode_id"]) for r in c.execute("SELECT packet_number, opcode_id FROM packet_index WHERE file_id = ? LIMIT 25", (f["id"],)).fetchall()]
        f["sig"] = hash(tuple(sigs))
        f["size_mb"] = round((f["pkt_count"] * 45) / (1024 * 1024), 2)
    conn.close()
    groups = {}
    for f in files:
        if f["pkt_count"] > 0:
            groups.setdefault((f["pkt_count"], f["first_ts"], f["last_ts"], f["sig"]), []).append(f)
    dup_groups = []
    for items in groups.values():
        if len(items) > 1:
            s = sorted(items, key=lambda x: ("->" in x["filename"], len(x["filename"]), x["id"]))
            dup_groups.append({"reason": f"Identico ({s[0]['pkt_count']} pkts | {s[0]['first_ts']})", "keep": s[0], "duplicates": s[1:]})
    return {"groups": dup_groups, "total_redundant": sum(len(g["duplicates"]) for g in dup_groups)}

@app.get("/api/browse-file")
def browse_file():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk(); root.withdraw(); root.attributes("-topmost", True)
    path = filedialog.askopenfilename(title="Seleccionar WowPacketParser.exe", filetypes=[("Ejecutables", "*.exe"), ("Todos", "*.*")])
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.get("/api/browse-folder")
def browse_folder():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk(); root.withdraw(); root.attributes("-topmost", True)
    path = filedialog.askdirectory(title="Seleccionar carpeta")
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.post("/api/shutdown")
def shutdown_server():
    import threading, time
    threading.Thread(target=lambda: (time.sleep(0.3), os._exit(0)), daemon=True).start()
    return {"status": "shutting_down"}

@app.get("/", response_class=HTMLResponse)
def index():
    with open("index.html", "r", encoding="utf-8") as f:
        return f.read()






