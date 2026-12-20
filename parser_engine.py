import struct
import sqlite3
import subprocess
import zipfile
import gzip
import shutil
import zlib
import re
import os
from fastapi import HTTPException
from database import get_db, load_config, get_or_create_opcode, save_grouped_index

SQLITE_EXTS = (".db", ".sqlite", ".sqlite3")
RAW_SNIFF_EXTS = (".pkt", ".bin")
SNIFF_EXTS = RAW_SNIFF_EXTS + SQLITE_EXTS
ARCHIVE_EXTS = (".zip", ".7z", ".rar", ".gz")
ON_DEMAND_CACHE = {}
PARSE_PROGRESS = {"active": False, "current": 0, "total": 0, "sub_pct": 0.0, "current_file": "", "packets": 0}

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

import json

def load_wow_versions():
    with open("wow_versions.json", "r", encoding="utf-8-sig") as f:
        return json.load(f)

_VER_DATA = load_wow_versions()
BUILD_PATCH_RANGES = _VER_DATA["build_patch_ranges"]
EXP_PREFIX_MAP = _VER_DATA["exp_prefix_map"]
def map_build_info(build: int) -> tuple[str, str]:
    for max_b, exp, patch in BUILD_PATCH_RANGES:
        if build <= max_b:
            return exp, patch
    return "midnight", "12.0"

def detect_expansion_and_patch(text: str) -> tuple[str, str]:
    m_ver = re.search(r"\b(1[0-2]|[1-9])\.(\d{1,2})\.\d+\b", text)
    if m_ver:
        return EXP_PREFIX_MAP.get(m_ver.group(1), "all"), f"{m_ver.group(1)}.{m_ver.group(2)}"
    m_paren = re.search(r"\((\d{4,6})\)", text)
    if m_paren:
        return map_build_info(int(m_paren.group(1)))
    m_build = re.search(r"(?:build|version)[:\s=]+(?:[\d\.]+[\s\._-]+)?(\d{4,6})\b", text, re.IGNORECASE)
    if m_build:
        return map_build_info(int(m_build.group(1)))
    m_file = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", text)
    if m_file and 3000 <= int(m_file.group(1)) <= 99999:
        return map_build_info(int(m_file.group(1)))
    return "all", ""

def detect_expansion_from_header(txt_path: str, rel_name: str = "") -> tuple[str, str]:
    exp, patch = detect_expansion_and_patch(rel_name or os.path.basename(txt_path))
    if exp != "all":
        return exp, patch
    try:
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            return detect_expansion_and_patch("".join(f.readline() for _ in range(50)))
    except Exception:
        return "all", ""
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
            if ext in SNIFF_EXTS + ARCHIVE_EXTS + (".txt",):
                counts[ext] = counts.get(ext, 0) + 1
    except Exception:
        return "Comprimido"
    return ", ".join(f"{v} {k}" for k, v in sorted(counts.items())) if counts else "0 sniffs"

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

def is_valid_sqlite_sniff(db_path: str) -> bool:
    try:
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        conn.close()
        return bool(tables & {"packets", "packet_index", "sniff_data", "packet"})
    except Exception:
        return False

def is_raw_binary_sqlite(db_path: str) -> bool:
    try:
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        if "header" in tables and "packets" in tables:
            cols = {r[1].lower() for r in conn.execute("PRAGMA table_info(packets)").fetchall()}
            conn.close()
            return {"direction", "opcode", "data"}.issubset(cols)
        conn.close()
    except Exception:
        pass
    return False

def convert_raw_sqlite_to_pkt(db_path: str, out_pkt_path: str) -> str:
    """Convierte una BD SQLite con paquetes binarios crudos al formato estandar PKT 3.1 de WPP."""
    from datetime import datetime
    conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    hdr = {str(r[0]).lower(): str(r[1]) for r in conn.execute("SELECT key, value FROM header").fetchall()}
    build = 0
    for k in ("build", "clientbuild", "client_build", "version"):
        if k in hdr:
            m = re.search(r"(\d{4,6})", hdr[k])
            if m:
                build = int(m.group(1))
                break
    if build == 0:
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", os.path.basename(db_path))
        if m:
            build = int(m.group(1))

    # Cabecera PKT 3.1 (66 bytes)
    # Magic 'PKT' (3B) + Version 0x0301 (2B) + SnifferId 'S' (1B) + Build (4B) + Locale 'enUS' (4B) + SessionKey (40B) + StartTime (4B) + TickCount (4B) + OptionalDataLen (4B)
    first_row = conn.execute("SELECT timestamp FROM packets ORDER BY id ASC LIMIT 1").fetchone()
    start_unix = 0
    if first_row and first_row[0]:
        try:
            dt = datetime.fromisoformat(str(first_row[0]).replace("Z", ""))
            start_unix = int(dt.timestamp())
        except Exception:
            pass

    header_bytes = struct.pack(
        "<3sHcI4s40sIII",
        b"PKT",
        0x0301,
        b"S",
        build,
        b"enUS",
        b"\x00" * 40,
        start_unix,
        0,
        0
    )

    os.makedirs(os.path.dirname(os.path.abspath(out_pkt_path)), exist_ok=True)
    with open(out_pkt_path, "wb") as f_out:
        f_out.write(header_bytes)
        cur = conn.execute("SELECT timestamp, direction, opcode, data FROM packets ORDER BY id ASC")
        for ts, direction, opcode, data in cur:
            if data is None:
                continue
            raw_bytes = bytes(data) if isinstance(data, (bytes, memoryview)) else str(data).encode("latin1")
            dir_magic = b"SMSG" if int(direction or 0) == 1 else b"CMSG"
            tick_ms = 0
            if ts and start_unix:
                try:
                    dt = datetime.fromisoformat(str(ts).replace("Z", ""))
                    tick_ms = max(0, int((dt.timestamp() - start_unix) * 1000))
                except Exception:
                    pass
            # Bloque paquete PKT 3.1: Direction (4B) + ConnectionId (4B) + TickCount (4B) + OptionalDataLen (4B) + DataLen (4B) + Opcode (4B) + Payload
            pkt_hdr = struct.pack("<4sIIIII", dir_magic, 0, tick_ms, 0, len(raw_bytes) + 4, int(opcode or 0))
            f_out.write(pkt_hdr)
            f_out.write(raw_bytes)

    conn.close()
    return out_pkt_path

def read_sqlite_sniff_rows(db_path: str):
    conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    tables = {r[0].lower(): r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
    build_hint = ""
    if "sniff_files" in tables:
        r = conn.execute(f"SELECT expansion, patch FROM {tables['sniff_files']} LIMIT 1").fetchone()
        if r and r["patch"]:
            build_hint = f"{r['patch']}.0"
    pkt_table = next((tables[t] for t in ("packets", "packet", "sniff_data", "packet_index") if t in tables), None)
    if not pkt_table:
        conn.close()
        return [], build_hint
    cols = {r[1].lower(): r[1] for r in conn.execute(f"PRAGMA table_info({pkt_table})").fetchall()}
    op_map = {}
    if "opcodes" in tables and "opcode_id" in cols:
        for r in conn.execute(f"SELECT id, direction, opcode, opcode_hex FROM {tables['opcodes']}").fetchall():
            op_map[r["id"]] = (r["direction"] or "ServerToClient", r["opcode"] or "UNKNOWN", r["opcode_hex"] or "0x0000")

    num_col = next((cols[c] for c in ("packet_number", "number", "id") if c in cols), None)
    ts_col = next((cols[c] for c in ("timestamp", "time", "date") if c in cols), None)
    pay_col = next((cols[c] for c in ("payload", "payload_z", "data", "text", "body") if c in cols), None)
    op_col = next((cols[c] for c in ("opcode", "name") if c in cols), None)
    hex_col = next((cols[c] for c in ("opcode_hex", "hex", "id_hex") if c in cols), None)
    dir_col = next((cols[c] for c in ("direction", "dir") if c in cols), None)

    parts = [f"{num_col} AS pnum" if num_col else "ROWID AS pnum", f"{ts_col} AS pts" if ts_col else "'' AS pts", f"{pay_col} AS ppay" if pay_col else "'' AS ppay"]
    if "opcode_id" in cols and op_map:
        parts.append(f"{cols['opcode_id']} AS opid")
    else:
        parts.extend([f"{op_col} AS opname" if op_col else "'UNKNOWN' AS opname", f"{hex_col} AS ophex" if hex_col else "'0x0000' AS ophex", f"{dir_col} AS pdir" if dir_col else "'ServerToClient' AS pdir"])

    rows_out = []
    for r in conn.execute(f"SELECT {', '.join(parts)} FROM {pkt_table}").fetchall():
        if "opid" in r.keys():
            direction, opcode, opcode_hex = op_map.get(r["opid"], ("ServerToClient", "UNKNOWN", "0x0000"))
        else:
            direction, opcode, opcode_hex = str(r["pdir"] or "ServerToClient"), str(r["opname"] or "UNKNOWN"), str(r["ophex"] or "0x0000")
        raw_pay = r["ppay"]
        if isinstance(raw_pay, bytes):
            try:
                payload = zlib.decompress(raw_pay).decode("utf-8", errors="replace")
            except Exception:
                payload = raw_pay.decode("utf-8", errors="replace")
        else:
            payload = str(raw_pay or "")
        if not build_hint and "Build:" in payload:
            build_hint = payload[:200]
        rows_out.append((int(r["pnum"] or 0), direction, opcode, opcode_hex, str(r["pts"] or ""), payload))
    conn.close()
    return rows_out, build_hint

def extract_single_archive(archive_path: str, dest_dir: str):
    low = archive_path.lower()
    os.makedirs(dest_dir, exist_ok=True)
    if low.endswith(".zip"):
        with zipfile.ZipFile(archive_path, "r") as zf:
            for m in zf.infolist():
                if not m.is_dir():
                    try: zf.extract(m, dest_dir)
                    except Exception: pass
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
            for m in rf.infolist():
                if not m.isdir():
                    try: rf.extract(m, dest_dir)
                    except Exception: pass

def extract_sniffs_from_archive(archive_path: str, work_dir: str) -> list:
    extract_single_archive(archive_path, os.path.join(work_dir, "step_0"))
    step = 1
    while step <= 10:
        nested = [os.path.join(r, f) for r, _, fs in os.walk(work_dir) for f in fs if f.lower().endswith(ARCHIVE_EXTS)]
        if not nested: break
        for arch in nested:
            extract_single_archive(arch, os.path.join(work_dir, f"step_{step}_{abs(hash(arch))}"))
            os.remove(arch)
        step += 1
    res = []
    for r, _, fs in os.walk(work_dir):
        for f in sorted(fs):
            fp = os.path.join(r, f)
            lf = f.lower()
            if lf.endswith(RAW_SNIFF_EXTS) or (lf.endswith(".txt") and is_valid_wpp_txt(fp)) or (lf.endswith(SQLITE_EXTS) and is_valid_sqlite_sniff(fp)):
                res.append(fp)
    return res
def index_sqlite_to_db(sqlite_path: str, db_filename: str) -> int:
    if is_raw_binary_sqlite(sqlite_path):
        cfg = load_config()
        # Guardar el .pkt convertido de forma permanente en la carpeta de sniffs
        clean_rel = re.sub(r"\.(7z|zip|rar|gz)\s*->\s*", os.sep, db_filename, flags=re.IGNORECASE)
        perm_pkt = os.path.splitext(os.path.join(cfg["sniffs_dir"], clean_rel))[0] + ".pkt"
        convert_raw_sqlite_to_pkt(sqlite_path, perm_pkt)
        return parse_pkt_to_index(perm_pkt, db_filename, cfg["wpp_path"])
    if is_raw_binary_sqlite(sqlite_path):
        cfg = load_config()
        # Guardar el .pkt convertido de forma permanente en la carpeta de sniffs
        clean_rel = re.sub(r"\.(7z|zip|rar|gz)\s*->\s*", os.sep, db_filename, flags=re.IGNORECASE)
        perm_pkt = os.path.splitext(os.path.join(cfg["sniffs_dir"], clean_rel))[0] + ".pkt"
        convert_raw_sqlite_to_pkt(sqlite_path, perm_pkt)
        return parse_pkt_to_index(perm_pkt, db_filename, cfg["wpp_path"])
    rows, build_hint = read_sqlite_sniff_rows(sqlite_path)
    exp_code, patch_code = detect_expansion_and_patch(f"{db_filename} {build_hint}")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id FROM sniff_files WHERE filename = ?", (db_filename,))
    row = c.fetchone()
    if row:
        c.execute("UPDATE sniff_files SET expansion = ?, patch = ? WHERE id = ?", (exp_code, patch_code, row[0]))
        file_id = row[0]
    else:
        c.execute("INSERT INTO sniff_files (filename, expansion, patch) VALUES (?, ?, ?)", (db_filename, exp_code, patch_code))
        file_id = c.lastrowid

    opcode_cache, op_counts, entities_set, total = {}, {}, set(), 0
    for pnum, direction, opcode, opcode_hex, ts, payload in rows:
        if opcode in IGNORED_OPCODES: continue
        op_id = get_or_create_opcode(c, opcode_cache, direction, opcode, opcode_hex)
        op_counts[op_id] = op_counts.get(op_id, 0) + 1
        for k, v in ENTITY_REGEX.findall(payload):
            entities_set.add(f"{k}:{v}")
        total += 1
    save_grouped_index(file_id, op_counts, entities_set, conn)
    conn.close()
    return total

def index_txt_to_db(txt_path: str, db_filename: str) -> int:
    exp_code, patch_code = detect_expansion_from_header(txt_path, db_filename)
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id FROM sniff_files WHERE filename = ?", (db_filename,))
    row = c.fetchone()
    if row:
        c.execute("UPDATE sniff_files SET expansion = ?, patch = ? WHERE id = ?", (exp_code, patch_code, row[0]))
        file_id = row[0]
    else:
        c.execute("INSERT INTO sniff_files (filename, expansion, patch) VALUES (?, ?, ?)", (db_filename, exp_code, patch_code))
        file_id = c.lastrowid

    opcode_cache, op_counts, entities_set, active, total = {}, {}, set(), False, 0
    file_size = max(1, os.path.getsize(txt_path))
    bytes_read = 0
    line_idx = 0
    with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
        for line in f:
            bytes_read += len(line)
            line_idx += 1
            if line_idx % 25000 == 0:
                PARSE_PROGRESS["sub_pct"] = min(0.95, 0.50 + 0.45 * (bytes_read / file_size))
            match = HEADER_REGEX.match(line)
            if match:
                direction, opcode, opcode_hex, timestamp, number = match.groups()
                if opcode in IGNORED_OPCODES:
                    active = False
                    continue
                op_id = get_or_create_opcode(c, opcode_cache, direction, opcode, opcode_hex)
                op_counts[op_id] = op_counts.get(op_id, 0) + 1
                active = True
                total += 1
            elif active:
                for k, v in ENTITY_REGEX.findall(line):
                    entities_set.add(f"{k}:{v}")
    save_grouped_index(file_id, op_counts, entities_set, conn)
    conn.close()
    return total

def parse_pkt_to_index(pkt_path: str, db_filename: str, wpp_path: str) -> int:
    PARSE_PROGRESS["sub_pct"] = 0.25
    temp_txt = f"{os.path.splitext(pkt_path)[0]}_parsed.txt"
    res = subprocess.run([wpp_path, pkt_path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if res.returncode != 0 or not os.path.exists(temp_txt):
        # Si es un .bin antiguo sin cabecera PKT, intentar detectar build en el nombre y forzarlo
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", db_filename)
        if m:
            subprocess.run([wpp_path, f"--ClientBuild={m.group(1)}", pkt_path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    PARSE_PROGRESS["sub_pct"] = 0.50
    if not os.path.exists(temp_txt):
        raise HTTPException(status_code=500, detail=f"WPP no pudo decodificar {os.path.basename(pkt_path)}")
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
            PARSE_PROGRESS["current_file"] = f"Extrayendo {os.path.basename(rel_path)}..."
            extracted = extract_sniffs_from_archive(src_file, work_dir)
            is_standalone = not PARSE_PROGRESS["active"]
            if is_standalone:
                PARSE_PROGRESS.update({"active": True, "current": 0, "total": max(1, len(extracted)), "current_file": rel_path, "packets": 0})
            elif len(extracted) > 1:
                PARSE_PROGRESS["total"] += (len(extracted) - 1)
            try:
                for idx_in, item in enumerate(extracted):
                    if is_standalone: PARSE_PROGRESS["current"] = idx_in + 1
                    elif idx_in > 0: PARSE_PROGRESS["current"] += 1
                    PARSE_PROGRESS["current_file"] = f"{os.path.basename(rel_path)} -> {os.path.basename(item)}"
                    db_name = rel_path if len(extracted) == 1 else f"{rel_path} -> {os.path.basename(item)}"
                    if item.lower().endswith(SQLITE_EXTS): pkts = index_sqlite_to_db(item, db_name)
                    elif item.lower().endswith(".txt"): pkts = index_txt_to_db(item, db_name)
                    else: pkts = parse_pkt_to_index(item, db_name, wpp_path)
                    total += pkts
                    if is_standalone: PARSE_PROGRESS["packets"] = total
                    else: PARSE_PROGRESS["packets"] += pkts
            finally:
                if is_standalone: PARSE_PROGRESS["active"] = False
        elif rel_path.lower().endswith(SQLITE_EXTS):
            total += index_sqlite_to_db(src_file, rel_path)
        else:
            temp_pkt = os.path.join(work_dir, os.path.basename(src_file))
            shutil.copy2(src_file, temp_pkt)
            total += parse_pkt_to_index(temp_pkt, rel_path, wpp_path)
        return total
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

def load_packets_list_on_demand(file_id: int) -> list:
    if file_id in ON_DEMAND_CACHE:
        return ON_DEMAND_CACHE[file_id]
    conn = get_db()
    row = conn.execute("SELECT filename FROM sniff_files WHERE id = ?", (file_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Archivo no encontrado en BD.")
    db_filename = row["filename"]
    cfg = load_config()
    arch_rel, inner_name = db_filename.split(" -> ", 1) if " -> " in db_filename else (db_filename, None)
    src_path = os.path.join(cfg["sniffs_dir"], arch_rel)
    if not os.path.isfile(src_path):
        raise HTTPException(status_code=404, detail=f"Archivo origen no encontrado: {src_path}")

    work_dir = os.path.join(cfg["temp_dir"], f"view_{file_id}")
    shutil.rmtree(work_dir, ignore_errors=True)
    os.makedirs(work_dir, exist_ok=True)
    packets_list = []
    try:
        target_txt, target_sqlite = "", ""
        if src_path.lower().endswith(ARCHIVE_EXTS):
            extracted = extract_sniffs_from_archive(src_path, work_dir)
            chosen = next((x for x in extracted if os.path.basename(x) == inner_name), extracted[0] if extracted else None)
            if not chosen:
                raise HTTPException(status_code=404, detail="No se pudo extraer el sniff.")
            if chosen.lower().endswith(SQLITE_EXTS): target_sqlite = chosen
            elif chosen.lower().endswith(".txt"): target_txt = chosen
            else:
                subprocess.run([cfg["wpp_path"], chosen], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                target_txt = f"{os.path.splitext(chosen)[0]}_parsed.txt"
        elif src_path.lower().endswith(SQLITE_EXTS):
            target_sqlite = src_path
        else:
            temp_pkt = os.path.join(work_dir, os.path.basename(src_path))
            shutil.copy2(src_path, temp_pkt)
            subprocess.run([cfg["wpp_path"], temp_pkt], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            target_txt = f"{os.path.splitext(temp_pkt)[0]}_parsed.txt"

        if target_sqlite:
            if is_raw_binary_sqlite(target_sqlite):
                clean_rel = re.sub(r"\.(7z|zip|rar|gz)\s*->\s*", os.sep, db_filename, flags=re.IGNORECASE)
                perm_pkt = os.path.splitext(os.path.join(cfg["sniffs_dir"], clean_rel))[0] + ".pkt"
                if not os.path.isfile(perm_pkt):
                    convert_raw_sqlite_to_pkt(target_sqlite, perm_pkt)
                temp_pkt = os.path.join(work_dir, os.path.basename(perm_pkt))
                shutil.copy2(perm_pkt, temp_pkt)
                subprocess.run([cfg["wpp_path"], temp_pkt], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                target_txt = f"{os.path.splitext(temp_pkt)[0]}_parsed.txt"
                target_sqlite = ""
            else:
                s_rows, _ = read_sqlite_sniff_rows(target_sqlite)
                for pnum, pdir, pop, phex, pts, ppay in s_rows:
                    if pop not in IGNORED_OPCODES:
                        packets_list.append({"id": pnum, "packet_number": pnum, "direction": pdir, "opcode": pop, "opcode_hex": phex, "timestamp": pts, "payload": ppay})
        elif target_txt and os.path.exists(target_txt):
            cur, lines = None, []
            with open(target_txt, "r", encoding="utf-8", errors="replace") as f:
                for line in f:
                    m = HEADER_REGEX.match(line)
                    if m:
                        if cur:
                            packets_list.append({**cur, "payload": "\n".join(lines).strip()})
                        pdir, pop, phex, pts, pnum = m.groups()
                        if pop in IGNORED_OPCODES:
                            cur, lines = None, []
                        else:
                            cur, lines = {"id": int(pnum), "packet_number": int(pnum), "direction": pdir, "opcode": pop, "opcode_hex": phex, "timestamp": pts.strip()}, []
                    elif cur is not None:
                        lines.append(line.rstrip())
                if cur:
                    packets_list.append({**cur, "payload": "\n".join(lines).strip()})

        if len(ON_DEMAND_CACHE) >= 3:
            ON_DEMAND_CACHE.pop(next(iter(ON_DEMAND_CACHE)))
        ON_DEMAND_CACHE[file_id] = packets_list
        return packets_list
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)







