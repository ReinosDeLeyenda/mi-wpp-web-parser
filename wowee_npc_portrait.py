from pathlib import Path
import re
import io
import math
import os
import struct
from PIL import Image, ImageDraw, ImageEnhance, ImageChops
from wmo_room_loader import _resolve_asset_path

_DBC_CACHE = {}
_PORTRAIT_CACHE = {}


def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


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

def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


def _dbc_str(sblk: bytes, off: int) -> str:
    if off <= 0 or off >= len(sblk):
        return ""
    nul = sblk.find(b"\x00", off)
    return sblk[off:nul].decode("utf-8", errors="ignore") if nul != -1 else ""

def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


def _re_sub_ext(path_str: str, new_ext: str) -> str:
    base, _ = os.path.splitext(path_str.replace("\\", "/"))
    return base + new_ext

def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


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
def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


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
def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


def _skin_m2_stand_pose(m2: bytes, verts: list, m2_abs_path: str = "") -> list:
    if len(m2) < 0x90 or m2[:4] != b"MD20":
        return verts
    n_anim, ofs_anim = struct.unpack_from("<2I", m2, 0x1C)
    n_bones, ofs_bones = struct.unpack_from("<2I", m2, 0x2C)
    n_verts, ofs_verts = struct.unpack_from("<2I", m2, 0x3C)
    if n_bones == 0 or ofs_bones + n_bones * 88 > len(m2) or n_verts != len(verts):
        return verts
    stand_idx, stand_anim_id, stand_var, stand_flags = 0, 0, 0, 0x20
    if n_anim > 0 and ofs_anim + n_anim * 64 <= len(m2):
        for ai in range(n_anim):
            aid, var_idx, _, _, flg = struct.unpack_from("<2HIfI", m2, ofs_anim + ai * 64)
            if aid == 0 and var_idx == 0:
                stand_idx, stand_anim_id, stand_var, stand_flags = ai, aid, var_idx, flg
                break
            if aid == 0:
                stand_idx, stand_anim_id, stand_var, stand_flags = ai, aid, var_idx, flg
    anim_blob = b""
    if not (stand_flags & 0x20) and m2_abs_path:
        stem = os.path.splitext(m2_abs_path)[0]
        anim_file = f"{stem}{stand_anim_id:04d}-{stand_var:02d}.anim"
        if os.path.isfile(anim_file):
            try:
                anim_blob = open(anim_file, "rb").read()
            except Exception:
                anim_blob = b""

    def _read_track_val(tr_off: int, kind: str):
        _, _, _, _, n_k, ofs_k = struct.unpack_from("<Hh4I", m2, tr_off)
        if n_k == 0 or ofs_k + n_k * 8 > len(m2):
            return None
        seq = stand_idx if stand_idx < n_k else 0
        blob = m2 if ((stand_flags & 0x20) or n_k == 1 or not anim_blob) else anim_blob
        if not blob:
            return None
        cnt, arr_ofs = struct.unpack_from("<2I", m2, ofs_k + seq * 8)
        if cnt == 0:
            return None
        if kind == "vec3" and arr_ofs + 12 <= len(blob):
            return struct.unpack_from("<3f", blob, arr_ofs)
        if kind == "quat" and arr_ofs + 8 <= len(blob):
            qx, qy, qz, qw = struct.unpack_from("<4h", blob, arr_ofs)

            def _cq(v):
                return (v + 32768) / 32767.0 if v < 0 else (v - 32767) / 32767.0
            x, y, z, w = _cq(qx), _cq(qy), _cq(qz), _cq(qw)
            nrm = (x*x + y*y + z*z + w*w) ** 0.5
            return (x/nrm, y/nrm, z/nrm, w/nrm) if nrm > 1e-6 else (0.0, 0.0, 0.0, 1.0)
        return None

    def _mat_mul(A, B):
        return [[sum(A[r][k] * B[k][c] for k in range(4)) for c in range(4)] for r in range(4)]


    def _bone_local(boff: int):
        trans = _read_track_val(boff + 16, "vec3") or (0.0, 0.0, 0.0)
        qx, qy, qz, qw = _read_track_val(boff + 36, "quat") or (0.0, 0.0, 0.0, 1.0)
        sx, sy, sz = _read_track_val(boff + 56, "vec3") or (1.0, 1.0, 1.0)
        if sx < 0.001: sx = 1.0
        if sy < 0.001: sy = 1.0
        if sz < 0.001: sz = 1.0
        px, py, pz = struct.unpack_from("<3f", m2, boff + 76)
        xx, yy, zz = qx*qx, qy*qy, qz*qz
        xy, xz, yz = qx*qy, qx*qz, qy*qz
        wx, wy, wz = qw*qx, qw*qy, qw*qz
        r00, r01, r02 = (1 - 2*(yy + zz))*sx, (2*(xy - wz))*sy, (2*(xz + wy))*sz
        r10, r11, r12 = (2*(xy + wz))*sx, (1 - 2*(xx + zz))*sy, (2*(yz - wx))*sz
        r20, r21, r22 = (2*(xz - wy))*sx, (2*(yz + wx))*sy, (1 - 2*(xx + yy))*sz
        tx = (px + trans[0]) - (r00*px + r01*py + r02*pz)
        ty = (py + trans[1]) - (r10*px + r11*py + r12*pz)
        tz = (pz + trans[2]) - (r20*px + r21*py + r22*pz)
        return [[r00, r01, r02, tx], [r10, r11, r12, ty], [r20, r21, r22, tz], [0.0, 0.0, 0.0, 1.0]]
    parents, locals_m = [], []
    for bi in range(n_bones):
        boff = ofs_bones + bi * 88
        parents.append(struct.unpack_from("<h", m2, boff + 8)[0])
        locals_m.append(_bone_local(boff))
    world_m = [None] * n_bones

    def _get_world(bi: int):
        if world_m[bi] is not None: return world_m[bi]
        p = parents[bi]
        world_m[bi] = _mat_mul(_get_world(p), locals_m[bi]) if (0 <= p < n_bones and p != bi) else locals_m[bi]
        return world_m[bi]
    for bi in range(n_bones): _get_world(bi)
    posed = []
    for i, (px, py, pz, nx, ny, nz, u, v) in enumerate(verts):
        voff = ofs_verts + i * 48
        bw = struct.unpack_from("<4B", m2, voff + 12)
        bi = struct.unpack_from("<4B", m2, voff + 16)
        tot_w = sum(bw)
        if tot_w == 0:
            posed.append((px, py, pz, nx, ny, nz, u, v))
            continue
        sx_p = sy_p = sz_p = sx_n = sy_n = sz_n = 0.0
        for k in range(4):
            w = bw[k]
            if w == 0 or bi[k] >= n_bones: continue
            wf, M = w / tot_w, world_m[bi[k]]
            sx_p += wf * (M[0][0]*px + M[0][1]*py + M[0][2]*pz + M[0][3])
            sy_p += wf * (M[1][0]*px + M[1][1]*py + M[1][2]*pz + M[1][3])
            sz_p += wf * (M[2][0]*px + M[2][1]*py + M[2][2]*pz + M[2][3])
            sx_n += wf * (M[0][0]*nx + M[0][1]*ny + M[0][2]*nz)
            sy_n += wf * (M[1][0]*nx + M[1][1]*ny + M[1][2]*nz)
            sz_n += wf * (M[2][0]*nx + M[2][1]*ny + M[2][2]*nz)
        posed.append((sx_p, sy_p, sz_p, sx_n, sy_n, sz_n, u, v))
    return posed


def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


def _parse_m2_and_skin(m2_path: str, skin_path: str, is_char: bool = False, hair_geo: int = 1):
    m2 = open(m2_path, "rb").read()
    if len(m2) < 0x90 or m2[:4] != b"MD20": return None, None
    n_verts, ofs_verts = struct.unpack_from("<2I", m2, 0x3C)
    if n_verts == 0 or ofs_verts + n_verts * 48 > len(m2): return None, None
    n_rflags, ofs_rflags = struct.unpack_from("<2I", m2, 0x6C)
    blend_modes = [struct.unpack_from("<2H", m2, ofs_rflags + ri * 4)[1] for ri in range(n_rflags)] if (n_rflags > 0 and ofs_rflags + n_rflags * 4 <= len(m2)) else []
    verts = []
    for i in range(n_verts):
        off = ofs_verts + i * 48
        px, py, pz = struct.unpack_from("<3f", m2, off)
        nx, ny, nz = struct.unpack_from("<3f", m2, off + 20)
        u, v = struct.unpack_from("<2f", m2, off + 32)
        verts.append((px, py, pz, nx, ny, nz, u, v))
    verts = _skin_m2_stand_pose(m2, verts, m2_path)
    if not skin_path or not os.path.isfile(skin_path):
        alt_skin = m2_path[:-3] + "01.skin" if m2_path.lower().endswith(".m2") else ""
        if alt_skin and os.path.isfile(alt_skin): skin_path = alt_skin
        else: return verts, []
    sk = open(skin_path, "rb").read()
    if len(sk) < 44 or sk[:4] != b"SKIN": return verts, []
    n_idx, ofs_idx, n_tri, ofs_tri, _, _, n_sub, ofs_sub, n_texu, ofs_texu = struct.unpack_from("<10I", sk, 4)
    if n_idx == 0 or n_tri < 3 or ofs_idx + n_idx * 2 > len(sk) or ofs_tri + n_tri * 2 > len(sk): return verts, []
    idx_arr = struct.unpack_from(f"<{n_idx}H", sk, ofs_idx)
    tri_raw = struct.unpack_from(f"<{n_tri}H", sk, ofs_tri)
    sub_stride = 48 if (n_sub > 0 and ofs_sub + n_sub * 48 <= len(sk)) else 32
    allowed_ranges = []
    if n_sub > 0 and ofs_sub + n_sub * sub_stride <= len(sk):
        allowed_ids = {0, 1, 2, 3, hair_geo, 101, 102, 201, 202, 301, 302, 401, 402, 501, 502, 701, 702, 801, 802, 901, 902, 1301, 1302, 1501} if is_char else None
        for si in range(n_sub):
            sub_id, _, _, _, idx_start, idx_cnt = struct.unpack_from("<6H", sk, ofs_sub + si * sub_stride)
            if not is_char or sub_id in allowed_ids:
                allowed_ranges.append((idx_start, idx_start + idx_cnt))
    if not allowed_ranges: allowed_ranges = [(0, n_tri)]
    tris = []
    for r_start, r_end in allowed_ranges:
        for t in range(r_start, min(r_end - 2, n_tri - 2), 3):
            l0, l1, l2 = tri_raw[t], tri_raw[t + 1], tri_raw[t + 2]
            if l0 < n_idx and l1 < n_idx and l2 < n_idx:
                v0, v1, v2 = idx_arr[l0], idx_arr[l1], idx_arr[l2]
                if v0 < len(verts) and v1 < len(verts) and v2 < len(verts): tris.append((v0, v1, v2))
    return verts, tris

_WCRT_DISPLAY_CACHE = {}

def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


def find_display_id_from_wcrt(entry_id: int, exp_hint: str = "wotlk") -> int:
    if exp_hint in _WCRT_DISPLAY_CACHE:
        return _WCRT_DISPLAY_CACHE[exp_hint].get(int(entry_id), 0)
    mapping = {}
    for r in _wowee_data_roots(exp_hint):
        if not os.path.isdir(r): continue
        for fn in os.listdir(r):
            if not fn.lower().endswith(".wcrt"): continue
            try:
                buf = open(os.path.join(r, fn), "rb").read()
                if len(buf) < 16 or buf[:4] != b"WCRT": continue
                pos = 8
                cat_len = struct.unpack_from("<I", buf, pos)[0]; pos += 4 + cat_len
                ent_cnt = struct.unpack_from("<I", buf, pos)[0]; pos += 4
                for _ in range(ent_cnt):
                    if pos + 16 > len(buf): break
                    cid, did = struct.unpack_from("<2I", buf, pos); pos += 8
                    nlen = struct.unpack_from("<I", buf, pos)[0]; pos += 4 + nlen
                    slen = struct.unpack_from("<I", buf, pos)[0]; pos += 4 + slen
                    pos += 44
                    if cid > 0 and did > 0: mapping[cid] = did
            except Exception:
                pass
    _WCRT_DISPLAY_CACHE[exp_hint] = mapping
    return mapping.get(int(entry_id), 0)

_NPC_MESH_CACHE = {}

def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


def get_npc_m2_mesh(display_id: int, exp_hint: str = "wotlk") -> dict:
    key = (int(display_id), exp_hint)
    if key in _NPC_MESH_CACHE: return _NPC_MESH_CACHE[key]
    info = resolve_display_assets(display_id, exp_hint)
    if not info: return {"ok": False}
    disp_scale = 1.0
    cdi = _load_dbc("CreatureDisplayInfo", exp_hint)
    if cdi:
        rec_cnt, _, rec_sz, recs, _ = cdi
        for i in range(rec_cnt):
            off = i * rec_sz
            if off + 20 <= len(recs) and struct.unpack_from("<I", recs, off)[0] == int(display_id):
                sc = struct.unpack_from("<f", recs, off + 16)[0]
                if 0.1 <= sc <= 15.0: disp_scale = round(sc, 3)
                break
    m2_abs = _resolve_asset_path(info["m2"], exp_hint)
    skin_abs = _resolve_asset_path(info["skin"], exp_hint) if info["skin"] else None
    if not m2_abs or not os.path.isfile(m2_abs): return {"ok": False}
    m2_low = (info.get("m2") or "").lower()
    if any(k in m2_low for k in ("spell", "trigger", "invisible", "fx", "beam", "aura", "flame", "fire", "cloud", "smoke", "dummy", "target")):
        return {"ok": False}
    is_char = bool(info.get("ext_id"))
    verts, tris = _parse_m2_and_skin(m2_abs, skin_abs, is_char=is_char, hair_geo=info.get("hair_geo", 1))
    if not verts or not tris: return {"ok": False}
    xs = [v[0] for v in verts]; ys = [v[1] for v in verts]; zs = [v[2] for v in verts]
    dx, dy, dz = (max(xs) - min(xs)), (max(ys) - min(ys)), (max(zs) - min(zs))
    if dx < 0.25 or dy < 0.25 or dz < 0.25: return {"ok": False}
    if dz * disp_scale > 11.5: disp_scale = round(11.5 / max(0.5, dz), 3)
    batches = []
    try:
        m2 = open(m2_abs, "rb").read()
        sk_use = skin_abs if (skin_abs and os.path.isfile(skin_abs)) else (m2_abs[:-3] + "01.skin")
        sk = open(sk_use, "rb").read() if os.path.isfile(sk_use) else b""
        if len(m2) >= 0x90 and m2[:4] == b"MD20" and len(sk) >= 44 and sk[:4] == b"SKIN":
            n_bones, ofs_bones = struct.unpack_from("<2I", m2, 0x2C)
            n_verts_m2, ofs_verts_m2 = struct.unpack_from("<2I", m2, 0x3C)
            n_colors, ofs_colors = struct.unpack_from("<2I", m2, 0x48)
            n_tex, ofs_tex = struct.unpack_from("<2I", m2, 0x50)
            n_rf, ofs_rf = struct.unpack_from("<2I", m2, 0x6C)
            n_tl, ofs_tl = struct.unpack_from("<2I", m2, 0x84)
            billboard_bones = {bi for bi in range(n_bones) if ofs_bones + (bi + 1) * 88 <= len(m2) and (struct.unpack_from("<I", m2, ofs_bones + bi * 88 + 4)[0] & 0x8)}
            color_alphas = []
            if n_colors > 0 and ofs_colors + n_colors * 40 <= len(m2):
                for ci in range(n_colors):
                    _, _, _, _, n_ak, ofs_ak = struct.unpack_from("<Hh4I", m2, ofs_colors + ci * 40 + 20)
                    ca = 1.0
                    if n_ak > 0 and ofs_ak + 8 <= len(m2):
                        cnt_a, arr_a = struct.unpack_from("<2I", m2, ofs_ak)
                        if cnt_a > 0 and arr_a + 2 <= len(m2):
                            ca = max(0.0, min(1.0, struct.unpack_from("<h", m2, arr_a)[0] / 32767.0))
                    color_alphas.append(ca)
            tex_paths = [m2[sofs:sofs + slen].rstrip(b"\x00").decode("latin1", errors="ignore").replace("\\", "/") if (ttype == 0 and slen > 0 and sofs + slen <= len(m2)) else (info.get("tex") or "") for ti in range(n_tex) if ofs_tex + (ti + 1) * 16 <= len(m2) for ttype, _, slen, sofs in [struct.unpack_from("<4I", m2, ofs_tex + ti * 16)]]
            bmodes = [struct.unpack_from("<2H", m2, ofs_rf + ri * 4)[1] for ri in range(n_rf) if ofs_rf + (ri + 1) * 4 <= len(m2)]
            tlookup = struct.unpack_from(f"<{n_tl}H", m2, ofs_tl) if (n_tl > 0 and ofs_tl + n_tl * 2 <= len(m2)) else ()
            n_idx, ofs_idx, n_tri, ofs_tri, _, _, n_sub, ofs_sub, n_texu, ofs_texu = struct.unpack_from("<10I", sk, 4)
            idx_arr = struct.unpack_from(f"<{n_idx}H", sk, ofs_idx)
            tri_raw = struct.unpack_from(f"<{n_tri}H", sk, ofs_tri)
            sub_stride = 48 if (n_sub > 0 and ofs_sub + n_sub * 48 <= len(sk)) else 32
            subs = [struct.unpack_from("<6H", sk, ofs_sub + si * sub_stride) for si in range(n_sub)]
            allowed_ids = {0, 1, 2, 3, info.get("hair_geo", 1), 101, 102, 201, 202, 301, 302, 401, 402, 501, 502, 701, 702, 801, 802, 901, 902, 1301, 1302, 1501} if is_char else None
            for bi in range(n_texu):
                if ofs_texu + (bi + 1) * 24 > len(sk): break
                _, _, _, sub_i, _, col_i, rf_i, _, _, tc_i = struct.unpack_from("<Bb8H", sk, ofs_texu + bi * 24)
                if sub_i >= len(subs): continue
                sub_id, _, _, _, i_st, i_cnt = subs[sub_i]
                if is_char and sub_id not in allowed_ids: continue
                if not is_char and (sub_id // 100) in (15, 17, 18): continue
                if col_i < len(color_alphas) and color_alphas[col_i] <= 0.01: continue
                bm = bmodes[rf_i] if rf_i < len(bmodes) else 0
                t_idx = tlookup[tc_i] if tc_i < len(tlookup) else 0
                t_rel = tex_paths[t_idx] if t_idx < len(tex_paths) else (info.get("tex") or "")
                if any(s in t_rel.lower() for s in ("smoke", "ring_", "blank4")): continue
                b_tris = []
                for k in range(i_st, min(i_st + i_cnt - 2, n_tri - 2), 3):
                    l0, l1, l2 = tri_raw[k], tri_raw[k + 1], tri_raw[k + 2]
                    if l0 < n_idx and l1 < n_idx and l2 < n_idx:
                        v0, v1, v2 = idx_arr[l0], idx_arr[l1], idx_arr[l2]
                        if v0 < len(verts) and v1 < len(verts) and v2 < len(verts):
                            if billboard_bones and ofs_verts_m2 + max(v0, v1, v2) * 48 + 20 <= len(m2):
                                if struct.unpack_from("<4B", m2, ofs_verts_m2 + v0 * 48 + 16)[0] in billboard_bones: continue
                            b_tris.extend((v0, v1, v2))
                if b_tris: batches.append({"tex": t_rel, "blend": bm, "tris": b_tris})
    except Exception:
        batches = []
    v_out = [[round(v[0], 3), round(v[1], 3), round(v[2], 3)] for v in verts]
    n_out = [[round(v[3], 3), round(v[4], 3), round(v[5], 3)] for v in verts]
    u_out = [[round(v[6], 4), round(v[7], 4)] for v in verts]
    t_flat = [x for (a, b, c) in tris for x in (a, b, c)]
    if not batches: batches = [{"tex": info.get("tex") or "", "blend": 0, "tris": t_flat}]
    res = {"ok": True, "display_id": int(display_id), "scale": disp_scale, "tex": info.get("tex") or "", "verts": v_out, "normals": n_out, "uvs": u_out, "tris": t_flat, "batches": batches}
    _NPC_MESH_CACHE[key] = res
    return res

_NAME_TO_DISPLAY_CACHE = {}

def _wowee_data_roots(exp_hint: str = "wotlk") -> list[str]:
    roots: list[str] = []
    try:
        from paths import DATA_DIR, STATE_DIR
        for base in (DATA_DIR, STATE_DIR / "data", Path("data")):
            b = Path(base)
            if exp_hint:
                sub = b / exp_hint
                if sub.is_dir():
                    roots.append(str(sub))
            if b.is_dir():
                roots.append(str(b))
    except Exception:
        for fallback in (os.path.join("data", exp_hint) if exp_hint else "", "data"):
            if fallback and os.path.isdir(fallback):
                roots.append(fallback)
    seen: set[str] = set()
    return [r for r in roots if not (r in seen or seen.add(r))]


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
