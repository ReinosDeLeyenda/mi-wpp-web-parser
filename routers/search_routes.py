from collections import Counter, defaultdict
from functools import lru_cache
from contextlib import closing
import hashlib
from pathlib import Path
from threading import Lock
from time import monotonic

from fastapi import APIRouter, HTTPException, Query, Request
from parsers.archives import SNIFF_EXTS, ARCHIVE_EXTS
from parsers.versions import expansion_code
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
        has_op_filter = bool(opcode.strip() or direction.strip())
        source = "file_opcodes"
        count = "NULL" if groups else "SUM(x.pkt_count)"
        if groups:
            conn.create_function("matches_entity", 2, _matches_term)
            def _fast_entity_clause(term, negate):
                m = re.match(r"^([a-z]+)(?:id)?\s*:\s*(\d+)$", term.strip().lower())
                if m:
                    k, val = m.groups()
                    val = val.lstrip("0") or "0"
                    aliases = ("unit", "entry", "npc", "creature") if k in ("unit", "entry", "npc", "creature") else (k,)
                    cands = []
                    for a in aliases:
                        for prefix_case in (a, a.capitalize(), a.upper()):
                            cands.extend([f"{prefix_case}:{val}", f"{prefix_case}id:{val}", f"{prefix_case}ID:{val}", f"{prefix_case}: {val}", f"{prefix_case}={val}"])
                    ph = ",".join("?" for _ in cands)
                    prefix = "NOT " if negate else ""
                    return f"{prefix}f.id IN (SELECT e.file_id FROM file_entities e WHERE e.entity IN ({ph}))", cands
                prefix = "NOT " if negate else ""
                return f"{prefix}EXISTS (SELECT 1 FROM file_entities e WHERE e.file_id=f.id AND matches_entity(?, e.entity))", [term]

            conditions = []
            for group in groups:
                parts = []
                for term, negate in group:
                    sql_part, p_list = _fast_entity_clause(term, negate)
                    parts.append(sql_part)
                    params.extend(p_list)
                conditions.append(" AND ".join(parts))
            filters.append("(" + " OR ".join(conditions) + ")")

    where = " AND ".join(filters) or "1"
    if not (full_text and groups) and groups and not (opcode.strip() or direction.strip()):
        rows = conn.execute(f"""
            SELECT f.id, f.filename, f.expansion, f.patch, f.parsed_at, NULL AS match_count
            FROM sniff_files f
            WHERE {where} ORDER BY f.filename
        """, params)
    else:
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

        gossip_pkts = sum(int(r["pkt_count"] or 0) for r in op_rows if any(k in (r["opcode"] or "").upper() for k in ("GOSSIP_MESSAGE", "SHOW_TAXI_NODES")))
        if gossip_pkts == 0:
            g_ent = conn.execute("SELECT COUNT(*) AS c FROM file_entities WHERE file_id = ? AND entity LIKE 'Gossip:%'", (file_id,)).fetchone()
            gossip_pkts = int(g_ent["c"] or 0) if g_ent else 0

        return {
            "file_id": file_id,
            "total_packets": total_pkts,
            "unique_opcodes": unique_opcodes,
            "gossip_count": gossip_pkts,
            "counted": used_fts,
            "top_opcodes": top_opcodes,
            "maps": _fmt(maps_c, 5, allow_zero=True),
            "spells": _fmt(spells_c, 10),
            "creatures": _fmt(creatures_c, 10),
            "quests": _fmt(quests_c, 5),
            "objects": _fmt(objects_c, 5),
        }


def _in_travel_order(points):
    # The decoder prints the endpoint before the intermediate waypoints.
    return sorted(points, key=lambda m: "endpoint" in m.group(0).lower())


@router.get("/api/capture-waypoints")
def get_capture_waypoints(file_id: int = Query(..., gt=0)):
    import math
    movers = {}
    pkts_scanned = 0
    current_map_id = None
    first_map_id = None
    wp_map_re = re.compile(r"\bMap(?:\s*ID)?\s*:\s*(\d+)", re.IGNORECASE)
    pos_re = re.compile(r"\bPosition:\s*X:\s*(-?\d+(?:\.\d+)?)\s+Y:\s*(-?\d+(?:\.\d+)?)\s+Z:\s*(-?\d+(?:\.\d+)?)", re.IGNORECASE)
    pt_re = re.compile(r"(?:\[\d+\]\s*)?(?:Points|Waypoints?|Spline):?[^\r\n]*?X:\s*(-?\d+(?:\.\d+)?)\s+Y:\s*(-?\d+(?:\.\d+)?)\s+Z:\s*(-?\d+(?:\.\d+)?)", re.IGNORECASE)
    dest_re = re.compile(r"\bDestination:\s*X:\s*(-?\d+(?:\.\d+)?)\s+Y:\s*(-?\d+(?:\.\d+)?)\s+Z:\s*(-?\d+(?:\.\d+)?)", re.IGNORECASE)
    guid_re = re.compile(r"(?:MoverGUID|ObjectGuid|UnitGUID|GUID|Full):\s*(0x[0-9A-Fa-f]{8,32})(?:[^\r\n]*?Type:\s*(\w+))?(?:[^\r\n]*?Entry:\s*(\d+))?", re.IGNORECASE)
    entry_re = re.compile(r"\bEntry:\s*(\d+)\b")
    block_split_re = re.compile(r"(?=^\s*\[\d+\]\s*(?:UpdateType|ObjectGuid):)", re.MULTILINE)

    for pkt in iter_packets_on_demand(int(file_id), include_movement=True):
        pkts_scanned += 1
        op = pkt.get("opcode") or ""
        body = pkt.get("payload") or ""
        if "NEW_WORLD" in op or "LOGIN_VERIFY_WORLD" in op or "TRANSFER_PENDING" in op or "INIT_WORLD_STATES" in op:
            _mmw = wp_map_re.search(body)
            if _mmw:
                current_map_id = int(_mmw.group(1))
                if first_map_id is None:
                    first_map_id = current_map_id
            continue
        if "UPDATE_OBJECT" in op:
            _muo = re.search(r"^\s*Map\s*:\s*(\d+)", body, re.MULTILINE)
            if _muo:
                current_map_id = int(_muo.group(1))
                if first_map_id is None:
                    first_map_id = current_map_id
        if "MONSTER_MOVE" not in op and "SPLINE" not in op and "UPDATE_OBJECT" not in op:
            continue
        if "MSG_MOVE_" in body or ("Type: Player" in body and "UPDATE_OBJECT" not in op):
            continue
        if "UPDATE_OBJECT" in op:
            _mu_pre = wp_map_re.search(body)
            if _mu_pre:
                current_map_id = int(_mu_pre.group(1))
                if first_map_id is None:
                    first_map_id = current_map_id
        blocks = block_split_re.split(body) if "UPDATE_OBJECT" in op else [body]
        for blk in blocks:
            if "UPDATE_OBJECT" in op:
                _mbm = wp_map_re.search(blk)
                if _mbm:
                    current_map_id = int(_mbm.group(1))
                    if first_map_id is None: first_map_id = current_map_id
            if "Points:" not in blk and "Destination:" not in blk and "MONSTER_MOVE" not in op and "SPLINE" not in op:
                continue
            m_g = guid_re.search(blk)
            if not m_g:
                continue
            guid, obj_type, entry = m_g.group(1), (m_g.group(2) or ""), (m_g.group(3) or "")
            if obj_type and obj_type.lower() not in ("creature", "vehicle"):
                continue
            if not entry:
                m_e = entry_re.search(blk)
                entry = m_e.group(1) if m_e else ""
            if not entry and obj_type.lower() not in ("creature", "vehicle"):
                continue
            ordered_pts = []
            m_pos = pos_re.search(blk)
            if m_pos: ordered_pts.append(m_pos.groups())
            spline_pts = [m.groups() for m in _in_travel_order(pt_re.finditer(blk))]
            if spline_pts: ordered_pts.extend(spline_pts)
            else:
                m_dest = dest_re.search(blk)
                if m_dest: ordered_pts.append(m_dest.groups())
            if not ordered_pts: continue
            label = f"Entry {entry} ({guid[-10:]})" if entry else guid
            rec = movers.setdefault(guid, {"key": label, "entry": entry, "guid": guid, "map_id": current_map_id, "points": [], "closed": False})
            if current_map_id is not None:
                rec["map_id"] = current_map_id
            if rec["closed"]: continue
            for xs, ys, zs in ordered_pts:
                x, y, z = round(float(xs), 3), round(float(ys), 3), round(float(zs), 3)
                if rec["points"]:
                    lx, ly, lz = rec["points"][-1]["x"], rec["points"][-1]["y"], rec["points"][-1]["z"]
                    d = math.sqrt((x - lx) ** 2 + (y - ly) ** 2 + (z - lz) ** 2)
                    if d < 0.25 or d > 90.0: continue
                    if len(rec["points"]) >= 5:
                        sx, sy, sz = rec["points"][0]["x"], rec["points"][0]["y"], rec["points"][0]["z"]
                        if math.sqrt((x - sx) ** 2 + (y - sy) ** 2 + (z - sz) ** 2) < 1.2:
                            rec["closed"] = True
                            break
                rec["points"].append({"x": x, "y": y, "z": z, "pkt": pkt.get("packet_number"), "op": op, "ts": pkt.get("timestamp") or ""})
    result = []
    for rec in movers.values():
        pts = rec["points"]
        if len(pts) < 2: continue
        dist = sum(math.sqrt((pts[i]["x"]-pts[i-1]["x"])**2 + (pts[i]["y"]-pts[i-1]["y"])**2 + (pts[i]["z"]-pts[i-1]["z"])**2) for i in range(1, len(pts)))
        result.append({"key": rec["key"], "entry": rec["entry"], "guid": rec["guid"], "map_id": rec.get("map_id"), "count": len(pts), "distance": round(dist, 2), "points": pts})
    result.sort(key=lambda r: r["count"], reverse=True)
    wp_map_id = first_map_id
    wp_exp = "V3"
    _wconn = None
    try:
        _wconn = get_db()
        _sf_r = _wconn.execute("SELECT expansion, filename FROM sniff_files WHERE id = ?", (int(file_id),)).fetchone()
        if _sf_r:
            wp_exp = expansion_code(_sf_r["expansion"], _sf_r["filename"])
        _eids = [int(r["entry"]) for r in result[:100] if r.get("entry")]
        _disp_map = {}
        if _eids:
            _ph = ",".join("?" * len(_eids))
            for _dr in _wconn.execute(f"SELECT entry, display_id FROM entity_displays WHERE entry IN ({_ph})", _eids).fetchall():
                if _dr["display_id"]:
                    _disp_map[int(_dr["entry"])] = int(_dr["display_id"])
        from wowee_npc_portrait import find_display_id_from_wcrt, find_display_id_by_name
        _hint_wp = "classic" if wp_exp == "V1" else ("tbc" if wp_exp == "V2" else "wotlk")
        for _mv in result[:100]:
            if _mv.get("map_id") is None:
                _mv["map_id"] = wp_map_id
            elif wp_map_id is None:
                wp_map_id = _mv["map_id"]
            _eid_m = int(_mv.get("entry") or 0)
            if _eid_m <= 0:
                _mv["display_id"] = 0
                continue
            _did_m = _disp_map.get(_eid_m, 0) or find_display_id_from_wcrt(_eid_m, _hint_wp)
            if not _did_m:
                _nm_m = re.sub(r"^\[\d+\]\s*", "", _mv.get("key") or "")
                _did_m = find_display_id_by_name(_nm_m, _hint_wp)
            _mv["display_id"] = int(_did_m or 0)
    except Exception:
        pass
    finally:
        if _wconn:
            _wconn.close()
    return {"file_id": file_id, "map_id": wp_map_id, "expansion": wp_exp, "pkts_scanned": pkts_scanned, "movers": result[:100]}

@router.get("/api/capture-gossip")
def get_capture_gossip(file_id: int = Query(..., gt=0)):
    npc_texts = {}
    npc_display_ids = {}
    initial_known_displays = {}
    _dconn = None
    try:
        _dconn = get_db()
        _ensure_entity_displays_table(_dconn)
        for _dr in _dconn.execute("SELECT entry, display_id FROM entity_displays").fetchall():
            initial_known_displays[int(_dr["entry"])] = int(_dr["display_id"])
        npc_display_ids.update(initial_known_displays)
    except Exception:
        pass
    finally:
        if _dconn:
            _dconn.close()
    guid_to_npc_ent = {}
    disp_re = re.compile(r"UNIT_FIELD_DISPLAYID\s*:\s*(\d+)")
    ent_block_re = re.compile(r"\bEntry\s*:\s*(\d+)")
    menus = []
    selected_opts = set()
    active_menu_by_npc = {}
    active_opt_by_npc = {}

    entry_re = re.compile(r"\bEntry:\s*(\d+)\b")
    menu_re = re.compile(r"\b(?:Menu\s*Id|GossipMenu\s*Id):\s*(\d+)\b", re.IGNORECASE)
    text_id_re = re.compile(r"\b(?:Text\s*Id|GreetingText\s*Id|NpcText\s*Id):\s*(\d+)\b", re.IGNORECASE)
    text_line_re = re.compile(r"\bText(?:\s*0_0|\s*0_1|\s*0|\s*1)?\s*:\s*(.+)")
    opt_start_re = re.compile(r"^\[(\d+)\]\s*(?:Option\s*ID|ClientOption|GossipOption\s*ID)\s*:\s*(\d+)", re.IGNORECASE)
    opt_text_re = re.compile(r"(?:^\[\d+\]\s*)?(?:Option)?Text\s*:\s*(.+)", re.IGNORECASE)
    opt_icon_re = re.compile(r"(?:^\[\d+\]\s*)?(?:Option\s*Npc|OptionType|Icon)\s*:\s*(\d+)", re.IGNORECASE)
    box_text_re = re.compile(r"(?:^\[\d+\]\s*)?Box\s*Text\s*:\s*(.+)", re.IGNORECASE)
    box_money_re = re.compile(r"(?:^\[\d+\]\s*)?(?:Box\s*Money|Required\s*money)\s*:\s*(\d+)", re.IGNORECASE)
    quest_start_re = re.compile(r"^\[(\d+)\]\s*Quest\s*ID\s*:\s*(\d+)", re.IGNORECASE)
    quest_id_re = re.compile(r"\bQuest\s*ID\s*:\s*(\d+)", re.IGNORECASE)
    quest_title_re = re.compile(r"(?:^\[\d+\]\s*)?(?:Quest)?Title\s*:\s*(.+)", re.IGNORECASE)

    def _attach_outcome(npc_entry, outcome_obj):
        target_opt = active_opt_by_npc.get(npc_entry)
        if target_opt is not None and not target_opt.get("outcome"):
            target_opt["outcome"] = outcome_obj
            return
        m_prev = active_menu_by_npc.get(npc_entry)
        if m_prev and m_prev.get("options"):
            for o in m_prev["options"]:
                if o.get("clicked") and not o.get("outcome"):
                    o["outcome"] = outcome_obj
                    return
            if len(m_prev["options"]) == 1 and not m_prev["options"][0].get("outcome"):
                m_prev["options"][0]["outcome"] = outcome_obj
    for pkt in iter_packets_on_demand(int(file_id)):
        op = pkt.get("opcode") or ""
        body = pkt.get("payload") or ""
        pkt_num = pkt.get("packet_number")
        if "UPDATE_OBJECT" in op:
            for blk in re.split(r"(?=^\[\d+\]\s*(?:UpdateType|GUID):)", body, flags=re.MULTILINE):
                me = ent_block_re.search(blk)
                md = disp_re.search(blk)
                mg = re.search(r"(?:Full:\s*)?(0x[0-9A-Fa-f]+)", blk)
                eid_val = int(me.group(1)) if me else (guid_to_npc_ent.get(mg.group(1).upper(), 0) if mg else 0)
                if mg and eid_val:
                    guid_to_npc_ent[mg.group(1).upper()] = eid_val
                if md and eid_val:
                    did_val = int(md.group(1))
                    npc_display_ids[eid_val] = did_val
                    for _m in menus:
                        if int(_m.get("npc_entry") or 0) == eid_val:
                            _m["display_id"] = did_val
        elif "CREATURE_QUERY_RESPONSE" in op:
            me = ent_block_re.search(body)
            md = re.search(r"\bDisplay\s*(?:ID)?\s*:\s*(\d+)", body, re.IGNORECASE)
            if me and md and int(md.group(1)) > 0:
                eid_val, did_val = int(me.group(1)), int(md.group(1))
                npc_display_ids[eid_val] = did_val
                for _m in menus:
                    if int(_m.get("npc_entry") or 0) == eid_val:
                        _m["display_id"] = did_val
        if "NPC_TEXT_UPDATE" in op or "BROADCAST_TEXT" in op:
            m_tid = entry_re.search(body) or text_id_re.search(body)
            tid = m_tid.group(1) if m_tid else ""
            lines = [m.group(1).strip().strip('"') for m in text_line_re.finditer(body) if m.group(1).strip() and m.group(1).strip() != '""']
            if tid and lines: npc_texts[tid] = lines[0]
        elif "GOSSIP_SELECT_OPTION" in op:
            m_m, m_o, m_ent = menu_re.search(body), re.search(r"\b(?:Option\s*ID|OptionIndex|GossipOption\s*ID)\s*:\s*(\d+)", body, re.IGNORECASE), entry_re.search(body)
            npc_e = m_ent.group(1) if m_ent else ""
            if m_m and m_o:
                selected_opts.add(f"{m_m.group(1)}:{m_o.group(1)}")
                opt_i = int(m_o.group(1))
                m_prev = active_menu_by_npc.get(npc_e) if npc_e else (menus[-1] if menus else None)
                if m_prev:
                    for o in m_prev.get("options", []):
                        if o["index"] == opt_i:
                            o["clicked"] = True
                            active_opt_by_npc[m_prev["npc_entry"]] = o
                            break
        elif "LIST_INVENTORY" in op and op.startswith("SMSG"):
            m_ent = entry_re.search(body)
            npc_e = m_ent.group(1) if m_ent else "0"
            items, cur_it = [], None
            for raw_ln in body.splitlines():
                ln = raw_ln.strip()
                if re.match(r"^\[\d+\]\s*(?:Slot|Item\s*Position|Item|Muid)\s*:\s*\d+", ln, re.IGNORECASE):
                    if cur_it: items.append(cur_it)
                    cur_it = {"slot": len(items) + 1, "item_id": 0, "price": 0, "max_count": -1, "ext_cost": 0}
                if cur_it is not None:
                    mi = re.search(r"\bItem\s*ID\s*:\s*(\d+)", ln, re.IGNORECASE)
                    if mi: cur_it["item_id"] = int(mi.group(1))
                    mp = re.search(r"\b(?:Price|BuyPrice)\s*:\s*(\d+)", ln, re.IGNORECASE)
                    if mp: cur_it["price"] = int(mp.group(1))
                    mc = re.search(r"\b(?:Max\s*Count|BuyCount|Available)\s*:\s*(-?\d+)", ln, re.IGNORECASE)
                    if mc: cur_it["max_count"] = int(mc.group(1))
                    me = re.search(r"\bExtended\s*Cost\s*:\s*(\d+)", ln, re.IGNORECASE)
                    if me: cur_it["ext_cost"] = int(me.group(1))
            if cur_it: items.append(cur_it)
            items = [x for x in items if x["item_id"] > 0]
            vendor_obj = {"type": "vendor", "pkt": pkt_num, "npc_entry": npc_e, "display_id": npc_display_ids.get(int(npc_e or 0), 0), "items": items[:120]}
            if items: _attach_outcome(npc_e, vendor_obj)
            if npc_e not in active_menu_by_npc:
                menus.append({
                    "pkt": pkt_num,
                    "npc_entry": npc_e,
                    "display_id": npc_display_ids.get(int(npc_e or 0), 0),
                    "menu_id": "0",
                    "text_id": "0",
                    "greeting": f"Vendor Inventory ({len(items)} items)",
                    "options": [{"index": 0, "icon": "1", "text": "I would like to browse your goods.", "box_text": "", "box_money": 0, "clicked": True, "outcome": vendor_obj}],
                    "quests": [],
                })
        elif "TRAINER_LIST" in op and op.startswith("SMSG"):
            m_ent = entry_re.search(body)
            npc_e = m_ent.group(1) if m_ent else "0"
            spells, cur_sp = [], None
            for raw_ln in body.splitlines():
                ln = raw_ln.strip()
                if re.match(r"^\[\d+\]\s*Spell", ln, re.IGNORECASE):
                    if cur_sp: spells.append(cur_sp)
                    ms = re.search(r"Spell\s*ID\s*:\s*(\d+)", ln, re.IGNORECASE)
                    cur_sp = {"spell_id": int(ms.group(1)) if ms else 0, "cost": 0, "req_level": 0}
                elif cur_sp is not None:
                    ms = re.search(r"\bSpell\s*ID\s*:\s*(\d+)", ln, re.IGNORECASE)
                    if ms and cur_sp["spell_id"] == 0: cur_sp["spell_id"] = int(ms.group(1))
                    mc = re.search(r"\b(?:Money\s*Cost|Cost)\s*:\s*(\d+)", ln, re.IGNORECASE)
                    if mc: cur_sp["cost"] = int(mc.group(1))
                    ml = re.search(r"\bReq\s*Level\s*:\s*(\d+)", ln, re.IGNORECASE)
                    if ml: cur_sp["req_level"] = int(ml.group(1))
            if cur_sp: spells.append(cur_sp)
            spells = [x for x in spells if x["spell_id"] > 0]
            trainer_obj = {"type": "trainer", "pkt": pkt_num, "npc_entry": npc_e, "spells": spells[:120]}
            if spells: _attach_outcome(npc_e, trainer_obj)
            if npc_e not in active_menu_by_npc:
                menus.append({
                    "pkt": pkt_num,
                    "npc_entry": npc_e,
                    "display_id": npc_display_ids.get(int(npc_e or 0), 0),
                    "menu_id": "0",
                    "text_id": "0",
                    "greeting": f"Class / Profession Trainer ({len(spells)} spells)",
                    "options": [{"index": 0, "icon": "3", "text": "Train me.", "box_text": "", "box_money": 0, "clicked": True, "outcome": trainer_obj}],
                    "quests": [],
                })
        elif "SHOW_TAXI_NODES" in op and op.startswith("SMSG"):
            m_ent = entry_re.search(body)
            npc_e = m_ent.group(1) if m_ent else "0"
            m_cur = re.search(r"\bNode\s*ID\s*:\s*(\d+)", body, re.IGNORECASE)
            cur_node = int(m_cur.group(1)) if m_cur else 0
            unlocked = []
            for m_nm in re.finditer(r"^\[(\d+)\]\s*(?:NodeMask|CanLandNodes|Nodes)\s*:\s*(\d+)", body, re.MULTILINE | re.IGNORECASE):
                idx_w = int(m_nm.group(1))
                mask_val = int(m_nm.group(2))
                bits = 64 if mask_val > 0xFFFFFFFF else (32 if mask_val > 0xFF else 8)
                for b in range(bits):
                    if (mask_val >> b) & 1:
                        unlocked.append(idx_w * bits + b + 1)
            taxi_obj = {
                "type": "taxi",
                "pkt": pkt_num,
                "npc_entry": npc_e,
                "current_node": cur_node,
                "unlocked_nodes": unlocked[:500],
            }
            _attach_outcome(npc_e, taxi_obj)
            if npc_e not in active_menu_by_npc:
                menus.append({
                    "pkt": pkt_num,
                    "npc_entry": npc_e,
                    "display_id": npc_display_ids.get(int(npc_e or 0), 0),
                    "menu_id": "0",
                    "text_id": "0",
                    "greeting": f"Flight Master (Current Taxi Node #{cur_node} Â· {len(unlocked)} unlocked nodes)",
                    "options": [{"index": 0, "icon": "2", "text": "Show me where I can fly.", "box_text": "", "box_money": 0, "clicked": True, "outcome": taxi_obj}],
                    "quests": [],
                })
        elif "GOSSIP_MESSAGE" in op:
            m_ent, m_menu, m_tid = entry_re.search(body), menu_re.search(body), text_id_re.search(body)
            npc_entry, menu_id, text_id = (m_ent.group(1) if m_ent else "0"), (m_menu.group(1) if m_menu else "0"), (m_tid.group(1) if m_tid else "0")
            inline_greeting = next((opt_text_re.match(r.strip()).group(1).strip().strip('"') for r in body.splitlines() if not r.strip().startswith("[") and opt_text_re.match(r.strip()) and opt_text_re.match(r.strip()).group(1).strip().strip('"')), "")
            options, quests, cur_opt, cur_quest = [], [], None, None
            for raw_ln in body.splitlines():
                ln = raw_ln.strip()
                m_os, m_qs = opt_start_re.match(ln), quest_start_re.match(ln)
                if m_os:
                    if cur_opt: options.append(cur_opt)
                    if cur_quest: quests.append(cur_quest); cur_quest = None
                    cur_opt = {"index": int(m_os.group(2)), "icon": "0", "text": "", "box_text": "", "box_money": 0, "outcome": None}
                    continue
                if m_qs:
                    if cur_opt: options.append(cur_opt); cur_opt = None
                    if cur_quest: quests.append(cur_quest)
                    cur_quest = {"quest_id": int(m_qs.group(2)), "title": ""}
                    continue
                if cur_opt is not None:
                    mt, mi, mb, mm = opt_text_re.match(ln), opt_icon_re.match(ln), box_text_re.match(ln), box_money_re.match(ln)
                    if mt and not cur_opt["text"]: cur_opt["text"] = mt.group(1).strip().strip('"')
                    if mi: cur_opt["icon"] = mi.group(1)
                    if mb: cur_opt["box_text"] = mb.group(1).strip().strip('"')
                    if mm: cur_opt["box_money"] = int(mm.group(1))
                if cur_quest is not None:
                    mq, mqt = quest_id_re.search(ln), quest_title_re.match(ln)
                    if mq and cur_quest["quest_id"] == 0: cur_quest["quest_id"] = int(mq.group(1))
                    if mqt and not cur_quest["title"]: cur_quest["title"] = mqt.group(1).strip().strip('"')
            if cur_opt: options.append(cur_opt)
            if cur_quest: quests.append(cur_quest)
            new_m = {"pkt": pkt_num, "npc_entry": npc_entry, "menu_id": menu_id, "text_id": text_id, "greeting": inline_greeting, "options": options, "quests": quests}
            if active_opt_by_npc.get(npc_entry) is not None:
                _attach_outcome(npc_entry, {"type": "submenu", "pkt": pkt_num, "menu_id": menu_id, "text_id": text_id})
                active_opt_by_npc[npc_entry] = None
            menus.append(new_m); active_menu_by_npc[npc_entry] = new_m

    deduped, by_sig = [], {}
    for m in menus:
        if not m["greeting"]: m["greeting"] = npc_texts.get(m["text_id"], "")
        for o in m["options"]:
            if f"{m['menu_id']}:{o['index']}" in selected_opts: o["clicked"] = True
        sig = (m["npc_entry"], m["menu_id"], m["text_id"], tuple((o["index"], o["icon"], o["text"]) for o in m["options"]), tuple(q["quest_id"] for q in m["quests"]))
        if sig in by_sig:
            ex = by_sig[sig]; ex["seen_count"] += 1
            for eo, no in zip(ex["options"], m["options"]):
                if no.get("clicked"): eo["clicked"] = True
                if no.get("outcome") and not eo.get("outcome"): eo["outcome"] = no["outcome"]
        else:
            m["seen_count"] = 1; by_sig[sig] = m; deduped.append(m)
    return {"file_id": file_id, "menus": deduped[:150]}

@router.post("/api/release-capture")
def release_capture_cache(file_id: int | None = Query(None)):
    from parser_engine import release_on_demand_cache
    release_on_demand_cache(file_id)
    return {"ok": True, "released": file_id}


def _ensure_entity_displays_table(conn):
    conn.execute("CREATE TABLE IF NOT EXISTS entity_displays (entry INTEGER PRIMARY KEY, display_id INTEGER NOT NULL)")

def _ensure_entity_names_table(conn):
    cols = [r[1] for r in conn.execute("PRAGMA table_info(entity_names)").fetchall()]
    if cols and "expansion" not in cols:
        conn.execute("DROP TABLE entity_names")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS entity_names (
            expansion TEXT NOT NULL,
            kind TEXT NOT NULL,
            entry INTEGER NOT NULL,
            name TEXT NOT NULL,
            quality INTEGER DEFAULT 1,
            source TEXT DEFAULT 'sniff',
            PRIMARY KEY (expansion, kind, entry)
        ) WITHOUT ROWID
    """)

def _harvest_names_from_capture(file_id: int, exp: str, conn):
    found = {}
    ent_re = re.compile(r"\bEntry:\s*(\d+)\b")
    name_re = re.compile(r"^\s*(?:Name|Title|LogTitle)(?:\s*0)?\s*:\s*(.+)$", re.MULTILINE)
    qual_re = re.compile(r"^\s*(?:Quality|OverallQualityID)\s*:\s*(\d+)", re.MULTILINE)
    for pkt in iter_packets_on_demand(int(file_id)):
        op = pkt.get("opcode") or ""
        body = pkt.get("payload") or ""
        kind = "item" if ("ITEM_QUERY" in op or ("DB_REPLY" in op and "ItemSparse" in body)) else ("npc" if "CREATURE_QUERY" in op else ("quest" if "QUEST_QUERY" in op else ""))
        if not kind: continue
        m_e, m_n = ent_re.search(body), name_re.search(body)
        if m_e and m_n:
            eid = int(m_e.group(1))
            nm = m_n.group(1).strip().strip('"')
            if eid > 0 and nm and nm != '""':
                m_q = qual_re.search(body)
                found[(exp, kind, eid)] = (nm, int(m_q.group(1)) if m_q else 1)
    if found:
        from database import DB_WRITE_LOCK
        with DB_WRITE_LOCK:
            conn.executemany(
                "INSERT INTO entity_names (expansion, kind, entry, name, quality, source) VALUES (?, ?, ?, ?, ?, 'sniff') "
                "ON CONFLICT(expansion, kind, entry) DO UPDATE SET name=excluded.name, quality=excluded.quality",
                [(ex, k, eid, nm, q) for (ex, k, eid), (nm, q) in found.items()]
            )
            conn.commit()

_UNKNOWN_NAMES = {}
_UNKNOWN_NAME_TTL = 24 * 3600


def _fetch_name(kind, entry, data_env):
    """Return (name, quality), or None when the site has no such entry."""
    import json
    import urllib.error
    import urllib.request
    req = urllib.request.Request(
        f"https://nether.wowhead.com/tooltip/{kind}/{entry}?dataEnv={data_env}&locale=0",
        headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
    except urllib.error.HTTPError as err:
        if err.code == 404:
            return None
        raise
    name = (data.get("name") or "").strip()
    quality = data.get("quality")
    return (name, int(quality if quality is not None else 1)) if name else None


def _fetch_names(exp, wanted, data_env):
    """Look up (kind, entry) pairs in parallel, giving up early when the site is unreachable."""
    from concurrent.futures import ThreadPoolExecutor
    failures = []

    def fetch(pair):
        if len(failures) >= 3:
            return None
        try:
            found = _fetch_name(*pair, data_env)
        except Exception as err:
            failures.append(err)
            return None
        if found is None:
            _UNKNOWN_NAMES[(exp, *pair)] = monotonic() + _UNKNOWN_NAME_TTL
        return found

    with ThreadPoolExecutor(max_workers=10) as pool:
        return {pair: found for pair, found in zip(wanted, pool.map(fetch, wanted)) if found}


@router.get("/api/resolve-names")
def resolve_entity_names(items: str = Query(""), spells: str = Query(""), npcs: str = Query(""), quests: str = Query(""), file_id: int | None = Query(None)):
    env_map = {"V1": 4, "V2": 5, "V3": 8, "V4": 11, "V5": 15}
    raw_map = {"items": items.split(","), "spells": spells.split(","), "npcs": npcs.split(","), "quests": quests.split(",")}
    requests_map = {k: [int(x) for x in (raw_map.get(p) or []) if str(x).strip().isdigit() and int(x) > 0][:150] for k, p in (("item", "items"), ("spell", "spells"), ("npc", "npcs"), ("quest", "quests"))}
    resolved = {"item": {}, "spell": {}, "npc": {}, "quest": {}}
    with closing(get_db()) as conn:
        _ensure_entity_names_table(conn)
        exp = "V3"
        if file_id:
            r_exp = conn.execute("SELECT expansion, filename FROM sniff_files WHERE id=?", (int(file_id),)).fetchone()
            if r_exp:
                exp = expansion_code(r_exp["expansion"], r_exp["filename"])

        def read_known():
            missing = []
            for kind, ids in requests_map.items():
                if not ids: continue
                ph = ",".join("?" for _ in ids)
                for r in conn.execute(f"SELECT entry, name, quality, source FROM entity_names WHERE expansion=? AND kind=? AND entry IN ({ph})", [exp, kind, *ids]).fetchall():
                    resolved[kind][str(r["entry"])] = {"name": r["name"], "quality": r["quality"], "source": r["source"]}
                missing.extend((kind, i) for i in dict.fromkeys(ids)
                               if str(i) not in resolved[kind] and _UNKNOWN_NAMES.get((exp, kind, i), 0) < monotonic())
            return missing

        missing = read_known()
        if missing and file_id:
            try:
                _harvest_names_from_capture(int(file_id), exp, conn)
                missing = read_known()
            except Exception:
                pass
        found = _fetch_names(exp, missing, env_map.get(exp, 1)) if missing else {}
        for (kind, eid), (name, quality) in found.items():
            resolved[kind][str(eid)] = {"name": name, "quality": quality, "source": "wowhead"}
        if found:
            from database import DB_WRITE_LOCK
            with DB_WRITE_LOCK:
                conn.executemany("INSERT OR IGNORE INTO entity_names (expansion, kind, entry, name, quality, source) VALUES (?, ?, ?, ?, ?, 'wowhead')",
                                 [(exp, kind, eid, name, quality) for (kind, eid), (name, quality) in found.items()])
                conn.commit()
    return {"expansion": exp, "names": resolved}


_CT_TIMELINE_CACHE = {}

def _fallback_map_id(fid: int):
    try:
        with closing(get_db()) as c:
            r = c.execute("SELECT SUBSTR(entity, 5) AS m FROM file_entities WHERE file_id=? AND entity LIKE 'Map:%' LIMIT 1", (fid,)).fetchone()
            if r and str(r["m"]).strip().isdigit():
                return int(str(r["m"]).strip())
    except Exception:
        pass
    return None

def _limit_per_category(events, limit):
    # With a shared limit, spells would crowd every other category out of the list.
    seen = {}
    kept = []
    for ev in events:
        seen[ev["cat"]] = seen.get(ev["cat"], 0) + 1
        if seen[ev["cat"]] <= limit:
            kept.append(ev)
    return kept


_CASTER_UNIT_RE = re.compile(r"\bCaster\s*Unit\s*GUID:\s*(?:Full:\s*)?(0x[0-9A-Fa-f]+)([^\r\n]*)", re.IGNORECASE)
_CASTER_RE = re.compile(r"\bCaster\s*GUID:\s*(?:Full:\s*)?(0x[0-9A-Fa-f]+)([^\r\n]*)", re.IGNORECASE)
_HOLDER_RE = re.compile(r"\bGUID:\s*(?:Full:\s*)?(0x[0-9A-Fa-f]+)([^\r\n]*)", re.IGNORECASE)
_AURA_SPELL_RE = re.compile(r"\bSpell(?:\s*ID)?\s*:\s*\d+")


def _find_caster(body, aura_start=None):
    """Return the GUID of a caster and the rest of its line. aura_start is where the spell of an aura ends."""
    if aura_start is None:
        # Items can be the plain caster, so the unit that used them comes first.
        found = _CASTER_UNIT_RE.search(body) or _CASTER_RE.search(body)
    else:
        following = _AURA_SPELL_RE.search(body, aura_start)
        found = _CASTER_RE.search(body, aura_start, following.start() if following else len(body))
        # An aura without a caster was cast by the unit that has it.
        found = found or _HOLDER_RE.search(body)
    return (found.group(1), found.group(2)) if found else None


@router.get("/api/capture-creature-timeline")
def get_capture_creature_timeline(file_id: int = Query(...), entry: int | None = Query(None)):
    from datetime import datetime
    from parser_engine import iter_packets_on_demand

    guid_entry_re = re.compile(r"(?:(?:Creature|Vehicle|Pet)/\d+[^\r\n]{0,45}|Type(?:Mask)?:\s*[^:\r\n]*?\b(?:Creature|Unit|Vehicle|Pet)\b[^:\r\n]*?)Entry:\s*(\d+)")
    guid_pair_re = re.compile(r"(?:Full:\s*)?(0x[0-9A-Fa-f]+)\s*(?:(?:Creature|Vehicle|Pet)/\d+[^\r\n]{0,45}|Type(?:Mask)?:\s*[^:\r\n]*?\b(?:Creature|Unit|Vehicle|Pet)\b[^:\r\n]*?)Entry:\s*(\d+)")
    player_pair_re = re.compile(r"(?:Full:\s*)?(0x[0-9A-Fa-f]+)\s*(?:Player/\d+|Type:\s*Player)\b[^\r\n]*?(?:Name:\s*([A-Za-z\u00C0-\u00FF]+))?")
    spell_re = re.compile(r"\bSpell(?:\s*ID)?\s*:\s*(\d+)\b")
    pos_re = re.compile(r"X:\s*(-?[\d\.]+)\s+Y:\s*(-?[\d\.]+)\s+Z:\s*(-?[\d\.]+)")
    dest_re = re.compile(r"(?:Destination|Waypoint\s*Endpoint|WayPoints?|Points?|Position)\s*(?:\[\d+\])?\s*:\s*X:\s*(-?[\d\.]+)\s+Y:\s*(-?[\d\.]+)\s+Z:\s*(-?[\d\.]+)")
    mover_re = re.compile(r"^\s*(?:Mover|Unit|Object)?\s*GUID:\s*(?:Full:\s*)?(0x[0-9A-Fa-f]+)", re.MULTILINE | re.IGNORECASE)
    text_re = re.compile(r"^\s*(?:Text|Message)\s*:\s*(.+)$", re.MULTILINE)
    emote_re = re.compile(r"^\s*(?:Emote(?:\s*ID)?|Sound(?:\s*ID)?)\s*:\s*(\d+)", re.MULTILINE)
    hp_re = re.compile(r"UNIT_FIELD_HEALTH\s*:\s*(\d+)")
    maxhp_re = re.compile(r"UNIT_FIELD_MAXHEALTH\s*:\s*(\d+)")
    summoned_by_re = re.compile(r"UNIT_FIELD_(?:SUMMONEDBY|CREATEDBY)\s*:\s*(?:Full:\s*)?(0x[0-9A-Fa-f]+)")
    obj_split_re = re.compile(r"(?=^\[\d+\]\s*(?:UpdateType|GUID):)", re.MULTILINE)

    with closing(get_db()) as conn:
        _ensure_entity_names_table(conn)
        r_exp = conn.execute("SELECT expansion, filename FROM sniff_files WHERE id=?", (int(file_id),)).fetchone()
        exp = expansion_code(r_exp["expansion"], r_exp["filename"]) if r_exp else "V3"
        npc_names = {int(r["entry"]): r["name"] for r in conn.execute("SELECT entry, name FROM entity_names WHERE kind='npc' AND expansion=?", (exp,)).fetchall()}
        cached_spells = {int(r["entry"]): r["name"] for r in conn.execute("SELECT entry, name FROM entity_names WHERE kind='spell' AND expansion=?", (exp,)).fetchall()}

        if entry is None:
            npcs_list = []
            max_cid = {"V1": 20000, "V2": 35000, "V3": 48000, "V4": 65000, "V5": 80000}.get(exp, 90000)
            try:
                go_entries = set()
                for gr in conn.execute("SELECT SUBSTR(entity, 12) AS val FROM file_entities WHERE file_id=? AND entity LIKE 'GameObject:%'", (int(file_id),)).fetchall():
                    gv = str(gr["val"] or "").strip()
                    if gv.isdigit():
                        go_entries.add(int(gv))
                rows_ent = conn.execute(
                    "SELECT SUBSTR(entity, 7) AS val FROM file_entities WHERE file_id=? AND entity LIKE 'Entry:%'",
                    (int(file_id),)
                ).fetchall()
                for r in rows_ent:
                    val_s = str(r["val"] or "").strip()
                    if not val_s.isdigit():
                        continue
                    eid = int(val_s)
                    if eid <= 0 or eid in go_entries:
                        continue
                    nm = npc_names.get(eid, "")
                    if not nm and eid > max_cid:
                        continue
                    npcs_list.append({"entry": eid, "name": nm, "hits": 1})
            except Exception:
                pass
            npcs_list.sort(key=lambda x: (0 if x["name"] else 1, x["entry"]))
            return {"npcs": npcs_list[:250]}

    hex_re = re.compile(r"0x[0-9A-Fa-f]+")

    @lru_cache(maxsize=4096)
    def _parse_ts(ts_str: str):
        for fmt in ("%m/%d/%Y %H:%M:%S.%f", "%m/%d/%Y %H:%M:%S", "%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S"):
            try:
                return datetime.strptime(ts_str.strip(), fmt).timestamp()
            except Exception:
                continue
        return None

    target_e = int(entry)
    cache_k = (int(file_id), target_e)
    if cache_k in _CT_TIMELINE_CACHE:
        return _CT_TIMELINE_CACHE[cache_k]
    target_s = str(target_e)
    target_guids = set()
    guid_to_entry = {}
    related_npcs = {}
    last_pos = {}
    max_hp_map = {}
    events = []
    tracks_3d = {}
    player_names = {}
    involved_players = set()
    first_ts = None
    boss_anchor = None
    ct_display_ids = {}
    _ct_dconn = None
    try:
        _ct_dconn = get_db()
        _ensure_entity_displays_table(_ct_dconn)
        for _dr in _ct_dconn.execute("SELECT entry, display_id FROM entity_displays").fetchall():
            ct_display_ids[int(_dr["entry"])] = int(_dr["display_id"])
    except Exception:
        pass
    finally:
        if _ct_dconn:
            _ct_dconn.close()
    boss_map_id = None
    current_map_id = None
    pkts_scanned = 0
    target_hits = 0
    target_hex6 = f"{target_e:06X}"
    target_hex_raw = f"{target_e:X}"
    target_hex_low = target_hex_raw.lower()
    last_boss_ts = None
    in_combat = False
    map_id_re = re.compile(r"\bMap(?:\s*ID)?\s*:\s*(\d+)\b", re.IGNORECASE)

    def _add_3d_pt(t_key: str, label: str, role: str, t_sec: float, x: float, y: float, z: float):
        nonlocal boss_anchor
        if role == "boss":
            if boss_anchor is None:
                boss_anchor = (x, y, z)
            elif ((x - boss_anchor[0])**2 + (y - boss_anchor[1])**2) ** 0.5 > 220.0:
                return
        elif boss_anchor is not None:
            if ((x - boss_anchor[0])**2 + (y - boss_anchor[1])**2) ** 0.5 > 65.0 or abs(z - boss_anchor[2]) > 22.0:
                return
        tr = tracks_3d.get(t_key)
        if tr is None:
            _m_eid = re.match(r"^\[(\d+)\]", label or "")
            _did_tr = ct_display_ids.get(int(_m_eid.group(1)), 0) if _m_eid else (ct_display_ids.get(target_e, 0) if role == "boss" else 0)
            tr = {"label": label, "role": role, "display_id": _did_tr, "pts": []}
            tracks_3d[t_key] = tr
        pts = tr["pts"]
        if pts and abs(pts[-1][1] - x) < 0.25 and abs(pts[-1][2] - y) < 0.25 and abs(pts[-1][3] - z) < 0.25:
            return
        pts.append([t_sec, round(x, 2), round(y, 2), round(z, 2)])

    def _add_related(other_eid: int, role: str):
        if other_eid <= 0 or other_eid == target_e or other_eid > 500000:
            return
        if other_eid not in related_npcs:
            related_npcs[other_eid] = {"entry": other_eid, "name": npc_names.get(other_eid, ""), "role": role, "count": 0}
        elif role == "Summoned / Add":
            related_npcs[other_eid]["role"] = role
        related_npcs[other_eid]["count"] += 1

    def _player_label(guid: str):
        return player_names.get(int(guid, 16)) or f"Player {guid[-6:]}"

    def _caster_fields(caster):
        if not caster:
            return {}
        guid, info = caster
        if re.search(r"\bPlayer\b", info):
            m_name = re.search(r"\bName:\s*([A-Za-z\u00C0-\u00FF]+)", info)
            if m_name:
                player_names[int(guid, 16)] = m_name.group(1)
            return {"caster_type": "player", "caster_guid": guid}
        if re.search(r"\bPet\b", info):
            # Only the pets of players have this type.
            return {"caster_type": "player", "caster_label": "Mascota"}
        m_entry = re.search(r"\bEntry:\s*(\d+)", info)
        eid = int(m_entry.group(1)) if m_entry else guid_to_entry.get(guid)
        if not eid:
            return {}
        is_target = eid == target_e
        label = f"[{eid}] {npc_names.get(eid) or ('Boss' if is_target else 'Add')}"
        return {"caster_type": "boss" if is_target else "creature", "caster_label": label}

    for pkt in iter_packets_on_demand(int(file_id), include_movement=True):
        pkts_scanned += 1
        op = pkt.get("opcode") or ""
        body = pkt.get("payload") or ""
        if "NEW_WORLD" in op or "LOGIN_VERIFY_WORLD" in op:
            m_mw = map_id_re.search(body)
            if m_mw:
                new_m = int(m_mw.group(1))
                if boss_map_id is not None and new_m != boss_map_id and len(events) >= 30:
                    break
                current_map_id = new_m
            continue
        if boss_map_id is not None and current_map_id is not None and current_map_id != boss_map_id:
            continue
        if (
            not target_guids
            and (target_s not in body)
            and (target_hex_raw not in body)
            and (target_hex_low not in body)
            and ("UPDATE_OBJECT" not in op)
        ):
            continue
        pnum = int(pkt.get("packet_number") or 0)

        is_update = ("UPDATE_OBJECT" in op)
        if "NAME_QUERY" in op and "Name:" in body:
            m_nq_g = re.search(r"(?:Full:\s*)?(0x[0-9A-Fa-f]+)", body)
            m_nq_n = re.search(r"^\s*(?:Player\s*)?Name:\s*([A-Za-z\u00C0-\u00FF]+)", body, re.MULTILINE)
            if m_nq_g and m_nq_n:
                p_int = int(m_nq_g.group(1), 16)
                p_nm = m_nq_n.group(1).strip()
                player_names[p_int] = p_nm
                for tk, tv in tracks_3d.items():
                    if tk.startswith("plr:") and int(tk.split(":", 1)[1], 16) == p_int:
                        tv["label"] = p_nm

        target_hex6 = f"{target_e:06X}"
        target_hex_raw = f"{target_e:X}"
        has_wotlk_guid = (
            (target_hex_raw in body or target_hex_raw.lower() in body)
            and bool(re.search(rf"0xF1[35]0(?:{target_hex6}|{target_hex_raw})[0-9A-Fa-f]{{6,8}}", body, re.IGNORECASE))
        )
        has_target = (target_s in body) or has_wotlk_guid or any(g in body for g in target_guids)

        if has_target:
            target_hits += 1
        if is_update and current_map_id is None:
            m_um = re.match(r"^\s*Map\s*:\s*(\d+)", body)
            if m_um:
                current_map_id = int(m_um.group(1))
        if (target_guids or boss_anchor is not None) and current_map_id is not None and boss_map_id is None:
            boss_map_id = current_map_id

        if boss_map_id is not None and current_map_id is not None and current_map_id != boss_map_id:
            continue

        if not has_target:
            if boss_anchor is None:
                continue
            if not is_update and "MOVE" not in op and "NAME_QUERY" not in op:
                continue
            if "Player" not in body and guid_to_entry.keys().isdisjoint(hex_re.findall(body)):
                continue

        ts_sec = _parse_ts(pkt.get("timestamp") or "")
        if first_ts is None and ts_sec is not None:
            first_ts = ts_sec
        rel_sec = round(ts_sec - first_ts, 2) if (ts_sec is not None and first_ts is not None) else 0.0

        if "NAME_QUERY" in op and "Name:" in body:
            m_nq_g = re.search(r"(?:Full:\s*)?(0x[0-9A-Fa-f]+)", body)
            m_nq_n = re.search(r"^\s*Name:\s*([A-Za-z\u00C0-\u00FF]+)", body, re.MULTILINE)
            if m_nq_g and m_nq_n:
                p_hex, p_nm = m_nq_g.group(1), m_nq_n.group(1).strip()
                player_names[p_hex] = p_nm
                if f"plr:{p_hex}" in tracks_3d:
                    tracks_3d[f"plr:{p_hex}"]["label"] = p_nm

        if is_update:
            sub_blocks = obj_split_re.split(body) if "[0]" in body else [body]
            for blk in sub_blocks:
                if "UNIT_FIELD_DISPLAYID" in blk:
                    _md = re.search(r"UNIT_FIELD_DISPLAYID\s*:\s*(\d+)", blk)
                    _me = re.search(r"\bEntry\s*:\s*(\d+)", blk)
                    _mg = guid_pair_re.search(blk)
                    _eid_u = int(_me.group(1)) if _me else (int(_mg.group(2)) if (_mg and _mg.group(2)) else (guid_to_entry.get(_mg.group(1), 0) if _mg else 0))
                    if _md and _eid_u > 0 and int(_md.group(1)) > 0:
                        ct_display_ids[_eid_u] = int(_md.group(1))
                if not blk.strip():
                    continue
                m_gp = guid_pair_re.search(blk)
                if m_gp:
                    g_hex, e_id = m_gp.group(1), int(m_gp.group(2))
                    if 0 < e_id <= 500000:
                        guid_to_entry[g_hex] = e_id
                        if e_id == target_e:
                            target_guids.add(g_hex)

                if target_guids and "UNIT_FIELD_" in blk:
                    m_sb = summoned_by_re.search(blk)
                    if m_sb and m_sb.group(1) in target_guids and m_gp:
                        sub_eid = int(m_gp.group(2))
                        if sub_eid != target_e and sub_eid <= 500000:
                            _add_related(sub_eid, "Summoned / Add")
                            m_p = pos_re.search(blk)
                            loc = f" en ({float(m_p.group(1)):.1f}, {float(m_p.group(2)):.1f}, {float(m_p.group(3)):.1f})" if m_p else ""
                            events.append({"pkt": pnum, "t": rel_sec, "cat": "related", "rel_entry": sub_eid, "title": f"Invoca add: NPC #{sub_eid}{loc}"})
                            if m_p:
                                _add_3d_pt(f"add:{m_gp.group(1)}", f"[{sub_eid}] {npc_names.get(sub_eid) or 'Add'}", "add", rel_sec, float(m_p.group(1)), float(m_p.group(2)), float(m_p.group(3)))

                m_p = pos_re.search(blk)
                if m_p:
                    px, py, pz = float(m_p.group(1)), float(m_p.group(2)), float(m_p.group(3))
                    m_g_any = re.search(r"(?:Full:\s*)?(0x[0-9A-Fa-f]+)", blk)
                    g_hex = m_gp.group(1) if m_gp else (m_g_any.group(1) if m_g_any else None)
                    e_id = int(m_gp.group(2)) if m_gp else (guid_to_entry.get(g_hex) if g_hex else None)
                    if e_id is None and g_hex and re.match(rf"^0xF1[35]0(?:{target_hex6}|{target_hex_raw})[0-9A-Fa-f]{{6,8}}$", g_hex, re.IGNORECASE):
                        e_id = target_e
                    if g_hex and e_id in (target_e, *related_npcs):
                        if e_id == target_e:
                            _add_3d_pt(f"boss:{g_hex}", f"[{target_e}] {npc_names.get(target_e) or 'Boss'}", "boss", rel_sec, px, py, pz)
                            if "CreateObject" in blk:
                                last_pos[g_hex] = (px, py, pz)
                                events.append({"pkt": pnum, "t": rel_sec, "cat": "spawn", "title": f"Spawn / Aparece en ({px:.1f}, {py:.1f}, {pz:.1f})"})
                        elif e_id in related_npcs:
                            _add_3d_pt(f"add:{g_hex}", f"[{e_id}] {npc_names.get(e_id) or 'Add'}", "add", rel_sec, px, py, pz)
                    else:
                        m_pl = player_pair_re.search(blk)
                        if m_pl and boss_anchor is not None:
                            p_hex = m_pl.group(1)
                            if m_pl.group(2): player_names[p_hex] = m_pl.group(2).strip()
                            _add_3d_pt(f"plr:{p_hex}", player_names.get(int(p_hex, 16)) or f"Player {p_hex[-6:]}", "player", rel_sec, px, py, pz)

                if m_gp and int(m_gp.group(2)) == target_e:
                    g_hex = m_gp.group(1)
                    m_mhp = maxhp_re.search(blk)
                    if m_mhp: max_hp_map[g_hex] = max(1, int(m_mhp.group(1)))
                    m_hp = hp_re.search(blk)
                    if m_hp:
                        hp_val = int(m_hp.group(1))
                        if hp_val == 0:
                            events.append({"pkt": pnum, "t": rel_sec, "cat": "death", "title": "Muere (Health = 0)"})
                        elif g_hex in max_hp_map:
                            pct = round((hp_val / max_hp_map[g_hex]) * 100, 1)
                            if pct in (75.0, 50.0, 25.0, 10.0) or pct < 20.0:
                                events.append({"pkt": pnum, "t": rel_sec, "cat": "combat", "title": f"Vida al {pct}% ({hp_val:,} HP)"})
            continue

        if ("MSG_MOVE" in op or "CMSG_MOVE" in op or "SMSG_MOVE" in op) and boss_anchor is not None:
            m_pl = player_pair_re.search(body)
            m_p = pos_re.search(body)
            if m_pl and m_p:
                p_hex = m_pl.group(1)
                p_int = int(p_hex, 16)
                if m_pl.group(2): player_names[p_int] = m_pl.group(2).strip()
                _add_3d_pt(f"plr:{p_hex}", player_names.get(p_int) or f"Player {p_hex[-6:]}", "player", rel_sec, float(m_p.group(1)), float(m_p.group(2)), float(m_p.group(3)))
            continue

        if not has_target:
            continue

        pkt_guids = {}
        for m_g in guid_pair_re.finditer(body):
            g_hex, e_id = m_g.group(1), int(m_g.group(2))
            if 0 < e_id <= 500000:
                guid_to_entry[g_hex] = e_id
                pkt_guids[g_hex] = e_id
                if e_id == target_e:
                    target_guids.add(g_hex)

        if has_wotlk_guid:
            for m_wg in re.finditer(rf"(0xF1[35]0(?:{target_hex6}|{target_hex_raw})[0-9A-Fa-f]{{6,8}})", body, re.IGNORECASE):
                g_w = m_wg.group(1)
                target_guids.add(g_w)
                guid_to_entry[g_w] = target_e
        if any(k in op for k in ("ATTACK_START", "AI_REACTION", "SPELL_START", "SPELL_GO", "MESSAGECHAT", "SMSG_CHAT")):
            in_combat = True
        if in_combat and ts_sec is not None:
            last_boss_ts = ts_sec
        for m_pl_in in player_pair_re.finditer(body):
            p_h = m_pl_in.group(1)
            p_i = int(p_h, 16)
            involved_players.add(p_i)
            if m_pl_in.group(2):
                player_names[p_i] = m_pl_in.group(2).strip()
        matched_guid = next((g for g in target_guids if g in body), None)
        if not matched_guid:
            m_direct = guid_entry_re.search(body)
            if not m_direct or int(m_direct.group(1)) != target_e:
                continue

        other_eids = sorted({eid for eid in pkt_guids.values() if eid != target_e})
        for oe in other_eids:
            _add_related(oe, "Helper / Linked")

        if "ATTACK_START" in op:
            events.append({"pkt": pnum, "t": rel_sec, "cat": "combat", "title": "Entra en combate / Ataca (SMSG_ATTACK_START)"})
        elif "ATTACK_STOP" in op:
            events.append({"pkt": pnum, "t": rel_sec, "cat": "combat", "title": "Sale de combate / Detiene ataque (SMSG_ATTACK_STOP)"})
        elif "AI_REACTION" in op:
            events.append({"pkt": pnum, "t": rel_sec, "cat": "combat", "title": "Reaccion de IA / Aggro (SMSG_AI_REACTION)"})
        elif "SPELL_START" in op or "SPELL_GO" in op or "SPELL_CHANNEL_START" in op:
            m_sp = spell_re.search(body)
            sp_id = int(m_sp.group(1)) if m_sp else 0
            kind_lbl = "Empieza a castear" if "SPELL_START" in op else ("Canaliza" if "CHANNEL" in op else "Lanza hechizo (GO)")
            rel_note = f" [con NPC #{other_eids[0]}]" if other_eids else ""
            events.append({"pkt": pnum, "t": rel_sec, "cat": "spell", "spell_id": sp_id, "title": f"{kind_lbl} Spell #{sp_id}{rel_note}", **_caster_fields(_find_caster(body))})
        elif "AURA_UPDATE" in op:
            m_sp = spell_re.search(body)
            sp_id = int(m_sp.group(1)) if m_sp else 0
            if sp_id > 0:
                events.append({"pkt": pnum, "t": rel_sec, "cat": "spell", "spell_id": sp_id, "title": f"Aura: Spell #{sp_id}", **_caster_fields(_find_caster(body, m_sp.end()))})
        elif "MONSTER_MOVE" in op or "SPLINE_MOVE" in op or "MOVE" in op:
            # The creature can also appear as the facing target of someone else's movement.
            m_mover = mover_re.search(body)
            if m_mover and m_mover.group(1) not in target_guids:
                continue
            all_pts = _in_travel_order(dest_re.finditer(body)) or list(pos_re.finditer(body))
            if all_pts:
                g_key = (m_mover.group(1) if m_mover else matched_guid) or f"entry_{target_e}"
                for m_pt in all_pts:
                    px_m, py_m, pz_m = float(m_pt.group(1)), float(m_pt.group(2)), float(m_pt.group(3))
                    _add_3d_pt(f"boss:{g_key}", f"[{target_e}] {npc_names.get(target_e) or 'Boss'}", "boss", rel_sec, px_m, py_m, pz_m)
                m_d = all_pts[-1]
                dx, dy, dz = float(m_d.group(1)), float(m_d.group(2)), float(m_d.group(3))
                dist_txt = ""
                if matched_guid and matched_guid in last_pos:
                    ox, oy, oz = last_pos[matched_guid]
                    dist_txt = f" ({((dx-ox)**2+(dy-oy)**2+(dz-oz)**2)**0.5:.1f}m)"
                    last_pos[matched_guid] = (dx, dy, dz)
                act = "Salta / Dash" if ("Jump" in body or "JUMP" in op) else "Se mueve"
                events.append({"pkt": pnum, "t": rel_sec, "cat": "move", "title": f"{act}{dist_txt} -> ({dx:.1f}, {dy:.1f}, {dz:.1f})"})
        elif "MESSAGECHAT" in op or "SMSG_CHAT" in op:
            m_t = text_re.search(body)
            if m_t:
                events.append({"pkt": pnum, "t": rel_sec, "cat": "text", "title": f'Dice: "{m_t.group(1).strip()}"'})
        elif "EMOTE" in op or "PLAY_SOUND" in op:
            m_em = emote_re.search(body)
            events.append({"pkt": pnum, "t": rel_sec, "cat": "text", "title": f"{'Emote' if 'EMOTE' in op else 'Sonido'} #{m_em.group(1) if m_em else '?'}"})

    spell_ids = sorted({ev["spell_id"] for ev in events if ev.get("spell_id")})
    missing_sp = [sid for sid in spell_ids if sid not in cached_spells]
    missing_rel = [eid for eid, info in related_npcs.items() if not info.get("name")]
    if not npc_names.get(target_e) and target_e not in missing_rel:
        missing_rel.insert(0, target_e)
    # The page asks for the missing names afterwards, so a slow lookup never delays the timeline.
    missing_names = {"spells": missing_sp[:150], "npcs": missing_rel[:150]}
    # Names can appear after the first packets of a player, so its labels are set at the end.
    for t_key, track in tracks_3d.items():
        if track["role"] == "player":
            track["label"] = _player_label(t_key.split(":", 1)[1])
    for ev in events:
        if "caster_guid" in ev:
            ev["caster_label"] = _player_label(ev.pop("caster_guid"))
        sid, reid = ev.get("spell_id"), ev.get("rel_entry")
        if cached_spells.get(sid):
            ev["title"] = ev["title"].replace(f"Spell #{sid}", f"{cached_spells[sid]} (#{sid})")
        if npc_names.get(reid):
            ev["title"] = ev["title"].replace(f"NPC #{reid}", f"{npc_names[reid]} (#{reid})")

    rel_list = sorted(related_npcs.values(), key=lambda x: (0 if x["role"] == "Summoned / Add" else 1, -x["count"]))
    boss_times = [ev["t"] for ev in events if ev.get("cat") in ("combat", "spell", "move")] or [p[0] for v in tracks_3d.values() if v["role"] == "boss" for p in v["pts"]]
    if boss_times:
        boss_times.sort()
        # Focus on the last encounter in the capture (e.g. kill pull after wipes)
        end_t = boss_times[-1]
        start_t = end_t - 180.0
        for v in tracks_3d.values():
            scoped = [p for p in v["pts"] if start_t <= p[0] <= end_t + 15.0]
            if scoped:
                v["pts"] = scoped
    for v in tracks_3d.values():
        v["pts"] = v["pts"][-450:]
    for _tr_v in tracks_3d.values():
        if not _tr_v.get("display_id"):
            _m_eid2 = re.match(r"^\[(\d+)\]", _tr_v.get("label") or "")
            if _m_eid2:
                _tr_v["display_id"] = ct_display_ids.get(int(_m_eid2.group(1)), 0)
            elif _tr_v.get("role") == "boss":
                _tr_v["display_id"] = ct_display_ids.get(target_e, 0)
        if not _tr_v.get("display_id") and _tr_v.get("role") in ("boss", "add"):
            try:
                from wowee_npc_portrait import find_display_id_from_wcrt, find_display_id_by_name
                _hint_e = "classic" if exp == "V1" else ("tbc" if exp == "V2" else "wotlk")
                _m_eid3 = re.match(r"^\[(\d+)\]", _tr_v.get("label") or "")
                _ent_lookup = int(_m_eid3.group(1)) if _m_eid3 else (target_e if _tr_v.get("role") == "boss" else 0)
                _by_wcrt = find_display_id_from_wcrt(_ent_lookup, _hint_e) if _ent_lookup > 0 else 0
                if _by_wcrt > 0:
                    _tr_v["display_id"] = _by_wcrt
                    continue
                _clean_nm = re.sub(r"^\[\d+\]\s*", "", _tr_v.get("label") or "")
                _hint_e = "classic" if exp == "V1" else ("tbc" if exp == "V2" else "wotlk")
                _by_nm = find_display_id_by_name(_clean_nm, _hint_e)
                if _by_nm > 0:
                    _tr_v["display_id"] = _by_nm
            except Exception:
                pass
    if ct_display_ids:
        _w_ctconn = None
        try:
            _w_ctconn = get_db()
            _ensure_entity_displays_table(_w_ctconn)
            _w_ctconn.executemany("INSERT OR REPLACE INTO entity_displays (entry, display_id) VALUES (?, ?)", list(ct_display_ids.items()))
            _w_ctconn.commit()
        except Exception:
            pass
        finally:
            if _w_ctconn:
                _w_ctconn.close()
    tracks_list = sorted(
        [v for v in tracks_3d.values() if len(v["pts"]) >= 1],
        key=lambda t: 0 if t["role"] == "boss" else (1 if t["role"] == "add" else 2)
    )
    eff_map = boss_map_id if boss_map_id is not None else (current_map_id if current_map_id is not None else _fallback_map_id(int(file_id)))
    dbg_info = {
        "file_id": int(file_id),
        "entry": target_e,
        "expansion": exp,
        "boss_map_id": boss_map_id,
        "current_map_id": current_map_id,
        "effective_map_id": eff_map,
        "pkts_scanned": pkts_scanned,
        "target_hits": target_hits,
        "target_guids": sorted(target_guids)[:10],
        "boss_anchor": boss_anchor,
        "tracks_summary": [{"role": t["role"], "label": t["label"], "pts": len(t["pts"]), "p0": t["pts"][0] if t["pts"] else None} for t in tracks_list[:15]],
    }
    res_obj = {"entry": target_e, "name": npc_names.get(target_e, ""), "expansion": exp, "map_id": eff_map, "missing_names": missing_names, "related": rel_list, "events": _limit_per_category(events, 650), "tracks_3d": ([t for t in tracks_list if t["role"] == "boss"] + [t for t in tracks_list if t["role"] == "add"][:20] + [t for t in tracks_list if t["role"] == "player"][:25]), "debug": dbg_info}
    if len(_CT_TIMELINE_CACHE) > 24:
        _CT_TIMELINE_CACHE.clear()
    _CT_TIMELINE_CACHE[cache_k] = res_obj
    return res_obj


@router.get("/api/wmo-room")
def get_wmo_room(map_id: int = Query(...), x: float = Query(...), y: float = Query(...), z: float = Query(...), expansion: str = Query("V3"), debug: int = Query(0)):
    from wmo_room_loader import load_wmo_room_mesh, WOWEE_DATA_ROOT
    exp_u = (expansion or "V3").upper()
    hint = "classic" if exp_u == "V1" else ("tbc" if exp_u == "V2" else "wotlk")
    res = load_wmo_room_mesh(map_id=int(map_id), wx=float(x), wy=float(y), wz=float(z), exp_hint=hint)
    safe_root = WOWEE_DATA_ROOT.replace(os.path.expanduser("~"), "~")
    res["debug"] = {"wowee_root": safe_root, "query": {"map_id": map_id, "x": x, "y": y, "z": z, "hint": hint}, "ok": res.get("ok"), "reason": res.get("reason"), "wmo": res.get("wmo"), "groups": res.get("groups"), "verts": len(res.get("verts") or []), "edges": len(res.get("edges") or [])}
    if debug:
        print(f"[3D-DEBUG /api/wmo-room] {res['debug']}", flush=True)
    return res


@router.get("/api/wowee-worldmap-meta")
def api_wowee_worldmap_meta(map_id: int = Query(...), expansion: str = Query("V3")):
    from wowee_worldmap_loader import get_wowee_worldmap_meta
    exp_u = (expansion or "V3").upper()
    hint = "classic" if exp_u == "V1" else ("tbc" if exp_u == "V2" else "wotlk")
    return get_wowee_worldmap_meta(int(map_id), hint)

@router.get("/api/wowee-worldmap-img")
def api_wowee_worldmap_img(map_id: int = Query(...), expansion: str = Query("V3"), area_name: str = Query("")):
    from fastapi.responses import Response
    from wowee_worldmap_loader import get_wowee_worldmap_png
    exp_u = (expansion or "V3").upper()
    hint = "classic" if exp_u == "V1" else ("tbc" if exp_u == "V2" else "wotlk")
    png = get_wowee_worldmap_png(int(map_id), hint, area_name or None)
    if not png:
        raise HTTPException(404, "WorldMap BLP tiles not found in Wowee/Data")
    return Response(content=png, media_type="image/png", headers={"Cache-Control": "public, max-age=86400"})


@router.get("/api/wowee-npc-portrait")
def api_wowee_npc_portrait(display_id: int = Query(...), expansion: str = Query("V3")):
    from fastapi.responses import Response
    from wowee_npc_portrait import render_npc_portrait_png
    exp_u = (expansion or "V3").upper()
    hint = "classic" if exp_u == "V1" else ("tbc" if exp_u == "V2" else "wotlk")
    png = render_npc_portrait_png(int(display_id), hint, size=320)
    if not png:
        raise HTTPException(404, "NPC portrait not found in Wowee/Data")
    return Response(content=png, media_type="image/png", headers={"Cache-Control": "public, max-age=86400"})


@router.get("/api/wmo-texture")
def api_wmo_texture(path: str = Query(...), expansion: str = Query("V3")):
    from fastapi.responses import Response
    from wmo_room_loader import get_wmo_texture_png
    exp_u = (expansion or "V3").upper()
    hint = "classic" if exp_u == "V1" else ("tbc" if exp_u == "V2" else "wotlk")
    png = get_wmo_texture_png(path, hint)
    if not png:
        raise HTTPException(404, "WMO texture not found in Wowee/Data")
    return Response(content=png, media_type="image/png", headers={"Cache-Control": "public, max-age=86400"})


@router.get("/api/db-status")
def api_db_status():
    from database import DB_OPTIMIZATION_STATE
    return DB_OPTIMIZATION_STATE


@router.get("/api/wowee-npc-mesh")
def api_wowee_npc_mesh(display_id: int = Query(...), expansion: str = Query("V3")):
    from wowee_npc_portrait import get_npc_m2_mesh
    exp_u = (expansion or "V3").upper()
    hint = "classic" if exp_u == "V1" else ("tbc" if exp_u == "V2" else "wotlk")
    return get_npc_m2_mesh(int(display_id), hint)


@router.get("/stats")
@router.get("/tools")
@router.get("/duplicates")
@router.get("/junk")
@router.get("/analyze")
@router.get("/audit")
@router.get("/import")
@router.get("/programs")
@router.get("/config")
@router.get("/notifications")
@router.get("/github")
@router.get("/map")
@router.get("/world-db")
@router.get("/timeline")
@router.get("/waypoints")
def clean_tool_pages():
    from fastapi.responses import FileResponse
    return FileResponse("search.html")
