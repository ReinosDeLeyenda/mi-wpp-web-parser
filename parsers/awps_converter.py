from itertools import chain
import os
import re
import struct

from fastapi import HTTPException

MAX_AWPS_LINE = 32 * 1024**2

def _extract_build_from_hint(hint: str) -> int:
    m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", hint or "")
    return int(m.group(1)) if m else 35662

def awps_records(awps_path: str):
    with open(awps_path, "r", encoding="utf-8", errors="ignore") as f:
        while line := f.readline(MAX_AWPS_LINE + 1):
            if len(line) > MAX_AWPS_LINE:
                raise HTTPException(413, "AWPS record exceeds the size limit.")
            line = line.strip()
            if not line or "OpcodeValue:" not in line or "Packet:" not in line:
                continue
            parts = {}
            if line.count(";") > 256:
                raise HTTPException(422, "Too many fields in an AWPS record.")
            for seg in line.split(";"):
                if ":" in seg:
                    k, v = seg.split(":", 1)
                    parts[k.strip()] = v.strip()

            op_val_str = parts.get("OpcodeValue", "")
            pkt_hex = parts.get("Packet", "")
            if not op_val_str.isdecimal() or len(op_val_str) > 10 or int(op_val_str) > 0xffffffff:
                continue

            op_val = int(op_val_str)
            op_type = parts.get("OpcodeType", "")
            direction = b"CMSG" if ("Client" in op_type or "CMSG" in op_type) else b"SMSG"

            time_raw = parts.get("Time", "0").replace(",", ".").split(".")[0]
            if len(time_raw) > 13:
                raise HTTPException(422, "Invalid AWPS timestamp.")
            ts_ms = int(time_raw) if time_raw.isdecimal() else 0
            if (ts_ms // 1000 if ts_ms > 10**11 else ts_ms) > 0xffffffff:
                raise HTTPException(422, "AWPS timestamp outside the PKT range.")
            try:
                payload = bytes.fromhex(pkt_hex) if pkt_hex else b""
            except Exception:
                continue

            full_data = struct.pack("<I", op_val) + payload
            yield direction, ts_ms, full_data


def convert_awps_to_pkt(awps_path: str, out_pkt_path: str, build_hint: str = "") -> str:
    build = _extract_build_from_hint(f"{build_hint} {os.path.basename(awps_path)}")
    records = awps_records(awps_path)
    first = next(records, None)
    if not first:
        return ""
    first_ts_sec = first[1] // 1000 if first[1] > 10**11 else first[1]

    # Cabecera PKT 3.1 (66 bytes)
    # 3s: 'PKT', H: 0x0301, B: snifferId(12), I: build, 4s: locale, 40s: sessionKey, I: startTime, I: startTickCount, I: optionalDataLen(0)
    header = struct.pack(
        "<3sHB I 4s 40s I I I",
        b"PKT",
        0x0301,
        12,
        build,
        b"enUS",
        b"\x00" * 40,
        first_ts_sec,
        0,
        0,
    )

    with open(out_pkt_path, "wb") as out:
        out.write(header)
        for direction, ts_ms, full_data in chain([first], records):
            # Registro PKT 3.1: 4s direction, I connectionIndex(0), I tickCount(ms), I optionalDataSize(0), I dataSize
            rec_hdr = struct.pack("<4s I I I I", direction, 0, ts_ms & 0xFFFFFFFF, 0, len(full_data))
            out.write(rec_hdr)
            out.write(full_data)

    return out_pkt_path
