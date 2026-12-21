import json
import re
import os

def load_wow_versions():
    with open("wow_versions.json", "r", encoding="utf-8-sig") as f:
        return json.load(f)

_VER_DATA = load_wow_versions()
BUILD_PATCH_RANGES = _VER_DATA["build_patch_ranges"]
EXP_PREFIX_MAP = _VER_DATA["exp_prefix_map"]

def map_build_info(build: int) -> tuple[str, str]:
    for max_b, exp, patch in BUILD_PATCH_RANGES:
        if build <= max_b:
            return exp, patch
    return "midnight", "12.0"

def detect_expansion_and_patch(text: str) -> tuple[str, str]:
    m_ver = re.search(r"\b(1[0-2]|[1-9])\.(\d{1,2})\.\d+\b", text)
    if m_ver:
        return EXP_PREFIX_MAP.get(m_ver.group(1), "all"), f"{m_ver.group(1)}.{m_ver.group(2)}"
    m_paren = re.search(r"\((\d{4,6})\)", text)
    if m_paren:
        return map_build_info(int(m_paren.group(1)))
    m_build = re.search(r"(?:build|version)[:\s=]+(?:[\d\.]+[\s\._-]+)?(\d{4,6})\b", text, re.IGNORECASE)
    if m_build:
        return map_build_info(int(m_build.group(1)))
    m_file = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", text)
    if m_file and 3000 <= int(m_file.group(1)) <= 99999:
        return map_build_info(int(m_file.group(1)))
    return "all", ""

def detect_expansion_from_header(txt_path: str, rel_name: str = "") -> tuple[str, str]:
    exp, patch = detect_expansion_and_patch(rel_name or os.path.basename(txt_path))
    if exp != "all":
        return exp, patch
    try:
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            return detect_expansion_and_patch("".join(f.readline() for _ in range(50)))
    except Exception:
        return "all", ""
