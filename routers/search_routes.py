from collections import Counter, defaultdict
from functools import lru_cache
from contextlib import closing
import hashlib
from pathlib import Path
from threading import Lock
from time import monotonic

from fastapi import APIRouter, HTTPException, Query, Request
from parsers.archives import SNIFF_EXTS, ARCHIVE_EXTS
from paths import within_root
from fastapi.responses import PlainTextResponse
import re
import os
import stat
from database import get_db, load_config
from parser_engine import SQLITE_EXTS, _has_sidecars, _same_source, iter_packets_on_demand

router = APIRouter()
MAX_PACKET_BYTES = 64 * 1024**2

@lru_cache(maxsize=64)
def _terms(query: str):
    if len(query) > 2048 or "\0" in query:
        raise HTTPException(422, "Search expression is too long or invalid.")
    groups = []
    for branch in re.split(r"\s+OR\s+", query.strip(), flags=re.I):
        group = []
        for token in re.split(r"\s+AND\s+", branch, flags=re.I):
            token = token.strip()
            value = re.sub(r"^(NOT\s+|-)", "", token, flags=re.I).strip()
            if value:
                group.append((value.lower(), value != token))
        if group:
            groups.append(group)
    if sum(map(len, groups)) > 64:
        raise HTTPException(422, "Use at most 64 search terms.")
    return groups


@lru_cache(maxsize=256)
def _entity_value(term):
    match = re.fullmatch(
        r"(quest|creature|unit|gameobject|item|spell|entry|npc|area|map|achievement|"
        r"lfgdungeon|battleground|pagetext|npctext|gossip|zone|phase|player)"
        r"(?:id)?\s*:\s*(.+)", term)
    if match:
        kind, value = match.groups()
        if kind in ("entry", "unit", "npc", "creature"):
            kind = "(?:entry|unit|npc|creature)"
        if value.isdecimal():
            value = value.lstrip("0") or "0"
            return re.compile(rf"\b{kind}(?:id)?\b[:\s=]+0*{re.escape(value)}\b", re.I), value
        return None, value
    return None, term


def _matches_term(term, target):
    pattern, value = _entity_value(term)
    return bool(pattern.search(target)) if pattern else value in target.lower()


def match_boolean_text(query_str: str, text_target: str) -> bool:
    groups = _terms(query_str)
    return not groups or any(all(_matches_term(term, text_target) != negate
                                 for term, negate in group) for group in groups)


def _fts_candidates(groups):
    # Trigrams narrow candidates. The shared predicate still checks aliases, negation and short terms.
    clauses = []
    for group in groups:
        literals = [_entity_value(term)[1] for term, negate in group if not negate]
        usable = [v for v in literals if len(v) >= 3 and v.isascii()]
        if not usable:
            return None
        clauses.append('"' + max(usable, key=len).replace('"', '""') + '"')
    return " OR ".join(clauses)


def _matching_files(conn, expansion, patch, opcode, search, direction):
    full_text = load_config().get("full_text_index") is True
    filtered = bool(opcode.strip() or search.strip() or direction.strip())
    filters, params = [], []
    if expansion and expansion != "all":
        filters.append("f.expansion=?")
        params.append(expansion)
    if patch:
        filters.append("f.patch=?")
        params.append(patch)

    unindexed = 0
    if full_text:
        scope = " AND ".join(filters) or "1"
        unindexed = conn.execute(f"""
            SELECT COUNT(*) FROM sniff_files f LEFT JOIN index_metadata m ON m.file_id=f.id
            WHERE coalesce(m.full_text, 0)=0 AND {scope}
        """, params).fetchone()[0]

    _terms(opcode)
    groups = _terms(search)
    if opcode.strip() or direction.strip():
        conn.create_function("matches_opcode", 1, lambda text: match_boolean_text(opcode, text))
        filters.append("""x.opcode_id IN (
            SELECT id FROM opcodes WHERE (?='' OR direction=?) AND matches_opcode(opcode || ' ' || opcode_hex)
        )""")
        params.extend([direction.strip(), direction.strip()])

    if full_text and groups:
        source = "packet_payloads"
        count = "COUNT(*)"
        expr = _fts_candidates(groups)
        if expr and conn.execute("SELECT 1 FROM sqlite_master WHERE name='packet_fts'").fetchone():
            filters.append("x.id IN (SELECT rowid FROM packet_fts WHERE packet_fts MATCH ?)")
            params.append(expr)
        conn.create_function("matches_payload", 1, lambda text: match_boolean_text(search, text))
        filters.append("matches_payload(x.payload)")
    else:
        source = "file_opcodes"
        count = "NULL" if groups else "SUM(x.pkt_count)"
        if groups:
            # Lightweight indexes identify files only. The view verifies matches packet by packet.
            conn.create_function("matches_entity", 2, _matches_term)
            conditions = []
            for group in groups:
                parts = []
                for term, negate in group:
                    parts.append(("NOT " if negate else "") +
                                 "EXISTS (SELECT 1 FROM file_entities e WHERE e.file_id=f.id AND matches_entity(?, e.entity))")
                    params.append(term)
                conditions.append(" AND ".join(parts))
            filters.append("(" + " OR ".join(conditions) + ")")

    where = " AND ".join(filters) or "1"
    rows = conn.execute(f"""
        SELECT f.id, f.filename, f.expansion, f.patch, f.parsed_at, {count} AS match_count
        FROM sniff_files f JOIN {source} x ON x.file_id=f.id
        WHERE {where} GROUP BY f.id ORDER BY f.filename
    """, params)
    return rows, {"filtered": filtered, "full_text_index": full_text, "unindexed_count": unindexed}


@router.get("/api/opcode-suggestions")
def get_opcode_suggestions(q: str = Query("")):
    term = q.strip()
    # Extraer la ultima palabra tras AND/OR/NOT para autocompletar incluso en busquedas compuestas
    last_tok = re.split(r"\b(?:AND|OR|NOT)\b", term, flags=re.IGNORECASE)[-1].strip()
    if last_tok.startswith("-"):
        last_tok = last_tok[1:].strip()
    if not last_tok:
        return {"suggestions": list()}
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT DISTINCT opcode, opcode_hex, direction FROM opcodes WHERE opcode LIKE ? OR opcode_hex LIKE ? ORDER BY CASE WHEN opcode LIKE ? THEN 0 ELSE 1 END, opcode ASC LIMIT 30", (f"%{last_tok}%", f"%{last_tok}%", f"{last_tok}%")).fetchall()]
    conn.close()
    return {"suggestions": rows}

@router.get("/api/expansion-counts")
def get_expansion_counts(opcode: str = Query(""), search: str = Query(""), direction: str = Query("")):
    with closing(get_db()) as conn:
        rows, result = _matching_files(conn, "", "", opcode, search, direction)
        counts = Counter(row["expansion"] for row in rows)
        counts["all"] = sum(counts.values())
        return {**result, "counts": dict(counts)}


@router.get("/api/patch-counts")
def get_patch_counts(expansion: str = Query("")):
    conn = get_db()
    q = "SELECT patch, COUNT(*) as cnt FROM sniff_files" + (" WHERE expansion = ?" if expansion and expansion != "all" else "") + " GROUP BY patch"
    rows = conn.execute(q, (expansion,) if expansion and expansion != "all" else ()).fetchall()
    conn.close()
    return {"counts": {(r["patch"] or ""): r["cnt"] for r in rows}}

@router.get("/api/search-files")
def search_files_with_matches(expansion: str = Query(""), patch: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query("")):
    with closing(get_db()) as conn:
        rows, result = _matching_files(conn, expansion, patch, opcode, search, direction)
        return {**result, "files": [dict(row) for row in rows]}


@router.get("/api/packets")
def search_packets(file_id: int | None = Query(None, gt=0), opcode: str = Query(""), search: str = Query(""),
                   direction: str = Query(""), limit: int = Query(50, ge=1, le=500), offset: int = Query(0, ge=0)):
    packets = []
    total = matched = page_bytes = 0
    if file_id:
        for pkt in iter_packets_on_demand(int(file_id)):
            total += 1
            if ((not direction or pkt["direction"] == direction)
                    and match_boolean_text(opcode, f"{pkt['opcode']} {pkt['opcode_hex']}")
                    and match_boolean_text(search, pkt["payload"])):
                if offset <= matched < offset + limit:
                    page_bytes += len(pkt["payload"].encode("utf-8"))
                    if page_bytes > MAX_PACKET_BYTES:
                        raise HTTPException(413, "Packet page exceeds 64 MiB. Narrow the filters or request fewer packets.")
                    packets.append(pkt)
                matched += 1
    return {"packets": packets, "total_in_file": total, "total_matched": matched}


def _source_groups(files, selected=None):
    root = load_config()["sniffs_dir"]
    by_size = defaultdict(list)
    split_archives = {f["filename"].partition(" -> ")[0] for f in files if " -> " in f["filename"]}
    for item in files:
        name = item["filename"]
        item["size_mb"] = 0
        if " -> " in name or name in split_archives:
            continue
        try:
            path = Path(within_root(root, name))
            info = path.stat()
        except (HTTPException, OSError):
            continue
        if not path.is_file() or not info.st_size or info.st_nlink != 1:
            continue
        if name.lower().endswith(SQLITE_EXTS) and _has_sidecars(path):
            continue
        item["size_mb"] = round(info.st_size / (1024 ** 2), 2)
        by_size[info.st_size].append((item, path, info))

    for candidates in by_size.values():
        if len(candidates) < 2 or (selected and not any(f["id"] in selected for f, _, _ in candidates)):
            continue
        by_content = defaultdict(list)
        for item, path, before in candidates:
            digest = hashlib.sha256()
            try:
                with path.open("rb") as stream:
                    while block := stream.read(1024 ** 2):
                        digest.update(block)
                if _same_source(path, before):
                    by_content[digest.digest()].append((item, before))
            except OSError:
                continue
        for group in by_content.values():
            if len(group) > 1 and len({(st.st_dev, st.st_ino) for _, st in group}) == len(group):
                yield group


def verify_duplicate_deletion(file_ids: list[int]) -> dict:
    """Re-read actual files, requiring at least one untouched copy per selected group."""
    selected = set(file_ids)
    with closing(get_db()) as conn:
        files = [dict(r) for r in conn.execute("SELECT id, filename FROM sniff_files")]
    verified = {}
    for group in _source_groups(files, selected):
        keeper = next(((item["filename"], info) for item, info in group if item["id"] not in selected), None)
        if keeper:
            for item, info in group:
                if item["id"] in selected:
                    verified[item["id"]] = (item["filename"], info, *keeper)
    if not selected or set(verified) != selected:
        raise HTTPException(409, "Choose only verified duplicates and keep one copy of each.")
    return verified


def recheck_duplicate(root: str, verification: tuple) -> str:
    name, before, keeper, retained = verification
    for filename, info in ((keeper, retained), (name, before)):
        try:
            path = Path(within_root(root, filename))
            if _same_source(path, info) and not (filename.lower().endswith(SQLITE_EXTS) and _has_sidecars(path)):
                continue
        except OSError:
            pass
        raise HTTPException(409, "A duplicate or its retained copy changed. Scan again.")
    return str(path)


def _duplicate_group(items, verified):
    ordered = sorted(items, key=lambda item: (
        " -> " in item["filename"], "_dup" in item["filename"].lower(),
        len(item["filename"]), item["id"]))
    return {
        "kind": "exact" if verified else "probable",
        "verified": verified,
        "reason": ("Verified identical files" if verified else
                   "Similar packet summaries only. Review manually."),
        "keep": ordered[0],
        "duplicates": ordered[1:],
    }


@router.get("/api/duplicates")
def find_duplicate_sniffs():
    with closing(get_db()) as conn:
        files = [dict(r) for r in conn.execute("""
            SELECT f.id, f.filename, f.expansion, f.patch, COALESCE(SUM(fo.pkt_count), 0) AS pkt_count
            FROM sniff_files f LEFT JOIN file_opcodes fo ON f.id = fo.file_id GROUP BY f.id
        """)]
        exact = [_duplicate_group([item for item, _ in group], True) for group in _source_groups(files)]
        redundant = {item["id"] for group in exact for item in group["duplicates"]}
        by_total = defaultdict(list)
        for item in files:
            if item["id"] not in redundant and item["pkt_count"]:
                by_total[item["pkt_count"]].append(item)

        similar = defaultdict(list)
        for items in by_total.values():
            if len(items) < 2:
                continue
            for item in items:
                opcodes = tuple(map(tuple, conn.execute(
                    "SELECT opcode_id, pkt_count FROM file_opcodes WHERE file_id=? ORDER BY opcode_id",
                    (item["id"],))))
                entities = tuple(r[0] for r in conn.execute(
                    "SELECT entity FROM file_entities WHERE file_id=? ORDER BY entity LIMIT 100",
                    (item["id"],)))
                similar[(opcodes, entities)].append(item)
    probable = [_duplicate_group(items, False) for items in similar.values() if len(items) > 1]
    return {"groups": exact + probable, "total_redundant": len(redundant),
            "total_probable": sum(len(group["duplicates"]) for group in probable)}


_DISK_COUNT_LOCK = Lock()
_disk_cache = (None, 0, 0.0)


def _unlinked(folder, name):
    try:
        info = os.lstat(os.path.join(folder, name))
    except OSError:
        return False
    # Python 3.10's os.walk may descend into Windows directory junctions.
    return not (stat.S_ISLNK(info.st_mode)
                or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT)


def _scan_count(root):
    count = 0
    if root and os.path.isdir(root):
        for folder, dirs, names in os.walk(root):
            dirs[:] = [d for d in dirs if d.casefold() != ".wpp-quarantine"
                       and _unlinked(folder, d)]
            count += sum(name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS)
                         and _unlinked(folder, name) for name in names)
    return count


def _disk_count(root):
    global _disk_cache
    # Start the TTL after the walk so concurrent requests share even a slow scan.
    with _DISK_COUNT_LOCK:
        previous, count, expires = _disk_cache
        if root != previous or monotonic() >= expires:
            count = _scan_count(root)
            _disk_cache = (root, count, monotonic() + 15)
        return count


def _summary(conn):
    total_disk = _disk_count(load_config().get("sniffs_dir", ""))
    parsed_files = conn.execute("SELECT COUNT(*) FROM sniff_files").fetchone()[0]
    row = conn.execute("""
        SELECT
            SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as err_files,
            SUM(parsed_ok) as ok, SUM(parsed_err) as err, SUM(skipped) as skipped,
            SUM(no_struct) as no_struct, SUM(total_wpp) as total
        FROM parse_stats
    """).fetchone()
    total = row["total"] or 0
    packets = {"total": total}
    for key in ("ok", "err", "skipped", "no_struct"):
        value = row[key] or 0
        packets[key] = value
        packets[key + "_pct"] = round(value / total * 100, 3) if total else 0.0
    return {"total_disk_files": total_disk, "parsed_files": parsed_files,
            "error_files": row["err_files"] or 0, "packets": packets}


def _can_view_diagnostics(request):
    account = getattr(request.state, "account", None) or {}
    return account.get("role") in {"admin", "owner"}


@router.get("/api/stats")
def get_global_stats(request: Request):
    with closing(get_db()) as conn:
        stats = _summary(conn)
        stats.update(recent_errors=[], imperfect_files=[])
        if _can_view_diagnostics(request):
            stats["recent_errors"] = [dict(r) for r in conn.execute("""
                SELECT filename, error_msg, updated_at FROM parse_stats
                WHERE status = 'error' ORDER BY updated_at DESC LIMIT 200
            """)]
            stats["imperfect_files"] = [dict(r) for r in conn.execute("""
                SELECT filename, parsed_ok, parsed_err, skipped, no_struct, total_wpp
                FROM parse_stats
                WHERE status = 'ok' AND (parsed_err > 0 OR no_struct > 0)
                ORDER BY (parsed_err + no_struct) DESC LIMIT 200
            """)]
    return stats


def _failure_report(conn):
    by_build = defaultdict(list)
    other = []
    for row in conn.execute("SELECT filename, error_msg FROM parse_stats WHERE status='error' ORDER BY filename"):
        if "Build NO Soportada." in (row["error_msg"] or ""):
            match = re.search(r"(?:^|[_\-\s.\\/])(\d{4,6})(?:[_\-\s.\\/]|$)", row["filename"])
            by_build[match.group(1) if match else "unknown"].append(row["filename"])
        else:
            other.append(f"[ERROR] {row['filename']}    Reason: {row['error_msg']}")
    yield ""
    yield "Failed captures"
    for build, names in sorted(by_build.items()):
        yield f"Unsupported build {build} ({len(names)} files): " + ", ".join(names[:3])
    yield from other


def _opcode_report(conn):
    rows = conn.execute("""
        SELECT
            o.id, o.direction, o.opcode, o.opcode_hex,
            SUM(fo.pkt_count) as total_pkts, COUNT(*) as file_count,
            GROUP_CONCAT(DISTINCT f.expansion || CASE WHEN f.patch != '' THEN '(' || f.patch || ')' ELSE '' END) as versions
        FROM opcodes o
        JOIN file_opcodes fo ON o.id = fo.opcode_id
        JOIN sniff_files f ON fo.file_id = f.id
        WHERE o.opcode LIKE '%NotParsed%' OR o.opcode LIKE '%UNKNOWN%'
        GROUP BY o.id
        ORDER BY total_pkts DESC, o.opcode_hex ASC
    """).fetchall()
    yield ""
    yield f"Unparsed opcodes ({len(rows)} unique)"
    yield "Direction | Hex | Opcode | Packets | Files | Expansions (patches)"
    for row in rows:
        direction = "SMSG" if row["direction"] == "ServerToClient" else "CMSG"
        yield (f"{direction} | {row['opcode_hex']} | {row['opcode']} | {row['total_pkts']:,} | "
               f"{row['file_count']:,} | {row['versions']}")
        for sample in conn.execute("""
            SELECT f.filename, fo.pkt_count
            FROM file_opcodes fo JOIN sniff_files f ON fo.file_id = f.id
            WHERE fo.opcode_id = ? ORDER BY fo.pkt_count DESC, f.filename ASC LIMIT 5
        """, (row["id"],)):
            yield f"    -> {sample['filename']} ({sample['pkt_count']:,} packets)"


@router.get("/api/export-unparsed")
def export_unparsed_opcodes(request: Request):
    with closing(get_db()) as conn:
        stats = _summary(conn)
        packets = stats["packets"]
        lines = [
            "WPP Sniff Explorer | Parsing summary",
            f"On disk: {stats['total_disk_files']:,} | Indexed: {stats['parsed_files']:,} | Failed: {stats['error_files']:,}",
            f"Packets processed by WPP: {packets['total']:,}",
        ]
        for key, label in [("ok", "Parsed"), ("err", "Errors"), ("skipped", "Skipped"), ("no_struct", "No structure")]:
            lines.append(f"{label}: {packets[key]:,} ({packets[key + '_pct']:.3f}%)")
        if stats["error_files"] and _can_view_diagnostics(request):
            lines.extend(_failure_report(conn))
        lines.extend(_opcode_report(conn))
    return PlainTextResponse(
        content="\n".join(lines) + "\n",
        headers={"Content-Disposition": "attachment; filename=unparsed_opcodes.txt"}
    )


@router.get("/api/capture-summary")
def get_capture_summary(file_id: int):
    from collections import Counter
    with closing(get_db()) as conn:
        f_row = conn.execute("SELECT id, filename, expansion, patch FROM sniff_files WHERE id = ?", (file_id,)).fetchone()
        if not f_row:
            raise HTTPException(404, "Capture not found.")

        # Top opcodes + total packets from file_opcodes
        op_rows = conn.execute(
            """
            SELECT op.opcode, op.direction, fo.pkt_count
            FROM file_opcodes fo
            JOIN opcodes op ON op.id = fo.opcode_id
            WHERE fo.file_id = ?
            ORDER BY fo.pkt_count DESC
            """,
            (file_id,)
        ).fetchall()
        total_pkts = sum(int(r["pkt_count"] or 0) for r in op_rows)
        unique_opcodes = len(op_rows)
        top_opcodes = [{"name": r["opcode"], "count": int(r["pkt_count"] or 0)} for r in op_rows[:6]]

        # Count entity occurrences from packets_index if available, else from file_entities
        maps_c, spells_c, creatures_c, quests_c, objects_c = Counter(), Counter(), Counter(), Counter(), Counter()
        has_fts = conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='packets_index'").fetchone()
        used_fts = False
        if has_fts:
            try:
                p_rows = conn.execute("SELECT body FROM packets_index WHERE file_id = ? LIMIT 4000", (file_id,)).fetchall()
                if p_rows:
                    used_fts = True
                    for pr in p_rows:
                        txt = pr["body"] or ""
                        for m in re.finditer(r"\bMap:\s*(\d+[^\r\n]*)", txt):
                            maps_c[m.group(1).strip()[:48]] += 1
                        for m in re.finditer(r"\bSpell(?:ID)?:\s*(\d+[^\r\n]*)", txt):
                            spells_c[m.group(1).strip()[:48]] += 1
                        for m in re.finditer(r"\bEntry:\s*(\d+[^\r\n]*)", txt):
                            creatures_c[m.group(1).strip()[:48]] += 1
                        for m in re.finditer(r"\bQuest(?:ID)?:\s*(\d+[^\r\n]*)", txt):
                            quests_c[m.group(1).strip()[:48]] += 1
                        for m in re.finditer(r"\bGameObject:\s*(\d+[^\r\n]*)", txt):
                            objects_c[m.group(1).strip()[:48]] += 1
            except Exception:
                used_fts = False

        if not used_fts:
            e_rows = conn.execute("SELECT entity FROM file_entities WHERE file_id = ?", (file_id,)).fetchall()
            for er in e_rows:
                ent = str(er["entity"] or "")
                if ent.startswith("Map:"):
                    maps_c[ent[4:].strip()[:48]] += 1
                elif ent.startswith("Spell:"):
                    spells_c[ent[6:].strip()[:48]] += 1
                elif ent.startswith("Entry:"):
                    creatures_c[ent[6:].strip()[:48]] += 1
                elif ent.startswith("Quest:"):
                    quests_c[ent[6:].strip()[:48]] += 1
                elif ent.startswith("GameObject:"):
                    objects_c[ent[11:].strip()[:48]] += 1

        def _fmt(counter, limit, allow_zero=False):
            out = []
            for k, v in counter.most_common(limit + 5):
                if not k:
                    continue
                first_tok = k.split()[0]
                if not allow_zero and first_tok == "0":
                    continue
                out.append({"label": k, "count": v if used_fts else None})
                if len(out) >= limit:
                    break
            return out

        return {
            "file_id": file_id,
            "total_packets": total_pkts,
            "unique_opcodes": unique_opcodes,
            "counted": used_fts,
            "top_opcodes": top_opcodes,
            "maps": _fmt(maps_c, 5, allow_zero=True),
            "spells": _fmt(spells_c, 10),
            "creatures": _fmt(creatures_c, 10),
            "quests": _fmt(quests_c, 5),
            "objects": _fmt(objects_c, 5),
        }


@router.get("/api/capture-waypoints")
def get_capture_waypoints(file_id: int = Query(..., gt=0)):
    import math
    movers = {}
    coord_re = re.compile(
        r"(?:Points|Position|Destination|Spline|Waypoints?)[^\r\n]*?X:\s*(-?\d+(?:\.\d+)?)\s+Y:\s*(-?\d+(?:\.\d+)?)\s+Z:\s*(-?\d+(?:\.\d+)?)",
        re.IGNORECASE
    )
    guid_re = re.compile(r"(?:MoverGUID|UnitGUID|GUID|Full):\s*(0x[0-9A-Fa-f]{8,32})(?:[^\r\n]*?Entry:\s*(\d+))?", re.IGNORECASE)
    entry_re = re.compile(r"\bEntry:\s*(\d+)\b")

    for pkt in iter_packets_on_demand(int(file_id)):
        op = pkt.get("opcode") or ""
        body = pkt.get("payload") or ""
        if "MOVE" not in op and "SPLINE" not in op and "Points:" not in body and "Destination:" not in body:
            continue

        m_g = guid_re.search(body)
        guid = m_g.group(1) if m_g else ""
        entry = (m_g.group(2) if (m_g and m_g.group(2)) else "") or (entry_re.search(body).group(1) if entry_re.search(body) else "")
        key = f"Entry {entry} ({guid[-8:]})" if (entry and guid) else (f"Entry {entry}" if entry else (guid or "Unknown Mover"))
        if key == "Unknown Mover":
            continue

        pts = coord_re.findall(body)
        if not pts:
            continue

        rec = movers.setdefault(key, {"key": key, "entry": entry, "guid": guid, "points": []})
        for xs, ys, zs in pts:
            x, y, z = round(float(xs), 3), round(float(ys), 3), round(float(zs), 3)
            if rec["points"]:
                lx, ly, lz = rec["points"][-1]["x"], rec["points"][-1]["y"], rec["points"][-1]["z"]
                if abs(x - lx) < 0.05 and abs(y - ly) < 0.05 and abs(z - lz) < 0.05:
                    continue
            rec["points"].append({
                "x": x,
                "y": y,
                "z": z,
                "pkt": pkt.get("packet_number"),
                "op": op,
                "ts": pkt.get("timestamp") or ""
            })

    result = []
    for rec in movers.values():
        pts = rec["points"]
        if len(pts) < 2:
            continue
        dist = 0.0
        for i in range(1, len(pts)):
            dx = pts[i]["x"] - pts[i - 1]["x"]
            dy = pts[i]["y"] - pts[i - 1]["y"]
            dz = pts[i]["z"] - pts[i - 1]["z"]
            dist += math.sqrt(dx * dx + dy * dy + dz * dz)
        result.append({
            "key": rec["key"],
            "entry": rec["entry"],
            "guid": rec["guid"],
            "count": len(pts),
            "distance": round(dist, 2),
            "points": pts[:1000]
        })

    result.sort(key=lambda r: r["count"], reverse=True)
    return {"file_id": file_id, "movers": result[:100]}
