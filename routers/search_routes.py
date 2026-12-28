from collections import Counter, defaultdict
from functools import lru_cache
from contextlib import closing
import hashlib
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query
from paths import within_root
from fastapi.responses import PlainTextResponse
import re
import os
from database import get_db, load_config
from parser_engine import SQLITE_EXTS, _has_sidecars, _same_source, iter_packets_on_demand

router = APIRouter()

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
    total = matched = 0
    if file_id:
        for pkt in iter_packets_on_demand(int(file_id)):
            total += 1
            if ((not direction or pkt["direction"] == direction)
                    and match_boolean_text(opcode, f"{pkt['opcode']} {pkt['opcode_hex']}")
                    and match_boolean_text(search, pkt["payload"])):
                if offset <= matched < offset + limit:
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


@router.get("/api/stats")
def get_global_stats():
    cfg = load_config()
    sniffs_dir = cfg.get("sniffs_dir", "")
    conn = get_db()
    c = conn.cursor()
    parsed_files = c.execute("SELECT COUNT(*) FROM sniff_files").fetchone()[0]
    row_st = c.execute("""
        SELECT
            SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as err_files,
            COALESCE(SUM(parsed_ok), 0) as ok_pkts,
            COALESCE(SUM(parsed_err), 0) as err_pkts,
            COALESCE(SUM(skipped), 0) as skip_pkts,
            COALESCE(SUM(no_struct), 0) as nostruct_pkts,
            COALESCE(SUM(total_wpp), 0) as tot_wpp
        FROM parse_stats
    """).fetchone()
    errors_list = [dict(r) for r in c.execute("SELECT filename, error_msg, updated_at FROM parse_stats WHERE status = 'error' ORDER BY updated_at DESC LIMIT 200").fetchall()]
    imperfect_list = [dict(r) for r in c.execute("""
        SELECT filename, parsed_ok, parsed_err, skipped, no_struct, total_wpp
        FROM parse_stats
        WHERE status = 'ok' AND (parsed_err > 0 OR no_struct > 0)
        ORDER BY (parsed_err + no_struct) DESC LIMIT 200
    """).fetchall()]
    conn.close()

    total_disk = 0
    if sniffs_dir and os.path.isdir(sniffs_dir):
        from parsers.archives import SNIFF_EXTS, ARCHIVE_EXTS
        for _, dirs, fs in os.walk(sniffs_dir):
            dirs[:] = [d for d in dirs if d.lower() != ".wpp-quarantine"]
            for fn in fs:
                if fn.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                    total_disk += 1

    tot_wpp = row_st["tot_wpp"] or 0
    ok_pkts = row_st["ok_pkts"] or 0
    err_pkts = row_st["err_pkts"] or 0
    skip_pkts = row_st["skip_pkts"] or 0
    nostruct_pkts = row_st["nostruct_pkts"] or 0

    def pct(v): return round((v / tot_wpp) * 100, 3) if tot_wpp > 0 else 0.0

    return {
        "total_disk_files": total_disk,
        "parsed_files": parsed_files,
        "error_files": row_st["err_files"] or 0,
        "packets": {
            "total": tot_wpp,
            "ok": ok_pkts, "ok_pct": pct(ok_pkts),
            "err": err_pkts, "err_pct": pct(err_pkts),
            "skipped": skip_pkts, "skipped_pct": pct(skip_pkts),
            "no_struct": nostruct_pkts, "no_struct_pct": pct(nostruct_pkts)
        },
        "recent_errors": errors_list,
        "imperfect_files": imperfect_list
    }

@router.get("/api/export-unparsed")
def export_unparsed_opcodes():
    cfg = load_config()
    sniffs_dir = cfg.get("sniffs_dir", "")
    conn = get_db()
    c = conn.cursor()

    parsed_files = c.execute("SELECT COUNT(*) FROM sniff_files").fetchone()[0]
    row_st = c.execute("""
        SELECT
            SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as err_files,
            COALESCE(SUM(parsed_ok), 0) as ok_pkts,
            COALESCE(SUM(parsed_err), 0) as err_pkts,
            COALESCE(SUM(skipped), 0) as skip_pkts,
            COALESCE(SUM(no_struct), 0) as nostruct_pkts,
            COALESCE(SUM(total_wpp), 0) as tot_wpp
        FROM parse_stats
    """).fetchone()

    failed_files = c.execute("""
        SELECT filename, error_msg, updated_at
        FROM parse_stats
        WHERE status = 'error'
        ORDER BY filename ASC
    """).fetchall()

    rows = c.execute("""
        SELECT
            o.direction,
            o.opcode,
            o.opcode_hex,
            SUM(fo.pkt_count) as total_pkts,
            COUNT(DISTINCT f.id) as file_count,
            GROUP_CONCAT(DISTINCT f.expansion || CASE WHEN f.patch != '' THEN '(' || f.patch || ')' ELSE '' END) as versions
        FROM opcodes o
        JOIN file_opcodes fo ON o.id = fo.opcode_id
        JOIN sniff_files f ON fo.file_id = f.id
        WHERE o.opcode = 'UNKNOWN' OR o.opcode LIKE '%NotParsed%' OR o.opcode LIKE '%UNKNOWN%'
        GROUP BY o.direction, o.opcode, o.opcode_hex
        ORDER BY total_pkts DESC, o.opcode_hex ASC
    """).fetchall()

    total_disk = 0
    if sniffs_dir and os.path.isdir(sniffs_dir):
        from parsers.archives import SNIFF_EXTS, ARCHIVE_EXTS
        for _, dirs, fs in os.walk(sniffs_dir):
            dirs[:] = [d for d in dirs if d.lower() != ".wpp-quarantine"]
            for fn in fs:
                if fn.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS) and "wowsql" not in fn.lower():
                    total_disk += 1

    tot_wpp = row_st["tot_wpp"] or 0
    ok_pkts = row_st["ok_pkts"] or 0
    err_pkts = row_st["err_pkts"] or 0
    skip_pkts = row_st["skip_pkts"] or 0
    nostruct_pkts = row_st["nostruct_pkts"] or 0
    def pct(v): return round((v / tot_wpp) * 100, 3) if tot_wpp > 0 else 0.0

    lines = [
        "===============================================================================================",
        "  INFORME GLOBAL DE PARSEO Y OPCODES NO SOPORTADOS (WPP Sniff Explorer)",
        "===============================================================================================",
        f"Sniffs en Disco: {total_disk:,} | Parseados OK: {parsed_files:,} | Con Errores: {len(failed_files):,}",
        "",
        f"Desglose de Paquetes Procesados por WPP (Total: {tot_wpp:,})",
        f"  - Correctos:           {ok_pkts:>14,} ({pct(ok_pkts):.3f}%)",
        f"  - Con errores:         {err_pkts:>14,} ({pct(err_pkts):.3f}%)",
        f"  - Ignorados (Skipped): {skip_pkts:>14,} ({pct(skip_pkts):.3f}%)",
        f"  - Sin estructura:      {nostruct_pkts:>14,} ({pct(nostruct_pkts):.3f}%)",
        "===============================================================================================",
        "",
        f"=== 1. SNIFFS QUE HAN FALLADO DEL TODO ({len(failed_files)}) ===",
        "-" * 95
    ]

    if not failed_files:
        lines.append("Ningun archivo ha fallado por completo.")
    else:
        unsupported_by_build = {}
        other_errors = []
        for ff in failed_files:
            if "Build NO Soportada." in (ff["error_msg"] or ""):
                m_b = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", ff["filename"])
                b_key = m_b.group(1) if m_b else "Desconocida"
                unsupported_by_build.setdefault(b_key, []).append(ff["filename"])
            else:
                other_errors.append(ff)

        if unsupported_by_build:
            lines.append(f"[WARNING] Builds NO Soportadas ({sum(len(v) for v in unsupported_by_build.values())} archivos en {len(unsupported_by_build)} builds):")
            for b_key in sorted(unsupported_by_build.keys(), key=lambda x: int(x) if x.isdigit() else 999999):
                flist = unsupported_by_build[b_key]
                lines.append(f"  * Build {b_key} ({len(flist)} archivos):")
                for sample_f in flist[:3]:
                    lines.append(f"      - {sample_f}")
                if len(flist) > 3:
                    lines.append(f"      ... y {len(flist) - 3} mas.")
            lines.append("")

        for ff in other_errors:
            lines.append(f"[ERROR] {ff['filename']}")
            lines.append(f"        Motivo: {ff['error_msg']}")

    lines.extend([
        "",
        "===============================================================================================",
        f"=== 2. LISTA DE OPCODES NO PARSEADOS / SIN ESTRUCTURA ({len(rows)} unicos) ===",
        "# Formato: Direccion | Opcode Hex | Nombre | Paquetes | Archivos | Expansiones(Parches)",
        "-" * 95
    ])

    for r in rows:
        dir_short = "SMSG" if r["direction"] == "ServerToClient" else "CMSG"
        lines.append(
            f"{dir_short:<6} | {r['opcode_hex']:<8} | {r['opcode']:<28} | {r['total_pkts']:>9,} pkts | {r['file_count']:>4} sniffs | {r['versions']}"
        )
        top_files = c.execute("""
            SELECT f.filename, SUM(fo.pkt_count) as cnt
            FROM opcodes o
            JOIN file_opcodes fo ON o.id = fo.opcode_id
            JOIN sniff_files f ON fo.file_id = f.id
            WHERE o.direction = ? AND o.opcode = ? AND o.opcode_hex = ?
            GROUP BY f.id
            ORDER BY cnt DESC, f.filename ASC
            LIMIT 5
        """, (r["direction"], r["opcode"], r["opcode_hex"])).fetchall()

        for tf in top_files:
            lines.append(f"    -> {tf['filename']} ({tf['cnt']:,} pkts)")
        lines.append("")

    conn.close()
    content = "\n".join(lines) + "\n"
    return PlainTextResponse(
        content=content,
        headers={"Content-Disposition": "attachment; filename=unparsed_opcodes.txt"}
    )
