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
from fastapi import APIRouter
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
from pydantic import BaseModel
diagnostics_router = APIRouter()

class ForceTimeoutReq(BaseModel):
    rel_path: str

@diagnostics_router.get("/api/timeout-sniffs")
def get_timeout_sniffs():
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    sep = " -" + chr(62) + " "
    items = []
    if not sdir:
        return {"count": 0, "items": []}
    with closing(get_db()) as conn:
        rows = conn.execute("SELECT filename, error_msg FROM parse_stats WHERE status='error' AND LOWER(error_msg) LIKE '%timeout%' ORDER BY updated_at DESC").fetchall()
    seen = set()
    for row in rows:
        name = row["filename"].split(sep, 1)[0]
        if name in seen:
            continue
        seen.add(name)
        try:
            path = within_root(sdir, name)
            if os.path.isfile(path):
                items.append({"rel_path": name, "reason": row["error_msg"],
                              "size_mb": round(os.path.getsize(path) / 1024**2, 2)})
        except (OSError, HTTPException):
            logging.warning("Timeout entry unavailable: %s", name)
    return {"count": len(items), "items": items}

@diagnostics_router.post("/api/force-parse-timeout")
@library_change()
def force_parse_timeout_sniff(req: ForceTimeoutReq):
    from fastapi import HTTPException
    from parser_engine import process_single_entry
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    full_p = within_root(sdir, req.rel_path)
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

@diagnostics_router.post("/api/diagnose-sniff")
@library_change()
def diagnose_sniff_error(req: ForceTimeoutReq):
    import tempfile, subprocess
    from fastapi import HTTPException
    from parsers.archives import extract_all_nested, RAW_SNIFF_EXTS
    from parser_engine import choose_archive_member
    cfg = load_config()
    sdir = cfg["sniffs_dir"]
    source, _, member = req.rel_path.partition(" -> ")
    full_p = within_root(sdir, source)
    if not os.path.isfile(full_p):
        raise HTTPException(404, "File unavailable.")
    disk_mb = round(os.path.getsize(full_p) / 1024**2, 2)
    os.makedirs(cfg["temp_dir"], exist_ok=True)
    work = tempfile.mkdtemp(dir=cfg["temp_dir"])
    try:
        if full_p.lower().endswith(ARCHIVE_EXTS):
            files = extract_all_nested(full_p, work)
            if member:
                files = [choose_archive_member(files, work, member)]
        else:
            files = [shutil.copy2(full_p, work)]
        ext = [path for path in files if path.lower().endswith(RAW_SNIFF_EXTS)]
        if len(ext) > 1:
            raise HTTPException(409, "Choose an individual archive member for diagnosis.")
        all_inner = [(os.path.basename(path), path, round(os.path.getsize(path) / 1024**2, 2))
                     for path in (ext or files)]
        if not all_inner:
            return {"status": "empty", "repair_state": "IRREPARABLE", "repair_hint": "IRREPARABLE (contenedor vacio)", "disk_mb": disk_mb, "summary": "Archivo vacio o contenedor corrupto (0 archivos extraidos)."}

        fn0, fp0, sz0 = all_inner[0]
        with open(fp0, "rb") as source_file:
            raw_head = source_file.read(120)
        hdr_hex = raw_head[:24].hex(" ")
        ascii_preview = raw_head.decode("utf-8", errors="replace").replace("\r", "").replace("\n", " ")[:100]

        if not ext:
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
                if os.path.getsize(fp0) <= 8 * 1024**2:
                    import base64, mimetypes
                    media_type = "video"
                    mime = mimetypes.guess_type(fn0)[0] or "video/mp4"
                    with open(fp0, "rb") as video:
                        media_url = f"data:{mime};base64," + base64.b64encode(video.read()).decode("ascii")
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
                "summary": content_block, "wpp_output": content_block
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
                _c_upd.execute("DELETE FROM parse_stats WHERE filename = ? AND status = 'error'", (req.rel_path,))
                _c_upd.commit()
                _c_upd.close()
            except Exception:
                pass
        elif os.path.getsize(fp0) == 0 or "irreparable" in prev_err or "roto" in prev_err:
            is_repairable = False
            repair_hint = "ROTO / CORRUPTO (cabecera PKT daÃ±ada o archivo vacio)"
            try:
                _c_upd = get_db()
                _c_upd.execute("UPDATE parse_stats SET error_msg = ? WHERE filename = ?", ("Roto / Corrupto (cabecera PKT daÃ±ada o archivo vacio).", req.rel_path))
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
    except HTTPException:
        raise
    except subprocess.TimeoutExpired:
        return {"status": "timeout", "disk_mb": disk_mb, "summary": "WowPacketParser supero 40s de diagnostico (bucle infinito en esta build)."}
    except Exception as ex:
        return {"status": "error", "disk_mb": disk_mb, "summary": str(ex)}
    finally:
        parsed_preview = ""
        try:
            for r_dir, _, r_files in os.walk(work):
                for pf in r_files:
                    if pf.endswith("_parsed.txt"):
                        p_full = os.path.join(r_dir, pf)
                        with open(p_full, "r", encoding="utf-8", errors="replace") as f_txt:
                            content = f_txt.read(65536)
                        if content.strip():
                            parsed_preview = "\n\n=== CONTENIDO / OPCODES PARSEADOS ===\n" + content.strip()
                        break
                if parsed_preview:
                    break
        except Exception:
            pass
        shutil.rmtree(work, ignore_errors=True)

class DeleteErrorSniffReq(BaseModel):
    rel_path: str
    delete_disk: bool = False
    force: bool = False

@diagnostics_router.post("/api/delete-error-sniff")
@library_change()
def delete_error_sniff(req: DeleteErrorSniffReq):
    from database import load_config
    rel = req.rel_path.strip().lstrip("/\\")
    rel_win = rel.replace("/", "\\")
    rel_pos = rel.replace("\\", "/")
    base_fn = os.path.basename(rel_win)
    with closing(get_db()) as conn, conn:
        rows = conn.execute(
            """SELECT rowid, filename, status FROM parse_stats
               WHERE filename IN (?, ?) OR filename LIKE ? OR filename LIKE ? OR filename LIKE ?""",
            (rel_win, rel_pos, rel_win + " -> %", rel_pos + " -> %", "%\\" + base_fn + "%")
        ).fetchall()
        sf_rows = conn.execute(
            """SELECT id FROM sniff_files
               WHERE filename IN (?, ?) OR filename LIKE ? OR filename LIKE ? OR filename LIKE ?""",
            (rel_win, rel_pos, rel_win + " -> %", rel_pos + " -> %", "%\\" + base_fn + "%")
        ).fetchall()
        if not rows and not sf_rows:
            if not req.delete_disk:
                return {"status": "deleted", "deleted_rows": 0, "quarantined": None}
            raise HTTPException(409, "This error is no longer current.")
        if req.delete_disk and not req.force and any(r["status"] == "ok" for r in rows):
            raise HTTPException(409, "This error is no longer current.")
        quarantined_id = None
        if req.delete_disk:
            cfg = load_config()
            sdir = cfg.get("sniffs_dir") or ""
            outer = rel_win.split(" -> ")[0].strip()
            target = within_root(sdir, outer)
            if os.path.isfile(target):
                quarantined_id = quarantine(sdir, outer)
        if rows:
            conn.executemany("DELETE FROM parse_stats WHERE rowid = ?", [(r["rowid"],) for r in rows])
        if sf_rows:
            sf_ids = [(r["id"],) for r in sf_rows]
            conn.executemany("DELETE FROM file_opcodes WHERE file_id = ?", sf_ids)
            conn.executemany("DELETE FROM sniff_files WHERE id = ?", sf_ids)
        try:
            conn.execute(
                "DELETE FROM packets_index WHERE filename IN (?, ?) OR filename LIKE ? OR filename LIKE ? OR filename LIKE ?",
                (rel_win, rel_pos, rel_win + " -> %", rel_pos + " -> %", "%\\" + base_fn + "%")
            )
            conn.execute("DELETE FROM file_build_cache WHERE filename LIKE ?", ("%" + base_fn + "%",))
        except Exception:
            pass
    from routers.telemetry import _library_stats
    _library_stats.cache_clear()
    return {"status": "deleted", "deleted_rows": len(rows) + len(sf_rows), "quarantined": quarantined_id}

@diagnostics_router.post("/api/open-folder")
def open_sniff_folder(req: ForceTimeoutReq):
    import subprocess
    from fastapi import HTTPException
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    full_p = within_root(sdir, req.rel_path.split(" -> ", 1)[0])
    if os.path.isfile(full_p):
        subprocess.Popen(["explorer.exe", "/select,", full_p])
        return {"status": "ok", "opened": full_p}
    parent = os.path.dirname(full_p)
    if os.path.isdir(parent):
        subprocess.Popen(["explorer.exe", parent])
        return {"status": "ok", "opened": parent}
    raise HTTPException(status_code=404, detail="Ruta no encontrada en disco.")


@diagnostics_router.get("/api/error-breakdown")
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

