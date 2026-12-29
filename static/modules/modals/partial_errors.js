function partialErrorEntries() {
  return (window._latestPartialErrorsList || []).map(item => {
    if (typeof item === 'string') {
      // Only structured records contain an unambiguous file identity.
      return {relPath: '', errText: item};
    }
    return {relPath: item.filename, errText: item.reason};
  });
}

function openPartialErrorsHtmlModal() {
  let modal = document.getElementById('partial-errors-html-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'partial-errors-html-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100001;align-items:center;justify-content:center;padding:20px;';
    document.body.appendChild(modal);
  }
  const list = partialErrorEntries();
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
  const rowsHtml = list.map(({relPath, errText}, i) =>
    '<div style="display:flex;align-items:center;gap:10px;padding:10px;border-bottom:1px solid #21262d;flex-wrap:wrap;">' +
      '<div data-raw style="flex:1;min-width:0;font:12px monospace;overflow-wrap:anywhere;">' +
        '<strong>' + esc(relPath) + '</strong><div style="color:#ff9999">' + esc(errText) + '</div>' +
      '</div>' +
      (relPath ? '<button class="secondary" data-entry="' + i + '">View sniff</button>' : '') +
    '</div>'
  ).join('');

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:780px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.75);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<h3 style="margin:0;font-size:17px;color:#f85149;">' + esc(WPP_I18N.t('Sniffs with errors')) + ' (' + list.length + ')</h3>' +
        '<button class="secondary" style="padding:4px 12px;" onclick="document.getElementById(\'partial-errors-html-modal\').style.display=\'none\'">Cerrar</button>' +
      '</div>' +
      '<div style="max-height:440px;overflow-y:auto;">' + rowsHtml + '</div>' +
    '</div>';
  modal.querySelectorAll('[data-entry]').forEach(button => {
    const {relPath} = list[button.dataset.entry];
    button.onclick = () => openInspectSniffModal(relPath, null);
  });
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

function getAllVisibleErrorEntries(sourceRow) {
  const tinyBox = sourceRow ? sourceRow.closest('#tiny-captures-html-modal') : (window._inspectSourceContainer === 'tiny' ? document.getElementById('tiny-captures-html-modal') : null);
  if (tinyBox) {
    return Array.from(tinyBox.querySelectorAll('[data-tiny-row]'), r => ({
      relPath: (r.querySelector('a')?.textContent || '').trim(),
      rowEl: r,
      errText: ''
    })).filter(x => x.relPath);
  }
  const unkBox = sourceRow ? sourceRow.closest('#unknown-build-sniffs-box') : (window._inspectSourceContainer === 'unk' ? document.getElementById('unknown-build-sniffs-box') : null);
  if (unkBox) {
    return Array.from(unkBox.querySelectorAll('a'), a => ({
      relPath: (a.textContent || '').trim(),
      rowEl: a.parentElement ? a.parentElement.parentElement : null,
      errText: ''
    })).filter(x => x.relPath);
  }
  if (!sourceRow) return partialErrorEntries().filter(entry => entry.relPath);
  const list = sourceRow.parentElement;
  if (!list) return [];
  return Array.from(list.querySelectorAll('button[data-enc], button[data-capture]'), button => {
    const rowEl = button.closest('.sniff-item');
    return {relPath: button.dataset.capture ?? decodeURIComponent(button.dataset.enc), rowEl,
      errText: rowEl?.querySelector('.diagnosis, div > span')?.textContent || ''};
  });
}

function confirmationPath(path) {
  return JSON.stringify(path).replace(/[\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g,
    c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

async function openInspectSniffModal(relPath, sourceRowEl) {
  if (sourceRowEl) window._inspectSourceContainer = sourceRowEl.closest('#tiny-captures-html-modal') ? 'tiny' : (sourceRowEl.closest('#unknown-build-sniffs-box') ? 'unk' : 'err');
  let modal = document.getElementById('inspect-sniff-detail-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'inspect-sniff-detail-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100002;align-items:center;justify-content:center;padding:20px;';
    document.body.appendChild(modal);
  }

  const entries = getAllVisibleErrorEntries(sourceRowEl);
  const curIdx = entries.findIndex(e => e.relPath === relPath);
  const totalCount = entries.length;
  const hasPrev = curIdx > 0;
  const hasNext = curIdx !== -1 && curIdx < totalCount - 1;
  const posLabel = curIdx !== -1 ? ((curIdx + 1) + ' / ' + totalCount) : '';

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:760px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.8);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">' +
        '<h3 data-raw style="margin:0;font-size:15px;color:#58a6ff;word-break:break-all;flex:1;min-width:200px;">' + esc(relPath) + '</h3>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">' +
          (posLabel ? '<span style="font-family:monospace;font-size:12px;color:#8b949e;">' + posLabel + '</span>' : '') +
          '<span id="inspect-sniff-badge" style="padding:3px 9px;border-radius:12px;font-size:11px;font-weight:bold;background:#21262d;color:#8b949e;">ANALIZANDO...</span>' +
        '</div>' +
      '</div>' +
      '<div data-raw id="inspect-sniff-body" style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:14px;font-family:monospace;font-size:12px;color:#c9d1d9;min-height:110px;max-height:360px;overflow-y:auto;white-space:pre-wrap;word-break:break-all;">Analizando contenido real del archivo y ejecutando WowPacketParser...</div>' +
      '<div data-raw id="inspect-sniff-status" style="display:none;margin-top:10px;padding:8px 10px;border-radius:6px;font-size:12.5px;"></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap;">' +
        '<div style="display:flex;gap:8px;">' +
          '<button id="btn-sniff-prev" class="secondary" style="padding:6px 12px;"' + (hasPrev ? '' : ' disabled') + '>◀ Anterior</button>' +
          '<button id="btn-sniff-next" class="secondary" style="padding:6px 12px;"' + (hasNext ? '' : ' disabled') + '>Siguiente ▶</button>' +
          '<button id="btn-sniff-skip-incompat" class="secondary" style="padding:6px 12px;border-color:#d29922;color:#d29922;"' + (hasNext ? '' : ' disabled') + '>Saltar Build Incompatible ⏭</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button data-local data-require="owner" id="btn-sniff-open-dir" class="secondary" style="border-color:#58a6ff;color:#58a6ff;padding:6px 14px;">Abrir Carpeta</button>' +
          '<button disabled id="btn-sniff-repair" class="secondary" style="border-color:#3fb950;color:#3fb950;padding:6px 14px;">Intentar Reparar</button>' +
          '<button disabled id="btn-sniff-del-db" class="secondary" style="border-color:#d29922;color:#d29922;padding:6px 14px;">Borrar (solo BD)</button>' +
          '<button disabled id="btn-sniff-del-total" class="danger" style="padding:6px 14px;">Quarantine file</button>' +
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
  const badge = document.getElementById('inspect-sniff-badge');
  const archive = relPath.includes(' -> ') || /\.(?:zip|7z|rar|gz)$/i.test(relPath);
  let canQuarantine = false;
  const post = (path, data) => api(path, {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)
  });
  const showFailure = error => {
    statusEl.style.display = 'block';
    statusEl.style.background = '#2d1215';
    statusEl.style.color = '#ff9999';
    statusEl.textContent = error.message;
  };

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
    openDirBtn.onclick = () => post('/api/open-folder', {rel_path: currentTargetPath}).catch(showFailure);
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
    repairBtn.disabled = delDbBtn.disabled = delTotalBtn.disabled = true;
    statusEl.style.display = 'block';
    statusEl.textContent = WPP_I18N.t('Repairing and indexing…');
    try {
      const result = await post('/api/repair-corrupt', {rel_path: relPath, delete_original: false});
      currentTargetPath = result.fixed_file || relPath;
      statusEl.style.color = '#63db91';
      statusEl.textContent = WPP_I18N.t('Recovered packets: {count}', {count: result.rescued_packets}) +
        ' · ' + currentTargetPath;
      badge.textContent = 'Repaired';
      if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
    } catch (error) {
      showFailure(error);
      repairBtn.disabled = false;
    } finally {
      delDbBtn.disabled = false;
      delTotalBtn.disabled = !canQuarantine;
    }
  };

  const execDelete = async (deleteDisk) => {
    const action = deleteDisk ? 'Move this file to quarantine?' : 'Remove this record from the index?';
    if (!confirm(WPP_I18N.t(action) + '\n' + confirmationPath(relPath))) return;
    const canRepair = !repairBtn.disabled;
    repairBtn.disabled = delDbBtn.disabled = delTotalBtn.disabled = true;
    try {
      const result = await post('/api/delete-error-sniff', {rel_path: relPath, delete_disk: deleteDisk});
      statusEl.style.display = 'block';
      statusEl.style.color = '#63db91';
      statusEl.textContent = 'Index record removed.';
        const curEntries = getAllVisibleErrorEntries(sourceRowEl);
        const idx = curEntries.findIndex(e => e.relPath === relPath);
        const nextEntry = idx >= 0 ? (curEntries[idx + 1] || curEntries[idx - 1]) : null;
        if (sourceRowEl) sourceRowEl.remove();
        if (nextEntry) { setTimeout(() => openInspectSniffModal(nextEntry.relPath, nextEntry.rowEl), 250); return; }
      if (sourceRowEl) sourceRowEl.style.opacity = '0.3';
      if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
    } catch (error) {
      showFailure(error);
      delDbBtn.disabled = false;
      delTotalBtn.disabled = !canQuarantine;
      repairBtn.disabled = !canRepair;
    }
  };

  delDbBtn.onclick = () => execDelete(false);
  delTotalBtn.onclick = () => execDelete(true);

  try {
    const d = await post('/api/diagnose-sniff', {rel_path: relPath});
    if (!bodyEl.isConnected) return;
    delDbBtn.disabled = false;
    canQuarantine = !archive && ['ok', 'empty', 'non_sniff'].includes(d.status) &&
      ['REPARABLE', 'IRREPARABLE', 'YA REPARADO', 'NO ES SNIFF'].includes(d.repair_state);
    delTotalBtn.disabled = !canQuarantine;
    if (d.summary && !d.media_type) {
      badge.textContent = 'Summary';
      bodyEl.textContent = WPP_I18N.t('File size') + ': ' + (d.disk_mb || 0) + ' MB\n' + d.summary;
    } else {
      if (badge) {
        const st = d.repair_state || 'ROTO / CORRUPTO';
        if (sourceRowEl && d.repair_hint) { const sp = sourceRowEl.querySelector('.diagnosis, div > span'); if (sp) sp.textContent = d.repair_hint; }
        badge.textContent = st;
        if (st === 'YA REPARADO') {
          badge.style.background = '#0c2d6b';
          badge.style.color = '#79c0ff';
          badge.style.border = '1px solid #388bfd';
          repairBtn.disabled = true;
          repairBtn.style.opacity = '0.45';
          repairBtn.textContent = 'Ya Reparado';
          if (d.repaired_sibling) {
            statusEl.style.display = 'block';
            statusEl.style.background = '#0c2d6b';
            statusEl.style.color = '#79c0ff';
            statusEl.style.border = '1px solid #388bfd';
            statusEl.textContent = WPP_I18N.t('Repaired file') + ': ' + d.repaired_sibling.filename +
              ' (' + d.repaired_sibling.size_mb + ' MB) · ' + WPP_I18N.t(d.repaired_sibling.indexed ? 'Indexed' : 'Pending');
          }
        } else if (st === 'REPARABLE' && d.status === 'ok') {
          repairBtn.disabled = false;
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
        WPP_I18N.t('Diagnosis') + ':       ' + (d.repair_hint || '') + '\n' +
        WPP_I18N.t('Compressed size') + ': ' + d.disk_mb + ' MB\n' +
        WPP_I18N.t('Contents') + ': ' + d.inner_files + '\n' +
        WPP_I18N.t('Header (hex)') + ':    ' + d.header_hex + '\n' +
        WPP_I18N.t('Preview') + ':      ' + d.ascii_preview + '\n' +
        '--------------------------------------------------\n' +
        d.wpp_output;
      if (d.media_type === 'image' && /^data:image\/(?:png|jpeg|webp|gif|bmp);base64,/.test(d.media_url)) {
        const img = document.createElement('img');
        img.src = d.media_url;
        img.style.cssText = 'display:block;max-width:100%;max-height:300px;border-radius:6px;margin-top:10px;border:1px solid #30363d;';
        img.style.maxWidth = '100%';
        bodyEl.appendChild(img);
      } else if (d.media_type === 'video' && /^data:video\/(?:mp4|webm|quicktime|x-matroska|x-msvideo);base64,/.test(d.media_url)) {
        const vid = document.createElement('video');
        vid.src = d.media_url;
        vid.controls = true;
        vid.muted = true;
        vid.style.cssText = 'display:block;max-width:100%;max-height:300px;border-radius:6px;margin-top:10px;border:1px solid #30363d;';
        vid.style.maxWidth = '100%';
        bodyEl.appendChild(vid);
      }
    }
  } catch (e) {
    delDbBtn.disabled = false;
    badge.textContent = 'Error';
    bodyEl.textContent = e.message;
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
      const col = Object.hasOwn(colorMap, it.category) ? colorMap[it.category] : '#e6edf3';
      const pct = Math.max(0, Math.min(100, Number(it.pct) || 0));
      return (
        '<div style="margin-bottom:10px;padding:8px 10px;background:#0d1117;border:1px solid #21262d;border-radius:6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:5px;">' +
            '<strong style="color:' + col + ';">' + esc(it.category) + '</strong>' +
            '<span style="font-family:monospace;color:#e6edf3;">' + Number(it.count) + ' <span style="color:#8b949e;">(' + pct + '%)</span></span>' +
          '</div>' +
          '<div style="height:6px;background:#161b22;border-radius:4px;overflow:hidden;">' +
            '<div style="height:100%;width:' + pct + '%;background:' + col + ';"></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    rightCol.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '<strong style="color:#e6edf3;font-size:13.5px;">Tipos de Fallo Más Comunes</strong>' +
        '<span style="font-family:monospace;font-size:11.5px;color:#8b949e;">Total: ' + Number(d.total || 0) + '</span>' +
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
