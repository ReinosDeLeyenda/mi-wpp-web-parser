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
