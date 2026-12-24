function openPartialErrorsHtmlModal() {
  let modal = document.getElementById('partial-errors-html-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'partial-errors-html-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100001;align-items:center;justify-content:center;padding:20px;';
    document.body.appendChild(modal);
  }

  const list = window._latestPartialErrorsList || [];
  if (!list.length) {
    modal.innerHTML =
      '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:520px;width:100%;padding:22px;color:#e6edf3;">' +
        '<h3 style="margin:0 0 10px 0;color:#3fb950;">Sin Errores Parciales</h3>' +
        '<p style="color:#8b949e;font-size:13px;">No hay sniffs con errores registrados.</p>' +
        '<div style="text-align:right;margin-top:14px;"><button class="secondary" onclick="document.getElementById(\'partial-errors-html-modal\').style.display=\'none\'">Cerrar</button></div>' +
      '</div>';
    modal.style.display = 'flex';
    return;
  }

  const rowsHtml = list.map((rawItem, idx) => {
    const m = rawItem.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    const relPath = m ? m[1].trim() : rawItem.trim();
    const reason = m ? m[2].trim() : 'Error de parseo';
    const isTimeout = reason.toLowerCase().includes('timeout');
    const safePath = relPath.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

    return (
      '<div id="err-modal-row-' + idx + '" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;background:#0d1117;border:1px solid #21262d;border-radius:6px;margin-bottom:6px;flex-wrap:wrap;">' +
        '<div style="flex:1;min-width:220px;font-family:monospace;font-size:12px;word-break:break-all;">' +
          '<div style="color:#e6edf3;font-weight:bold;">' + relPath + '</div>' +
          '<div style="color:#f85149;font-size:11px;margin-top:2px;">' + reason + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-shrink:0;">' +
          (isTimeout
            ? '<button class="secondary" style="font-size:11px;padding:4px 9px;border-color:#d29922;color:#d29922;" onclick="handleErrModalForce(\'' + safePath + '\', this, ' + idx + ')">Forzar Análisis</button>'
            : '<button class="secondary" style="font-size:11px;padding:4px 9px;border-color:#3fb950;color:#3fb950;" onclick="handleErrModalRepair(\'' + safePath + '\', false, this, ' + idx + ')">Intentar Reparar</button>' +
              '<button class="danger" style="font-size:11px;padding:4px 9px;" onclick="handleErrModalRepair(\'' + safePath + '\', true, this, ' + idx + ')">Reparar y Borrar</button>'
          ) +
        '</div>' +
      '</div>'
    );
  }).join('');

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:760px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.75);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<h3 style="margin:0;font-size:17px;color:#f85149;">Sniffs con Errores / Sin 100% (' + list.length + ')</h3>' +
        '<button class="secondary" style="padding:4px 12px;" onclick="document.getElementById(\'partial-errors-html-modal\').style.display=\'none\'">Cerrar</button>' +
      '</div>' +
      '<div style="max-height:420px;overflow-y:auto;">' + rowsHtml + '</div>' +
    '</div>';

  modal.style.display = 'flex';
}

async function handleErrModalRepair(relPath, deleteOrig, btn, idx) {
  if (btn) { btn.disabled = true; btn.textContent = 'Reparando...'; }
  try {
    const res = await fetch('/api/repair-corrupt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rel_path: relPath, delete_original: deleteOrig })
    });
    const d = await res.json();
    const row = document.getElementById('err-modal-row-' + idx);
    if (!res.ok) {
      if (btn) { btn.textContent = 'No reparable'; }
      if (row) row.style.borderColor = '#f85149';
    } else {
      if (row) {
        row.style.borderColor = '#3fb950';
        row.style.opacity = '0.6';
      }
      if (btn) btn.textContent = 'Reparado (' + (d.rescued_packets || 0).toLocaleString() + ' pkts)';
      if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
    }
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Error red'; }
  }
}

async function handleErrModalForce(relPath, btn, idx) {
  if (btn) { btn.disabled = true; btn.textContent = 'Analizando...'; }
  try {
    const res = await fetch('/api/force-parse-timeout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rel_path: relPath })
    });
    const d = await res.json();
    const row = document.getElementById('err-modal-row-' + idx);
    if (!res.ok) {
      if (btn) { btn.disabled = false; btn.textContent = 'Reintentar'; }
    } else {
      if (row) {
        row.style.borderColor = '#3fb950';
        row.style.opacity = '0.6';
      }
      if (btn) btn.textContent = 'OK (' + (d.packets || 0).toLocaleString() + ' pkts)';
      if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
    }
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Error red'; }
  }
}\n
function ensureExportStatsHtmlButton() {
  if (document.getElementById('btn-export-stats-html')) return;
  const allBtns = Array.from(document.querySelectorAll('button'));
  const refreshBtn = allBtns.find(b =>
    b.textContent.trim().toLowerCase() === 'actualizar' &&
    (b.getAttribute('onclick') || '').includes('loadGlobalStats')
  );
  if (!refreshBtn || !refreshBtn.parentElement) return;

  const btn = document.createElement('button');
  btn.id = 'btn-export-stats-html';
  btn.className = 'secondary';
  btn.style.cssText = 'border-color:#58a6ff;color:#58a6ff;font-weight:bold;margin-right:8px;';
  btn.textContent = 'Exportar Estadísticas (.html)';
  btn.onclick = () => {
    window.location.href = '/api/export-stats-html';
  };
  refreshBtn.parentElement.insertBefore(btn, refreshBtn);
}

window.addEventListener('DOMContentLoaded', () => {
  ensureExportStatsHtmlButton();
});

function injectViewSniffButtonsInStats() {
  ensureExportStatsHtmlButton();
  const statsBox = document.getElementById('stats-content');
  if (!statsBox) return;

  // 1) Inyectar boton 'Ver Sniff' en cada fila de 'Ultimos archivos con error' (sin depender de clase CSS)
  const h4s = Array.from(statsBox.querySelectorAll('h4'));
  const errH4 = h4s.find(h => h.textContent.toLowerCase().includes('archivos con error'));
  if (errH4 && errH4.nextElementSibling) {
    const errRows = Array.from(errH4.nextElementSibling.children);
    for (const el of errRows) {
      if (el.dataset.hasViewSniffBtn) continue;
      const lines = (el.innerText || '').split('\n').map(s => s.trim()).filter(Boolean);
      const relPath = lines[0] || '';
      if (!relPath || (!relPath.includes('\\') && !relPath.includes('/'))) continue;
      el.dataset.hasViewSniffBtn = '1';
      el.style.display = 'flex';
      el.style.justifyContent = 'space-between';
      el.style.alignItems = 'center';
      el.style.gap = '10px';

      const wrap = document.createElement('div');
      wrap.style.cssText = 'flex:1;min-width:0;';
      while (el.firstChild) wrap.appendChild(el.firstChild);
      el.appendChild(wrap);

      const btn = document.createElement('button');
      btn.className = 'secondary';
      btn.style.cssText = 'font-size:11px;padding:4px 10px;border-color:#58a6ff;color:#58a6ff;flex-shrink:0;cursor:pointer;';
      btn.textContent = 'Ver Sniff';
      btn.onclick = () => openInspectSniffModal(relPath, el);
      el.appendChild(btn);
    }
  }

  // 2) Reconstruir siempre la columna derecha de Builds aunque loadGlobalStats() recargue el panel durante el parseo
  const targetH4 = h4s.find(h => h.textContent.toLowerCase().includes('paquetes erroneos') || h.textContent.toLowerCase().includes('sin estructura'));
  if (targetH4 && !document.getElementById('stats-bottom-two-col')) {
    if (typeof applyEnhancedStatsLayout === 'function') {
      applyEnhancedStatsLayout();
    }
    // Si window._buildStatsList quedo vacio tras recargar, reconstruirlo directamente desde las filas visibles de la izquierda
    if ((!window._buildStatsList || !window._buildStatsList.length) && document.getElementById('stats-left-col')) {
      const leftRows = Array.from(document.querySelectorAll('#stats-left-col .sniff-item'));
      const map = {};
      for (const r of leftRows) {
        const txt = r.innerText || '';
        const fnLine = txt.split('\n')[0] || '';
        const mB = fnLine.match(/(?:^|[_\-\s\.\\\/])(\d{4,6})(?:[_\-\s\.\\\/]|$)/);
        const b = mB ? mB[1] : 'Desconocida';
        const mErr = txt.match(/Errores:\s*([\d,\.]+)/i);
        const mSkip = txt.match(/Skipped:\s*([\d,\.]+)/i);
        const mNoSt = txt.match(/Sin estructura:\s*([\d,\.]+)/i);
        const num = (m) => m ? parseInt(m[1].replace(/[,\.]/g, ''), 10) || 0 : 0;
        if (!map[b]) map[b] = { build: b, sniffs: 0, skipped: 0, errors: 0, no_struct: 0 };
        map[b].sniffs += 1;
        map[b].errors += num(mErr);
        map[b].skipped += num(mSkip);
        map[b].no_struct += num(mNoSt);
      }
      const vals = Object.values(map);
      if (vals.length && typeof renderBuildStatsTable === 'function') {
        window._buildStatsList = vals;
        renderBuildStatsTable();
      }
    }
  }
}

async function openInspectSniffModal(relPath, sourceRowEl) {
  let modal = document.getElementById('inspect-sniff-detail-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'inspect-sniff-detail-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100002;align-items:center;justify-content:center;padding:20px;';
    document.body.appendChild(modal);
  }

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:720px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.8);">' +
      '<h3 style="margin:0 0 8px 0;font-size:16px;color:#58a6ff;word-break:break-all;">' + relPath + '</h3>' +
      '<div id="inspect-sniff-body" style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:14px;font-family:monospace;font-size:12px;color:#c9d1d9;min-height:110px;white-space:pre-wrap;word-break:break-all;">Analizando contenido real del archivo y ejecutando WowPacketParser...</div>' +
      '<div id="inspect-sniff-status" style="display:none;margin-top:10px;padding:8px 10px;border-radius:6px;font-size:12.5px;"></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;flex-wrap:wrap;">' +
        '<button id="btn-sniff-del-db" class="secondary" style="border-color:#d29922;color:#d29922;padding:6px 14px;">Borrar (solo BD)</button>' +
        '<button id="btn-sniff-del-total" class="danger" style="padding:6px 14px;">Borrar Total (BD + Disco)</button>' +
        '<button id="btn-sniff-close" class="secondary" style="padding:6px 14px;">Cerrar</button>' +
      '</div>' +
    '</div>';

  modal.style.display = 'flex';
  const bodyEl = document.getElementById('inspect-sniff-body');
  const statusEl = document.getElementById('inspect-sniff-status');
  const delDbBtn = document.getElementById('btn-sniff-del-db');
  const delTotalBtn = document.getElementById('btn-sniff-del-total');
  const closeBtn = document.getElementById('btn-sniff-close');

  closeBtn.onclick = () => { modal.style.display = 'none'; };

  const execDelete = async (deleteDisk) => {
    if (deleteDisk && !confirm('¿Eliminar DEFINITIVAMENTE este archivo de la base de datos Y del disco duro (L:\\sniffs)?')) return;
    delDbBtn.disabled = true;
    delTotalBtn.disabled = true;
    try {
      const res = await fetch('/api/delete-error-sniff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rel_path: relPath, delete_disk: deleteDisk })
      });
      if (res.ok) {
        const d = await res.json();
        statusEl.style.display = 'block';
        statusEl.style.background = '#0f291e';
        statusEl.style.color = '#3fb950';
        statusEl.textContent = d.disk_removed ? 'Eliminado de la base de datos y del disco duro.' : 'Registro eliminado de la base de datos.';
        if (sourceRowEl) sourceRowEl.style.opacity = '0.3';
        if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
      }
    } catch (e) {
      delDbBtn.disabled = false;
      delTotalBtn.disabled = false;
    }
  };

  delDbBtn.onclick = () => execDelete(false);
  delTotalBtn.onclick = () => execDelete(true);

  try {
    const res = await fetch('/api/diagnose-sniff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rel_path: relPath })
    });
    const d = await res.json();
    if (!res.ok) {
      bodyEl.textContent = 'Error: ' + (d.detail || 'No se pudo leer el archivo');
    } else if (d.summary) {
      bodyEl.textContent = 'Tamaño en disco: ' + (d.disk_mb || 0) + ' MB\n' + d.summary;
    } else {
      bodyEl.textContent =
        'Tamaño comprimido: ' + d.disk_mb + ' MB\n' +
        'Contenido interno: ' + d.inner_files + '\n' +
        'Cabecera (Hex):    ' + d.header_hex + '\n' +
        'Vista previa:      ' + d.ascii_preview + '\n' +
        '--------------------------------------------------\n' +
        d.wpp_output;
    }
  } catch (e) {
    bodyEl.textContent = 'Error de red al inspeccionar el sniff: ' + e;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const statsBox = document.getElementById('stats-content');
  if (statsBox) {
    const obs = new MutationObserver(() => injectViewSniffButtonsInStats());
    obs.observe(statsBox, { childList: true, subtree: true });
  }
});