import json
import re
import os

def load_wow_versions():
    with open("wow_versions.json", "r", encoding="utf-8-sig") as f:
        return json.load(f)

_VER_DATA = load_wow_versions()
BUILD_PATCH_RANGES = _VER_DATA["build_patch_ranges"]
EXP_PREFIX_MAP = _VER_DATA["exp_prefix_map"]
_EXP_CODES = {name: f"V{number}" for number, name in EXP_PREFIX_MAP.items()}


def expansion_code(expansion: str, filename: str = "") -> str:
    """Translate an indexed expansion such as wotlk to V3. Unknown captures count as V3."""
    code = _EXP_CODES.get((expansion or "").lower())
    if code:
        return code
    m = re.search(r"\b(V(?:1[0-2]|[1-9]))\b", f"{expansion} {filename}", re.IGNORECASE)
    return m.group(1).upper() if m else "V3"

def map_build_info(build: int) -> tuple[str, str]:
    for max_b, exp, patch in BUILD_PATCH_RANGES:
        if build <= max_b:
            return exp, patch
    return "midnight", "12.0"

def detect_expansion_and_patch(text: str) -> tuple[str, str]:
    # 1. Version explicita X.Y.Z (ej. 3.3.5, 3.4.0, 4.4.0)
    m_ver = re.search(r"\b(1[0-2]|[1-9])\.(\d{1,2})\.\d+\b", text)
    if m_ver:
        return EXP_PREFIX_MAP.get(m_ver.group(1), "all"), f"{m_ver.group(1)}.{m_ver.group(2)}"

    # 1b. Subversion en nombre de carpeta estilo V3_4_0 o V1_14_2
    m_vsub = re.search(r"(?:^|[\\\/_])V(1[0-2]|[1-9])_(\d{1,2})_\d+", text, re.IGNORECASE)
    if m_vsub:
        return EXP_PREFIX_MAP.get(m_vsub.group(1), "all"), f"{m_vsub.group(1)}.{m_vsub.group(2)}"

    # 2. Carpeta o prefijo de expansion explicito (ej. V3\, V3_3_5a, wow_3_)
    m_folder = re.search(r"(?:^|[\\\/_])(?:V|wow_)(1[0-2]|[1-9])(?:[\\\/_]|$)", text, re.IGNORECASE)
    forced_exp = EXP_PREFIX_MAP.get(m_folder.group(1)) if m_folder else None

    # 3. Build entre parentesis (ej. (12340))
    m_paren = re.search(r"\((\d{4,6})\)", text)
    if m_paren:
        exp, patch = map_build_info(int(m_paren.group(1)))
        return (forced_exp or exp), patch

    # 4. Build tras palabra clave
    m_build = re.search(r"(?:build|version)[:\s=]+(?:\d[\d.]{0,31}[\s._-]+)?(\d{4,6})\b", text, re.IGNORECASE)
    if m_build:
        exp, patch = map_build_info(int(m_build.group(1)))
        return (forced_exp or exp), patch

    # 5. Primer numero de 4-6 digitos en la ruta/nombre
    m_file = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", text)
    if m_file and 3000 <= int(m_file.group(1)) <= 99999:
        exp, patch = map_build_info(int(m_file.group(1)))
        return (forced_exp or exp), patch

    if forced_exp:
        return forced_exp, ""
    return "all", ""

HEADER_CHARS = 128 * 1024


def read_sniff_header(txt_path: str, lines: int) -> list[str]:
    """Ignore oversized preambles. A partial line could truncate a build number."""
    remaining, header = HEADER_CHARS, []
    with open(txt_path, "r", encoding="utf-8-sig", errors="replace") as stream:
        for _ in range(lines):
            line = stream.readline(remaining + 1)
            if not line or len(line) > remaining:
                break
            header.append(line)
            remaining -= len(line)
    return header


def detect_expansion_from_header(txt_path: str, rel_name: str = "") -> tuple[str, str]:
    exp, patch = detect_expansion_and_patch(rel_name or os.path.basename(txt_path))
    if exp != "all":
        return exp, patch
    try:
        return detect_expansion_and_patch("".join(read_sniff_header(txt_path, 50)))
    except Exception:
        return "all", ""

