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
      (rowsHtml || '<div style="color:#8b949e;font-size:12px;">Sin errores registrados.</div>');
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
      '<span style="font-size:11px;color:#8b949e;">Clic en cabecera para ordenar (sniffs: ' + window._currentBuildScanned + ')</span>' +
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
    document.body.appendChild(modal);
  }

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:960px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<h3 style="margin:0;font-size:17px;color:#58a6ff;">Opcodes con Skipped, Errores y Sin Estructura — Build ' + buildStr + '</h3>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<select id="sel-export-build-examples" style="padding:4px 8px;font-size:12px;background:#161b22;border:1px solid #3fb950;color:#3fb950;font-weight:bold;border-radius:6px;cursor:pointer;outline:none;">' +
              '<option value="">📥 Exportar Build (por Opcode) ▾</option>' +
              '<option value="5">5 ejemplos por opcode (.txt)</option>' +
              '<option value="10">10 ejemplos por opcode (.txt)</option>' +
              '<option value="25">25 ejemplos por opcode (.txt)</option>' +
            '</select>' +
          '<button id="btn-refresh-build-op-modal" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#d29922;color:#d29922;">Reanalizar</button>' +
          '<button id="btn-close-build-op-modal" class="secondary" style="padding:4px 12px;">Cerrar</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1.1fr 1fr;gap:14px;align-items:start;">' +
        '<div id="build-op-list-col" style="max-height:460px;overflow-y:auto;background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:12px;font-size:12px;">' +
          '<div id="bop-prog-label" style="margin-bottom:6px;color:#c9d1d9;">Analizando sniffs de la build ' + buildStr + '...</div>' +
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
          '<div id="wpp-search-spinner-text" style="color:#e6edf3;font-size:14.5px;font-weight:600;">Buscando en sniffs...</div>' +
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
        window.setCenterSearchOverlay(true, 'Buscando en sniffs...');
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
      window.setCenterSearchOverlay(true, url.includes('/api/packets') ? 'Extrayendo paquetes del sniff...' : 'Buscando en sniffs...');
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
    const origText = selEl.options[0].textContent;
    selEl.disabled = true;
    selEl.options[0].textContent = `⏳ Generando (${perOp}/op)...`;
    selEl.selectedIndex = 0;
    try {
      let exclParam = '';
      if (window._hideAiGuessedOpcodes && window.WPP_AI_GUESS && typeof window.WPP_AI_GUESS.getGuessedInfo === 'function') {
        const guessedOps = (window._currentBuildOpsList || [])
          .map(o => o.opcode)
          .filter(op => window.WPP_AI_GUESS.getGuessedInfo(buildStr, op)?.isGuessed);
        if (guessedOps.length) {
          exclParam = `&exclude_opcodes=${encodeURIComponent(guessedOps.join(','))}`;
        }
      }
      const excl = window._getExcludedGuessedOpcodesParam ? window._getExcludedGuessedOpcodesParam() : '';
      const r = await fetch(`/api/export-build-examples/${encodeURIComponent(buildStr)}?per_opcode=${encodeURIComponent(perOp)}${excl}`);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ejemplos_build_${buildStr}_${perOp}_por_opcode.txt`;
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

  setInterval(() => {
    // 1. Conectar desplegable masivo de la cabecera
    const topSel = document.getElementById('sel-export-build-examples');
    if (topSel && !topSel.dataset.bound) {
      topSel.dataset.bound = '1';
      topSel.onchange = () => {
        const val = topSel.value;
        if (val) triggerBuildMassExport(window._currentBuildOpStr || '', val, topSel);
      };
    }

    // 2. Reemplazar el boton individual por un desplegable (5 / 10 / 25) junto a Copiar Ejemplo
    const copyBtn = document.getElementById('btn-copy-bop-example');
    if (copyBtn && copyBtn.parentElement) {
      const oldSingleBtn = document.getElementById('btn-export-single-bop-examples');
      if (oldSingleBtn) oldSingleBtn.remove();

      if (!document.getElementById('sel-export-single-bop-examples')) {
        const sel = document.createElement('select');
        sel.id = 'sel-export-single-bop-examples';
        sel.style.cssText = 'padding:2px 6px;font-size:11px;background:#161b22;border:1px solid #a371f7;color:#d2a8ff;font-weight:bold;border-radius:6px;cursor:pointer;outline:none;margin-right:6px;';
        [
          ['', '📥 Exportar Opcode ▾'],
          ['5', '5 ejemplos (.txt)'],
          ['10', '10 ejemplos (.txt)'],
          ['25', '25 ejemplos (.txt)']
        ].forEach(([v, label]) => {
          const opt = document.createElement('option');
          opt.value = v;
          opt.textContent = label;
          sel.appendChild(opt);
        });
        sel.onchange = () => {
          const lim = sel.value;
          sel.selectedIndex = 0;
          if (!lim) return;
          const bStr = window._currentBuildOpStr || '';
          const opStr = window._currentSelectedBopOpcode || '';
          if (!bStr || !opStr) {
            alert('Selecciona primero un opcode de la lista de la izquierda.');
            return;
          }
          window.location.href = `/api/build-opcode-examples?build=${encodeURIComponent(bStr)}&opcode=${encodeURIComponent(opStr)}&limit=${encodeURIComponent(lim)}`;
        };
        copyBtn.parentElement.insertBefore(sel, copyBtn);
      }
    }
  }, 250);
})();

(function () {
  async function triggerBuildMassExport(buildStr, perOp, selEl) {
    if (!buildStr || !perOp) return;
    const origText = selEl.options[0].textContent;
    selEl.disabled = true;
    selEl.options[0].textContent = `⏳ Generando (${perOp}/op)...`;
    selEl.selectedIndex = 0;
    try {
      const excl = window._getExcludedGuessedOpcodesParam ? window._getExcludedGuessedOpcodesParam() : '';
      const r = await fetch(`/api/export-build-examples/${encodeURIComponent(buildStr)}?per_opcode=${encodeURIComponent(perOp)}${excl}`);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ejemplos_build_${buildStr}_${perOp}_por_opcode.txt`;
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

  setInterval(() => {
    // 1. Conectar desplegable masivo de la cabecera
    const topSel = document.getElementById('sel-export-build-examples');
    if (topSel && !topSel.dataset.bound) {
      topSel.dataset.bound = '1';
      topSel.onchange = () => {
        const val = topSel.value;
        if (val) triggerBuildMassExport(window._currentBuildOpStr || '', val, topSel);
      };
    }

    // 2. Reemplazar el boton individual por un desplegable (5 / 10 / 25) junto a Copiar Ejemplo
    const copyBtn = document.getElementById('btn-copy-bop-example');
    if (copyBtn && copyBtn.parentElement) {
      const oldSingleBtn = document.getElementById('btn-export-single-bop-examples');
      if (oldSingleBtn) oldSingleBtn.remove();

      if (!document.getElementById('sel-export-single-bop-examples')) {
        const sel = document.createElement('select');
        sel.id = 'sel-export-single-bop-examples';
        sel.style.cssText = 'padding:2px 6px;font-size:11px;background:#161b22;border:1px solid #a371f7;color:#d2a8ff;font-weight:bold;border-radius:6px;cursor:pointer;outline:none;margin-right:6px;';
        [
          ['', '📥 Exportar Opcode ▾'],
          ['5', '5 ejemplos (.txt)'],
          ['10', '10 ejemplos (.txt)'],
          ['25', '25 ejemplos (.txt)']
        ].forEach(([v, label]) => {
          const opt = document.createElement('option');
          opt.value = v;
          opt.textContent = label;
          sel.appendChild(opt);
        });
        sel.onchange = () => {
          const lim = sel.value;
          sel.selectedIndex = 0;
          if (!lim) return;
          const bStr = window._currentBuildOpStr || '';
          const opStr = window._currentSelectedBopOpcode || '';
          if (!bStr || !opStr) {
            alert('Selecciona primero un opcode de la lista de la izquierda.');
            return;
          }
          window.location.href = `/api/build-opcode-examples?build=${encodeURIComponent(bStr)}&opcode=${encodeURIComponent(opStr)}&limit=${encodeURIComponent(lim)}`;
        };
        copyBtn.parentElement.insertBefore(sel, copyBtn);
      }
    }
  }, 250);
})();
(function () {
    if (window._hideAiGuessedOpcodes === undefined) {
      window._hideAiGuessedOpcodes = true;
    }

    function extractOpFromRow(tr) {
      if (tr.dataset.op) return tr.dataset.op.trim();
      const td = tr.querySelector('td');
      if (!td) return '';
      const m = (td.textContent || '').trim().match(/^([A-Z0-9_]+)/i);
      return m ? m[1] : '';
    }

    function applyGuessedBadgesAndFilter() {
      const modal = document.getElementById('build-opcodes-modal');
      if (!modal || modal.style.display === 'none') return;

      const refBtn = document.getElementById('btn-refresh-build-op-modal');
      if (refBtn && refBtn.parentElement && !document.getElementById('btn-toggle-hide-guessed')) {
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'btn-toggle-hide-guessed';
        toggleBtn.type = 'button';
        toggleBtn.className = 'secondary';
        toggleBtn.style.cssText = 'padding:4px 10px;font-size:12px;border-color:#a371f7;color:#d2a8ff;font-weight:bold;';
        const syncBtnVisual = () => {
          toggleBtn.textContent = window._hideAiGuessedOpcodes
            ? '\u{1F441}\u{FE0F} Mostrar Adivinados'
            : '\u{1F441}\u{FE0F} Esconder Adivinados';
          toggleBtn.style.background = window._hideAiGuessedOpcodes ? 'rgba(163,113,247,0.22)' : 'transparent';
        };
        syncBtnVisual();
        toggleBtn.onclick = () => {
          window._hideAiGuessedOpcodes = !window._hideAiGuessedOpcodes;
          syncBtnVisual();
          applyGuessedBadgesAndFilter();
          const modal = document.getElementById('build-opcodes-modal');
          const rows = modal ? Array.from(modal.querySelectorAll('tr.build-op-row')) : [];
          const sample = rows.slice(0, 5).map(tr => ({
            build: tr.dataset.build,
            op: tr.dataset.op,
            info: window.WPP_AI_GUESS?.getGuessedInfo(tr.dataset.build, tr.dataset.op)
          }));
          console.log('[AI-DEBUG] hide=', window._hideAiGuessedOpcodes, 'totalRows=', rows.length, 'sample=', sample);
        };
        refBtn.parentElement.insertBefore(toggleBtn, refBtn);
      }

      const fallbackBuild = window._currentBuildOpStr || (modal.querySelector('h3')?.textContent || '');
      const hasApi = window.WPP_AI_GUESS && typeof window.WPP_AI_GUESS.getGuessedInfo === 'function';
      if (!hasApi) return;

      modal.querySelectorAll('tr.build-op-row').forEach(tr => {
        const bStr = tr.dataset.build || fallbackBuild;
        const opCode = extractOpFromRow(tr);
        const info = window.WPP_AI_GUESS.getGuessedInfo(bStr, opCode);
        const isGuessed = !!(info && info.isGuessed);

        if (isGuessed && !tr.dataset.aiDecorated) {
          tr.dataset.aiDecorated = '1';
          const firstTd = tr.querySelector('td');
          if (firstTd) {
            const isNumeric = /^\d+$/.test(opCode);
            const nameTag = (isNumeric && info.guessedName)
              ? ` <span style="color:#d2a8ff;font-weight:normal;">(${info.guessedName})</span>`
              : '';
            const badge = ` <span style="display:inline-block;margin-left:5px;padding:1px 5px;font-size:10px;background:rgba(163,113,247,0.2);border:1px solid rgba(163,113,247,0.55);color:#d2a8ff;border-radius:4px;vertical-align:middle;">\u{1F916} AI</span>`;
            if (/<span[^>]*>\(0x[0-9A-Fa-f]+\)<\/span>/.test(firstTd.innerHTML)) {
              firstTd.innerHTML = firstTd.innerHTML.replace(
                /(<span[^>]*>\(0x[0-9A-Fa-f]+\)<\/span>)/,
                `${nameTag} $1${badge}`
              );
            } else {
              firstTd.insertAdjacentHTML('beforeend', `${nameTag}${badge}`);
            }
          }
        }

        if (window._hideAiGuessedOpcodes && isGuessed) {
          tr.style.setProperty('display', 'none', 'important');
        } else {
          tr.style.removeProperty('display');
        }
      });
    }

    window._getExcludedGuessedOpcodesParam = function () {
      if (!window._hideAiGuessedOpcodes) return '';
      const modal = document.getElementById('build-opcodes-modal');
      const fallbackBuild = window._currentBuildOpStr || (modal?.querySelector('h3')?.textContent || '');
      const hasApi = window.WPP_AI_GUESS && typeof window.WPP_AI_GUESS.getGuessedInfo === 'function';
      if (!hasApi || !modal) return '';
      const guessed = [];
      modal.querySelectorAll('tr.build-op-row').forEach(tr => {
        const bStr = tr.dataset.build || fallbackBuild;
        const opCode = extractOpFromRow(tr);
        if (window.WPP_AI_GUESS.getGuessedInfo(bStr, opCode)?.isGuessed) {
          guessed.push(opCode);
        }
      });
      return guessed.length ? `&exclude_opcodes=${encodeURIComponent(guessed.join(','))}` : '';
    };

    setInterval(applyGuessedBadgesAndFilter, 200);
  })();
