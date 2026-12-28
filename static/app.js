const byId = id => document.getElementById(id);
const translate = WPP_I18N.t;

function showToast(message, type = 'info', duration = 6000) {
    const toast = document.createElement('div');
    toast.className = 'toast-msg ' + type;
    toast.textContent = translate(message);
    const close = document.createElement('button');
    close.className = 'toast-close';
    close.ariaLabel = translate('Close');
    close.textContent = '×';
    close.onclick = () => toast.remove();
    toast.append(close);
    byId('toast-container').append(toast);
    if (duration > 0) setTimeout(() => toast.remove(), duration);
}

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
}

let versions;
function getVersions() {
    return versions ??= api('/api/versions').catch(err => {
        versions = null;
        throw err;
    });
}

let selectedExpansion = '', selectedPatch = '', selectedFileId = '', selectedFileName = '';
let currentOffset = 0, searchTimer, activeSearch;
const limit = 50;

function searchParams() {
    return new URLSearchParams({
        expansion: selectedExpansion,
        patch: selectedPatch,
        opcode: byId('opcode').value,
        search: byId('search').value,
        direction: byId('direction').value
    });
}

function renderIndexMode(data) {
    const mode = byId('index-mode');
    mode.textContent = translate(data.full_text_index ? 'Full-text search across indexed packets.' :
        'Lightweight search uses indexed entities. Open a capture to search its entire text.');
    if (data.unindexed_count) {
        mode.append(' ', translate('Captures needing reimport: {count}', {count: data.unindexed_count}));
    }
}

async function renderExpansions(signal) {
    const grid = byId('exp-grid');
    const [meta, data] = await Promise.all([getVersions(), api('/api/expansion-counts?' + searchParams(), {signal})]);
    if (signal.aborted) return;
    renderIndexMode(data);
    const count = data.counts.all || 0;
    byId('empty-library').hidden = !!count || data.filtered;
    byId('home-subtitle').textContent = data.filtered
        ? count ? 'Matching expansions' : 'No captures match your filters.'
        : count ? 'Choose an expansion' : '';
    grid.replaceChildren();
    if (!count) return;
    for (const exp of meta.expansions) {
        const total = data.counts[exp.id] || 0;
        if (!total && data.filtered) continue;
        const card = document.createElement('button');
        card.className = 'exp-card';
        card.disabled = total === 0;
        card.style.setProperty('--accent', exp.color);
        card.onclick = () => selectExpansion(exp);
        const logo = new Image();
        logo.loading = 'lazy';
        logo.decoding = 'async';
        logo.alt = '';
        logo.src = exp.logo;
        logo.onerror = () => logo.remove();
        const name = document.createElement('strong');
        name.textContent = exp.name;
        const detail = document.createElement('span');
        detail.textContent = exp.ver;
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = translate(total === 1 ? '1 capture' : '{count} captures', {count: total.toLocaleString()});
        card.append(logo, name, detail, badge);
        grid.append(card);
    }
}

async function selectExpansion(exp) {
    selectedExpansion = exp.id;
    selectedPatch = selectedFileId = '';
    byId('home-view').classList.add('hidden');
    byId('explorer-view').classList.remove('hidden');
    byId('btn-back-home').hidden = false;
    byId('btn-back-home').onclick = event => {
        event.preventDefault();
        selectedExpansion = selectedPatch = selectedFileId = '';
        byId('btn-back-home').hidden = true;
        byId('home-view').classList.remove('hidden');
        byId('explorer-view').classList.add('hidden');
        runSearch();
    };
    byId('current-exp-badge').textContent = exp.name;
    const bar = byId('patch-bar');
    bar.replaceChildren();
    runSearch();
    const patches = (await getVersions()).sub_patches[exp.id];
    if (!patches) return;
    try {
        const {counts} = await api('/api/patch-counts?expansion=' + encodeURIComponent(exp.id));
        if (selectedExpansion !== exp.id) return;
        for (const patch of ['', ...patches]) {
            const button = document.createElement('button');
            button.textContent = patch ? `${patch} (${counts[patch] || 0})` : 'All patches';
            button.ariaPressed = String(patch === selectedPatch);
            button.onclick = () => {
                bar.querySelector('[aria-pressed=true]').ariaPressed = 'false';
                button.ariaPressed = 'true';
                selectedPatch = patch;
                backToFilesList();
            };
            bar.append(button);
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function runSearch(offset = 0) {
    clearTimeout(searchTimer);
    activeSearch?.abort();
    if (filters.getAttribute('aria-invalid') === 'true') return;
    byId('home-view').hidden = byId('explorer-view').hidden = false;
    const controller = activeSearch = new AbortController();
    const region = byId('search-panel');
    region.ariaBusy = 'true';
    byId('site-error').textContent = '';
    try {
        if (!selectedExpansion) await renderExpansions(controller.signal);
        else if (selectedFileId) await loadPackets(offset, controller.signal);
        else await loadMatchingFiles(controller.signal);
    } catch (err) {
        if (!controller.signal.aborted) {
            byId('site-error').textContent = err.message;
            if (selectedFileId) byId('results').textContent = '';
            else if (selectedExpansion) byId('files-summary').textContent = '';
            else byId('exp-grid').replaceChildren();
        }
    } finally {
        if (activeSearch === controller) region.ariaBusy = 'false';
    }
}

function backToFilesList() {
    selectedFileId = selectedFileName = '';
    runSearch();
}

async function loadMatchingFiles(signal) {
    byId('packets-section').classList.add('hidden');
    byId('files-list-section').classList.remove('hidden');
    const list = byId('parsed-files-list');
    const summary = byId('files-summary');
    list.replaceChildren();
    summary.textContent = 'Searching…';
    const data = await api('/api/search-files?' + searchParams(), {signal});
    if (signal.aborted) return;
    renderIndexMode(data);
    summary.textContent = data.files.length
        ? translate(data.files.length === 1 ? '1 capture' : '{count} captures', {count: data.files.length.toLocaleString()})
        : 'No captures match your filters.';
    const fragment = document.createDocumentFragment();
    for (const file of data.files) {
        const row = document.createElement('div');
        row.className = 'packet';
        const open = document.createElement('button');
        open.className = 'packet-header';
        const count = file.match_count == null ? translate('Possible match') :
            translate(data.filtered ? 'Matches: {count}' : 'Packets: {count}', {count: file.match_count.toLocaleString()});
        open.innerHTML = `<span data-raw>${esc(file.filename)} ${esc(file.patch)}</span><span class="badge">${esc(count)}</span>`;
        open.onclick = () => {
            selectedFileId = file.id;
            selectedFileName = file.filename;
            runSearch();
        };
        const exportButton = document.createElement('button');
        exportButton.textContent = 'Export';
        exportButton.onclick = () => exportOpcodeSniffs(file.id);
        row.append(open, exportButton);
        fragment.append(row);
    }
    list.append(fragment);
}

function downloadCurrentSniff() {
    if (selectedFileId) location.assign('/api/download/' + encodeURIComponent(selectedFileId));
}

function exportOpcodeSniffs(fileId = '') {
    const params = searchParams();
    params.set('file_id', fileId);
    location.assign('/api/export-opcode?' + params);
}

async function loadPackets(offset, signal) {
    byId('packets-section').classList.remove('hidden');
    byId('files-list-section').classList.add('hidden');
    byId('selected-file-title').textContent = selectedFileName;
    const params = searchParams();
    params.set('file_id', selectedFileId);
    params.set('offset', offset);
    params.set('limit', limit);
    const results = byId('results');
    results.textContent = 'Loading packets…';
    byId('page-info').textContent = '';
    byId('prev-page').disabled = byId('next-page').disabled = true;
    const data = await api('/api/packets?' + params, {signal});
    if (signal.aborted) return;
    currentOffset = offset;
    results.textContent = data.packets.length ? '' : 'No matching packets in this capture.';
    for (const packet of data.packets) {
        const dir = packet.direction === 'ServerToClient' ? 'SMSG' : 'CMSG';
        const row = document.createElement('div');
        row.className = 'packet';
        row.dataset.fileId = selectedFileId;
        row.dataset.pktNum = packet.packet_number;
        row.innerHTML = `<button class="packet-header" aria-expanded="false" data-raw>
            <span>#${esc(packet.packet_number)} · <span class="${dir}">${esc(packet.opcode)}</span> ${esc(packet.opcode_hex)}</span>
            <time>${esc(packet.timestamp)}</time></button>
            <button class="secondary">Copy</button><pre>${formatPayloadWithWowhead(packet.payload)}</pre>`;
        const [open, copy] = row.querySelectorAll('button');
        open.onclick = () => {
            const expanded = row.classList.toggle('open');
            open.ariaExpanded = String(expanded);
            if (expanded) window.WPP_AI_GUESS?.renderPacket(row, selectedFileName, packet);
        };
        copy.onclick = () => copySinglePacket(copy);
        results.append(row);
    }
    byId('prev-page').disabled = offset === 0;
    byId('next-page').disabled = offset + limit >= data.total_matched;
    byId('page-info').textContent = data.total_matched
        ? `${offset + 1}–${offset + data.packets.length} / ${data.total_matched.toLocaleString()}` : '0 / 0';
}

function prevPage() { if (currentOffset >= limit) runSearch(currentOffset - limit); }
function nextPage() { runSearch(currentOffset + limit); }

function formatPayloadWithWowhead(raw) {
    const paths = {spellid:'spell', spell:'spell', gameobject:'object', creature:'npc', questid:'quest', quest:'quest', itemid:'item', item:'item'};
    return esc(raw).replace(/\b(SpellID|Spell|GameObject|Creature|QuestID|Quest|ItemID|Item)\b([:\s=]+)(\d{1,8})\b/gi,
        (original, type, sep, id) => !Number(id) ? original : `${type}${sep}<a href="https://www.wowhead.com/${paths[type.toLowerCase()]}=${id}" target="_blank" rel="noopener noreferrer">${id}</a>`);
}

async function copySinglePacket(button) {
    const row = button.closest('.packet');
    const content = [selectedFileName, row.querySelector('.packet-header').textContent.trim(), row.querySelector('pre').textContent].join('\n');
    try {
        if (navigator.clipboard) await navigator.clipboard.writeText(content);
        else {
            const textarea = document.createElement('textarea');
            textarea.value = content;
            document.body.append(textarea);
            textarea.select();
            const copied = document.execCommand('copy');
            textarea.remove();
            button.focus();
            if (!copied) throw new Error();
        }
        showToast('Copied', 'success', 1800);
    } catch {
        showToast('Copy failed. Select the packet text and copy it manually.', 'error');
    }
}

const entryTypes = [
    ['', 'Free text'], ['OPCODE_NAME', 'Opcode name'], ['OPCODE_NUM', 'Opcode number'],
    ['Spell:', 'Spell'], ['Map:', 'Map'], ['LFGDungeon:', 'LFGDungeon'], ['Battleground:', 'Battleground'],
    ['Entry:', 'Unit'], ['GameObject:', 'Game object'], ['Item:', 'Item'], ['Quest:', 'Quest'],
    ['PageText:', 'Page text'], ['NpcText:', 'NPC text'], ['Gossip:', 'Gossip'], ['Zone:', 'Zone'],
    ['Area:', 'Area'], ['Phase:', 'Phase'], ['Player:', 'Player'], ['Achievement:', 'Achievement']
];
const filters = byId('search-rows-container');

function addSearchRow() {
    const row = document.createElement('div');
    row.className = 'filter-row';
    const index = filters.children.length;
    row.innerHTML = `<select aria-label="Filter type"></select>
        <input type="search" autocomplete="off" aria-label="Search value" maxlength="2048">
        <datalist id="suggestions-${index}"></datalist>
        <select aria-label="Combine with next filter"><option value="">End</option>
        <option value="AND">AND</option><option value="OR">OR</option><option value="AND NOT">AND NOT</option></select>`;
    const [type, op] = row.querySelectorAll('select');
    const input = row.querySelector('input');
    const suggestions = row.querySelector('datalist');
    for (const [key, label] of entryTypes) type.add(new Option(translate(label), key));
    function configure() {
        input.placeholder = translate(type.value === 'OPCODE_NAME' ? 'Example: SMSG_SPELL_GO' :
            type.value === 'OPCODE_NUM' ? 'Example: 0x01EC' : type.value ? 'Enter an ID or name' : 'Search packet text or GUID');
        suggestions.replaceChildren();
        if (type.value.startsWith('OPCODE')) input.setAttribute('list', suggestions.id);
        else input.removeAttribute('list');
    }
    configure();
    type.onchange = () => { configure(); syncSearchQueries(); };
    let timer;
    input.oninput = () => {
        clearTimeout(timer);
        if (input.hasAttribute('list') && input.value.trim()) {
            timer = setTimeout(async () => {
                const query = input.value;
                try {
                    const data = await api('/api/opcode-suggestions?q=' + encodeURIComponent(query));
                    if (input.value !== query || !input.hasAttribute('list')) return;
                    suggestions.replaceChildren(...data.suggestions.map(item =>
                        new Option(item.direction + ' ' + item.opcode + ' ' + item.opcode_hex,
                            type.value === 'OPCODE_NUM' ? item.opcode_hex : item.opcode)));
                } catch (err) { showToast(err.message, 'error'); }
            }, 200);
        } else suggestions.replaceChildren();
        syncSearchQueries(true);
    };
    input.onkeydown = event => { if (event.key === 'Enter') syncSearchQueries(); };
    op.onchange = () => {
        if (!op.value) while (row.nextElementSibling) row.nextElementSibling.remove();
        else if (!row.nextElementSibling) addSearchRow();
        byId('remove-filter').disabled = filters.children.length < 2;
        syncSearchQueries();
    };
    if (index) {
        filters.lastElementChild.querySelector('select:last-child').value ||= 'AND';
        type.value = filters.lastElementChild.querySelector('select').value;
        configure();
    }
    filters.append(row);
    byId('remove-filter').disabled = !index;
    if (index) input.focus();
}

function removeLastSearchRow() {
    if (filters.children.length < 2) return;
    filters.lastElementChild.remove();
    filters.lastElementChild.querySelector('select:last-child').value = '';
    byId('remove-filter').disabled = filters.children.length < 2;
    syncSearchQueries();
}

function clearSearch() {
    filters.replaceChildren();
    byId('direction').value = '';
    addSearchRow();
    syncSearchQueries();
}

function syncSearchQueries(debounce = false) {
    const query = {opcode: '', search: ''};
    let operator = 'AND', previous;
    for (const row of filters.children) {
        const type = row.querySelector('select').value;
        const input = row.querySelector('input');
        const value = input.value.trim();
        if (!value) continue;
        const field = type.startsWith('OPCODE') ? 'opcode' : 'search';
        if (previous && previous !== field && operator === 'OR') {
            clearTimeout(searchTimer);
            activeSearch?.abort();
            filters.setAttribute('aria-invalid', 'true');
            byId('home-view').hidden = byId('explorer-view').hidden = true;
            byId('site-error').textContent = translate('Use AND to combine opcodes with packet text.');
            return;
        }
        const term = field === 'opcode' || value.toLowerCase().startsWith(type.toLowerCase()) ? value : type + value;
        query[field] += (query[field] ? ' ' + operator + ' ' : operator === 'AND NOT' ? 'NOT ' : '') + term;
        previous = field;
        operator = row.querySelector('select:last-child').value || 'AND';
    }
    filters.removeAttribute('aria-invalid');
    byId('opcode').value = query.opcode;
    byId('search').value = query.search;
    clearTimeout(searchTimer);
    if (debounce) searchTimer = setTimeout(runSearch, 300);
    else runSearch();
}
addSearchRow();

async function loadGlobalStats() {
    const box = document.getElementById('stats-content');
    box.innerHTML = 'Loading…';
    try {
        const d = await api('/api/stats');
        const pk = d.packets;
        let errHtml = '';
        if (d.recent_errors && d.recent_errors.length > 0) {
            errHtml = `<h4 style="color:#ff8a80; margin:14px 0 8px 0;"><span>Recent failures</span> (${d.error_files})</h4><div class="sniff-list" style="max-height:240px; overflow-y:auto; border:1px solid #2c303a; border-radius:6px; padding:6px;">` +
                d.recent_errors.map(e => `<div class="sniff-item" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:8px; border-bottom:1px solid #222630;"><div style="display:flex; flex-direction:column; align-items:flex-start; gap:3px; flex:1; min-width:0; word-break:break-all;"><strong style="color:#ffcdd2; font-size:12px;" data-raw>${esc(e.filename)}</strong><span style="color:#aaa; font-family:monospace; font-size:11px;" data-raw>${esc(e.error_msg)}</span></div><button type="button" class="secondary" style="font-size:11px; padding:4px 10px; border-color:#58a6ff; color:#58a6ff; flex-shrink:0;" data-require="admin" data-enc="${encodeURIComponent(e.filename)}" onclick="if(typeof openInspectSniffModal==='function') openInspectSniffModal(decodeURIComponent(this.dataset.enc), this.closest('.sniff-item'))">Ver Sniff</button></div>`).join('') +
                `</div>`;
        }
        box.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; margin-bottom:14px;">
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #2c303a;"><div style="color:#888; font-size:11px;">Sniffs en Disco</div><strong style="font-size:18px; color:#fff;">${d.total_disk_files.toLocaleString()}</strong></div>
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #2e7d32;"><div style="color:#81c784; font-size:11px;">Parseados OK</div><strong style="font-size:18px; color:#81c784;">${d.parsed_files.toLocaleString()}</strong></div>
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #ef5350;"><div style="color:#ff8a80; font-size:11px;">Con Errores</div><strong style="font-size:18px; color:#ff8a80;">${d.error_files.toLocaleString()}</strong></div>
            </div>
            <div style="background:#12151c; padding:12px; border-radius:6px; border:1px solid #2c303a;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <span style="color:#f8b700; font-weight:bold;"><span>Packets processed</span> · ${pk.total.toLocaleString()}</span>
                    <button type="button" data-require="admin" id="btn-export-guessed-html" class="secondary" onclick="window.WPP_AI_GUESS.exportGuessedHtml()">Export guessed opcodes (.html)</button>
                    <button type="button" class="secondary" style="padding:4px 10px; font-size:12px; border-color:#f8b700; color:#f8b700;" onclick="window.location.href='/api/export-unparsed'">Exportar Opcodes No Parseados (.txt)</button>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px; font-family:monospace; font-size:12px;">
                    <div style="color:#81c784;"><span>Decoded:</span> <strong>${pk.ok.toLocaleString()}</strong> (${pk.ok_pct}%)</div>
                    <div style="color:#ff8a80;"><span>Errors:</span> <strong>${pk.err.toLocaleString()}</strong> (${pk.err_pct}%)</div>
                    <div style="color:#ffb74d;"><span>Skipped:</span> <strong>${pk.skipped.toLocaleString()}</strong> (${pk.skipped_pct}%)</div>
                    <div style="color:#90a4ae;"><span>Unknown structure:</span> <strong>${pk.no_struct.toLocaleString()}</strong> (${pk.no_struct_pct}%)</div>
                </div>
            </div>
            ${errHtml}
            ${(d.imperfect_files && d.imperfect_files.length > 0) ? `
                <h4 id="imperfect-title" style="color:#ffb74d; margin:14px 0 8px 0;"><span>Captures with errors or missing structures</span> (${d.imperfect_files.length})</h4>
                <div class="sniff-list" style="max-height:260px; overflow-y:auto; border:1px solid #2c303a; border-radius:6px; padding:6px;">
                    ${d.imperfect_files.map(f => {
                        const okPct = f.total_wpp > 0 ? ((f.parsed_ok / f.total_wpp) * 100).toFixed(1) : '0.0';
                        return `<div class="sniff-item" style="flex-direction:column; align-items:flex-start; gap:4px; padding:8px; border-bottom:1px solid #222630;">
                            <strong style="color:#e2e8f0; font-size:12px;" data-raw>${esc(f.filename)}</strong>
                            <div style="font-family:monospace; font-size:11px; display:flex; gap:12px; flex-wrap:wrap;">
                                <span style="color:#81c784;">OK: ${f.parsed_ok.toLocaleString()} (${okPct}%)</span>
                                <span style="color:#ff8a80;"><span>Errors:</span> ${f.parsed_err.toLocaleString()}</span>
                                <span style="color:#ffb74d;"><span>Skipped:</span> ${f.skipped.toLocaleString()}</span>
                                <span style="color:#90a4ae;"><span>Unknown structure:</span> ${f.no_struct.toLocaleString()}</span>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            ` : ''}
        `;
        if (window.WPP_ADMIN) refreshTelemetryGauges();
    } catch (e) {
        box.textContent = e.message;
    }
}
