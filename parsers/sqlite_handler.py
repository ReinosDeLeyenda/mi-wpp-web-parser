from datetime import datetime
from contextlib import closing
from pathlib import Path
from fastapi import HTTPException
import sqlite3
import struct
import zlib
import re
import os

MAX_PAYLOAD = 32 * 1024 * 1024


def _open_capture(path):
    conn = sqlite3.connect(Path(path).absolute().as_uri() + "?mode=ro", uri=True)
    conn.execute("PRAGMA trusted_schema=OFF")
    if hasattr(conn, "setlimit"):
        conn.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, MAX_PAYLOAD + 4096)
    return conn


def is_valid_sqlite_sniff(db_path: str) -> bool:
    try:
        with closing(_open_capture(db_path)) as conn:
            tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            return bool(tables & {"packets", "packet_index", "sniff_data", "packet"})
    except Exception:
        return False

def is_raw_binary_sqlite(db_path: str) -> bool:
    try:
        with closing(_open_capture(db_path)) as conn:
            tables = {r[0].lower() for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            if "header" in tables and "packets" in tables:
                cols = {r[1].lower() for r in conn.execute("PRAGMA table_info(packets)").fetchall()}
                return {"direction", "opcode", "data"}.issubset(cols)
    except Exception:
        pass
    return False

def convert_raw_sqlite_to_pkt(db_path: str, out_pkt_path: str) -> str:
    with closing(_open_capture(db_path)) as conn:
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
            for ts, direction, opcode, data in conn.execute("SELECT timestamp, direction, opcode, data FROM packets ORDER BY id ASC"):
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
    with closing(_open_capture(path)) as conn:
        if conn.execute("SELECT 1 FROM pragma_table_info('sniff_files') WHERE lower(name)='patch'").fetchone():
            row = conn.execute("SELECT patch FROM sniff_files LIMIT 1").fetchone()
            if row and row[0]:
                return f"{row[0]}.0"
    return ""


def iter_sqlite_sniff_rows(db_path: str):
    with closing(_open_capture(db_path)) as conn:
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
            field(("payload", "payload_z", "data", "text", "body"), "''"),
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
        for number, ts, raw, opcode, ophex, direction in conn.execute(
                f"SELECT {', '.join(fields)} FROM {table} p{join}"):
            yield (int(number or 0), str(direction or "ServerToClient"), str(opcode or "UNKNOWN"),
                   str(ophex or "0x0000"), str(ts or ""), _decode_payload(raw))
