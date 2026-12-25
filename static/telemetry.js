
function populateBuildsFromStatsPayload(d) {
  if (!d || !Array.isArray(d.imperfect_files)) return;
  if (window._buildStatsList && window._buildStatsList.length > 0) return;
  const map = {};
  for (const f of d.imperfect_files) {
    const fn = String(f.filename || '');
    const m = fn.match(/(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)/);
    const b = m ? m[1] : 'Desconocida';
    if (!map[b]) map[b] = { build: b, sniffs: 0, ok: 0, skipped: 0, errors: 0, no_struct: 0 };
    map[b].sniffs += 1;
    map[b].ok += Number(f.parsed_ok || 0);
    map[b].skipped += Number(f.skipped || 0);
    map[b].errors += Number(f.parsed_err || 0);
    map[b].no_struct += Number(f.no_struct || 0);
  }
  window._buildStatsList = Object.values(map);
  renderBuildStatsTable();
}

window._lastPartialErrors = [];

function showPartialErrorsModal() {
  window._latestPartialErrorsList = window._lastPartialErrors || [];
  if (typeof openPartialErrorsHtmlModal === 'function') {
    openPartialErrorsHtmlModal();
  }
}

async function refreshTelemetryGauges() {
  try {
    const res = await fetch('/api/system-stats');
    if (!res.ok) return;
    const d = await res.json();

    document.getElementById('g-ram-used').textContent = d.ram_used_gb.toFixed(2);
    document.getElementById('g-ram-avail').textContent = d.ram_avail_gb.toFixed(2);
    document.getElementById('g-ram-limit').textContent = d.ram_limit_gb.toFixed(1);
    if (d.ram_stats) { window._latestRamStats = d.ram_stats; renderRamStatsCard(); }
    if (d.packet_stats) { window._latestPacketStats = d.packet_stats; renderPacketStatsCard(); renderCorruptSniffsCard(); renderTimeoutSniffsCard(); if (d.format_counts) { window._latestFormatCounts = d.format_counts; renderFormatStatsCard(); } fetchAndRenderBuildStats(); }
    const ramPct = d.ram_limit_gb > 0 ? Math.min(100, (d.ram_used_gb / d.ram_limit_gb) * 100) : 0;
    const barRam = document.getElementById('bar-ram');
    barRam.style.width = ramPct.toFixed(1) + '%';
    barRam.style.background = ramPct > 85 ? '#f85149' : (ramPct > 65 ? '#d29922' : 'linear-gradient(90deg,#2ea043,#58a6ff)');

    document.getElementById('g-workers-active').textContent = d.active_workers;
    document.getElementById('g-workers-max').textContent = d.max_workers;
    const workersPct = d.max_workers > 0 ? Math.min(100, (d.active_workers / d.max_workers) * 100) : 0;
    document.getElementById('bar-workers').style.width = workersPct.toFixed(1) + '%';

    document.getElementById('g-temp-free').textContent = d.temp_free_gb.toFixed(2);
    document.getElementById('g-temp-total').textContent = d.temp_total_gb.toFixed(2);
    const tempUsedPct = d.temp_total_gb > 0 ? Math.min(100, ((d.temp_total_gb - d.temp_free_gb) / d.temp_total_gb) * 100) : 0;
    const barTemp = document.getElementById('bar-temp');
    barTemp.style.width = tempUsedPct.toFixed(1) + '%';
    barTemp.style.background = d.temp_free_gb < 5.0 ? '#f85149' : 'linear-gradient(90deg,#1f6feb,#a371f7)';

    document.getElementById('g-sniffs-parsed').textContent = d.parsed_sniffs.toLocaleString();
    document.getElementById('g-sniffs-unparsed').textContent = d.unparsed_sniffs.toLocaleString();
    window._lastPartialErrors = d.partial_errors_list || [];
    const partialEl = document.getElementById('g-sniffs-partial');
    if (partialEl) {
      partialEl.textContent = (d.partial_errors || 0).toLocaleString();
      partialEl.style.color = (d.partial_errors || 0) > 0 ? '#f85149' : '#8b949e';
    }

    const totalSniffs = d.parsed_sniffs + d.unparsed_sniffs;
    const sniffsPct = totalSniffs > 0 ? Math.min(100, (d.parsed_sniffs / totalSniffs) * 100) : 0;
    document.getElementById('bar-sniffs').style.width = sniffsPct.toFixed(1) + '%';
  } catch (e) {}
}

let shuttingDown = false;
async function triggerSafeShutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  const overlay = document.getElementById('graceful-shutdown-overlay');
  const titleEl = document.getElementById('shutdown-modal-title');
  const listEl = document.getElementById('shutdown-sniffs-list');
  const footerEl = document.getElementById('shutdown-modal-footer');
  overlay.style.display = 'flex';

  const pollTimer = setInterval(async () => {
    try {
      const r = await fetch('/api/system-stats');
      if (!r.ok) return;
      const d = await r.json();
      const sniffs = d.active_sniffs || [];
      if (sniffs.length > 0) {
        listEl.innerHTML = sniffs.map(s => `<li>${s}</li>`).join('');
      } else {
        listEl.innerHTML = '<li>Finalizando limpieza de temporales...</li>';
      }
    } catch (err) {}
  }, 700);

  try {
    await fetch('/api/graceful-shutdown', { method: 'POST' });
  } catch (err) {}

  clearInterval(pollTimer);
  titleEl.style.color = '#3fb950';
  titleEl.textContent = 'Ahora puede cerrar esta pestaña.';
  listEl.style.display = 'none';
  footerEl.textContent = 'Todos los parseos activos han finalizado y el servidor se ha detenido de forma segura.';
}

window.shutdownServer = triggerSafeShutdown;

const _origFetch = window.fetch;
window.fetch = function(input, init) {
  const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
  if (url.includes('/shutdown') && !url.includes('/api/graceful-shutdown')) {
    triggerSafeShutdown();
    return new Promise(() => {});
  }
  const p = _origFetch.apply(this, arguments);
  if (url.includes('/api/stats')) {
    p.then(async (resp) => {
      let clonedData = null;
      try { clonedData = await resp.clone().json(); } catch (e) {}
      setTimeout(() => {
        if (typeof applyEnhancedStatsLayout === 'function') applyEnhancedStatsLayout();
        if (clonedData) populateBuildsFromStatsPayload(clonedData);
      }, 80);
    });
  }
  return p;
};

setInterval(refreshTelemetryGauges, 2500);
refreshTelemetryGauges();

async function openJunkCleaner() {
  try {
    const res = await fetch('/api/junk-files');
    if (!res.ok) return;
    const d = await res.json();
    if (!d.count) {
      alert('No se encontraron archivos basura (imagenes, caches WDB, logs o wowsql) en la carpeta de sniffs.');
      return;
    }
    const preview = d.files.slice(0, 25).map(f => `- ${f.rel_path} (${f.size_kb} KB)`).join('\n');
    const extra = d.count > 25 ? `\n... y ${d.count - 25} archivos mas.` : '';
    const ok = confirm(
      `Se encontraron ${d.count} archivos no-sniff (${d.total_mb} MB) como imagenes, caches WDB o logs:\n\n` +
      preview + extra +
      `\n\n¿Quieres eliminarlos permanentemente del disco ahora?`
    );
    if (!ok) return;
    const delRes = await fetch('/api/delete-junk-files', { method: 'POST' });
    const delData = await delRes.json();
    alert(`Limpieza completada: ${delData.deleted} archivos eliminados (${delData.freed_mb} MB liberados).`);
    if (typeof loadLocalSniffs === 'function') loadLocalSniffs();
    refreshTelemetryGauges();
  } catch (e) {}
}

window.addEventListener('DOMContentLoaded', () => {
  const cfgHeader = document.querySelector('#config-panel h3');
  if (false && cfgHeader) {
    const btn = document.createElement('button');
    btn.id = 'btn-clean-junk';
    btn.className = 'secondary';
    btn.style.cssText = 'font-size:12px;padding:4px 10px;margin-left:8px;border-color:#d29922;color:#d29922;';
    btn.textContent = 'Limpiar Archivos Basura';
    btn.onclick = openJunkCleaner;
    cfgHeader.parentElement.appendChild(btn);
  }
});


window._latestRamStats = null;

function renderRamStatsCard() {
  const container = document.getElementById('stats-content');
  if (!container || !window._latestRamStats) return;
  const r = window._latestRamStats;
  let box = document.getElementById('ram-stats-summary-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'ram-stats-summary-box';
    box.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;margin-bottom:14px;';
    container.prepend(box);
  }
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="color:#58a6ff;font-size:13.5px;">Estadísticas de Uso de RAM (${r.samples} muestras)</strong>
      <button class="secondary" style="font-size:11px;padding:2px 8px;" onclick="resetRamHistory()">Reiniciar muestras</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;font-size:12.5px;">
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Actual</div>
        <strong style="color:#e6edf3;font-size:14px;">${r.current_gb.toFixed(2)} GB</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Mínimo</div>
        <strong style="color:#3fb950;font-size:14px;">${r.min_gb.toFixed(2)} GB</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Máximo</div>
        <strong style="color:#f85149;font-size:14px;">${r.max_gb.toFixed(2)} GB</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Media</div>
        <strong style="color:#58a6ff;font-size:14px;">${r.avg_gb.toFixed(2)} GB</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Mediana</div>
        <strong style="color:#d2a8ff;font-size:14px;">${r.median_gb.toFixed(2)} GB</strong>
      </div>
    </div>
  `;
}

async function resetRamHistory() {
  try {
    await fetch('/api/reset-ram-stats', { method: 'POST' });
    await refreshTelemetryGauges();
  } catch (e) {}
}


window._latestPacketStats = null;

function renderPacketStatsCard() {
  const container = document.getElementById('stats-content');
  if (!container || !window._latestPacketStats) return;
  const p = window._latestPacketStats;
  let box = document.getElementById('packet-stats-summary-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'packet-stats-summary-box';
    box.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;margin-bottom:14px;';
    const ramBox = document.getElementById('ram-stats-summary-box');
    if (ramBox && ramBox.nextSibling) {
      container.insertBefore(box, ramBox.nextSibling);
    } else {
      container.prepend(box);
    }
  }
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="color:#f8b700;font-size:13.5px;">Estadísticas de Paquetes por Sniff (${p.files.toLocaleString()} archivos con paquetes)</strong>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;font-size:12.5px;">
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Mínimo</div>
        <strong style="color:#3fb950;font-size:14px;">${p.min.toLocaleString()}</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Medio</div>
        <strong style="color:#58a6ff;font-size:14px;">${p.avg.toLocaleString()}</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Mediano</div>
        <strong style="color:#d2a8ff;font-size:14px;">${p.median.toLocaleString()}</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
        <div style="color:#8b949e;">Máximo</div>
        <strong style="color:#f85149;font-size:14px;">${p.max.toLocaleString()}</strong>
      </div>
      <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;cursor:pointer;" title="Haz clic para ver los sniffs de conexión/vacíos (<= 5 pkts)" onclick="alert('Sniffs de conexión / vacíos (<= 5 pkts):\n\n' + ((window._latestPacketStats?.tiny_list || []).join('\n') || 'Ninguno'))">
        <div style="color:#8b949e;">Vacíos (&le; 5 pkts)</div>
        <strong style="color:#d29922;font-size:14px;">${(p.tiny_count || 0).toLocaleString()}</strong>
      </div>
    </div>
  `;
}


async function renderCorruptSniffsCard() {
  const container = document.getElementById('stats-content');
  if (!container) return;
  try {
    const res = await fetch('/api/corrupt-sniffs');
    if (!res.ok) return;
    const d = await res.json();
    let box = document.getElementById('corrupt-sniffs-summary-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'corrupt-sniffs-summary-box';
      box.style.cssText = 'background:#161b22;border:1px solid #f85149;border-radius:8px;padding:12px 14px;margin-bottom:14px;';
      container.prepend(box);
    }
    if (!d.count) {
      box.style.borderColor = '#30363d';
      box.innerHTML = '<strong style="color:#8b949e;font-size:13px;">Sniffs Corruptos / Truncados: 0 detectados</strong>';
      return;
    }
    box.style.borderColor = '#f85149';
    const rowsHtml = d.items.map(it => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:#0d1117;border:1px solid #21262d;border-radius:6px;margin-top:6px;flex-wrap:wrap;">
        <div style="font-family:monospace;font-size:12px;color:#e6edf3;">
          ${it.rel_path} <span style="color:#8b949e;">(${it.size_mb} MB)</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="secondary" style="font-size:11px;padding:3px 8px;border-color:#3fb950;color:#3fb950;" onclick="repairSingleCorrupt('${it.rel_path.replace(/\\/g, '\\\\')}', false, this)">Arreglar</button>
          <button class="danger" style="font-size:11px;padding:3px 8px;" onclick="repairSingleCorrupt('${it.rel_path.replace(/\\/g, '\\\\')}', true, this)">Arreglar y borrar corrupto</button>
        </div>
      </div>
    `).join('');
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px;">
        <strong style="color:#f85149;font-size:13.5px;">Sniffs Corruptos / Truncados (${d.count})</strong>
        <div style="display:flex;gap:6px;">
          <button class="secondary" style="font-size:11px;padding:3px 9px;border-color:#3fb950;color:#3fb950;" onclick="repairAllCorrupt(false, this)">Arreglar Todos</button>
          <button class="danger" style="font-size:11px;padding:3px 9px;" onclick="repairAllCorrupt(true, this)">Arreglar Todos y borrar corruptos</button>
        </div>
      </div>
      <div style="max-height:220px;overflow-y:auto;">${rowsHtml}</div>
    `;
  } catch (e) {}
}

async function repairSingleCorrupt(relPath, deleteOriginal, btn) {
  if (btn) { btn.disabled = true; btn.textContent = 'Reparando...'; }
  try {
    const res = await fetch('/api/repair-corrupt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rel_path: relPath, delete_original: deleteOriginal })
    });
    const d = await res.json();
    if (!res.ok) {
      alert('No se pudo reparar: ' + (d.detail || 'Error desconocido'));
    } else {
      alert(`¡Reparado e indexado!\nArchivo: ${d.fixed_file}\nPaquetes rescatados: ${d.rescued_packets.toLocaleString()}`);
      renderCorruptSniffsCard(); renderTimeoutSniffsCard(); if (d.format_counts) { window._latestFormatCounts = d.format_counts; renderFormatStatsCard(); } fetchAndRenderBuildStats();
      refreshTelemetryGauges();
    }
  } catch (e) {
    alert('Error de red al reparar el sniff.');
  } finally {
    if (btn) { btn.disabled = false; }
  }
}

async function repairAllCorrupt(deleteOriginal, btn) {
  if (deleteOriginal && !confirm('¿Reparar todos los sniffs corruptos e indexarlos, eliminando los originales dañados?')) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Reparando lote...'; }
  try {
    const r = await fetch('/api/corrupt-sniffs');
    const listData = await r.json();
    let okCnt = 0, totalPkts = 0;
    for (const it of (listData.items || [])) {
      const res = await fetch('/api/repair-corrupt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rel_path: it.rel_path, delete_original: deleteOriginal })
      });
      if (res.ok) {
        const d = await res.json();
        okCnt++;
        totalPkts += (d.rescued_packets || 0);
      }
    }
    alert(`Proceso completado: ${okCnt} sniffs reparados (${totalPkts.toLocaleString()} paquetes rescatados).`);
    renderCorruptSniffsCard(); renderTimeoutSniffsCard(); if (d.format_counts) { window._latestFormatCounts = d.format_counts; renderFormatStatsCard(); } fetchAndRenderBuildStats();
    refreshTelemetryGauges();
  } finally {
    if (btn) { btn.disabled = false; }
  }
}


window._latestFormatCounts = null;

function renderFormatStatsCard() {
  const container = document.getElementById('stats-content');
  if (!container || !window._latestFormatCounts) return;
  const fc = window._latestFormatCounts;
  const entries = Object.entries(fc).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return;
  let box = document.getElementById('format-stats-summary-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'format-stats-summary-box';
    box.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;margin-bottom:14px;';
    const pktBox = document.getElementById('packet-stats-summary-box');
    if (pktBox && pktBox.nextSibling) {
      container.insertBefore(box, pktBox.nextSibling);
    } else {
      container.prepend(box);
    }
  }
  const itemsHtml = entries.map(([fmt, cnt]) => `
    <div style="background:#0d1117;padding:8px;border-radius:6px;border:1px solid #21262d;">
      <div style="color:#8b949e;">${fmt}</div>
      <strong style="color:#3fb950;font-size:14px;">${cnt.toLocaleString()}</strong>
    </div>
  `).join('');
  box.innerHTML = `
    <div style="margin-bottom:8px;">
      <strong style="color:#a371f7;font-size:13.5px;">Sniffs Indexados por Formato</strong>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;font-size:12.5px;">
      ${itemsHtml}
    </div>
  `;
}


window._buildStatsList = [];
window._buildSortKey = 'errors';
window._buildSortAsc = false;

function ensureTwoColumnStatsLayout() {
  const container = document.getElementById('stats-content');
  if (!container) return null;

  // Si existía el grid antiguo envolviendo todo, extraer sus hijos primero
  const oldGrid = document.getElementById('stats-two-col-grid');
  if (oldGrid && oldGrid.parentElement === container && oldGrid.id !== 'stats-bottom-two-col') {
    const left = document.getElementById('stats-left-col');
    if (left) {
      Array.from(left.childNodes).forEach(ch => container.insertBefore(ch, oldGrid));
    }
    oldGrid.remove();
  }

  let grid = document.getElementById('stats-bottom-two-col');
  if (!grid) {
    // Localizar el bloque/tabla donde empieza "Sniffs con paquetes erróneos" (o el último bloque de tabla de app.js)
    const summaryIds = new Set([
      'corrupt-sniffs-summary-box',
      'ram-stats-summary-box',
      'packet-stats-summary-box',
      'format-stats-summary-box'
    ]);
    const allChildren = Array.from(container.children);
      const errPackIdx = allChildren.findIndex(el => /Sniffs con paquetes err/i.test(el.textContent || ''));
      const bottomNodes = errPackIdx >= 0 ? allChildren.slice(errPackIdx) : (allChildren.length ? [allChildren[allChildren.length - 1]] : []);
    if (!bottomNodes.length) return null;

    grid = document.createElement('div');
    grid.id = 'stats-bottom-two-col';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(440px,1fr));gap:16px;align-items:stretch;margin-top:8px;';

    const leftCol = document.createElement('div');
    leftCol.id = 'stats-left-col';
    bottomNodes.forEach(ch => leftCol.appendChild(ch));

    const rightCol = document.createElement('div');
    rightCol.id = 'stats-right-col';
    rightCol.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;';

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    container.appendChild(grid);
  }
  return {
    left: document.getElementById('stats-left-col'),
    right: document.getElementById('stats-right-col'),
  };
}

function sortBuildStats(key) {
  if (window._buildSortKey === key) {
    window._buildSortAsc = !window._buildSortAsc;
  } else {
    window._buildSortKey = key;
    window._buildSortAsc = false;
  }
  renderBuildStatsTable();
}

function renderBuildStatsTable() {
  const cols = ensureTwoColumnStatsLayout();
  if (!cols || !cols.right) return;
  window._missingCache = window._missingCache || loadPersistentMissingCache();
  const gCounts = window._aiGuessedCounts || {};
  const list = [...(window._buildStatsList || [])].filter(b => ((b.skipped || 0) + (b.errors || 0) + (b.no_struct || 0)) > 0).map(b => {
    const totalBad = (b.skipped || 0) + (b.errors || 0) + (b.no_struct || 0);
    if (totalBad === 0) {
      return { ...b, missing: 0 };
    }
    const gCnt = gCounts[String(b.build)];
    if (b.missing !== null && b.missing !== undefined) {
      if (gCnt !== undefined) savePersistentMissingEntry(b.build, b.missing, totalBad, gCnt);
      return b;
    }
    if (gCnt !== undefined) {
      const cached = getPersistentMissingEntry(b.build, totalBad, gCnt);
      if (cached !== null) return { ...b, missing: cached };
    }
    return b;
  });
  const k = window._buildSortKey;
  const asc = window._buildSortAsc;

  list.sort((a, b) => {
    const va = k === 'build' ? (parseInt(a.build, 10) || 0) : (a[k] == null ? -1 : a[k]);
    const vb = k === 'build' ? (parseInt(b.build, 10) || 0) : (b[k] == null ? -1 : b[k]);
    return asc ? (va - vb) : (vb - va);
  });

  const arrow = (colKey) => window._buildSortKey === colKey ? (window._buildSortAsc ? ' ▲' : ' ▼') : '';
  const rowsHtml = list.slice(0, 80).map(b => {
    const hasMiss = b.missing !== null && b.missing !== undefined;
    const missText = hasMiss ? Number(b.missing).toLocaleString() : (b._scanning ? '<span class="wpp-spin" title="Escaneando sniffs de esta build..."></span>' : '—');
    const missColor = !hasMiss ? '#8b949e' : (Number(b.missing) === 0 ? '#3fb950' : '#ffa657');
    return `
    <tr style="border-bottom:1px solid #21262d;cursor:pointer;" onmouseover="this.style.background='#161b22'" onmouseout="this.style.background='transparent'" onclick="if(typeof openBuildOpcodesModal==='function') openBuildOpcodesModal('${b.build}')">
      <td style="padding:5px 5px;font-family:monospace;color:#58a6ff;font-weight:bold;white-space:nowrap;">${b.build}</td>
      <td style="padding:5px 5px;text-align:right;color:#e6edf3;white-space:nowrap;">${(b.sniffs || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#d29922;white-space:nowrap;">${(b.skipped || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#f85149;white-space:nowrap;">${(b.errors || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#a371f7;white-space:nowrap;">${(b.no_struct || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:${missColor};font-weight:600;white-space:nowrap;" title="Opcodes únicos con Skipped, Errores o Sin Estructura sin AI Guess">${missText}</td>
    </tr>
  `;
  }).join('');

  cols.right.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="color:#f8b700;font-size:13.5px;">Builds con más Skipped, Errores y Sin Estructura</strong>
      <span style="display:inline-flex;align-items:center;gap:6px;"><span id="wpp-missing-status" style="font-size:11px;color:#8b949e;">${window._missingStatusHtml || 'Clic en columna para ordenar'}</span><button type="button" onclick="resetMissingCacheAndScan()" title="Recalcular columna Missing" style="background:#21262d;border:1px solid #30363d;color:#8b949e;border-radius:4px;padding:1px 6px;font-size:11px;cursor:pointer;">↻</button></span>
    </div>
    <div style="max-height:560px;overflow-y:auto;">
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead>
          <tr style="background:#0d1117;border-bottom:1px solid #30363d;color:#8b949e;user-select:none;">
            <th style="padding:6px 5px;text-align:left;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('build')">Build${arrow('build')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('sniffs')">Sniffs${arrow('sniffs')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('skipped')">Skipped${arrow('skipped')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('errors')">Errores${arrow('errors')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('no_struct')">Sin Estructura${arrow('no_struct')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('missing')" title="Opcodes únicos con fallos sin AI Guess">Missing${arrow('missing')}</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="6" style="padding:12px;text-align:center;color:#8b949e;">Sin datos de builds todavía.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

async function fetchAndRenderBuildStats() {
  try {
    const res = await fetch('/api/build-stats');
    if (!res.ok) return;
    const d = await res.json();
    if (d.builds && d.builds.length > 0) {
      const prevMap = {};
      (window._buildStatsList || []).forEach(p => {
        if (p.missing !== null && p.missing !== undefined) prevMap[String(p.build)] = p.missing;
      });
      window._buildStatsList = d.builds.map(b => {
        if ((b.missing === null || b.missing === undefined) && prevMap[String(b.build)] !== undefined) {
          return { ...b, missing: prevMap[String(b.build)] };
        }
        return b;
      });
      renderBuildStatsTable();
      populateMissingStatsInBackground();
    }
  } catch (e) {}
}


function applyEnhancedStatsLayout() {
  const container = document.getElementById('stats-content');
  if (!container) return;

  // 1) Localizar el heading h4 ("Sniffs con paquetes erroneos...") y su lista .sniff-list para dividir SOLO esa parte en 2 columnas
  const h4s = Array.from(container.querySelectorAll('h4'));
  const targetH4 = h4s.find(h => h.textContent.toLowerCase().includes('paquetes erroneos') || h.textContent.toLowerCase().includes('sin estructura'));

  if (targetH4 && !document.getElementById('stats-bottom-two-col')) {
    const listDiv = targetH4.nextElementSibling;
    const grid = document.createElement('div');
    grid.id = 'stats-bottom-two-col';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(440px,1fr));gap:16px;align-items:start;margin-top:14px;';

    const leftCol = document.createElement('div');
    leftCol.id = 'stats-left-col';
    leftCol.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;';
    targetH4.style.cssText = 'color:#ffb74d;margin:0 0 10px 0;font-size:13.5px;';
    leftCol.appendChild(targetH4);
    if (listDiv) {
      listDiv.style.maxHeight = '560px';
      listDiv.style.overflowY = 'auto';
      leftCol.appendChild(listDiv);
    }

    const rightCol = document.createElement('div');
    rightCol.id = 'stats-right-col';
    rightCol.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;';

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    container.appendChild(grid);
  }

  // 2) Pintar tarjetas superiores (Corruptos, RAM, Paquetes, Formatos) arriba del todo sin romper el grid inferior
  renderCorruptSniffsCard(); renderTimeoutSniffsCard();
  renderRamStatsCard();
  renderPacketStatsCard();
  renderFormatStatsCard();
  fetchAndRenderBuildStats();
}

window.addEventListener('DOMContentLoaded', () => {
  if (typeof window.loadGlobalStats === 'function' && !window._hookedGlobalStats) {
    window._hookedGlobalStats = true;
    const origLoadGlobalStats = window.loadGlobalStats;
    window.loadGlobalStats = async function() {
      await origLoadGlobalStats.apply(this, arguments);
      applyEnhancedStatsLayout();
    };
  }
});


function enhanceDuplicatesWithCheckboxes() {
  const panel = document.getElementById('duplicates-panel');
  const listEl = document.getElementById('duplicates-list');
  if (!panel || !listEl) return;

  const delBtns = Array.from(listEl.querySelectorAll('button')).filter(b =>
    b.textContent.trim().toLowerCase() === 'eliminar'
  );
  if (!delBtns.length) return;

  // Añadir controles masivos en la barra de acciones del panel
  const headerActions = panel.querySelector('.actions-group');
  if (headerActions && !document.getElementById('btn-delete-checked-dups')) {
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'btn-toggle-all-dups';
    toggleBtn.className = 'secondary';
    toggleBtn.textContent = 'Marcar Todos';
    toggleBtn.onclick = () => {
      const cbs = Array.from(listEl.querySelectorAll('.dup-select-cb'));
      const anyChecked = cbs.some(c => c.checked);
      cbs.forEach(c => { c.checked = !anyChecked; });
      toggleBtn.textContent = anyChecked ? 'Marcar Todos' : 'Desmarcar Todos';
      updateCheckedDupsCount();
    };

    const delSelBtn = document.createElement('button');
    delSelBtn.id = 'btn-delete-checked-dups';
    delSelBtn.className = 'danger';
    delSelBtn.textContent = 'Borrar Seleccionados (0)';
    delSelBtn.disabled = true;
    delSelBtn.onclick = () => deleteCheckedDuplicates(delSelBtn);

    headerActions.prepend(toggleBtn);
    headerActions.prepend(delSelBtn);
  }

  // Inyectar checkbox delante de cada fila con botón "Eliminar"
  delBtns.forEach((btn, idx) => {
    const row = btn.parentElement;
    if (!row || row.querySelector('.dup-select-cb')) return;
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'dup-select-cb';
    cb.checked = false;
    cb.dataset.idx = String(idx);
    cb.style.cssText = 'width:16px;height:16px;cursor:pointer;margin-right:8px;accent-color:#f85149;flex-shrink:0;';
    cb.onchange = updateCheckedDupsCount;
    btn._dupCb = cb;
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.gap = '10px';
    const textWrap = document.createElement('div');
    textWrap.style.cssText = 'flex:1;min-width:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;word-break:break-all;';
    Array.from(row.childNodes).forEach(n => {
      if (n !== btn && n !== cb) textWrap.appendChild(n);
    });
    row.insertBefore(textWrap, btn);
    row.prepend(cb);
  });

  updateCheckedDupsCount();
}

function updateCheckedDupsCount() {
  const listEl = document.getElementById('duplicates-list');
  const delSelBtn = document.getElementById('btn-delete-checked-dups');
  if (!listEl || !delSelBtn) return;
  const checked = Array.from(listEl.querySelectorAll('.dup-select-cb:checked')).length;
  delSelBtn.textContent = `Borrar Seleccionados (${checked})`;
  delSelBtn.disabled = checked === 0;
}

function openBatchDeleteModal(rows, triggerBtn) {
  let modal = document.getElementById('batch-delete-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'batch-delete-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100000;align-items:center;justify-content:center;padding:20px;';
    document.body.appendChild(modal);
  }

  const fileIds = [];
  const fileNames = [];
  for (const row of rows) {
    const btn = Array.from(row.querySelectorAll('button')).find(b => b.textContent.trim().toLowerCase() === 'eliminar');
    if (!btn) continue;
    const rawFn = (btn.getAttribute('onclick') || '') + ' ' + (btn.onclick ? btn.onclick.toString() : '');
    const m = rawFn.match(/\(\s*(?:this\s*,\s*)?(\d+)/) || rawFn.match(/\b(\d{1,8})\b/);
    if (m) {
      fileIds.push(parseInt(m[1], 10));
      const labelTxt = row.innerText.replace(/Eliminar/i, '').trim();
      fileNames.push(labelTxt);
    }
  }

  if (!fileIds.length) return;

  const previewHtml = fileNames.slice(0, 15).map(n => `<li style="margin-bottom:3px;">${n}</li>`).join('') +
    (fileNames.length > 15 ? `<li style="color:#8b949e;">... y ${fileNames.length - 15} archivos más.</li>` : '');

  modal.innerHTML = `
    <div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:560px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.75);">
      <h3 style="margin:0 0 10px 0;font-size:17px;color:#f85149;">Confirmar Eliminación de Duplicados (${fileIds.length})</h3>
      <p style="margin:0 0 10px 0;font-size:13px;color:#c9d1d9;">
        Se han seleccionado <strong>${fileIds.length}</strong> sniffs duplicados. Elige qué acción realizar:
      </p>
      <ul style="margin:0 0 14px 0;padding-left:18px;max-height:150px;overflow-y:auto;background:#0d1117;border:1px solid #21262d;border-radius:6px;padding:8px 12px 8px 24px;font-family:monospace;font-size:11.5px;color:#8b949e;">
        ${previewHtml}
      </ul>
      <div style="display:flex;flex-direction:column;gap:10px;background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:12px;margin-bottom:16px;">
        <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13.5px;color:#e6edf3;">
          <input type="checkbox" id="chk-del-db" style="width:16px;height:16px;accent-color:#f85149;cursor:pointer;">
          <span>Borrar de la base de datos (SQLite)</span>
        </label>
        <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13.5px;color:#ffb74d;">
          <input type="checkbox" id="chk-del-disk" style="width:16px;height:16px;accent-color:#f85149;cursor:pointer;">
          <span>Borrar del disco duro (L:\sniffs)</span>
        </label>
      </div>
      <div id="batch-del-status" style="display:none;margin-bottom:12px;padding:10px;border-radius:6px;font-size:13px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button id="btn-cancel-batch-modal" class="secondary" style="padding:6px 14px;">Cancelar</button>
        <button id="btn-exec-batch-modal" class="danger" style="padding:6px 14px;" disabled>Ejecutar Borrado</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';

  const chkDb = document.getElementById('chk-del-db');
  const chkDisk = document.getElementById('chk-del-disk');
  const execBtn = document.getElementById('btn-exec-batch-modal');
  const cancelBtn = document.getElementById('btn-cancel-batch-modal');
  const statusBox = document.getElementById('batch-del-status');

  const syncExecState = () => {
    execBtn.disabled = !(chkDb.checked || chkDisk.checked);
  };
  chkDb.onchange = syncExecState;
  chkDisk.onchange = syncExecState;

  cancelBtn.onclick = () => {
    modal.style.display = 'none';
  };

  execBtn.onclick = async () => {
    execBtn.disabled = true;
    cancelBtn.disabled = true;
    execBtn.textContent = 'Eliminando...';
    statusBox.style.display = 'block';
    statusBox.style.background = '#1f2937';
    statusBox.style.color = '#93c5fd';
    statusBox.textContent = `Procesando ${fileIds.length} archivos...`;

    try {
      const res = await fetch('/api/delete-files-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_ids: fileIds,
          delete_db: chkDb.checked,
          delete_disk_files: chkDisk.checked
        })
      });
      if (res.ok) {
        const d = await res.json();
        rows.forEach(row => {
          row.style.opacity = '0.35';
          const cb = row.querySelector('.dup-select-cb');
          if (cb) cb.checked = false;
          const btn = Array.from(row.querySelectorAll('button')).find(b => b.textContent.trim().toLowerCase() === 'eliminar');
          if (btn) { btn.disabled = true; btn.textContent = 'Borrado'; }
        });
        statusBox.style.background = '#0f291e';
        statusBox.style.color = '#3fb950';
        statusBox.innerHTML = `<strong>¡Completado!</strong> Borrados de BD: <strong>${d.deleted}</strong> | Borrados del disco: <strong>${d.disk_deleted}</strong>`;
        execBtn.style.display = 'none';
        cancelBtn.disabled = false;
        cancelBtn.textContent = 'Cerrar';
        updateCheckedDupsCount();
        if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
      } else {
        const errTxt = await res.text();
        statusBox.style.background = '#2d1215';
        statusBox.style.color = '#f85149';
        statusBox.textContent = 'Error del servidor: ' + errTxt;
        execBtn.disabled = false;
        execBtn.textContent = 'Reintentar';
        cancelBtn.disabled = false;
      }
    } catch (e) {
      statusBox.style.background = '#2d1215';
      statusBox.style.color = '#f85149';
      statusBox.textContent = 'Error de red: ' + e;
      execBtn.disabled = false;
      execBtn.textContent = 'Reintentar';
      cancelBtn.disabled = false;
    }
  };
}

async function deleteCheckedDuplicates(triggerBtn) {
  const listEl = document.getElementById('duplicates-list');
  if (!listEl) return;
  const rows = Array.from(listEl.querySelectorAll('.dup-select-cb:checked')).map(cb => cb.parentElement);
  if (!rows.length) return;
  openBatchDeleteModal(rows, triggerBtn);
}

window.addEventListener('DOMContentLoaded', () => {
  const dupList = document.getElementById('duplicates-list');
  if (dupList) {
    const obs = new MutationObserver(() => enhanceDuplicatesWithCheckboxes());
    obs.observe(dupList, { childList: true, subtree: true });
  }
});


async function renderTimeoutSniffsCard() {
  const container = document.getElementById('stats-content');
  if (!container) return;
  try {
    const res = await fetch('/api/timeout-sniffs');
    if (!res.ok) return;
    const d = await res.json();
    let box = document.getElementById('timeout-sniffs-summary-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'timeout-sniffs-summary-box';
      box.style.cssText = 'background:#161b22;border:1px solid #d29922;border-radius:8px;padding:12px 14px;margin-bottom:14px;';
      const corrBox = document.getElementById('corrupt-sniffs-summary-box');
      if (corrBox && corrBox.nextSibling) {
        container.insertBefore(box, corrBox.nextSibling);
      } else {
        container.prepend(box);
      }
    }
    if (!d.count) {
      box.style.borderColor = '#30363d';
      box.innerHTML = '<strong style="color:#8b949e;font-size:13px;">Sniffs con Timeout: 0 detectados</strong>';
      return;
    }
    box.style.borderColor = '#d29922';
    const rowsHtml = d.items.map(it => {
      const encPath = encodeURIComponent(it.rel_path);
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:#0d1117;border:1px solid #21262d;border-radius:6px;margin-top:6px;flex-wrap:wrap;">' +
        '<div style="font-family:monospace;font-size:12px;color:#e6edf3;">' + it.rel_path + ' <span style="color:#8b949e;">(' + it.size_mb + ' MB - ' + it.reason + ')</span></div>' +
        '<button class="secondary" style="font-size:11px;padding:3px 10px;border-color:#d29922;color:#d29922;font-weight:bold;" onclick="forceAnalyzeTimeoutSniff(decodeURIComponent(this.dataset.enc), this)" data-enc="' + encPath + '">Forzar Análisis</button>' +
      '</div>';
    }).join('');
    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px;">' +
        '<strong style="color:#d29922;font-size:13.5px;">Sniffs con Timeout (' + d.count + ')</strong>' +
        '<button class="secondary" style="font-size:11px;padding:3px 9px;border-color:#d29922;color:#d29922;" onclick="forceAnalyzeAllTimeouts(this)">Forzar Todos (sin límite de tiempo)</button>' +
      '</div>' +
      '<div style="max-height:220px;overflow-y:auto;">' + rowsHtml + '</div>';
  } catch (e) {}
}

async function forceAnalyzeTimeoutSniff(relPath, btn) {
  if (btn) { btn.disabled = true; btn.textContent = 'Analizando sin límite...'; }
  try {
    const res = await fetch('/api/force-parse-timeout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rel_path: relPath })
    });
    const d = await res.json();
    if (!res.ok) {
      alert('Falló el análisis forzado: ' + (d.detail || 'Error'));
      if (btn) { btn.disabled = false; btn.textContent = 'Reintentar Forzado'; }
    } else {
      alert('¡Análisis completado! Paquetes indexados: ' + (d.packets || 0).toLocaleString());
      renderTimeoutSniffsCard();
      if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
    }
  } catch (e) {
    alert('Error de red: ' + e);
    if (btn) { btn.disabled = false; btn.textContent = 'Forzar Análisis'; }
  }
}

async function forceAnalyzeAllTimeouts(btn) {
  if (!confirm('¿Forzar el análisis de todos los sniffs con timeout de uno en uno sin límite de tiempo?')) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Procesando lote...'; }
  try {
    const r = await fetch('/api/timeout-sniffs');
    const listData = await r.json();
    let okCnt = 0;
    for (const it of (listData.items || [])) {
      const res = await fetch('/api/force-parse-timeout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rel_path: it.rel_path })
      });
      if (res.ok) okCnt++;
    }
    alert('Completado: ' + okCnt + ' sniffs forzados correctamente.');
    renderTimeoutSniffsCard();
    if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Forzar Todos (sin límite de tiempo)'; }
  }
}

if (!document.getElementById('wpp-missing-spin-style')) {
  const st = document.createElement('style');
  st.id = 'wpp-missing-spin-style';
  st.textContent = `
    @keyframes wppSpin { to { transform: rotate(360deg); } }
    .wpp-spin {
      display: inline-block;
      width: 11px;
      height: 11px;
      border: 2px solid rgba(248, 183, 0, 0.25);
      border-top-color: #f8b700;
      border-radius: 50%;
      animation: wppSpin 0.75s linear infinite;
      vertical-align: -1px;
    }
  `;
  document.head.appendChild(st);
}

const MISSING_STORAGE_KEY = 'wpp_missing_cache_v5';
function loadPersistentMissingCache() {
  try {
    return JSON.parse(localStorage.getItem(MISSING_STORAGE_KEY) || '{}');
  } catch (e) {
    return {};
  }
}
function getPersistentMissingEntry(build, totalBad, gCnt) {
  window._missingCache = window._missingCache || loadPersistentMissingCache();
  const ent = window._missingCache[String(build)];
  if (!ent || typeof ent !== 'object') return null;
  if (ent.totalBad !== totalBad || ent.gCnt !== gCnt) return null;
  return ent.missing;
}
function savePersistentMissingEntry(build, missing, totalBad, gCnt) {
  window._missingCache = window._missingCache || loadPersistentMissingCache();
  window._missingCache[String(build)] = { missing: Number(missing), totalBad: Number(totalBad), gCnt: Number(gCnt), ts: Date.now() };
  try {
    localStorage.setItem(MISSING_STORAGE_KEY, JSON.stringify(window._missingCache));
  } catch (e) {}
}

function resetMissingCacheAndScan() {
  try { localStorage.removeItem(MISSING_STORAGE_KEY); } catch (e) {}
  window._missingCache = {};
  window._missingAttempted = {};
  if (Array.isArray(window._buildStatsList)) {
    window._buildStatsList.forEach(b => { b.missing = null; });
    renderBuildStatsTable();
    populateMissingStatsInBackground();
  }
}

window._missingAttempted = window._missingAttempted || {};
let _missingWorkerRunning = false;

async function populateMissingStatsInBackground() {
  if (_missingWorkerRunning || !Array.isArray(window._buildStatsList)) return;
  _missingWorkerRunning = true;

  const setStatus = (html) => {
    window._missingStatusHtml = html;
    const el = document.getElementById('wpp-missing-status');
    if (el) el.innerHTML = html;
  };

  try {
    let cat = {};
    try {
      const cr = await fetch('/api/ai-guessed-catalog');
      if (cr.ok) cat = await cr.json();
    } catch (e) {}

    const gCounts = {};
    for (const [bKey, bMap] of Object.entries(cat || {})) {
      gCounts[String(bKey)] = bMap ? Object.keys(bMap).length : 0;
    }
    window._aiGuessedCounts = gCounts;

    const pending = window._buildStatsList.filter(x => {
      if (!x.build || x.build === 'Desconocida') return false;
      const totalBad = (x.skipped || 0) + (x.errors || 0) + (x.no_struct || 0);
      if (totalBad <= 0) {
        x.missing = 0;
        return false;
      }
      const gCnt = gCounts[String(x.build)] || 0;
      if (x.missing !== null && x.missing !== undefined) {
        savePersistentMissingEntry(x.build, x.missing, totalBad, gCnt);
        return false;
      }
      const cached = getPersistentMissingEntry(x.build, totalBad, gCnt);
      if (cached !== null) {
        x.missing = cached;
        return false;
      }
      return !window._missingAttempted[x.build];
    });

    renderBuildStatsTable();
    if (pending.length === 0) return;

    let done = 0;
    const total = pending.length;
    setStatus(`<span class="wpp-spin"></span> Calculando Missing (0/${total})...`);

    for (const item of pending) {
      window._missingAttempted[item.build] = true;
      const totalBad = (item.skipped || 0) + (item.errors || 0) + (item.no_struct || 0);
      const gCnt = gCounts[String(item.build)] || 0;

      item._scanning = true;
      setStatus(`<span class="wpp-spin"></span> Build ${item.build} (${done + 1}/${total})...`);
      renderBuildStatsTable();

      try {
        const res = await fetch(`/api/build-opcodes/${encodeURIComponent(item.build)}`);
        if (res.ok) {
          const data = await res.json();
          const ops = data.opcodes || [];
          const bNum = (String(item.build).match(/\d{4,6}/) || [String(item.build)])[0];
          const rawCat = cat[bNum] || cat[String(item.build)] || {};
          const normSet = new Set();
          for (const [k, v] of Object.entries(rawCat)) {
            const ku = String(k).trim().toUpperCase();
            normSet.add(ku);
            if (ku.startsWith('OP_')) normSet.add(ku.slice(3));
            else if (/^\d+$/.test(ku)) normSet.add('OP_' + ku);
            if (v && typeof v === 'object') {
              if (v.hex) normSet.add(String(v.hex).trim().toUpperCase());
              if (v.opcode) normSet.add(String(v.opcode).trim().toUpperCase());
            }
          }
          let miss = 0;
          for (const opObj of ops) {
            const bad = (opObj.skipped || 0) + (opObj.errors || 0) + (opObj.no_struct || 0);
            if (bad <= 0) continue;
            const raw = String(opObj.opcode || '').trim();
            const up = raw.toUpperCase();
            const hx = String(opObj.hex || '').trim().toUpperCase();
            const noPref = up.startsWith('OP_') ? up.slice(3) : up;
            if (!up) continue;
            if (normSet.has(up) || normSet.has(noPref) || normSet.has('OP_' + noPref) || (hx && normSet.has(hx))) continue;
            miss++;
          }
          item.missing = miss;
          savePersistentMissingEntry(item.build, miss, totalBad, gCnt);
        }
      } catch (e) {}
      item._scanning = false;
      done++;
      renderBuildStatsTable();
    }
  } finally {
    _missingWorkerRunning = false;
    setStatus('Clic en columna para ordenar');
  }
}
