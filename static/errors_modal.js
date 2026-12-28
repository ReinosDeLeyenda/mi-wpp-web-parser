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

function isEntryIncompatibleBuild(entry) {
  const txt = (entry.errText || '').toLowerCase();
  if (txt.includes('build no compatible') || txt.includes('build incompatible')) return true;
  const norm = (entry.relPath || '').replace(/\\/g, '/').toLowerCase();
  const m = norm.match(/(?:^|[_\-\s\.\/])(\d{5,6})(?:[_\-\s\.\/]|$)/);
  const b = m ? parseInt(m[1], 10) : 0;
  if (norm.startsWith('v1/') && b > 69876) return true;
  if (norm.startsWith('v12/') && b > 65390) return true;
  return false;
}

function getAllVisibleErrorEntries() {
  const statsItems = Array.from(document.querySelectorAll('#stats-content .sniff-item')).filter(el => el.querySelector('button[data-enc]'));
  if (statsItems.length > 0) {
    return statsItems.map(el => {
      const btn = el.querySelector('button[data-enc]');
      const errSpan = el.querySelector('span');
      return { relPath: decodeURIComponent(btn.dataset.enc), rowEl: el, errText: errSpan ? errSpan.textContent : '' };
    });
  }
  const list = window._latestPartialErrorsList || [];
  return list.map(rawItem => {
    const m = rawItem.match(/^(.*?)(?:\s+\[([^\]]+)\])?\s*\(([^()]+)\)\s*$/);
    return { relPath: m ? m[1].trim() : rawItem.trim(), rowEl: null, errText: (m && m[3]) ? m[3].trim() : '' };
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
          '<button id="btn-sniff-skip-incompat" class="secondary" style="padding:6px 12px;border-color:#d29922;color:#d29922;"' + (hasNext ? '' : ' disabled') + '>Saltar Build Incompatible ⏭</button>' +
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
  const skipIncompatBtn = document.getElementById('btn-sniff-skip-incompat');
  if (skipIncompatBtn) {
    skipIncompatBtn.onclick = () => {
      for (let i = curIdx + 1; i < entries.length; i++) {
        if (!isEntryIncompatibleBuild(entries[i])) {
          openInspectSniffModal(entries[i].relPath, entries[i].rowEl);
          return;
        }
      }
      statusEl.style.display = 'block';
      statusEl.style.background = '#2b2111';
      statusEl.style.color = '#d29922';
      statusEl.textContent = 'No quedan más archivos dañados o no-sniff después de este (el resto son builds incompatibles).';
    };
  }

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
          badge.textContent = 'ROTO / CORRUPTO';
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
        const st = d.repair_state || 'ROTO / CORRUPTO';
        if (sourceRowEl && d.repair_hint) { const sp = sourceRowEl.querySelector('span'); if (sp) sp.textContent = d.repair_hint; }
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
      if (d.media_type === 'image' && d.media_url) {
        const img = document.createElement('img');
        img.src = d.media_url;
        img.style.cssText = 'display:block;max-width:100%;max-height:300px;border-radius:6px;margin-top:10px;border:1px solid #30363d;';
        bodyEl.appendChild(img);
      } else if (d.media_type === 'video' && d.media_url) {
        const vid = document.createElement('video');
        vid.src = d.media_url + '&t=' + Date.now();
        vid.controls = true;
        vid.muted = true;
        vid.style.cssText = 'display:block;max-width:100%;max-height:300px;border-radius:6px;margin-top:10px;border:1px solid #30363d;';
        bodyEl.appendChild(vid);
      }
    }
  } catch (e) {
    bodyEl.textContent = 'Error de red al inspeccionar el sniff: ' + e;
  }
}

window.openInspectSniffModal = openInspectSniffModal;
window.openPartialErrorsHtmlModal = openPartialErrorsHtmlModal;

async function applyErrorTwoColumnLayout() {
  const statsBox = document.getElementById('stats-content');
  if (!statsBox || document.getElementById('err-two-col-wrapper')) return;

  const h4s = Array.from(statsBox.querySelectorAll('h4'));
  const errH4 = h4s.find(h => h.textContent.toLowerCase().includes('archivos con error'));
  if (!errH4 || !errH4.nextElementSibling) return;

  const listContainer = errH4.nextElementSibling;
  const grid = document.createElement('div');
  grid.id = 'err-two-col-wrapper';
  grid.style.cssText = 'display:grid;grid-template-columns:1.45fr 1fr;gap:14px;align-items:start;';

  const leftCol = document.createElement('div');
  leftCol.id = 'err-left-col';

  const rightCol = document.createElement('div');
  rightCol.id = 'err-right-col';
  rightCol.style.cssText = 'background:#12151c;border:1px solid #2c303a;border-radius:8px;padding:12px;';
  rightCol.innerHTML = '<div style="color:#8b949e;font-size:12px;">Calculando tipos de fallo más comunes...</div>';

  errH4.parentNode.insertBefore(grid, listContainer);
  leftCol.appendChild(listContainer);
  grid.appendChild(leftCol);
  grid.appendChild(rightCol);

  try {
    const res = await fetch('/api/error-breakdown');
    if (!res.ok) return;
    const d = await res.json();
    const colorMap = {
      'Build incompatible': '#d29922',
      'Roto / Corrupto': '#f85149',
      'No es Sniff (.sql / media / vacio)': '#a371f7',
      'Timeout WPP': '#58a6ff',
      'Otros errores': '#8b949e'
    };

    const rowsHtml = (d.items || []).map(it => {
      const col = colorMap[it.category] || '#e6edf3';
      return (
        '<div style="margin-bottom:10px;padding:8px 10px;background:#0d1117;border:1px solid #21262d;border-radius:6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:5px;">' +
            '<strong style="color:' + col + ';">' + it.category + '</strong>' +
            '<span style="font-family:monospace;color:#e6edf3;">' + it.count + ' <span style="color:#8b949e;">(' + it.pct + '%)</span></span>' +
          '</div>' +
          '<div style="height:6px;background:#161b22;border-radius:4px;overflow:hidden;">' +
            '<div style="height:100%;width:' + it.pct + '%;background:' + col + ';"></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    rightCol.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '<strong style="color:#e6edf3;font-size:13.5px;">Tipos de Fallo Más Comunes</strong>' +
        '<span style="font-family:monospace;font-size:11.5px;color:#8b949e;">Total: ' + (d.total || 0) + '</span>' +
      '</div>' +
      (rowsHtml || '<div style="color:#8b949e;font-size:12px;">' + (window._t ? _t('Sin errores registrados.') : 'Sin errores registrados.') + '</div>');
  } catch (e) {}
}

window.addEventListener('DOMContentLoaded', () => {
  const statsBox = document.getElementById('stats-content');
  if (statsBox) {
    const obs = new MutationObserver(() => applyErrorTwoColumnLayout());
    obs.observe(statsBox, { childList: true, subtree: true });
  }
});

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
      '<tr class="build-op-row" data-build="' + window._currentBuildOpStr + '" data-op="' + op.opcode + '" data-kind="' + topKind + '" style="border-bottom:1px solid #21262d;cursor:pointer;">' +
        '<td style="padding:6px;font-family:monospace;color:#79c0ff;font-weight:bold;">' + op.opcode + ' <span style="color:#8b949e;font-weight:normal;">(' + op.hex + ')</span></td>' +
        '<td style="padding:6px;text-align:right;color:#d29922;font-family:monospace;">' + op.skipped.toLocaleString() + '</td>' +
        '<td style="padding:6px;text-align:right;color:#f85149;font-family:monospace;">' + op.errors.toLocaleString() + '</td>' +
        '<td style="padding:6px;text-align:right;color:#a371f7;font-family:monospace;">' + op.no_struct.toLocaleString() + '</td>' +
      '</tr>'
    );
  }).join('');

  listCol.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
      '<span style="font-size:11px;color:#8b949e;">' + (window._t ? _t('Clic en cabecera para ordenar') : 'Clic en cabecera para ordenar') + ' (sniffs: ' + window._currentBuildScanned + ')</span>' +
      '<button id="btn-copy-bop-table" class="secondary" style="padding:2px 8px;font-size:11px;border-color:#58a6ff;color:#58a6ff;">' + (window._t ? _t('Copiar Tabla') : 'Copiar Tabla') + '</button>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;">' +
      '<thead><tr style="border-bottom:1px solid #30363d;color:#8b949e;font-size:11px;user-select:none;">' +
        '<th class="bop-sort-th" data-key="opcode" style="text-align:left;padding:5px;cursor:pointer;">Opcode' + arrow('opcode') + '</th>' +
        '<th class="bop-sort-th" data-key="skipped" style="text-align:right;padding:5px;cursor:pointer;color:#d29922;">Skipped' + arrow('skipped') + '</th>' +
        '<th class="bop-sort-th" data-key="errors" style="text-align:right;padding:5px;cursor:pointer;color:#f85149;">' + (window._t ? _t('Errores') : 'Errores') + arrow('errors') + '</th>' +
        '<th class="bop-sort-th" data-key="no_struct" style="text-align:right;padding:5px;cursor:pointer;color:#a371f7;">' + (window._t ? _t('Sin Est.') : 'Sin Est.') + arrow('no_struct') + '</th>' +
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
      copyTblBtn.textContent = (window._t ? _t('¡Copiado!') : '¡Copiado!');
      setTimeout(() => { copyTblBtn.textContent = 'Copiar Tabla'; }, 1500);
    };
  }
  const copyExBtn = document.getElementById('btn-copy-bop-example');
  if (copyExBtn) {
    copyExBtn.onclick = async () => {
      const exEl = document.getElementById('build-op-example-col');
      if (!exEl) return;
      await navigator.clipboard.writeText(exEl.textContent || '');
      copyExBtn.textContent = (window._t ? _t('¡Copiado!') : '¡Copiado!');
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
    document.body.appendChild(modal);
  }

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1120px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<h3 style="margin:0;font-size:17px;color:#58a6ff;">' + (window._t ? _t('Opcodes con Skipped, Errores y Sin Estructura') : 'Opcodes con Skipped, Errores y Sin Estructura') + ' — Build ' + buildStr + '</h3>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:nowrap;">' +
            '<button id="btn-toggle-hide-aiguess" class="secondary" style="padding:4px 9px;font-size:12px;border-color:#8b949e;color:#c9d1d9;white-space:nowrap;" title="\' + (window._t ? _t(\'Ocultar opcodes que ya tienen archivo en AI Guess\') : \'Ocultar opcodes que ya tienen archivo en AI Guess\') + \'">👁️ ' + (window._t ? _t('Ocultar AI Guess') : 'Ocultar AI Guess') + '</button>' +
            '<select id="sel-export-build-examples" style="padding:4px 8px;font-size:12px;width:auto;max-width:128px;background:#161b22;border:1px solid #3fb950;color:#3fb950;font-weight:bold;border-radius:6px;cursor:pointer;outline:none;">' +
                '<option value="">📥 Exportar ▾</option>' +
                '<option value="5">5 ejemplos por opcode (.txt)</option>' +
                '<option value="10">10 ejemplos por opcode (.txt)</option>' +
                '<option value="25">25 ejemplos por opcode (.txt)</option>' +
              '</select>' +
          '<button id="btn-refresh-build-op-modal" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#d29922;color:#d29922;">' + (window._t ? _t('Reanalizar') : 'Reanalizar') + '</button>' +
          '<button id="btn-close-build-op-modal" class="secondary" style="padding:4px 12px;">Cerrar</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1.38fr 1fr;gap:14px;align-items:start;">' +
        '<div id="build-op-list-col" style="max-height:460px;overflow-y:auto;background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:12px;font-size:12px;">' +
          '<div id="bop-prog-label" style="margin-bottom:6px;color:#c9d1d9;">' + (window._t ? _t('Analizando sniffs de la build') : 'Analizando sniffs de la build') + ' ' + buildStr + '...</div>' +
          '<div style="height:8px;background:#161b22;border-radius:4px;overflow:hidden;border:1px solid #30363d;">' +
            '<div id="bop-prog-bar" style="height:100%;width:8%;background:linear-gradient(90deg,#1f6feb,#58a6ff);transition:width 0.3s;"></div>' +
          '</div>' +
        '</div>' +
        '<div style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:10px;display:flex;flex-direction:column;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="font-size:11px;color:#8b949e;">Ejemplo de paquete</span>' +
            '<button id="btn-copy-bop-example" class="secondary" style="padding:2px 8px;font-size:11px;border-color:#58a6ff;color:#58a6ff;">' + (window._t ? _t('Copiar Ejemplo') : 'Copiar Ejemplo') + '</button>' +
          '</div>' +
          '<div id="build-op-example-col" style="max-height:425px;overflow-y:auto;font-family:monospace;font-size:11.5px;color:#c9d1d9;white-space:pre-wrap;word-break:break-all;">Haz clic en cualquier opcode de la izquierda para ver un ejemplo real del paquete.</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  modal.style.display = 'flex';
  const closeBtn = document.getElementById('btn-close-build-op-modal');
  const refBtn = document.getElementById('btn-refresh-build-op-modal');
  if (refBtn) refBtn.onclick = () => openBuildOpcodesModal(buildStr, true);
  const expExBtn = document.getElementById('btn-export-build-examples');
  if (expExBtn) {
    expExBtn.onclick = async () => {
      expExBtn.disabled = true;
      expExBtn.textContent = 'Generando .txt...';
      try {
        const r = await fetch('/api/export-build-examples/' + encodeURIComponent(buildStr));
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'build_' + buildStr + '_ejemplos_incidencias.txt';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        expExBtn.textContent = '¡Descargado!';
      } catch (e) {
        expExBtn.textContent = 'Error al exportar';
      } finally {
        setTimeout(() => { expExBtn.disabled = false; expExBtn.textContent = 'Exportar Ejemplos (.txt)'; }, 1800);
      }
    };
  }

  const pollTimer = setInterval(async () => {
    try {
      const pr = await fetch('/api/build-opcodes-progress/' + encodeURIComponent(buildStr));
      if (!pr.ok) return;
      const pd = await pr.json();
      const lbl = document.getElementById('bop-prog-label');
      const bar = document.getElementById('bop-prog-bar');
      if (lbl) lbl.textContent = 'Analizando sniff ' + (pd.done + 1 > pd.total && pd.total > 0 ? pd.total : pd.done + 1) + '/' + (pd.total || '?') + ': ' + (pd.current || '');
      if (bar) bar.style.width = Math.min(100, Math.max(8, pd.pct || 8)) + '%';
    } catch (e) {}
  }, 400);

  if (closeBtn) closeBtn.onclick = () => { clearInterval(pollTimer); modal.style.display = 'none'; };

  const listCol = document.getElementById('build-op-list-col');

  try {
    const res = await fetch('/api/build-opcodes/' + encodeURIComponent(buildStr) + (forceRefresh ? '?refresh=true' : ''));
    clearInterval(pollTimer);
    const d = await res.json();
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
    listCol.innerHTML = '<div style="color:#f85149;">Error cargando opcodes: ' + e + '</div>';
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
    if (d.example) {
      exCol.textContent =
        'Archivo: ' + d.example.source_file + '\n' +
        'Opcode:  ' + d.example.opcode + ' (' + d.example.hex + ') [' + d.example.kind + ']\n' +
        '--------------------------------------------------\n' +
        d.example.packet_text;
    } else {
      exCol.textContent = 'No se pudo extraer un ejemplo de texto para ' + opcodeName + '.';
    }
  } catch (e) {
    exCol.textContent = 'Error de red: ' + e;
  }
}

window.openBuildOpcodesModal = openBuildOpcodesModal;
window.loadBuildOpcodeExample = loadBuildOpcodeExample;


(function initSearchLoadingSpinner() {
  if (window._wppSearchSpinnerInit) return;
  window._wppSearchSpinnerInit = true;

  const style = document.createElement('style');
  style.textContent = `
    @keyframes wppSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .wpp-center-spinner {
      width: 52px;
      height: 52px;
      border: 4px solid rgba(88, 166, 255, 0.22);
      border-top-color: #58a6ff;
      border-radius: 50%;
      animation: wppSpin 0.75s linear infinite;
    }
  `;
  document.head.appendChild(style);

  let activeSearchRequests = 0;

  window.setCenterSearchOverlay = function(visible, labelText) {
    let overlay = document.getElementById('wpp-center-search-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'wpp-center-search-overlay';
      overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.75);backdrop-filter:blur(2px);z-index:2147483647;align-items:center;justify-content:center;';
      overlay.innerHTML =
        '<div style="background:#161b22;border:1px solid #30363d;border-radius:14px;padding:28px 36px;display:flex;flex-direction:column;align-items:center;gap:14px;box-shadow:0 16px 40px rgba(0,0,0,0.85);">' +
          '<div class="wpp-center-spinner"></div>' +
          '<div id="wpp-search-spinner-text" style="color:#e6edf3;font-size:14.5px;font-weight:600;">' + (window._t ? _t((window._t ? _t('Buscando en sniffs...') : 'Buscando en sniffs...')) : (window._t ? _t('Buscando en sniffs...') : 'Buscando en sniffs...')) + '</div>' +
        '</div>';
      document.body.appendChild(overlay);
    }
    const txtEl = document.getElementById('wpp-search-spinner-text');
    if (txtEl && labelText) txtEl.textContent = labelText;
    overlay.style.display = visible ? 'flex' : 'none';
  };

  // 1) Envolver directamente window.runSearch() de app.js
  const hookRunSearch = () => {
    if (typeof window.runSearch === 'function' && !window.runSearch._wrappedSpinner) {
      const origRunSearch = window.runSearch;
      const wrapped = async function() {
        activeSearchRequests++;
        window.setCenterSearchOverlay(true, (window._t ? _t('Buscando en sniffs...') : 'Buscando en sniffs...'));
        try {
          return await origRunSearch.apply(this, arguments);
        } finally {
          activeSearchRequests = Math.max(0, activeSearchRequests - 1);
          if (activeSearchRequests === 0) window.setCenterSearchOverlay(false);
        }
      };
      wrapped._wrappedSpinner = true;
      window.runSearch = wrapped;
    }
  };
  hookRunSearch();
  window.addEventListener('DOMContentLoaded', hookRunSearch);

  // 2) Interceptar tambien llamadas fetch de busqueda y extraccion de paquetes
  const origFetch = window.fetch;
  window.fetch = function(input, init) {
    const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const isSearchOrPacket =
      url.includes('/api/expansion-counts') ||
      url.includes('/api/files') ||
      url.includes('/api/search') ||
      url.includes('/api/packets');

    if (isSearchOrPacket) {
      activeSearchRequests++;
      window.setCenterSearchOverlay(true, url.includes('/api/packets') ? (window._t ? _t('Extrayendo paquetes del sniff...') : 'Extrayendo paquetes del sniff...') : (window._t ? _t('Buscando en sniffs...') : 'Buscando en sniffs...'));
    }
    return origFetch.apply(this, arguments).finally(() => {
      if (isSearchOrPacket) {
        activeSearchRequests = Math.max(0, activeSearchRequests - 1);
        if (activeSearchRequests === 0) window.setCenterSearchOverlay(false);
      }
    });
  };
})();

(function () {
  async function triggerBuildMassExport(buildStr, perOp, selEl) {
    if (!buildStr || !perOp) return;
    const checkedBoxes = Array.from(document.querySelectorAll('#build-op-list-col input.bop-row-chk:checked')).filter(cb => { const tr = cb.closest('tr'); return !tr || tr.style.display !== 'none'; });
    if (checkedBoxes.length === 0) {
      alert('Marca al menos un opcode de la lista de la izquierda para exportar.');
      selEl.selectedIndex = 0;
      return;
    }
    const selectedOps = checkedBoxes.map(cb => cb.value).join(',');
    const origText = selEl.options[0].textContent;
    selEl.disabled = true;
    selEl.options[0].textContent = `⏳ Exportando (${checkedBoxes.length} ops)...`;
    selEl.selectedIndex = 0;
    try {
      const urlApi = `/api/export-build-examples/${encodeURIComponent(buildStr)}?per_opcode=${encodeURIComponent(perOp)}&opcodes=${encodeURIComponent(selectedOps)}`;
      const r = await fetch(urlApi);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ejemplos_build_${buildStr}_${checkedBoxes.length}ops_${perOp}ej.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Error exportando ejemplos: ' + e);
    } finally {
      selEl.disabled = false;
      selEl.options[0].textContent = origText;
    }
  }

  function enhanceBuildOpcodeTableCheckboxes() {
    const listCol = document.getElementById('build-op-list-col');
    if (!listCol) return;
    const table = listCol.querySelector('table');
    if (!table) return;

    // 1. Añadir checkbox "Seleccionar todo" a la izquierda del titulo "Opcode"
    const firstTh = table.querySelector('thead th');
    if (firstTh && !firstTh.querySelector('#bop-select-all-chk')) {
      const allChk = document.createElement('input');
      allChk.type = 'checkbox';
      allChk.id = 'bop-select-all-chk';
      allChk.title = 'Seleccionar / Deseleccionar todos';
      allChk.style.cssText = 'margin-right:8px;vertical-align:middle;cursor:pointer;accent-color:#3fb950;';
      allChk.onclick = (ev) => {
        ev.stopPropagation();
        table.querySelectorAll('tbody input.bop-row-chk').forEach(cb => {
          cb.checked = allChk.checked;
        });
      };
      firstTh.insertBefore(allChk, firstTh.firstChild);
    }

    // 2. Añadir checkbox a la izquierda de cada fila de opcode
    table.querySelectorAll('tbody tr').forEach(tr => {
      const firstTd = tr.querySelector('td');
      if (!firstTd || firstTd.querySelector('input.bop-row-chk')) return;
      const rawText = (firstTd.textContent || '').trim();
      const opName = rawText.split(/\s+/)[0] || '';
      if (!opName) return;

      const rowChk = document.createElement('input');
      rowChk.type = 'checkbox';
      rowChk.className = 'bop-row-chk';
      rowChk.value = opName;
      rowChk.style.cssText = 'margin-right:8px;vertical-align:middle;cursor:pointer;accent-color:#3fb950;';
      rowChk.onclick = (ev) => {
        ev.stopPropagation();
        const allChk = document.getElementById('bop-select-all-chk');
        if (allChk) {
          const allBoxes = Array.from(table.querySelectorAll('tbody input.bop-row-chk'));
          allChk.checked = allBoxes.length > 0 && allBoxes.every(b => b.checked);
        }
      };
      firstTd.insertBefore(rowChk, firstTd.firstChild);
    });
  }

  setInterval(() => {
    // Conectar desplegable "📥 Exportar ▾"
    const topSel = document.getElementById('sel-export-build-examples');
    if (topSel && !topSel.dataset.bound) {
      topSel.dataset.bound = '1';
      topSel.onchange = () => {
        const val = topSel.value;
        if (val) triggerBuildMassExport(window._currentBuildOpStr || '', val, topSel);
      };
    }

    // Eliminar boton morado "Exportar Opcode" si existe
    const singleSel = document.getElementById('sel-export-single-bop-examples');
    if (singleSel) singleSel.remove();
    const singleBtn = document.getElementById('btn-export-single-bop-examples');
    if (singleBtn) singleBtn.remove();

    // Inyectar checkboxes en la tabla
    enhanceBuildOpcodeTableCheckboxes();
  }, 250);
})();


  window._hideAiGuessInModal = false;
  window._aiGuessModalSet = null;

  async function ensureAiGuessSetForBuild(buildStr) {
    if (window._aiGuessModalSet && window._aiGuessModalSet._build === buildStr && window._aiGuessModalSet.set.size > 0) {
      return window._aiGuessModalSet.set;
    }
    const set = new Set();
    const addEntry = (k, v) => {
      const ku = String(k || '').trim().toUpperCase().replace(/^(SMSG|CMSG):/, '');
      if (ku) {
        set.add(ku);
        if (ku.startsWith('OP_')) set.add(ku.slice(3));
        else if (/^\d+$/.test(ku)) set.add('OP_' + ku);
      }
      if (typeof v === 'string') {
        const vu = v.trim().toUpperCase();
        set.add(vu);
        if (vu.startsWith('OP_')) set.add(vu.slice(3));
      } else if (v && typeof v === 'object') {
        if (v.hex) set.add(String(v.hex).trim().toUpperCase());
        if (v.opcode) {
          const ou = String(v.opcode).trim().toUpperCase();
          set.add(ou);
          if (ou.startsWith('OP_')) set.add(ou.slice(3));
        }
        if (v.title) {
          const hm = String(v.title).match(/0x[0-9A-Fa-f]{1,4}/i);
          if (hm) set.add(hm[0].toUpperCase());
        }
      }
    };
    try {
      const r = await fetch('/api/ai-guessed-catalog');
      if (r.ok) {
        const cat = await r.json();
        const bNum = (String(buildStr).match(/\d{4,6}/) || [String(buildStr)])[0];
        let target = cat[bNum] || cat[String(buildStr)];
        if (!target && cat && typeof cat === 'object') {
          for (const val of Object.values(cat)) {
            if (val && typeof val === 'object' && (val[bNum] || val[String(buildStr)])) {
              target = val[bNum] || val[String(buildStr)];
              break;
            }
          }
        }
        if (Array.isArray(target)) {
          target.forEach(item => addEntry(typeof item === 'string' ? item : (item.opcode || item.name), item));
        } else if (target && typeof target === 'object') {
          for (const [k, v] of Object.entries(target)) {
            if ((k === 'SMSG' || k === 'CMSG') && v && typeof v === 'object') {
              if (Array.isArray(v)) v.forEach(it => addEntry(it, it));
              else Object.entries(v).forEach(([k2, v2]) => addEntry(k2, v2));
            } else {
              addEntry(k, v);
            }
          }
        }
      }
    } catch (e) {}
    window._aiGuessModalSet = { _build: buildStr, set };
    return set;
  }

  async function applyHideAiGuessFilter() {
    const listCol = document.getElementById('build-op-list-col');
    const btn = document.getElementById('btn-toggle-hide-aiguess');
    if (!listCol) return;
    const hide = !!window._hideAiGuessInModal;
    if (btn) {
      btn.style.borderColor = hide ? '#3fb950' : '#8b949e';
      btn.style.color = hide ? '#3fb950' : '#c9d1d9';
      btn.textContent = hide ? '🙈 Mostrando solo Missing' : '👁️ Ocultar AI Guess';
    }
    const gSet = hide ? await ensureAiGuessSetForBuild(window._currentBuildOpStr || '') : new Set();
    let hiddenCnt = 0;
    listCol.querySelectorAll('tr.build-op-row').forEach(tr => {
      const opRaw = String(tr.dataset.op || '').trim().toUpperCase();
      const noPref = opRaw.startsWith('OP_') ? opRaw.slice(3) : opRaw;
      const hexM = tr.textContent.match(/\((0x[0-9A-Fa-f]+)\)/);
      const hx = hexM ? hexM[1].toUpperCase() : '';
      const isGuessed = hide && (gSet.has(opRaw) || gSet.has(noPref) || gSet.has('OP_' + noPref) || (hx && gSet.has(hx)));
      tr.style.display = isGuessed ? 'none' : '';
      const chk = tr.querySelector('input.bop-row-chk');
      if (chk && isGuessed) chk.checked = false;
      if (isGuessed) hiddenCnt++;
    });
    if (hide) {
      const visChks = Array.from(listCol.querySelectorAll('tr.build-op-row')).filter(tr => tr.style.display !== 'none').map(tr => tr.querySelector('input.bop-row-chk')).filter(Boolean);
      if (visChks.length > 0 && !visChks.some(c => c.checked)) {
        visChks.slice(0, 35).forEach(c => { c.checked = true; });
      }
    }
  }

  setInterval(() => {
    const hideBtn = document.getElementById('btn-toggle-hide-aiguess');
    if (hideBtn && !hideBtn.dataset.bound) {
      hideBtn.dataset.bound = '1';
      hideBtn.onclick = async () => {
        window._hideAiGuessInModal = !window._hideAiGuessInModal;
        await applyHideAiGuessFilter();
      };
    }
    if (window._hideAiGuessInModal) {
      applyHideAiGuessFilter();
    }
  }, 350);
