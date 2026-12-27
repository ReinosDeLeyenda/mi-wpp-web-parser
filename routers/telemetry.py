from fastapi import Request
import re
from routers.ram_utils import save_ram_samples
import statistics
import os, shutil, asyncio, threading
from fastapi import APIRouter
from database import get_db, load_config
from parser_engine import SNIFF_EXTS, ARCHIVE_EXTS
from routers.ram_utils import get_process_ram_gb, record_and_summarize_ram, clear_ram_history, cleanup_orphan_temps
from routers.junk_cleaner import junk_router, is_non_sniff_junk
from routers.corrupt_repair import repair_router

telemetry_router = APIRouter()
telemetry_router.include_router(junk_router)
telemetry_router.include_router(repair_router)

ACTIVE_BATCH_FILES = set()
ACTIVE_BATCH_LOCK = threading.Lock()
SHUTDOWN_FLAG = {"requested": False}

def get_real_active_tasks(temp_dir: str) -> list[str]:
    with ACTIVE_BATCH_LOCK:
        batch_items = [os.path.basename(p) for p in sorted(ACTIVE_BATCH_FILES)]
    items = []
    try:
        if temp_dir and os.path.isdir(temp_dir):
            for entry in os.listdir(temp_dir):
                if entry.startswith("idx_"):
                    sub = os.path.join(temp_dir, entry)
                    if os.path.isdir(sub):
                        found_name = entry
                        for _, _, fs in os.walk(sub):
                            for fn in fs:
                                if fn.lower().endswith((".pkt", ".txt", ".7z", ".zip")) and not fn.endswith("_parsed.txt"):
                                    found_name = fn
                                    break
                        items.append(found_name)
    except Exception:
        pass
    if not batch_items and not items:
        return []
    if not items:
        items = batch_items
    return list(dict.fromkeys(items))

@telemetry_router.post("/api/reset-ram-stats")
def reset_ram_stats():
    clear_ram_history()
    return {"status": "ok"}

@telemetry_router.get("/api/system-stats")
def get_system_stats():
    cfg = load_config()
    ram_used_gb = get_process_ram_gb()
    ram_limit_gb = float(cfg.get("max_ram_gb", 8.0) or 8.0)
    ram_avail_gb = round(max(0.0, ram_limit_gb - ram_used_gb), 2)
    max_workers = max(1, int(cfg.get("workers", 8) or 8))
    temp_dir = cfg.get("temp_dir", "")
    with ACTIVE_BATCH_LOCK:
        batch_active_cnt = len(ACTIVE_BATCH_FILES)
    idx_dirs_cnt = sum(1 for e in os.listdir(temp_dir) if e.startswith("idx_") and os.path.isdir(os.path.join(temp_dir, e))) if temp_dir and os.path.isdir(temp_dir) else 0
    active_workers = min(max_workers, max(batch_active_cnt, idx_dirs_cnt))
    temp_total_gb, temp_free_gb = 0.0, 0.0
    try:
        if temp_dir and os.path.isdir(temp_dir):
            du = shutil.disk_usage(temp_dir)
            temp_total_gb = round(du.total / (1024 ** 3), 2)
            temp_free_gb = round(du.free / (1024 ** 3), 2)
    except Exception:
        pass
    parsed_count, indexed_bases, partial_errors_count, partial_errors_list = 0, set(), 0, []
    sep = " -" + chr(62) + " "
    try:
        conn = get_db()
        rows = conn.execute("SELECT filename FROM sniff_files").fetchall()
        parsed_count = len(rows)
        for r in rows:
            fn = r["filename"]
            if fn:
                indexed_bases.add(fn)
                if sep in fn:
                    indexed_bases.add(fn.split(_sep, 1)[0])
        cols = [r[1] for r in conn.execute("PRAGMA table_info(sniff_files)").fetchall()]
        conds = []
        if "status" in cols: conds.append("LOWER(COALESCE(status,'')) IN ('partial','error','incomplete','warn','warning')")
        if "error" in cols: conds.append("COALESCE(error,'') != ''")
        if "errors" in cols: conds.append("COALESCE(errors,0) > 0")
        if "progress" in cols: conds.append("(progress IS NOT NULL AND progress > 0 AND progress < 100)")
        if "packets" in cols: conds.append("(packets IS NOT NULL AND packets = 0)")
        try:
            _sdir = load_config().get("sniffs_dir", "")
            _sep = " -" + chr(62) + " "
            ps_bad = conn.execute("SELECT filename, error_msg FROM parse_stats WHERE status = 'error' ORDER BY updated_at DESC").fetchall()
            if ps_bad:
                partial_errors_count = len(ps_bad)
                partial_errors_list = []
                for r in ps_bad[:300]:
                    fn = r["filename"]
                    if not fn:
                        continue
                    base_p = os.path.join(_sdir, fn.split(_sep, 1)[0]) if _sdir else ""
                    sz_str = ""
                    if _sdir and base_p and os.path.isfile(base_p):
                        b = os.path.getsize(base_p)
                        sz_str = f" [{b / (1024*1024):.2f} MB]" if b >= 1024*1024 else f" [{b / 1024:.1f} KB]"
                    partial_errors_list.append(f"{fn}{sz_str} ({r['error_msg'] or 'Error'})")
        except Exception:
            pass
        if not partial_errors_count and conds:
            bad = conn.execute(f"SELECT filename FROM sniff_files WHERE {' OR '.join(conds)}").fetchall()
            partial_errors_count = len(bad)
            partial_errors_list = [str(r["filename"]) for r in bad[:200] if r["filename"]]
        conn.close()
    except Exception:
        pass
    unparsed_count = 0
    try:
        sniffs_dir = cfg.get("sniffs_dir", "")
        if sniffs_dir and os.path.isdir(sniffs_dir):
            for root_d, _, fnames in os.walk(sniffs_dir):
                for fn in fnames:
                    low = fn.lower()
                    if low.endswith(SNIFF_EXTS + ARCHIVE_EXTS) and not is_non_sniff_junk(low):
                        if os.path.relpath(os.path.join(root_d, fn), sniffs_dir) not in indexed_bases:
                            unparsed_count += 1
    except Exception:
        pass

    packet_stats = {"min": 0, "max": 0, "avg": 0, "median": 0, "files": 0, "tiny_count": 0, "tiny_list": []}
    try:
        conn = get_db()
        rows_p = conn.execute("""
            SELECT sf.id, sf.filename, SUM(fo.pkt_count) AS pkts
            FROM sniff_files sf
            JOIN file_opcodes fo ON sf.id = fo.file_id
            GROUP BY sf.id
            HAVING pkts > 0
        """).fetchall()
        valid_vals = [int(r["pkts"]) for r in rows_p if int(r["pkts"]) > 5]
        tiny_rows = [r for r in rows_p if int(r["pkts"]) <= 5]
        base_vals = valid_vals if valid_vals else [int(r["pkts"]) for r in rows_p]
        if base_vals:
            packet_stats = {
                "min": min(base_vals),
                "max": max(base_vals),
                "avg": round(statistics.mean(base_vals)),
                "median": round(statistics.median(base_vals)),
                "files": len(base_vals),
                "tiny_count": len(tiny_rows),
                "tiny_list": [f"[{r['pkts']} pkts] {r['filename']}" for r in sorted(tiny_rows, key=lambda x: int(x["pkts"]))[:200]],
            }
        conn.close()
    except Exception:
        pass


    format_counts = {}
    try:
        conn = get_db()
        for r in conn.execute("SELECT filename FROM sniff_files").fetchall():
            fn = (r["filename"] or "").lower()
            target = fn.split(sep, 1)[1] if sep in fn else fn
            if ".awps" in target:
                k = "AWPS"
            elif ".sqlite" in target or ".db" in target:
                k = "SQLITE"
            elif ".bin" in target:
                k = "BIN"
            elif ".txt" in target:
                k = "TXT"
            else:
                k = "PKT"
            format_counts[k] = format_counts.get(k, 0) + 1
        conn.close()
    except Exception:
        pass

    return {
        "ram_used_gb": ram_used_gb, "ram_avail_gb": ram_avail_gb, "ram_limit_gb": ram_limit_gb,
        "ram_stats": record_and_summarize_ram(ram_used_gb), "packet_stats": packet_stats, "format_counts": format_counts,
        "active_workers": active_workers, "max_workers": max_workers,
        "active_sniffs": get_real_active_tasks(temp_dir),
        "temp_total_gb": temp_total_gb, "temp_free_gb": temp_free_gb,
        "parsed_sniffs": parsed_count, "unparsed_sniffs": unparsed_count,
        "partial_errors": partial_errors_count, "partial_errors_list": partial_errors_list,
    }

@telemetry_router.post("/api/graceful-shutdown")
async def graceful_shutdown():
    SHUTDOWN_FLAG["requested"] = True
    try:
        save_ram_samples()
    except Exception:
        pass
    td = load_config().get("temp_dir", "")
    last_shown = None
    waited = 0.0
    while waited < 600.0:
        active = get_real_active_tasks(td)
        if active != last_shown:
            if active:
                print(f"[Apagado] Esperando a que acaben ({len(active)}): " + ", ".join(active), flush=True)
            else:
                print("[Apagado] Todos los sniffs activos han finalizado. Cerrando servidor...", flush=True)
            last_shown = list(active)
        if not active:
            await asyncio.sleep(1.5)
            if not get_real_active_tasks(td):
                break
        await asyncio.sleep(0.8)
        waited += 0.8
    cleanup_orphan_temps(td, max_age_sec=0)
    threading.Timer(0.8, lambda: os._exit(0)).start()
    return {"status": "ok"}

@telemetry_router.get("/api/build-stats")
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
            if b_tag not in builds_map:
                builds_map[b_tag] = {"build": b_tag, "sniffs": 0, "ok": 0, "skipped": 0, "errors": 0, "no_struct": 0}
            e = builds_map[b_tag]
            e["sniffs"] += 1
            e["ok"] += int(r["parsed_ok"] or 0)
            e["skipped"] += int(r["skipped"] or 0)
            e["errors"] += int(r["parsed_err"] or 0)
            e["no_struct"] += int(r["no_struct"] or 0)
    except Exception:
        pass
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

@telemetry_router.get("/api/timeout-sniffs")
def get_timeout_sniffs():
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    sep = " -" + chr(62) + " "
    items = []
    try:
        conn = get_db()
        rows = conn.execute("SELECT filename, error_msg, updated_at FROM parse_stats WHERE status = 'error' AND LOWER(COALESCE(error_msg,'')) LIKE '%timeout%' ORDER BY updated_at DESC").fetchall()
        conn.close()
        seen = set()
        for r in rows:
            fn = str(r["filename"] or "")
            base_rel = fn.split(_sep, 1)[0]
            if not base_rel or base_rel in seen:
                continue
            seen.add(base_rel)
            full_p = os.path.join(_sdir, base_rel)
            if os.path.isfile(full_p):
                sz_mb = round(os.path.getsize(full_p) / (1024 * 1024), 2)
                items.append({"rel_path": base_rel, "reason": r["error_msg"] or "Timeout", "size_mb": sz_mb})
    except Exception:
        pass
    return {"count": len(items), "items": items}

@telemetry_router.post("/api/force-parse-timeout")
def force_parse_timeout_sniff(req: ForceTimeoutReq):
    from fastapi import HTTPException
    from parser_engine import process_single_entry
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    full_p = os.path.join(_sdir, req.rel_path)
    if not os.path.isfile(full_p):
        raise HTTPException(status_code=404, detail="Archivo no encontrado en disco.")
    pkts = process_single_entry(req.rel_path, cfg["wpp_path"], sdir, cfg["temp_dir"], force_no_timeout=True)
    return {"status": "ok", "rel_path": req.rel_path, "packets": pkts}


def _find_repaired_sibling(sdir: str, rel_path: str, inner_fn: str = ""):
    full_p = os.path.join(sdir, rel_path)
    parent_dir = os.path.dirname(full_p)
    if not os.path.isdir(parent_dir):
        return None
    stems = set()
    for candidate_name in (os.path.basename(rel_path), inner_fn):
        if not candidate_name:
            continue
        base = candidate_name
        for ext in (".pkt.7z", ".pkt.zip", ".pkt.gz", ".7z", ".zip", ".gz", ".rar", ".pkt"):
            if base.lower().endswith(ext):
                base = base[:-len(ext)]
                break
        if base:
            stems.add(base.lower())

    valid_suffixes = ("_fixed.pkt", "_fixed.pkt.7z", "_fixed.7z", "_fixed.pkt.zip", "_fixed.zip", "_fixed.pkt.gz", "_fixed.gz")
    for fn in os.listdir(parent_dir):
        low = fn.lower()
        for st in stems:
            for suf in valid_suffixes:
                if low == st + suf:
                    sib_full = os.path.join(parent_dir, fn)
                    sib_rel = os.path.relpath(sib_full, sdir)
                    sz_mb = round(os.path.getsize(sib_full) / (1024 * 1024), 2)
                    conn = get_db()
                    sep = " -" + chr(62) + " "
                    row = conn.execute("SELECT id FROM sniff_files WHERE filename = ? OR filename LIKE ?", (sib_rel, sib_rel + sep + "%")).fetchone()
                    conn.close()
                    return {"rel_path": sib_rel, "filename": fn, "size_mb": sz_mb, "indexed": bool(row)}
    return None

@telemetry_router.post("/api/diagnose-sniff")
def diagnose_sniff_error(req: ForceTimeoutReq):
    import tempfile, shutil, subprocess
    from fastapi import HTTPException
    from parser_engine import extract_sniffs_from_archive
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    full_p = os.path.join(sdir, req.rel_path)
    if not os.path.isfile(full_p):
        raise HTTPException(status_code=404, detail="Archivo no encontrado en disco.")

    disk_mb = round(os.path.getsize(full_p) / (1024 * 1024), 2)
    work = tempfile.mkdtemp(dir=cfg.get("temp_dir") or None)
    try:
        # Listar todo el contenido real del contenedor (incluso .sql, .mp4, .txt, etc.)
        if full_p.lower().endswith((".7z", ".zip", ".rar")):
            subprocess.run(["7z", "e", full_p, f"-o{work}", "-y"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=30)
        elif full_p.lower().endswith(".gz") and not full_p.lower().endswith(".tar.gz"):
            import gzip
            out_name = os.path.basename(full_p)[:-3] or "inner.pkt"
            with gzip.open(full_p, "rb") as fin, open(os.path.join(work, out_name), "wb") as fout:
                shutil.copyfileobj(fin, fout)
        else:
            shutil.copy2(full_p, os.path.join(work, os.path.basename(full_p)))

        all_inner = []
        for r, _, fs in os.walk(work):
            for fn in fs:
                fp = os.path.join(r, fn)
                all_inner.append((fn, fp, round(os.path.getsize(fp) / (1024 * 1024), 2)))

        if not all_inner:
            return {"status": "empty", "repair_state": "IRREPARABLE", "repair_hint": "IRREPARABLE (contenedor vacio)", "disk_mb": disk_mb, "summary": "Archivo vacio o contenedor corrupto (0 archivos extraidos)."}

        fn0, fp0, sz0 = all_inner[0]
        raw_head = open(fp0, "rb").read(120)
        hdr_hex = raw_head[:24].hex(" ")
        ascii_preview = raw_head.decode("utf-8", errors="replace").replace("\r", "").replace("\n", " ")[:100]

        ext = extract_sniffs_from_archive(full_p, work)
        if not ext:
            from urllib.parse import quote
            files_desc = ", ".join(f"{n} ({s} MB)" for n, _, s in all_inner)
            low_fn0 = fn0.lower()
            is_img = low_fn0.endswith((".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp")) or raw_head.startswith((b"\x89PNG", b"\xff\xd8\xff", b"GIF8", b"RIFF"))
            is_vid = low_fn0.endswith((".mp4", ".webm", ".mkv", ".avi", ".mov")) or (len(raw_head) >= 8 and raw_head[4:8] == b"ftyp")
            is_text = (not is_img and not is_vid) and (low_fn0.endswith((".sql", ".txt", ".log", ".json", ".csv", ".xml", ".md", ".ini", ".cfg")) or raw_head.startswith((b"#", b"--", b"{", b"[", b"<")))

            media_type = ""
            media_url = ""
            if is_img:
                import base64, mimetypes
                media_type = "image"
                mime_img = mimetypes.guess_type(fn0)[0] or "image/png"
                with open(fp0, "rb") as img_f:
                    b64_img = base64.b64encode(img_f.read(5 * 1024 * 1024)).decode("ascii")
                media_url = f"data:{mime_img};base64,{b64_img}"
                content_block = f"Imagen detectada dentro del archivo: {fn0} ({sz0} MB)"
            elif is_vid:
                media_type = "video"
                media_url = f"/api/preview-inner-media?rel_path={quote(req.rel_path)}"
                content_block = f"Video detectado dentro del archivo: {fn0} ({sz0} MB)"
            elif is_text:
                with open(fp0, "rb") as tf:
                    sample_txt = tf.read(16384).decode("utf-8", errors="replace")
                lines_txt = sample_txt.splitlines()[:120]
                content_block = "\n".join(lines_txt)
                if os.path.getsize(fp0) > 16384 or len(sample_txt.splitlines()) > 120:
                    content_block += "\n\n... [Vista previa de las primeras 120 lineas / 16 KB] ..."
            else:
                content_block = "Archivo binario no parseable por WPP (sin vista previa multimedia disponible)."

            try:
                _c_upd = get_db()
                _c_upd.execute("UPDATE parse_stats SET error_msg = ? WHERE filename = ?", (f"No es Sniff ({fn0}).", req.rel_path))
                _c_upd.commit()
                _c_upd.close()
            except Exception:
                pass
            return {
                "status": "non_sniff", "repair_state": "NO ES SNIFF", "repair_hint": "NO ES SNIFF (volcado .sql / texto / multimedia, no es captura de red)",
                "disk_mb": disk_mb,
                "inner_files": files_desc,
                "header_hex": hdr_hex,
                "ascii_preview": ascii_preview,
                "media_type": media_type,
                "media_url": media_url,
                "wpp_output": content_block
            }

        r = subprocess.run(
            [cfg["wpp_path"], "--DumpFormat=1", "--SQLOutputFlag=0", "--DBEnabled=false", "--StatsOutput=false", ext[0]],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=40
        )
        lines = [l.strip() for l in ((r.stdout or "") + "\n" + (r.stderr or "")).splitlines() if l.strip() and not l.startswith("Loading module")]
        tail_msg = "\n".join(lines[:8]) if lines else "WPP termino sin salida."
        # Evaluar si el fallo es reparable automaticamente
        is_repairable = False
        repair_hint = "No reparable automaticamente"
        low_out = tail_msg.lower()
        conn_chk = get_db()
        ps_row = conn_chk.execute("SELECT error_msg FROM parse_stats WHERE filename = ?", (req.rel_path,)).fetchone()
        conn_chk.close()
        prev_err = (ps_row["error_msg"] or "").lower() if ps_row else ""

        if "packets successfully" in low_out and "parsed 0 (" not in low_out:
            is_repairable = True
            repair_hint = "SNIFF SANO (WPP parsea correctamente; falso positivo en BD, listo para reindexar)"
            try:
                _c_upd = get_db()
                _c_upd.execute("DELETE FROM parse_stats WHERE filename = ? AND (packets = 0 OR error_msg IS NOT NULL)", (req.rel_path,))
                _c_upd.commit()
                _c_upd.close()
            except Exception:
                pass
        elif sz0 == 0 or "irreparable" in prev_err or "roto" in prev_err:
            is_repairable = False
            repair_hint = "ROTO / CORRUPTO (cabecera PKT dañada o archivo vacio)"
            try:
                _c_upd = get_db()
                _c_upd.execute("UPDATE parse_stats SET error_msg = ? WHERE filename = ?", ("Roto / Corrupto (cabecera PKT dañada o archivo vacio).", req.rel_path))
                _c_upd.commit()
                _c_upd.close()
            except Exception:
                pass
        elif "invalid locale" in low_out or "endofstream" in low_out or "corrupt" in low_out or "overflow" in low_out:
            is_repairable = True
            repair_hint = "REPARABLE (cabecera locale vacia o paquete final truncado)"
        elif "typeinitializationexception" in low_out or "setbuild" in low_out:
            is_repairable = False
            repair_hint = "BUILD INCOMPATIBLE (necesita soporte en WowPacketParser.exe)"
        elif sz0 == 0:
            is_repairable = False
            repair_hint = "IRREPARABLE (archivo vacio de 0 bytes)"

        sib = _find_repaired_sibling(sdir, req.rel_path, fn0)
        final_state = "YA REPARADO" if sib else ("BUILD INCOMPATIBLE" if "BUILD INCOMPATIBLE" in repair_hint else ("REPARABLE" if is_repairable else "IRREPARABLE"))
        final_hint = f"YA REPARADO -> Existe {sib['filename']} ({sib['size_mb']} MB)" if sib else repair_hint

        return {
            "status": "ok",
            "repair_state": final_state,
            "repair_hint": final_hint,
            "repaired_sibling": sib,
            "disk_mb": disk_mb,
            "inner_files": f"{fn0} ({sz0} MB)",
            "header_hex": hdr_hex,
            "ascii_preview": ascii_preview,
            "wpp_output": tail_msg,
        }
    except subprocess.TimeoutExpired:
        return {"status": "timeout", "disk_mb": disk_mb, "summary": "WowPacketParser supero 40s de diagnostico (bucle infinito en esta build)."}
    except Exception as ex:
        return {"status": "error", "disk_mb": disk_mb, "summary": str(ex)}
    finally:
        shutil.rmtree(work, ignore_errors=True)

class DeleteErrorSniffReq(BaseModel):
    rel_path: str
    delete_disk: bool = False

@telemetry_router.post("/api/delete-error-sniff")
def delete_error_sniff(req: DeleteErrorSniffReq):
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    sep = " -" + chr(62) + " "

    conn = get_db()
    conn.execute("PRAGMA busy_timeout = 30000")
    conn.execute("DELETE FROM parse_stats WHERE filename = ? OR filename LIKE ?", (req.rel_path, req.rel_path + sep + "%"))
    conn.commit()
    conn.close()

    disk_removed = False
    if req.delete_disk and sdir:
        full_p = os.path.join(sdir, req.rel_path)
        if os.path.isfile(full_p):
            try:
                os.remove(full_p)
                disk_removed = True
            except Exception:
                pass

    return {"status": "ok", "rel_path": req.rel_path, "disk_removed": disk_removed}


@telemetry_router.get("/api/export-stats-html")
def export_all_stats_html():
    from fastapi.responses import HTMLResponse
    from datetime import datetime
    import html as html_lib

    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    conn = get_db()
    c = conn.cursor()

    parsed_files = c.execute("SELECT COUNT(*) FROM sniff_files").fetchone()[0]
    row_st = c.execute("""
        SELECT
            SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as err_files,
            COALESCE(SUM(parsed_ok), 0) as ok_pkts,
            COALESCE(SUM(parsed_err), 0) as err_pkts,
            COALESCE(SUM(skipped), 0) as skip_pkts,
            COALESCE(SUM(no_struct), 0) as nostruct_pkts,
            COALESCE(SUM(total_wpp), 0) as tot_wpp
        FROM parse_stats
    """).fetchone()

    failed_rows = c.execute("""
        SELECT filename, error_msg, updated_at
        FROM parse_stats
        WHERE status = 'error'
        ORDER BY updated_at DESC, filename ASC
    """).fetchall()

    imperfect_rows = c.execute("""
        SELECT filename, parsed_ok, parsed_err, skipped, no_struct, total_wpp
        FROM parse_stats
        WHERE status != 'error' AND (parsed_err > 0 OR skipped > 0 OR no_struct > 0)
        ORDER BY (parsed_err + no_struct + skipped) DESC
        LIMIT 500
    """).fetchall()

    all_ps = c.execute("SELECT filename, parsed_ok, parsed_err, skipped, no_struct FROM parse_stats").fetchall()
    conn.close()

    # Agrupar estadisticas por Build
    builds_map = {}
    for r in all_ps:
        fn = str(r["filename"] or "")
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", fn)
        b = m.group(1) if m else "Desconocida"
        if b not in builds_map:
            builds_map[b] = {"build": b, "sniffs": 0, "ok": 0, "skipped": 0, "errors": 0, "no_struct": 0}
        e = builds_map[b]
        e["sniffs"] += 1
        e["ok"] += int(r["parsed_ok"] or 0)
        e["skipped"] += int(r["skipped"] or 0)
        e["errors"] += int(r["parsed_err"] or 0)
        e["no_struct"] += int(r["no_struct"] or 0)

    builds_list = sorted(builds_map.values(), key=lambda x: (x["errors"] + x["skipped"] + x["no_struct"], x["sniffs"]), reverse=True)

    tot_wpp = row_st["tot_wpp"] or 0
    ok_pkts = row_st["ok_pkts"] or 0
    err_pkts = row_st["err_pkts"] or 0
    skip_pkts = row_st["skip_pkts"] or 0
    nostruct_pkts = row_st["nostruct_pkts"] or 0
    def pct(v): return round((v / tot_wpp) * 100, 3) if tot_wpp > 0 else 0.0

    builds_tr = "".join(
        f"<tr><td>{html_lib.escape(b['build'])}</td><td>{b['sniffs']:,}</td><td>{b['ok']:,}</td>"
        f"<td class='warn'>{b['skipped']:,}</td><td class='err'>{b['errors']:,}</td><td class='purp'>{b['no_struct']:,}</td></tr>"
        for b in builds_list
    )

    imp_tr = "".join(
        f"<tr><td>{html_lib.escape(str(r['filename']))}</td><td>{int(r['parsed_ok'] or 0):,}</td>"
        f"<td class='err'>{int(r['parsed_err'] or 0):,}</td><td class='warn'>{int(r['skipped'] or 0):,}</td>"
        f"<td class='purp'>{int(r['no_struct'] or 0):,}</td></tr>"
        for r in imperfect_rows
    )

    err_tr = "".join(
        f"<tr><td>{html_lib.escape(str(r['filename']))}</td><td class='err'>{html_lib.escape(str(r['error_msg'] or 'Error'))}</td></tr>"
        for r in failed_rows
    )

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    doc = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Informe de Estadisticas WPP - {now_str}</title>
<style>
  body {{ background:#0d1117; color:#e6edf3; font-family:system-ui,-apple-system,sans-serif; margin:24px; }}
  h1, h2 {{ color:#58a6ff; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:12px; margin-bottom:20px; }}
  .card {{ background:#161b22; border:1px solid #30363d; border-radius:8px; padding:14px; }}
  .card span {{ color:#8b949e; font-size:12px; display:block; }}
  .card strong {{ font-size:20px; }}
  table {{ width:100%; border-collapse:collapse; background:#161b22; border:1px solid #30363d; margin-bottom:24px; font-size:12.5px; }}
  th, td {{ padding:8px 10px; border-bottom:1px solid #21262d; text-align:left; }}
  th {{ background:#0d1117; color:#8b949e; position:sticky; top:0; }}
  .ok {{ color:#3fb950; }} .err {{ color:#f85149; }} .warn {{ color:#d29922; }} .purp {{ color:#a371f7; }}
</style>
</head>
<body>
  <h1>Informe Global de Sniffs WoW ({now_str})</h1>
  <div class="grid">
    <div class="card"><span>Sniffs Indexados</span><strong class="ok">{parsed_files:,}</strong></div>
    <div class="card"><span>Total Paquetes Procesados</span><strong>{tot_wpp:,}</strong></div>
    <div class="card"><span>Paquetes Validos (OK)</span><strong class="ok">{ok_pkts:,} ({pct(ok_pkts)}%)</strong></div>
    <div class="card"><span>Con Errores</span><strong class="err">{err_pkts:,} ({pct(err_pkts)}%)</strong></div>
    <div class="card"><span>Ignorados (Skipped)</span><strong class="warn">{skip_pkts:,} ({pct(skip_pkts)}%)</strong></div>
    <div class="card"><span>Sin Estructura</span><strong class="purp">{nostruct_pkts:,} ({pct(nostruct_pkts)}%)</strong></div>
  </div>

  <h2>Estadisticas por Build ({len(builds_list)} builds)</h2>
  <table>
    <thead><tr><th>Build</th><th>Sniffs</th><th>OK</th><th>Skipped</th><th>Errores</th><th>Sin Estructura</th></tr></thead>
    <tbody>{builds_tr}</tbody>
  </table>

  <h2>Top Sniffs con Paquetes Erroneos o Sin Estructura ({len(imperfect_rows)})</h2>
  <table>
    <thead><tr><th>Archivo</th><th>OK</th><th>Errores</th><th>Skipped</th><th>Sin Estructura</th></tr></thead>
    <tbody>{imp_tr}</tbody>
  </table>

  <h2>Archivos con Error ({len(failed_rows)})</h2>
  <table>
    <thead><tr><th>Archivo</th><th>Detalle del Error</th></tr></thead>
    <tbody>{err_tr}</tbody>
  </table>
</body>
</html>"""

    fname = f"estadisticas_wpp_{datetime.now().strftime('%Y%m%d_%H%M%S')}.html"
    return HTMLResponse(
        content=doc,
        headers={"Content-Disposition": f'attachment; filename="{fname}"'}
    )


@telemetry_router.post("/api/open-folder")
def open_sniff_folder(req: ForceTimeoutReq):
    import subprocess
    from fastapi import HTTPException
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    full_p = os.path.normpath(os.path.join(sdir, req.rel_path))
    if os.path.isfile(full_p):
        subprocess.Popen(["explorer.exe", "/select,", full_p])
        return {"status": "ok", "opened": full_p}
    parent = os.path.dirname(full_p)
    if os.path.isdir(parent):
        subprocess.Popen(["explorer.exe", parent])
        return {"status": "ok", "opened": parent}
    raise HTTPException(status_code=404, detail="Ruta no encontrada en disco.")


@telemetry_router.get("/api/error-breakdown")
def get_error_breakdown():
    conn = get_db()
    rows = conn.execute("SELECT filename, error_msg FROM parse_stats WHERE status = 'error'").fetchall()
    conn.close()

    counts = {
        "Build incompatible": 0,
        "Roto / Corrupto": 0,
        "No es Sniff (.sql / media / vacio)": 0,
        "Timeout WPP": 0,
        "Otros errores": 0,
    }
    for r in rows:
        fn = (r["filename"] or "").lower()
        msg = (r["error_msg"] or "").lower()
        if "build no compatible" in msg or "build incompatible" in msg:
            counts["Build incompatible"] += 1
        elif "timeout" in msg:
            counts["Timeout WPP"] += 1
        elif "no es sniff" in msg or any(k in fn for k in ("_sql", ".sql", "_world.7z", "_wpp.7z", "_hotfixes.7z", "summary.7z", "_info.7z", "_todo.7z", "transcript.7z")):
            counts["No es Sniff (.sql / media / vacio)"] += 1
        elif "roto" in msg or "irreparable" in msg or "corrupt" in msg or "locale" in msg or "sin paquetes validos" in msg:
            counts["Roto / Corrupto"] += 1
        else:
            counts["Otros errores"] += 1

    total = len(rows)
    items = [
        {"category": k, "count": v, "pct": round((v / total) * 100, 1) if total > 0 else 0.0}
        for k, v in counts.items() if v > 0
    ]
    items.sort(key=lambda x: x["count"], reverse=True)
    return {"total": total, "items": items}


BUILD_OP_PROGRESS = {}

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

def _analyze_build_opcodes_and_examples(build_str: str, target_opcode: str = "", target_kind: str = "", force_refresh: bool = False):
    import tempfile, shutil, subprocess, json
    from database import load_config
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
                BUILD_OP_PROGRESS[build_str] = {"done": 1, "total": 1, "current": "Cargado desde caché", "pct": 100}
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
            full_p = os.path.join(sdir, base_rel)
            if full_p not in seen_paths and os.path.isfile(full_p):
                seen_paths.add(full_p)
                sz = os.path.getsize(full_p)
                score = int(r["parsed_err"] or 0) + int(r["skipped"] or 0) + int(r["no_struct"] or 0)
                if sz <= 25 * 1024 * 1024 and score > 0:
                    candidates.append((score, sz, full_p))

    candidates.sort(key=lambda x: (-x[0], x[1]))
    matching_files = [p for _, _, p in candidates[:3]]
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
        work = tempfile.mkdtemp(dir=cfg.get("temp_dir") or None)
        try:
            ext = extract_sniffs_from_archive(full_p, work)
            if not ext:
                continue
            p0 = ext[0]
            wpp_cfg_path = os.path.splitext(cfg["wpp_path"])[0] + ".dll.config"
            orig_wpp_cfg = None
            if os.path.isfile(wpp_cfg_path):
                with open(wpp_cfg_path, "r", encoding="utf-8") as cf:
                    orig_wpp_cfg = cf.read()
                if '<add key="OutputFlag" value="15"/>' in orig_wpp_cfg:
                    with open(wpp_cfg_path, "w", encoding="utf-8") as cf:
                        cf.write(orig_wpp_cfg.replace('<add key="OutputFlag" value="15"/>', '<add key="OutputFlag" value="14"/>'))
            try:
                r1 = subprocess.run(
                    [cfg["wpp_path"], "--DumpFormat=1", "--SQLOutputFlag=0", "--DBEnabled=false", "--StatsOutput=false", p0],
                    capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60
                )
            finally:
                if orig_wpp_cfg is not None:
                    with open(wpp_cfg_path, "w", encoding="utf-8") as cf:
                        cf.write(orig_wpp_cfg)

            txt_p = f"{os.path.splitext(p0)[0]}_parsed.txt"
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
            shutil.rmtree(work, ignore_errors=True)

        if target_opcode and example_found is not None:
            break

    BUILD_OP_PROGRESS[build_str] = {"done": len(matching_files), "total": len(matching_files), "current": "Completado", "pct": 100}
    items = sorted(op_map.values(), key=lambda x: (x["errors"] + x["no_struct"] + x["skipped"]), reverse=True)
    result = {"build": build_str, "scanned_files": scanned_ok, "opcodes": items[:1500], "examples": examples_map, "example": example_found}

    if not target_opcode and scanned_ok > 0:
        try:
            c_cache = get_db()
            c_cache.execute("CREATE TABLE IF NOT EXISTS build_opcode_cache (build TEXT PRIMARY KEY, payload_json TEXT)")
            c_cache.execute("INSERT OR REPLACE INTO build_opcode_cache (build, payload_json) VALUES (?, ?)", (build_str, json.dumps(result)))
            c_cache.commit()
            c_cache.close()
        except Exception:
            pass

    return result

@telemetry_router.get("/api/build-opcodes-progress/{build}")
def get_build_opcodes_progress(build: str):
    return BUILD_OP_PROGRESS.get(build, {"done": 0, "total": 0, "current": "Iniciando...", "pct": 5})

@telemetry_router.get("/api/build-opcodes/{build}")
def get_build_opcodes(build: str, refresh: bool = False):
    return _analyze_build_opcodes_and_examples(build, force_refresh=refresh)

@telemetry_router.get("/api/build-opcode-example")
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



@telemetry_router.post("/api/export-guessed-examples")
async def export_guessed_examples(request: Request):
    import json, re, sqlite3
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
                conn = sqlite3.connect("sniffs.db")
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


@telemetry_router.get("/api/export-build-examples/{build}")
def export_build_category_examples(build: str, per_opcode: int = 5, exclude_opcodes: str = "", opcodes: str = ""):
    import sqlite3, re, json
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
        conn = sqlite3.connect("sniffs.db")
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
        f" EXPORTACION MASIVA POR OPCODE — BUILD {build} (hasta {per_opcode} ejemplos/opcode)",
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

@telemetry_router.get("/api/build-opcode-examples")
def export_single_build_opcode_examples(build: str, opcode: str, limit: int = 5):
    import sqlite3, re
    from fastapi.responses import PlainTextResponse
    from parser_engine import load_packets_list_on_demand

    conn = sqlite3.connect("sniffs.db")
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


@telemetry_router.get("/api/audit-stats")
def get_server_audit_stats(request: Request):
    from fastapi import HTTPException
    from routers import auth_routes
    from audit_logger import ensure_audit_tables
    user = auth_routes.get_current_user(request)
    role = (user.get("role") if user else "").lower()
    if role not in ("owner", "admin"):
        raise HTTPException(status_code=403, detail="Acceso restringido a administradores y propietario.")
    ensure_audit_tables()
    from audit_logger import extract_client_ip, log_audit_event
    cur_ip = extract_client_ip(request)
    conn = get_db()
    recent = conn.execute(
        "SELECT id FROM server_audit_logs WHERE event_type = 'login' AND username = ? AND ip = ? AND created_at >= datetime('now', 'localtime', '-30 minutes')",
        (user.get("username", ""), cur_ip)
    ).fetchone()
    if not recent:
        conn.close()
        log_audit_event(request, "login", user.get("username", ""), role, "Sesión activa en servidor")
        conn = get_db()
    logins = [dict(r) for r in conn.execute("SELECT id, username, role, ip, isp, country, created_at FROM server_audit_logs WHERE event_type = 'login' ORDER BY id DESC LIMIT 250").fetchall()]
    sniffs = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'upload_sniff' ORDER BY id DESC LIMIT 250").fetchall()]
    programs = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'upload_program' ORDER BY id DESC LIMIT 250").fetchall()]
    sniff_downloads = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'download_sniff' ORDER BY id DESC LIMIT 250").fetchall()]
    program_downloads = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'download_program' ORDER BY id DESC LIMIT 250").fetchall()]
    failed_logins = [dict(r) for r in conn.execute("SELECT id, username, role, target_item, ip, isp, country, asn, created_at FROM server_audit_logs WHERE event_type = 'failed_login' ORDER BY id DESC LIMIT 250").fetchall()]
    bans = [dict(r) for r in conn.execute("SELECT id, ban_type, target, reason, created_by, created_at FROM security_bans ORDER BY id DESC").fetchall()]
    conn.close()
    return {"status": "ok", "logins": logins, "failed_logins": failed_logins, "sniffs": sniffs, "programs": programs, "sniff_downloads": sniff_downloads, "program_downloads": program_downloads, "bans": bans}

@telemetry_router.post("/api/audit-bans")
async def add_security_ban(request: Request):
    from fastapi import HTTPException
    from routers import auth_routes
    from audit_logger import ensure_audit_tables, invalidate_bans_cache, _normalize_asn
    from database import get_db, DB_WRITE_LOCK
    from datetime import datetime
    import ipaddress

    user = auth_routes.get_current_user(request)
    if not user or user.get("role") not in ("admin", "owner"):
        raise HTTPException(status_code=403, detail="Solo administradores.")

    body = await request.json()
    ban_type = str(body.get("ban_type") or "ip").strip().lower()
    raw_target = str(body.get("target") or "").strip()
    reason = str(body.get("reason") or "").strip()

    if not raw_target:
        raise HTTPException(status_code=400, detail="Debes indicar una IP, rango CIDR o ASN.")

    if ban_type == "asn":
        target = _normalize_asn(raw_target)
        if not target:
            raise HTTPException(status_code=400, detail="Formato de ASN inválido (ej: AS14061 o 14061).")
    else:
        ban_type = "ip"
        try:
            if "/" in raw_target:
                target = str(ipaddress.ip_network(raw_target, strict=False))
            else:
                ip_obj = ipaddress.ip_address(raw_target)
                if ip_obj.is_loopback:
                    raise HTTPException(status_code=400, detail="No puedes banear localhost (127.0.0.1).")
                target = str(ip_obj)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=400, detail="Dirección IP o rango CIDR inválido.")

    ensure_audit_tables()
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO security_bans (ban_type, target, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?)",
                (ban_type, target, reason or "Bloqueado desde Auditoría", user["username"], now_str)
            )
            conn.commit()
        finally:
            conn.close()
    invalidate_bans_cache()
    return {"status": "ok", "ban_type": ban_type, "target": target}

@telemetry_router.delete("/api/audit-bans/{ban_id}")
def remove_security_ban(ban_id: int, request: Request):
    from fastapi import HTTPException
    from routers import auth_routes
    from audit_logger import ensure_audit_tables, invalidate_bans_cache
    from database import get_db, DB_WRITE_LOCK

    user = auth_routes.get_current_user(request)
    if not user or user.get("role") not in ("admin", "owner"):
        raise HTTPException(status_code=403, detail="Solo administradores.")

    ensure_audit_tables()
    with DB_WRITE_LOCK:
        conn = get_db()
        try:
            conn.execute("DELETE FROM security_bans WHERE id = ?", (ban_id,))
            conn.commit()
        finally:
            conn.close()
    invalidate_bans_cache()
    return {"status": "ok"}
