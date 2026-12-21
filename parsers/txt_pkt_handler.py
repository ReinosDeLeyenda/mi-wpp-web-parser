import subprocess
import re
import os
from fastapi import HTTPException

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

def _is_raw_hexdump(txt_path: str) -> bool:
    try:
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            sample = "".join(f.readline() for _ in range(30))
        return "| 00 01 02 03 04 05 06 07" in sample
    except Exception:
        return False

def is_valid_wpp_txt(txt_path: str) -> bool:
    try:
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            for _ in range(120):
                line = f.readline()
                if not line:
                    break
                if HEADER_REGEX.match(line):
                    return True
    except Exception:
        pass
    return False

def run_wpp_decodifier(pkt_path: str, db_filename: str, wpp_path: str) -> str:
    if not wpp_path or not os.path.isfile(wpp_path):
        raise HTTPException(status_code=400, detail=f"WowPacketParser.exe no encontrado en: {wpp_path}")
    expected_txt = f"{os.path.splitext(pkt_path)[0]}_parsed.txt"
    res = subprocess.run([wpp_path, pkt_path], capture_output=True, text=True, encoding="utf-8", errors="replace")
    out_log = (res.stdout or "") + (res.stderr or "")

    # Si el archivo .pkt esta vacio (0 paquetes), crear un .txt vacio valido para registrarlo con 0 pkts sin error
    if "No packets parsed" in out_log:
        with open(expected_txt, "w", encoding="utf-8") as f:
            f.write(f"# Empty sniff: {os.path.basename(pkt_path)}\n")
        return expected_txt

    if not os.path.isfile(expected_txt) or _is_raw_hexdump(expected_txt):
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", db_filename)
        build_try = m.group(1) if m else ""
        if build_try.isdigit() and 12340 < int(build_try) <= 13500:
            build_try = "12340"
        if build_try:
            if os.path.isfile(expected_txt):
                os.remove(expected_txt)
            subprocess.run([wpp_path, f"--ClientBuild={build_try}", pkt_path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if (not os.path.isfile(expected_txt) or _is_raw_hexdump(expected_txt)) and ("V3" in db_filename.upper() or "WOW_3_" in db_filename.upper()):
            if os.path.isfile(expected_txt):
                os.remove(expected_txt)
            subprocess.run([wpp_path, "--ClientBuild=12340", pkt_path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    if not os.path.isfile(expected_txt):
        raise HTTPException(status_code=500, detail=f"WPP no pudo decodificar {os.path.basename(pkt_path)}")
    return expected_txt

def read_packets_from_txt(txt_path: str) -> list:
    packets_list, cur, lines = [], None, []
    with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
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
    return packets_list


