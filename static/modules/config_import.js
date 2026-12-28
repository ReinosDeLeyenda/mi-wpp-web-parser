function maskPath(p) { return (!p || !hideUserPath) ? p : p.replace(/^[A-Za-z]:\\Users\\[^\\]+/i, '%USERPROFILE%'); }
function setFieldPath(id, realPath) { realPaths[id] = realPath || ''; document.getElementById(id).value = maskPath(realPaths[id]); }
function togglePrivacy() { hideUserPath = !hideUserPath; document.getElementById('privacy-btn').innerText = hideUserPath ? 'Modo Privacidad: ON' : 'Modo Privacidad: OFF'; ['cfg_wpp', 'cfg_sniffs', 'cfg_temp'].forEach(id => setFieldPath(id, realPaths[id])); }
function toggleConfig() { const p = document.getElementById('config-panel'); p.classList.toggle('hidden'); if (!p.classList.contains('hidden')) loadSettings(); }
async function pickFile(id) { const r = await fetch('/api/browse-file'); const d = await r.json(); if (d.path) setFieldPath(id, d.path); }
async function pickFolder(id) { const r = await fetch('/api/browse-folder'); const d = await r.json(); if (d.path) setFieldPath(id, d.path); }
async function loadSettings() {
    try {
        const r = await fetch('/api/settings?t=' + Date.now(), { cache: 'no-store' });
        const d = await r.json();
        if (d.config_error) {
            showToast('Aviso de integridad en config.json:\n' + d.config_error, 'error', 12000);
        }
        setFieldPath('cfg_wpp', d.wpp_path); setFieldPath('cfg_sniffs', d.sniffs_dir); setFieldPath('cfg_temp', d.temp_dir);
        const wEl = document.getElementById('cfg_workers'); if (wEl) wEl.value = d.workers || 8; const rEl = document.getElementById('cfg_ram'); if (rEl) rEl.value = d.max_ram_gb || 8;
        loadLocalSniffs('');
    } catch (e) { showToast((window._t ? _t('Error cargando configuracion: ') : 'Error: ') + e, 'error'); }
}
async function saveSettings() { await fetch('/api/settings', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ wpp_path: realPaths.cfg_wpp, sniffs_dir: realPaths.cfg_sniffs, temp_dir: realPaths.cfg_temp, workers: parseInt(document.getElementById('cfg_workers')?.value || '8', 10), max_ram_gb: parseFloat(document.getElementById('cfg_ram')?.value || '8') }) }); showToast(window._t ? _t('Configuracion guardada') : 'Configuracion guardada'); loadLocalSniffs(''); }
async function changeFileExpansion(fileId, newExp) { await fetch(`/api/files/${fileId}/expansion?expansion=${newExp}`, { method: 'PATCH' }); renderExpansions(); if (selectedExpansion) loadMatchingFiles(); }
function goUpFolder() { if (!currentSubpath) return; const parts = currentSubpath.split(/[\\/]/); parts.pop(); loadLocalSniffs(parts.join('\\')); }
function updateSelectionUI() { const checked = document.querySelectorAll('.item-chk:checked'); const btn = document.getElementById('btn-parse-selected'); if (btn) { btn.disabled = checked.length === 0; btn.innerText = checked.length > 0 ? `Parsear Seleccionados (${checked.length})` : 'Parsear Seleccionados'; } }
function toggleSelectAll(master) { document.querySelectorAll('.item-chk').forEach(cb => cb.checked = master.checked); updateSelectionUI(); }

async function loadLocalSniffs(subpath = currentSubpath) {
    currentSubpath = subpath;
    const c = document.getElementById('local-sniffs-list'); c.innerHTML = window._t ? _t('Cargando directorio...') : 'Loading...';
    try {
        const r = await fetch('/api/local-sniffs?subpath=' + encodeURIComponent(currentSubpath) + '&t=' + Date.now(), { cache: 'no-store' });
        const d = await r.json();
        if (d.error) { c.innerHTML = `<div style="color:#ff6b6b;">${d.error}</div>`; return; }
        c.innerHTML = '';
        const navBar = document.createElement('div');
        navBar.style.cssText = 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:#12151c; padding:10px 12px; border-radius:6px; margin-bottom:10px; border:1px solid #262a33;';
        const pathLabel = currentSubpath ? `Raiz \\ ${currentSubpath}` : 'Raiz (carpeta principal)';
        const upBtn = currentSubpath ? `<button class="secondary" style="padding:5px 10px; font-size:12px;" onclick="goUpFolder()">Subir nivel</button>` : '';
        const curSort = window._localSniffsSort || 'name_asc';
        const sortSel = `<select id="cfg-sort-sniffs" style="padding:4px 8px; font-size:12px; background:#161b22; color:#e6edf3; border:1px solid #30363d; border-radius:6px; cursor:pointer;" onchange="changeLocalSniffsSort(this.value)">
          <option value="name_asc" ${curSort === 'name_asc' ? 'selected' : ''}>${window._t ? _t('Ordenar: Nombre (A → Z)') : 'Ordenar: Nombre (A → Z)'}</option>
          <option value="size_desc" ${curSort === 'size_desc' ? 'selected' : ''}>${window._t ? _t('Tamaño: Mayor a menor') : 'Tamaño: Mayor a menor'}</option>
          <option value="size_asc" ${curSort === 'size_asc' ? 'selected' : ''}>${window._t ? _t('Tamaño: Menor a mayor') : 'Tamaño: Menor a mayor'}</option>
        </select>`;
        navBar.innerHTML = `<div style="display:flex; align-items:center; gap:12px;"><label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:13px; color:#ccc;"><input type="checkbox" id="chk-select-all" onchange="toggleSelectAll(this)"> Todo</label><span style="font-size:13px; color:#f8b700; font-weight:bold;">Ubicacion: ${pathLabel}</span></div><div class="actions-group">${sortSel}<button id="btn-parse-selected" style="padding:5px 12px; font-size:12px; background:#2e7d32;" disabled onclick="parseSelected(this)">Parsear Seleccionados</button>${upBtn}</div>`;
        c.appendChild(navBar);
        if ((!d.folders || d.folders.length === 0) && (!d.files || d.files.length === 0)) { const empty = document.createElement('div'); empty.style.color = '#888'; empty.innerText = 'Esta carpeta no contiene subdirectorios ni sniffs/comprimidos.'; c.appendChild(empty); return; }
        if (d.folders && d.folders.length > 0) {
            const fTitle = document.createElement('div'); fTitle.style.cssText = 'font-size:12px; color:#8c95a6; text-transform:uppercase; margin:8px 0 4px; font-weight:bold;'; fTitle.innerText = `Subdirectorios (${d.folders.length})`; c.appendChild(fTitle);
            d.folders.forEach(dir => {
                const div = document.createElement('div');
                div.className = 'sniff-item';
                const safeSub = dir.rel_path.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                const imp = dir.imported_count || 0;
                const tot = dir.items_count || 0;
                const extra = dir.extra_in_archives || 0;
                const isPartial = (imp > 0 && imp < tot);
                const badgeBg = (tot > 0 && imp === tot) ? '#1b5e20' : (isPartial ? '#102a43' : '#263238');
                const badgeColor = (tot > 0 && imp === tot) ? '#a5d6a7' : (isPartial ? '#7dd3fc' : '#90a4ae');
                const badgeBorder = isPartial ? '1px solid #0284c7' : '1px solid transparent';
                const extraText = extra > 0 ? ` <span style="color:#e2e8f0; font-weight:normal;">(+${extra} en comprimidos)</span>` : '';
                div.innerHTML = `<div style="display:flex; align-items:center; gap:10px;"><input type="checkbox" class="item-chk" value="${dir.rel_path.replace(/"/g, '&quot;')}" onchange="updateSelectionUI()"><div style="cursor:pointer; color:#64b5f6;" onclick="loadLocalSniffs('${safeSub}')"><strong>[DIR] ${dir.name}</strong></div></div><div class="actions-group"><span class="badge" style="background:${badgeBg}; color:${badgeColor}; border:${badgeBorder}; font-weight:700; font-family:monospace; padding:4px 10px;">${imp}/${tot}${extraText}</span><button class="secondary" style="padding:5px 10px; font-size:12px;" onclick="loadLocalSniffs('${safeSub}')">Abrir</button></div>`;
                c.appendChild(div);
            });
        }
        if (d.files && d.files.length > 0) {
            const sortMode = window._localSniffsSort || 'name_asc';
            const sortedFiles = [...d.files].sort((a, b) => {
                if (sortMode === 'size_desc') return (parseFloat(b.size_mb) || 0) - (parseFloat(a.size_mb) || 0);
                if (sortMode === 'size_asc') return (parseFloat(a.size_mb) || 0) - (parseFloat(b.size_mb) || 0);
                return (a.name || '').localeCompare(b.name || '');
            });
            const fileTitle = document.createElement('div'); fileTitle.style.cssText = 'font-size:12px; color:#8c95a6; text-transform:uppercase; margin:12px 0 4px; font-weight:bold;'; fileTitle.innerText = `Sniffs y Comprimidos (${d.files.length})`; c.appendChild(fileTitle);
            sortedFiles.forEach(f => {
                const div = document.createElement('div'); div.className = 'sniff-item';
                const safeFn = f.filename.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                const tag = f.is_archive ? `<span class="badge" style="background:#5c6bc0;">${f.archive_summary || 'COMPRIMIDO'}</span>` : '';
                let expSelect = '';
                if (f.imported) { const opts = EXPANSIONS.map(e => `<option value="${e.id}" ${f.expansion === e.id ? 'selected' : ''}>${e.name}</option>`).join(''); expSelect = `<select style="padding:4px 8px; font-size:12px;" onchange="changeFileExpansion(${f.file_id}, this.value)">${opts}</select>`; }
                const delBtn = f.imported ? `<button class="danger" onclick="deleteSniff(${f.file_id}, '${safeFn}', this)">Eliminar</button>` : '';
                div.innerHTML = `<div style="display:flex; align-items:center; gap:10px;"><input type="checkbox" class="item-chk" value="${f.filename.replace(/"/g, '&quot;')}" onchange="updateSelectionUI()"><div><strong>${f.name}</strong> (${f.size_mb} MB) ${tag}</div></div><div class="actions-group">${expSelect}<button onclick="parseSniff('${safeFn}', this)">${f.imported ? 'Re-importar' : 'Parsear'}</button>${delBtn}</div>`;
                c.appendChild(div);
            });
        }
    } catch (err) { c.innerHTML = `<div style="color:#ff6b6b;">Error JS: ${err}</div>`; }
}
function formatDuration(sec) {
    if (!sec && sec !== 0) return '0.0s';
    if (sec < 60) return `${sec.toFixed(2)}s`;
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(1);
    return `${m}m ${s}s`;
}

function showParseSummary(data) {
    const box = document.getElementById('parse-summary-box');
    const stats = document.getElementById('parse-summary-stats');
    const details = document.getElementById('parse-summary-details');
    if (!box) return;

    const filesCount = data.files_processed ?? 0;
    const pktsCount = (data.packets_imported ?? 0).toLocaleString();
    const timeStr = formatDuration(data.elapsed_seconds);
    const errCount = (data.errors || []).length;

    box.style.borderColor = errCount > 0 ? '#ff9800' : '#2e7d32';
    stats.innerHTML = `
        <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #262a33;">
            <div style="color:#8c95a6; font-size:11px; text-transform:uppercase;">Archivos Analizados</div>
            <div style="color:#64b5f6; font-size:18px; font-weight:bold; margin-top:2px;">${filesCount}</div>
        </div>
        <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #262a33;">
            <div style="color:#8c95a6; font-size:11px; text-transform:uppercase;">Paquetes Indexados</div>
            <div style="color:#81c784; font-size:18px; font-weight:bold; margin-top:2px;">${pktsCount}</div>
        </div>
        <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #262a33;">
            <div style="color:#8c95a6; font-size:11px; text-transform:uppercase;">Tiempo Empleado</div>
            <div style="color:#f8b700; font-size:18px; font-weight:bold; margin-top:2px;">${timeStr}</div>
        </div>
        <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #262a33;">
            <div style="color:#8c95a6; font-size:11px; text-transform:uppercase;">Omitidos / Errores</div>
            <div style="color:${errCount > 0 ? '#e57373' : '#aaa'}; font-size:18px; font-weight:bold; margin-top:2px;">${errCount}</div>
        </div>
    `;

    let detailHtml = '';
    if (data.cancelled) {
        detailHtml += `<div style="color:#ffb74d; font-weight:bold; margin-bottom:6px;">⚠ Proceso detenido por el usuario. Los ${filesCount} archivos completados ya estan guardados; al volver a ejecutar se continuara por los restantes.</div>`;
    }
    if (data.skipped_existing > 0) {
        detailHtml += `<div style="color:#64b5f6; margin-bottom:6px;">ℹ Se omitieron ${data.skipped_existing} archivos que ya estaban indexados previamente.</div>`;
    }
    if (errCount > 0) {
        detailHtml += `<div style="color:#e57373; font-weight:bold; margin-bottom:6px;">Archivos omitidos por error:</div>`;
        detailHtml += data.errors.map(e => `<div style="color:#ffab91; margin-bottom:3px;">• ${esc(e)}</div>`).join('');
        detailHtml += `<hr style="border-color:#262a33; margin:8px 0;">`;
    }
    const pFiles = data.processed_files || [];
    if (pFiles.length > 0) {
        detailHtml += `<div style="color:#aaa; font-weight:bold; margin-bottom:4px;">Archivos procesados (${pFiles.length}):</div>`;
        detailHtml += pFiles.map(f => `<div style="color:#ccc;">✓ ${esc(f)}</div>`).join('');
    }
    details.innerHTML = detailHtml || '<span style="color:#888;">Sin detalles adicionales.</span>';
    box.classList.remove('hidden');
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function cancelParse(btn) {
    if (btn) { btn.disabled = true; btn.innerText = 'Deteniendo...'; }
    await fetch('/api/cancel-parse', { method: 'POST' });
}
function startProgressPolling() {
    const box = document.getElementById('parse-progress-box'), txt = document.getElementById('progress-text'), cnt = document.getElementById('progress-counter'), fill = document.getElementById('progress-fill');
    if (!box) return;
    box.classList.remove('hidden'); const cBtn = document.getElementById('btn-cancel-parse'); if (cBtn) { cBtn.disabled = false; cBtn.innerText = 'Cancelar'; } txt.innerText = 'Escaneando archivos...'; cnt.innerText = '0 / 0 (0%)'; fill.style.width = '0%';
    progressInterval = setInterval(async () => {
        try {
            const r = await fetch('/api/progress?t=' + Date.now(), { cache: 'no-store' });
            const p = await r.json();
            if (p.total > 0) {
                const effective = Math.max(0, (p.current - 1) + (p.sub_pct || 0)); const pct = Math.min(99, Math.round((effective / p.total) * 100));
                txt.innerText = `Procesando: ${p.current_file} (${p.packets.toLocaleString()} paquetes)`;
                cnt.innerText = `${p.current} / ${p.total} (${pct}%)`;
                fill.style.width = pct + '%';
            }
        } catch (e) {}
    }, 1000);
}

function stopProgressPolling() {
    clearInterval(progressInterval);
    const box = document.getElementById('parse-progress-box');
    if (box) box.classList.add('hidden');
}

async function parseSelected(btn) {
    const paths = Array.from(document.querySelectorAll('.item-chk:checked')).map(cb => cb.value);
    if (paths.length === 0) return;
    btn.disabled = true; const o = btn.innerText; btn.innerText = 'Procesando seleccion...';
    startProgressPolling();
    try {
        const r = await fetch('/api/parse-selected', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ paths }) });
        const d = await r.json();
        if (!r.ok) showToast('Error: ' + (d.detail || 'Fallo al procesar'));
        else {
            showParseSummary(d);
            loadLocalSniffs(currentSubpath); renderExpansions(); if (selectedExpansion) loadMatchingFiles();
        }
    } finally { stopProgressPolling(); btn.disabled = false; btn.innerText = o; updateSelectionUI(); }
}

async function parseSniff(fn, btn) {
    btn.disabled = true; const o = btn.innerText; btn.innerText = 'Procesando...';
    startProgressPolling();
    try {
        const r = await fetch('/api/parse?filename=' + encodeURIComponent(fn), { method: 'POST' }); const d = await r.json();
        if (!r.ok) showToast('Error: ' + d.detail);
        else {
            showParseSummary(d);
            loadLocalSniffs(currentSubpath); renderExpansions(); if (selectedExpansion) loadMatchingFiles();
        }
    } finally { stopProgressPolling(); btn.disabled = false; btn.innerText = o; }
}

async function parseAll(onlyNew, btn) {
    if (!onlyNew && !confirm('Re-importar TODOS los archivos de esta carpeta?')) return;
    btn.disabled = true; const o = btn.innerText; btn.innerText = 'Procesando carpeta...';
    startProgressPolling();
    try {
        const r = await fetch(`/api/parse-all?only_new=${onlyNew}&subpath=${encodeURIComponent(currentSubpath)}`, { method: 'POST' }); const d = await r.json();
        if (!r.ok) showToast('Error: ' + d.detail);
        else {
            showParseSummary(d);
            loadLocalSniffs(currentSubpath); renderExpansions(); if (selectedExpansion) loadMatchingFiles();
        }
    } finally { stopProgressPolling(); btn.disabled = false; btn.innerText = o; }
}
async function deleteSniff(id, fn, btn) {
    if (!confirm(`Eliminar '${fn}' de SQLite?`)) return;
    btn.disabled = true;
    const r = await fetch(`/api/files/${id}`, { method: 'DELETE' });
    if (r.ok) { loadLocalSniffs(currentSubpath); renderExpansions(); if (selectedExpansion) loadMatchingFiles(); }
}

