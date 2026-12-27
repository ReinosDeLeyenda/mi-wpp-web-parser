from audit_logger import log_audit_event
import threading
from fastapi import Request
from routers import auth_routes
from routers.notifications_routes import load_notif_config, notify_event, record_sniff_uploader
import os
import re
import shutil
import struct
import tempfile
import subprocess
from typing import List
from fastapi import APIRouter, UploadFile, File, Form
from database import load_config
from parsers.archives import ARCHIVE_EXTS
from parser_engine import extract_sniffs_from_archive
from parsers.txt_pkt_handler import HEADER_REGEX
try:
    from parsers.awps_converter import convert_awps_to_pkt
except ImportError:
    from parsers.archives import convert_awps_to_pkt

upload_router = APIRouter()

REJECTED_EXTS = (
    ".sql", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".ico", ".svg",
    ".mp4", ".mkv", ".avi", ".mov", ".wmv", ".flv", ".webm",
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".exe", ".dll", ".bat", ".ps1", ".py"
)

def _count_pkt_packets(pkt_path: str) -> int:
    try:
        sz = os.path.getsize(pkt_path)
        if sz < 66:
            return 0
        with open(pkt_path, "rb") as f:
            hdr = f.read(66)
            if not hdr.startswith(b"PKT"):
                return 0
            opt_len = struct.unpack("<I", hdr[62:66])[0]
            pos = 66 + opt_len
            if pos > sz:
                return 0
            f.seek(pos)
            cnt = 0
            while pos + 20 <= sz:
                rh = f.read(20)
                if len(rh) < 20:
                    break
                direction, _c, _t, ropt, dlen = struct.unpack("<4sIIII", rh)
                if direction not in (b"SMSG", b"CMSG", b"BN  ") or dlen < 4 or ropt > 1024 * 1024 or dlen > 32 * 1024 * 1024:
                    break
                nxt = pos + 20 + ropt + dlen
                if nxt > sz:
                    break
                f.seek(nxt)
                pos = nxt
                cnt += 1
            return cnt
    except Exception:
        return 0
def _validate_txt_sniff(txt_path: str) -> tuple[bool, int, str]:
    try:
        with open(txt_path, "rb") as fb:
            head = fb.read(8192)
        if b"\x00" in head:
            return False, 0, "Archivo binario invalido dentro de .txt"
        head_str = head.decode("utf-8", errors="replace")
        low_head = head_str.lower()
        if ("http://" in low_head or "https://" in low_head or "mega.nz" in low_head) and not HEADER_REGEX.search(head_str):
            return False, 0, "Rechazado: el .txt contiene enlaces (links) y no paquetes parseados de WPP"
        if low_head.lstrip().startswith(("insert into ", "create table ", "update ", "delete from ", "select ", "-- ")) and not HEADER_REGEX.search(head_str):
            return False, 0, "Rechazado: es un volcado SQL, no un sniff parseado"

        pkt_headers = 0
        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                if HEADER_REGEX.match(line):
                    pkt_headers += 1
        if pkt_headers == 0:
            return False, 0, "Rechazado: el .txt no tiene formato de sniff parseado por WowPacketParser"
        if pkt_headers < 100:
            return False, pkt_headers, f"Rechazado: solo tiene {pkt_headers} paquetes (minimo 100 requeridos)"
        return True, pkt_headers, "OK"
    except Exception as ex:
        return False, 0, f"Error leyendo .txt: {ex}"

def _validate_single_sniff_file(file_path: str, work_dir: str) -> tuple[bool, int, str]:
    low = file_path.lower()
    if low.endswith(REJECTED_EXTS):
        return False, 0, "Rechazado: tipo de archivo no permitido (SQL / imagen / video / documento)"
    if low.endswith(".txt"):
        return _validate_txt_sniff(file_path)
    if low.endswith(".pkt"):
        pkts = _count_pkt_packets(file_path)
        if pkts < 100:
            return False, pkts, f"Rechazado: solo tiene {pkts} paquetes (minimo 100 requeridos)"
        return True, pkts, "OK"
    if low.endswith((".awps", ".sqlite", ".db", ".bin")):
        with open(file_path, "rb") as f:
            magic = f.read(16)
        if magic.startswith((b"AWPS", b"SQLite format 3")):
            tmp_pkt = os.path.join(work_dir, f"_chk_{os.path.basename(file_path)}.pkt")
            conv_cnt = convert_awps_to_pkt(file_path, tmp_pkt)
            if os.path.isfile(tmp_pkt):
                os.remove(tmp_pkt)
            if conv_cnt < 100:
                return False, conv_cnt, f"Rechazado: captura AWPS/SQLite con solo {conv_cnt} paquetes (minimo 100)"
            return True, conv_cnt, "OK"
        if magic.startswith(b"PKT"):
            pkts = _count_pkt_packets(file_path)
            if pkts < 100:
                return False, pkts, f"Rechazado: solo tiene {pkts} paquetes (minimo 100)"
            return True, pkts, "OK"
        return False, 0, "Rechazado: archivo binario no reconocido como sniff de WoW"
    return False, 0, "Rechazado: extension no soportada"
def _detect_destination_folder(sdir: str, filename: str, manual_subdir: str = "") -> str:
    if manual_subdir and manual_subdir.strip():
        clean_sub = manual_subdir.strip().strip("\\/").replace("..", "")
        dest = os.path.join(sdir, clean_sub)
        os.makedirs(dest, exist_ok=True)
        return dest

    m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", filename)
    if m:
        b = m.group(1)
        for root, dirs, _ in os.walk(sdir):
            for d in dirs:
                if d.endswith(f"_{b}") or d == b:
                    return os.path.join(root, d)
        dest = os.path.join(sdir, "Uploaded", f"Build_{b}")
        os.makedirs(dest, exist_ok=True)
        return dest

    dest = os.path.join(sdir, "Uploaded")
    os.makedirs(dest, exist_ok=True)
    return dest

def _compress_to_7z(src_file: str, dest_dir: str) -> str:
    stem = os.path.splitext(os.path.basename(src_file))[0]
    out_7z = os.path.join(dest_dir, f"{stem}.7z")
    counter = 1
    while os.path.exists(out_7z):
        out_7z = os.path.join(dest_dir, f"{stem}_{counter}.7z")
        counter += 1
    r = subprocess.run(["7z", "a", "-t7z", "-mx=5", out_7z, src_file], capture_output=True, text=True)
    if r.returncode != 0 or not os.path.isfile(out_7z):
        raise RuntimeError(f"Error comprimiendo con 7-Zip: {r.stderr or r.stdout}")
    return out_7z
@upload_router.post("/api/upload-sniffs")
async def upload_sniffs(request: Request, files: List[UploadFile] = File(...), target_subdir: str = Form("")):
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    if not sdir or not os.path.isdir(sdir):
        return {"status": "error", "detail": "Directorio de sniffs no configurado en config.json", "results": []}

    results = []
    for up in files:
        orig_name = os.path.basename(up.filename or "upload.bin")
        low_name = orig_name.lower()
        if low_name.endswith(REJECTED_EXTS):
            results.append({"file": orig_name, "status": "rejected", "reason": "Rechazado: archivo SQL, imagen, video o documento."})
            continue

        work_dir = tempfile.mkdtemp(dir=cfg.get("temp_dir") or None)
        try:
            saved_temp = os.path.join(work_dir, orig_name)
            with open(saved_temp, "wb") as fout:
                while True:
                    chunk = await up.read(4 * 1024 * 1024)
                    if not chunk:
                        break
                    fout.write(chunk)

            if low_name.endswith(ARCHIVE_EXTS):
                extract_dir = os.path.join(work_dir, "extracted")
                os.makedirs(extract_dir, exist_ok=True)
                extracted_sniffs = extract_sniffs_from_archive(saved_temp, extract_dir)
                if not extracted_sniffs:
                    results.append({"file": orig_name, "status": "rejected", "reason": "Rechazado: el comprimido no contiene sniffs validos."})
                    continue

                if len(extracted_sniffs) == 1:
                    ok, pkts, msg = _validate_single_sniff_file(extracted_sniffs[0], work_dir)
                    if not ok:
                        results.append({"file": orig_name, "status": "rejected", "reason": msg})
                        continue
                    dest_dir = _detect_destination_folder(sdir, orig_name, target_subdir)
                    dest_path = os.path.join(dest_dir, orig_name)
                    c_idx = 1
                    stem_a, ext_a = os.path.splitext(orig_name)
                    while os.path.exists(dest_path):
                        dest_path = os.path.join(dest_dir, f"{stem_a}_{c_idx}{ext_a}")
                        c_idx += 1
                    shutil.move(saved_temp, dest_path)
                    results.append({"file": orig_name, "status": "accepted", "packets": pkts, "saved_as": [os.path.relpath(dest_path, sdir)], "note": "Comprimido con 1 solo sniff: guardado intacto sin recomprimir."})
                    continue

                saved_list = []
                rejected_inner = []
                total_pkts_saved = 0
                for inner_p in extracted_sniffs:
                    inner_name = os.path.basename(inner_p)
                    ok, pkts, msg = _validate_single_sniff_file(inner_p, work_dir)
                    if not ok:
                        rejected_inner.append(f"{inner_name} ({msg})")
                        continue
                    dest_dir = _detect_destination_folder(sdir, inner_name, target_subdir)
                    out_7z = _compress_to_7z(inner_p, dest_dir)
                    saved_list.append(os.path.relpath(out_7z, sdir))
                    total_pkts_saved += pkts

                if not saved_list:
                    results.append({"file": orig_name, "status": "rejected", "reason": f"Rechazado: ningun archivo interno valido ({'; '.join(rejected_inner[:3])})."})
                else:
                    note_txt = f"Dividido en {len(saved_list)} archivos .7z individuales."
                    if rejected_inner:
                        note_txt += f" Descartados: {len(rejected_inner)}."
                    results.append({"file": orig_name, "status": "accepted", "packets": total_pkts_saved, "saved_as": saved_list, "note": note_txt})
                continue

            ok, pkts, msg = _validate_single_sniff_file(saved_temp, work_dir)
            if not ok:
                results.append({"file": orig_name, "status": "rejected", "reason": msg})
                continue

            dest_dir = _detect_destination_folder(sdir, orig_name, target_subdir)
            out_7z = _compress_to_7z(saved_temp, dest_dir)
            results.append({"file": orig_name, "status": "accepted", "packets": pkts, "saved_as": [os.path.relpath(out_7z, sdir)], "note": "Sniff sin comprimir validado y comprimido a .7z con 7-Zip."})
        except Exception as ex:
            results.append({"file": orig_name, "status": "rejected", "reason": f"Error procesando subida: {ex}"})
        finally:
            shutil.rmtree(work_dir, ignore_errors=True)

    uploader_name = "Anónimo"
    try:
        u = auth_routes.get_current_user(request) if request else None
        if u and u.get("username"):
            uploader_name = u["username"]
    except Exception:
        pass

    accepted_rel_paths = []
    for r_item in results:
        if r_item.get("status") == "accepted":
            for rel_p in (r_item.get("saved_as") or []):
                accepted_rel_paths.append((rel_p, r_item.get("packets", 0)))
                record_sniff_uploader(rel_p, uploader_name)
                log_audit_event(request, "upload_sniff", uploader_name, (u.get("role") if u else "user"), rel_p)

    if accepted_rel_paths:
        ncfg = load_notif_config()
        ev = ncfg.get("events", {})
        if ev.get("on_upload", False):
            lines = []
            fields = [{"name": "👤 Uploader", "value": uploader_name, "inline": True}]
            for rel_p, pkts in accepted_rel_paths:
                full_p = os.path.join(sdir, rel_p)
                sz_mb = round(os.path.getsize(full_p) / (1024 * 1024), 2) if os.path.isfile(full_p) else 0
                lines.append(f"• `{rel_p}` ({pkts:,} paq. | {sz_mb} MB)")
            msg_txt = f"Subido por: **{uploader_name}**\n" + "\n".join(lines)
            notify_event("on_upload", "⬆️ Nuevo Sniff Subido", msg_txt, fields=fields, color=3066993)

        if ev.get("auto_parse_on_upload", False):
            def _bg_auto_parse(paths_list, cfg_snapshot):
                try:
                    from parser_engine import process_single_entry
                    wpp_exe = cfg_snapshot.get("wpp_path", "")
                    t_dir = cfg_snapshot.get("temp_dir", "")
                    for rp, _ in paths_list:
                        try:
                            process_single_entry(rp, wpp_exe, sdir, t_dir)
                        except Exception:
                            pass
                except Exception:
                    pass
            threading.Thread(target=_bg_auto_parse, args=(list(accepted_rel_paths), dict(cfg)), daemon=True).start()

    return {"status": "ok", "results": results}

from fastapi.responses import HTMLResponse

@upload_router.get("/search", response_class=HTMLResponse)
def serve_search_page():
    with open("search.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read(), headers={"Cache-Control": "no-store"})

@upload_router.get("/upload", response_class=HTMLResponse)
def serve_upload_page():
    with open("upload.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read(), headers={"Cache-Control": "no-store"})

