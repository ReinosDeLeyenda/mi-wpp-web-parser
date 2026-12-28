from datetime import datetime
from contextlib import closing, contextmanager
from pathlib import Path
from fastapi import HTTPException
import sqlite3
import struct
import zlib
import re
import os

MAX_PAYLOAD = 32 * 1024 * 1024
SQLITE_EXTS = (".db", ".sqlite", ".sqlite3")
SIDECARS = ("-wal", "-shm", "-journal")
SIDECAR_HINT = "SQLite sidecar found. Close the capture tool, then export a complete SQLite backup and retry."


def sidecar_owner(name):
    for suffix in SIDECARS:
        if name.casefold().endswith(suffix) and name[:-len(suffix)].casefold().endswith(SQLITE_EXTS):
            return name[:-len(suffix)]
    return None


def has_sqlite_sidecars(path):
    for suffix in SIDECARS:
        try:
            os.lstat(str(path) + suffix)
        except FileNotFoundError:
            continue
        except OSError:
            return True
        return True
    return False


def require_closed_sqlite(path):
    if has_sqlite_sidecars(path):
        raise HTTPException(409, SIDECAR_HINT)
    try:
        if os.path.islink(path) or os.stat(path).st_nlink > 1:
            raise HTTPException(409, "Linked SQLite files can hide active writes. Export a complete backup first.")
    except FileNotFoundError:
        raise HTTPException(404, "Capture source not found.")


@contextmanager
def open_capture(path):
    require_closed_sqlite(path)
    # Only read closed snapshots. Ordinary read-only mode can create fresh WAL sidecars.
    uri = Path(path).absolute().as_uri() + "?mode=ro&immutable=1"
    with closing(sqlite3.connect(uri, uri=True)) as conn:
        conn.execute("PRAGMA trusted_schema=OFF")
        if hasattr(conn, "setlimit"):
            conn.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, MAX_PAYLOAD + 4096)
        yield conn


def _bounded_payload(column):
    # Python 3.10 has no Connection.setlimit. Check the byte length inside SQLite.
    large = f"length(CAST({column} AS BLOB)) > :max_bytes"
    return f"CASE WHEN {large} THEN NULL ELSE {column} END, {large}"


def is_valid_sqlite_sniff(db_path: str) -> bool:
    try:
        with open_capture(db_path) as conn:
            tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            return bool(tables & {"packets", "packet_index", "sniff_data", "packet"})
    except sqlite3.Error:
        return False

def is_raw_binary_sqlite(db_path: str) -> bool:
    try:
        with open_capture(db_path) as conn:
            tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            if "header" in tables and "packets" in tables:
                cols = {r[1].lower() for r in conn.execute("PRAGMA table_info(packets)").fetchall()}
                return {"direction", "opcode", "data"}.issubset(cols)
    except sqlite3.Error:
        pass
    return False

def convert_raw_sqlite_to_pkt(db_path: str, out_pkt_path: str) -> str:
    with open_capture(db_path) as conn:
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

        first_row = conn.execute("SELECT timestamp FROM packets ORDER BY id ASC LIMIT 1").fetchone()
        start_unix = 0
        if first_row and first_row[0]:
            try:
                start_unix = int(datetime.fromisoformat(str(first_row[0]).replace("Z", "")).timestamp())
            except Exception:
                pass

        header_bytes = struct.pack("<3sHcI4s40sIII", b"PKT", 0x0301, b"S", build, b"enUS", b"\x00" * 40, start_unix, 0, 0)
        os.makedirs(os.path.dirname(os.path.abspath(out_pkt_path)), exist_ok=True)
        with open(out_pkt_path, "wb") as f_out:
            f_out.write(header_bytes)
            query = f"SELECT timestamp, direction, opcode, {_bounded_payload('data')} FROM packets ORDER BY id ASC"
            for ts, direction, opcode, data, large in conn.execute(query, {"max_bytes": MAX_PAYLOAD}):
                if large:
                    raise HTTPException(413, "SQLite packet exceeds the size limit.")
                if data is None:
                    continue
                raw_bytes = bytes(data) if isinstance(data, (bytes, memoryview)) else str(data).encode("latin1")
                dir_magic = b"SMSG" if int(direction or 0) == 1 else b"CMSG"
                tick_ms = 0
                if ts and start_unix:
                    try:
                        tick_ms = max(0, int((datetime.fromisoformat(str(ts).replace("Z", "")).timestamp() - start_unix) * 1000))
                    except Exception:
                        pass
                f_out.write(struct.pack("<4sIIIII", dir_magic, 0, tick_ms, 0, len(raw_bytes) + 4, int(opcode or 0)))
                f_out.write(raw_bytes)
    return out_pkt_path

def _decode_payload(raw):
    if not isinstance(raw, bytes):
        return str(raw or "")
    try:
        decoder = zlib.decompressobj()
        payload = decoder.decompress(raw, MAX_PAYLOAD + 1)
        if len(payload) > MAX_PAYLOAD:
            raise HTTPException(413, "SQLite packet exceeds the decompression limit.")
        if decoder.eof:
            raw = payload
    except zlib.error:
        # Uncompressed payloads may also be stored as BLOBs.
        pass
    return raw.decode("utf-8", errors="replace")


def sqlite_build_hint(path):
    with open_capture(path) as conn:
        if conn.execute("SELECT 1 FROM pragma_table_info('sniff_files') WHERE lower(name)='patch'").fetchone():
            row = conn.execute("SELECT patch FROM sniff_files LIMIT 1").fetchone()
            if row and row[0]:
                return f"{row[0]}.0"
    return ""


def iter_sqlite_sniff_rows(db_path: str):
    with open_capture(db_path) as conn:
        conn.row_factory = sqlite3.Row
        tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        table = next((t for t in ("packets", "packet", "sniff_data", "packet_index") if t in tables), None)
        if not table:
            return
        cols = {r[1].lower() for r in conn.execute(f"PRAGMA table_info({table})")}

        def field(names, fallback):
            return next((f'p."{name}"' for name in names if name in cols), fallback)

        fields = [
            field(("packet_number", "number", "id"), "p.rowid"),
            field(("timestamp", "time", "date"), "''"),
            _bounded_payload(field(("payload", "payload_z", "data", "text", "body"), "''")),
        ]
        join = ""
        if "opcodes" in tables and "opcode_id" in cols:
            join = " LEFT JOIN opcodes o ON p.opcode_id=o.id"
            fields.extend(("o.opcode", "o.opcode_hex", "o.direction"))
        else:
            fields.extend((
                field(("opcode", "name"), "NULL"),
                field(("opcode_hex", "hex", "id_hex"), "NULL"),
                field(("direction", "dir"), "NULL"),
            ))
        for number, ts, raw, large, opcode, ophex, direction in conn.execute(
                f"SELECT {', '.join(fields)} FROM {table} p{join}", {"max_bytes": MAX_PAYLOAD}):
            if large:
                raise HTTPException(413, "SQLite packet exceeds the size limit.")
            yield (int(number or 0), str(direction or "ServerToClient"), str(opcode or "UNKNOWN"),
                   str(ophex or "0x0000"), str(ts or ""), _decode_payload(raw))
