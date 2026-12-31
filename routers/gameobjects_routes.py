import re
from fastapi import APIRouter, Query
from database import get_db
from parser_engine import iter_packets_on_demand
from parsers.versions import expansion_code

router = APIRouter()


@router.get("/api/indexed-captures")
def api_indexed_captures(q: str = Query(""), limit: int = Query(150)):
    conn = get_db()
    try:
        ql = (q or "").strip()
        if ql and ql.isdigit():
            rows = conn.execute(
                "SELECT f.id, f.filename, f.expansion, f.patch FROM sniff_files f LEFT JOIN file_entities fe ON fe.file_id = f.id WHERE f.id = ? OR fe.entity = ? OR f.filename LIKE ? GROUP BY f.id ORDER BY f.id DESC LIMIT ?",
                (int(ql), int(ql), f"%{ql}%", int(limit)),
            ).fetchall()
        elif ql:
            rows = conn.execute(
                "SELECT id, filename, expansion, patch FROM sniff_files WHERE filename LIKE ? ORDER BY id DESC LIMIT ?",
                (f"%{ql}%", int(limit)),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT id, filename, expansion, patch FROM sniff_files ORDER BY id DESC LIMIT ?",
                (int(limit),),
            ).fetchall()
        out = []
        for r in rows:
            try:
                out.append({"id": r["id"], "filename": r["filename"], "expansion": r["expansion"], "patch": r["patch"]})
            except Exception:
                out.append({"id": r[0], "filename": r[1], "expansion": r[2], "patch": r[3]})
        return {"captures": out}
    finally:
        conn.close()


@router.get("/api/capture-gameobjects")
def get_capture_gameobjects(file_id: int = Query(...), limit_packets: int = Query(180000)):
    map_re = re.compile(r"\bMap(?:\s*ID)?\s*:\s*(\d+)", re.IGNORECASE)
    blk_re = re.compile(r"(?=^\s*\[\d+\]\s*(?:UpdateType|ObjectGuid):)", re.MULTILINE)
    guid_re = re.compile(r"(?:ObjectGuid|GUID|Full):\s*(0x[0-9A-Fa-f]{8,32})(?:[^\r\n]*?Type:\s*(\w+))?(?:[^\r\n]*?Entry:\s*(\d+))?", re.IGNORECASE)
    entry_re = re.compile(r"\bEntry:\s*(\d+)\b")
    pos_re = re.compile(r"\bPosition:\s*X:\s*(-?\d+(?:\.\d+)?)\s+Y:\s*(-?\d+(?:\.\d+)?)\s+Z:\s*(-?\d+(?:\.\d+)?)", re.IGNORECASE)
    ori_re = re.compile(r"\bOrientation:\s*(-?\d+(?:\.\d+)?)", re.IGNORECASE)
    disp_re = re.compile(r"GAMEOBJECT_DISPLAYID:\s*(\d+)", re.IGNORECASE)
    q_entry_re = re.compile(r"\bEntry:\s*(\d+)", re.IGNORECASE)
    q_name_re = re.compile(r"^\s*(?:\[0\]\s*)?Name:\s*(.+)$", re.MULTILINE)

    cur_map, first_map = None, None
    gos, names_by_entry = {}, {}
    scanned = 0
    for pkt in iter_packets_on_demand(int(file_id), include_movement=True):
        scanned += 1
        if scanned > int(limit_packets):
            break
        op = pkt.get("opcode") or ""
        body = pkt.get("payload") or ""
        if "GAMEOBJECT_QUERY_RESPONSE" in op:
            me = q_entry_re.search(body)
            mn = q_name_re.search(body)
            if me and mn and mn.group(1).strip():
                names_by_entry[int(me.group(1))] = mn.group(1).strip()
            continue
        if "NEW_WORLD" in op or "LOGIN_VERIFY_WORLD" in op or "TRANSFER_PENDING" in op or "INIT_WORLD_STATES" in op:
            mm = map_re.search(body)
            if mm:
                cur_map = int(mm.group(1))
                if first_map is None:
                    first_map = cur_map
            continue
        if "UPDATE_OBJECT" not in op:
            continue
        mm_pre = map_re.search(body)
        if mm_pre:
            cur_map = int(mm_pre.group(1))
            if first_map is None:
                first_map = cur_map
        for blk in blk_re.split(body):
            mm_b = map_re.search(blk)
            if mm_b:
                cur_map = int(mm_b.group(1))
                if first_map is None:
                    first_map = cur_map
            mg = guid_re.search(blk)
            if not mg:
                continue
            guid, otype, entry_s = mg.group(1), (mg.group(2) or ""), (mg.group(3) or "")
            if otype.lower() != "gameobject":
                continue
            mp = pos_re.search(blk)
            if not mp:
                continue
            if not entry_s:
                me = entry_re.search(blk)
                entry_s = me.group(1) if me else "0"
            eid = int(entry_s or 0)
            mo = ori_re.search(blk)
            md = disp_re.search(blk)
            if guid not in gos:
                gos[guid] = {
                    "guid": guid,
                    "entry": eid,
                    "name": names_by_entry.get(eid, ""),
                    "map_id": cur_map if cur_map is not None else first_map,
                    "x": round(float(mp.group(1)), 3),
                    "y": round(float(mp.group(2)), 3),
                    "z": round(float(mp.group(3)), 3),
                    "o": round(float(mo.group(1)), 4) if mo else 0.0,
                    "display_id": int(md.group(1)) if md else 0,
                    "pkt": pkt.get("packet_number")
                }

    exp = "V3"
    conn = None
    try:
        conn = get_db()
        sfr = conn.execute("SELECT expansion, filename FROM sniff_files WHERE id = ?", (int(file_id),)).fetchone()
        if sfr:
            exp = expansion_code(sfr["expansion"], sfr["filename"])
        eids = sorted({g["entry"] for g in gos.values() if g["entry"] > 0 and not g["name"]})
        if eids:
            ph = ",".join("?" * len(eids))
            for dr in conn.execute(f"SELECT entry, name FROM entity_names WHERE kind = 'gameobject' AND entry IN ({ph})", eids).fetchall():
                if dr["name"]:
                    names_by_entry[int(dr["entry"])] = dr["name"]
    except Exception:
        pass
    finally:
        if conn:
            conn.close()

    items = list(gos.values())
    for g in items:
        if g["map_id"] is None:
            g["map_id"] = first_map if first_map is not None else 0
        if not g["name"] and g["entry"] in names_by_entry:
            g["name"] = names_by_entry[g["entry"]]
    items.sort(key=lambda r: (r["map_id"], r["entry"], r["pkt"] or 0))
    maps = sorted({r["map_id"] for r in items})
    return {"file_id": int(file_id), "expansion": exp, "maps": maps, "total": len(items), "gameobjects": items}
