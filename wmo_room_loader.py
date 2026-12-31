import os, struct, math

WOWEE_DATA_ROOT = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Wowee", "Data")
_ROOM_CACHE = {}

MAP_ID_TO_DIR = {
    0: "Azeroth", 1: "Kalimdor", 30: "PVPZone01", 33: "Shadowfang", 34: "StormwindJail",
    36: "DeadminesInstance", 43: "WailingCaverns", 47: "RazorfenKraulInstance", 48: "Blackfathom",
    70: "Uldaman", 90: "GnomeragonInstance", 109: "SunkenTemple", 129: "RazorfenDowns",
    189: "MonasteryInstances", 209: "TanarisInstance", 229: "BlackrockSpire", 230: "BlackrockDepths",
    249: "OnyxiaLairInstance", 269: "CavernsOfTime", 289: "SchoolofNecromancy", 309: "ZulGurub",
    329: "Stratholme", 349: "Mauradon", 389: "OrgrimmarInstance", 409: "MoltenCore",
    429: "DireMaul", 469: "BlackwingLair", 509: "AhnQiraj", 531: "AhnQirajTemple",
    532: "Karazhan", 533: "StratholmeRaid", 534: "HyjalPast", 540: "HellfireMilitary",
    542: "HellfireDemon", 543: "HellfireRampart", 544: "HellfireRaid", 545: "CoilfangPumping",
    546: "CoilfangMarsh", 547: "CoilfangDraenei", 548: "CoilfangRaid", 550: "TempestKeepArcane",
    552: "TempestKeepAtrium", 553: "TempestKeepFactory", 554: "TempestKeepRaid",
    555: "AuchindounShadow", 556: "AuchindounSethekk", 557: "AuchindounMana", 558: "AuchindounAuchenai",
    560: "HillsbradPast", 564: "BlackTemple", 565: "GruulsLair", 568: "ZulAman",
    571: "Northrend", 574: "Valgarde70", 575: "UtgardePinnacle", 576: "Nexus70",
    578: "Nexus80", 580: "SunwellPlateau", 585: "Sunwell5ManFix", 595: "StratholmeCOT",
    599: "Ulduar70", 600: "DrakTharonKeep", 601: "Azjol_UpperCity", 602: "Ulduar80",
    603: "UlduarRaid", 604: "GunDrak", 608: "DalaranPrison", 615: "ChamberOfAspectsBlack",
    616: "NexusRaid", 619: "Azjol_LowerCity", 624: "WintergraspRaid", 631: "IcecrownCitadel",
    632: "IcecrownCitadel5Man", 649: "ArgentTournamentRaid", 650: "ArgentTournamentDungeon",
    658: "QuarryOfTears", 668: "HallsOfReflection", 724: "ChamberOfAspectsRed",
}

def _lookup_map_dir_from_dbc(map_id: int, exp_hint: str = "wotlk") -> str | None:
    dbc_p = _resolve_asset_path("dbfilesclient/Map.dbc", exp_hint)
    if not dbc_p:
        return None
    buf = open(dbc_p, "rb").read()
    if len(buf) < 20 or buf[:4] != b"WDBC":
        return None
    rec_cnt, fld_cnt, rec_sz, str_sz = struct.unpack_from("<4I", buf, 4)
    str_base = 20 + rec_cnt * rec_sz
    if str_base + str_sz > len(buf):
        return None
    for i in range(rec_cnt):
        off = 20 + i * rec_sz
        mid, dir_off = struct.unpack_from("<2I", buf, off)
        if mid == int(map_id) and 0 <= dir_off < str_sz:
            nul = buf.find(b"\x00", str_base + dir_off)
            if nul != -1:
                return buf[str_base + dir_off:nul].decode("utf-8", errors="ignore")
    return None

def _resolve_asset_path(rel_path: str, exp_hint: str = "wotlk") -> str | None:
    clean = rel_path.replace("/", os.sep).replace("\\", os.sep).lstrip(os.sep)
    low = clean.lower()
    for sub in (exp_hint, "wotlk", "tbc", "classic", ""):
        base = os.path.join(WOWEE_DATA_ROOT, "expansions", sub) if sub else WOWEE_DATA_ROOT
        cand = os.path.join(base, low)
        if os.path.isfile(cand):
            return cand
        cand2 = os.path.join(base, clean)
        if os.path.isfile(cand2):
            return cand2
    return None

def _iter_chunks(buf: bytes):
    pos = 0
    n = len(buf)
    while pos + 8 <= n:
        fourcc = buf[pos:pos+4][::-1].decode("ascii", errors="ignore")
        size = struct.unpack_from("<I", buf, pos + 4)[0]
        end = pos + 8 + size
        if end > n:
            break
        yield fourcc, buf[pos+8:end]
        pos = end

def _world_to_wmo_local(wx: float, wy: float, wz: float, pos3, rot3):
    # WoW MODF placement: pos = (17066.666 - Z_modf, 17066.666 - X_modf, Y_modf)
    ox = 17066.6666 - pos3[2]
    oy = 17066.6666 - pos3[0]
    oz = pos3[1]
    dx, dy, dz = wx - ox, wy - oy, wz - oz
    # WoW MODF placement: base +90 deg yaw converts WMO local (X,Y,Z) to Server world (X,Y,Z)
    base_yaw = math.radians(rot3[1] + 180.0)
    yaw = -base_yaw
    cy, sy = math.cos(yaw), math.sin(yaw)
    lx = dx * cy - dy * sy
    ly = dx * sy + dy * cy
    return lx, ly, dz, (ox, oy, oz, base_yaw)

def _wmo_local_to_world(lx: float, ly: float, lz: float, xform):
    ox, oy, oz, yaw = xform
    cy, sy = math.cos(yaw), math.sin(yaw)
    wx = ox + (lx * cy - ly * sy)
    wy = oy + (lx * sy + ly * cy)
    wz = oz + lz
    return round(wx, 2), round(wy, 2), round(wz, 2)

def load_wmo_room_mesh(map_id: int, wx: float, wy: float, wz: float, exp_hint: str = "wotlk"):
    key = (int(map_id), round(wx / 20.0), round(wy / 20.0), round(wz / 20.0))
    if key in _ROOM_CACHE:
        return _ROOM_CACHE[key]

    map_dir = MAP_ID_TO_DIR.get(int(map_id)) or _lookup_map_dir_from_dbc(int(map_id), exp_hint)
    if not map_dir:
        return {"ok": False, "reason": f"Map {map_id} sin mapeo"}

    wdt_path = _resolve_asset_path(f"world/maps/{map_dir}/{map_dir}.wdt", exp_hint)
    if not wdt_path:
        return {"ok": False, "reason": f"No se encontro {map_dir}.wdt en Wowee/Data"}

    wdt_buf = open(wdt_path, "rb").read()
    wmo_rel = ""
    modf_entries = []
    for cc, data in _iter_chunks(wdt_buf):
        if cc == "MWMO":
            parts = [p.decode("utf-8", errors="ignore") for p in data.split(b"\x00") if p]
            if parts:
                wmo_rel = parts[0]
        elif cc == "MODF":
            for off in range(0, len(data) - 63, 64):
                pos3 = struct.unpack_from("<3f", data, off + 8)
                rot3 = struct.unpack_from("<3f", data, off + 20)
                modf_entries.append((pos3, rot3))

    if not wmo_rel or not modf_entries:
        # Read MWMO / MWID / MODF from the ADT tile containing (wx, wy)
        tx = int(32 - (wy / 533.3333333))
        ty = int(32 - (wx / 533.3333333))
        adt_names = []
        wmo_offsets = {}
        for suffix in (f"_{tx}_{ty}.adt", f"_{tx}_{ty}_obj0.adt"):
            adt_p = _resolve_asset_path(f"world/maps/{map_dir}/{map_dir}{suffix}", exp_hint)
            if not adt_p:
                continue
            adt_buf = open(adt_p, "rb").read()
            for cc, data in _iter_chunks(adt_buf):
                if cc == "MWMO":
                    off = 0
                    while off < len(data):
                        nul = data.find(b"\x00", off)
                        if nul == -1: nul = len(data)
                        s = data[off:nul].decode("utf-8", errors="ignore")
                        if s:
                            wmo_offsets[off] = s
                        off = nul + 1
                elif cc == "MWID":
                    for o in range(0, len(data) - 3, 4):
                        str_off = struct.unpack_from("<I", data, o)[0]
                        adt_names.append(wmo_offsets.get(str_off, ""))
                elif cc == "MODF":
                    for off in range(0, len(data) - 63, 64):
                        name_idx = struct.unpack_from("<I", data, off)[0]
                        pos3 = struct.unpack_from("<3f", data, off + 8)
                        rot3 = struct.unpack_from("<3f", data, off + 20)
                        bmin_w = struct.unpack_from("<3f", data, off + 32)
                        bmax_w = struct.unpack_from("<3f", data, off + 44)
                        cand_wmo = adt_names[name_idx] if name_idx < len(adt_names) else ""
                        if cand_wmo:
                            modf_entries.append((pos3, rot3, cand_wmo, bmin_w, bmax_w))
        if not modf_entries:
            # Outdoor / terrain-only encounter: extract ADT heightmap mesh (MCNK/MCVT) within 95m
            adt_p = _resolve_asset_path(f"world/maps/{map_dir}/{map_dir}_{tx}_{ty}.adt", exp_hint)
            if not adt_p:
                return {"ok": False, "reason": f"Sin WMO ni terreno en tile {map_dir}_{tx}_{ty}.adt"}
            adt_buf = open(adt_p, "rb").read()
            t_verts = []
            t_edges = []
            R2 = 145.0 * 145.0
            for cc, data in _iter_chunks(adt_buf):
                if cc == "MCNK" and len(data) > 128:
                    # MCNK header: indexX at 0x04, indexY at 0x08, pos at 0x68 (3 floats: X_adt, Y_adt, Z_adt)
                    m_pos = struct.unpack_from("<3f", data, 0x68)
                    # Convert MCNK base pos to server world coords
                    cx0 = 17066.6666 - m_pos[2]
                    cy0 = 17066.6666 - m_pos[0]
                    cz0 = m_pos[1]
                    if (cx0 - wx) ** 2 + (cy0 - wy) ** 2 > (140.0 ** 2):
                        continue
                    for scc, sdata in _iter_chunks(data[128:]):
                        if scc == "MCVT" and len(sdata) >= 145 * 4:
                            heights = struct.unpack_from("<145f", sdata, 0)
                            # Outer 9x9 grid vertices (indices in 145-array: row r has 9 outer + 8 inner = 17 per pair)
                            unit = 533.3333333 / 16.0 / 8.0
                            grid_idx = {}
                            for r in range(9):
                                for c in range(9):
                                    h = heights[r * 17 + c]
                                    vx = round(cx0 - r * unit, 2)
                                    vy = round(cy0 - c * unit, 2)
                                    vz = round(cz0 + h, 2)
                                    if (vx - wx) ** 2 + (vy - wy) ** 2 <= R2:
                                        grid_idx[(r, c)] = len(t_verts)
                                        t_verts.append((vx, vy, vz))
                            for r in range(9):
                                for c in range(9):
                                    if (r, c) in grid_idx and (r + 1, c) in grid_idx:
                                        t_edges.append([grid_idx[(r, c)], grid_idx[(r + 1, c)]])
                                    if (r, c) in grid_idx and (r, c + 1) in grid_idx:
                                        t_edges.append([grid_idx[(r, c)], grid_idx[(r, c + 1)]])
            if t_verts:
                res = {"ok": True, "wmo": f"{map_dir}_{tx}_{ty}.adt (Terreno)", "groups": [], "verts": t_verts, "edges": t_edges[:7000]}
                _ROOM_CACHE[key] = res
                return res
            return {"ok": False, "reason": f"Sin WMO ni terreno en tile {map_dir}_{tx}_{ty}.adt"}
        # Pick the MODF WMO whose world bounding box contains (wx, wy, wz)
        chosen = None
        for entry_m in modf_entries:
            pos3, rot3, cand_wmo, bmin_w, bmax_w = entry_m
            # Convert MODF bounds (Z_up=Y, X=17066.666-Z, Y=17066.666-X)
            wx0, wx1 = 17066.6666 - bmax_w[2], 17066.6666 - bmin_w[2]
            wy0, wy1 = 17066.6666 - bmax_w[0], 17066.6666 - bmin_w[0]
            if (wx0 - 25.0 <= wx <= wx1 + 25.0) and (wy0 - 25.0 <= wy <= wy1 + 25.0):
                chosen = (pos3, rot3, cand_wmo)
                break
        if not chosen:
            chosen = (modf_entries[0][0], modf_entries[0][1], modf_entries[0][2])
        pos3, rot3, wmo_rel = chosen
    else:
        pos3, rot3 = modf_entries[0]

    root_wmo_path = _resolve_asset_path(wmo_rel, exp_hint)
    if not root_wmo_path:
        return {"ok": False, "reason": f"No se encontro {wmo_rel}"}

    lx, ly, lz, xform = _world_to_wmo_local(wx, wy, wz, pos3, rot3)

    root_buf = open(root_wmo_path, "rb").read()
    group_bboxes = []
    motx_buf = b""
    materials = []
    for cc, data in _iter_chunks(root_buf):
        if cc == "MOTX":
            motx_buf = data
        elif cc == "MOMT":
            # SMOMaterial (64 bytes): flags(0), shader(4), blendMode(8), texture_1(12)
            for off in range(0, len(data) - 63, 64):
                _, _, blend_mode, tex1_off = struct.unpack_from("<4I", data, off)
                tex_name = ""
                if 0 <= tex1_off < len(motx_buf):
                    nul = motx_buf.find(b"\x00", tex1_off)
                    if nul != -1:
                        tex_name = motx_buf[tex1_off:nul].decode("utf-8", errors="ignore").replace("\\", "/")
                materials.append({"tex": tex_name, "blend": int(blend_mode)})
        elif cc == "MOGI":
            for off in range(0, len(data) - 31, 32):
                flags = struct.unpack_from("<I", data, off)[0]
                bmin = struct.unpack_from("<3f", data, off + 4)
                bmax = struct.unpack_from("<3f", data, off + 16)
                group_bboxes.append((len(group_bboxes), flags, bmin, bmax))

    base_no_ext = root_wmo_path[:-4]
    verts_world = []
    normals_world = []
    uvs_world = []
    edges = []
    batches_by_tex = {}
    matched_groups = []
    R2 = 95.0 * 95.0

    for g_idx in range(len(group_bboxes)):
        grp_file = f"{base_no_ext}_{g_idx:03d}.wmo"
        if not os.path.isfile(grp_file):
            continue
        g_buf = open(grp_file, "rb").read()
        g_verts = []
        g_norms = []
        g_uvs = []
        g_indices = []
        g_batches = []
        for cc, data in _iter_chunks(g_buf):
            if cc == "MOGP" and len(data) > 68:
                for sub_cc, sub_data in _iter_chunks(data[68:]):
                    if sub_cc == "MOVT":
                        for off in range(0, len(sub_data) - 11, 12):
                            vx, vy, vz = struct.unpack_from("<3f", sub_data, off)
                            g_verts.append(_wmo_local_to_world(vx, vy, vz, xform))
                    elif sub_cc == "MONR":
                        for off in range(0, len(sub_data) - 11, 12):
                            nx, ny, nz = struct.unpack_from("<3f", sub_data, off)
                            g_norms.append([round(nx, 3), round(ny, 3), round(nz, 3)])
                    elif sub_cc == "MOTV" and not g_uvs:
                        for off in range(0, len(sub_data) - 7, 8):
                            u, v = struct.unpack_from("<2f", sub_data, off)
                            g_uvs.append([round(u, 4), round(v, 4)])
                    elif sub_cc == "MOVI":
                        g_indices = list(struct.unpack_from(f"<{len(sub_data)//2}H", sub_data, 0))
                    elif sub_cc == "MOBA":
                        # SMOBatch (24 bytes): first_index at +12 (uint32), num_indices at +16 (uint16), material_id at +23 (uint8)
                        for off in range(0, len(sub_data) - 23, 24):
                            first_idx = struct.unpack_from("<I", sub_data, off + 12)[0]
                            num_idx = struct.unpack_from("<H", sub_data, off + 16)[0]
                            mat_id = sub_data[off + 23]
                            g_batches.append((first_idx, num_idx, mat_id))
        if not g_verts:
            continue
        in_room = [((v[0] - wx) ** 2 + (v[1] - wy) ** 2 <= R2 and abs(v[2] - wz) <= 45.0) for v in g_verts]
        if not any(in_room):
            continue
        matched_groups.append(g_idx)
        remap = {}
        for vi, inside in enumerate(in_room):
            if inside:
                remap[vi] = len(verts_world)
                verts_world.append(g_verts[vi])
                normals_world.append(g_norms[vi] if vi < len(g_norms) else [0.0, 0.0, 1.0])
                uvs_world.append(g_uvs[vi] if vi < len(g_uvs) else [0.0, 0.0])

        if not g_batches and g_indices:
            g_batches = [(0, len(g_indices), 0)]

        seen_e = set()
        for first_idx, num_idx, mat_id in g_batches:
            mat = materials[mat_id] if mat_id < len(materials) else {"tex": "", "blend": 0}
            if mat["blend"] >= 2:
                continue
            b_key = (mat["tex"], mat["blend"])
            tri_list = batches_by_tex.setdefault(b_key, [])
            end_idx = min(first_idx + num_idx, len(g_indices))
            for k in range(first_idx, end_idx - 2, 3):
                i0, i1, i2 = g_indices[k], g_indices[k + 1], g_indices[k + 2]
                if i0 in remap and i1 in remap and i2 in remap:
                    r0, r1, r2 = remap[i0], remap[i1], remap[i2]
                    tri_list.extend((r0, r1, r2))
                    for a, b in ((r0, r1), (r1, r2), (r2, r0)):
                        ek = (a, b) if a < b else (b, a)
                        if ek not in seen_e:
                            seen_e.add(ek)
                            edges.append([a, b])

    batches_out = [{"tex": k[0], "blend": k[1], "tris": v} for k, v in batches_by_tex.items() if v]
    step_e = max(1, len(edges) // 18000)
    res = {
        "ok": True,
        "wmo": os.path.basename(root_wmo_path),
        "groups": matched_groups,
        "verts": verts_world,
        "normals": normals_world,
        "uvs": uvs_world,
        "batches": batches_out,
        "edges": edges[::step_e],
    }
    _ROOM_CACHE[key] = res
    return res

_WMO_TEX_CACHE = {}

def get_wmo_texture_png(tex_rel: str, exp_hint: str = "wotlk") -> bytes | None:
    import io
    from PIL import Image
    clean_rel = (tex_rel or "").replace("\\", "/").lstrip("/")
    if not clean_rel or ".." in clean_rel:
        return None
    ck = (clean_rel.lower(), exp_hint)
    if ck in _WMO_TEX_CACHE:
        return _WMO_TEX_CACHE[ck]
    p = _resolve_asset_path(clean_rel, exp_hint)
    if not p or not os.path.isfile(p):
        return None
    im = Image.open(p).convert("RGBA")
    out = io.BytesIO()
    im.save(out, format="PNG", optimize=True)
    png = out.getvalue()
    _WMO_TEX_CACHE[ck] = png
    return png
