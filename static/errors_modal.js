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
  const rowsHtml = list.map((rawItem) => {
    const m = rawItem.match(/^(.*?)(?:\s+\[([^\]]+)\])?\s*\(([^()]+)\)\s*$/);
    const relPath = m ? m[1].trim() : rawItem.trim();
    const sizeTag = (m && m[2]) ? m[2].trim() : '';
    const reason = (m && m[3]) ? m[3].trim() : 'Error de parseo';
    const encPath = encodeURIComponent(relPath);
    return (
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;background:#0d1117;border:1px solid #21262d;border-radius:6px;margin-bottom:6px;flex-wrap:wrap;">' +
        '<div style="flex:1;min-width:220px;font-family:monospace;font-size:12px;word-break:break-all;">' +
          '<div style="color:#e6edf3;font-weight:bold;">' + relPath + (sizeTag ? ' <span style="color:#58a6ff;">[' + sizeTag + ']</span>' : '') + '</div>' +
          '<div style="color:#f85149;font-size:11px;margin-top:2px;">' + reason + '</div>' +
        '</div>' +
        '<button class="secondary" style="font-size:11px;padding:4px 10px;border-color:#58a6ff;color:#58a6ff;" data-enc="' + encPath + '" onclick="openInspectSniffModal(decodeURIComponent(this.dataset.enc), null)">Ver Sniff</button>' +
      '</div>'
    );
  }).join('');

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:780px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.75);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<h3 style="margin:0;font-size:17px;color:#f85149;">Sniffs con Errores (' + list.length + ')</h3>' +
        '<button class="secondary" style="padding:4px 12px;" onclick="document.getElementById(\'partial-errors-html-modal\').style.display=\'none\'">Cerrar</button>' +
      '</div>' +
      '<div style="max-height:440px;overflow-y:auto;">' + rowsHtml + '</div>' +
    '</div>';
  modal.style.display = 'flex';
}

function getAllVisibleErrorEntries() {
  const statsItems = Array.from(document.querySelectorAll('#stats-content .sniff-item')).filter(el => el.querySelector('button[data-enc]'));
  if (statsItems.length > 0) {
    return statsItems.map(el => {
      const btn = el.querySelector('button[data-enc]');
      return { relPath: decodeURIComponent(btn.dataset.enc), rowEl: el };
    });
  }
  const list = window._latestPartialErrorsList || [];
  return list.map(rawItem => {
    const m = rawItem.match(/^(.*?)(?:\s+\[([^\]]+)\])?\s*\(([^()]+)\)\s*$/);
    return { relPath: m ? m[1].trim() : rawItem.trim(), rowEl: null };
  });
}
async function openInspectSniffModal(relPath, sourceRowEl) {
  let modal = document.getElementById('inspect-sniff-detail-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'inspect-sniff-detail-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100002;align-items:center;justify-content:center;padding:20px;';
    document.body.appendChild(modal);
  }

  const entries = getAllVisibleErrorEntries();
  const curIdx = entries.findIndex(e => e.relPath === relPath);
  const totalCount = entries.length;
  const hasPrev = curIdx > 0;
  const hasNext = curIdx !== -1 && curIdx < totalCount - 1;
  const posLabel = curIdx !== -1 ? ((curIdx + 1) + ' / ' + totalCount) : '';

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:760px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.8);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">' +
        '<h3 style="margin:0;font-size:15px;color:#58a6ff;word-break:break-all;flex:1;min-width:200px;">' + relPath + '</h3>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">' +
          (posLabel ? '<span style="font-family:monospace;font-size:12px;color:#8b949e;">' + posLabel + '</span>' : '') +
          '<span id="inspect-sniff-badge" style="padding:3px 9px;border-radius:12px;font-size:11px;font-weight:bold;background:#21262d;color:#8b949e;">ANALIZANDO...</span>' +
        '</div>' +
      '</div>' +
      '<div id="inspect-sniff-body" style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:14px;font-family:monospace;font-size:12px;color:#c9d1d9;min-height:110px;max-height:360px;overflow-y:auto;white-space:pre-wrap;word-break:break-all;">Analizando contenido real del archivo y ejecutando WowPacketParser...</div>' +
      '<div id="inspect-sniff-status" style="display:none;margin-top:10px;padding:8px 10px;border-radius:6px;font-size:12.5px;"></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap;">' +
        '<div style="display:flex;gap:8px;">' +
          '<button id="btn-sniff-prev" class="secondary" style="padding:6px 12px;"' + (hasPrev ? '' : ' disabled') + '>◀ Anterior</button>' +
          '<button id="btn-sniff-next" class="secondary" style="padding:6px 12px;"' + (hasNext ? '' : ' disabled') + '>Siguiente ▶</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button id="btn-sniff-open-dir" class="secondary" style="border-color:#58a6ff;color:#58a6ff;padding:6px 14px;">Abrir Carpeta</button>' +
          '<button id="btn-sniff-repair" class="secondary" style="border-color:#3fb950;color:#3fb950;padding:6px 14px;">Intentar Reparar</button>' +
          '<button id="btn-sniff-del-db" class="secondary" style="border-color:#d29922;color:#d29922;padding:6px 14px;">Borrar (solo BD)</button>' +
          '<button id="btn-sniff-del-total" class="danger" style="padding:6px 14px;">Borrar Total (BD + Disco)</button>' +
          '<button id="btn-sniff-close" class="secondary" style="padding:6px 14px;">Cerrar</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  modal.style.display = 'flex';
  const bodyEl = document.getElementById('inspect-sniff-body');
  const statusEl = document.getElementById('inspect-sniff-status');
  const prevBtn = document.getElementById('btn-sniff-prev');
  const nextBtn = document.getElementById('btn-sniff-next');
  const repairBtn = document.getElementById('btn-sniff-repair');
  const delDbBtn = document.getElementById('btn-sniff-del-db');
  const delTotalBtn = document.getElementById('btn-sniff-del-total');
  const closeBtn = document.getElementById('btn-sniff-close');

  const goPrev = () => { if (hasPrev) openInspectSniffModal(entries[curIdx - 1].relPath, entries[curIdx - 1].rowEl); };
  const goNext = () => { if (hasNext) openInspectSniffModal(entries[curIdx + 1].relPath, entries[curIdx + 1].rowEl); };

  prevBtn.onclick = goPrev;
  nextBtn.onclick = goNext;
  closeBtn.onclick = () => { modal.style.display = 'none'; };
  let currentTargetPath = relPath;
  const openDirBtn = document.getElementById('btn-sniff-open-dir');
  if (openDirBtn) {
    openDirBtn.onclick = async () => {
      await fetch('/api/open-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rel_path: currentTargetPath })
      });
    };
  }

  window._inspectKeyHandler = (ev) => {
    if (modal.style.display !== 'flex') return;
    if (ev.key === 'ArrowLeft') goPrev();
    else if (ev.key === 'ArrowRight') goNext();
    else if (ev.key === 'Escape') modal.style.display = 'none';
  };
  if (!window._boundInspectKeys) {
    window._boundInspectKeys = true;
    document.addEventListener('keydown', (ev) => {
      if (typeof window._inspectKeyHandler === 'function') window._inspectKeyHandler(ev);
    });
  }
  repairBtn.onclick = async () => {
    repairBtn.disabled = true;
    repairBtn.textContent = 'Reparando...';
    statusEl.style.display = 'block';
    statusEl.style.background = '#1f2937';
    statusEl.style.color = '#93c5fd';
    statusEl.textContent = 'Reparando cabecera/paquetes y reindexando...';
    try {
      const res = await fetch('/api/repair-corrupt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rel_path: relPath, delete_original: false })
      });
      const d = await res.json();
      if (res.ok) {
        statusEl.style.background = '#0f291e';
        statusEl.style.color = '#3fb950';
        if (d.fixed_rel_path) currentTargetPath = d.fixed_rel_path;
        statusEl.textContent = '¡Reparado! Paquetes rescatados: ' + (d.rescued_packets || 0).toLocaleString() + (d.fixed_rel_path ? ' -> ' + d.fixed_rel_path : '');
        repairBtn.textContent = 'Reparado';
        const badge = document.getElementById('inspect-sniff-badge');
        if (badge) {
          badge.textContent = 'REPARADO';
          badge.style.background = '#1f2937';
          badge.style.color = '#58a6ff';
          badge.style.border = '1px solid #58a6ff';
        }
        if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
      } else {
        statusEl.style.background = '#2d1215';
        statusEl.style.color = '#f85149';
        statusEl.textContent = 'No reparable: ' + (d.detail || 'Error');
        repairBtn.disabled = true;
        repairBtn.style.opacity = '0.45';
        repairBtn.textContent = 'Irreparable';
        const badge = document.getElementById('inspect-sniff-badge');
        if (badge) {
          badge.textContent = 'IRREPARABLE';
          badge.style.background = '#2d1215';
          badge.style.color = '#f85149';
          badge.style.border = '1px solid #f85149';
        }
        if (sourceRowEl) {
          const errSpan = sourceRowEl.querySelector('span');
          if (errSpan) errSpan.textContent = 'Irreparable (cabecera PKT dañada / 0 paquetes rescatables).';
        }
      }
    } catch (e) {
      statusEl.textContent = 'Error de red: ' + e;
      repairBtn.disabled = false;
    }
  };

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
      const badge = document.getElementById('inspect-sniff-badge');
      if (badge) {
        const st = d.repair_state || 'IRREPARABLE';
        badge.textContent = st;
        if (st === 'YA REPARADO') {
          badge.style.background = '#0c2d6b';
          badge.style.color = '#79c0ff';
          badge.style.border = '1px solid #388bfd';
          repairBtn.disabled = true;
          repairBtn.style.opacity = '0.45';
          repairBtn.textContent = 'Ya Reparado';
          delTotalBtn.textContent = 'Borrar Roto (BD + Disco)';
          if (d.repaired_sibling) {
            statusEl.style.display = 'block';
            statusEl.style.background = '#0c2d6b';
            statusEl.style.color = '#79c0ff';
            statusEl.style.border = '1px solid #388bfd';
            statusEl.innerHTML = '<strong>✔ Par reparado encontrado:</strong> ' + d.repaired_sibling.filename + ' (' + d.repaired_sibling.size_mb + ' MB) — ' + (d.repaired_sibling.indexed ? '<strong>Indexado en BD</strong>' : 'Pendiente de indexar') + '. Ya puedes borrar este archivo roto.';
          }
        } else if (st === 'REPARABLE') {
          badge.style.background = '#0f291e';
          badge.style.color = '#3fb950';
          badge.style.border = '1px solid #2ea043';
        } else if (st === 'BUILD INCOMPATIBLE') {
          badge.style.background = '#2b2111';
          badge.style.color = '#d29922';
          badge.style.border = '1px solid #d29922';
          repairBtn.disabled = true;
          repairBtn.style.opacity = '0.45';
          repairBtn.title = 'Esta build requiere una version mas reciente de WowPacketParser.exe';
          delTotalBtn.disabled = true;
          delTotalBtn.style.opacity = '0.4';
          delTotalBtn.title = 'Protegido: build valida pendiente de soporte en WowPacketParser.exe';
        } else if (st === 'NO ES SNIFF') {
          badge.style.background = '#221c35';
          badge.style.color = '#a371f7';
          badge.style.border = '1px solid #8957e5';
          repairBtn.disabled = true;
          repairBtn.style.opacity = '0.45';
          repairBtn.title = 'Este archivo no es una captura de paquetes de red';
        } else {
          badge.style.background = '#2d1215';
          badge.style.color = '#f85149';
          badge.style.border = '1px solid #f85149';
          repairBtn.disabled = true;
          repairBtn.style.opacity = '0.45';
        }
      }
      bodyEl.textContent =
        'Diagnóstico:       ' + (d.repair_hint || '') + '\n' +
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

window.openInspectSniffModal = openInspectSniffModal;
window.openPartialErrorsHtmlModal = openPartialErrorsHtmlModal;