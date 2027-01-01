from routers.library import library_change, library_busy
import json
import logging
import time
import psutil
from contextlib import closing
from functools import lru_cache
from fastapi import HTTPException, Request
from paths import within_root
import re
from routers.ram_utils import save_ram_samples
import statistics
import os, shutil, asyncio, threading
from fastapi import APIRouter, BackgroundTasks
from database import get_db, load_config
from parser_engine import SNIFF_EXTS, ARCHIVE_EXTS
from routers.ram_utils import get_process_ram_gb, record_and_summarize_ram, clear_ram_history, cleanup_orphan_temps
from routers.junk_cleaner import junk_router, is_non_sniff_junk, quarantine, CLEANUP_LOCK
from routers.corrupt_repair import repair_router

telemetry_router = APIRouter()
telemetry_router.include_router(junk_router)
telemetry_router.include_router(repair_router)

ACTIVE_BATCH_FILES = set()
ACTIVE_BATCH_LOCK = threading.Lock()
SHUTDOWN_FLAG = {"requested": False}

from fastapi import APIRouter
BUILD_OP_PROGRESS = {}
build_opcodes_router = APIRouter()

@lru_cache(maxsize=1)
def _decoder_signatures():
    """Decoder scripts are deployed with the application and change on restart."""
    guessed_by_build = {}
    ai_base = os.path.join("static", "ai_guess")
    if os.path.isdir(ai_base):
        for ver in os.listdir(ai_base):
            vp = os.path.join(ai_base, ver)
            if not os.path.isdir(vp):
                continue
            for bld in os.listdir(vp):
                bp = os.path.join(vp, bld)
                if not os.path.isdir(bp):
                    continue
                gset = guessed_by_build.setdefault(str(bld), set())
                for d in ("SMSG", "CMSG"):
                    dp = os.path.join(bp, d)
                    if os.path.isdir(dp):
                        for fn in os.listdir(dp):
                            if fn.endswith(".js"):
                                nm = fn[:-3].upper()
                                gset.add(nm)
                                if nm.startswith("OP_"):
                                    gset.add(nm[3:])
                                try:
                                    with open(os.path.join(dp, fn), "r", encoding="utf-8", errors="ignore") as jf:
                                        head = jf.read(600)
                                    for hx in re.findall(r"0x([0-9A-Fa-f]{1,4})", head):
                                        dec_v = int(hx, 16)
                                        gset.add(f"0X{hx.upper().zfill(4)}")
                                        gset.add(f"OP_{dec_v}")
                                        gset.add(str(dec_v))
                                    for opm in re.findall(r"\b([SC]MSG_[A-Z0-9_]+|OP_\d+)\b", head.upper()):
                                        gset.add(opm)
                                except Exception:
                                    pass

    return guessed_by_build



def _probe_binary_pkt_build(sdir: str, rel_entry: str) -> str:
    """Lee el nombre interno o la cabecera binaria PKT (.pkt, .zip, .7z, .rar) para obtener el Client Build real."""
    import struct, zipfile, subprocess, re
    outer = rel_entry.split(" -> ")[0].strip()
    inner = rel_entry.split(" -> ")[1].strip() if " -> " in rel_entry else ""
    full_path = os.path.join(sdir, outer)
    if not os.path.isfile(full_path):
        return ""
    header = b""
    low = outer.lower()
    try:
        if low.endswith(".pkt") and not inner:
            with open(full_path, "rb") as f:
                header = f.read(16)
        elif low.endswith(".zip"):
            with zipfile.ZipFile(full_path, "r") as zf:
                target = inner if inner in zf.namelist() else next((n for n in zf.namelist() if n.lower().endswith(".pkt")), "")
                if target:
                    m_in = re.search(r"(?:^|[^0-9])([1-9][0-9]{3,5})(?:[^0-9]|$)", target)
                    if m_in:
                        return m_in.group(1)
                    with zf.open(target) as zf_item:
                        header = zf_item.read(16)
        elif low.endswith((".rar", ".7z")):
            seven = r"C:\Program Files\7-Zip\7z.exe" if os.path.isfile(r"C:\Program Files\7-Zip\7z.exe") else (shutil.which("7z") or "")
            if seven:
                # 1) Listar contenido interno para ver si el .pkt interno ya trae la build en su nombre (ej. dump_10.0.0.46340_...)
                lst = subprocess.run([seven, "l", "-slt", full_path], capture_output=True, text=True, errors="replace", timeout=8)
                for line in lst.stdout.splitlines():
                    if line.startswith("Path = ") and line.lower().endswith(".pkt"):
                        inner_name = line[7:].strip()
                        m_in = re.search(r"(?:^|[^0-9])([1-9][0-9]{3,5})(?:[^0-9]|$)", inner_name)
                        if m_in:
                            return m_in.group(1)
                        # 2) Si el nombre interno tampoco trae build, leer solo los primeros 16 bytes del stream
                        proc = subprocess.Popen([seven, "e", "-so", full_path, "*.pkt"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
                        if proc.stdout:
                            header = proc.stdout.read(16)
                        proc.kill()
                        break
        if len(header) >= 10:
            if header[:3] != b"PKT":
                return "CORRUPT"
            ver = struct.unpack("<H", header[3:5])[0]
            build_num = struct.unpack("<I", header[6:10])[0] if ver >= 0x0300 else struct.unpack("<H", header[5:7])[0]
            if build_num == 0 or header[10:14] == b"xxXX":
                return "CORRUPT"
            if 1000 <= build_num <= 999999:
                return str(build_num)
    except Exception:
        pass
    return ""

def _resolve_real_build(sdir: str, raw_filename: str, conn) -> str:
    import re
    m = re.search(r"(?:^|[^0-9])([1-9][0-9]{3,5})(?:[^0-9]|$)", raw_filename)
    if m:
        return m.group(1)
    # Buscar en cache SQLite file_build_cache
    row = conn.execute("SELECT build FROM file_build_cache WHERE filename = ?", (raw_filename,)).fetchone()
    if row is not None:
        return row["build"] or ""
    detected = _probe_binary_pkt_build(sdir, raw_filename)
    try:
        with conn:
            conn.execute("INSERT OR REPLACE INTO file_build_cache(filename, build) VALUES (?, ?)", (raw_filename, detected))
    except Exception:
        pass
    return detected

@build_opcodes_router.get("/api/build-stats")
def get_build_stats():
    builds_map = {}
    try:
        conn = get_db()
        rows = conn.execute("SELECT filename, parsed_ok, parsed_err, skipped, no_struct FROM parse_stats").fetchall()
        conn.close()
        for r in rows:
            fn = str(r["filename"] or "")
            m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", fn)
            b_tag = m.group(1) if m else "Desconocida"
            m_exp = re.match(r"^(V(?:[1-9]|1[0-2]))(?:[/\\]|$)", fn.strip(), re.IGNORECASE)
            exp_tag = m_exp.group(1).upper() if m_exp else (_guess_exp_from_build(int(b_tag), fn) if b_tag.isdigit() else "V1")
            if b_tag not in builds_map:
                builds_map[b_tag] = {"build": b_tag, "expansion": exp_tag, "sniffs": 0, "ok": 0, "skipped": 0, "errors": 0, "no_struct": 0}
            e = builds_map[b_tag]
            e["sniffs"] += 1
            e["ok"] += int(r["parsed_ok"] or 0)
            e["skipped"] += int(r["skipped"] or 0)
            e["errors"] += int(r["parsed_err"] or 0)
            e["no_struct"] += int(r["no_struct"] or 0)
    except Exception:
        pass
    guessed_by_build = _decoder_signatures() if builds_map else {}
    cache_by_build = {}
    try:
        c2 = get_db()
        c_rows = c2.execute("SELECT build, payload_json FROM build_opcode_cache").fetchall()
        c2.close()
        for cr in c_rows:
            b_k = str(cr["build"])
            m_num = re.search(r"(\d{4,6})", b_k)
            short_k = m_num.group(1) if m_num else b_k
            p_obj = json.loads(cr["payload_json"] or "{}")
            ops_list = p_obj.get("opcodes") or []
            gset = guessed_by_build.get(short_k) or guessed_by_build.get(b_k) or set()
            if not gset:
                miss = sum(1 for item in ops_list if (int(item.get("skipped", 0)) + int(item.get("errors", 0)) + int(item.get("no_struct", 0))) > 0)
            else:
                miss = 0
                for item in ops_list:
                    tot_bad = int(item.get("skipped", 0)) + int(item.get("errors", 0)) + int(item.get("no_struct", 0))
                    if tot_bad <= 0:
                        continue
                    op_raw = str(item.get("opcode") or "").strip().upper()
                    op_hex = str(item.get("hex") or "").strip().upper()
                    op_no_prefix = op_raw[3:] if op_raw.startswith("OP_") else op_raw
                    if not op_raw or op_raw in gset or op_no_prefix in gset or f"OP_{op_no_prefix}" in gset or (op_hex and op_hex in gset):
                        continue
                    miss += 1
            cache_by_build[b_k] = miss
            cache_by_build[short_k] = miss
    except Exception:
        pass

    for b_k, entry in builds_map.items():
        m_num = re.search(r"(\d{4,6})", b_k)
        short_k = m_num.group(1) if m_num else b_k
        val = cache_by_build.get(b_k)
        if val is None:
            val = cache_by_build.get(short_k)
        entry["missing"] = val

    res = list(builds_map.values())
    res.sort(key=lambda x: (x["errors"] + x["skipped"] + x["no_struct"], x["sniffs"]), reverse=True)
    return {"builds": res}


from pydantic import BaseModel

class ForceTimeoutReq(BaseModel):
    rel_path: str


def _count_pkt_raw_opcodes(pkt_path: str) -> dict[int, int]:
    import struct
    counts = {}
    try:
        sz = os.path.getsize(pkt_path)
        if sz < 66:
            return counts
        with open(pkt_path, "rb") as f:
            hdr = f.read(66)
            if not hdr.startswith(b"PKT"):
                return counts
            opt_len = struct.unpack("<I", hdr[62:66])[0]
            pos = 66 + opt_len
            f.seek(pos)
            while pos + 20 <= sz:
                rh = f.read(20)
                if len(rh) < 20:
                    break
                direction, _c, _t, ropt, dlen = struct.unpack("<4sIIII", rh)
                if direction not in (b"SMSG", b"CMSG", b"BN  ") or dlen < 4 or pos + 20 + ropt + dlen > sz:
                    break
                if ropt > 0:
                    f.seek(pos + 20 + ropt)
                op_bytes = f.read(4)
                if len(op_bytes) == 4:
                    op_num = struct.unpack("<I", op_bytes)[0]
                    counts[op_num] = counts.get(op_num, 0) + 1
                pos += 20 + ropt + dlen
                f.seek(pos)
    except Exception:
        pass
    return counts

def _cap_pkt_file_size(pkt_path: str, max_bytes: int = 25 * 1024 * 1024):
    """Truncate a PKT v3.1 file cleanly at a packet boundary if larger than max_bytes so WPP analyzes it in seconds."""
    import struct
    try:
        if os.path.getsize(pkt_path) <= max_bytes:
            return
        with open(pkt_path, "rb") as f:
            hdr = f.read(66)
            if len(hdr) < 66 or hdr[:3] != b"PKT":
                return
            add_len = struct.unpack("<I", hdr[62:66])[0]
            if add_len > 8192:
                return
            start_pos = 66 + add_len
            f.seek(start_pos)
            pos = start_pos
            while pos + 20 <= max_bytes:
                rec = f.read(20)
                if len(rec) < 20:
                    break
                _, _, _, opt_sz, data_sz = struct.unpack("<IIIII", rec)
                step = 20 + opt_sz + data_sz
                if step <= 20 or pos + step > max_bytes:
                    break
                f.seek(opt_sz + data_sz, 1)
                pos += step
        if pos > start_pos:
            with open(pkt_path, "r+b") as f:
                f.truncate(pos)
    except Exception:
        pass

def _analyze_build_opcodes_and_examples(build_str: str, target_opcode: str = "", target_kind: str = "", force_refresh: bool = False):
    import tempfile, subprocess, json
    from parser_engine import extract_sniffs_from_archive
    from parsers.txt_pkt_handler import HEADER_REGEX, IGNORED_OPCODES

    # Comprobar cache en SQLite si no pedimos un ejemplo concreto ni force_refresh
    if not target_opcode and not force_refresh:
        try:
            c_cache = get_db()
            c_cache.execute("CREATE TABLE IF NOT EXISTS build_opcode_cache (build TEXT PRIMARY KEY, payload_json TEXT)")
            row_c = c_cache.execute("SELECT payload_json FROM build_opcode_cache WHERE build = ?", (build_str,)).fetchone()
            c_cache.close()
            if row_c and row_c["payload_json"]:
                BUILD_OP_PROGRESS[build_str] = {"done": 1, "total": 1, "current": "Cargado desde cachÃ©", "pct": 100}
                return json.loads(row_c["payload_json"])
        except Exception:
            pass

    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    sep = " -" + chr(62) + " "

    conn = get_db()
    rows = conn.execute("""
        SELECT filename, parsed_err, skipped, no_struct
        FROM parse_stats
        WHERE status != 'error' AND (parsed_err > 0 OR skipped > 0 OR no_struct > 0)
        ORDER BY (parsed_err + skipped + no_struct) DESC
    """).fetchall()
    conn.close()

    candidates = []
    seen_paths = set()
    for r in rows:
        fn = str(r["filename"] or "")
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", fn)
        b = m.group(1) if m else "Desconocida"
        if b == build_str:
            base_rel = fn.split(sep, 1)[0]
            full_p = within_root(sdir, base_rel)
            if full_p not in seen_paths and os.path.isfile(full_p):
                seen_paths.add(full_p)
                sz = os.path.getsize(full_p)
                score = int(r["parsed_err"] or 0) + int(r["skipped"] or 0) + int(r["no_struct"] or 0)
                if score > 0:
                    # Prefer <= 35 MB files first so analysis stays fast, but never drop large builds
                    size_tier = 0 if sz <= 35 * 1024 * 1024 else 1
                    candidates.append((size_tier, -score, sz, full_p))

    candidates.sort(key=lambda x: (x[0], x[1], x[2]))
    matching_files = [p for _, _, _, p in candidates[:3]]
    tot_f = max(1, len(matching_files))
    BUILD_OP_PROGRESS[build_str] = {"done": 0, "total": len(matching_files), "current": "Preparando...", "pct": 5}

    op_map = {}
    examples_map = {}
    example_found = None
    scanned_ok = 0

    for idx_f, full_p in enumerate(matching_files):
        bname = os.path.basename(full_p)
        BUILD_OP_PROGRESS[build_str] = {
            "done": idx_f,
            "total": len(matching_files),
            "current": bname,
            "pct": int(((idx_f + 0.2) / tot_f) * 100)
        }
        os.makedirs(cfg["temp_dir"], exist_ok=True)
        work = tempfile.mkdtemp(dir=cfg["temp_dir"])
        try:
            if full_p.lower().endswith(".gz"):
                import gzip
                inner_name = os.path.basename(full_p)[:-3]
                if not inner_name.lower().endswith((".pkt", ".bin")):
                    inner_name += ".pkt"
                dst_gz = os.path.join(work, inner_name)
                with gzip.open(full_p, "rb") as f_in, open(dst_gz, "wb") as f_out:
                    shutil.copyfileobj(f_in, f_out)
                ext = [dst_gz]
            elif full_p.lower().endswith(ARCHIVE_EXTS):
                ext = extract_sniffs_from_archive(full_p, work)
            else:
                ext = [shutil.copy2(full_p, work)]
            if not ext:
                continue
            p0 = ext[0]
            _cap_pkt_file_size(p0, 25 * 1024 * 1024)
            subprocess.run(
                [cfg["wpp_path"], "--DumpFormat", "1", "--OutputFlag", "14", "--SQLOutputFlag", "0",
                 "--DBEnabled", "false", "--StatsOutput", "false", p0],
                cwd=os.path.dirname(os.path.abspath(cfg["wpp_path"])),
                capture_output=True, timeout=180
            )
            txt_base = f"{os.path.basename(os.path.splitext(p0)[0])}_parsed.txt"
            txt_p = f"{os.path.splitext(p0)[0]}_parsed.txt"
            if not os.path.isfile(txt_p):
                alt_txt = os.path.join(os.path.dirname(os.path.abspath(cfg["wpp_path"])), txt_base)
                if os.path.isfile(alt_txt):
                    txt_p = alt_txt
            if os.path.isfile(txt_p):
                scanned_ok += 1
                cur_op = None
                cur_hex = ""
                cur_lines = []
                cur_has_err = False
                cur_has_fields = False
                cur_has_hex = False
                cur_no_struct_hdr = False
                cur_skipped_hdr = False

                def _flush_pkt():
                    nonlocal example_found
                    if not cur_op:
                        return
                    if cur_has_err:
                        kind = "errors"
                    elif cur_no_struct_hdr or (cur_has_hex and not cur_has_fields):
                        kind = "no_struct"
                    else:
                        # Con OutputFlag=14, todo paquete restante en _parsed.txt es Skipped/NotParsed
                        kind = "skipped"

                    if cur_op not in op_map:
                        op_map[cur_op] = {"opcode": cur_op, "hex": cur_hex, "skipped": 0, "errors": 0, "no_struct": 0}
                    op_map[cur_op][kind] += 1

                    ex_k = f"{cur_op}:{kind}"
                    if ex_k not in examples_map:
                        examples_map[ex_k] = {
                            "opcode": cur_op, "hex": cur_hex, "kind": kind,
                            "source_file": os.path.relpath(full_p, sdir),
                            "packet_text": "\n".join(cur_lines[:85])
                        }
                    if target_opcode and cur_op == target_opcode and (not target_kind or kind == target_kind) and example_found is None:
                        example_found = examples_map[ex_k]

                with open(txt_p, "r", encoding="utf-8", errors="replace") as tf:
                    for line in tf:
                        hm = HEADER_REGEX.match(line)
                        if hm:
                            _flush_pkt()
                            if target_opcode and example_found is not None:
                                break
                            cur_op = hm.group(2)
                            cur_hex = hm.group(3)
                            cur_lines = [line.rstrip()]
                            low_h = line.lower()
                            cur_has_err = ("error" in low_h or "exception" in low_h)
                            cur_no_struct_hdr = ("without structure" in low_h)
                            cur_skipped_hdr = ("skipped" in low_h or "not parsed" in low_h)
                            cur_has_fields = False
                            cur_has_hex = False
                        elif cur_op:
                            sline = line.strip()
                            if len(cur_lines) < 90:
                                cur_lines.append(line.rstrip())
                            if not sline:
                                continue
                            low = sline.lower()
                            if "exception" in low or "error" in low or "endofstream" in low or "indexoutofrange" in low or "overflow" in low:
                                cur_has_err = True
                            elif sline.startswith("| "):
                                cur_has_hex = True
                            elif ":" in sline and not sline.startswith("#"):
                                cur_has_fields = True
                    if not (target_opcode and example_found is not None):
                        _flush_pkt()
        except Exception:
            pass
        finally:
            if 'alt_txt' in locals() and os.path.isfile(alt_txt): os.remove(alt_txt)
            shutil.rmtree(work, ignore_errors=True)

        if target_opcode and example_found is not None:
            break

    BUILD_OP_PROGRESS[build_str] = {"done": len(matching_files), "total": len(matching_files), "current": "Completado", "pct": 100}
    items = sorted(op_map.values(), key=lambda x: (x["errors"] + x["no_struct"] + x["skipped"]), reverse=True)
    result = {"build": build_str, "scanned_files": scanned_ok, "opcodes": items[:1500], "examples": examples_map, "example": example_found}

    if not target_opcode and scanned_ok > 0 and items:
        try:
            c_cache = get_db()
            c_cache.execute("CREATE TABLE IF NOT EXISTS build_opcode_cache (build TEXT PRIMARY KEY, payload_json TEXT)")
            c_cache.execute("INSERT OR REPLACE INTO build_opcode_cache (build, payload_json) VALUES (?, ?)", (build_str, json.dumps(result)))
            c_cache.commit()
            c_cache.close()
        except Exception:
            pass

    return result

@build_opcodes_router.get("/api/build-opcodes-progress/{build}")
def get_build_opcodes_progress(build: str):
    return BUILD_OP_PROGRESS.get(build, {"done": 0, "total": 0, "current": "Iniciando...", "pct": 5})

@build_opcodes_router.get("/api/build-opcodes/{build}")
def get_build_opcodes(build: str, refresh: bool = False):
    return _analyze_build_opcodes_and_examples(build, force_refresh=refresh)

@build_opcodes_router.get("/api/build-opcode-example")
def get_build_opcode_example(build: str, opcode: str, kind: str = ""):
    import json
    try:
        c_cache = get_db()
        row_c = c_cache.execute("SELECT payload_json FROM build_opcode_cache WHERE build = ?", (build,)).fetchone()
        c_cache.close()
        if row_c and row_c["payload_json"]:
            cached = json.loads(row_c["payload_json"])
            exs = cached.get("examples") or {}
            if kind and f"{opcode}:{kind}" in exs:
                return {"example": exs[f"{opcode}:{kind}"]}
            for k_ex, val_ex in exs.items():
                if k_ex.startswith(opcode + ":"):
                    return {"example": val_ex}
    except Exception:
        pass
    return _analyze_build_opcodes_and_examples(build, target_opcode=opcode, target_kind=kind)



@build_opcodes_router.post("/api/export-guessed-examples")
async def export_guessed_examples(request: Request):
    import json, re
    from parser_engine import load_packets_list_on_demand

    try:
        body = await request.json()
    except Exception:
        body = {}
    catalog = body.get("catalog") or {}
    c_cache = get_db()
    cache_rows = c_cache.execute("SELECT build, payload_json FROM build_opcode_cache").fetchall()

    results = []
    for short_b, target_map in catalog.items():
        if not target_map:
            continue

        found_ops = {}
        full_build_label = f"Build {short_b}"

        # 1. Buscar primero en build_opcode_cache
        for row in cache_rows:
            b_str = row["build"] or ""
            if short_b not in b_str:
                continue
            full_build_label = b_str
            try:
                payload = json.loads(row["payload_json"] or "{}")
            except Exception:
                continue
            cached_examples = payload.get("examples") or {}
            for _, ex_obj in cached_examples.items():
                op = str(ex_obj.get("opcode") or "").strip()
                clean_op = re.sub(r"^OP_", "", op)
                if clean_op in target_map and clean_op not in found_ops:
                    ptxt = (ex_obj.get("packet_text") or "").strip()
                    if ptxt:
                        found_ops[clean_op] = {
                            "build": full_build_label,
                            "short_build": short_b,
                            "opcode": clean_op,
                            "guessed_name": target_map[clean_op].get("guessedName", clean_op),
                            "file": ex_obj.get("source_file", ""),
                            "packet_text": ptxt
                        }

        # 2. Buscar los que falten directamente en sniffs.db
        missing_ops = {op for op in target_map.keys() if op not in found_ops}
        if missing_ops:
            try:
                conn = get_db()
                srows = conn.execute(
                    "SELECT id, filename FROM sniff_files WHERE filename LIKE ? OR patch LIKE ? ORDER BY id ASC LIMIT 3",
                    (f"%{short_b}%", f"%{short_b}%")
                ).fetchall()
                conn.close()

                for fid, fname in srows:
                    if not missing_ops:
                        break
                    try:
                        pkts = load_packets_list_on_demand(fid)
                    except Exception:
                        continue
                    for p in pkts[:20000]:
                        op = str(p.get("opcode") or "").strip()
                        clean_op = re.sub(r"^OP_", "", op)
                        if clean_op in missing_ops:
                            ptxt = (p.get("payload") or "").strip()
                            if ptxt:
                                found_ops[clean_op] = {
                                    "build": full_build_label,
                                    "short_build": short_b,
                                    "opcode": clean_op,
                                    "guessed_name": target_map[clean_op].get("guessedName", clean_op),
                                    "file": fname,
                                    "packet_text": ptxt
                                }
                                missing_ops.remove(clean_op)
                                if not missing_ops:
                                    break
            except Exception:
                pass

        for op_key, meta in target_map.items():
            if op_key in found_ops:
                results.append(found_ops[op_key])

    return {"items": results}


@build_opcodes_router.get("/api/export-build-examples/{build}")
def export_build_category_examples(build: str, per_opcode: int = 5, exclude_opcodes: str = "", opcodes: str = ""):
    import re, json
    from fastapi.responses import PlainTextResponse
    from parser_engine import load_packets_list_on_demand

    cached_data = {}
    try:
        c_cache = get_db()
        row_c = c_cache.execute("SELECT payload_json FROM build_opcode_cache WHERE build = ?", (build,)).fetchone()
        if row_c and row_c["payload_json"]:
            cached_data = json.loads(row_c["payload_json"])
    except Exception:
        pass

    op_items = cached_data.get("opcodes") or []
    cached_examples = cached_data.get("examples") or {}

    excluded_set = {x.strip().upper() for x in (exclude_opcodes or "").split(",") if x.strip()}
    include_list = [x.strip() for x in (opcodes or "").split(",") if x.strip()]
    if include_list:
        target_ops = include_list[:35]
        target_set = set(target_ops)
        op_items = [it for it in op_items if it.get("opcode") in target_set]
    target_ops = [
        item["opcode"] for item in op_items
        if item.get("opcode")
        and item["opcode"] not in excluded_set
        and (item.get("errors", 0) + item.get("no_struct", 0) + item.get("skipped", 0)) > 0
    ][:35]
    target_set = set(target_ops)

    by_opcode = {op: [] for op in target_ops}
    seen_sigs = {op: set() for op in target_ops}

    # 1. Precargar al instante los ejemplos que ya esten en cache
    for k_ex, ex_obj in cached_examples.items():
        op = ex_obj.get("opcode")
        if op in by_opcode and len(by_opcode[op]) < per_opcode:
            ptxt = ex_obj.get("packet_text") or ""
            if ptxt:
                idx = len(by_opcode[op]) + 1
                hdr = f"--- Ejemplo #{idx} | Opcode: {op} ({ex_obj.get('hex', '')}) | Archivo: {ex_obj.get('source_file', '')} ---"
                by_opcode[op].append(f"{hdr}\n{ptxt.strip()}")
                seen_sigs[op].add((len(ptxt) // 30,))

    # 2. Completar hasta 5 ejemplos por opcode desde los primeros 2 sniffs de esa build (maximo 15k paquetes)
    if target_set:
        conn = get_db()
        rows = conn.execute(
            "SELECT id, filename FROM sniff_files WHERE filename LIKE ? OR patch LIKE ? ORDER BY id ASC LIMIT 2",
            (f"%{build}%", f"%{build}%")
        ).fetchall()
        conn.close()

        for fid, fname in rows:
            if all(len(by_opcode[op]) >= per_opcode for op in target_ops):
                break
            try:
                pkts = load_packets_list_on_demand(fid)
            except Exception:
                continue
            for p in pkts[:15000]:
                op = p.get("opcode")
                if op not in target_set or len(by_opcode[op]) >= per_opcode:
                    continue
                payload = p.get("payload") or ""
                pass
                m_len = re.search(r"Length:\s*(\d+)", payload)
                sig = (m_len.group(1) if m_len else "", len(payload) // 30)
                if sig in seen_sigs[op]:
                    continue
                seen_sigs[op].add(sig)
                idx = len(by_opcode[op]) + 1
                hdr = f"--- Ejemplo #{idx} | Opcode: {op} ({p.get('opcode_hex', '')}) | Archivo: {fname} ---"
                by_opcode[op].append(f"{hdr}\n{payload.strip()}")

    out_lines = [
        "======================================================================",
        f" EXPORTACION MASIVA POR OPCODE â€” BUILD {build} (hasta {per_opcode} ejemplos/opcode)",
        "======================================================================",
        ""
    ]

    exported_ops = 0
    total_examples = 0
    for op in target_ops:
        exs = by_opcode.get(op) or []
        if not exs:
            continue
        exported_ops += 1
        total_examples += len(exs)
        out_lines.append(f"==================== {op} ({len(exs)} ejemplos) ====================")
        out_lines.extend(exs)
        out_lines.append("")

    if total_examples == 0:
        out_lines.append("No se encontraron paquetes con volcado hexadecimal. Pulsa 'Reanalizar' primero en esta build.")
    else:
        out_lines.insert(3, f"Total Opcodes exportados: {exported_ops} | Total Ejemplos: {total_examples}")

    safe_b = re.sub(r"[^A-Za-z0-9_]", "_", build)
    return PlainTextResponse(
        content="\n\n".join(out_lines),
        headers={"Content-Disposition": f'attachment; filename="ejemplos_build_{safe_b}_por_opcode.txt"'}
    )

@build_opcodes_router.get("/api/build-opcode-examples")
def export_single_build_opcode_examples(build: str, opcode: str, limit: int = 5):
    import re
    from fastapi.responses import PlainTextResponse
    from parser_engine import load_packets_list_on_demand

    conn = get_db()
    rows = conn.execute(
        """
        SELECT DISTINCT sf.id, sf.filename
        FROM sniff_files sf
        JOIN file_opcodes fo ON fo.file_id = sf.id
        JOIN opcodes op ON op.id = fo.opcode_id
        WHERE (sf.patch LIKE ? OR sf.filename LIKE ?)
          AND op.opcode = ?
        LIMIT 40
        """,
        (f"%{build}%", f"%{build}%", opcode)
    ).fetchall()
    conn.close()

    with_hex = []
    fallback = []
    seen_sigs = set()

    for fid, fname in rows:
        if len(with_hex) >= limit:
            break
        try:
            pkts = load_packets_list_on_demand(fid)
        except Exception:
            continue
        for p in pkts:
            if p.get("opcode") != opcode:
                continue
            payload = p.get("payload") or ""
            has_err_or_hex = bool(re.search(r"Packet not fully read|Errors|Raw Data|\|\s*[0-9A-Fa-f]{2}\s+[0-9A-Fa-f]{2}", payload, re.I))
            m_len = re.search(r"Length:\s*(\d+)", payload)
            m_flags = re.search(r"Cast Flags:\s*(\d+)", payload)
            sig = (m_len.group(1) if m_len else "", m_flags.group(1) if m_flags else "", has_err_or_hex)
            if sig in seen_sigs and len(rows) > 1:
                continue
            seen_sigs.add(sig)
            header = f"--- Ejemplo | Opcode: {opcode} ({p.get('opcode_hex', '')}) | Archivo: {fname} ---"
            entry_txt = f"{header}\n{payload.strip()}"
            if has_err_or_hex:
                with_hex.append(entry_txt)
                if len(with_hex) >= limit:
                    break
            elif len(fallback) < limit:
                fallback.append(entry_txt)

    chosen = (with_hex + fallback)[:limit]
    numbered = [re.sub(r"^--- Ejemplo \|", f"--- Ejemplo #{i+1} |", item, count=1) for i, item in enumerate(chosen)]
    content = "\n\n".join(numbered) if numbered else f"No se encontraron ejemplos para {opcode} en la build {build}."

    safe_op = re.sub(r"[^A-Za-z0-9_]", "_", opcode)
    safe_b = re.sub(r"[^A-Za-z0-9_]", "_", build)
    return PlainTextResponse(
        content=content,
        headers={"Content-Disposition": f'attachment; filename="ejemplos_{safe_b}_{safe_op}.txt"'}
    )

@build_opcodes_router.post("/api/reparse-build/{build}")
def reparse_all_build_sniffs(build: str, background_tasks: BackgroundTasks):
    import re
    from database import load_config
    from routers.parse_routes import parse_selected_items, BatchParseRequest

    is_unknown = build in ("Desconocida", "Unknown", "0")
    if not is_unknown and not re.fullmatch(r"[0-9]{4,6}", build):
        raise HTTPException(400, "Invalid build number.")

    cfg = load_config()
    sdir = cfg.get("sniffs_dir") or ""
    if not sdir or not os.path.isdir(sdir):
        raise HTTPException(400, "Sniffs directory is not configured.")

    matching_rel = []
    if is_unknown:
        with closing(get_db()) as conn:
            conn.execute("CREATE TABLE IF NOT EXISTS file_build_cache (filename TEXT PRIMARY KEY, build TEXT)")
            rows = conn.execute("SELECT DISTINCT filename FROM parse_stats").fetchall()
        seen_paths = set()
        for r in rows:
            raw_fn = r["filename"] or ""
            if re.search(r"(?:^|[^0-9])([1-9][0-9]{3,5})(?:[^0-9]|$)", raw_fn):
                continue
            fn = raw_fn.split(" -> ")[0].strip()
            if fn and fn not in seen_paths and os.path.isfile(os.path.join(sdir, fn)):
                seen_paths.add(fn)
                matching_rel.append(fn)
    else:
        valid_exts = tuple(SNIFF_EXTS) + tuple(ARCHIVE_EXTS)
        for root, _, files in os.walk(sdir):
            for fn in files:
                if not fn.lower().endswith(valid_exts):
                    continue
                full_p = os.path.join(root, fn)
                rel_p = os.path.relpath(full_p, sdir)
                if build in rel_p:
                    matching_rel.append(rel_p)

    # Limpiar cache de opcodes de esta build para forzar recalculo tras el reparseo
    try:
        conn = get_db()
        with conn:
            conn.execute("DELETE FROM build_opcode_cache WHERE build = ?", (build,))
    except Exception:
        pass

    if not matching_rel:
        return {"status": "empty", "queued": 0, "message": f"No sniffs found for build {build}."}

    return parse_selected_items(BatchParseRequest(paths=matching_rel), skip_existing=False)
    return {"status": "started", "queued": len(matching_rel), "build": build}

from pydantic import BaseModel

class MoveSniffReq(BaseModel):
    rel_path: str
    target_subdir: str

@build_opcodes_router.get("/api/unknown-build-sniffs")
def get_unknown_build_sniffs(rescan: bool = False):
    import re
    from database import load_config
    cfg = load_config()
    sdir = cfg.get("sniffs_dir") or ""
    if not sdir or not os.path.isdir(sdir):
        return {"items": [], "subdirs": []}

    subdirs = []
    for root, dirs, _ in os.walk(sdir):
        rel_d = os.path.relpath(root, sdir).replace("\\", "/")
        if rel_d != ".":
            subdirs.append(rel_d)
    subdirs.sort()

    items = []
    seen = set()
    with closing(get_db()) as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS file_build_cache (filename TEXT PRIMARY KEY, build TEXT)")
        if rescan:
            with conn:
                conn.execute("DELETE FROM file_build_cache")
        rows = conn.execute("SELECT DISTINCT filename FROM parse_stats ORDER BY filename ASC").fetchall()
        for r in rows:
            raw_fn = r["filename"] or ""
            if re.search(r"(?:^|[^0-9])([1-9][0-9]{3,5})(?:[^0-9]|$)", raw_fn):
                continue
            outer = raw_fn.split(" -> ")[0].strip()
            if not outer or outer in seen:
                continue
            seen.add(outer)
            full_p = os.path.join(sdir, outer)
            exists = os.path.isfile(full_p)
            detected = _resolve_real_build(sdir, raw_fn, conn) if exists else ""
            if detected == "CORRUPT":
                with conn:
                    conn.execute(
                        "UPDATE parse_stats SET status = 'error' WHERE filename IN (?, ?) OR filename LIKE ? OR filename LIKE ?",
                        (outer, outer.replace("/", "\\"), outer + " -> %", outer.replace("/", "\\") + " -> %")
                    )
                continue
            items.append({
                "rel_path": outer.replace("\\", "/"),
                "detected_build": detected,
                "exists": exists
            })
    return {"items": items, "subdirs": subdirs}

@build_opcodes_router.post("/api/move-sniff-file")
def move_sniff_file(req: MoveSniffReq):
    from database import load_config
    cfg = load_config()
    sdir = cfg.get("sniffs_dir") or ""
    if not sdir or not os.path.isdir(sdir):
        raise HTTPException(400, "Sniffs directory is not configured.")

    clean_rel = req.rel_path.strip().lstrip("/\\")
    clean_sub = req.target_subdir.strip().strip("/\\")
    src = within_root(sdir, clean_rel)
    if not os.path.isfile(src):
        raise HTTPException(404, "Source file not found on disk.")

    dest_dir = within_root(sdir, clean_sub) if clean_sub else os.path.abspath(sdir)
    os.makedirs(dest_dir, exist_ok=True)
    dst = os.path.join(dest_dir, os.path.basename(src))
    if os.path.abspath(src) == os.path.abspath(dst):
        return {"status": "unchanged", "new_rel_path": clean_rel.replace("\\", "/")}
    if os.path.exists(dst):
        raise HTTPException(409, f"Destination already exists: {os.path.basename(dst)}")

    shutil.move(src, dst)
    old_win = clean_rel.replace("/", "\\")
    old_posix = clean_rel.replace("\\", "/")
    new_rel = os.path.relpath(dst, sdir)
    new_win = new_rel.replace("/", "\\")
    new_posix = new_rel.replace("\\", "/")

    with closing(get_db()) as conn, conn:
        for old_p, new_p in ((old_win, new_win), (old_posix, new_posix)):
            conn.execute("UPDATE parse_stats SET filename = ? WHERE filename = ?", (new_p, old_p))
            conn.execute("UPDATE parse_stats SET filename = REPLACE(filename, ?, ?) WHERE filename LIKE ?", (old_p + " -> ", new_p + " -> ", old_p + " -> %"))
            try:
                conn.execute("UPDATE packets_index SET filename = ? WHERE filename = ?", (new_p, old_p))
                conn.execute("UPDATE packets_index SET filename = REPLACE(filename, ?, ?) WHERE filename LIKE ?", (old_p + " -> ", new_p + " -> ", old_p + " -> %"))
            except Exception:
                pass
    from routers.telemetry import _library_stats
    _library_stats.cache_clear()
    return {"status": "moved", "new_rel_path": new_posix}


def _guess_exp_from_build(build_num: int, hint_text: str = "") -> str:
    import re
    m_ver = re.search(r"(?:^|[^0-9a-zA-Z])V?([1-9]|1[0-2])[._]([0-9]{1,2})[._][0-9]+", hint_text, re.IGNORECASE)
    if m_ver:
        return f"V{m_ver.group(1)}"
    m_root = re.match(r"^(V(?:[1-9]|1[0-2]))(?:[/\\]|$)", hint_text.strip(), re.IGNORECASE)
    if m_root:
        return m_root.group(1).upper()

    classic_v1 = {31687, 31727, 31830, 31882, 32089, 32790, 32887, 33526, 33598, 33645, 33728, 33920, 34219,
                  35186, 35395, 35753, 36035, 36325, 36714, 37497, 44730, 44834, 44908, 45437, 46575, 48611,
                  52129, 52188, 54332, 54649, 55002, 55140, 55639, 56857, 57134, 57716, 57807, 57917, 57979,
                  58555, 58844, 58866, 58912, 59185, 59415, 70790, 70840, 70862, 70888, 70938, 70959, 71037, 71139, 71309}
    classic_v2 = {40011, 40120, 40203, 40593, 40617, 40725, 40892, 41446, 41510, 41812, 42010, 42083, 42328,
                  42598, 42873, 42917, 42940, 43400, 43638, 43861, 44061, 44171, 44232, 44325, 44400, 44833, 69110}
    classic_v3 = {35854, 45327, 45338, 45435, 45506, 45572, 45613, 45704, 45745, 45770, 45772, 45854, 45942,
                  46158, 46182, 46248, 46368, 46779, 46902, 47168, 47612, 47631, 47720, 47800, 47966, 48019,
                  48120, 48340, 48503, 48632, 49345, 49822, 49936, 49890, 50000, 50063, 50129, 50172, 50250,
                  50375, 50438, 50664, 51739, 51943, 52237, 52393, 52607, 52649, 52808, 53622, 53788, 54261}
    classic_v4 = {54481, 54525, 54558, 54647, 54670, 54737, 54851, 54901, 55006, 55056, 55141, 55262, 55460,
                  55639, 56014, 56489, 56713, 57564, 57916, 58158, 58558, 59069, 59185, 59297, 59346, 59734,
                  59962, 60142}
    classic_v5 = {66565, 66839, 67158, 67509, 68317}

    if build_num in classic_v1: return "V1"
    if build_num in classic_v2: return "V2"
    if build_num in classic_v3: return "V3"
    if build_num in classic_v4: return "V4"
    if build_num in classic_v5: return "V5"

    if build_num <= 6141: return "V1"
    if build_num <= 8606: return "V2"
    if build_num <= 12340: return "V3"
    if build_num <= 15595: return "V4"
    if build_num <= 18414: return "V5"
    if build_num <= 21742: return "V6"
    if build_num <= 26972: return "V7"
    if build_num <= 35662: return "V8"
    if build_num <= 45745: return "V9"
    if build_num <= 55000: return "V10"
    if build_num <= 64999: return "V11"
    return "V12"

class AutoSortReq(BaseModel):
    subpath: str = ""
    dry_run: bool = False

@build_opcodes_router.post("/api/auto-sort-unparsed")
def auto_sort_unparsed_sniffs(req: AutoSortReq):
    import re
    from database import load_config

    cfg = load_config()
    sdir = cfg.get("sniffs_dir") or ""
    if not sdir or not os.path.isdir(sdir):
        raise HTTPException(400, "Sniffs directory is not configured.")

    scan_root = within_root(sdir, req.subpath.strip().lstrip("/\\")) if req.subpath.strip() else os.path.abspath(sdir)
    if not os.path.isdir(scan_root):
        raise HTTPException(404, "Target folder not found.")

    build_to_dir = {}
    for root, dirs, _ in os.walk(sdir):
        dirs[:] = [d for d in dirs if d != ".wpp-quarantine"]
        rel_d = os.path.relpath(root, sdir).replace("\\", "/")
        if rel_d == ".":
            continue
        m_dir = re.search(r"(?:^|[^0-9])([1-9][0-9]{3,5})(?:[^0-9]|$)", os.path.basename(rel_d))
        if m_dir:
            build_to_dir.setdefault(m_dir.group(1), rel_d)

    valid_exts = tuple(SNIFF_EXTS) + tuple(ARCHIVE_EXTS)
    moved = []
    skipped = []

    with closing(get_db()) as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS file_build_cache (filename TEXT PRIMARY KEY, build TEXT)")
        for root, dirs, files in os.walk(scan_root):
            dirs[:] = [d for d in dirs if d != ".wpp-quarantine"]
            for fn in sorted(files):
                if not fn.lower().endswith(valid_exts):
                    continue
                full_p = os.path.join(root, fn)
                rel_p = os.path.relpath(full_p, sdir)
                parent_rel = os.path.dirname(rel_p).replace("\\", "/")
                if re.search(r"(?:^|[^0-9])([1-9][0-9]{3,5})(?:[^0-9]|$)", parent_rel):
                    continue

                detected = _resolve_real_build(sdir, rel_p, conn)
                if not detected or detected == "CORRUPT" or not detected.isdigit():
                    skipped.append({"rel_path": rel_p.replace("\\", "/"), "reason": detected or "Build no detectada"})
                    continue

                target_sub = build_to_dir.get(detected)
                if not target_sub:
                    exp_folder = _guess_exp_from_build(int(detected), rel_p)
                    target_sub = f"{exp_folder}/{exp_folder}_build_{detected}"
                    build_to_dir[detected] = target_sub

                dest_dir = within_root(sdir, target_sub)
                dst = os.path.join(dest_dir, fn)
                if os.path.abspath(full_p) == os.path.abspath(dst):
                    continue
                if os.path.exists(dst):
                    skipped.append({"rel_path": rel_p.replace("\\", "/"), "reason": f"Ya existe en {target_sub}"})
                    continue

                if not req.dry_run:
                    os.makedirs(dest_dir, exist_ok=True)
                    shutil.move(full_p, dst)
                    new_rel = os.path.relpath(dst, sdir)
                    with conn:
                        for old_k, new_k in ((rel_p.replace("/", "\\"), new_rel.replace("/", "\\")), (rel_p.replace("\\", "/"), new_rel.replace("\\", "/"))):
                            conn.execute("UPDATE parse_stats SET filename = ? WHERE filename = ?", (new_k, old_k))
                            conn.execute("UPDATE parse_stats SET filename = REPLACE(filename, ?, ?) WHERE filename LIKE ?", (old_k + " -> ", new_k + " -> ", old_k + " -> %"))
                            conn.execute("UPDATE sniff_files SET filename = ? WHERE filename = ?", (new_k, old_k))
                            conn.execute("UPDATE sniff_files SET filename = REPLACE(filename, ?, ?) WHERE filename LIKE ?", (old_k + " -> ", new_k + " -> ", old_k + " -> %"))
                        conn.execute("DELETE FROM file_build_cache WHERE filename = ?", (rel_p,))

                moved.append({
                    "from": rel_p.replace("\\", "/"),
                    "to": f"{target_sub}/{fn}",
                    "build": detected
                })

    if moved and not req.dry_run:
        from routers.telemetry import _library_stats
        _library_stats.cache_clear()

    return {"moved_count": len(moved), "skipped_count": len(skipped), "moved": moved[:200], "skipped": skipped[:100]}


@build_opcodes_router.get("/api/compare-builds")
def compare_build_opcodes(build_a: str, build_b: str, refresh: bool = False):
    import json
    ba = build_a.strip()
    bb = build_b.strip()
    if not ba or not bb:
        raise HTTPException(400, "Both build_a and build_b are required.")

    def _load_build_map(b_str: str):
        op_map = {}
        scanned = 0
        # 1. Leer de SQLite (sniff_files + file_opcodes + opcodes) para cubrir builds 100% limpias y con errores
        with closing(get_db()) as conn:
            f_rows = conn.execute(
                "SELECT id FROM sniff_files WHERE filename LIKE ? OR patch LIKE ?",
                (f"%_{b_str}%", f"%{b_str}%")
            ).fetchall()
            if not f_rows:
                f_rows = conn.execute(
                    "SELECT id FROM sniff_files WHERE filename LIKE ?",
                    (f"%{b_str}%",)
                ).fetchall()
            scanned = len(f_rows)
            if f_rows:
                ids = [r["id"] for r in f_rows]
                placeholders = ",".join("?" * len(ids))
                q = f"""
                    SELECT op.opcode, op.opcode_hex, op.direction, SUM(fo.pkt_count) AS total_pkts
                    FROM file_opcodes fo
                    JOIN opcodes op ON op.id = fo.opcode_id
                    WHERE fo.file_id IN ({placeholders})
                    GROUP BY op.id
                """
                for r in conn.execute(q, ids).fetchall():
                    name = r["opcode"]
                    if not name:
                        continue
                    op_map[name] = {
                        "opcode": name,
                        "hex": r["opcode_hex"] or "",
                        "direction": r["direction"] or "",
                        "ok": int(r["total_pkts"] or 0),
                        "errors": 0,
                        "no_struct": 0,
                        "skipped": 0,
                    }

            # 2. Enriquecer con contadores de errores / no_struct si la build tiene cache en build_opcode_cache
            try:
                row_c = conn.execute("SELECT payload_json FROM build_opcode_cache WHERE build = ?", (b_str,)).fetchone()
                if row_c and row_c["payload_json"]:
                    cached = json.loads(row_c["payload_json"])
                    scanned = max(scanned, int(cached.get("scanned_files") or 0))
                    for item in (cached.get("opcodes") or []):
                        name = item.get("opcode")
                        if not name:
                            continue
                        cur = op_map.setdefault(name, {
                            "opcode": name,
                            "hex": item.get("hex") or item.get("opcode_hex") or "",
                            "direction": item.get("direction") or "",
                            "ok": int(item.get("ok") or 0),
                            "errors": 0,
                            "no_struct": 0,
                            "skipped": 0,
                        })
                        if not cur["hex"]:
                            cur["hex"] = item.get("hex") or item.get("opcode_hex") or ""
                        cur["errors"] = int(item.get("errors") or 0)
                        cur["no_struct"] = int(item.get("no_struct") or 0)
                        cur["skipped"] = int(item.get("skipped") or 0)
                        if cur["ok"] == 0 and (item.get("ok") or 0) > 0:
                            cur["ok"] = int(item.get("ok") or 0)
            except Exception:
                pass
        return op_map, scanned

    map_a, scanned_a = _load_build_map(ba)
    map_b, scanned_b = _load_build_map(bb)
    all_ops = sorted(set(map_a.keys()) | set(map_b.keys()))

    def _status_of(it):
        if not it:
            return "missing"
        if (it.get("errors") or 0) > 0:
            return "errors"
        if (it.get("no_struct") or 0) > 0:
            return "no_struct"
        if (it.get("skipped") or 0) > 0 and (it.get("ok") or 0) == 0:
            return "skipped"
        return "ok"

    diffs = []
    counts = {"fixed": 0, "regressed": 0, "added": 0, "removed": 0, "hex_changed": 0, "unchanged": 0}

    for op in all_ops:
        a = map_a.get(op)
        b = map_b.get(op)
        st_a = _status_of(a)
        st_b = _status_of(b)
        hex_a = (a.get("hex") or "") if a else ""
        hex_b = (b.get("hex") or "") if b else ""

        if not a and b:
            kind = "added"
        elif a and not b:
            kind = "removed"
        elif st_a in ("errors", "no_struct") and st_b == "ok":
            kind = "fixed"
        elif st_a == "ok" and st_b in ("errors", "no_struct"):
            kind = "regressed"
        elif hex_a and hex_b and hex_a.lower() != hex_b.lower():
            kind = "hex_changed"
        else:
            kind = "unchanged"

        counts[kind] += 1
        diffs.append({
            "opcode": op,
            "kind": kind,
            "hex_a": hex_a,
            "hex_b": hex_b,
            "a": {"ok": a.get("ok", 0), "errors": a.get("errors", 0), "no_struct": a.get("no_struct", 0)} if a else None,
            "b": {"ok": b.get("ok", 0), "errors": b.get("errors", 0), "no_struct": b.get("no_struct", 0)} if b else None,
        })

    return {
        "build_a": ba,
        "build_b": bb,
        "scanned_a": scanned_a,
        "scanned_b": scanned_b,
        "counts": counts,
        "items": diffs
    }
