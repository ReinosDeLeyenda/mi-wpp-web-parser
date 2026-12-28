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
  const stContent = document.getElementById('stats-content');
  if (stContent && /Loading statistics|Cargando estadisticas|Calculando metricas/i.test(stContent.textContent) && !window._loadingStatsNow) {
    window._loadingStatsNow = true;
    if (typeof window.loadGlobalStats === 'function') {
      Promise.resolve(window.loadGlobalStats()).finally(() => { window._loadingStatsNow = false; });
    }
  }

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


