LAST_PROCESSED_FORMAT = {}
from parsers.awps_converter import convert_awps_to_pkt
import subprocess
from parsers.archives import SEVEN_ZIP_EXE
import uuid
import threading
import shutil
import re
import os
from fastapi import HTTPException
from database import get_db, load_config, get_or_create_opcode, save_grouped_index, DB_WRITE_LOCK
from parsers.versions import load_wow_versions, detect_expansion_and_patch, detect_expansion_from_header
from parsers.archives import SQLITE_EXTS, RAW_SNIFF_EXTS, SNIFF_EXTS, ARCHIVE_EXTS, inspect_archive_contents, extract_all_nested
from parsers.sqlite_handler import is_valid_sqlite_sniff, is_raw_binary_sqlite, convert_raw_sqlite_to_pkt, read_sqlite_sniff_rows
from parsers.txt_pkt_handler import IGNORED_OPCODES, HEADER_REGEX, ENTITY_REGEX, is_valid_wpp_txt, run_wpp_decodifier, read_packets_from_txt

ON_DEMAND_CACHE = {}
PARSE_PROGRESS = {"active": False, "current": 0, "total": 0, "sub_pct": 0.0, "current_file": "", "packets": 0}

def _commit_parsed_data(db_filename: str, exp_code: str, patch_code: str, raw_op_counts: dict, entities_set: set):
    """Abre SQLite unicamente unos milisegundos bajo DB_WRITE_LOCK para guardar todo el archivo."""
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT id FROM sniff_files WHERE filename = ?", (db_filename,))
            row = c.fetchone()
            if row:
                c.execute("UPDATE sniff_files SET expansion = ?, patch = ? WHERE id = ?", (exp_code, patch_code, row[0]))
                file_id = row[0]
            else:
                c.execute("INSERT OR IGNORE INTO sniff_files (filename, expansion, patch) VALUES (?, ?, ?)", (db_filename, exp_code, patch_code))
                c.execute("SELECT id FROM sniff_files WHERE filename = ?", (db_filename,))
                file_id = c.fetchone()[0]

            opcode_cache = {}
            op_counts_by_id = {}
            for (direction, opcode, opcode_hex), cnt in raw_op_counts.items():
                key = (direction, opcode, opcode_hex)
                if key not in opcode_cache:
                    c.execute("INSERT OR IGNORE INTO opcodes (direction, opcode, opcode_hex) VALUES (?, ?, ?)", key)
                    c.execute("SELECT id FROM opcodes WHERE direction=? AND opcode=? AND opcode_hex=?", key)
                    opcode_cache[key] = c.fetchone()[0]
                op_counts_by_id[opcode_cache[key]] = cnt

            c.execute("DELETE FROM file_opcodes WHERE file_id = ?", (file_id,))
            c.execute("DELETE FROM file_entities WHERE file_id = ?", (file_id,))
            if op_counts_by_id:
                c.executemany("INSERT INTO file_opcodes (file_id, opcode_id, pkt_count) VALUES (?, ?, ?)", [(file_id, oid, cnt) for oid, cnt in op_counts_by_id.items()])
            if entities_set:
                c.executemany("INSERT INTO file_entities (file_id, entity) VALUES (?, ?)", [(file_id, ent) for ent in entities_set])
            conn.commit()
        finally:
            conn.close()

def index_sqlite_to_db(sqlite_path: str, db_filename: str) -> int:
    if is_raw_binary_sqlite(sqlite_path):
        cfg = load_config()
        sniffs_root = os.path.abspath(cfg["sniffs_dir"])
        arch_rel = db_filename.split(" -> ", 1)[0] if " -> " in db_filename else db_filename
        orig_disk_file = os.path.abspath(os.path.join(sniffs_root, arch_rel))

        wdir_conv = os.path.join(cfg["temp_dir"], f"conv_{threading.get_ident()}_{uuid.uuid4().hex[:8]}")
        os.makedirs(wdir_conv, exist_ok=True)
        try:
            base_stem = os.path.splitext(os.path.basename(sqlite_path))[0]
            tmp_pkt = os.path.join(wdir_conv, f"{base_stem}.pkt")
            convert_raw_sqlite_to_pkt(sqlite_path, tmp_pkt)

            # Comprimir el .pkt convertido a .7z (o .pkt.gz) junto al original y borrar el original con sqlite
            target_dir = os.path.dirname(orig_disk_file)
            final_db_name = db_filename
            if os.path.isfile(tmp_pkt) and os.path.getsize(tmp_pkt) > 0 and os.path.isdir(target_dir):
                if SEVEN_ZIP_EXE:
                    new_arch_name = f"{base_stem}.7z"
                    new_arch_path = os.path.join(target_dir, new_arch_name)
                    if os.path.abspath(new_arch_path) == orig_disk_file:
                        new_arch_name = f"{base_stem}_pkt.7z"
                        new_arch_path = os.path.join(target_dir, new_arch_name)
                    res_z = subprocess.run([SEVEN_ZIP_EXE, "a", "-t7z", "-mx=5", new_arch_path, tmp_pkt], capture_output=True)
                    if res_z.returncode == 0 and os.path.isfile(new_arch_path) and os.path.getsize(new_arch_path) > 0:
                        if os.path.isfile(orig_disk_file) and os.path.abspath(new_arch_path) != orig_disk_file:
                            try:
                                os.remove(orig_disk_file)
                            except Exception:
                                pass
                        final_db_name = os.path.relpath(new_arch_path, sniffs_root)
                else:
                    new_gz_name = f"{base_stem}.pkt.gz"
                    new_gz_path = os.path.join(target_dir, new_gz_name)
                    with open(tmp_pkt, "rb") as f_in, gzip.open(new_gz_path, "wb") as f_out:
                        shutil.copyfileobj(f_in, f_out)
                    if os.path.isfile(new_gz_path) and os.path.getsize(new_gz_path) > 0:
                        if os.path.isfile(orig_disk_file) and os.path.abspath(new_gz_path) != orig_disk_file:
                            try:
                                os.remove(orig_disk_file)
                            except Exception:
                                pass
                        final_db_name = os.path.relpath(new_gz_path, sniffs_root)

            txt = run_wpp_decodifier(tmp_pkt, final_db_name, cfg["wpp_path"])
            return index_txt_to_db(txt, final_db_name)
        finally:
            shutil.rmtree(wdir_conv, ignore_errors=True)

    rows, build_hint = read_sqlite_sniff_rows(sqlite_path)
    exp_code, patch_code = detect_expansion_and_patch(f"{db_filename} {build_hint}")
    raw_op_counts, entities_set, total = {}, set(), 0
    for _, direction, opcode, opcode_hex, _, payload in rows:
        if opcode in IGNORED_OPCODES:
            continue
        k_op = (direction, opcode, opcode_hex)
        raw_op_counts[k_op] = raw_op_counts.get(k_op, 0) + 1
        for k, v in ENTITY_REGEX.findall(payload):
            entities_set.add(f"{k}:{v}")
        total += 1

    _commit_parsed_data(db_filename, exp_code, patch_code, raw_op_counts, entities_set)
    return total

_FAST_KEYWORDS = (b"Spell", b"spell", b"Entry", b"entry", b"Quest", b"quest", b"Item", b"item", b"Map", b"map", b"Area", b"area", b"Creature", b"GameObject")

def index_txt_to_db(txt_path: str, db_filename: str) -> int:
    exp_code, patch_code = detect_expansion_from_header(txt_path, db_filename)
    raw_op_counts, entities_set, active, total = {}, set(), False, 0
    file_size = max(1, os.path.getsize(txt_path))
    line_idx = 0
    with open(txt_path, "rb", buffering=16 * 1024 * 1024) as f:
        for bline in f:
            line_idx += 1
            if line_idx & 65535 == 0:
                PARSE_PROGRESS["sub_pct"] = min(0.95, 0.50 + 0.45 * (f.tell() / file_size))
            if bline.startswith((b"ServerToClient:", b"ClientToServer:")):
                match = HEADER_REGEX.match(bline.decode("utf-8", errors="replace"))
                if match:
                    direction, opcode, opcode_hex, _, _ = match.groups()
                    if opcode in IGNORED_OPCODES:
                        active = False
                        continue
                    k_op = (direction, opcode, opcode_hex)
                    raw_op_counts[k_op] = raw_op_counts.get(k_op, 0) + 1
                    active = True
                    total += 1
            elif active and file_size < 262144000 and any(kw in bline for kw in _FAST_KEYWORDS):
                for k, v in ENTITY_REGEX.findall(bline.decode("utf-8", errors="replace")):
                    entities_set.add(f"{k}:{v}")

    _commit_parsed_data(db_filename, exp_code, patch_code, raw_op_counts, entities_set)
    return total

def index_txt_stream_to_db(text_stream, db_filename: str, byte_size: int = 1) -> int:
    first_lines = []
    for _ in range(50):
        l = text_stream.readline()
        if not l:
            break
        first_lines.append(l)

    exp_code, patch_code = detect_expansion_and_patch(db_filename)
    if exp_code == "all":
        exp_code, patch_code = detect_expansion_and_patch("".join(first_lines))

    raw_op_counts, entities_set, active, total = {}, set(), False, 0
    bytes_read, line_idx = 0, 0

    def process_line(line: str):
        nonlocal active, total, bytes_read, line_idx
        bytes_read += len(line)
        line_idx += 1
        if line_idx % 40000 == 0:
            PARSE_PROGRESS["sub_pct"] = min(0.95, 0.20 + 0.75 * (bytes_read / max(1, byte_size)))
        match = HEADER_REGEX.match(line)
        if match:
            direction, opcode, opcode_hex, _, _ = match.groups()
            if opcode in IGNORED_OPCODES:
                active = False
                return
            k_op = (direction, opcode, opcode_hex)
            raw_op_counts[k_op] = raw_op_counts.get(k_op, 0) + 1
            active = True
            total += 1
        elif active:
            for k, v in ENTITY_REGEX.findall(line):
                entities_set.add(f"{k}:{v}")

    for l in first_lines:
        process_line(l)
    for line in text_stream:
        process_line(line)

    _commit_parsed_data(db_filename, exp_code, patch_code, raw_op_counts, entities_set)
    return total

def try_process_archive_in_ram(src_file: str, rel_path: str) -> int | None:
    """Si el comprimido (.zip, .7z, .gz) solo tiene .txt parseados, lo procesa 100% en RAM sin tocar disco."""
    low = src_file.lower()
    try:
        if low.endswith(".zip"):
            with zipfile.ZipFile(src_file, "r") as zf:
                names = [n for n in zf.namelist() if not n.endswith("/")]
                if names and all(n.lower().endswith(".txt") for n in names):
                    total = 0
                    if len(names) > 1:
                        PARSE_PROGRESS["total"] += (len(names) - 1)
                    for idx, name in enumerate(sorted(names)):
                        if idx > 0:
                            PARSE_PROGRESS["current"] += 1
                        db_name = rel_path if len(names) == 1 else f"{rel_path} -> {os.path.basename(name)}"
                        raw_bytes = zf.read(name)
                        stream = io.TextIOWrapper(io.BytesIO(raw_bytes), encoding="utf-8", errors="replace")
                        total += index_txt_stream_to_db(stream, db_name, len(raw_bytes))
                    return total
        elif low.endswith(".7z"):
            import py7zr
            with py7zr.SevenZipFile(src_file, mode="r") as z:
                names = [n for n in z.getnames() if not n.endswith("/")]
                if names and all(n.lower().endswith(".txt") for n in names):
                    extracted_dict = z.readall()
                    total = 0
                    if len(names) > 1:
                        PARSE_PROGRESS["total"] += (len(names) - 1)
                    for idx, name in enumerate(sorted(extracted_dict.keys())):
                        if idx > 0:
                            PARSE_PROGRESS["current"] += 1
                        db_name = rel_path if len(names) == 1 else f"{rel_path} -> {os.path.basename(name)}"
                        bio = extracted_dict[name]
                        bio.seek(0)
                        sz = bio.getbuffer().nbytes
                        stream = io.TextIOWrapper(bio, encoding="utf-8", errors="replace")
                        total += index_txt_stream_to_db(stream, db_name, sz)
                    return total
        elif low.endswith(".gz") and low.endswith(".txt.gz"):
            with gzip.open(src_file, "rb") as gz:
                raw_bytes = gz.read()
            stream = io.TextIOWrapper(io.BytesIO(raw_bytes), encoding="utf-8", errors="replace")
            return index_txt_stream_to_db(stream, rel_path, len(raw_bytes))
    except Exception:
        return None
    return None

def extract_sniffs_from_archive(archive_path: str, work_dir: str) -> list:
    res = []
    for fp in extract_all_nested(archive_path, work_dir):
        lf = fp.lower()
        if lf.endswith(RAW_SNIFF_EXTS) or (lf.endswith(".txt") and is_valid_wpp_txt(fp)) or (lf.endswith(SQLITE_EXTS) and is_valid_sqlite_sniff(fp)):
            res.append(fp)
    return res

def _raw_process_single_entry(rel_path: str, wpp_path: str, sniffs_dir: str, temp_dir: str, force_no_timeout: bool = False) -> int:
    src_file = os.path.join(sniffs_dir, rel_path)
    if not os.path.isfile(src_file):
        raise HTTPException(status_code=404, detail=f"Archivo {rel_path} no encontrado.")
    work_dir = os.path.join(temp_dir, f"idx_{threading.get_ident()}_{uuid.uuid4().hex[:8]}")
    os.makedirs(work_dir, exist_ok=True)
    total = 0
    is_single_call = not PARSE_PROGRESS["active"]
    if is_single_call:
        PARSE_PROGRESS.update({"active": True, "current": 1, "total": 1, "sub_pct": 0.05, "current_file": rel_path, "packets": 0})
    try:
        if rel_path.lower().endswith(ARCHIVE_EXTS):
            ram_res = try_process_archive_in_ram(src_file, rel_path)
            if ram_res is not None:
                return ram_res
            extracted = extract_sniffs_from_archive(src_file, work_dir)
            if len(extracted) > 1:
                PARSE_PROGRESS["total"] += (len(extracted) - 1)
            for idx_in, item in enumerate(extracted):
                if idx_in > 0:
                    PARSE_PROGRESS["current"] += 1
                db_name = rel_path if len(extracted) == 1 else f"{rel_path} -> {os.path.basename(item)}"
                if item.lower().endswith(SQLITE_EXTS): pkts = index_sqlite_to_db(item, db_name)
                elif item.lower().endswith(".txt"): pkts = index_txt_to_db(item, db_name)
                else:
                    PARSE_PROGRESS["sub_pct"] = 0.25
                    if item.lower().endswith(".awps"):
                        LAST_PROCESSED_FORMAT[rel_path] = "AWPS"
                        conv_pkt = os.path.splitext(item)[0] + "_from_awps.pkt"
                        if convert_awps_to_pkt(item, conv_pkt, db_name):
                            item = conv_pkt
                    LAST_PROCESSED_FORMAT.setdefault(rel_path, os.path.splitext(item)[1].lstrip(".").upper() or "PKT")
                    txt = run_wpp_decodifier(item, db_name, wpp_path, force_no_timeout=force_no_timeout)
                    PARSE_PROGRESS["sub_pct"] = 0.50
                    pkts = index_txt_to_db(txt, db_name)
                total += pkts
        elif rel_path.lower().endswith(SQLITE_EXTS):
            LAST_PROCESSED_FORMAT[rel_path] = "SQLITE"
            total += index_sqlite_to_db(src_file, rel_path)
        elif rel_path.lower().endswith(".txt"):
            total += index_txt_to_db(src_file, rel_path)
        else:
            temp_pkt = os.path.join(work_dir, "input" + os.path.splitext(src_file)[1].lower())
            shutil.copy2(src_file, temp_pkt)
            PARSE_PROGRESS["sub_pct"] = 0.25
            if temp_pkt.lower().endswith(".awps"):
                conv_pkt = os.path.splitext(temp_pkt)[0] + "_from_awps.pkt"
                if convert_awps_to_pkt(temp_pkt, conv_pkt, rel_path):
                    temp_pkt = conv_pkt
            txt = run_wpp_decodifier(temp_pkt, rel_path, wpp_path, force_no_timeout=force_no_timeout)
            PARSE_PROGRESS["sub_pct"] = 0.50
            total += index_txt_to_db(txt, rel_path)
        if total == 0:
            err_detail = "Sin paquetes validos (0 pkts / formato no soportado)."
            try:
                from parsers.txt_pkt_handler import record_wpp_stat
                m_b = re.search(r"(?:^|[_\-\s\.\\\/])(\d{5,6})(?:[_\-\s\.\\\/]|$)", rel_path)
                b_num = int(m_b.group(1)) if m_b else 0
                low_rel = rel_path.lower().replace("\\", "/")
                if (low_rel.startswith("v1/") and b_num > 69876) or (low_rel.startswith("v12/") and b_num > 65390):
                    err_detail = f"Build no compatible ({b_num} - requiere actualizacion de WPP)."
                record_wpp_stat(rel_path, "error", err_detail, "")
            except Exception:
                pass
            raise HTTPException(status_code=422, detail=err_detail)
        return total
    finally:
        if is_single_call:
            PARSE_PROGRESS["active"] = False
        shutil.rmtree(work_dir, ignore_errors=True)

def load_packets_list_on_demand(file_id: int) -> list:
    if file_id in ON_DEMAND_CACHE and len(ON_DEMAND_CACHE[file_id]) > 0:
        return ON_DEMAND_CACHE[file_id]
    conn = get_db()
    row = conn.execute("SELECT filename FROM sniff_files WHERE id = ?", (file_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Archivo no encontrado en BD.")
    db_filename = row["filename"]
    cfg = load_config()
    arch_rel, inner_name = db_filename.split(" -> ", 1) if " -> " in db_filename else (db_filename, None)
    src_path = os.path.abspath(os.path.join(cfg["sniffs_dir"], arch_rel))
    if not os.path.isfile(src_path):
        raise HTTPException(status_code=404, detail=f"Archivo origen no encontrado: {src_path}")

    work_dir = os.path.abspath(os.path.join(cfg["temp_dir"], f"view_{file_id}"))
    shutil.rmtree(work_dir, ignore_errors=True)
    os.makedirs(work_dir, exist_ok=True)
    packets_list = []
    try:
        target_txt, target_sqlite = "", ""
        if src_path.lower().endswith(ARCHIVE_EXTS):
            all_files = extract_all_nested(src_path, work_dir)
            if inner_name:
                all_files = [f for f in all_files if os.path.basename(f) == inner_name]
            chosen = next((c for c in all_files if c.lower().endswith(".txt")), None) or next((c for c in all_files if c.lower().endswith(RAW_SNIFF_EXTS + SQLITE_EXTS)), None)
            if not chosen:
                raise HTTPException(status_code=404, detail="No se encontro archivo valido en el comprimido.")
            if chosen.lower().endswith(".txt"): target_txt = chosen
            elif chosen.lower().endswith(SQLITE_EXTS): target_sqlite = chosen
            else: target_txt = run_wpp_decodifier(chosen, db_filename, cfg["wpp_path"])
        elif src_path.lower().endswith(SQLITE_EXTS): target_sqlite = src_path
        elif src_path.lower().endswith(".txt"): target_txt = src_path
        else:
            temp_pkt = os.path.join(work_dir, os.path.basename(src_path))
            shutil.copy2(src_path, temp_pkt)
            target_txt = run_wpp_decodifier(temp_pkt, db_filename, cfg["wpp_path"])

        if target_sqlite:
            if is_raw_binary_sqlite(target_sqlite):
                clean_rel = re.sub(r"\.(7z|zip|rar|gz)\s*->\s*", lambda m: os.sep, db_filename, flags=re.IGNORECASE)
                perm_pkt = os.path.splitext(os.path.join(cfg["sniffs_dir"], clean_rel))[0] + ".pkt"
                if not os.path.isfile(perm_pkt):
                    convert_raw_sqlite_to_pkt(target_sqlite, perm_pkt)
                temp_pkt = os.path.join(work_dir, os.path.basename(perm_pkt))
                shutil.copy2(perm_pkt, temp_pkt)
                target_txt = run_wpp_decodifier(temp_pkt, db_filename, cfg["wpp_path"])
            else:
                s_rows, _ = read_sqlite_sniff_rows(target_sqlite)
                packets_list = [{"id": r[0], "packet_number": r[0], "direction": r[1], "opcode": r[2], "opcode_hex": r[3], "timestamp": r[4], "payload": r[5]} for r in s_rows if r[2] not in IGNORED_OPCODES]

        if target_txt and os.path.isfile(target_txt):
            packets_list = read_packets_from_txt(target_txt)

        if packets_list:
            if len(ON_DEMAND_CACHE) >= 3:
                ON_DEMAND_CACHE.pop(next(iter(ON_DEMAND_CACHE)))
            ON_DEMAND_CACHE[file_id] = packets_list
        return packets_list
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

def mp_worker_process_entry(args):
    rp, wpp_path, sniffs_dir, temp_dir = args
    import time
    t0 = time.time()
    try:
        pkts = process_single_entry(rp, wpp_path, sniffs_dir, temp_dir)
        fmt_tag = LAST_PROCESSED_FORMAT.pop(rp, "")
        return rp, int(pkts or 0), f"OK:{round(time.time() - t0, 1)}:{fmt_tag}"
    except Exception as ex:
        return rp, 0, f"ERR:{getattr(ex, 'detail', str(ex))}"


def _calc_sniff_game_duration(rel_path: str) -> str:
    try:
        conn = get_db()
        row = conn.execute("SELECT id FROM sniff_files WHERE filename = ? OR filename LIKE ?", (rel_path, rel_path + " -> %")).fetchone()
        conn.close()
        if not row:
            return "N/D"
        pkts = load_packets_list_on_demand(row[0])
        if not pkts or len(pkts) < 2:
            return "00:00:00"
        t_first = str(pkts[0].get("time") or pkts[0].get("timestamp") or "")
        t_last = str(pkts[-1].get("time") or pkts[-1].get("timestamp") or "")
        import datetime as _dt
        fmt_list = ["%m/%d/%Y %H:%M:%S.%f", "%m/%d/%Y %H:%M:%S", "%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S", "%H:%M:%S.%f", "%H:%M:%S"]
        d1 = d2 = None
        for fmt in fmt_list:
            try:
                d1 = _dt.datetime.strptime(t_first.strip(), fmt)
                d2 = _dt.datetime.strptime(t_last.strip(), fmt)
                break
            except Exception:
                continue
        if d1 and d2:
            secs = max(0, int((d2 - d1).total_seconds()))
            h, rem = divmod(secs, 3600)
            m, s = divmod(rem, 60)
            return f"{h:02d}:{m:02d}:{s:02d}"
    except Exception:
        pass
    return "N/D"

def _run_process_with_notifications(orig_fn, rel_path: str, wpp_path: str, sniffs_dir: str, temp_dir: str, force_no_timeout: bool = False) -> int:
    from routers.notifications_routes import notify_event, get_sniff_uploader
    nl = chr(10)
    uploader = get_sniff_uploader(rel_path)
    src_check = os.path.join(sniffs_dir, rel_path)
    size_mb = round(os.path.getsize(src_check) / (1024 * 1024), 2) if os.path.isfile(src_check) else 0.0
    try:
        start_msg = nl.join([
            f"• **Archivo:** `{rel_path}`",
            f"• **Tamaño:** {size_mb} MB",
            f"• **Uploader:** {uploader}"
        ])
        notify_event(
            "on_parse_start",
            "⚙️ Parseo de Sniff Iniciado",
            start_msg,
            fields=[
                {"name": "📄 Archivo", "value": f"`{rel_path}`", "inline": False},
                {"name": "💾 Tamaño", "value": f"{size_mb} MB", "inline": True},
                {"name": "👤 Uploader", "value": uploader, "inline": True}
            ],
            color=3447003
        )
    except Exception:
        pass

    try:
        res_pkts = orig_fn(rel_path, wpp_path, sniffs_dir, temp_dir, force_no_timeout=force_no_timeout)
        dur_game = _calc_sniff_game_duration(rel_path)
        pkts_fmt = f"{int(res_pkts or 0):,}"
        rich_msg = nl.join([
            f"• **Archivo:** `{rel_path}`",
            f"• **Paquetes:** {pkts_fmt}",
            f"• **Duración (tiempo de juego):** {dur_game}",
            f"• **Tamaño del sniff:** {size_mb} MB",
            f"• **Uploader:** {uploader}"
        ])
        notify_event(
            "on_parse_done",
            "✅ Parseo de Sniff Completado",
            rich_msg,
            fields=[
                {"name": "📄 Archivo", "value": f"`{rel_path}`", "inline": False},
                {"name": "📦 Paquetes", "value": pkts_fmt, "inline": True},
                {"name": "⏱️ Duración (Juego)", "value": dur_game, "inline": True},
                {"name": "💾 Tamaño", "value": f"{size_mb} MB", "inline": True},
                {"name": "👤 Uploader", "value": uploader, "inline": True}
            ],
            color=3066993
        )
        return res_pkts
    except Exception as pex:
        reason = str(getattr(pex, "detail", str(pex)))
        err_msg = nl.join([
            f"• **Archivo:** `{rel_path}`",
            f"• **Razón del fallo:** {reason}",
            f"• **Tamaño:** {size_mb} MB",
            f"• **Uploader:** {uploader}"
        ])
        try:
            notify_event(
                "on_parse_error",
                "❌ Error al Parsear Sniff",
                err_msg,
                fields=[
                    {"name": "📄 Archivo", "value": f"`{rel_path}`", "inline": False},
                    {"name": "⚠️ Razón", "value": reason[:1000], "inline": False},
                    {"name": "💾 Tamaño", "value": f"{size_mb} MB", "inline": True},
                    {"name": "👤 Uploader", "value": uploader, "inline": True}
                ],
                color=15158332
            )
        except Exception:
            pass
        raise

def process_single_entry(rel_path: str, wpp_path: str, sniffs_dir: str, temp_dir: str, force_no_timeout: bool = False) -> int:
    return _run_process_with_notifications(_raw_process_single_entry, rel_path, wpp_path, sniffs_dir, temp_dir, force_no_timeout=force_no_timeout)
