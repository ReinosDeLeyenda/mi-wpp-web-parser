import io
import math
import os
import struct
from PIL import Image, ImageDraw, ImageEnhance, ImageChops
from wmo_room_loader import _resolve_asset_path

_DBC_CACHE = {}
_PORTRAIT_CACHE = {}

def _load_dbc(name: str, exp_hint: str):
    key = (name, exp_hint)
    if key in _DBC_CACHE:
        return _DBC_CACHE[key]
    p = _resolve_asset_path(f"dbfilesclient/{name}.dbc", exp_hint)
    if not p:
        return None
    buf = open(p, "rb").read()
    if len(buf) < 20 or buf[:4] != b"WDBC":
        return None
    rec_cnt, fld_cnt, rec_sz, str_sz = struct.unpack_from("<4I", buf, 4)
    str_base = 20 + rec_cnt * rec_sz
    res = (rec_cnt, fld_cnt, rec_sz, buf[20:str_base], buf[str_base:str_base + str_sz])
    _DBC_CACHE[key] = res
    return res

def _dbc_str(sblk: bytes, off: int) -> str:
    if off <= 0 or off >= len(sblk):
        return ""
    nul = sblk.find(b"\x00", off)
    return sblk[off:nul].decode("utf-8", errors="ignore") if nul != -1 else ""

def _re_sub_ext(path_str: str, new_ext: str) -> str:
    base, _ = os.path.splitext(path_str.replace("\\", "/"))
    return base + new_ext

def _lookup_hair_geoset(race_id: int, sex_id: int, hair_style: int, exp_hint: str) -> int:
    chg = _load_dbc("CharHairGeosets", exp_hint)
    if not chg:
        return 1
    cnt, fld, sz, recs, _ = chg
    for i in range(cnt):
        off = i * sz
        if off + 20 > len(recs):
            break
        _, r, s, var_id, geo_id = struct.unpack_from("<5I", recs, off)
        if r == race_id and s == sex_id and var_id == hair_style:
            return geo_id if geo_id > 0 else 1
    return 1
def resolve_display_assets(display_id: int, exp_hint: str = "wotlk") -> dict | None:
    cdi = _load_dbc("CreatureDisplayInfo", exp_hint)
    cmd = _load_dbc("CreatureModelData", exp_hint)
    if not cdi or not cmd:
        return None
    rec_cnt, fld_cnt, rec_sz, recs, sblk = cdi
    model_id = 0
    ext_id = 0
    tex_vars = []
    for i in range(rec_cnt):
        off = i * rec_sz
        if off + 36 > len(recs):
            break
        did = struct.unpack_from("<I", recs, off)[0]
        if did == int(display_id):
            model_id = struct.unpack_from("<I", recs, off + 4)[0]
            ext_id = struct.unpack_from("<I", recs, off + 12)[0]
            for ti in (6, 7, 8):
                if ti * 4 + 4 <= rec_sz:
                    tv = _dbc_str(sblk, struct.unpack_from("<I", recs, off + ti * 4)[0])
                    if tv:
                        tex_vars.append(tv)
            break
    if not model_id:
        return None
    m_cnt, _, m_sz, m_recs, m_sblk = cmd
    model_path = ""
    for i in range(m_cnt):
        off = i * m_sz
        if off + 12 > len(m_recs):
            break
        mid = struct.unpack_from("<I", m_recs, off)[0]
        if mid == model_id:
            model_path = _dbc_str(m_sblk, struct.unpack_from("<I", m_recs, off + 8)[0])
            break
    if not model_path:
        return None
    m2_rel = _re_sub_ext(model_path, ".m2")
    skin_rel = _re_sub_ext(model_path, "00.skin")
    model_dir = os.path.dirname(m2_rel).replace("\\", "/")
    model_stem = os.path.splitext(os.path.basename(m2_rel))[0]
    tex_rel = ""
    hair_geo = 0
    if ext_id:
        cdie = _load_dbc("CreatureDisplayInfoExtra", exp_hint)
        if cdie:
            e_cnt, e_fld, e_sz, e_recs, e_sblk = cdie
            bake_col = 20 if e_fld >= 21 else (e_fld - 1)
            for i in range(e_cnt):
                off = i * e_sz
                if off + (bake_col + 1) * 4 > len(e_recs):
                    break
                eid = struct.unpack_from("<I", e_recs, off)[0]
                if eid == ext_id:
                    _, race_id, sex_id, _, _, hair_style = struct.unpack_from("<6I", e_recs, off)
                    hair_geo = _lookup_hair_geoset(race_id, sex_id, hair_style, exp_hint)
                    bname = _dbc_str(e_sblk, struct.unpack_from("<I", e_recs, off + bake_col * 4)[0])
                    if bname:
                        tex_rel = f"Textures/BakedNpcTextures/{bname}"
                    break
    if not tex_rel:
        for tv in list(tex_vars) + [model_stem, f"{model_stem}Skin", f"{model_stem}_01"]:
            if not tv:
                continue
            fn = tv if tv.lower().endswith(".blp") else f"{tv}.blp"
            rel_c = f"{model_dir}/{fn}" if model_dir else fn
            if _resolve_asset_path(rel_c, exp_hint):
                tex_rel = rel_c
                break
    return {"m2": m2_rel, "skin": skin_rel, "tex": tex_rel, "ext_id": ext_id, "hair_geo": hair_geo}
def _parse_m2_and_skin(m2_path: str, skin_path: str, is_char: bool = False, hair_geo: int = 1):
    m2 = open(m2_path, "rb").read()
    if len(m2) < 0x80 or m2[:4] != b"MD20":
        return None, None
    n_verts, ofs_verts = struct.unpack_from("<2I", m2, 0x3C)
    if n_verts == 0 or ofs_verts + n_verts * 48 > len(m2):
        return None, None
    n_rflags, ofs_rflags = struct.unpack_from("<2I", m2, 0x6C)
    blend_modes = []
    if n_rflags > 0 and ofs_rflags + n_rflags * 4 <= len(m2):
        for ri in range(n_rflags):
            _, bm = struct.unpack_from("<2H", m2, ofs_rflags + ri * 4)
            blend_modes.append(bm)
    verts = []
    for i in range(n_verts):
        off = ofs_verts + i * 48
        px, py, pz = struct.unpack_from("<3f", m2, off)
        nx, ny, nz = struct.unpack_from("<3f", m2, off + 20)
        u, v = struct.unpack_from("<2f", m2, off + 32)
        verts.append((px, py, pz, nx, ny, nz, u, v))
    if not skin_path or not os.path.isfile(skin_path):
        alt_skin = m2_path[:-3] + "01.skin" if m2_path.lower().endswith(".m2") else ""
        if alt_skin and os.path.isfile(alt_skin):
            skin_path = alt_skin
        else:
            return verts, []
    sk = open(skin_path, "rb").read()
    if len(sk) < 44 or sk[:4] != b"SKIN":
        return verts, []
    n_idx, ofs_idx, n_tri, ofs_tri, _, _, n_sub, ofs_sub, n_texu, ofs_texu = struct.unpack_from("<10I", sk, 4)
    if n_idx == 0 or n_tri < 3 or ofs_idx + n_idx * 2 > len(sk) or ofs_tri + n_tri * 2 > len(sk):
        return verts, []
    idx_arr = struct.unpack_from(f"<{n_idx}H", sk, ofs_idx)
    tri_raw = struct.unpack_from(f"<{n_tri}H", sk, ofs_tri)
    sub_blend = {}
    if n_texu > 0 and ofs_texu + n_texu * 24 <= len(sk):
        for ti in range(n_texu):
            toff = ofs_texu + ti * 24
            _, _, sub_idx, _, rf_idx = struct.unpack_from("<5H", sk, toff)
            bm = blend_modes[rf_idx] if rf_idx < len(blend_modes) else 0
            if sub_idx not in sub_blend:
                sub_blend[sub_idx] = bm
    allowed_ranges = []
    sub_stride = 48 if (n_sub > 0 and ofs_sub + n_sub * 48 <= len(sk)) else 32
    if n_sub > 0 and ofs_sub + n_sub * sub_stride <= len(sk):
        allowed_ids = {0, 1, 2, 3, hair_geo, 101, 102, 201, 202, 301, 302, 401, 402, 501, 502, 701, 702, 801, 802, 901, 902, 1301, 1302, 1501} if is_char else None
        for si in range(n_sub):
            soff = ofs_sub + si * sub_stride
            sub_id, _, _, _, idx_start, idx_cnt = struct.unpack_from("<6H", sk, soff)
            if sub_blend.get(si, 0) >= 2:
                continue
            if not is_char or sub_id in allowed_ids:
                allowed_ranges.append((idx_start, idx_start + idx_cnt))
    if not allowed_ranges:
        allowed_ranges = [(0, n_tri)]
    tris = []
    for r_start, r_end in allowed_ranges:
        for i in range(r_start, min(r_end, len(tri_raw)) - 2, 3):
            a, b, c = tri_raw[i], tri_raw[i + 1], tri_raw[i + 2]
            if a < n_idx and b < n_idx and c < n_idx:
                va, vb, vc = idx_arr[a], idx_arr[b], idx_arr[c]
                if va < n_verts and vb < n_verts and vc < n_verts:
                    tris.append((va, vb, vc))
    return verts, tris

def _affine_coeffs(src_pts, dst_pts):
    (x0, y0), (x1, y1), (x2, y2) = dst_pts
    (u0, v0), (u1, v1), (u2, v2) = src_pts
    det = (x0 - x2) * (y1 - y2) - (x1 - x2) * (y0 - y2)
    if abs(det) < 1e-4:
        return None
    a = ((u0 - u2) * (y1 - y2) - (u1 - u2) * (y0 - y2)) / det
    b = ((x0 - x2) * (u1 - u2) - (x1 - x2) * (u0 - u2)) / det
    c = u2 - a * x2 - b * y2
    d = ((v0 - v2) * (y1 - y2) - (v1 - v2) * (y0 - y2)) / det
    e = ((x0 - x2) * (v1 - v2) - (x1 - x2) * (v0 - v2)) / det
    f = v2 - d * x2 - e * y2
    return (a, b, c, d, e, f)
def render_npc_portrait_png(display_id: int, exp_hint: str = "wotlk", size: int = 320) -> bytes | None:
    key = (int(display_id), exp_hint, int(size))
    if key in _PORTRAIT_CACHE:
        return _PORTRAIT_CACHE[key]
    info = resolve_display_assets(display_id, exp_hint)
    if not info:
        return None
    m2_abs = _resolve_asset_path(info["m2"], exp_hint)
    skin_abs = _resolve_asset_path(info["skin"], exp_hint) if info["skin"] else None
    tex_abs = _resolve_asset_path(info["tex"], exp_hint) if info["tex"] else None
    tex_img = None
    tw = th = 0
    if tex_abs and os.path.isfile(tex_abs):
        try:
            tex_img = Image.open(tex_abs).convert("RGBA")
            tw, th = tex_img.size
        except Exception:
            tex_img = None
    is_char = bool(info.get("ext_id"))
    verts, tris = _parse_m2_and_skin(m2_abs, skin_abs, is_char=is_char, hair_geo=info.get("hair_geo", 1)) if m2_abs else (None, None)
    S = size * 2
    img = Image.new("RGBA", (S, S), (16, 21, 29, 255))
    if verts and tris:
        zs = [v[2] for v in verts]
        min_z, max_z = min(zs), max(zs)
        h_total = max(0.2, max_z - min_z)
        z_cut = min_z + h_total * (0.45 if h_total > 1.35 else 0.0)
        head_verts = [v for v in verts if v[2] >= z_cut] or verts
        hx, hy, hz = [v[0] for v in head_verts], [v[1] for v in head_verts], [v[2] for v in head_verts]
        cx, cy, cz = (min(hx) + max(hx)) * 0.5, (min(hy) + max(hy)) * 0.5, (min(hz) + max(hz)) * 0.5
        span = max(max(hx) - min(hx), max(hy) - min(hy), max(hz) - min(hz), 0.35)
        scale = (S * 0.84) / span
        yaw = -0.35
        cos_y, sin_y = math.cos(yaw), math.sin(yaw)
        proj_v = []
        for (px, py, pz, nx, ny, nz, u, v) in verts:
            dx, dy, dz = px - cx, py - cy, pz - cz
            rx = dx * cos_y - dy * sin_y
            ry = dx * sin_y + dy * cos_y
            sx = S * 0.5 - ry * scale
            sy = S * 0.52 - dz * scale
            rnx = nx * cos_y - ny * sin_y
            shade = max(0.68, min(1.18, 0.86 + rnx * 0.25 + nz * 0.14))
            proj_v.append((sx, sy, rx, shade, u, v))
        render_tris = []
        for (ia, ib, ic) in tris:
            va, vb, vc = proj_v[ia], proj_v[ib], proj_v[ic]
            if (vb[0] - va[0]) * (vc[1] - va[1]) - (vb[1] - va[1]) * (vc[0] - va[0]) <= 0:
                continue
            depth = (va[2] + vb[2] + vc[2]) / 3.0
            shade = (va[3] + vb[3] + vc[3]) / 3.0
            render_tris.append((depth, shade, va, vb, vc))
        render_tris.sort(key=lambda item: item[0])
        draw = ImageDraw.Draw(img, "RGBA")
        for _, shade, va, vb, vc in render_tris:
            dst = [(va[0], va[1]), (vb[0], vb[1]), (vc[0], vc[1])]
            if tex_img and tw > 0 and th > 0:
                src = [((va[4] % 1.0) * tw, (va[5] % 1.0) * th), ((vb[4] % 1.0) * tw, (vb[5] % 1.0) * th), ((vc[4] % 1.0) * tw, (vc[5] % 1.0) * th)]
                coeffs = _affine_coeffs(src, dst)
                if not coeffs:
                    continue
                min_x = max(0, int(min(va[0], vb[0], vc[0])))
                min_y = max(0, int(min(va[1], vb[1], vc[1])))
                max_x = min(S - 1, int(math.ceil(max(va[0], vb[0], vc[0]))))
                max_y = min(S - 1, int(math.ceil(max(va[1], vb[1], vc[1]))))
                bw, bh = max_x - min_x + 1, max_y - min_y + 1
                if bw <= 0 or bh <= 0:
                    continue
                a, b, c, d, e, f = coeffs
                c_off = c + a * min_x + b * min_y
                f_off = f + d * min_x + e * min_y
                patch = tex_img.transform((bw, bh), Image.Transform.AFFINE, (a, b, c_off, d, e, f_off), resample=Image.Resampling.BILINEAR)
                patch_rgb = ImageEnhance.Brightness(patch.convert("RGB")).enhance(shade)
                tri_mask = Image.new("L", (bw, bh), 0)
                ImageDraw.Draw(tri_mask).polygon([(x - min_x, y - min_y) for (x, y) in dst], fill=255)
                tex_alpha = patch.split()[3].point(lambda a_v: 255 if a_v >= 96 else 0)
                final_mask = ImageChops.multiply(tri_mask, tex_alpha)
                img.paste(patch_rgb, (min_x, min_y), final_mask)
            else:
                vc_i = int(175 * shade)
                draw.polygon(dst, fill=(vc_i, int(vc_i * 1.04), min(255, int(vc_i * 1.12)), 255))
    elif tex_img:
        img.paste(tex_img.resize((S, S), Image.Resampling.LANCZOS), (0, 0))
    else:
        return None
    img = img.resize((size, size), Image.Resampling.LANCZOS)
    out = io.BytesIO()
    img.save(out, format="PNG", optimize=True)
    png = out.getvalue()
    _PORTRAIT_CACHE[key] = png
    return png
_NPC_MESH_CACHE = {}

def get_npc_m2_mesh(display_id: int, exp_hint: str = "wotlk") -> dict:
    key = (int(display_id), exp_hint)
    if key in _NPC_MESH_CACHE:
        return _NPC_MESH_CACHE[key]
    info = resolve_display_assets(display_id, exp_hint)
    if not info:
        return {"ok": False}
    disp_scale = 1.0
    cdi = _load_dbc("CreatureDisplayInfo", exp_hint)
    if cdi:
        rec_cnt, _, rec_sz, recs, _ = cdi
        for i in range(rec_cnt):
            off = i * rec_sz
            if off + 20 <= len(recs) and struct.unpack_from("<I", recs, off)[0] == int(display_id):
                sc = struct.unpack_from("<f", recs, off + 16)[0]
                if 0.1 <= sc <= 15.0:
                    disp_scale = round(sc, 3)
                break
    m2_abs = _resolve_asset_path(info["m2"], exp_hint)
    skin_abs = _resolve_asset_path(info["skin"], exp_hint) if info["skin"] else None
    if not m2_abs or not os.path.isfile(m2_abs):
        return {"ok": False}
    m2_low = (info.get("m2") or "").lower()
    if any(k in m2_low for k in ("spell", "trigger", "invisible", "fx", "beam", "aura", "flame", "fire", "cloud", "smoke", "dummy", "target")):
        return {"ok": False}
    is_char = bool(info.get("ext_id"))
    verts, tris = _parse_m2_and_skin(m2_abs, skin_abs, is_char=is_char, hair_geo=info.get("hair_geo", 1))
    if not verts or not tris:
        return {"ok": False}
    xs = [v[0] for v in verts]; ys = [v[1] for v in verts]; zs = [v[2] for v in verts]
    dx, dy, dz = (max(xs) - min(xs)), (max(ys) - min(ys)), (max(zs) - min(zs))
    if dx < 0.25 or dy < 0.25 or dz < 0.25:
        return {"ok": False}
    if dz * disp_scale > 11.5:
        disp_scale = round(11.5 / max(0.5, dz), 3)

    # Parse multi-texture batches (solid armor + additive glow textures like BoneGuardGlow.blp)
    batches = []
    try:
        m2 = open(m2_abs, "rb").read()
        sk_use = skin_abs if (skin_abs and os.path.isfile(skin_abs)) else (m2_abs[:-3] + "01.skin")
        sk = open(sk_use, "rb").read() if os.path.isfile(sk_use) else b""
        if len(m2) >= 0x90 and m2[:4] == b"MD20" and len(sk) >= 44 and sk[:4] == b"SKIN":
            n_tex, ofs_tex = struct.unpack_from("<2I", m2, 0x50)
            n_rf, ofs_rf = struct.unpack_from("<2I", m2, 0x6C)
            n_tl, ofs_tl = struct.unpack_from("<2I", m2, 0x84)
            tex_paths = []
            for ti in range(n_tex):
                if ofs_tex + (ti + 1) * 16 > len(m2):
                    break
                ttype, _, slen, sofs = struct.unpack_from("<4I", m2, ofs_tex + ti * 16)
                if ttype == 0 and slen > 0 and sofs + slen <= len(m2):
                    tp = m2[sofs:sofs + slen].rstrip(b"\x00").decode("latin1", errors="ignore").replace("\\", "/")
                    tex_paths.append(tp)
                else:
                    tex_paths.append(info.get("tex") or "")
            bmodes = []
            for ri in range(n_rf):
                if ofs_rf + (ri + 1) * 4 <= len(m2):
                    _, bm = struct.unpack_from("<2H", m2, ofs_rf + ri * 4)
                    bmodes.append(bm)
            tlookup = struct.unpack_from(f"<{n_tl}H", m2, ofs_tl) if (n_tl > 0 and ofs_tl + n_tl * 2 <= len(m2)) else ()
            n_idx, ofs_idx, n_tri, ofs_tri, _, _, n_sub, ofs_sub, n_texu, ofs_texu = struct.unpack_from("<10I", sk, 4)
            idx_arr = struct.unpack_from(f"<{n_idx}H", sk, ofs_idx)
            tri_raw = struct.unpack_from(f"<{n_tri}H", sk, ofs_tri)
            sub_stride = 48 if (n_sub > 0 and ofs_sub + n_sub * 48 <= len(sk)) else 32
            subs = []
            for si in range(n_sub):
                sub_id, _, _, _, i_st, i_cnt = struct.unpack_from("<6H", sk, ofs_sub + si * sub_stride)
                subs.append((sub_id, i_st, i_cnt))
            allowed_ids = {0, 1, 2, 3, info.get("hair_geo", 1), 101, 102, 201, 202, 301, 302, 401, 402, 501, 502, 701, 702, 801, 802, 901, 902, 1301, 1302, 1501} if is_char else None
            for bi in range(n_texu):
                if ofs_texu + (bi + 1) * 24 > len(sk):
                    break
                _, _, sub_i, _, rf_i, _, _, tc_i = struct.unpack_from("<8H", sk, ofs_texu + bi * 24)
                if sub_i >= len(subs):
                    continue
                sub_id, i_st, i_cnt = subs[sub_i]
                if is_char and sub_id not in allowed_ids:
                    continue
                bm = bmodes[rf_i] if rf_i < len(bmodes) else 0
                t_idx = tlookup[tc_i] if tc_i < len(tlookup) else 0
                t_rel = tex_paths[t_idx] if t_idx < len(tex_paths) else (info.get("tex") or "")
                t_low = t_rel.lower()
                if any(s in t_low for s in ("smoke", "ring_", "blank4")):
                    continue
                b_tris = []
                for k in range(i_st, min(i_st + i_cnt - 2, n_tri - 2), 3):
                    l0, l1, l2 = tri_raw[k], tri_raw[k + 1], tri_raw[k + 2]
                    if l0 < n_idx and l1 < n_idx and l2 < n_idx:
                        v0, v1, v2 = idx_arr[l0], idx_arr[l1], idx_arr[l2]
                        if v0 < len(verts) and v1 < len(verts) and v2 < len(verts):
                            b_tris.extend((v0, v1, v2))
                if b_tris:
                    batches.append({"tex": t_rel, "blend": bm, "tris": b_tris})
    except Exception:
        batches = []

    v_out = [[round(v[0], 3), round(v[1], 3), round(v[2], 3)] for v in verts]
    n_out = [[round(v[3], 3), round(v[4], 3), round(v[5], 3)] for v in verts]
    u_out = [[round(v[6], 4), round(v[7], 4)] for v in verts]
    t_flat = []
    for (a, b, c) in tris:
        t_flat.extend((a, b, c))
    if not batches:
        batches = [{"tex": info.get("tex") or "", "blend": 0, "tris": t_flat}]
    res = {
        "ok": True,
        "display_id": int(display_id),
        "scale": disp_scale,
        "tex": info.get("tex") or "",
        "verts": v_out,
        "normals": n_out,
        "uvs": u_out,
        "tris": t_flat,
        "batches": batches,
    }
    _NPC_MESH_CACHE[key] = res
    return res

_NAME_TO_DISPLAY_CACHE = {}

def find_display_id_by_name(npc_name: str, exp_hint: str = "wotlk") -> int:
    clean = re.sub(r"[^a-z0-9]", "", (npc_name or "").lower())
    if len(clean) < 4:
        return 0
    key = (clean, exp_hint)
    if key in _NAME_TO_DISPLAY_CACHE:
        return _NAME_TO_DISPLAY_CACHE[key]
    cmd = _load_dbc("CreatureModelData", exp_hint)
    cdi = _load_dbc("CreatureDisplayInfo", exp_hint)
    if not cmd or not cdi:
        return 0
    rec_cnt_m, _, rec_sz_m, recs_m, sblk_m = cmd
    matched_model_ids = set()
    for i in range(rec_cnt_m):
        off = i * rec_sz_m
        if off + 12 > len(recs_m):
            break
        mid, _, m_ofs = struct.unpack_from("<III", recs_m, off)
        m_path = _dbc_str(sblk_m, m_ofs)
        stem = re.sub(r"[^a-z0-9]", "", os.path.splitext(os.path.basename(m_path))[0].lower())
        if stem and (clean == stem or (len(stem) >= 6 and (clean in stem or stem in clean))):
            matched_model_ids.add(mid)
    found_did = 0
    if matched_model_ids:
        rec_cnt_d, _, rec_sz_d, recs_d, _ = cdi
        for i in range(rec_cnt_d):
            off = i * rec_sz_d
            if off + 8 > len(recs_d):
                break
            did, mid = struct.unpack_from("<II", recs_d, off)
            if mid in matched_model_ids:
                found_did = did
                break
    _NAME_TO_DISPLAY_CACHE[key] = found_did
    return found_did
