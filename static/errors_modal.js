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
}