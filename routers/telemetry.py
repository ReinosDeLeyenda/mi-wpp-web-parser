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
            return {"status": "empty", "disk_mb": disk_mb, "summary": "Archivo vacio o contenedor corrupto (0 archivos extraidos)."}

        fn0, fp0, sz0 = all_inner[0]
        raw_head = open(fp0, "rb").read(120)
        hdr_hex = raw_head[:24].hex(" ")
        ascii_preview = raw_head.decode("utf-8", errors="replace").replace("\r", "").replace("\n", " ")[:100]

        ext = extract_sniffs_from_archive(full_p, work)
        if not ext:
            files_desc = ", ".join(f"{n} ({s} MB)" for n, _, s in all_inner)
            return {
                "status": "non_sniff",
                "disk_mb": disk_mb,
                "inner_files": files_desc,
                "header_hex": hdr_hex,
                "ascii_preview": ascii_preview,
                "wpp_output": "No es un archivo de red parseable por WPP (ej. volcado .sql, video .mp4, log o texto)."
            }

        r = subprocess.run(
            [cfg["wpp_path"], "--DumpFormat=1", "--SQLOutputFlag=0", "--DBEnabled=false", "--StatsOutput=false", ext[0]],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=40
        )
        lines = [l.strip() for l in ((r.stdout or "") + "\n" + (r.stderr or "")).splitlines() if l.strip() and not l.startswith("Loading module")]
        tail_msg = "\n".join(lines[:8]) if lines else "WPP termino sin salida."
        return {
            "status": "ok",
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
