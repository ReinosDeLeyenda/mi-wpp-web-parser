LAST_PROCESSED_FORMAT = {}
from parsers.awps_converter import convert_awps_to_pkt
import zlib
import gzip
import sqlite3
import sys
import tempfile
import zipfile
from contextlib import closing
from pathlib import Path
import threading
import shutil
import re
import os
from fastapi import HTTPException
from database import DB_WRITE_LOCK, ensure_full_text, full_text_available, get_db, load_config
from paths import within_root
from parsers.versions import detect_expansion_and_patch, detect_expansion_from_header
from parsers.archives import MAX_EXPANDED, SQLITE_EXTS, RAW_SNIFF_EXTS, SNIFF_EXTS, ARCHIVE_EXTS, inspect_archive_contents, extract_all_nested
from parsers.sqlite_handler import is_valid_sqlite_sniff, is_raw_binary_sqlite, convert_raw_sqlite_to_pkt, iter_sqlite_sniff_rows, sqlite_build_hint
from parsers.sqlite_handler import has_sqlite_sidecars as _has_sidecars, require_closed_sqlite
from parsers import decoded_cache
from parsers.txt_pkt_handler import IGNORED_OPCODES, MOVEMENT_OPCODES, ENTITY_REGEX, is_valid_wpp_txt, run_wpp_decodifier, iter_packets_from_txt

ON_DEMAND_CACHE = {}
_CACHE_LOCK = threading.Lock()
_CACHE_BYTES = 2048 * 1024 * 1024

def release_on_demand_cache(file_id: int | None = None):
    with _CACHE_LOCK:
        if file_id is None:
            ON_DEMAND_CACHE.clear()
        else:
            ON_DEMAND_CACHE.pop(int(file_id), None)
PARSE_PROGRESS = {"active": False, "current": 0, "total": 0, "sub_pct": 0.0, "current_file": "", "packets": 0}

def _commit_parsed_data(conn, db_filename, version, counts, entities, first, last, full_text, source, before):
    with DB_WRITE_LOCK, conn:
        conn.execute("BEGIN IMMEDIATE")
        if source and source.suffix.lower() in SQLITE_EXTS:
            require_closed_sqlite(source)
        if source and not _same_source(source, before):
            raise HTTPException(409, "Capture changed while building its index. Please retry.")
        if full_text and load_config().get("full_text_index") is not True:
            raise HTTPException(409, "Full-text indexing was turned off during import. Please retry.")
        conn.execute("""
            INSERT INTO sniff_files(filename, expansion, patch) VALUES (?, ?, ?)
            ON CONFLICT(filename) DO UPDATE SET expansion=excluded.expansion, patch=excluded.patch,
                                                parsed_at=CURRENT_TIMESTAMP
        """, (db_filename, *version))
        file_id = conn.execute("SELECT id FROM sniff_files WHERE filename=?", (db_filename,)).fetchone()[0]

        conn.executemany("INSERT OR IGNORE INTO opcodes(direction, opcode, opcode_hex) VALUES (?, ?, ?)", counts)
        conn.execute("DELETE FROM file_opcodes WHERE file_id=?", (file_id,))
        conn.executemany("""
            INSERT INTO file_opcodes(file_id, opcode_id, pkt_count)
            SELECT ?, id, ? FROM opcodes WHERE direction=? AND opcode=? AND opcode_hex=?
        """, ((file_id, count, *key) for key, count in counts.items()))
        conn.execute("DELETE FROM file_entities WHERE file_id=?", (file_id,))
        conn.executemany("INSERT INTO file_entities(file_id, entity) VALUES (?, ?)",
                         ((file_id, entity) for entity in entities))
        conn.execute("DELETE FROM packet_payloads WHERE file_id=?", (file_id,))
        if full_text:
            ensure_full_text(conn)
            conn.execute("""
                INSERT INTO packet_payloads(file_id, opcode_id, payload)
                SELECT ?, o.id, s.payload FROM staged_packets s
                JOIN opcodes o USING(direction, opcode, opcode_hex)
            """, (file_id,))
        conn.execute("""
            INSERT INTO index_metadata(file_id, revision, first_time, last_time, full_text)
            VALUES (?, 1, ?, ?, ?)
            ON CONFLICT(file_id) DO UPDATE SET revision=revision+1, full_text=excluded.full_text,
                first_time=excluded.first_time, last_time=excluded.last_time
        """, (file_id, first, last, full_text))
    with _CACHE_LOCK:
        ON_DEMAND_CACHE.pop(file_id, None)


def _same_source(path: Path, before) -> bool:
    try:
        now = path.lstat()
    except OSError:
        return False
    return (os.path.samestat(before, now) and now.st_size == before.st_size
            and now.st_mtime_ns == before.st_mtime_ns and now.st_ctime_ns == before.st_ctime_ns)


def _archive_verified_sqlite(source: Path, original, pkt: Path, txt: str, db_filename: str) -> int:
    # Preserve the SQLite bytes too. PKT alone loses SQLite metadata.
    dest = source.with_name(source.name + ".zip")
    with tempfile.TemporaryDirectory(dir=source.parent) as staging:
        archive = Path(staging) / "verified.tmp"
        members = {source.name + ".original": source, source.stem + ".pkt": pkt}
        with archive.open("wb") as out:
            with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for name, path in members.items():
                    zf.write(path, name)
            out.flush()
            os.fsync(out.fileno())
        with zipfile.ZipFile(archive) as zf:
            for name, path in members.items():
                with path.open("rb") as src, zf.open(name) as saved:
                    while True:
                        chunk = src.read(1024 * 1024)
                        if chunk != saved.read(1024 * 1024):
                            raise HTTPException(409, "Archive verification failed. Source retained.")
                        if not chunk:
                            break
        if _has_sidecars(source) or not _same_source(source, original):
            raise HTTPException(409, "Source changed during conversion. Retry after capture stops.")
        # Publish without overwriting another archive. Unsupported filesystems keep the source.
        try:
            os.link(archive, dest)
        except OSError:
            return index_txt_to_db(txt, db_filename)
        try:
            if os.name == "posix":
                directory = os.open(source.parent, os.O_RDONLY)
                try:
                    os.fsync(directory)
                finally:
                    os.close(directory)
            archived = dest.stat()
            count = index_txt_to_db(txt, db_filename + ".zip")
        except Exception:
            if dest.exists() and dest.samefile(archive):
                dest.unlink()
            raise
        # Reject incomplete decodes or a concurrent writer before removing a standalone original.
        with closing(sqlite3.connect(source.as_uri() + "?mode=rw", uri=True, timeout=0)) as db:
            db.execute("BEGIN EXCLUSIVE")
            expected = db.execute("SELECT COUNT(*) FROM packets").fetchone()[0]
            if os.name == "nt":
                db.close()  # Windows will refuse unlink if any other SQLite handle is open.
            if (count and count == expected and not _has_sidecars(source)
                    and _same_source(source, original) and _same_source(dest, archived)):
                source.unlink()
                _remove_stale_rows(db_filename, set())
        return count


def index_sqlite_to_db(sqlite_path: str, db_filename: str) -> int:
    if is_raw_binary_sqlite(sqlite_path):
        cfg = load_config()
        source = Path(sqlite_path).absolute()
        standalone = (" -> " not in db_filename and db_filename.lower().endswith(SQLITE_EXTS)
                      and source == Path(within_root(cfg["sniffs_dir"], db_filename)))
        archive = (standalone and cfg.get("auto_delete_verified") is True
                   and not _has_sidecars(source) and not Path(sqlite_path + ".zip").exists())
        original = source.lstat()
        os.makedirs(cfg["temp_dir"], exist_ok=True)
        with tempfile.TemporaryDirectory(dir=cfg["temp_dir"], prefix="conv_") as work:
            pkt = Path(work) / (source.stem + ".pkt")
            convert_raw_sqlite_to_pkt(sqlite_path, str(pkt))
            # WPP renames its input, so keep a separate copy for verification.
            if archive:
                (Path(work) / "decode").mkdir()
                inp = shutil.copyfile(pkt, Path(work) / "decode" / pkt.name)
            else:
                inp = pkt
            txt = run_wpp_decodifier(str(inp), db_filename, cfg["wpp_path"], strict=archive)
            if standalone:
                require_closed_sqlite(source)
                if not _same_source(source, original):
                    raise HTTPException(409, "Capture changed during conversion. Please retry.")
            if archive and original.st_size + pkt.stat().st_size <= MAX_EXPANDED and is_valid_wpp_txt(txt):
                return _archive_verified_sqlite(source, original, pkt, txt, db_filename)
            return index_txt_to_db(txt, db_filename)

    version = detect_expansion_and_patch(f"{db_filename} {sqlite_build_hint(sqlite_path)}")
    return _index_packets(db_filename, version, _sqlite_packets(sqlite_path))


def _sqlite_packets(path, ignored=IGNORED_OPCODES):
    for number, direction, opcode, ophex, timestamp, payload in iter_sqlite_sniff_rows(path):
        if opcode not in ignored:
            yield {"id": number, "packet_number": number, "direction": direction, "opcode": opcode,
                   "opcode_hex": ophex, "timestamp": timestamp, "payload": payload}


def index_txt_to_db(txt_path: str, db_filename: str) -> int:
    version = detect_expansion_from_header(txt_path, db_filename)
    return _index_packets(db_filename, version, iter_packets_from_txt(txt_path))


def _index_packets(filename, version, packets):
    cfg = load_config()
    root = cfg["sniffs_dir"]
    full_text = cfg.get("full_text_index") is True
    if full_text and not full_text_available():
        raise HTTPException(422, "This SQLite installation lacks FTS5 trigram support.")
    source = Path(within_root(root, filename.partition(" -> ")[0])) if root else None
    before = source.stat() if source else None
    counts, entities = {}, set()
    total, first, last = 0, "", ""

    with closing(get_db()) as conn:
        if full_text:
            # Stage on disk without holding a write lock on the shared library during decoding.
            conn.execute("PRAGMA temp_store=FILE")
            conn.execute("CREATE TEMP TABLE staged_packets(direction, opcode, opcode_hex, payload)")
        for packet in packets:
            key = (packet["direction"], packet["opcode"], packet["opcode_hex"])
            counts[key] = counts.get(key, 0) + 1
            if total == 0:
                first = packet["timestamp"]
            last = packet["timestamp"]
            payload = packet["payload"]
            if version[0] == "all" and "Build:" in payload:
                version = detect_expansion_and_patch(payload[:200])
            for kind, value in ENTITY_REGEX.findall(payload):
                # Searches look up identifiers without leading zeros.
                entities.add(f"{kind}:{value.lstrip('0') or '0'}")
            if full_text:
                conn.execute("INSERT INTO staged_packets VALUES (?, ?, ?, ?)", (*key, payload))
            total += 1
        conn.commit()
        if total:
            _commit_parsed_data(conn, filename, version, counts, entities, first, last, full_text, source, before)
    return total


def archive_member_name(path: str, work_dir: str) -> str:
    relative = Path(path).resolve().relative_to(Path(work_dir).resolve())
    if relative.parts[0] == "step_0":
        relative = relative.relative_to("step_0")
    return relative.as_posix()


def choose_archive_member(files: list, work_dir: str, inner_name: str | None) -> str:
    matches = [p for p in files if not inner_name or archive_member_name(p, work_dir) == inner_name]
    if not matches and inner_name and "/" not in inner_name:
        # Legacy indexes stored basenames. Only unambiguous ones are safe to reopen.
        matches = [p for p in files if os.path.basename(p) == inner_name]
    if len(matches) != 1:
        raise HTTPException(409, "Archive member missing or ambiguous. Reindex this capture.")
    return matches[0]


def _remove_stale_rows(rel_path: str, keep: set[str]):
    prefix = rel_path + " -> "
    with DB_WRITE_LOCK, closing(get_db()) as conn, conn:
        rows = conn.execute("SELECT id, filename FROM sniff_files WHERE filename=? OR substr(filename,1,?)=?",
                            (rel_path, len(prefix), prefix))
        for row in rows.fetchall():
            if row["filename"] not in keep:
                for table in ("file_opcodes", "file_entities"):
                    conn.execute(f"DELETE FROM {table} WHERE file_id=?", (row["id"],))
                conn.execute("DELETE FROM sniff_files WHERE id=?", (row["id"],))


def extract_sniffs_from_archive(archive_path: str, work_dir: str) -> list:
    res = []
    for fp in extract_all_nested(archive_path, work_dir):
        lf = fp.lower()
        if lf.endswith(RAW_SNIFF_EXTS) or (lf.endswith(".txt") and is_valid_wpp_txt(fp)) or (lf.endswith(SQLITE_EXTS) and is_valid_sqlite_sniff(fp)):
            res.append(fp)
    return res


def _decode_binary(source, name, wpp_path, work, force_no_timeout=False):
    # Both the converter and WPP write or rename files beside their input.
    # Use a separate workspace so generated names can never shadow sibling captures.
    extension = os.path.splitext(source)[1].lower()
    if extension == ".awps":
        pkt = os.path.join(work, "input.pkt")
        if not convert_awps_to_pkt(source, pkt, name):
            raise HTTPException(422, "AWPS conversion produced no packets.")
    else:
        pkt = os.path.join(work, "input" + extension)
        shutil.copyfile(source, pkt)
    return run_wpp_decodifier(pkt, name, wpp_path, force_no_timeout=force_no_timeout)


def _raw_process_single_entry(rel_path: str, wpp_path: str, sniffs_dir: str, temp_dir: str, force_no_timeout: bool = False) -> int:
    src_file = within_root(sniffs_dir, rel_path)
    if " -> " in rel_path:
        raise HTTPException(400, "Capture names cannot contain the archive separator.")
    if not os.path.isfile(src_file):
        raise HTTPException(status_code=404, detail=f"Archivo {rel_path} no encontrado.")
    os.makedirs(temp_dir, exist_ok=True)
    work_dir = tempfile.mkdtemp(dir=temp_dir, prefix="idx_")
    total = 0
    is_single_call = not PARSE_PROGRESS["active"]
    if is_single_call:
        PARSE_PROGRESS.update({"active": True, "current": 1, "total": 1, "sub_pct": 0.05, "current_file": rel_path, "packets": 0})
    try:
        (Path(work_dir) / ".wpp-index-owner").write_text(str(os.getpid()), encoding="ascii")
        if rel_path.lower().endswith(ARCHIVE_EXTS):
            indexed = set()
            extracted = extract_sniffs_from_archive(src_file, work_dir)
            if len(extracted) > 1:
                PARSE_PROGRESS["total"] += (len(extracted) - 1)
            for idx_in, item in enumerate(extracted):
                if idx_in > 0:
                    PARSE_PROGRESS["current"] += 1
                db_name = rel_path if len(extracted) == 1 else f"{rel_path} -> {archive_member_name(item, work_dir)}"
                indexed.add(db_name)
                if item.lower().endswith(SQLITE_EXTS): pkts = index_sqlite_to_db(item, db_name)
                elif item.lower().endswith(".txt"): pkts = index_txt_to_db(item, db_name)
                else:
                    PARSE_PROGRESS["sub_pct"] = 0.25
                    LAST_PROCESSED_FORMAT.setdefault(rel_path, os.path.splitext(item)[1].lstrip(".").upper() or "PKT")
                    with tempfile.TemporaryDirectory(dir=work_dir) as decode_dir:
                        target = decoded_cache.locate(src_file, db_name, wpp_path)
                        txt = _decode_binary(item, db_name, wpp_path, decode_dir, force_no_timeout)
                        decoded_cache.save(target, txt)
                        PARSE_PROGRESS["sub_pct"] = 0.50
                        pkts = index_txt_to_db(txt, db_name)
                total += pkts
            if total:
                _remove_stale_rows(rel_path, indexed)
        elif rel_path.lower().endswith(SQLITE_EXTS):
            LAST_PROCESSED_FORMAT[rel_path] = "SQLITE"
            total += index_sqlite_to_db(src_file, rel_path)
        elif rel_path.lower().endswith(".txt"):
            total += index_txt_to_db(src_file, rel_path)
        else:
            PARSE_PROGRESS["sub_pct"] = 0.25
            target = decoded_cache.locate(src_file, rel_path, wpp_path)
            txt = _decode_binary(src_file, rel_path, wpp_path, work_dir, force_no_timeout)
            decoded_cache.save(target, txt)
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

def _iter_source(src_path, inner_name, db_filename, cfg):
    ignored = IGNORED_OPCODES - MOVEMENT_OPCODES
    if src_path.lower().endswith(".txt"):
        yield from iter_packets_from_txt(src_path, ignored)
        return
    target = decoded_cache.locate(src_path, db_filename, cfg["wpp_path"])
    if decoded_cache.is_saved(target):
        try:
            yield from iter_packets_from_txt(str(target), ignored)
        except (EOFError, zlib.error, gzip.BadGzipFile):
            target.unlink(missing_ok=True)
            raise HTTPException(409, "The saved copy of this capture was damaged. Please retry.")
        return
    os.makedirs(cfg["temp_dir"], exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="view_", dir=cfg["temp_dir"]) as work:
        if src_path.lower().endswith(ARCHIVE_EXTS):
            files = extract_sniffs_from_archive(src_path, work)
            src_path = choose_archive_member(files, work, inner_name)
        if src_path.lower().endswith(".txt"):
            yield from iter_packets_from_txt(src_path, ignored)
            return
        if src_path.lower().endswith(SQLITE_EXTS):
            if not is_raw_binary_sqlite(src_path):
                yield from _sqlite_packets(src_path, ignored)
                return
            temp_pkt = os.path.join(work, "input.pkt")
            convert_raw_sqlite_to_pkt(src_path, temp_pkt)
            txt = run_wpp_decodifier(temp_pkt, db_filename, cfg["wpp_path"])
        else:
            txt = _decode_binary(src_path, db_filename, cfg["wpp_path"], work)
        decoded_cache.save(target, txt)
        yield from iter_packets_from_txt(txt, ignored)


def iter_packets_on_demand(file_id: int, include_movement: bool = False):
    """Yield the packets of a capture, leaving out creature movement unless requested."""
    with closing(_iter_all_on_demand(file_id)) as packets:
        for packet in packets:
            if include_movement or packet["opcode"] not in MOVEMENT_OPCODES:
                yield packet


def _iter_all_on_demand(file_id: int):
    with closing(get_db()) as conn:
        row = conn.execute("""
            SELECT filename, revision FROM sniff_files f
            LEFT JOIN index_metadata m ON m.file_id=f.id WHERE f.id=?
        """, (file_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Indexed capture not found.")
    cfg = load_config()
    name = row["filename"]
    archive, _, member = name.partition(" -> ")
    source = within_root(cfg["sniffs_dir"], archive)
    sqlite = archive.lower().endswith(SQLITE_EXTS)
    if sqlite:
        require_closed_sqlite(source)
    try:
        info = os.stat(source)
    except FileNotFoundError:
        raise HTTPException(404, "Capture source not found.")
    # The revision changes in the worker process. File timestamps alone miss re-decoding.
    key = (source, member, row["revision"], info.st_size, info.st_mtime_ns, info.st_ctime_ns)
    with _CACHE_LOCK:
        cached = ON_DEMAND_CACHE.get(file_id)
    if cached and cached[0] == key:
        for packet in cached[1]:
            yield packet.copy()
        if sqlite:
            require_closed_sqlite(source)
        if not _same_source(Path(source), info):
            raise HTTPException(409, "Capture changed while reading. Please retry.")
        return

    packets = []
    used = 0
    for packet in _iter_source(source, member, name, cfg):
        if packets is not None:
            used += sys.getsizeof(packet) + sum(map(sys.getsizeof, packet.values())) + 16
            if used <= _CACHE_BYTES:
                packets.append(packet.copy())
            else:
                packets = None
        yield packet
    if sqlite:
        require_closed_sqlite(source)
    if not _same_source(Path(source), info):
        raise HTTPException(409, "Capture changed while reading. Please retry.")
    if packets:
        with _CACHE_LOCK:
            ON_DEMAND_CACHE.pop(file_id, None)
            for old_id in tuple(ON_DEMAND_CACHE):
                if (len(ON_DEMAND_CACHE) < 3
                        and sum(v[2] for v in tuple(ON_DEMAND_CACHE.values())) + used <= _CACHE_BYTES):
                    break
                ON_DEMAND_CACHE.pop(old_id, None)
            ON_DEMAND_CACHE[file_id] = (key, packets, used)


def load_packets_list_on_demand(file_id: int) -> list:
    return list(iter_packets_on_demand(file_id))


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
        prefix = rel_path + " -> "
        with closing(get_db()) as conn:
            row = conn.execute("""
                SELECT first_time, last_time FROM index_metadata m JOIN sniff_files f ON f.id=m.file_id
                WHERE filename=? OR substr(filename, 1, ?)=? LIMIT 1
            """, (rel_path, len(prefix), prefix)).fetchone()
        if not row:
            return "N/D"
        t_first, t_last = row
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
    src_check = within_root(sniffs_dir, rel_path)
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
                    {"name": "⚠️ Razón", "value": reason[:1500], "inline": False},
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

# === AUTO-CACHE GAMEOBJECTS AL IMPORTAR SNIFFS ===
_orig_commit_parsed_data = _commit_parsed_data

def _commit_parsed_data(conn, db_filename, version, counts, entities, first, last, full_text, source, before):
    file_id = _orig_commit_parsed_data(conn, db_filename, version, counts, entities, first, last, full_text, source, before)
    if file_id:
        import threading
        def _bg_cache_new_file(fid: int):
            try:
                from routers.gameobjects_routes import _extract_file_gameobjects, _save_to_cache
                exp_d, items = _extract_file_gameobjects(fid, 180000)
                _save_to_cache(fid, exp_d, items)
            except Exception:
                pass
        threading.Thread(target=_bg_cache_new_file, args=(int(file_id),), daemon=True).start()
    return file_id
