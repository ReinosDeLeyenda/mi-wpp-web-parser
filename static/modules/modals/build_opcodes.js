window._buildOpSortKey = 'errors';
window._buildOpSortAsc = false;
window._currentBuildOpsList = [];
window._currentBuildOpStr = '';
window._currentBuildScanned = 0;

function renderBuildOpcodesTable() {
  const listCol = document.getElementById('build-op-list-col');
  if (!listCol) return;
  const ops = [...(window._currentBuildOpsList || [])];
  const k = window._buildOpSortKey || 'errors';
  const asc = !!window._buildOpSortAsc;

  ops.sort((a, b) => {
    if (k === 'opcode') {
      return asc ? a.opcode.localeCompare(b.opcode) : b.opcode.localeCompare(a.opcode);
    }
    const va = a[k] || 0;
    const vb = b[k] || 0;
    return asc ? (va - vb) : (vb - va);
  });
const arrow = (colKey) => window._buildOpSortKey === colKey ? (window._buildOpSortAsc ? ' ▲' : ' ▼') : '';
  const rowsHtml = ops.map(op => {
    const topKind = (k !== 'opcode' && (op[k] || 0) > 0) ? k : (op.errors > 0 ? 'errors' : (op.no_struct > 0 ? 'no_struct' : 'skipped'));
    return (
      '<tr class="build-op-row" data-build="' + esc(window._currentBuildOpStr) + '" data-op="' + esc(op.opcode) + '" data-kind="' + esc(topKind) + '" style="border-bottom:1px solid #21262d;cursor:pointer;">' +
        '<td style="padding:6px;font-family:monospace;color:#79c0ff;font-weight:bold;">' + esc(op.opcode) + ' <span style="color:#8b949e;font-weight:normal;">(' + esc(op.hex) + ')</span></td>' +
        '<td style="padding:6px;text-align:right;color:#d29922;font-family:monospace;">' + Number(op.skipped).toLocaleString() + '</td>' +
        '<td style="padding:6px;text-align:right;color:#f85149;font-family:monospace;">' + Number(op.errors).toLocaleString() + '</td>' +
        '<td style="padding:6px;text-align:right;color:#a371f7;font-family:monospace;">' + Number(op.no_struct).toLocaleString() + '</td>' +
      '</tr>'
    );
  }).join('');

  listCol.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
      '<span style="font-size:11px;color:#8b949e;">Clic en cabecera para ordenar (sniffs: ' + esc(window._currentBuildScanned) + ')</span>' +
      '<button id="btn-copy-bop-table" class="secondary" style="padding:2px 8px;font-size:11px;border-color:#58a6ff;color:#58a6ff;">Copiar Tabla</button>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;">' +
      '<thead><tr style="border-bottom:1px solid #30363d;color:#8b949e;font-size:11px;user-select:none;">' +
        '<th class="bop-sort-th" data-key="opcode" style="text-align:left;padding:5px;cursor:pointer;">Opcode' + arrow('opcode') + '</th>' +
        '<th class="bop-sort-th" data-key="skipped" style="text-align:right;padding:5px;cursor:pointer;color:#d29922;">Skipped' + arrow('skipped') + '</th>' +
        '<th class="bop-sort-th" data-key="errors" style="text-align:right;padding:5px;cursor:pointer;color:#f85149;">Errores' + arrow('errors') + '</th>' +
        '<th class="bop-sort-th" data-key="no_struct" style="text-align:right;padding:5px;cursor:pointer;color:#a371f7;">Sin Est.' + arrow('no_struct') + '</th>' +
      '</tr></thead>' +
      '<tbody>' + rowsHtml + '</tbody>' +
    '</table>';

  listCol.querySelectorAll('.bop-sort-th').forEach(th => {
    th.onclick = () => {
      const key = th.dataset.key;
      if (window._buildOpSortKey === key) {
        window._buildOpSortAsc = !window._buildOpSortAsc;
      } else {
        window._buildOpSortKey = key;
        window._buildOpSortAsc = (key === 'opcode');
      }
      renderBuildOpcodesTable();
    };
  });

  const copyTblBtn = document.getElementById('btn-copy-bop-table');
  if (copyTblBtn) {
    copyTblBtn.onclick = async () => {
      const txt = 'Build ' + window._currentBuildOpStr + '\nOpcode\tHex\tSkipped\tErrores\tSinEst\n' +
        ops.map(o => `${o.opcode}\t${o.hex}\t${o.skipped}\t${o.errors}\t${o.no_struct}`).join('\n');
      await navigator.clipboard.writeText(txt);
      copyTblBtn.textContent = '¡Copiado!';
      setTimeout(() => { copyTblBtn.textContent = 'Copiar Tabla'; }, 1500);
    };
  }
  const copyExBtn = document.getElementById('btn-copy-bop-example');
  if (copyExBtn) {
    copyExBtn.onclick = async () => {
      const exEl = document.getElementById('build-op-example-col');
      if (!exEl) return;
      await navigator.clipboard.writeText(exEl.textContent || '');
      copyExBtn.textContent = '¡Copiado!';
      setTimeout(() => { copyExBtn.textContent = 'Copiar Ejemplo'; }, 1500);
    };
  }

  listCol.querySelectorAll('.build-op-row').forEach(tr => {
    tr.onmouseover = () => { tr.style.background = '#161b22'; };
    tr.onmouseout = () => { tr.style.background = 'transparent'; };
    tr.onclick = () => loadBuildOpcodeExample(tr.dataset.build, tr.dataset.op, tr.dataset.kind);
  });
}

async function openBuildOpcodesModal(buildStr, forceRefresh = false) {
  let modal = document.getElementById('build-opcodes-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'build-opcodes-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100003;align-items:center;justify-content:center;padding:20px;';
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.style.display = 'none';
    });
    document.body.appendChild(modal);
  }

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1120px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<h3 style="margin:0;font-size:17px;color:#58a6ff;">Opcodes con Skipped, Errores y Sin Estructura — Build ' + esc(buildStr) + '</h3>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:nowrap;">' +
            '<button id="btn-toggle-hide-aiguess" class="secondary" style="padding:4px 9px;font-size:12px;border-color:#8b949e;color:#c9d1d9;white-space:nowrap;" title="Ocultar opcodes que ya tienen archivo en AI Guess">👁️ Ocultar AI Guess</button>' +
            '<select id="sel-export-build-examples" style="padding:4px 8px;font-size:12px;width:auto;max-width:128px;background:#161b22;border:1px solid #3fb950;color:#3fb950;font-weight:bold;border-radius:6px;cursor:pointer;outline:none;">' +
                '<option value="">📥 Exportar ▾</option>' +
                '<option value="5">5 ejemplos por opcode (.txt)</option>' +
                '<option value="10">10 ejemplos por opcode (.txt)</option>' +
                '<option value="25">25 ejemplos por opcode (.txt)</option>' +
              '</select>' +
          '<button id="btn-refresh-build-op-modal" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#d29922;color:#d29922;">Reanalizar</button>' +
          '<button id="btn-reparse-all-build-sniffs" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#f85149;color:#f85149;font-weight:bold;">Reanalizar Todo</button>' +
          '<button id="btn-close-build-op-modal" class="secondary" style="padding:4px 12px;">Cerrar</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1.38fr 1fr;gap:14px;align-items:start;">' +
        '<div id="build-op-list-col" style="max-height:460px;overflow-y:auto;background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:12px;font-size:12px;">' +
          '<div id="bop-prog-label" style="margin-bottom:6px;color:#c9d1d9;">Analizando sniffs de la build ' + esc(buildStr) + '...</div>' +
          '<div style="height:8px;background:#161b22;border-radius:4px;overflow:hidden;border:1px solid #30363d;">' +
            '<div id="bop-prog-bar" style="height:100%;width:8%;background:linear-gradient(90deg,#1f6feb,#58a6ff);transition:width 0.3s;"></div>' +
          '</div>' +
        '</div>' +
        '<div style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:10px;display:flex;flex-direction:column;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="font-size:11px;color:#8b949e;">Ejemplo de paquete</span>' +
            '<button id="btn-copy-bop-example" class="secondary" style="padding:2px 8px;font-size:11px;border-color:#58a6ff;color:#58a6ff;">Copiar Ejemplo</button>' +
          '</div>' +
          '<div id="build-op-example-col" style="max-height:425px;overflow-y:auto;font-family:monospace;font-size:11.5px;color:#c9d1d9;white-space:pre-wrap;word-break:break-all;">Haz clic en cualquier opcode de la izquierda para ver un ejemplo real del paquete.</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  modal.style.display = 'flex';
  const closeBtn = document.getElementById('btn-close-build-op-modal');
  const refBtn = document.getElementById('btn-refresh-build-op-modal');
  if (refBtn) refBtn.onclick = () => openBuildOpcodesModal(buildStr, true);
  const reparseAllBtn = document.getElementById('btn-reparse-all-build-sniffs');
  if (reparseAllBtn) {
    reparseAllBtn.onclick = async () => {
      const msg = window._t
        ? _t('¿Re-parsear TODOS los sniffs de la build {build} con el ejecutable actual de WPP?', {build: buildStr})
        : `¿Re-parsear TODOS los sniffs de la build ${buildStr} con el ejecutable actual de WPP?`;
      if (!confirm(msg)) return;
      reparseAllBtn.disabled = true;
      reparseAllBtn.textContent = window._t ? _t('Encolando...') : 'Encolando...';
      try {
        const res = await fetch('/api/reparse-build/' + encodeURIComponent(buildStr), { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error');
        if (typeof showToast === 'function') {
          showToast(`Build ${buildStr}: ${data.queued || 0} sniffs encolados para re-parseo.`, 'success');
        }
        reparseAllBtn.textContent = `⏳ (${data.queued || 0})`;
      } catch (e) {
        alert('Error: ' + e.message);
        reparseAllBtn.disabled = false;
        reparseAllBtn.textContent = window._t ? _t('Reanalizar Todo') : 'Reanalizar Todo';
      }
    };
  }
  const listCol = document.getElementById('build-op-list-col');
  const pollTimer = setInterval(async () => {
    if (!listCol.isConnected) return clearInterval(pollTimer);
    try {
      const pr = await fetch('/api/build-opcodes-progress/' + encodeURIComponent(buildStr));
      if (!pr.ok) return;
      const pd = await pr.json();
      if (!listCol.isConnected) return;
      const lbl = document.getElementById('bop-prog-label');
      const bar = document.getElementById('bop-prog-bar');
      if (lbl) lbl.textContent = 'Analizando sniff ' + (pd.done + 1 > pd.total && pd.total > 0 ? pd.total : pd.done + 1) + '/' + (pd.total || '?') + ': ' + (pd.current || '');
      if (bar) bar.style.width = Math.min(100, Math.max(8, pd.pct || 8)) + '%';
    } catch (e) {}
  }, 400);

  if (closeBtn) closeBtn.onclick = () => { clearInterval(pollTimer); modal.style.display = 'none'; };

  try {
    const res = await fetch('/api/build-opcodes/' + encodeURIComponent(buildStr) + (forceRefresh ? '?refresh=true' : ''));
    clearInterval(pollTimer);
    const d = await res.json();
    if (!res.ok) throw new Error(d.detail || res.statusText);
    if (!listCol.isConnected) return;
    const ops = d.opcodes || [];
    if (!ops.length) {
      listCol.innerHTML = '<div style="color:#8b949e;">No se encontraron opcodes con incidencias en los sniffs muestreados de esta build.</div>';
      return;
    }
    window._currentBuildOpsList = ops;
    window._currentBuildOpStr = buildStr;
    window._currentBuildScanned = d.scanned_files || 0;
    renderBuildOpcodesTable();
  } catch (e) {
    clearInterval(pollTimer);
    listCol.textContent = e.message;
  }
}

async function loadBuildOpcodeExample(buildStr, opcodeName, kind) {
  window._currentSelectedBopOpcode = opcodeName;
  const exCol = document.getElementById('build-op-example-col');
  if (!exCol) return;
  exCol.textContent = 'Extrayendo paquete de ejemplo para ' + opcodeName + ' en build ' + buildStr + '...';
  try {
    const res = await fetch('/api/build-opcode-example?build=' + encodeURIComponent(buildStr) + '&opcode=' + encodeURIComponent(opcodeName) + '&kind=' + encodeURIComponent(kind));
    const d = await res.json();
    if (!exCol.isConnected || window._currentSelectedBopOpcode !== opcodeName) return;
    if (!res.ok) throw new Error(d.detail || res.statusText);
    if (d.example) {
      exCol.textContent =
        'Archivo: ' + d.example.source_file + '\n' +
        'Opcode:  ' + d.example.opcode + ' (' + d.example.hex + ') [' + d.example.kind + ']\n' +
        '--------------------------------------------------\n' +
        d.example.packet_text;
      window.WPP_AI_GUESS?.renderExample(exCol, buildStr, d.example);
    } else {
      exCol.textContent = 'No se pudo extraer un ejemplo de texto para ' + opcodeName + '.';
    }
  } catch (e) {
    if (window._currentSelectedBopOpcode === opcodeName) exCol.textContent = e.message;
  }
}

window.openBuildOpcodesModal = openBuildOpcodesModal;
window.loadBuildOpcodeExample = loadBuildOpcodeExample;


if (!window._globalModalOutsideCloseBound) {
  window._globalModalOutsideCloseBound = true;
  document.addEventListener('click', (e) => {
    const el = e.target;
    if (!el || !el.id) return;
    if (el.id.endsWith('-modal') && getComputedStyle(el).position === 'fixed' && getComputedStyle(el).display !== 'none') {
      el.style.display = 'none';
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('[id$="-modal"]').forEach(m => {
      if (getComputedStyle(m).position === 'fixed' && getComputedStyle(m).display !== 'none') {
        m.style.display = 'none';
      }
    });
  });
}
