from routers.library import library_change
import os, struct, shutil, tempfile
from pathlib import Path
from paths import STATE_DIR, within_root
from routers.private_data import read_json, save_json
from routers.junk_cleaner import CLEANUP_LOCK, quarantine
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from database import load_config

repair_router = APIRouter()
CORRUPT_DB_PATH = STATE_DIR / "corrupt_sniffs.json"

def load_corrupt_list() -> list[dict]:
    return read_json(CORRUPT_DB_PATH, [])


def save_corrupt_list(items: list[dict]) -> None:
    save_json(CORRUPT_DB_PATH, items)


def register_corrupt_sniff(rel_path: str, reason: str = "PKT truncado / corrupto") -> None:
    items = load_corrupt_list()
    if not any(x.get("rel_path") == rel_path for x in items):
        items.append({"rel_path": rel_path, "reason": reason})
        save_corrupt_list(items)

def truncate_pkt_to_last_valid_packet(src_pkt: str, dst_pkt: str) -> int:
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
                raise HTTPException(409, "Capture changed during repair.")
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
        try:
            full = within_root(sdir, rp.split(" -> ", 1)[0])
        except HTTPException:
            continue
        if os.path.isfile(full):
            sz_mb = round(os.path.getsize(full) / (1024 * 1024), 2)
            valid_items.append({"rel_path": rp, "reason": item.get("reason", ""), "size_mb": sz_mb})
    return {"count": len(valid_items), "items": valid_items}

@repair_router.post("/api/repair-corrupt")
@library_change()
def repair_corrupt_sniff(req: RepairRequest):
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    source, _, inner = req.rel_path.partition(" -> ")
    src_full = within_root(sdir, source)
    if not os.path.isfile(src_full):
        raise HTTPException(status_code=404, detail="Archivo no encontrado en disco.")

    original = os.stat(src_full)
    from parser_engine import choose_archive_member, extract_sniffs_from_archive, process_single_entry
    os.makedirs(cfg["temp_dir"], exist_ok=True)
    work = tempfile.mkdtemp(dir=cfg.get("temp_dir") or None)
    try:
        if src_full.lower().endswith(".pkt"):
            if inner:
                raise HTTPException(400, "Only archives contain members.")
            extracted = [src_full]
        else:
            extracted = extract_sniffs_from_archive(src_full, work)
        if not extracted:
            raise HTTPException(status_code=422, detail="No contiene ningun archivo .pkt reparable.")

        if req.delete_original and not src_full.lower().endswith(".pkt"):
            raise HTTPException(409, "Repair the member without moving the original archive.")
        pkt_in = choose_archive_member(extracted, work, inner)
        if not pkt_in.lower().endswith(".pkt"):
            raise HTTPException(422, "Select a PKT file for repair.")
        base_no_ext = os.path.splitext(src_full)[0]
        if base_no_ext.lower().endswith(".pkt"):
            base_no_ext = os.path.splitext(base_no_ext)[0]
        fixed_pkt_full = base_no_ext + "_fixed.pkt"

        # Stage on the destination filesystem to publish a complete file without overwriting.
        with tempfile.TemporaryDirectory(dir=os.path.dirname(src_full)) as folder:
            staged = str(Path(folder) / "recovered.pkt")
            if not truncate_pkt_to_last_valid_packet(pkt_in, staged):
                raise HTTPException(422, "No intact packets to recover.")
            try:
                if os.name == "nt":
                    os.rename(staged, fixed_pkt_full)
                else:
                    os.link(staged, fixed_pkt_full)
            except FileExistsError:
                raise HTTPException(409, "A repaired copy already exists. Review it first.")
            except OSError as exc:
                raise HTTPException(409, "Cannot safely publish a repaired file on this volume.") from exc
            with open(fixed_pkt_full, "rb") as copy:
                recovered = os.fstat(copy.fileno())
        fixed_rel = os.path.relpath(fixed_pkt_full, sdir)
        try:
            indexed_pkts = process_single_entry(fixed_rel, cfg["wpp_path"], sdir, cfg["temp_dir"])
        except Exception:
            name = req.rel_path.replace("\\", "/")
            fallback = 69876 if "V1/" in name or "1.60." in name else 65390 if "V12/" in name else 0
            if not fallback:
                raise
            # Only adjust the build in the new copy. Keep both copies if indexing fails.
            def patch_build(expected, new):
                with CLEANUP_LOCK, open(fixed_pkt_full, "r+b") as copy:
                    current = os.fstat(copy.fileno())
                    if not os.path.samestat(current, expected) or current.st_mtime_ns != expected.st_mtime_ns:
                        raise HTTPException(409, "Repaired copy changed during indexing.")
                    copy.seek(6)
                    previous = copy.read(4)
                    copy.seek(6)
                    copy.write(new)
                    copy.flush()
                    os.fsync(copy.fileno())
                with open(fixed_pkt_full, "rb") as copy:
                    return os.fstat(copy.fileno()), previous

            patched, previous = patch_build(recovered, struct.pack("<I", fallback))
            try:
                indexed_pkts = process_single_entry(fixed_rel, cfg["wpp_path"], sdir, cfg["temp_dir"])
            except Exception:
                patch_build(patched, previous)
                raise

        token = None
        if req.delete_original and indexed_pkts > 0:
            with CLEANUP_LOCK:
                current = os.stat(src_full)
                if not os.path.samestat(current, original) or current.st_mtime_ns != original.st_mtime_ns:
                    raise HTTPException(409, "Original changed during indexing. Both copies kept.")
                token = quarantine(sdir, source)
        # Quitar de la lista de corruptos
        rem = [x for x in load_corrupt_list() if x.get("rel_path") != req.rel_path]
        save_corrupt_list(rem)

        return {"status": "ok", "fixed_file": fixed_rel, "rescued_packets": indexed_pkts, "deleted_original": False, "quarantined": token}
    finally:
        shutil.rmtree(work, ignore_errors=True)
