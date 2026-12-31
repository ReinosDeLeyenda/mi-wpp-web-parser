import io
import os
import struct
from PIL import Image
from wmo_room_loader import _resolve_asset_path

_META_CACHE = {}
_PNG_CACHE = {}

CONTINENT_NAMES = {
    0: "Azeroth",
    1: "Kalimdor",
    530: "Expansion01",
    571: "Northrend",
}

def _read_dbc_records(dbc_path: str):
    buf = open(dbc_path, "rb").read()
    if len(buf) < 20 or buf[:4] != b"WDBC":
        return 0, 0, b"", b""
    rec_cnt, fld_cnt, rec_sz, str_sz = struct.unpack_from("<4I", buf, 4)
    str_base = 20 + rec_cnt * rec_sz
    if str_base + str_sz > len(buf):
        return 0, 0, b"", b""
    return rec_cnt, rec_sz, buf[20:str_base], buf[str_base:str_base + str_sz]

def _get_str(str_block: bytes, off: int) -> str:
    if off < 0 or off >= len(str_block):
        return ""
    nul = str_block.find(b"\x00", off)
    if nul == -1:
        return ""
    return str_block[off:nul].decode("utf-8", errors="ignore")

def get_wowee_worldmap_meta(map_id: int, exp_hint: str = "wotlk") -> dict:
    key = (int(map_id), exp_hint)
    if key in _META_CACHE:
        return _META_CACHE[key]

    wma_path = _resolve_asset_path("dbfilesclient/WorldMapArea.dbc", exp_hint)
    tn_path = _resolve_asset_path("dbfilesclient/TaxiNodes.dbc", exp_hint)
    if not wma_path:
        return {"ok": False, "reason": "WorldMapArea.dbc no encontrado en Wowee/Data"}

    area_name = CONTINENT_NAMES.get(int(map_id), "")
    bounds = None
    rec_cnt, rec_sz, recs, sblk = _read_dbc_records(wma_path)
    # WorldMapArea.dbc: 0:ID, 1:MapID, 2:AreaID, 3:AreaName(str), 4:locLeft(f), 5:locRight(f), 6:locTop(f), 7:locBottom(f)
    for i in range(rec_cnt):
        off = i * rec_sz
        if off + 32 > len(recs):
            break
        _, mid, aid, name_off, loc_left, loc_right, loc_top, loc_bottom = struct.unpack_from("<4I4f", recs, off)
        if mid == int(map_id) and aid == 0:
            nm = _get_str(sblk, name_off)
            if nm:
                area_name = nm
            bounds = {
                "maxX": round(loc_top, 3),
                "minX": round(loc_bottom, 3),
                "maxY": round(loc_left, 3),
                "minY": round(loc_right, 3),
            }
            break

    if not bounds:
        return {"ok": False, "reason": f"Sin entrada continental AreaID=0 para Map {map_id}"}

    nodes = {}
    if tn_path:
        t_cnt, t_sz, t_recs, t_sblk = _read_dbc_records(tn_path)
        # TaxiNodes.dbc: 0:ID, 1:ContinentID, 2:X(f), 3:Y(f), 4:Z(f), 5..20:Name_enus..
        for i in range(t_cnt):
            off = i * t_sz
            if off + 24 > len(t_recs):
                break
            nid, cid, nx, ny, nz, name_off = struct.unpack_from("<2I3fI", t_recs, off)
            nm = _get_str(t_sblk, name_off)
            if not nm and t_sz >= 32:
                # Fallback to esES/esMX or next non-empty localized name slot
                for loc_idx in range(1, min(16, (t_sz - 20) // 4)):
                    cand = _get_str(t_sblk, struct.unpack_from("<I", t_recs, off + 20 + loc_idx * 4)[0])
                    if cand:
                        nm = cand
                        break
            nodes[str(nid)] = {
                "m": int(cid),
                "x": round(nx, 2),
                "y": round(ny, 2),
                "z": round(nz, 2),
                "n": nm or f"Node #{nid}",
            }

    res = {"ok": True, "area_name": area_name, "bounds": bounds, "nodes": nodes}
    _META_CACHE[key] = res
    return res

def get_wowee_worldmap_png(map_id: int, exp_hint: str = "wotlk") -> bytes | None:
    key = (int(map_id), exp_hint)
    if key in _PNG_CACHE:
        return _PNG_CACHE[key]

    meta = get_wowee_worldmap_meta(map_id, exp_hint)
    area_name = meta.get("area_name") or CONTINENT_NAMES.get(int(map_id))
    if not area_name:
        return None

    tiles = []
    for idx in range(1, 13):
        tp = _resolve_asset_path(f"Interface/WorldMap/{area_name}/{area_name}{idx}.blp", exp_hint)
        if not tp:
            return None
        im = Image.open(tp).convert("RGBA")
        tiles.append(im)

    # 4 columns x 3 rows (tiles 1..12); crop right/bottom transparent padding to 1002x668 standard WoW WorldMap canvas
    tw, th = tiles[0].size
    canvas = Image.new("RGBA", (tw * 4, th * 3))
    for i, im in enumerate(tiles):
        col = i % 4
        row = i // 4
        canvas.paste(im, (col * tw, row * th))

    # Standard Blizzard WorldMap aspect ratio is 1002x668 (inside 1024x768)
    if canvas.size == (1024, 768):
        canvas = canvas.crop((0, 0, 1002, 668))

    out = io.BytesIO()
    canvas.save(out, format="PNG", optimize=True)
    png_bytes = out.getvalue()
    _PNG_CACHE[key] = png_bytes
    return png_bytes