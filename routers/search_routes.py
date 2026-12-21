from fastapi import APIRouter, Query
import os
from database import get_db, load_config
from parser_engine import load_packets_list_on_demand

router = APIRouter()

@router.get("/api/opcode-suggestions")
def get_opcode_suggestions(q: str = Query("")):
    term = q.strip()
    if not term:
        return {"suggestions": list()}
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT DISTINCT opcode, opcode_hex, direction FROM opcodes WHERE opcode LIKE ? OR opcode_hex LIKE ? ORDER BY CASE WHEN opcode LIKE ? THEN 0 ELSE 1 END, opcode ASC LIMIT 30", (f"%{term}%", f"%{term}%", f"{term}%")).fetchall()]
    conn.close()
    return {"suggestions": rows}

@router.get("/api/expansion-counts")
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
    p = list()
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

@router.get("/api/patch-counts")
def get_patch_counts(expansion: str = Query("")):
    conn = get_db()
    q = "SELECT patch, COUNT(*) as cnt FROM sniff_files" + (" WHERE expansion = ?" if expansion and expansion != "all" else "") + " GROUP BY patch"
    rows = conn.execute(q, (expansion,) if expansion and expansion != "all" else ()).fetchall()
    conn.close()
    return {"counts": {(r["patch"] or ""): r["cnt"] for r in rows}}

@router.get("/api/search-files")
def search_files_with_matches(expansion: str = Query(""), patch: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query("")):
    conn = get_db()
    c = conn.cursor()
    has_op, has_ent = bool(opcode.strip() or direction.strip()), bool(search.strip())
    q = "SELECT f.id, f.filename, f.expansion, f.patch, f.parsed_at, SUM(fo.pkt_count) as match_count FROM sniff_files f JOIN file_opcodes fo ON f.id = fo.file_id JOIN opcodes o ON fo.opcode_id = o.id" if has_op else "SELECT f.id, f.filename, f.expansion, f.patch, f.parsed_at, COALESCE((SELECT SUM(pkt_count) FROM file_opcodes WHERE file_id = f.id), 0) as match_count FROM sniff_files f"
    if has_ent:
        q += " JOIN file_entities fe ON f.id = fe.file_id"
    q += " WHERE 1=1"
    p = list()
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
@router.get("/api/packets")
def search_packets(file_id: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query(""), limit: int = Query(50, le=500), offset: int = Query(0)):
    if not file_id:
        return {"packets": list()}
    fid = int(file_id)
    print(f">>> Abriendo sniff ID={fid} bajo demanda...", flush=True)
    all_pkts = load_packets_list_on_demand(fid)
    print(f"<<< Sniff ID={fid} cargado: {len(all_pkts):,} paquetes.", flush=True)
    op_low, s_low = opcode.strip().lower(), search.strip().lower()
    matched = [pkt for pkt in all_pkts if (not op_low or op_low in pkt["opcode"].lower() or op_low in pkt["opcode_hex"].lower()) and (not direction or pkt["direction"] == direction) and (not s_low or s_low in pkt["payload"].lower())]
    return {"packets": matched[offset : offset + limit], "total_in_file": len(all_pkts), "total_matched": len(matched)}

@router.get("/api/duplicates")
def find_duplicate_sniffs():
    cfg = load_config()
    sniffs_dir = cfg.get("sniffs_dir", "")
    conn = get_db()
    c = conn.cursor()
    files = [dict(r) for r in c.execute("SELECT f.id, f.filename, COALESCE(SUM(fo.pkt_count), 0) as pkt_count FROM sniff_files f LEFT JOIN file_opcodes fo ON f.id = fo.file_id GROUP BY f.id").fetchall()]
    sep = " -" + chr(62) + " "
    valid_files = list()
    for f in files:
        if not (f["pkt_count"] >= 50):
            continue
        op_sigs = tuple((r["opcode_id"], r["pkt_count"]) for r in c.execute("SELECT opcode_id, pkt_count FROM file_opcodes WHERE file_id = ? ORDER BY opcode_id ASC", (f["id"],)).fetchall())
        ent_sigs = tuple(r["entity"] for r in c.execute("SELECT entity FROM file_entities WHERE file_id = ? ORDER BY entity ASC LIMIT 100", (f["id"],)).fetchall())
        arch_rel = f["filename"].split(sep, 1)[0] if sep in f["filename"] else f["filename"]
        full_p = os.path.join(sniffs_dir, arch_rel)
        disk_bytes = os.path.getsize(full_p) if os.path.isfile(full_p) else 0
        f["sig"] = hash((op_sigs, ent_sigs, disk_bytes if sep not in f["filename"] else 0))
        f["size_mb"] = round(disk_bytes / (1024 * 1024), 2) if disk_bytes > 0 else round((f["pkt_count"] * 45) / (1024 * 1024), 2)
        valid_files.append(f)
    conn.close()
    groups = {}
    for f in valid_files:
        groups.setdefault((f["pkt_count"], f["sig"]), list()).append(f)
    dup_groups = list()
    for items in groups.values():
        if len(items) >= 2:
            s = sorted(items, key=lambda x: (sep in x["filename"], len(x["filename"]), x["id"]))
            dup_groups.append({"reason": f"Contenido y entidades 100% identicos ({s[0]['pkt_count']:,} pkts | {s[0]['size_mb']} MB)", "keep": s[0], "duplicates": s[1:]})
    return {"groups": dup_groups, "total_redundant": sum(len(g["duplicates"]) for g in dup_groups)}
