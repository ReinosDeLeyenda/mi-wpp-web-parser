async function checkDuplicates() {
    const panel = document.getElementById('duplicates-panel'), listEl = document.getElementById('duplicates-list'), delAllBtn = document.getElementById('btn-delete-all-dups');
    panel.classList.remove('hidden'); listEl.innerHTML = (window._t ? _t('Analizando huellas de paquetes en SQLite...') : 'Analyzing SQLite...'); delAllBtn.classList.add('hidden'); currentDuplicateIds = [];
    const r = await fetch('/api/duplicates?t=' + Date.now(), { cache: 'no-store' }); const d = await r.json();
    listEl.innerHTML = '';
    if (!d.groups || d.groups.length === 0) { listEl.innerHTML = (window._t ? _t('No se encontraron sniffs duplicados.') : 'No duplicate sniffs found.'); return; }
    delAllBtn.classList.remove('hidden'); delAllBtn.innerText = (window._t ? _t('Borrar Todos los Sugeridos ({count})', { count: d.total_redundant }) : `Delete All Suggested (${d.total_redundant})`);
    d.groups.forEach(g => {
        const box = document.createElement('div'); box.style.cssText = 'background:#12151c; border:1px solid #2d3340; border-radius:8px; padding:12px; margin-bottom:12px;';
        let html = `<div style="font-size:13px; color:#ffb74d; font-weight:bold; margin-bottom:8px;">${g.reason}</div>`;
        html += `<div class="dup-item-row" data-file-id="${g.keep.id}" data-filename="${esc(g.keep.filename)}" style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; background:#1b2e1e; border-radius:6px; margin-bottom:6px; border:1px solid #2e7d32;"><span><strong style="color:#81c784;">${window._t ? _t('[CONSERVAR]') : '[KEEP]'}</strong> ${esc(g.keep.filename)} <span style="color:#aaa; font-size:12px;">(${g.keep.size_mb} MB)</span></span><span class="badge" style="background:#2e7d32;">Original</span></div>`;
        g.duplicates.forEach(dup => {
            currentDuplicateIds.push(dup.id);
            const safeFn = dup.filename.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            html += `<div class="dup-item-row" data-file-id="${dup.id}" data-filename="${esc(dup.filename)}" style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; background:#2a1618; border-radius:6px; margin-top:4px; border:1px solid #8e0000;"><span><strong style="color:#e57373;">${window._t ? _t('[BORRAR]') : '[DELETE]'}</strong> ${esc(dup.filename)} <span style="color:#aaa; font-size:12px;">(${dup.size_mb} MB)</span></span><button class="danger" style="padding:4px 10px; font-size:12px;" onclick="deleteSingleDuplicate(${dup.id}, '${safeFn}', this)">Eliminar</button></div>`;
        });
        box.innerHTML = html; listEl.appendChild(box);
    });
}

async function deleteSingleDuplicate(id, fn, btn) { if (!confirm(`Eliminar '${fn}'?`)) return; btn.disabled = true; const r = await fetch(`/api/files/${id}`, { method: 'DELETE' }); if (r.ok) { checkDuplicates(); renderExpansions(); if (selectedExpansion) loadMatchingFiles(); } }
async function deleteAllSuggestedDuplicates(btn) { if (currentDuplicateIds.length === 0 || !confirm(`Eliminar ${currentDuplicateIds.length} duplicados?`)) return; btn.disabled = true; for (const id of currentDuplicateIds) { await fetch(`/api/files/${id}`, { method: 'DELETE' }); } btn.disabled = false; checkDuplicates(); renderExpansions(); if (selectedExpansion) loadMatchingFiles(); }


function toggleStatsModal() {
    const p = document.getElementById('stats-panel');
    p.classList.toggle('hidden');
    if (!p.classList.contains('hidden')) loadGlobalStats();
}

async function loadGlobalStats() {
    const box = document.getElementById('stats-content');
    box.innerHTML = window._t ? _t('Calculando metricas...') : 'Calculating metrics...';
    try {
        const r = await fetch('/api/stats?t=' + Date.now());
        const d = await r.json();
        const pk = d.packets;
        let errHtml = '';
        if (d.recent_errors && d.recent_errors.length > 0) {
            errHtml = `<h4 style="color:#ff8a80; margin:14px 0 8px 0;">Ultimos archivos con error (${d.error_files})</h4><div class="sniff-list" style="max-height:240px; overflow-y:auto; border:1px solid #2c303a; border-radius:6px; padding:6px;">` +
                d.recent_errors.map(e => `<div class="sniff-item" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:8px; border-bottom:1px solid #222630;"><div style="display:flex; flex-direction:column; align-items:flex-start; gap:3px; flex:1; min-width:0; word-break:break-all;"><strong style="color:#ffcdd2; font-size:12px;">${esc(e.filename)}</strong><span style="color:#aaa; font-family:monospace; font-size:11px;">${esc(e.error_msg)}</span></div><button type="button" class="secondary" style="font-size:11px; padding:4px 10px; border-color:#58a6ff; color:#58a6ff; flex-shrink:0;" data-enc="${encodeURIComponent(e.filename)}" onclick="if(typeof openInspectSniffModal==='function') openInspectSniffModal(decodeURIComponent(this.dataset.enc), this.closest('.sniff-item'))">Ver Sniff</button></div>`).join('') +
                `</div>`;
        }
        box.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; margin-bottom:14px;">
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #2c303a;"><div style="color:#888; font-size:11px;">${window._t ? _t('Sniffs en Disco') : 'Sniffs en Disco'}</div><strong style="font-size:18px; color:#fff;">${d.total_disk_files.toLocaleString()}</strong></div>
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #2e7d32;"><div style="color:#81c784; font-size:11px;">${window._t ? _t('Parseados OK') : 'Parseados OK'}</div><strong style="font-size:18px; color:#81c784;">${d.parsed_files.toLocaleString()}</strong></div>
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #ef5350;"><div style="color:#ff8a80; font-size:11px;">${window._t ? _t('Con Errores') : 'Con Errores'}</div><strong style="font-size:18px; color:#ff8a80;">${d.error_files.toLocaleString()}</strong></div>
            </div>
            <div style="background:#12151c; padding:12px; border-radius:6px; border:1px solid #2c303a;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <span style="color:#f8b700; font-weight:bold;">${window._t ? _t('Desglose de Paquetes Procesados por WPP') : 'Desglose de Paquetes Procesados por WPP'} (Total: ${pk.total.toLocaleString()})</span>
                    <button type="button" class="secondary" style="padding:4px 10px; font-size:12px; border-color:#f8b700; color:#f8b700;" onclick="window.location.href='/api/export-unparsed'">${window._t ? _t('Exportar Opcodes No Parseados (.txt)') : 'Exportar Opcodes No Parseados (.txt)'}</button>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px; font-family:monospace; font-size:12px;">
                    <div style="color:#81c784;">${window._t ? _t('Correctos:') : 'Correctos:'} <strong>${pk.ok.toLocaleString()}</strong> (${pk.ok_pct}%)</div>
                    <div style="color:#ff8a80;">${window._t ? _t('Con errores:') : 'Con errores:'} <strong>${pk.err.toLocaleString()}</strong> (${pk.err_pct}%)</div>
                    <div style="color:#ffb74d;">${window._t ? _t('Ignorados (Skipped):') : 'Ignorados (Skipped):'} <strong>${pk.skipped.toLocaleString()}</strong> (${pk.skipped_pct}%)</div>
                    <div style="color:#90a4ae;">${window._t ? _t('Sin estructura:') : 'Sin estructura:'} <strong>${pk.no_struct.toLocaleString()}</strong> (${pk.no_struct_pct}%)</div>
                </div>
            </div>
            ${errHtml}
            ${(d.imperfect_files && d.imperfect_files.length > 0) ? `
                <h4 style="color:#ffb74d; margin:14px 0 8px 0;">Sniffs con paquetes erroneos o sin estructura (Top ${d.imperfect_files.length})</h4>
                <div class="sniff-list" style="max-height:260px; overflow-y:auto; border:1px solid #2c303a; border-radius:6px; padding:6px;">
                    ${d.imperfect_files.map(f => {
                        const okPct = f.total_wpp > 0 ? ((f.parsed_ok / f.total_wpp) * 100).toFixed(1) : '0.0';
                        return `<div class="sniff-item" style="flex-direction:column; align-items:flex-start; gap:4px; padding:8px; border-bottom:1px solid #222630;">
                            <strong style="color:#e2e8f0; font-size:12px;">${esc(f.filename)}</strong>
                            <div style="font-family:monospace; font-size:11px; display:flex; gap:12px; flex-wrap:wrap;">
                                <span style="color:#81c784;">OK: ${f.parsed_ok.toLocaleString()} (${okPct}%)</span>
                                <span style="color:#ff8a80;">${window._t ? _t('Errores:') : 'Errores:'} ${f.parsed_err.toLocaleString()}</span>
                                <span style="color:#ffb74d;">Skipped: ${f.skipped.toLocaleString()}</span>
                                <span style="color:#90a4ae;">${window._t ? _t('Sin estructura:') : 'Sin estructura:'} ${f.no_struct.toLocaleString()}</span>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            ` : ''}
        `;
    } catch (e) {
        box.innerHTML = (window._t ? _t('Error cargando estadisticas: ') : 'Error: ') + e;
    }
}

function exportOpcodeSniffs(fileId = '') {
    const params = new URLSearchParams({
        expansion: selectedExpansion || '',
        patch: selectedPatch || '',
        file_id: fileId || '',
        opcode: document.getElementById('opcode')?.value || '',
        search: document.getElementById('search')?.value || '',
        direction: document.getElementById('direction')?.value || ''
    });
    window.location.href = '/api/export-opcode?' + params.toString();
}

function copySinglePacket(btn) {
    const pktDiv = btn.closest('.packet');
    if (!pktDiv) return;
    const hdrText = pktDiv.querySelector('.packet-header span')?.innerText?.trim() || 'packet';
    const timeText = pktDiv.querySelector('.packet-header span:last-child span')?.innerText?.trim() || '';
    const preText = pktDiv.querySelector('pre')?.innerText || '';
    const fileTitle = document.getElementById('selected-file-title')?.innerText || '';
    const content = [fileTitle, `${hdrText} | ${timeText}`, '='.repeat(80), preText].filter(Boolean).join(String.fromCharCode(10));

    const done = () => {
        const orig = btn.innerText;
        btn.innerText = '¡Copiado!';
        btn.style.background = '#2e7d32';
        btn.style.borderColor = '#66bb6a';
        setTimeout(() => {
            btn.innerText = orig;
            btn.style.background = '#1565c0';
            btn.style.borderColor = '#42a5f5';
        }, 1200);
    };

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(content).then(done);
    } else {
        const ta = document.createElement('textarea');
        ta.value = content;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
    }
}


window.changeLocalSniffsSort = function(mode) {
    window._localSniffsSort = mode;
    if (typeof loadLocalSniffs === 'function') {
        loadLocalSniffs(typeof currentSubpath !== 'undefined' ? currentSubpath : '');
    }
};
