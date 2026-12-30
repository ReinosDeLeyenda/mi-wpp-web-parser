from routers.library import library_change, library_busy
import json
import logging
import time
import psutil
from contextlib import closing
from functools import lru_cache
from fastapi import HTTPException, Request
from paths import within_root
import re
from routers.ram_utils import save_ram_samples
import statistics
import os, shutil, asyncio, threading
from fastapi import APIRouter
from database import get_db, load_config
from parser_engine import SNIFF_EXTS, ARCHIVE_EXTS
from routers.ram_utils import get_process_ram_gb, record_and_summarize_ram, clear_ram_history, cleanup_orphan_temps
from routers.junk_cleaner import junk_router, is_non_sniff_junk, quarantine, CLEANUP_LOCK
from routers.corrupt_repair import repair_router

telemetry_router = APIRouter()
telemetry_router.include_router(junk_router)
telemetry_router.include_router(repair_router)

ACTIVE_BATCH_FILES = set()
ACTIVE_BATCH_LOCK = threading.Lock()
SHUTDOWN_FLAG = {"requested": False}

from fastapi import APIRouter
html_report_router = APIRouter()

@html_report_router.get("/api/export-stats-html")
def export_all_stats_html():
    from fastapi.responses import HTMLResponse
    from datetime import datetime
    import html as html_lib

    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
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

    failed_rows = c.execute("""
        SELECT filename, error_msg, updated_at
        FROM parse_stats
        WHERE status = 'error'
        ORDER BY updated_at DESC, filename ASC
    """).fetchall()

    imperfect_rows = c.execute("""
        SELECT filename, parsed_ok, parsed_err, skipped, no_struct, total_wpp
        FROM parse_stats
        WHERE status != 'error' AND (parsed_err > 0 OR skipped > 0 OR no_struct > 0)
        ORDER BY (parsed_err + no_struct + skipped) DESC
        LIMIT 500
    """).fetchall()

    all_ps = c.execute("SELECT filename, parsed_ok, parsed_err, skipped, no_struct FROM parse_stats").fetchall()
    conn.close()

    # Agrupar estadisticas por Build
    builds_map = {}
    for r in all_ps:
        fn = str(r["filename"] or "")
        m = re.search(r"(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)", fn)
        b = m.group(1) if m else "Desconocida"
        if b not in builds_map:
            builds_map[b] = {"build": b, "sniffs": 0, "ok": 0, "skipped": 0, "errors": 0, "no_struct": 0}
        e = builds_map[b]
        e["sniffs"] += 1
        e["ok"] += int(r["parsed_ok"] or 0)
        e["skipped"] += int(r["skipped"] or 0)
        e["errors"] += int(r["parsed_err"] or 0)
        e["no_struct"] += int(r["no_struct"] or 0)

    builds_list = sorted(builds_map.values(), key=lambda x: (x["errors"] + x["skipped"] + x["no_struct"], x["sniffs"]), reverse=True)

    tot_wpp = row_st["tot_wpp"] or 0
    ok_pkts = row_st["ok_pkts"] or 0
    err_pkts = row_st["err_pkts"] or 0
    skip_pkts = row_st["skip_pkts"] or 0
    nostruct_pkts = row_st["nostruct_pkts"] or 0
    def pct(v): return round((v / tot_wpp) * 100, 3) if tot_wpp > 0 else 0.0

    builds_tr = "".join(
        f"<tr><td>{html_lib.escape(b['build'])}</td><td>{b['sniffs']:,}</td><td>{b['ok']:,}</td>"
        f"<td class='warn'>{b['skipped']:,}</td><td class='err'>{b['errors']:,}</td><td class='purp'>{b['no_struct']:,}</td></tr>"
        for b in builds_list
    )

    imp_tr = "".join(
        f"<tr><td>{html_lib.escape(str(r['filename']))}</td><td>{int(r['parsed_ok'] or 0):,}</td>"
        f"<td class='err'>{int(r['parsed_err'] or 0):,}</td><td class='warn'>{int(r['skipped'] or 0):,}</td>"
        f"<td class='purp'>{int(r['no_struct'] or 0):,}</td></tr>"
        for r in imperfect_rows
    )

    err_tr = "".join(
        f"<tr><td>{html_lib.escape(str(r['filename']))}</td><td class='err'>{html_lib.escape(str(r['error_msg'] or 'Error'))}</td></tr>"
        for r in failed_rows
    )

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    doc = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Informe de Estadisticas WPP - {now_str}</title>
<style>
  body {{ background:#0d1117; color:#e6edf3; font-family:system-ui,-apple-system,sans-serif; margin:24px; }}
  h1, h2 {{ color:#58a6ff; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:12px; margin-bottom:20px; }}
  .card {{ background:#161b22; border:1px solid #30363d; border-radius:8px; padding:14px; }}
  .card span {{ color:#8b949e; font-size:12px; display:block; }}
  .card strong {{ font-size:20px; }}
  table {{ width:100%; border-collapse:collapse; background:#161b22; border:1px solid #30363d; margin-bottom:24px; font-size:12.5px; }}
  th, td {{ padding:8px 10px; border-bottom:1px solid #21262d; text-align:left; }}
  th {{ background:#0d1117; color:#8b949e; position:sticky; top:0; }}
  .ok {{ color:#3fb950; }} .err {{ color:#f85149; }} .warn {{ color:#d29922; }} .purp {{ color:#a371f7; }}
</style>
</head>
<body>
  <h1>Informe Global de Sniffs WoW ({now_str})</h1>
  <div class="grid">
    <div class="card"><span>Sniffs Indexados</span><strong class="ok">{parsed_files:,}</strong></div>
    <div class="card"><span>Total Paquetes Procesados</span><strong>{tot_wpp:,}</strong></div>
    <div class="card"><span>Paquetes Validos (OK)</span><strong class="ok">{ok_pkts:,} ({pct(ok_pkts)}%)</strong></div>
    <div class="card"><span>Con Errores</span><strong class="err">{err_pkts:,} ({pct(err_pkts)}%)</strong></div>
    <div class="card"><span>Ignorados (Skipped)</span><strong class="warn">{skip_pkts:,} ({pct(skip_pkts)}%)</strong></div>
    <div class="card"><span>Sin Estructura</span><strong class="purp">{nostruct_pkts:,} ({pct(nostruct_pkts)}%)</strong></div>
  </div>

  <h2>Estadisticas por Build ({len(builds_list)} builds)</h2>
  <table>
    <thead><tr><th>Build</th><th>Sniffs</th><th>OK</th><th>Skipped</th><th>Errores</th><th>Sin Estructura</th></tr></thead>
    <tbody>{builds_tr}</tbody>
  </table>

  <h2>Top Sniffs con Paquetes Erroneos o Sin Estructura ({len(imperfect_rows)})</h2>
  <table>
    <thead><tr><th>Archivo</th><th>OK</th><th>Errores</th><th>Skipped</th><th>Sin Estructura</th></tr></thead>
    <tbody>{imp_tr}</tbody>
  </table>

  <h2>Archivos con Error ({len(failed_rows)})</h2>
  <table>
    <thead><tr><th>Archivo</th><th>Detalle del Error</th></tr></thead>
    <tbody>{err_tr}</tbody>
  </table>
  <style>
    th {{ cursor: pointer; user-select: none; position: relative; padding-right: 20px; }}
    th:hover {{ background: #1f2937; color: #58a6ff; }}
    th .sort-ind {{ position: absolute; right: 6px; opacity: 0.45; font-size: 11px; }}
    th.sorted-asc .sort-ind, th.sorted-desc .sort-ind {{ opacity: 1; color: #58a6ff; }}
  </style>
  <script>
  document.addEventListener('DOMContentLoaded', () => {{
    const parseCell = (txt) => {{
      const clean = (txt || '').trim();
      const m = clean.match(/^-?[\\d,\\.]+/);
      if (m) {{
        const num = parseFloat(m[0].replace(/,/g, ''));
        if (!Number.isNaN(num)) return {{ isNum: true, val: num, raw: clean.toLowerCase() }};
      }}
      return {{ isNum: false, val: 0, raw: clean.toLowerCase() }};
    }};
    document.querySelectorAll('table').forEach(tbl => {{
      const tbody = tbl.querySelector('tbody');
      const headers = Array.from(tbl.querySelectorAll('thead th'));
      if (!tbody || !headers.length) return;
      headers.forEach((th, colIdx) => {{
        const ind = document.createElement('span');
        ind.className = 'sort-ind';
        ind.textContent = '⇅';
        th.appendChild(ind);
        th.addEventListener('click', () => {{
          const rows = Array.from(tbody.querySelectorAll('tr'));
          if (rows.length < 2) return;
          const isNumericCol = rows.slice(0, 10).some(r => parseCell(r.children[colIdx]?.textContent).isNum);
          const curDir = th.dataset.sortDir || '';
          const nextDir = curDir ? (curDir === 'asc' ? 'desc' : 'asc') : (isNumericCol ? 'desc' : 'asc');
          headers.forEach(h => {{
            delete h.dataset.sortDir;
            h.classList.remove('sorted-asc', 'sorted-desc');
            const s = h.querySelector('.sort-ind');
            if (s) s.textContent = '⇅';
          }});
          th.dataset.sortDir = nextDir;
          th.classList.add(nextDir === 'asc' ? 'sorted-asc' : 'sorted-desc');
          ind.textContent = nextDir === 'asc' ? '▲' : '▼';
          const mult = nextDir === 'asc' ? 1 : -1;
          rows.sort((a, b) => {{
            const ca = parseCell(a.children[colIdx]?.textContent);
            const cb = parseCell(b.children[colIdx]?.textContent);
            if (ca.isNum && cb.isNum && ca.val !== cb.val) return (ca.val - cb.val) * mult;
            return ca.raw.localeCompare(cb.raw, undefined, {{ numeric: true }}) * mult;
          }});
          rows.forEach(r => tbody.appendChild(r));
        }});
      }});
    }});
  }});
  </script>
</body>
</html>"""

    fname = f"estadisticas_wpp_{datetime.now().strftime('%Y%m%d_%H%M%S')}.html"
    return HTMLResponse(
        content=doc,
        headers={"Content-Disposition": f'attachment; filename="{fname}"'}
    )


