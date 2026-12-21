from datetime import datetime
import sqlite3
import struct
import zlib
import re
import os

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
            try: payload = zlib.decompress(raw_pay).decode("utf-8", errors="replace")
            except Exception: payload = raw_pay.decode("utf-8", errors="replace")
        else:
            payload = str(raw_pay or "")
        if not build_hint and "Build:" in payload:
            build_hint = payload[:200]
        rows_out.append((int(r["pnum"] or 0), direction, opcode, opcode_hex, str(r["pts"] or ""), payload))
    conn.close()
    return rows_out, build_hint
