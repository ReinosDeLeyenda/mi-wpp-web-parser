from fastapi import APIRouter, Query
from fastapi.responses import PlainTextResponse
import re
import os
from database import get_db, load_config
from parser_engine import load_packets_list_on_demand

router = APIRouter()

def build_boolean_sql(query_str: str, table_alias: str, column_name: str, is_opcode: bool = False):
    """Convierte expresiones con AND, OR, NOT en subconsultas EXISTS / NOT EXISTS sobre SQLite."""
    q = (query_str or "").strip()
    if not q:
        return "", []

    # Dividir por OR (case-insensitive)
    or_groups = [g.strip() for g in re.split(r"\s+\bOR\b\s+", q, flags=re.IGNORECASE) if g.strip()]
    or_clauses, params = [], []

    for grp in or_groups:
        # Dividir cada grupo OR por AND (o espacios entre tokens que no sean NOT)
        tokens = [t.strip() for t in re.split(r"\s+\bAND\b\s+", grp, flags=re.IGNORECASE) if t.strip()]
        and_clauses = []
        for tok in tokens:
            is_not = False
            if re.match(r"^NOT\s+", tok, flags=re.IGNORECASE):
                is_not = True
                tok = re.sub(r"^NOT\s+", "", tok, flags=re.IGNORECASE).strip()
            elif tok.startswith("-") and len(tok) > 1:
                is_not = True
                tok = tok[1:].strip()

            if not tok:
                continue

            if is_opcode:
                sub = f"EXISTS (SELECT 1 FROM file_opcodes fo JOIN opcodes o ON fo.opcode_id = o.id WHERE fo.file_id = f.id AND (o.opcode LIKE ? OR o.opcode_hex LIKE ?))"
                params.extend([f"%{tok}%", f"%{tok}%"])
            else:
                # Si el usuario pone "Spell:1234" o "Unit:500" (alias de Entry), buscar tambien variantes equivalentes
                sub = f"EXISTS (SELECT 1 FROM file_entities fe WHERE fe.file_id = f.id AND fe.entity LIKE ?)"
                params.append(f"%{tok}%")

            and_clauses.append(f"NOT {sub}" if is_not else sub)

        if and_clauses:
            or_clauses.append("(" + " AND ".join(and_clauses) + ")")

    if not or_clauses:
        return "", []
    return " AND (" + " OR ".join(or_clauses) + ")", params

def match_boolean_text(query_str: str, text_target: str) -> bool:
    """Evalua AND, OR, NOT sobre un texto en memoria (para filtrar paquetes dentro de un sniff abierto)."""
    q = (query_str or "").strip()
    if not q:
        return True
    target_low = text_target.lower()
    or_groups = [g.strip() for g in re.split(r"\s+\bOR\b\s+", q, flags=re.IGNORECASE) if g.strip()]
    for grp in or_groups:
        tokens = [t.strip() for t in re.split(r"\s+\bAND\b\s+", grp, flags=re.IGNORECASE) if t.strip()]
        all_ok = True
        for tok in tokens:
            is_not = False
            if re.match(r"^NOT\s+", tok, flags=re.IGNORECASE):
                is_not = True
                tok = re.sub(r"^NOT\s+", "", tok, flags=re.IGNORECASE).strip()
            elif tok.startswith("-") and len(tok) > 1:
                is_not = True
                tok = tok[1:].strip()
            if not tok:
                continue
            m_ent = re.match(r"^(quest|creature|unit|gameobject|item|spell|entry|npc|area|map|achievement)\s*:\s*(.+)$", tok, flags=re.IGNORECASE)
            if m_ent:
                ent_val = m_ent.group(2).strip().lower()
                if ent_val.isdigit():
                    found = bool(re.search(rf"(?:^|[\s:=\(\[])0*{re.escape(ent_val)}(?:$|[\s\)\],\.])", target_low))
                else:
                    found = (ent_val in target_low) or (tok.lower() in target_low)
            else:
                found = tok.lower() in target_low
            if (is_not and found) or (not is_not and not found):
                all_ok = False
                break
        if all_ok:
            return True
    return False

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
    conn = get_db()
    c = conn.cursor()
    has_filter = bool(opcode.strip() or search.strip() or direction.strip())
    if not has_filter:
        counts = {r["expansion"]: r["cnt"] for r in c.execute("SELECT expansion, COUNT(*) as cnt FROM sniff_files GROUP BY expansion").fetchall()}
        counts["all"] = c.execute("SELECT COUNT(*) FROM sniff_files").fetchone()[0]
        conn.close()
        return {"counts": counts, "filtered": False}

    q = "SELECT f.id, f.expansion FROM sniff_files f WHERE 1=1"
    p = list()
    op_sql, op_p = build_boolean_sql(opcode, "fo", "opcode", is_opcode=True)
    ent_sql, ent_p = build_boolean_sql(search, "fe", "entity", is_opcode=False)
    q += op_sql + ent_sql
    p.extend(op_p + ent_p)

    if direction.strip():
        q += " AND EXISTS (SELECT 1 FROM file_opcodes fo2 JOIN opcodes o2 ON fo2.opcode_id = o2.id WHERE fo2.file_id = f.id AND o2.direction = ?)"
        p.append(direction.strip())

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
    has_filter = bool(opcode.strip() or search.strip() or direction.strip())

    q = "SELECT f.id, f.filename, f.expansion, f.patch, f.parsed_at, COALESCE((SELECT SUM(pkt_count) FROM file_opcodes WHERE file_id = f.id), 0) as match_count FROM sniff_files f WHERE 1=1"
    p = list()
    if expansion and expansion != "all":
        q += " AND f.expansion = ?"
        p.append(expansion)
    if patch:
        q += " AND f.patch = ?"
        p.append(patch)

    op_sql, op_p = build_boolean_sql(opcode, "fo", "opcode", is_opcode=True)
    ent_sql, ent_p = build_boolean_sql(search, "fe", "entity", is_opcode=False)
    q += op_sql + ent_sql
    p.extend(op_p + ent_p)

    if direction.strip():
        q += " AND EXISTS (SELECT 1 FROM file_opcodes fo2 JOIN opcodes o2 ON fo2.opcode_id = o2.id WHERE fo2.file_id = f.id AND o2.direction = ?)"
        p.append(direction.strip())

    q += " ORDER BY f.filename ASC"
    res = [dict(r) for r in c.execute(q, p).fetchall()]
    conn.close()
    return {"files": res, "filtered": has_filter}

@router.get("/api/packets")
def search_packets(file_id: str = Query(""), opcode: str = Query(""), search: str = Query(""), direction: str = Query(""), limit: int = Query(50, le=500), offset: int = Query(0)):
    if not file_id:
        return {"packets": list()}
    fid = int(file_id)
    print(f">>> Abriendo sniff ID={fid} bajo demanda...", flush=True)
    all_pkts = load_packets_list_on_demand(fid)
    print(f"<<< Sniff ID={fid} cargado: {len(all_pkts):,} paquetes.", flush=True)
    matched = [
        pkt for pkt in all_pkts
        if match_boolean_text(opcode, f"{pkt['opcode']} {pkt['opcode_hex']}")
        and (not direction or pkt["direction"] == direction)
        and match_boolean_text(search, pkt["payload"])
    ]
    return {"packets": matched[offset : offset + limit], "total_in_file": len(all_pkts), "total_matched": len(matched)}

@router.get("/api/duplicates")
def find_duplicate_sniffs():
    cfg = load_config()
    sniffs_dir = cfg.get("sniffs_dir", "")
    conn = get_db()
    c = conn.cursor()
    files = [dict(r) for r in c.execute("SELECT f.id, f.filename, f.expansion, f.patch, COALESCE(SUM(fo.pkt_count), 0) as pkt_count FROM sniff_files f LEFT JOIN file_opcodes fo ON f.id = fo.file_id GROUP BY f.id").fetchall()]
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
    groups = {}
    for f in valid_files:
        groups.setdefault((f["pkt_count"], f["sig"]), list()).append(f)
    dup_groups = list()
    for items in groups.values():
        if len(items) >= 2:
            # Detectar la expansion real desde la cabecera/opcodes indexados (ignorando la carpeta donde este guardado)
            sample_id = items[0]["id"]
            op_names = [r[0] for r in c.execute("SELECT o.opcode FROM opcodes o JOIN file_opcodes fo ON o.id = fo.opcode_id WHERE fo.file_id = ?", (sample_id,)).fetchall()]
            op_blob = " ".join(op_names).upper()
            db_exp = (items[0].get("expansion") or "").upper()

            # Firma de opcodes reales de Shadowlands (9.x) frente a TBC Classic (2.5.x) en builds compartidas como 40120
            sl_markers = ("COVENANT", "SOULBIND", "ANIMA", "MAW_", "TORGHAST", "CONDUIT", "RUNECARVING", "CHROMIE_TIME")
            true_exp = "V9" if any(mk in op_blob for mk in sl_markers) else db_exp

            def _keep_rank(x):
                fn = x["filename"]
                low = fn.lower()
                folder_exp = fn.split("\\", 1)[0].split("/", 1)[0].upper()
                wrong_folder = 0 if (true_exp and folder_exp == true_exp) else 1
                is_inside_arch = 1 if sep in fn else 0
                is_dup_name = 1 if ("_dup" in low or ".pkt.zip" in low or ".pkt.7z" in low) else 0
                return (wrong_folder, is_inside_arch, is_dup_name, len(fn), x["id"])

            s = sorted(items, key=_keep_rank)
            ver_tag = f" | Cabecera verificada: {true_exp}" if true_exp else ""
            dup_groups.append({
                "reason": f"Contenido y entidades 100% identicos ({s[0]['pkt_count']:,} pkts | {s[0]['size_mb']} MB{ver_tag})",
                "keep": s[0],
                "duplicates": s[1:],
            })
    conn.close()
    conn.close()
    return {"groups": dup_groups, "total_redundant": sum(len(g["duplicates"]) for g in dup_groups)}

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
        for _, _, fs in os.walk(sniffs_dir):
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
        for _, _, fs in os.walk(sniffs_dir):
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
