(function initImportAutoSort() {
  function mountAutoSortCard() {
    const importPanel = document.getElementById('import-panel');
    if (!importPanel || document.getElementById('import-autosort-box')) return;

    const box = document.createElement('div');
    box.id = 'import-autosort-box';
    box.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;margin-bottom:14px;';

    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <strong style="color:#58a6ff;font-size:13.5px;">${translate('Auto-Clasificar por Build binaria (PKT / Classic & Retail)')}</strong>
          <div style="color:#8b949e;font-size:12px;">${translate('Detecta la build real en la cabecera PKT y organiza archivos sueltos o en carpetas unk.')}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <input type="text" id="autosort-subpath" placeholder="${translate('Subcarpeta (opcional, ej: V9/unk)')}" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 9px;font-size:12px;width:210px;">
          <button type="button" id="btn-autosort-preview" class="secondary" style="padding:5px 11px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">🔍 ${translate('Vista Previa')}</button>
          <button type="button" id="btn-autosort-apply" class="secondary" style="display:none;padding:5px 11px;font-size:12px;border-color:#3fb950;color:#3fb950;font-weight:bold;">📦 ${translate('Mover ahora')}</button>
        </div>
      </div>
      <div id="autosort-results" style="margin-top:10px;display:none;"></div>
    `;

    const heading = importPanel.querySelector('.heading');
    if (heading && heading.nextSibling) {
      importPanel.insertBefore(box, heading.nextSibling);
    } else {
      importPanel.prepend(box);
    }

    const subInput = box.querySelector('#autosort-subpath');
    const previewBtn = box.querySelector('#btn-autosort-preview');
    const applyBtn = box.querySelector('#btn-autosort-apply');
    const resultsEl = box.querySelector('#autosort-results');

    async function runAutoSort(dryRun) {
      previewBtn.disabled = true;
      applyBtn.disabled = true;
      resultsEl.style.display = 'block';
      resultsEl.innerHTML = `<div style="color:#8b949e;font-size:12.5px;">${dryRun ? translate('Analizando cabeceras PKT...') : translate('Moviendo archivos y actualizando índice SQLite...')))}</div>`;

      try {
        const res = await fetch('/api/auto-sort-unparsed', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ subpath: subInput.value.trim(), dry_run: dryRun })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error ejecutando Auto-Sort');

        const moved = data.moved || [];
        const skipped = data.skipped || [];

        if (!dryRun) {
          applyBtn.style.display = 'none';
          resultsEl.innerHTML = `<div style="color:#3fb950;font-size:13px;font-weight:bold;">✔ ${data.moved_count} archivo(s) clasificados y movidos correctamente (${data.skipped_count} omitidos).</div>`;
          if (typeof loadLocalSniffs === 'function') loadLocalSniffs();
          return;
        }

        if (!moved.length) {
          applyBtn.style.display = 'none';
          resultsEl.innerHTML = `<div style="color:#8b949e;font-size:12.5px;">No hay archivos pendientes de clasificar en esa ruta (${data.skipped_count} omitidos o corruptos).</div>`;
          return;
        }

        applyBtn.style.display = 'inline-block';
        applyBtn.textContent = `📦 ${translate('Mover ahora')} (${data.moved_count})`;

        const rowsHtml = moved.map(m => `
          <div style="display:flex;justify-content:space-between;gap:8px;padding:5px 8px;background:#0d1117;border:1px solid #21262d;border-radius:5px;font-family:monospace;font-size:12px;flex-wrap:wrap;">
            <span style="color:#c9d1d9;word-break:break-all;">${m.from}</span>
            <span style="color:#3fb950;word-break:break-all;">➔ ${m.to} <strong>[${m.build}]</strong></span>
          </div>
        `).join('');

        resultsEl.innerHTML = `
          <div style="color:#d29922;font-size:12.5px;margin-bottom:6px;">Vista previa: ${data.moved_count} archivo(s) listos para clasificar (${data.skipped_count} omitidos):</div>
          <div style="max-height:260px;overflow-y:auto;display:grid;gap:5px;">${rowsHtml}</div>
        `;
      } catch (err) {
        resultsEl.innerHTML = `<div style="color:#f85149;font-size:12.5px;">Error: ${err.message}</div>`;
      } finally {
        previewBtn.disabled = false;
        applyBtn.disabled = false;
      }
    }

    previewBtn.onclick = () => runAutoSort(true);
    applyBtn.onclick = () => {
      if (confirm(translate('¿Mover los archivos detectados a sus carpetas de expansión/build y actualizar la base de datos?'))) {
        runAutoSort(false);
      }
    };
  }

  window.addEventListener('DOMContentLoaded', () => setTimeout(mountAutoSortCard, 150));
})();
