from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime
from fastapi import FastAPI, Query, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import threading
import time
import os

from database import get_db, load_config, save_config
from parser_engine import (
    SNIFF_EXTS, ARCHIVE_EXTS, ON_DEMAND_CACHE, PARSE_PROGRESS,
    inspect_archive_contents, process_single_entry, load_packets_list_on_demand
)

import builtins
import asyncio
import sys

_orig_print = builtins.print
def ts_print(*args, **kwargs):
    now = datetime.now().strftime("%H:%M:%S")
    if args and isinstance(args[0], str) and args[0].startswith("[") and len(args[0]) > 9 and args[0][9] == "]":
        _orig_print(*args, **kwargs)
    else:
        _orig_print(f"[{now}]", *args, **kwargs)

builtins.print = ts_print

if sys.platform == "win32":
    def _silence_win_sock_err(loop, context):
        exc = context.get("exception")
        if isinstance(exc, OSError) and getattr(exc, "winerror", None) == 10022:
            return
        loop.default_exception_handler(context)
    try:
        asyncio.get_event_loop().set_exception_handler(_silence_win_sock_err)
    except Exception:
        pass

app = FastAPI()
os.makedirs("logos", exist_ok=True)
os.makedirs("static", exist_ok=True)
app.mount("/logos", StaticFiles(directory="logos"), name="logos")
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.middleware("http")
async def add_no_cache_header(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    return response

class SettingsModel(BaseModel):
    wpp_path: str
    sniffs_dir: str
    temp_dir: str

class BatchParseRequest(BaseModel):
    paths: list[str]

@app.get("/api/versions")
def api_get_versions():
    from parser_engine import load_wow_versions
    return load_wow_versions()

@app.get("/api/settings")
def api_get_settings():
    return load_config()

@app.post("/api/settings")
def api_save_settings(settings: SettingsModel):
    save_config(settings.wpp_path, settings.sniffs_dir, settings.temp_dir, settings.workers)
    return {"status": "ok"}

CANCEL_REQUESTED = False

@app.post("/api/cancel-parse")
def cancel_parse():
    global CANCEL_REQUESTED
    CANCEL_REQUESTED = True
    print(">>> Cancelacion solicitada por el usuario. Deteniendo tras el archivo actual...", flush=True)
    return {"status": "cancelling"}

@app.get("/api/progress")
def get_parse_progress():
    return PARSE_PROGRESS

@app.get("/api/local-sniffs")
def list_local_sniffs(subpath: str = Query("")):
    cfg = load_config()
    sniffs_dir = cfg["sniffs_dir"]
    if not sniffs_dir or not os.path.exists(sniffs_dir):
        return {"error": f"No se puede acceder a la ruta: {sniffs_dir}", "folders": [], "files": []}
    target_dir = os.path.normpath(os.path.join(sniffs_dir, subpath)) if subpath else os.path.normpath(sniffs_dir)
    if not os.path.isdir(target_dir):
        return {"error": f"Subcarpeta no valida: {target_dir}", "folders": [], "files": []}

    conn = get_db()
    imported = {r["filename"]: {"id": r["id"], "expansion": r["expansion"]} for r in conn.execute("SELECT id, filename, expansion FROM sniff_files").fetchall()}
    conn.close()
    imported_bases = set(imported.keys()) | {k.split(" -> ", 1)[0] for k in imported.keys() if " -> " in k}

    folders, files = [], []
    for entry in sorted(os.scandir(target_dir), key=lambda e: e.name.lower()):
        rel_path = os.path.relpath(entry.path, sniffs_dir)
        if entry.is_dir():
            sub_cnt, imp_cnt, extra_in_archives = 0, 0, 0
            try:
                prefix_dir = rel_path + os.sep
                # Contar sniffs adicionales que vienen dentro de comprimidos multi-archivo (ej. "V8\pack.zip -> sniff2.pkt")
                by_archive = {}
                for k in imported.keys():
                    if k.startswith(prefix_dir) and " -> " in k:
                        arch_key = k.split(" -> ", 1)[0]
                        by_archive[arch_key] = by_archive.get(arch_key, 0) + 1
                extra_in_archives = sum(max(0, cnt - 1) for cnt in by_archive.values())

                for root_d, _, fnames in os.walk(entry.path):
                    for fn in fnames:
                        if fn.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                            sub_cnt += 1
                            if os.path.relpath(os.path.join(root_d, fn), sniffs_dir) in imported_bases:
                                imp_cnt += 1
                    if sub_cnt >= 10000:
                        break
            except Exception:
                pass
            folders.append({
                "name": entry.name,
                "rel_path": rel_path,
                "items_count": sub_cnt,
                "imported_count": imp_cnt,
                "extra_in_archives": extra_in_archives
            })
        elif entry.is_file() and entry.name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
            is_arch = entry.name.lower().endswith(ARCHIVE_EXTS)
            info = imported.get(rel_path)
            files.append({
                "name": entry.name, "filename": rel_path, "is_archive": is_arch,
                "archive_summary": inspect_archive_contents(entry.path) if is_arch else "",
                "size_mb": round(entry.stat().st_size / (1024 * 1024), 2),
                "imported": rel_path in imported_bases, "file_id": info["id"] if info else None,
                "expansion": info["expansion"] if info else "all"
            })
    return {"current_subpath": subpath, "folders": folders, "files": files}

@app.post("/api/parse")
def parse_sniff(filename: str = Query(...)):
    cfg = load_config()
    t0 = datetime.now()
    print(f"[{t0.strftime('%H:%M:%S')}] >>> INICIO indexado: {filename}", flush=True)
    count = process_single_entry(filename, cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"])
    elapsed = round((datetime.now() - t0).total_seconds(), 2)
    print(f"[{datetime.now().strftime('%H:%M:%S')}] <<< FIN indexado: {filename} ({count:,} pkts en {elapsed:.2f}s)", flush=True)
    return {"status": "ok", "files_processed": 1, "packets_imported": count, "elapsed_seconds": elapsed, "processed_files": [filename], "errors": []}

@app.post("/api/parse-selected")
def parse_selected_items(req: BatchParseRequest, skip_existing: bool = Query(True)):
    global CANCEL_REQUESTED
    CANCEL_REQUESTED = False
    cfg = load_config()
    base_dir = os.path.normpath(cfg["sniffs_dir"])
    files = []
    for rel in req.paths:
        ft = os.path.normpath(os.path.join(base_dir, rel))
        if os.path.isfile(ft) and ft.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
            files.append(os.path.relpath(ft, base_dir))
        elif os.path.isdir(ft):
            for r, _, fs in os.walk(ft):
                for f in sorted(fs):
                    if f.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                        files.append(os.path.relpath(os.path.join(r, f), base_dir))
    unique_files = list(dict.fromkeys(files))

    skipped_count = 0
    if skip_existing:
        conn = get_db()
        imported = {r["filename"] for r in conn.execute("SELECT filename FROM sniff_files").fetchall()}
        conn.close()
        imported_bases = imported | {k.split(" -> ", 1)[0] for k in imported if " -> " in k}
        pending_files = [f for f in unique_files if f not in imported_bases]
        skipped_count = len(unique_files) - len(pending_files)
        unique_files = pending_files

    t0 = datetime.now()
    if skipped_count > 0:
        print(f">>> Omitidos {skipped_count} archivos que ya estaban indexados.", flush=True)
    print(f">>> INICIO bloque: {len(unique_files)} archivos pendientes", flush=True)

    workers = max(1, min(64, int(cfg.get("workers", 8))))
    print(f">>> INICIO bloque paralelo ({workers} hilos): {len(unique_files)} archivos pendientes", flush=True)
    PARSE_PROGRESS.update({"active": True, "current": 0, "total": len(unique_files), "sub_pct": 0.05, "current_file": "", "packets": 0})
    total_pkts, ok, errors, processed_list = 0, 0, [], []
    cancelled = False
    progress_lock = threading.Lock()

    def worker_task(rp: str):
        if CANCEL_REQUESTED:
            return rp, None, "CANCELLED"
        pkts = process_single_entry(rp, cfg["wpp_path"], cfg["sniffs_dir"], cfg["temp_dir"])
        return rp, pkts, None

    try:
        with ThreadPoolExecutor(max_workers=workers) as executor:
            futures = {executor.submit(worker_task, rp): rp for rp in unique_files}
            for fut in as_completed(futures):
                rp = futures[fut]
                if CANCEL_REQUESTED:
                    cancelled = True
                try:
                    _, p, err_flag = fut.result()
                    if err_flag == "CANCELLED":
                        continue
                    with progress_lock:
                        PARSE_PROGRESS["current"] += 1
                        PARSE_PROGRESS["current_file"] = rp
                        total_pkts += p
                        PARSE_PROGRESS["packets"] = total_pkts
                        ok += 1
                        processed_list.append(rp)

                        cur_n = PARSE_PROGRESS["current"]
                        tot_n = max(1, PARSE_PROGRESS["total"])
                        pct = (cur_n / tot_n) * 100
                        elapsed = max(0.1, (datetime.now() - t0).total_seconds())
                        rate = cur_n / elapsed
                        eta_sec = int((tot_n - cur_n) / rate) if rate > 0 else 0
                        eta_str = f"{eta_sec // 60}m {eta_sec % 60}s" if eta_sec >= 60 else f"{eta_sec}s"
                        short_name = (rp[:42] + "...") if len(rp) > 45 else rp
                        print(f"{cur_n}/{tot_n} ({pct:5.1f}%) | {p:,} pkts | ETA: {eta_str} | {short_name}", flush=True)
                except Exception as ex:
                    with progress_lock:
                        PARSE_PROGRESS["current"] += 1
                        errors.append(f"{rp}: {getattr(ex, 'detail', str(ex))}")
                        print(f"{PARSE_PROGRESS['current']}/{PARSE_PROGRESS['total']} | ERROR: {getattr(ex, 'detail', str(ex))} | {rp}", flush=True)
    finally:
        PARSE_PROGRESS["active"] = False
        CANCEL_REQUESTED = False
    elapsed_b = round((datetime.now() - t0).total_seconds(), 2)
    status_lbl = "CANCELADO" if cancelled else "FIN"
    print(f"<<< {status_lbl} bloque: {ok}/{len(unique_files)} ({total_pkts:,} pkts en {elapsed_b:.2f}s)", flush=True)
    return {
        "status": "cancelled" if cancelled else "ok",
        "cancelled": cancelled,
        "files_processed": ok,
        "skipped_existing": skipped_count,
        "packets_imported": total_pkts,
        "elapsed_seconds": elapsed_b,
        "processed_files": processed_list,
        "errors": errors
    }
@app.post("/api/parse-all")
def parse_all_sniffs(only_new: bool = Query(True), subpath: str = Query("")):
    cfg = load_config()
    target_dir = os.path.normpath(os.path.join(cfg["sniffs_dir"], subpath)) if subpath else os.path.normpath(cfg["sniffs_dir"])
    conn = get_db()
    imported = {r["filename"] for r in conn.execute("SELECT filename FROM sniff_files").fetchall()}
    conn.close()
    imported_bases = imported | {k.split(" -> ", 1)[0] for k in imported if " -> " in k}
    cands = [os.path.relpath(e.path, cfg["sniffs_dir"]) for e in sorted(os.scandir(target_dir), key=lambda x: x.name.lower()) if e.is_file() and e.name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and not (only_new and os.path.relpath(e.path, cfg["sniffs_dir"]) in imported_bases)]
    return parse_selected_items(BatchParseRequest(paths=cands))

@app.delete("/api/files/{file_id}")
def delete_sniff_file(file_id: int):
    ON_DEMAND_CACHE.pop(file_id, None)
    conn = get_db()
    conn.execute("DELETE FROM file_opcodes WHERE file_id = ?", (file_id,))
    conn.execute("DELETE FROM file_entities WHERE file_id = ?", (file_id,))
    conn.execute("DELETE FROM sniff_files WHERE id = ?", (file_id,))
    conn.commit()
    conn.execute("VACUUM")
    conn.close()
    return {"status": "ok"}

@app.patch("/api/files/{file_id}/expansion")
def update_file_expansion(file_id: int, expansion: str = Query(...)):
    conn = get_db()
    conn.execute("UPDATE sniff_files SET expansion = ? WHERE id = ?", (expansion, file_id))
    conn.commit()
    conn.close()
    return {"status": "ok"}

@app.get("/api/opcode-suggestions")
def get_opcode_suggestions(q: str = Query("")):
    term = q.strip()
    if not term:
        return {"suggestions": []}
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT DISTINCT opcode, opcode_hex, direction FROM opcodes WHERE opcode LIKE ? OR opcode_hex LIKE ? ORDER BY CASE WHEN opcode LIKE ? THEN 0 ELSE 1 END, opcode ASC LIMIT 30", (f"%{term}%", f"%{term}%", f"{term}%")).fetchall()]
    conn.close()
    return {"suggestions": rows}

@app.get("/api/expansion-counts")
def get_expansion_counts(opcode: str = Query(""), search: str = Query(""), direction: str = Query("")):
    conn = get_db()
    c = conn.cursor()
    has_filter = bool(opcode.strip() or search.strip() or direction.strip())
    if not has_filter:
        counts = {r["expansion"]: r["cnt"] for r in c.execute("SELECT expansion, COUNT(*) as cnt FROM sniff_files GROUP BY expansion").fetchall()}
        counts["all"] = c.execute("SELECT COUNT(*) FROM sniff_files").fetchone()[0]
        conn.close()
        return {"counts": counts, "filtered": False}
    q = "SELECT DISTINCT f.id, f.expansion FROM sniff_files f"
    p = []
    if opcode.strip() or direction.strip():
        q += " JOIN file_opcodes fo ON f.id = fo.file_id JOIN opcodes o ON fo.opcode_id = o.id"
    if search.strip():
        q += " JOIN file_entities fe ON f.id = fe.file_id"
    q += " WHERE 1=1"
    if opcode.strip():
        q += " AND (o.opcode LIKE ? OR o.opcode_hex LIKE ?)"
        p.extend([f"%{opcode.strip()}%", f"%{opcode.strip()}%"])
    if direction.strip():
        q += " AND o.direction = ?"
        p.append(direction.strip())
    if search.strip():
        q += " AND fe.entity LIKE ?"
        p.append(f"%{search.strip()}%")
    counts = {"all": 0}
    for r in c.execute(q, p).fetchall():
        counts[r["expansion"]] = counts.get(r["expansion"], 0) + 1
        counts["all"] += 1
    conn.close()
    return {"counts": counts, "filtered": True}

@app.get("/api/patch-counts")
def get_patch_counts(expansion: str = Query("")):
    conn = get_db()
    q = "SELECT patch, COUNT(*) as cnt FROM sniff_files" + (" WHERE expansion = ?" if expansion and expansion != "all" else "") + " GROUP BY patch"
    rows = conn.execute(q, (expansion,) if expansion and expansion != "all" else ()).fetchall()
    conn.close()
    return {"counts": {(r["patch"] or ""): r["cnt"] for r in rows}}

@app.get("/api/search-files")
def search_files_with_matches(expansion: str = Query(""), patch: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query("")):
    conn = get_db()
    c = conn.cursor()
    has_op = bool(opcode.strip() or direction.strip())
    has_ent = bool(search.strip())
    q = "SELECT f.id, f.filename, f.expansion, f.patch, f.parsed_at, SUM(fo.pkt_count) as match_count FROM sniff_files f JOIN file_opcodes fo ON f.id = fo.file_id JOIN opcodes o ON fo.opcode_id = o.id" if has_op else "SELECT f.id, f.filename, f.expansion, f.patch, f.parsed_at, COALESCE((SELECT SUM(pkt_count) FROM file_opcodes WHERE file_id = f.id), 0) as match_count FROM sniff_files f"
    if has_ent:
        q += " JOIN file_entities fe ON f.id = fe.file_id"
    q += " WHERE 1=1"
    p = []
    if expansion and expansion != "all":
        q += " AND f.expansion = ?"
        p.append(expansion)
    if patch:
        q += " AND f.patch = ?"
        p.append(patch)
    if opcode.strip():
        q += " AND (o.opcode LIKE ? OR o.opcode_hex LIKE ?)"
        p.extend([f"%{opcode.strip()}%", f"%{opcode.strip()}%"])
    if direction.strip():
        q += " AND o.direction = ?"
        p.append(direction.strip())
    if has_ent:
        q += " AND fe.entity LIKE ?"
        p.append(f"%{search.strip()}%")
    q += " GROUP BY f.id ORDER BY f.filename ASC"
    res = [dict(r) for r in c.execute(q, p).fetchall()]
    conn.close()
    return {"files": res, "filtered": has_op or has_ent}

@app.get("/api/packets")
def search_packets(file_id: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query(""), limit: int = Query(50, le=500), offset: int = Query(0)):
    if not file_id:
        return {"packets": []}
    all_pkts = load_packets_list_on_demand(int(file_id))
    op_low, s_low = opcode.strip().lower(), search.strip().lower()
    matched = [pkt for pkt in all_pkts if (not op_low or op_low in pkt["opcode"].lower() or op_low in pkt["opcode_hex"].lower()) and (not direction or pkt["direction"] == direction) and (not s_low or s_low in pkt["payload"].lower())]
    return {"packets": matched[offset : offset + limit]}

@app.get("/api/duplicates")
def find_duplicate_sniffs():
    conn = get_db()
    c = conn.cursor()
    files = [dict(r) for r in c.execute("SELECT f.id, f.filename, COALESCE(SUM(fo.pkt_count), 0) as pkt_count FROM sniff_files f LEFT JOIN file_opcodes fo ON f.id = fo.file_id GROUP BY f.id").fetchall()]
    for f in files:
        sigs = [(r["opcode_id"], r["pkt_count"]) for r in c.execute("SELECT opcode_id, pkt_count FROM file_opcodes WHERE file_id = ? ORDER BY opcode_id ASC", (f["id"],)).fetchall()]
        f["sig"] = hash(tuple(sigs))
        f["size_mb"] = round((f["pkt_count"] * 45) / (1024 * 1024), 2)
    conn.close()
    groups = {}
    for f in files:
        if f["pkt_count"] > 0:
            groups.setdefault((f["pkt_count"], f["sig"]), []).append(f)
    dup_groups = []
    for items in groups.values():
        if len(items) > 1:
            s = sorted(items, key=lambda x: ("->" in x["filename"], len(x["filename"]), x["id"]))
            dup_groups.append({"reason": f"Misma distribucion de opcodes ({s[0]['pkt_count']:,} pkts)", "keep": s[0], "duplicates": s[1:]})
    return {"groups": dup_groups, "total_redundant": sum(len(g["duplicates"]) for g in dup_groups)}

@app.get("/api/browse-file")
def browse_file():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk(); root.withdraw(); root.attributes("-topmost", True)
    path = filedialog.askopenfilename(title="Seleccionar WowPacketParser.exe", filetypes=[("Ejecutables", "*.exe"), ("Todos", "*.*")])
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.get("/api/browse-folder")
def browse_folder():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk(); root.withdraw(); root.attributes("-topmost", True)
    path = filedialog.askdirectory(title="Seleccionar carpeta")
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.post("/api/shutdown")
def shutdown_server():
    threading.Thread(target=lambda: (time.sleep(0.3), os._exit(0)), daemon=True).start()
    return {"status": "shutting_down"}

@app.get("/", response_class=HTMLResponse)
def index():
    with open("index.html", "r", encoding="utf-8") as f:
        return f.read()











