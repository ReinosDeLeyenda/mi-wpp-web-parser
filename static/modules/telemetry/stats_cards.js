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
      <strong style="color:#58a6ff;font-size:13.5px;">${translate('RAM use · {count} samples', {count:r.samples})}</strong>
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
    await api('/api/reset-ram-stats', { method: 'POST' });
    await refreshTelemetryGauges();
  } catch (err) { showToast(err.message, 'error'); }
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
      <strong style="color:#f8b700;font-size:13.5px;">${translate('Packets per capture · {count} files', {count:p.files.toLocaleString()})}</strong>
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
      <button id="tiny-captures" title="Show captures with 5 packets or fewer">
        <div style="color:#8b949e;">Vacíos (&le; 5 pkts)</div>
        <strong style="color:#d29922;font-size:14px;">${(p.tiny_count || 0).toLocaleString()}</strong>
      </button>
    </div>
  `;
  box.querySelector('#tiny-captures').onclick = () => openTinyCapturesModal(p.tiny_list || []);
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
    box.reviewed = d.items;
    const rowsHtml = d.items.map(it => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:#0d1117;border:1px solid #21262d;border-radius:6px;margin-top:6px;flex-wrap:wrap;">
        <div style="font-family:monospace;font-size:12px;color:#e6edf3;">
          ${esc(it.rel_path)} <span style="color:#8b949e;">(${it.size_mb} MB)</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="secondary" style="font-size:11px;padding:3px 8px;border-color:#3fb950;color:#3fb950;" data-path="${encodeURIComponent(it.rel_path)}" onclick="runReviewed(this, 'repair')">Repair</button>
          <button class="danger" style="font-size:11px;padding:3px 8px;" data-path="${encodeURIComponent(it.rel_path)}" onclick="runReviewed(this, 'quarantine')">Repair and quarantine</button>
        </div>
      </div>
    `).join('');
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px;">
        <strong style="color:#f85149;font-size:13.5px;"><span>Sniffs Corruptos / Truncados</span> (${d.count})</strong>
        <div style="display:flex;gap:6px;">
          <button class="secondary" style="font-size:11px;padding:3px 9px;border-color:#3fb950;color:#3fb950;" onclick="runReviewed(this, 'repair')">Arreglar Todos</button>
          <button class="danger" style="font-size:11px;padding:3px 9px;" onclick="runReviewed(this, 'quarantine')">Repair all and quarantine</button>
        </div>
      </div>
      <div style="max-height:220px;overflow-y:auto;">${rowsHtml}</div>
    `;
  } catch (e) {}
}

let reviewInProgress = false;

async function runReviewed(button, action) {
  if (reviewInProgress) return;
  const retry = action === 'retry';
  const move = action === 'quarantine';
  const box = button.closest('[id$="-sniffs-summary-box"]');
  const paths = button.dataset.path
    ? [decodeURIComponent(button.dataset.path)] : box?.reviewed?.map(item => item.rel_path);
  if (!paths?.length) return;
  if (move && !confirm(translate(button.dataset.path
      ? 'Repair and move the original to quarantine?' : 'Repair all and move originals to quarantine?')
      + '\n\n' + paths.join('\n'))) return;
  if (retry && !button.dataset.path &&
      !confirm(translate('Retry timed-out captures one at a time without a time limit?'))) return;

  reviewInProgress = true;
  button.disabled = true;
  const failures = [];
  let count = 0;
  try {
    for (const rel_path of paths) {
      try {
        const data = retry
          ? await postJSON('/api/force-parse-timeout', {rel_path})
          : await postJSON('/api/repair-corrupt', {rel_path, delete_original: move});
        count += retry ? data.packets : data.rescued_packets;
      } catch (err) {
        failures.push(rel_path + ' · ' + err.message);
      }
    }
    const progress = translate('Completed {done} of {total}', {done: paths.length - failures.length, total: paths.length});
    const packets = translate(retry ? 'Indexed {count} packets' : 'Recovered {count} packets', {count: count.toLocaleString()});
    alert([progress, packets, ...failures].join('\n'));
  } finally {
    button.disabled = false;
    reviewInProgress = false;
    loadGlobalStats();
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
      <div style="color:#8b949e;">${esc(fmt)}</div>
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

function openTinyCapturesModal(list, detailsList = null) {
  let modal = document.getElementById('tiny-captures-html-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'tiny-captures-html-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.82);z-index:100001;align-items:center;justify-content:center;padding:20px;';
    modal.onclick = e => { if (e.target === modal) modal.style.display = 'none'; };
    document.body.appendChild(modal);
  }
  let items = Array.isArray(detailsList) && detailsList.length
    ? detailsList.map(d => ({ filename: d.filename, pkts: Number(d.pkts || 0), size_bytes: Number(d.size_bytes || 0), has_world: Boolean(d.has_world) }))
    : (list || []).map(entry => {
        const m = String(entry || '').match(/^\[(\d+)\s*pkts?\]\s*(.+)$/i);
        return { filename: (m ? m[2] : String(entry || '')).trim(), pkts: m ? Number(m[1]) : 0, size_bytes: 0, has_world: false };
      });
  const fmtSize = b => !b || b <= 0 ? '-' : b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`;
  const card = document.createElement('div');
  card.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:900px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.75);';
  const header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:10px;flex-wrap:wrap;';
  const title = document.createElement('h3');
  title.style.cssText = 'margin:0;font-size:17px;color:#d29922;';
  title.textContent = `${translate('Capturas pequeñas')} (${items.length})`;
  const threshWrap = document.createElement('div');
  threshWrap.style.cssText = 'display:flex;align-items:center;gap:6px;margin-left:auto;font-size:12px;color:#8b949e;flex-wrap:wrap;';
  threshWrap.innerHTML = `<label>${translate('Orden:')} <select id="tiny-sort-select" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 6px;font-size:12px;"><option value="pkts_asc">${translate('Paquetes (menor a mayor)')}</option><option value="pkts_desc">${translate('Paquetes (mayor a menor)')}</option><option value="size_asc">${translate('Tamaño (menor a mayor)')}</option><option value="size_desc">${translate('Tamaño (mayor a menor)')}</option></select></label><label>${translate('Máx. pkts:')} <input type="number" id="tiny-max-pkts-input" min="1" max="5000" value="5" style="width:64px;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 6px;font-size:12px;"></label><button type="button" id="tiny-reload-btn" class="secondary" style="padding:4px 9px;font-size:12px;">${translate('Buscar')}</button>`;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button'; closeBtn.className = 'secondary'; closeBtn.style.padding = '4px 12px'; closeBtn.textContent = translate('Cerrar');
  closeBtn.onclick = () => { modal.style.display = 'none'; };
  header.append(title, threshWrap, closeBtn);
  card.appendChild(header);
  const toolbar = document.createElement('div');
  toolbar.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;';
  toolbar.innerHTML = `<label style="display:flex;align-items:center;gap:5px;font-size:12px;color:#8b949e;cursor:pointer;"><input type="checkbox" id="tiny-select-all"> ${translate('Seleccionar visibles')}</label><button type="button" id="tiny-delete-selected-btn" class="secondary" disabled style="padding:4px 10px;font-size:12px;border-color:#f85149;color:#f85149;">Eliminar seleccionados (0)</button><select id="tiny-world-filter" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 7px;font-size:12px;"><option value="all">${translate('Todas')}</option><option value="no_world">${translate('Sin entrada al mundo (Auth/Char)')}</option><option value="world">${translate('Con entrada al mundo')}</option></select><input type="search" id="tiny-filter-input" placeholder="${translate('Filtrar por ruta, build o pkts...')}" style="flex:1;min-width:200px;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 9px;font-size:12.5px;">`;
  card.appendChild(toolbar);
  const scroll = document.createElement('div');
  scroll.style.cssText = 'max-height:440px;overflow-y:auto;display:grid;gap:7px;';
  card.appendChild(scroll);
  const sortSel = threshWrap.querySelector('#tiny-sort-select'), maxInp = threshWrap.querySelector('#tiny-max-pkts-input'), reloadBtn = threshWrap.querySelector('#tiny-reload-btn');
  const selectAllCb = toolbar.querySelector('#tiny-select-all'), delSelBtn = toolbar.querySelector('#tiny-delete-selected-btn'), worldSel = toolbar.querySelector('#tiny-world-filter'), filterInp = toolbar.querySelector('#tiny-filter-input');
  const selectedSet = new Set();
  const updateDelButton = () => { delSelBtn.textContent = `${translate('Eliminar seleccionados')} (${selectedSet.size})`; delSelBtn.disabled = selectedSet.size === 0; };
  function renderRows() {
    const q = filterInp.value.trim().toLowerCase(), sortBy = sortSel.value;
    const sorted = [...items].sort((a, b) => sortBy === 'pkts_desc' ? (b.pkts - a.pkts || a.filename.localeCompare(b.filename)) : sortBy === 'size_asc' ? (a.size_bytes - b.size_bytes || a.pkts - b.pkts) : sortBy === 'size_desc' ? (b.size_bytes - a.size_bytes || b.pkts - a.pkts) : (a.pkts - b.pkts || a.filename.localeCompare(b.filename)));
    scroll.replaceChildren(); let shown = 0;
    for (const it of sorted) {
      if (worldSel.value === 'no_world' && it.has_world) continue; if (worldSel.value === 'world' && !it.has_world) continue; if (q && !`${it.pkts} pkts ${fmtSize(it.size_bytes)} ${it.filename}`.toLowerCase().includes(q)) continue;
      shown++;
      const row = document.createElement('div'); row.dataset.tinyRow = '1';
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;background:#0d1117;border:1px solid #21262d;border-radius:6px;padding:7px 10px;flex-wrap:wrap;';
      const left = document.createElement('div'); left.style.cssText = 'display:flex;align-items:center;gap:8px;flex:1;min-width:260px;flex-wrap:wrap;';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = selectedSet.has(it.filename);
      cb.onchange = () => { if (cb.checked) selectedSet.add(it.filename); else selectedSet.delete(it.filename); updateDelButton(); };
      const badge = document.createElement('span'); badge.textContent = `${it.pkts} pkts`; badge.style.cssText = 'background:#2b2111;color:#d29922;border:1px solid #d29922;border-radius:12px;padding:1px 8px;font-size:11px;font-family:monospace;white-space:nowrap;';
      const sizeBadge = document.createElement('span'); sizeBadge.textContent = fmtSize(it.size_bytes); sizeBadge.style.cssText = 'background:#161b22;color:#8b949e;border:1px solid #30363d;border-radius:12px;padding:1px 7px;font-size:11px;font-family:monospace;white-space:nowrap;';
      const link = document.createElement('a'); link.href = '#'; link.dataset.raw = ''; link.textContent = it.filename; link.style.cssText = 'color:#58a6ff;text-decoration:none;font-family:monospace;font-size:12.5px;overflow-wrap:anywhere;';
      link.onclick = e => { e.preventDefault(); if (typeof openInspectSniffModal === 'function') openInspectSniffModal(it.filename, row); };
      const worldBadge = document.createElement('span'); worldBadge.textContent = it.has_world ? translate('Mundo OK') : translate('Solo Auth/Char'); worldBadge.style.cssText = it.has_world ? 'background:#12261e;color:#3fb950;border:1px solid #2ea043;border-radius:12px;padding:1px 7px;font-size:11px;white-space:nowrap;' : 'background:#281719;color:#f85149;border:1px solid #da3633;border-radius:12px;padding:1px 7px;font-size:11px;white-space:nowrap;'; left.append(cb, badge, sizeBadge, worldBadge, link);
      const actions = document.createElement('div'); actions.style.cssText = 'display:flex;gap:6px;flex-shrink:0;';
      const inspectBtn = document.createElement('button'); inspectBtn.type = 'button'; inspectBtn.className = 'secondary'; inspectBtn.style.cssText = 'padding:4px 9px;font-size:12px;'; inspectBtn.textContent = translate('Inspeccionar');
      inspectBtn.onclick = () => { if (typeof openInspectSniffModal === 'function') openInspectSniffModal(it.filename, row); };
      const viewPktsBtn = document.createElement('button'); viewPktsBtn.type = 'button'; viewPktsBtn.className = 'secondary'; viewPktsBtn.style.cssText = 'padding:4px 9px;font-size:12px;border-color:#3fb950;color:#3fb950;'; viewPktsBtn.textContent = translate('Ver paquetes');
      viewPktsBtn.onclick = () => { modal.style.display = 'none'; const mpVal = maxInp.value || ''; if (mpVal && parseInt(mpVal, 10) > 5) location.assign('/search?file=' + encodeURIComponent(it.filename) + '&max_pkts=' + encodeURIComponent(mpVal)); else if (typeof window.openSniffPacketsByPath === 'function') window.openSniffPacketsByPath(it.filename); };
      actions.append(inspectBtn, viewPktsBtn); row.append(left, actions); scroll.appendChild(row);
    }
    if (!shown) { const empty = document.createElement('div'); empty.style.cssText = 'color:#8b949e;font-size:13px;padding:14px 0;text-align:center;'; empty.textContent = translate('No captures found.'); scroll.appendChild(empty); }
    title.textContent = `${translate('Capturas')} <= ${maxInp.value || 5} pkts (${q ? `${shown}/${items.length}` : items.length})`;
  }
  selectAllCb.onchange = () => { const q = filterInp.value.trim().toLowerCase(); for (const it of items) { if (worldSel.value === 'no_world' && it.has_world) continue; if (worldSel.value === 'world' && !it.has_world) continue; if (q && !`${it.pkts} pkts ${fmtSize(it.size_bytes)} ${it.filename}`.toLowerCase().includes(q)) continue; if (selectAllCb.checked) selectedSet.add(it.filename); else selectedSet.delete(it.filename); } updateDelButton(); renderRows(); };
  delSelBtn.onclick = async () => {
    const targets = Array.from(selectedSet); if (!targets.length || !confirm(`¿Mandar a cuarentena y eliminar del índice ${targets.length} archivo(s)?`)) return;
    delSelBtn.disabled = true; delSelBtn.textContent = 'Eliminando...';
    try {
      const res = await fetch('/api/delete-small-sniffs-batch', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ rel_paths: targets }) });
      const d = await res.json(); if (!res.ok) throw new Error(d.detail || 'Error');
      items = items.filter(it => !selectedSet.has(it.filename)); selectedSet.clear(); selectAllCb.checked = false; updateDelButton(); renderRows();
      if (typeof showToast === 'function') showToast(`${d.deleted} archivo(s) enviados a cuarentena.`, 'success');
    } catch (err) { if (typeof showToast === 'function') showToast(err.message, 'error'); updateDelButton(); }
  };
  async function fetchByMaxPkts() {
    const val = Math.max(1, parseInt(maxInp.value, 10) || 5); reloadBtn.disabled = true; title.textContent = `${translate('Buscando capturas')} <= ${val} pkts...`;
    try {
      const res = await fetch(`/api/small-sniffs?max_pkts=${val}`); const d = await res.json(); if (!res.ok) throw new Error(d.detail || 'Error');
      items = (d.details || []).map(x => ({ filename: x.filename, pkts: Number(x.pkts || 0), size_bytes: Number(x.size_bytes || 0), has_world: Boolean(x.has_world) }));
      selectedSet.clear(); selectAllCb.checked = false; updateDelButton(); renderRows();
    } catch (err) { title.textContent = `Error: ${err.message}`; } finally { reloadBtn.disabled = false; }
  }
  sortSel.onchange = renderRows; worldSel.onchange = renderRows; filterInp.oninput = renderRows; reloadBtn.onclick = fetchByMaxPkts; maxInp.onkeydown = e => { if (e.key === 'Enter') fetchByMaxPkts(); };
  modal.replaceChildren(card); modal.style.display = 'flex'; renderRows(); if (!detailsList) fetchByMaxPkts();
}