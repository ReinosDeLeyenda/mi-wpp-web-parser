import os, json, struct, shutil, tempfile, subprocess
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from database import load_config

repair_router = APIRouter()
CORRUPT_DB_PATH = "corrupt_sniffs.json"

def load_corrupt_list() -> list[dict]:
    if not os.path.exists(CORRUPT_DB_PATH):
        return []
    try:
        with open(CORRUPT_DB_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []

def save_corrupt_list(items: list[dict]) -> None:
    with open(CORRUPT_DB_PATH, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)

def register_corrupt_sniff(rel_path: str, reason: str = "PKT truncado / corrupto") -> None:
    items = load_corrupt_list()
    if not any(x.get("rel_path") == rel_path for x in items):
        items.append({"rel_path": rel_path, "reason": reason})
        save_corrupt_list(items)

def truncate_pkt_to_last_valid_packet(src_pkt: str, dst_pkt: str, override_build: int = 0) -> int:
    """Repara cabecera PKT 3.1 (locale vacio, build no soportada) y corta justo antes de cualquier paquete truncado."""
    file_size = os.path.getsize(src_pkt)
    if file_size < 66:
        return 0
    with open(src_pkt, "rb") as f:
        header = bytearray(f.read(66))
        if not header.startswith(b"PKT"):
            return 0

        # 1) Reparar locale vacio o corrupto en offset 10..14 (ej: \x00\x00\x00\x00 -> enUS)
        loc_bytes = bytes(header[10:14])
        if loc_bytes not in (b"enUS", b"esES", b"esMX", b"deDE", b"frFR", b"ruRU", b"zhCN", b"zhTW", b"koKR", b"ptBR", b"itIT"):
            header[10:14] = b"enUS"

        # 2) Aplicar build de respaldo si se solicita (para builds nuevas sin modulo propio en WPP)
        if override_build > 0:
            header[6:10] = struct.pack("<I", override_build)

        opt_len = struct.unpack("<I", header[62:66])[0]
        pos = 66 + opt_len
        if pos > file_size:
            return 0
        f.seek(pos)
        valid_packets = 0
        last_good_offset = pos

        while pos + 20 <= file_size:
            rec_hdr = f.read(20)
            if len(rec_hdr) < 20:
                break
            direction, _conn, _tick, rec_opt_len, data_len = struct.unpack("<4sIIII", rec_hdr)
            if direction not in (b"SMSG", b"CMSG", b"BN  "):
                break
            if rec_opt_len > 1024 * 1024 or data_len > 32 * 1024 * 1024 or data_len < 4:
                break
            next_pos = pos + 20 + rec_opt_len + data_len
            if next_pos > file_size:
                break
            f.seek(next_pos)
            pos = next_pos
            last_good_offset = pos
            valid_packets += 1

    if valid_packets == 0:
        return 0

    with open(src_pkt, "rb") as fin, open(dst_pkt, "wb") as fout:
        fin.seek(66)
        fout.write(bytes(header))
        remaining = last_good_offset - 66
        while remaining > 0:
            chunk = fin.read(min(8 * 1024 * 1024, remaining))
            if not chunk:
                break
            fout.write(chunk)
            remaining -= len(chunk)

    return valid_packets

class RepairRequest(BaseModel):
    rel_path: str
    delete_original: bool = False

@repair_router.get("/api/corrupt-sniffs")
def get_corrupt_sniffs():
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    valid_items = []
    for item in load_corrupt_list():
        rp = item.get("rel_path", "")
        full = os.path.join(sdir, rp)
        if os.path.isfile(full):
            sz_mb = round(os.path.getsize(full) / (1024 * 1024), 2)
            valid_items.append({"rel_path": rp, "reason": item.get("reason", ""), "size_mb": sz_mb})
    save_corrupt_list(valid_items)
    return {"count": len(valid_items), "items": valid_items}

@repair_router.post("/api/repair-corrupt")
def repair_corrupt_sniff(req: RepairRequest):
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    src_full = os.path.join(sdir, req.rel_path)
    if not os.path.isfile(src_full):
        raise HTTPException(status_code=404, detail="Archivo no encontrado en disco.")

    from parser_engine import extract_sniffs_from_archive, process_single_entry
    work = tempfile.mkdtemp(dir=cfg.get("temp_dir") or None)
    try:
        if src_full.lower().endswith(".pkt"):
            extracted = [src_full]
        else:
            extracted = extract_sniffs_from_archive(src_full, work)
        if not extracted:
            raise HTTPException(status_code=422, detail="No contiene ningun archivo .pkt reparable.")

        pkt_in = extracted[0]
        base_no_ext = os.path.splitext(src_full)[0]
        if base_no_ext.lower().endswith(".pkt"):
            base_no_ext = os.path.splitext(base_no_ext)[0]
        fixed_pkt_full = base_no_ext + "_fixed.pkt"

        rescued = truncate_pkt_to_last_valid_packet(pkt_in, fixed_pkt_full)
        if rescued <= 0:
            if os.path.exists(fixed_pkt_full):
                os.remove(fixed_pkt_full)
            raise HTTPException(status_code=422, detail="La cabecera PKT esta dañada desde el inicio y no es reparable.")

        fixed_rel = os.path.relpath(fixed_pkt_full, sdir)
        try:
            indexed_pkts = process_single_entry(fixed_rel, cfg["wpp_path"], sdir, cfg["temp_dir"])
        except Exception:
            fb_build = 58912 if ("V1\\" in req.rel_path or "V1/" in req.rel_path or "1.60." in req.rel_path) else (66500 if ("V12\\" in req.rel_path or "V12/" in req.rel_path) else 0)
            if fb_build > 0 and truncate_pkt_to_last_valid_packet(pkt_in, fixed_pkt_full, override_build=fb_build) > 0:
                indexed_pkts = process_single_entry(fixed_rel, cfg["wpp_path"], sdir, cfg["temp_dir"])
            else:
                raise

        if req.delete_original and os.path.abspath(src_full) != os.path.abspath(fixed_pkt_full):
            os.remove(src_full)

        # Quitar de la lista de corruptos
        rem = [x for x in load_corrupt_list() if x.get("rel_path") != req.rel_path]
        save_corrupt_list(rem)

        return {"status": "ok", "fixed_file": fixed_rel, "rescued_packets": indexed_pkts, "deleted_original": req.delete_original}
    finally:
        shutil.rmtree(work, ignore_errors=True)