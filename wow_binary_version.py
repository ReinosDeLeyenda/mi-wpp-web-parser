import re
import struct
from pathlib import Path

EXPANSION_FOLDERS = {
    1: ("V1", "V1 - Classic"),
    2: ("V2", "V2 - The Burning Crusade"),
    3: ("V3", "V3 - Wrath of the Lich King"),
    4: ("V4", "V4 - Cataclysm"),
    5: ("V5", "V5 - Mists of Pandaria"),
    6: ("V6", "V6 - Warlords of Draenor"),
    7: ("V7", "V7 - Legion"),
    8: ("V8", "V8 - Battle for Azeroth"),
    9: ("V9", "V9 - Shadowlands"),
    10: ("V10", "V10 - Dragonflight"),
    11: ("V11", "V11 - The War Within"),
    12: ("V12", "V12 - Midnight"),
}

def detect_wow_binary_version(file_path: Path) -> dict:
    with open(file_path, 'rb') as _f:
        data = _f.read()
    major = minor = patch = build = 0

    # 1. Buscar firma VS_FIXEDFILEINFO (0xFEEF04BD) en recursos PE (funciona en Windows y Linux)
    sig = b"\xbd\x04\xef\xfe"
    pos = data.find(sig)
    while pos != -1 and pos + 52 <= len(data):
        struc_ver = struct.unpack_from("<I", data, pos + 4)[0]
        if struc_ver == 0x00010000:
            ms, ls = struct.unpack_from("<II", data, pos + 8)
            major = (ms >> 16) & 0xFFFF
            minor = ms & 0xFFFF
            patch = (ls >> 16) & 0xFFFF
            build = ls & 0xFFFF
            if 1 <= major <= 20 and build > 0:
                break
        pos = data.find(sig, pos + 4)

    # 2. Respaldo por cadenas ASCII / UTF-16LE internas si no habia recurso PE estandar
    if not (1 <= major <= 20 and build > 0):
        m = re.search(rb"(?:Version|Release|Build)[^\d]{1,20}(\d{1,2})\.(\d{1,2})\.(\d{1,2})[\.\s\(\)Build]*(\d{4,6})", data)
        if m:
            major, minor, patch, build = map(int, m.groups())

    if 1 <= major <= 20 and build > 0:
        code, folder_name = EXPANSION_FOLDERS.get(major, (f"V{major}", f"V{major} - Expansion {major}"))
        version_str = f"{major}.{minor}.{patch}.{build}"
    else:
        code, folder_name = "UNKNOWN", "WoW Binaries (Unknown Version)"
        version_str = "unknown"

    return {
        "major": major,
        "minor": minor,
        "patch": patch,
        "build": build,
        "version": version_str,
        "exp_code": code,
        "folder_name": folder_name,
    }
