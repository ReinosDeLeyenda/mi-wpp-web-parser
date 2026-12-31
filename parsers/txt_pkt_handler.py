from routers.corrupt_repair import register_corrupt_sniff
import gzip
import uuid
import subprocess
import re
import os
from fastapi import HTTPException
from database import get_db, DB_WRITE_LOCK
from parsers.versions import HEADER_CHARS, read_sniff_header

IGNORED_OPCODES = {
    "SMSG_ON_MONSTER_MOVE", "SMSG_MOVE_UPDATE", "CMSG_MOVE_HEARTBEAT",
    "CMSG_MOVE_SET_FACING", "CMSG_MOVE_START_FORWARD", "CMSG_MOVE_STOP",
    "CMSG_MOVE_START_TURN_LEFT", "CMSG_MOVE_START_TURN_RIGHT", "CMSG_MOVE_STOP_TURN",
    "SMSG_TIME_SYNC_REQUEST", "CMSG_TIME_SYNC_RESPONSE", "SMSG_WARDEN_DATA", "CMSG_WARDEN_DATA"
}

# Left out of the index because of their volume, but needed by the movement viewers.
MOVEMENT_OPCODES = frozenset({"SMSG_ON_MONSTER_MOVE"})

HEADER_PREFIXES = ("ServerToClient:", "ClientToServer:")
HEADER_REGEX = re.compile(
    r"^(ServerToClient|ClientToServer):\s+(\S+)\s+\((0x[0-9A-Fa-f]+)\).*?Time:\s+(\d[\d/:.\s]{0,63})\s+Number:\s+(\d{1,20})\b"
)
# The lookahead rejects most words before trying every alternative.
ENTITY_REGEX = re.compile(
    r"\b(?=[SEQIMACGLBPNZ])(Spell|Entry|Quest|Item|Map|Area|Creature|GameObject|LFGDungeon|Battleground|"
    r"PageText|NpcText|Gossip|Zone|Phase|Player|Achievement)(?:ID)?\b[:\s=]+(\d{1,20})\b",
    re.IGNORECASE
)
WPP_SUMMARY_REGEX = re.compile(
    r"Parsed\s+(\d+)\s+\([\d\.]+%\)\s+packets successfully,\s+(\d+)\s+\([\d\.]+%\)\s+with errors,\s+skipped\s+(\d+)\s+\([\d\.]+%\)\s+and without structure\s+(\d+)\s+\([\d\.]+%\)\s+\(total:\s+(\d+)\)"
)

def record_wpp_stat(db_filename: str, status: str, error_msg: str = "", out_log: str = ""):
    p_ok = p_err = skip = no_st = tot = 0
    m = WPP_SUMMARY_REGEX.search(out_log or "")
    if m:
        p_ok, p_err, skip, no_st, tot = map(int, m.groups())
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute(
                """INSERT INTO parse_stats (filename, status, error_msg, parsed_ok, parsed_err, skipped, no_struct, total_wpp, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                   ON CONFLICT(filename) DO UPDATE SET
                   status=excluded.status, error_msg=excluded.error_msg, parsed_ok=excluded.parsed_ok,
                   parsed_err=excluded.parsed_err, skipped=excluded.skipped, no_struct=excluded.no_struct,
                   total_wpp=excluded.total_wpp, updated_at=CURRENT_TIMESTAMP""",
                (db_filename, status, error_msg, p_ok, p_err, skip, no_st, tot)
            )
            conn.commit()
        finally:
            conn.close()

def _is_raw_hexdump(txt_path: str) -> bool:
    try:
        return any("| 00 01 02 03 04 05 06 07" in line for line in read_sniff_header(txt_path, 30))
    except Exception:
        return False

def is_valid_wpp_txt(txt_path: str) -> bool:
    try:
        return any(HEADER_REGEX.match(line) for line in read_sniff_header(txt_path, 120))
    except Exception:
        return False

def _run_wpp_safe(cmd, force_no_timeout: bool = False):
    pkt_f = cmd[-1]
    sz_mb = (os.path.getsize(pkt_f) / (1024 * 1024)) if os.path.isfile(pkt_f) else 0.0
    dyn_to = None if force_no_timeout else (420 if sz_mb > 300 else (300 if sz_mb > 50 else 180))
    wpp_cwd = os.path.dirname(os.path.abspath(cmd[0])) if cmd and cmd[0] else None
    return subprocess.run(cmd, cwd=wpp_cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=dyn_to)

def run_wpp_decodifier(pkt_path: str, db_filename: str, wpp_path: str, force_no_timeout: bool = False, *, strict: bool = False) -> str:
    if not wpp_path or not os.path.isfile(wpp_path):
        raise HTTPException(status_code=400, detail=f"WowPacketParser.exe no encontrado en: {wpp_path}")

    orig_ext = os.path.splitext(pkt_path)[1].lower() or ".pkt"
    m_b_name = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", db_filename)
    b_prefix = f"_{m_b_name.group(1)}" if m_b_name else ""
    safe_pkt = os.path.join(os.path.dirname(os.path.abspath(pkt_path)), f"sniff{b_prefix}_{uuid.uuid4().hex[:8]}{orig_ext}")
    if os.path.abspath(pkt_path) != safe_pkt:
        if os.path.isfile(safe_pkt):
            os.remove(safe_pkt)
        os.rename(pkt_path, safe_pkt)
        pkt_path = safe_pkt

    expected_txt = f"{os.path.splitext(pkt_path)[0]}_parsed.txt"
    res = _run_wpp_safe([wpp_path, "--DumpFormat=1", "--SQLOutputFlag=0", "--DBEnabled=false", "--StatsOutput=false", os.path.abspath(pkt_path)], force_no_timeout=force_no_timeout)
    exit_code = res.returncode
    out_log = (res.stdout or "") + "\n" + (res.stderr or "")

    if "No packets parsed" in out_log:
        with open(expected_txt, "w", encoding="utf-8") as f:
            f.write(f"# Empty sniff: {os.path.basename(pkt_path)}\n")
        record_wpp_stat(db_filename, "ok", "", out_log)
        return expected_txt

    if not os.path.isfile(expected_txt) or _is_raw_hexdump(expected_txt):
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", db_filename)
        build_try = m.group(1) if m else ""
        if build_try.isdigit() and 12340 < int(build_try) <= 13500:
            build_try = "12340"
        elif build_try.isdigit() and 5875 < int(build_try) < 8606 and ("V2" in db_filename.upper() or "WOW_2_" in db_filename.upper()):
            build_try = "8606"
        elif build_try.isdigit() and int(build_try) < 5875 and ("V1" in db_filename.upper() or "WOW_1_" in db_filename.upper()):
            build_try = "5875"
        elif build_try in ("19034", "19342") and "V6_0_" in db_filename.upper():
            build_try = "19033"

        if build_try:
            if os.path.isfile(expected_txt):
                os.remove(expected_txt)
            r2 = subprocess.run([wpp_path, "--DumpFormat=1", "--SQLOutputFlag=0", "--DBEnabled=false", "--StatsOutput=false", f"--ClientBuild={build_try}", os.path.abspath(pkt_path)], cwd=os.path.dirname(os.path.abspath(wpp_path)), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=180)
            exit_code = r2.returncode
            out_log = (r2.stdout or "") + "\n" + (r2.stderr or "")

        if not os.path.isfile(expected_txt) and build_try:
            r3 = subprocess.run([wpp_path, "--DumpFormat=1", "--SQLOutputFlag=0", "--DBEnabled=false", "--StatsOutput=false", "--SniffType=Bin", f"--ClientBuild={build_try}", os.path.abspath(pkt_path)], cwd=os.path.dirname(os.path.abspath(wpp_path)), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=180)
            exit_code = r3.returncode
            out_log = (r3.stdout or "") + "\n" + (r3.stderr or "")

    if "SniffFile.cs" in out_log and not os.path.isfile(expected_txt):
        register_corrupt_sniff(db_filename, "PKT truncado en SniffFile.cs")
        raise HTTPException(status_code=422, detail="Archivo .pkt corrupto o truncado.")
    if not os.path.isfile(expected_txt):
        err_lines = [l.strip() for l in out_log.splitlines() if l.strip() and not l.startswith("Loading module")]
        raw_reason = " | ".join(err_lines[-2:]) if err_lines else "WPP no genero salida"
        reason = "Build NO Soportada." if "No files specified" in raw_reason else raw_reason
        record_wpp_stat(db_filename, "error", reason, out_log)
        raise HTTPException(status_code=500, detail=f"{os.path.basename(pkt_path)}: {reason}")

    summary = WPP_SUMMARY_REGEX.search(out_log)
    if strict and (exit_code != 0 or (summary and any(int(n) for n in summary.groups()[1:4]))):
        raise HTTPException(422, "Incomplete decoder result. Source retained.")
    record_wpp_stat(db_filename, "ok", "", out_log)
    return expected_txt

def iter_packets_from_txt(txt_path: str, ignored=IGNORED_OPCODES):
    cur, lines, length = None, [], 0
    max_chars = 32 * 1024 ** 2
    opener = gzip.open if str(txt_path).endswith(".gz") else open
    with opener(txt_path, "rt", encoding="utf-8-sig", errors="replace") as f:
        while line := f.readline(max_chars + 1):
            if len(line) > max_chars:
                raise HTTPException(413, "Decoded line exceeds the packet limit.")
            is_header = line.startswith(HEADER_PREFIXES) and len(line) <= HEADER_CHARS
            m = HEADER_REGEX.match(line) if is_header else None
            if m:
                length = 0
                if cur:
                    yield {**cur, "payload": "\n".join(lines).strip()}
                pdir, pop, phex, pts, pnum = m.groups()
                if pop in ignored:
                    cur, lines = None, []
                else:
                    cur, lines = {"id": int(pnum), "packet_number": int(pnum), "direction": pdir, "opcode": pop, "opcode_hex": phex, "timestamp": pts.strip()}, []
            elif cur is not None:
                if length <= max_chars:
                    length += len(line)
                    if length > max_chars:
                        lines.append(f"... [Truncado: el paquete supera el límite de {max_chars // (1024 * 1024)} MB] ...")
                    else:
                        lines.append(line.rstrip())
        if cur:
            yield {**cur, "payload": "\n".join(lines).strip()}
