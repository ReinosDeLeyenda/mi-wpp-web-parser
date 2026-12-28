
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


