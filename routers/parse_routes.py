from routers.library import library_change
from audit_logger import log_audit_event
from routers import auth_routes
import re, os, time, shutil, threading
import tempfile
from paths import within_root
from collections import deque
from contextlib import closing, ExitStack
from routers.junk_cleaner import CLEANUP_LOCK, quarantine, restore_file, RestoreRequest, check_quarantined_copy
from routers.search_routes import recheck_duplicate, verify_duplicate_deletion
from concurrent.futures import ProcessPoolExecutor, as_completed
from datetime import datetime
from fastapi import APIRouter, Query, HTTPException, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel

from database import get_db, load_config, get_unsupported_builds, mark_build_unsupported, get_previously_failed_files
from parser_engine import (
    SNIFF_EXTS, ARCHIVE_EXTS, ON_DEMAND_CACHE, PARSE_PROGRESS,
    inspect_archive_contents, process_single_entry, extract_sniffs_from_archive, choose_archive_member, mp_worker_process_entry,
)
from routers.telemetry import (
    telemetry_router, ACTIVE_BATCH_FILES, ACTIVE_BATCH_LOCK, SHUTDOWN_FLAG, cleanup_orphan_temps, _library_stats,
)

router = APIRouter()
router.include_router(telemetry_router)
CANCEL_REQUESTED = False


def _is_shutdown_requested(temp_dir: str = "") -> bool:
    try:
        from routers.telemetry import SHUTDOWN_FLAG
        if SHUTDOWN_FLAG.get("requested"):
            return True
    except Exception:
        pass
    if temp_dir:
        try:
            if (Path(temp_dir) / ".shutdown.requested").exists():
                return True
        except Exception:
            pass
    return False

def _is_cancelled() -> bool:
    return CANCEL_REQUESTED or SHUTDOWN_FLAG["requested"]

class BatchParseRequest(BaseModel):
    paths: list[str]

@router.post("/api/cancel-parse")
def cancel_parse():
    global CANCEL_REQUESTED
    CANCEL_REQUESTED = True
    print(">>> Cancelacion solicitada. Deteniendo tras el archivo actual...", flush=True)
    return {"status": "cancelling"}

@router.get("/api/progress")
def get_parse_progress():
    return PARSE_PROGRESS

@router.get("/api/local-sniffs")
def list_local_sniffs(subpath: str = Query("")):
    cfg = load_config()
    sniffs_dir = cfg["sniffs_dir"]
    if not sniffs_dir or not os.path.exists(sniffs_dir):
        return {"error": f"No se puede acceder a la ruta: {sniffs_dir}", "folders": [], "files": []}
    sniffs_dir = within_root(sniffs_dir, "", allow_root=True)
    target_dir = within_root(sniffs_dir, subpath, allow_root=True)
    if not os.path.isdir(target_dir):
        return {"error": f"Subcarpeta no valida: {target_dir}", "folders": [], "files": []}

    conn = get_db()
    imported = {r["filename"]: {"id": r["id"], "expansion": r["expansion"]} for r in conn.execute("SELECT id, filename, expansion FROM sniff_files").fetchall()}
    conn.close()
    sep = " -" + chr(62) + " "
    imported_bases = set(imported.keys()) | {k.split(sep, 1)[0] for k in imported.keys() if sep in k}

    folders, files = [], []
    for entry in sorted(os.scandir(target_dir), key=lambda e: e.name.lower()):
        if entry.is_symlink() or entry.name == ".wpp-quarantine":
            continue
        rel_path = os.path.relpath(entry.path, sniffs_dir)
        if entry.is_dir():
            sub_cnt, imp_cnt, extra_in_archives = 0, 0, 0
            try:
                prefix_dir = rel_path + os.sep
                by_archive = {}
                for k in imported.keys():
                    if k.startswith(prefix_dir) and sep in k:
                        arch_key = k.split(sep, 1)[0]
                        by_archive[arch_key] = by_archive.get(arch_key, 0) + 1
                extra_in_archives = sum(max(0, cnt - 1) for cnt in by_archive.values())
                for root_d, _, fnames in os.walk(entry.path):
                    for fn in fnames:
                        if fn.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and "wowsql" not in fn.lower():
                            sub_cnt += 1
                            if os.path.relpath(os.path.join(root_d, fn), sniffs_dir) in imported_bases:
                                imp_cnt += 1
                    if sub_cnt >= 10000:
                        break
            except Exception:
                pass
            folders.append({
                "name": entry.name, "rel_path": rel_path, "items_count": sub_cnt,
                "imported_count": imp_cnt, "extra_in_archives": extra_in_archives,
            })
        elif entry.is_file() and entry.name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and "wowsql" not in entry.name.lower():
            is_arch = entry.name.lower().endswith(ARCHIVE_EXTS)
            info = imported.get(rel_path)
            size = entry.stat().st_size
            files.append({
                "name": entry.name, "filename": rel_path, "is_archive": is_arch,
                "archive_summary": inspect_archive_contents(entry.path) if is_arch else "",
                "size_bytes": size, "size_mb": round(size / (1024 * 1024), 2),
                "imported": rel_path in imported_bases, "file_id": info["id"] if info else None,
                "expansion": info["expansion"] if info else "all",
            })
    return {"current_subpath": subpath, "folders": folders, "files": files}

@router.post("/api/parse")
@library_change()
def parse_sniff(filename: str = Query(...)):
    cfg = load_config()
    t0 = datetime.now()
    print(f"\033[92m>>> INICIO indexado: {filename}\033[0m", flush=True)
    with ACTIVE_BATCH_LOCK:
        ACTIVE_BATCH_FILES.add(filename)
    try:
        count = process_single_entry(filename, cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"])
    finally:
        with ACTIVE_BATCH_LOCK:
            ACTIVE_BATCH_FILES.discard(filename)
        _library_stats.cache_clear()
        cleanup_orphan_temps(cfg["temp_dir"])
    elapsed = round((datetime.now() - t0).total_seconds(), 2)
    print(f"\033[92m<<< FIN indexado: {filename} ({count:,} pkts en {elapsed:.2f}s)\033[0m", flush=True)
    return {"status": "ok", "files_processed": 1, "packets_imported": count, "elapsed_seconds": elapsed, "processed_files": [filename], "errors": []}
def detect_sniff_format_label(rel_path: str, status_str: str = "") -> str:
    if status_str.startswith("OK:"):
        _ps = status_str.split(":")
        if len(_ps) >= 3 and _ps[2]:
            return _ps[2]
    low = (rel_path or "").lower()
    if ".awps" in low:
        return "AWPS"
    if ".sqlite" in low or ".db" in low:
        return "SQLITE"
    if ".bin" in low:
        return "BIN"
    if ".txt" in low:
        return "TXT"
    if ".pkt" in low:
        return "PKT"
    return "PKT/ARCH"

@router.post("/api/parse-selected")
@library_change()
def parse_selected_items(req: BatchParseRequest, skip_existing: bool = Query(True)):
    global CANCEL_REQUESTED
    if PARSE_PROGRESS.get("active"):
        raise HTTPException(status_code=409, detail="Ya hay un proceso de importacion en curso. Espera a que termine o pulsa Cancelar.")
    CANCEL_REQUESTED = False

    cfg = load_config()
    os.makedirs(cfg["temp_dir"], exist_ok=True)

    cleanup_orphan_temps(cfg.get("temp_dir", ""), max_age_sec=60)
    base_dir = within_root(cfg["sniffs_dir"], "", allow_root=True)
    files = []
    for rel in req.paths:
        ft = within_root(base_dir, rel, allow_root=True)
        if os.path.isfile(ft) and ft.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and "wowsql" not in ft.lower():
            files.append(os.path.relpath(ft, base_dir))
        elif os.path.isdir(ft):
            for r, dirs, fs in os.walk(ft):
                dirs[:] = [d for d in dirs if d != ".wpp-quarantine"]
                for f in sorted(fs):
                    if f.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and "wowsql" not in f.lower():
                        files.append(os.path.relpath(os.path.join(r, f), base_dir))
    unique_files = list(dict.fromkeys(files))

    def extract_build_tag(p_str: str) -> str:
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", p_str)
        return m.group(1) if m else ""

    ignored_builds = get_unsupported_builds(cfg["wpp_path"])
    sep = " -" + chr(62) + " "
    skipped_count = 0
    if skip_existing:
        conn = get_db()
        rows = conn.execute("""
            SELECT f.filename, COALESCE(m.full_text, 0) AS full_text FROM sniff_files f
            LEFT JOIN index_metadata m ON m.file_id=f.id
        """).fetchall()
        conn.close()
        imported_bases = {r["filename"].split(sep, 1)[0] for r in rows}
        if cfg.get("full_text_index"):
            imported_bases.difference_update(r["filename"].split(sep, 1)[0] for r in rows if not r["full_text"])
        failed_prev = get_previously_failed_files()
        failed_bases = failed_prev | {k.split(sep, 1)[0] for k in failed_prev if sep in k}

        pending = []
        for f in unique_files:
            if f in imported_bases or f in failed_bases:
                continue
            b_tag = extract_build_tag(f)
            if b_tag and b_tag in ignored_builds:
                continue
            pending.append(f)
        skipped_count = len(unique_files) - len(pending)
        unique_files = pending

    t0 = datetime.now()
    workers = min(61 if os.name == "nt" else 256, max(1, int(cfg.get("workers", 8))))
    max_ram_gb = max(1.0, float(cfg.get("max_ram_gb", 8.0)))

    file_sizes_map = {rp: (os.path.getsize(os.path.join(base_dir, rp)) if os.path.isfile(os.path.join(base_dir, rp)) else 0) for rp in unique_files}
    total_batch_bytes = sum(file_sizes_map.values())
    total_batch_mb = total_batch_bytes / (1024 * 1024)
    batch_stats = {"done_bytes": 0}

    print(f"\033[92m>>> INICIO bloque ({workers} hilos): {len(unique_files)} pendientes ({total_batch_mb:,.2f} MB totales | omitidos previos: {skipped_count})\033[0m", flush=True)
    PARSE_PROGRESS.update({"active": True, "current": 0, "total": len(unique_files), "sub_pct": 0.05, "current_file": "", "packets": 0})

    total_pkts, ok, errors, processed_list, cancelled = 0, 0, [], [], False
    progress_lock = threading.Lock()
    build_fail_counts = {}
    if ignored_builds:
        _sb = sorted(ignored_builds)
        _sb_preview = ", ".join(_sb[:3]) + (f" y {len(_sb) - 3} mas" if len(_sb) > 3 else "")
        print(f">>> [MEMORIA WPP] Builds no soportadas recordadas ({len(_sb)}): {_sb_preview}", flush=True)
    skipped_by_build = 0

    try:
        raw_items = []
        for rp in unique_files:
            bt = extract_build_tag(rp)
            if bt and bt in ignored_builds:
                PARSE_PROGRESS["current"] += 1
                skipped_by_build += 1
                batch_stats["done_bytes"] += file_sizes_map.get(rp, 0)
            else:
                c_bytes = file_sizes_map.get(rp, 0)
                est_temp = max(120 * 1024 * 1024, int(c_bytes * 48))
                raw_items.append((rp, c_bytes, est_temp))

        sorted_desc = sorted(raw_items, key=lambda x: x[1], reverse=True)
        mid_idx = max(1, len(sorted_desc) // 3)
        big_q = deque(sorted_desc[:mid_idx])
        small_q = deque(sorted_desc[mid_idx:])
        pending_q = deque()
        while big_q or small_q:
            if big_q:
                pending_q.append(big_q.popleft())
            for _ in range(2):
                if small_q:
                    pending_q.append(small_q.popleft())

        SAFETY_FREE_BYTES = int(4.0 * 1024 * 1024 * 1024)
        committed_bytes = 0
        active_futures = {}

        def get_available_temp_bytes() -> int:
            try:
                free_disk = shutil.disk_usage(cfg["temp_dir"]).free
                return max(0, free_disk - SAFETY_FREE_BYTES - committed_bytes)
            except Exception:
                return int(max_ram_gb * 1024 * 1024 * 1024) - committed_bytes


        with ProcessPoolExecutor(max_workers=workers) as executor:
            while pending_q or active_futures:
                if _is_cancelled() or _is_shutdown_requested(cfg.get("temp_dir", "")):
                    try:
                        executor.shutdown(wait=False, cancel_futures=True)
                    except TypeError:
                        executor.shutdown(wait=False)
                    pending_q.clear()
                    cancelled = True
                    break

                while len(active_futures) < workers and pending_q and not _is_cancelled() and not _is_shutdown_requested(cfg.get("temp_dir", "")):
                    if active_futures:
                        from routers.ram_utils import get_process_ram_gb
                        if get_process_ram_gb() >= max_ram_gb:
                            break
                    avail = get_available_temp_bytes()
                    chosen_idx = None
                    for idx, (_rp, _cb, _est) in enumerate(pending_q):
                        if _est <= avail or len(active_futures) == 0:
                            chosen_idx = idx
                            break
                    if chosen_idx is None:
                        break

                    item = pending_q[chosen_idx]
                    del pending_q[chosen_idx]
                    rp, c_bytes, est_temp = item
                    committed_bytes += est_temp
                    sz_mb = round(c_bytes / (1024 * 1024), 2)
                    est_gb = round(est_temp / (1024 ** 3), 2)
                    print(f"  -> [Iniciando | Hilos: {len(active_futures)+1}/{workers} | Est: {est_gb} GB | {sz_mb} MB]\n     {rp}", flush=True)
                    with ACTIVE_BATCH_LOCK:
                        ACTIVE_BATCH_FILES.add(rp)
                    fut = executor.submit(mp_worker_process_entry, (rp, cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"]))
                    active_futures[fut] = (rp, est_temp)

                if not active_futures:
                    time.sleep(0.15)
                    continue
                done_set = set()
                for fut in as_completed(list(active_futures.keys()), timeout=None):
                    done_set.add(fut)
                    break

                for fut in done_set:
                    rp, est_temp = active_futures.pop(fut)
                    committed_bytes = max(0, committed_bytes - est_temp)
                    with ACTIVE_BATCH_LOCK:
                        ACTIVE_BATCH_FILES.discard(rp)
                    cleanup_orphan_temps(cfg["temp_dir"])
                    try:
                        _, p, status = fut.result()
                    except Exception as e:
                        p, status = 0, f"ERR:{e}"

                    with progress_lock:
                        PARSE_PROGRESS["current"] += 1
                        cur_n, tot_n = PARSE_PROGRESS["current"], max(1, PARSE_PROGRESS["total"])
                        f_bytes = file_sizes_map.get(rp, 0)
                        batch_stats["done_bytes"] += f_bytes
                        rem_bytes = max(0, total_batch_bytes - batch_stats["done_bytes"])
                        done_mb = round(f_bytes / (1024 * 1024), 2)
                        rem_mb = rem_bytes / (1024 * 1024)

                        if status.startswith("ERR:"):
                            err_txt = status[4:]
                            errors.append(f"{rp}: {err_txt}")
                            level_tag = "WARNING" if "Build NO Soportada." in err_txt else "ERROR"
                            print(f"{cur_n}/{tot_n} | {level_tag}: {err_txt} | {rp}", flush=True)
                            b_tag = extract_build_tag(rp)
                            if b_tag and b_tag.isdigit() and int(b_tag) >= 40000:
                                build_fail_counts[b_tag] = build_fail_counts.get(b_tag, 0) + 1
                                if level_tag == "WARNING" and build_fail_counts[b_tag] >= 5 and b_tag not in ignored_builds:
                                    ignored_builds.add(b_tag)
                                    mark_build_unsupported(b_tag, cfg["wpp_path"])
                                    print(f">>> [AUTO-OMITIR] Build {b_tag} fallo 5 veces. Guardada en memoria hasta que actualices WPP.", flush=True)
                        else:
                            PARSE_PROGRESS["current_file"] = rp
                            total_pkts += p
                            PARSE_PROGRESS["packets"] = total_pkts
                            ok += 1
                            processed_list.append(rp)
                            pct = (batch_stats["done_bytes"] / total_batch_bytes * 100) if total_batch_bytes > 0 else ((cur_n / tot_n) * 100)
                            elapsed_s = max(0.1, (datetime.now() - t0).total_seconds())
                            eta_sec = int(rem_bytes / (batch_stats["done_bytes"] / elapsed_s)) if (total_batch_bytes > 0 and batch_stats["done_bytes"] > 0) else 0
                            days, rem = divmod(eta_sec, 86400)
                            hours, rem = divmod(rem, 3600)
                            mins, secs = divmod(rem, 60)
                            eta_str = " ".join([x for x in (f"{days}d" if days else "", f"{hours}h" if (hours or days) else "", f"{mins}m" if (mins or hours or days) else "", f"{secs}s") if x]) or "0s"
                            if status.startswith("OK:"):
                                _parts_st = status[3:].split(":")
                                _s = float(_parts_st[0])
                                _m, _rem_s = divmod(_s, 60)
                                item_sec_str = f"{int(_m)}m {_rem_s:.1f}s" if _m >= 1 else f"{_rem_s:.1f}s"
                            else:
                                item_sec_str = "-"
                            print(f"\033[92m\u2714 {cur_n}/{tot_n} ({pct:5.1f}%)\033[0m | {item_sec_str} | {done_mb} MB | {p:,} pkts | Restante: {rem_mb:,.1f} / {total_batch_mb:,.1f} MB | ETA: {eta_str} | [{detect_sniff_format_label(rp, status)}]\n     {rp}", flush=True)
    finally:
        with ACTIVE_BATCH_LOCK:
            ACTIVE_BATCH_FILES.clear()
        _library_stats.cache_clear()
        PARSE_PROGRESS["active"] = False
        CANCEL_REQUESTED = False


    elapsed_b = round((datetime.now() - t0).total_seconds(), 2)
    _bm, _bs = divmod(elapsed_b, 60)
    _bh, _bm = divmod(_bm, 60)
    b_time_str = f"{int(_bh)}h {int(_bm)}m {_bs:.1f}s" if _bh >= 1 else (f"{int(_bm)}m {_bs:.1f}s" if _bm >= 1 else f"{_bs:.1f}s")
    end_color = "\033[93m" if cancelled else "\033[92m"
    end_label = "CANCELADO" if cancelled else "FIN bloque"
    print(f"{end_color}<<< {end_label}: {ok} archivos OK, {len(errors)} errores, {total_pkts:,} pkts en {b_time_str}\033[0m", flush=True)
    return {
        "status": "cancelled" if cancelled else "ok", "cancelled": cancelled,
        "files_processed": ok, "skipped_existing": skipped_count + skipped_by_build,
        "ignored_builds": sorted(ignored_builds), "packets_imported": total_pkts,
        "elapsed_seconds": elapsed_b, "processed_files": processed_list, "errors": errors,
    }

@router.post("/api/parse-all")
@library_change()
def parse_all_sniffs(only_new: bool = Query(True), subpath: str = Query("")):
    cfg = load_config()
    sniffs_dir = within_root(cfg["sniffs_dir"], "", allow_root=True)
    target_dir = within_root(sniffs_dir, subpath, allow_root=True)
    if not os.path.isdir(target_dir):
        raise HTTPException(404, "Capture directory unavailable.")
    cands = [
        os.path.relpath(e.path, sniffs_dir)
        for e in sorted(os.scandir(target_dir), key=lambda x: x.name.lower())
        if e.is_file() and e.name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and "wowsql" not in e.name.lower()
        and not e.is_symlink()
    ]
    return parse_selected_items(BatchParseRequest(paths=cands), skip_existing=only_new)

class ExtractedDownload(FileResponse):
    def __init__(self, member, directory):
        self.directory = directory
        super().__init__(path=member, filename=os.path.basename(member), media_type="application/octet-stream")

    async def __call__(self, scope, receive, send):
        try:
            await super().__call__(scope, receive, send)
        finally:
            shutil.rmtree(self.directory, ignore_errors=True)


@router.get("/api/download/{file_id}")
def download_sniff_file(file_id: int, request: Request):
    conn = get_db()
    row = conn.execute("SELECT filename FROM sniff_files WHERE id = ?", (file_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Archivo no encontrado en BD.")
    db_filename = row["filename"]
    _u = auth_routes.get_current_user(request)
    log_audit_event(request, "download_sniff", (_u.get("username") if _u else "Invitado"), (_u.get("role") if _u else "guest"), db_filename)
    cfg = load_config()
    sep = " -" + chr(62) + " "
    arch_rel, inner_name = db_filename.split(sep, 1) if sep in db_filename else (db_filename, None)
    src_path = within_root(cfg["sniffs_dir"], arch_rel)
    if not os.path.isfile(src_path):
        raise HTTPException(status_code=404, detail="Capture unavailable.")
    if not inner_name:
        return FileResponse(path=src_path, filename=os.path.basename(src_path), media_type="application/octet-stream")
    os.makedirs(cfg["temp_dir"], exist_ok=True)
    dl_dir = tempfile.mkdtemp(prefix="download_", dir=cfg["temp_dir"])
    try:
        extracted = extract_sniffs_from_archive(src_path, dl_dir)
        chosen = choose_archive_member(extracted, dl_dir, inner_name)
        return ExtractedDownload(chosen, dl_dir)
    except Exception:
        shutil.rmtree(dl_dir, ignore_errors=True)
        raise


@router.delete("/api/files/{file_id}")
@library_change()
def delete_sniff_file(file_id: int):
    ON_DEMAND_CACHE.pop(file_id, None)
    conn = get_db()
    conn.execute("DELETE FROM file_opcodes WHERE file_id = ?", (file_id,))
    conn.execute("DELETE FROM file_entities WHERE file_id = ?", (file_id,))
    conn.execute("DELETE FROM sniff_files WHERE id = ?", (file_id,))
    conn.commit()
    _library_stats.cache_clear()
    conn.close()
    return {"status": "ok"}

@router.patch("/api/files/{file_id}/expansion")
@library_change()
def update_file_expansion(file_id: int, expansion: str = Query(...)):
    conn = get_db()
    conn.execute("UPDATE sniff_files SET expansion = ? WHERE id = ?", (expansion, file_id))
    conn.commit()
    conn.close()
    return {"status": "ok"}

class BatchDeleteRequest(BaseModel):
    file_ids: list[int]
    delete_db: bool = True
    delete_disk_files: bool = False

@router.post("/api/delete-files-batch")
@library_change()
def delete_sniff_files_batch(req: BatchDeleteRequest):
    if not req.delete_db:
        raise HTTPException(400, "Duplicate cleanup requires removing the selected index entries.")
    removed = []
    with CLEANUP_LOCK, ExitStack() as rollback:
        root = load_config()["sniffs_dir"]
        confirmed = verify_duplicate_deletion(req.file_ids)
        with closing(get_db()) as conn, conn:
            conn.execute("BEGIN IMMEDIATE")
            for fid, verification in confirmed.items():
                name = verification[0]
                if not conn.execute("SELECT 1 FROM sniff_files WHERE id=? AND filename=?", (fid, name)).fetchone():
                    raise HTTPException(409, "The index changed. Refresh duplicates.")
                recheck_duplicate(root, verification)
                if req.delete_disk_files:
                    token = quarantine(root, name)
                    rollback.callback(restore_file, RestoreRequest(id=token))
                    check_quarantined_copy(root, token, verification)
                    removed.append(token)
                ON_DEMAND_CACHE.pop(fid, None)
                for table in ("file_opcodes", "file_entities"):
                    conn.execute(f"DELETE FROM {table} WHERE file_id=?", (fid,))
                conn.execute("DELETE FROM sniff_files WHERE id=?", (fid,))
                conn.execute("DELETE FROM parse_stats WHERE filename=?", (name,))
        rollback.pop_all()
        _library_stats.cache_clear()
    return {"deleted": len(confirmed), "disk_deleted": 0, "quarantined": removed}
