async function loadAnalyzeSniffsPanel() {
  const listEl = document.getElementById('analyze-sniffs-list');
  const subEl = document.getElementById('analyze-summary-sub');
  if (!listEl) return;

  listEl.innerHTML = '<div style="color:#8b949e;padding:10px;">Buscando sniffs dañados, corruptos y con errores...</div>';

  try {
    const [stats, corrupt] = await Promise.all([api('/api/stats'), api('/api/corrupt-sniffs')]);
    const itemsMap = new Map();
    for (const item of corrupt.items || []) {
      itemsMap.set(item.rel_path, {filename: item.rel_path, reason: [item.reason, Number(item.size_mb || 0) + ' MB'].filter(Boolean).join(' · '), tag: 'Corrupt'});
    }
    for (const e of stats.recent_errors || []) {
      if (!itemsMap.has(e.filename)) {
        itemsMap.set(e.filename, {filename: e.filename, reason: e.error_msg || WPP_I18N.t('Parse error'), tag: 'Error'});
      }
    }
    const items = [...itemsMap.values()];
    if (subEl) subEl.textContent = WPP_I18N.t('Select a capture to diagnose or repair') + ' (' + items.length + ')';
    listEl.replaceChildren();
    if (!items.length) {
      listEl.textContent = 'Great! No damaged or failed sniffs were found.';
      return;
    }
    for (const item of items) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'sniff-item secondary';
      row.style.cssText = 'display:flex;width:100%;text-align:left;gap:10px;align-items:center;margin-bottom:6px;';
      row.dataset.capture = item.filename;
      row.innerHTML = '<span style="flex:1;min-width:0;overflow-wrap:anywhere"><strong data-raw></strong> <small class="badge"></small>' +
        '<span data-raw class="diagnosis" style="display:block;font:12px monospace;color:#abb7c5"></span></span>' +
        '<span>Analyze / Repair</span>';
      row.querySelector('strong').textContent = item.filename;
      row.querySelector('small').textContent = item.tag;
      row.querySelector('.diagnosis').textContent = item.reason;
      row.onclick = () => openInspectSniffModal(item.filename, row);
      listEl.append(row);
    }
  } catch (err) {
    listEl.textContent = err.message;
  }
}

(function initUnknownBuildSniffsSection() {
  async function renderUnknownBuildSniffs(rescan) {
    const isRescan = rescan === true;
    const toolRoot = document.getElementById('analyze-tool-root') || document.getElementById('analyze-panel');
    if (!toolRoot) return;
    let box = document.getElementById('unknown-build-sniffs-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'unknown-build-sniffs-box';
      box.style.cssText = 'margin-top:20px;background:#161b22;border:1px solid #30363d;border-radius:8px;padding:16px;';
      toolRoot.appendChild(box);
    }
    box.innerHTML = '<div style="color:#8b949e;font-size:13px;">' + (isRescan ? 'Escaneando cabeceras PKT de los archivos...' : 'Cargando sniffs sin build conocida en el nombre...') + '</div>';
    try {
      const res = await fetch('/api/unknown-build-sniffs' + (isRescan ? '?rescan=true' : ''));
      const data = await res.json();
      const items = data.items || [];
      const subdirs = data.subdirs || [];

      const header = document.createElement('div');
      header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;';

      const title = document.createElement('h3');
      title.style.cssText = 'margin:0;font-size:15px;color:#d29922;';
      title.textContent = `Sniffs sin Build conocida en el nombre (${items.length})`;

      const btnGroup = document.createElement('div');
      btnGroup.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';

      const rescanBtn = document.createElement('button');
      rescanBtn.type = 'button';
      rescanBtn.className = 'secondary';
      rescanBtn.style.cssText = 'padding:4px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;';
      rescanBtn.textContent = '🔍 Detectar Builds';
      rescanBtn.onclick = () => renderUnknownBuildSniffs(true);

      const reloadBtn = document.createElement('button');
      reloadBtn.type = 'button';
      reloadBtn.className = 'secondary';
      reloadBtn.style.cssText = 'padding:4px 10px;font-size:12px;';
      reloadBtn.textContent = '↻ Actualizar';
      reloadBtn.onclick = () => renderUnknownBuildSniffs(false);

      btnGroup.append(rescanBtn, reloadBtn);
      header.append(title, btnGroup);
      box.replaceChildren(header);

      if (isRescan) {
        const topRefresh = document.querySelector('#analyze-panel button, #corrupt-refresh-btn');
        if (topRefresh && topRefresh.textContent.toLowerCase().includes('refresh')) topRefresh.click();
      }

      if (!items.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'color:#8b949e;font-size:13px;';
        empty.textContent = 'Todos los sniffs indexados tienen su build identificada en el nombre o ruta.';
        box.appendChild(empty);
        return;
      }

      const list = document.createElement('div');
      list.style.cssText = 'max-height:460px;overflow-y:auto;display:grid;gap:8px;';

      items.forEach(it => {
        const row = document.createElement('div');
        row.dataset.unkRow = '1';
        row.dataset.relPath = it.rel_path;
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0d1117;border:1px solid #21262d;border-radius:6px;padding:8px 12px;flex-wrap:wrap;';

        const left = document.createElement('div');
        left.style.cssText = 'display:flex;align-items:center;gap:8px;min-width:240px;flex:1;';
        const link = document.createElement('a');
        link.href = '#';
        link.textContent = it.rel_path;
        link.style.cssText = 'color:#58a6ff;text-decoration:none;font-family:monospace;font-size:12.5px;word-break:break-all;';
        link.onclick = e => {
          e.preventDefault();
          if (typeof openInspectSniffModal === 'function') openInspectSniffModal(it.rel_path, row);
        };
        left.appendChild(link);

        if (it.detected_build) {
          const badge = document.createElement('span');
          badge.textContent = `Build PKT: ${it.detected_build}`;
          badge.style.cssText = 'background:#1f3a2e;color:#3fb950;border:1px solid #2ea043;border-radius:12px;padding:1px 8px;font-size:11px;white-space:nowrap;';
          left.appendChild(badge);
        }

        const right = document.createElement('div');
        right.style.cssText = 'display:flex;align-items:center;gap:6px;';

        const inputDir = document.createElement('input');
        inputDir.type = 'text';
        inputDir.setAttribute('list', 'wpp-sniffs-subdirs-list');
        inputDir.placeholder = it.detected_build ? `Ej: V9/${it.detected_build}` : 'Subcarpeta destino...';
        inputDir.value = it.detected_build ? (subdirs.find(s => s.endsWith('/' + it.detected_build) || s === it.detected_build) || '') : '';
        inputDir.style.cssText = 'background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:5px;padding:4px 8px;font-size:12px;width:190px;';

        const moveBtn = document.createElement('button');
        moveBtn.type = 'button';
        moveBtn.textContent = 'Mover';
        moveBtn.className = 'secondary';
        moveBtn.style.cssText = 'padding:4px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;';
        moveBtn.onclick = async () => {
          const dest = inputDir.value.trim();
          if (!dest) { inputDir.focus(); return; }
          moveBtn.disabled = true;
          try {
            const mRes = await fetch('/api/move-sniff-file', {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({ rel_path: it.rel_path, target_subdir: dest })
            });
            const mData = await mRes.json();
            if (!mRes.ok) throw new Error(mData.detail || 'Error al mover');
            row.remove();
            if (typeof showToast === 'function') showToast(`Movido a ${mData.new_rel_path}`, 'success');
          } catch (err) {
            alert(err.message);
            moveBtn.disabled = false;
          }
        };

        right.append(inputDir, moveBtn);
        row.append(left, right);
        list.appendChild(row);
      });

      let dl = document.getElementById('wpp-sniffs-subdirs-list');
      if (!dl) {
        dl = document.createElement('datalist');
        dl.id = 'wpp-sniffs-subdirs-list';
        document.body.appendChild(dl);
      }
      dl.replaceChildren(...subdirs.map(s => { const o = document.createElement('option'); o.value = s; return o; }));

      box.appendChild(list);
    } catch (e) {
      box.innerHTML = `<div style="color:#f85149;font-size:13px;">Error cargando sniffs sin build: ${e.message}</div>`;
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => renderUnknownBuildSniffs(false), 300);
  });
})();
