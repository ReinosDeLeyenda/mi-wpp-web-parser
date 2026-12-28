function showToast(msg, type = 'info', duration = 6000) {
    const container = document.getElementById('toast-container');
    if (!container) { console.warn(msg); return; }
    const div = document.createElement('div');
    div.className = `toast-msg ${type}`;
    div.innerHTML = `<div style="white-space:pre-line; line-height:1.4;">${esc(msg)}</div><button type="button" data-i18n="Exportar Opcodes Adivinados (.html)" onclick="window.WPP_AI_GUESS && window.WPP_AI_GUESS.exportGuessedHtml()" style="background:rgba(163,113,247,0.18);border:1px solid rgba(163,113,247,0.6);color:#d2a8ff;padding:6px 12px;border-radius:6px;font-weight:600;cursor:pointer;margin-right:8px;">Export Guessed Opcodes (.html)</button><button class="toast-close" onclick="this.parentElement.remove()">✕</button>`;
    container.appendChild(div);
    if (duration > 0) {
        setTimeout(() => { if (div.parentElement) div.remove(); }, duration);
    }
}

let EXPANSIONS = [];
let SUB_PATCHES = {};
let versionsLoadedPromise = fetch('/api/versions?t=' + Date.now(), { cache: 'no-store' })
    .then(r => r.json())
    .then(d => {
        EXPANSIONS = d.expansions || [];
        SUB_PATCHES = d.sub_patches || {};
    });
let selectedExpansion = '', selectedExpansionObj = null, selectedPatch = '', selectedFileId = '', selectedFileName = '';
let currentOffset = 0, currentSubpath = '', hideUserPath = true, suggestTimer = null, searchTimer = null, progressInterval = null;
let currentDuplicateIds = [];
const limit = 50;
const realPaths = { cfg_wpp: '', cfg_sniffs: '', cfg_temp: '' };

async function fetchOpcodeSuggestions(val) {
    const dd = document.getElementById('opcode-dropdown');
    if (!dd) return;
    if (!val || val.trim().length < 2) { dd.innerHTML = ''; dd.classList.add('hidden'); return; }
    try {
        const r = await fetch('/api/opcode-suggestions?q=' + encodeURIComponent(val.trim()) + '&t=' + Date.now(), { cache: 'no-store' });
        const d = await r.json();
        const list = d.suggestions || [];
        dd.innerHTML = '';
        if (list.length === 0) { dd.classList.add('hidden'); return; }
        list.forEach(s => {
            const item = document.createElement('div');
            item.className = 'autocomplete-item';
            const dirColor = s.direction === 'ServerToClient' ? '#4caf50' : '#2196f3';
            item.innerHTML = `<span>${s.opcode}</span><span style="color:${dirColor}; font-size:12px;">${s.opcode_hex}</span>`;
            item.onmousedown = (e) => {
                e.preventDefault();
                document.getElementById('opcode').value = s.opcode;
                dd.classList.add('hidden');
                runSearch();
            };
            dd.appendChild(item);
        });
        dd.classList.remove('hidden');
    } catch (e) {}
}

document.addEventListener('click', (e) => {
    const wrap = document.querySelector('.autocomplete-wrap');
    const dd = document.getElementById('opcode-dropdown');
    if (wrap && dd && !wrap.contains(e.target)) dd.classList.add('hidden');
});

function onOpcodeInput() {
    const val = document.getElementById('opcode').value;
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(() => fetchOpcodeSuggestions(val), 150);
    debouncedSearch();
}

function debouncedSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(), 300);
}

async function renderExpansions() {
    await versionsLoadedPromise;
    const params = new URLSearchParams({ opcode: document.getElementById('opcode').value, search: document.getElementById('search').value, direction: document.getElementById('direction').value, t: Date.now() });
    const res = await fetch('/api/expansion-counts?' + params.toString(), { cache: 'no-store' });
    const data = await res.json();
    const counts = data.counts || {};
    const sub = document.getElementById('home-subtitle');
    if (sub) sub.innerText = data.filtered ? 'Expansiones con sniffs coincidentes:' : 'Selecciona una expansion para explorar sus sniffs:';
    const grid = document.getElementById('exp-grid');
    grid.innerHTML = '';
    EXPANSIONS.forEach(exp => {
        const cnt = counts[exp.id] || 0;
        const _hasFilter = Boolean(document.getElementById('opcode').value.trim() || document.getElementById('search').value.trim() || document.getElementById('direction').value.trim());
        if (_hasFilter && cnt === 0) return;
        const card = document.createElement('div');
        card.className = 'exp-card' + (cnt === 0 ? ' empty' : '');
        card.style.setProperty('--accent', exp.color);
        card.onclick = () => selectExpansion(exp);
        const label = data.filtered ? (cnt === 1 ? '1 sniff coincide' : `${cnt} sniffs coinciden`) : (cnt === 1 ? '1 sniff' : `${cnt} sniffs`);
        card.innerHTML = `<img src="${exp.logo}" alt="${exp.name}" class="exp-logo-img" onerror="this.style.display='none'"><div><div class="exp-title">${exp.name}</div><div class="exp-sub">${exp.ver}</div></div><div class="exp-count">${label}</div>`;
        grid.appendChild(card);
    });
}

async function renderPatchBar() {
    const bar = document.getElementById('patch-bar'); bar.innerHTML = '';
    const patches = SUB_PATCHES[selectedExpansion];
    if (!patches) return;
    const res = await fetch(`/api/patch-counts?expansion=${selectedExpansion}&t=` + Date.now(), { cache: 'no-store' });
    const data = await res.json();
    const counts = data.counts || {};
    const totalExp = Object.values(counts).reduce((a, b) => a + b, 0);
    const makeBtn = (patchVal, text) => {
        const btn = document.createElement('button');
        btn.style.cssText = selectedPatch === patchVal ? `background:${selectedExpansionObj.color}; color:#111; border:2px solid #fff; padding:6px 14px; border-radius:20px; font-weight:800;` : `background:#1c2029; color:#ccc; border:1px solid #333a48; padding:6px 14px; border-radius:20px; font-weight:600;`;
        btn.innerText = text;
        btn.onclick = () => { selectedPatch = patchVal; selectedFileId = ''; renderPatchBar(); loadMatchingFiles(); };
        bar.appendChild(btn);
    };
    makeBtn('', `Todos (${totalExp})`);
    patches.forEach(p => makeBtn(p, `${p} (${counts[p] || 0})`));
}

function selectExpansion(exp) {
    selectedExpansion = exp.id; selectedExpansionObj = exp; selectedPatch = ''; selectedFileId = '';
    document.getElementById('home-view').classList.add('hidden');
    document.getElementById('explorer-view').classList.remove('hidden');
    document.getElementById('btn-back-home').classList.remove('hidden');
    const badge = document.getElementById('current-exp-badge');
    badge.innerText = exp.name; badge.style.background = exp.color; badge.classList.remove('hidden');
    renderPatchBar();
    loadMatchingFiles();
}

function showHome() {
    selectedExpansion = ''; selectedExpansionObj = null; selectedPatch = ''; selectedFileId = '';
    document.getElementById('explorer-view').classList.add('hidden');
    document.getElementById('home-view').classList.remove('hidden');
    document.getElementById('btn-back-home').classList.add('hidden');
    document.getElementById('current-exp-badge').classList.add('hidden');
    document.getElementById('results').innerHTML = '';
    if (!new URLSearchParams(window.location.search).get("view")) { renderExpansions(); }
}

function clearSearch() { document.getElementById('opcode').value = ''; document.getElementById('search').value = ''; document.getElementById('direction').value = ''; const et = document.getElementById('entity_type'); if (et) et.value = ''; const co = document.getElementById('common_opcodes'); if (co) co.value = ''; runSearch(); }
function runSearch() { if (!selectedExpansion) renderExpansions(); else if (selectedFileId) loadPackets(0); else loadMatchingFiles(); }
function backToFilesList() { selectedFileId = ''; selectedFileName = ''; document.getElementById('packets-section').classList.add('hidden'); document.getElementById('files-list-section').classList.remove('hidden'); loadMatchingFiles(); }
function openParsedFile(fileId, fileName) { selectedFileId = fileId; selectedFileName = fileName; document.getElementById('files-list-section').classList.add('hidden'); document.getElementById('packets-section').classList.remove('hidden'); document.getElementById('selected-file-title').innerText = `Archivo: ${fileName}`; loadPackets(0); }
async function loadMatchingFiles() {
    document.getElementById('packets-section').classList.add('hidden');
    document.getElementById('files-list-section').classList.remove('hidden');
    const listEl = document.getElementById('parsed-files-list'), sumEl = document.getElementById('files-summary');
    listEl.innerHTML = '<div style="color:#aaa;">Buscando archivos coincidentes...</div>';
    const params = new URLSearchParams({ expansion: selectedExpansion, patch: selectedPatch, opcode: document.getElementById('opcode').value, search: document.getElementById('search').value, direction: document.getElementById('direction').value, t: Date.now() });
    const r = await fetch('/api/search-files?' + params.toString(), { cache: 'no-store' });
    const d = await r.json();
    listEl.innerHTML = '';
    if (!d.files || d.files.length === 0) { sumEl.innerText = ''; listEl.innerHTML = '<div class="panel" style="color:#ff8a80;">Ningun archivo parseado coincide con los filtros actuales.</div>'; return; }
    sumEl.innerText = d.filtered ? `Mostrando ${d.files.length} archivos coincidentes (haz clic para ver paquetes):` : `Archivos parseados disponibles (${d.files.length}):`;
          d.files.forEach(f => {
          const div = document.createElement('div'); div.className = 'packet'; div.style.cursor = 'pointer';
          const fnameVal = f.filename || f.name || ('Sniff #' + f.id);
          const patchTag = f.patch ? `<span class="badge" style="background:#37474f;">${f.patch}</span>` : '';
          const countLabel = d.filtered ? `${f.match_count} coincidencias` : `${f.match_count} paquetes`;
          const countColor = d.filtered ? '#4caf50' : '#f8b700';
          const exportFileBtn = `<button type="button" style="margin-left:8px; padding:2px 8px; font-size:11px; background:#1565c0; color:#fff; border:1px solid #42a5f5; border-radius:4px; cursor:pointer;" onclick="event.stopPropagation(); exportOpcodeSniffs('${f.id}')">${window._t ? _t('Exportar') : 'Exportar'}</button>`;
          div.innerHTML = `<div class="packet-header"><span><strong class="wpp-no-i18n" style="color:#e6edf3;">${esc(fnameVal)}</strong> ${patchTag}${exportFileBtn}</span><span style="color:${countColor}; font-size:0.9em;">${countLabel}</span></div>`;
          div.onclick = () => openParsedFile(f.id, fnameVal);
          listEl.appendChild(div);
      });
}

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

function downloadCurrentSniff() {
    if (!selectedFileId) return;
    window.location.href = `/api/download/${selectedFileId}`;
}
async function loadPackets(offset) {
    currentOffset = offset;
    const params = new URLSearchParams({ expansion: selectedExpansion, patch: selectedPatch, file_id: selectedFileId, opcode: document.getElementById('opcode').value, search: document.getElementById('search').value, direction: document.getElementById('direction').value, limit, offset });
    const r = await fetch('/api/packets?' + params.toString(), { cache: 'no-store' }); const d = await r.json();
    const c = document.getElementById('results'); c.innerHTML = '';
    d.packets.forEach(pkt => {
        const dir = pkt.direction === 'ServerToClient' ? 'SMSG' : 'CMSG';
        const div = document.createElement('div'); div.className = 'packet'; div.dataset.fileId = selectedFileId || ''; div.dataset.pktNum = pkt.packet_number;
        div.innerHTML = `<div class="packet-header" onclick="this.parentElement.classList.toggle('open')"><span>#${pkt.packet_number} | <span class="${dir}">${pkt.opcode}</span> <span class="badge" style="background:#263238; color:#80cbc4; font-family:monospace;">ID: ${pkt.opcode_hex}</span></span><span style="display:flex; align-items:center; gap:8px;"><button type="button" style="padding:2px 8px; font-size:11px; background:#1565c0; color:#fff; border:1px solid #42a5f5; border-radius:4px; cursor:pointer;" onclick="event.stopPropagation(); copySinglePacket(this)">Copiar</button><span style="color:#888;font-size:0.9em;">${pkt.timestamp}</span></span></div><pre>${formatPayloadWithWowhead(pkt.payload)}</pre>${window.renderAiGuessHtml ? window.renderAiGuessHtml(pkt) : ""}`;
        c.appendChild(div);
    });
    document.getElementById('page-info').innerText = `Mostrando ${currentOffset + 1} - ${currentOffset + d.packets.length}`;
}

function esc(t) {
    return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}



function formatPayloadWithWowhead(raw) {
    const wh = "https://" + "https://wowhead.com";
    let safe = esc(raw);
    safe = safe.replace(/\b(SpellID|Spell)\b([:\s=]+)(\d{1,8})\b/gi, `$1$2<a href="${wh}/spell=$3" target="_blank" style="color:#ffab00; text-decoration:underline;">$3</a>`);
    safe = safe.replace(/\b(Entry|Creature)\b([:\s=]+)(\d{1,8})\b/gi, `$1$2<a href="${wh}/npc=$3" target="_blank" style="color:#64b5f6; text-decoration:underline;">$3</a>`);
    safe = safe.replace(/\b(QuestID|Quest)\b([:\s=]+)(\d{1,8})\b/gi, `$1$2<a href="${wh}/quest=$3" target="_blank" style="color:#81c784; text-decoration:underline;">$3</a>`);
    safe = safe.replace(/\b(ItemID|Item)\b([:\s=]+)(\d{1,8})\b/gi, `$1$2<a href="${wh}/item=$3" target="_blank" style="color:#ba68c8; text-decoration:underline;">$3</a>`);
    return safe;
}
function prevPage() { if (currentOffset >= limit) loadPackets(currentOffset - limit); }
function nextPage() { loadPackets(currentOffset + limit); }
async function shutdownServer() { if (!confirm('Cerrar el servidor web?')) return; try { await fetch('/api/shutdown', { method: 'POST' }); } catch (e) {} document.body.innerHTML = 'Servidor cerrado. Ya puedes cerrar esta pestana.'; }
const _initView = new URLSearchParams(window.location.search).get('view');
if (!_initView || _initView === 'search') {
  renderExpansions();
}












fetch('/api/settings?t=' + Date.now(), { cache: 'no-store' })
    .then(r => r.json())
    .then(d => {
        if (d.config_error) {
            showToast('Aviso de integridad en config.json:\n' + d.config_error, 'error', 12000);
        }
    })
    .catch(() => {});


const ENTRY_TYPES = [
    { val: '', label: 'None (Texto libre)', ph: 'Texto libre (GUID, texto...)' },
    { val: 'Spell:', label: 'Spell', ph: 'ID de Spell (ej. 133)...' },
    { val: 'Map:', label: 'Map', ph: 'ID de Map (ej. 571)...' },
    { val: 'LFGDungeon:', label: 'LFGDungeon', ph: 'ID de LFGDungeon...' },
    { val: 'Battleground:', label: 'Battleground', ph: 'ID de Battleground...' },
    { val: 'Entry:', label: 'Unit', ph: 'Entry de Criatura / NPC...' },
    { val: 'GameObject:', label: 'GameObject', ph: 'Entry de GameObject...' },
    { val: 'Item:', label: 'Item', ph: 'ID de Item...' },
    { val: 'Quest:', label: 'Quest', ph: 'ID de Quest...' },
    { val: 'PageText:', label: 'PageText', ph: 'ID de PageText...' },
    { val: 'NpcText:', label: 'NpcText', ph: 'ID de NpcText...' },
    { val: 'Gossip:', label: 'Gossip', ph: 'ID de Gossip...' },
    { val: 'Zone:', label: 'Zone', ph: 'ID de Zone...' },
    { val: 'Area:', label: 'Area', ph: 'ID de Area...' },
    { val: 'Phase:', label: 'Phase', ph: 'ID de Phase...' },
    { val: 'Player:', label: 'Player', ph: 'Nombre o GUID de Player...' },
    { val: 'OPCODE_NAME', label: 'Opcode Name', ph: 'Nombre de Opcode (ej. SMSG_SPELL_GO)...' },
    { val: 'OPCODE_NUM', label: 'Opcode Number', ph: 'ID Hex o Numero (ej. 0x01EC)...' }
];

let searchRowsState = [{ type: '', value: '', op: '' }];

function renderSearchRows() {
    const container = document.getElementById('search-rows-container');
    if (!container) return;
    container.innerHTML = '';

    searchRowsState.forEach((row, idx) => {
        const div = document.createElement('div');
        div.style.cssText = 'display:flex; gap:8px; align-items:center; flex-wrap:wrap;';

        const selType = document.createElement('select');
        selType.style.cssText = 'width:185px; flex-shrink:0;';
        ENTRY_TYPES.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.val;
            opt.textContent = t.label;
            if (t.val === row.type) opt.selected = true;
            selType.appendChild(opt);
        });
        selType.onchange = () => {
            searchRowsState[idx].type = selType.value;
            renderSearchRows();
            syncSearchQueries(true);
        };

        const wrap = document.createElement('div');
        wrap.className = 'autocomplete-wrap';
        wrap.style.cssText = 'flex:1; min-width:240px; position:relative;';

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.autocomplete = 'off';
        inp.style.cssText = 'width:100%; box-sizing:border-box;' + ((row.type === 'OPCODE_NAME' || row.type === 'OPCODE_NUM') ? ' font-family:monospace;' : '');
        const meta = ENTRY_TYPES.find(t => t.val === row.type) || ENTRY_TYPES[0];
        inp.placeholder = meta.ph;
        inp.value = row.value;

        const dd = document.createElement('div');
        dd.className = 'autocomplete-list hidden';

        inp.oninput = () => {
            searchRowsState[idx].value = inp.value;
            if (row.type === 'OPCODE_NAME' || row.type === 'OPCODE_NUM') {
                fetchRowOpcodeSuggestions(inp.value, dd, idx, inp);
            } else {
                dd.classList.add('hidden');
            }
            syncSearchQueries(false);
        };
        inp.onfocus = () => {
            if ((row.type === 'OPCODE_NAME' || row.type === 'OPCODE_NUM') && inp.value.trim()) {
                fetchRowOpcodeSuggestions(inp.value, dd, idx, inp);
            }
        };
        document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) dd.classList.add('hidden'); });

        wrap.appendChild(inp);
        wrap.appendChild(dd);

        const selOp = document.createElement('select');
        selOp.style.cssText = 'width:120px; flex-shrink:0; border-color:' + (row.op ? '#f8b700' : '#333a48') + ';';
        [['', '-- Fin --'], ['AND', 'AND'], ['OR', 'OR'], ['NOT', 'AND NOT']].forEach(([v, lbl]) => {
            const o = document.createElement('option');
            o.value = v;
            o.textContent = lbl;
            if (v === row.op) o.selected = true;
            selOp.appendChild(o);
        });
        selOp.onchange = () => {
            searchRowsState[idx].op = selOp.value;
            if (selOp.value && idx === searchRowsState.length - 1) {
                searchRowsState.push({ type: '', value: '', op: '' });
            } else if (!selOp.value && idx < searchRowsState.length - 1) {
                searchRowsState = searchRowsState.slice(0, idx + 1);
            }
            renderSearchRows();
            syncSearchQueries(true);
        };

        div.appendChild(selType);
        div.appendChild(wrap);
        div.appendChild(selOp);
        container.appendChild(div);
    });
}

async function fetchRowOpcodeSuggestions(q, dd, idx, inp) {
    const term = q.trim();
    if (!term) { dd.classList.add('hidden'); return; }
    try {
        const r = await fetch('/api/opcode-suggestions?q=' + encodeURIComponent(term));
        const d = await r.json();
        if (!d.suggestions || d.suggestions.length === 0) { dd.classList.add('hidden'); return; }
        dd.innerHTML = '';
        d.suggestions.forEach(s => {
            const item = document.createElement('div');
            item.className = 'autocomplete-item';
            const dirTag = s.direction === 'ServerToClient' ? '<span class="SMSG">SMSG</span>' : '<span class="CMSG">CMSG</span>';
            item.innerHTML = `<span>${dirTag} <strong>${esc(s.opcode)}</strong></span><span style="color:#888; font-family:monospace;">${esc(s.opcode_hex)}</span>`;
            item.onclick = () => {
                const chosen = (searchRowsState[idx].type === 'OPCODE_NUM') ? s.opcode_hex : s.opcode;
                searchRowsState[idx].value = chosen;
                inp.value = chosen;
                dd.classList.add('hidden');
                syncSearchQueries(true);
            };
            dd.appendChild(item);
        });
        dd.classList.remove('hidden');
    } catch (e) {}
}

function syncSearchQueries(immediate) {
    let opParts = [];
    let entParts = [];
    let pendingOp = '';

    searchRowsState.forEach(r => {
        const val = r.value.trim();
        if (!val) {
            pendingOp = r.op || pendingOp;
            return;
        }
        const isOp = (r.type === 'OPCODE_NAME' || r.type === 'OPCODE_NUM');
        const term = isOp ? val : (r.type && !val.toLowerCase().startsWith(r.type.toLowerCase()) ? (r.type + val) : val);

        if (isOp) {
            if (opParts.length > 0) opParts.push(pendingOp || 'AND');
            else if (pendingOp === 'NOT') opParts.push('NOT');
            opParts.push(term);
        } else {
            if (entParts.length > 0) entParts.push(pendingOp || 'AND');
            else if (pendingOp === 'NOT') entParts.push('NOT');
            entParts.push(term);
        }
        pendingOp = r.op || 'AND';
    });

    document.getElementById('opcode').value = opParts.join(' ');
    document.getElementById('search').value = entParts.join(' ');
    if (immediate) runSearch();
    else debouncedSearch();
}

function addSearchRow(op = 'AND') {
    if (searchRowsState.length > 0 && !searchRowsState[searchRowsState.length - 1].op) {
        searchRowsState[searchRowsState.length - 1].op = op;
    }
    searchRowsState.push({ type: '', value: '', op: '' });
    renderSearchRows();
}

function removeLastSearchRow() {
    if (searchRowsState.length > 1) {
        searchRowsState.pop();
        searchRowsState[searchRowsState.length - 1].op = '';
        renderSearchRows();
        syncSearchQueries(true);
    }
}

window.addSearchRow = addSearchRow;
window.removeLastSearchRow = removeLastSearchRow;
renderSearchRows();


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
