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

function releaseActiveCaptureCache(fid) {
    if (!fid) return;
    const url = '/api/release-capture?file_id=' + encodeURIComponent(fid);
    if (navigator.sendBeacon) navigator.sendBeacon(url, '');
    else fetch(url, { method: 'POST', keepalive: true }).catch(() => {});
}
window.addEventListener('beforeunload', () => {
    if (typeof selectedFileId !== 'undefined' && selectedFileId) releaseActiveCaptureCache(selectedFileId);
});

function backToFilesList() {
    releaseActiveCaptureCache(selectedFileId);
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
    const filesSec = byId('files-list-section');
    let sortSel = document.getElementById('explorer-files-sort');
    if (!sortSel && filesSec) {
      const actions = filesSec.querySelector('.heading .actions-group, .heading div, .actions-group') || filesSec.querySelector('.heading');
      if (actions) {
        sortSel = document.createElement('select');
        sortSel.id = 'explorer-files-sort';
        sortSel.ariaLabel = 'Sort captures';
        sortSel.style.cssText = 'margin-right:8px;';
        sortSel.innerHTML = `
          <option value="name_asc">${translate('Nombre (A-Z)')}</option>
          <option value="name_desc">${translate('Nombre (Z-A)')}</option>
          <option value="pkts_asc">${translate('Paquetes (menor a mayor)')}</option>
          <option value="pkts_desc">${translate('Paquetes (mayor a menor)')}</option>
        `;
        sortSel.onchange = () => runSearch(0);
        actions.prepend(sortSel);
      }
    }
    const sortBy = sortSel ? sortSel.value : 'name_asc';
    const sortedFiles = [...data.files].sort((a, b) => {
      const pa = Number(a.match_count ?? 0);
      const pb = Number(b.match_count ?? 0);
      if (sortBy === 'name_desc') return String(b.filename).localeCompare(String(a.filename));
      if (sortBy === 'pkts_asc') return pa - pb || String(a.filename).localeCompare(String(b.filename));
      if (sortBy === 'pkts_desc') return pb - pa || String(a.filename).localeCompare(String(b.filename));
      return String(a.filename).localeCompare(String(b.filename));
    });

    const fragment = document.createDocumentFragment();
    for (const file of sortedFiles) {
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
    let html = esc(raw).replace(/\b(SpellID|Spell|GameObject|Creature|QuestID|Quest|ItemID|Item)\b([:\s=]+)(\d{1,8})\b/gi,
        (original, type, sep, id) => !Number(id) ? original : `${type}${sep}<a href="https://www.wowhead.com/${paths[type.toLowerCase()]}=${id}" target="_blank" rel="noopener noreferrer">${id}</a>`);
    if (typeof window.highlightGuidsInHtml === 'function') {
        html = window.highlightGuidsInHtml(html);
    }
    return html;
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

window.openSniffPacketsByPath = async function(relPath) {
  const clean = String(relPath || '').trim();
  if (!clean) return;
  if (new URLSearchParams(location.search).get('view')) {
    const curMp = new URLSearchParams(location.search).get('max_pkts'); location.assign('/search?file=' + encodeURIComponent(clean) + (curMp ? '&max_pkts=' + encodeURIComponent(curMp) : ''));
    return;
  }
  const outer = clean.split(' -> ')[0];
  const baseName = outer.split(/[\\/]/).pop();
  const mExp = outer.match(/^(V\d+)[\\/]/i);
  const expId = mExp ? mExp[1].toUpperCase() : '';

  try {
    const tryExps = expId ? [expId, ''] : [''];
    let match = null;
    for (const ex of tryExps) {
      const params = new URLSearchParams({ expansion: ex, patch: '', opcode: '', search: '', direction: '' });
      const data = await api('/api/search-files?' + params.toString());
      const files = data.files || [];
      match = files.find(f =>
        f.filename === clean ||
        f.filename === outer ||
        f.filename.endsWith('\\' + baseName) ||
        f.filename.endsWith('/' + baseName) ||
        f.filename.includes(baseName)
      );
      if (match) break;
    }
    if (!match) {
      if (typeof showToast === 'function') showToast('Archivo no encontrado en el índice de paquetes.', 'error');
      return;
    }
    selectedExpansion = match.expansion || expId || 'V9';
    selectedPatch = '';
    selectedFileId = match.id;
    selectedFileName = match.filename;
    byId('search-panel')?.classList.remove('hidden');
    byId('home-view').classList.add('hidden');
    byId('explorer-view').classList.remove('hidden');
    byId('btn-back-home').hidden = false;
    byId('current-exp-badge').textContent = selectedExpansion;
    await runSearch(0);
  } catch (err) {
    if (typeof showToast === 'function') showToast(err.message, 'error');
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const targetFile = new URLSearchParams(location.search).get('file');
  if (targetFile) {
    setTimeout(() => window.openSniffPacketsByPath(targetFile), 120);
  }
});

(function initSmallCaptureToolbar() {
  let tinyFilesCache = null;

  async function getTinyFilesList(force = false) {
    const mp = parseInt(new URLSearchParams(location.search).get('max_pkts') || '5', 10) || 5;
    if (tinyFilesCache && !force && tinyFilesCache._mp === mp) return tinyFilesCache;
    try {
      const url = mp > 5 ? `/api/small-sniffs?max_pkts=${mp}` : '/api/system-stats';
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      const raw = mp > 5 ? (data.items || []) : (data.packet_stats?.tiny_list || []);
      tinyFilesCache = raw.map(entry => {
        const m = String(entry || '').match(/^\[(\d+)\s*pkts?\]\s*(.+)$/i);
        return m ? m[2].trim() : String(entry || '').trim();
      }).filter(Boolean);
    } catch (_) {
      tinyFilesCache = [];
    }
    if (tinyFilesCache) tinyFilesCache._mp = mp;
    return tinyFilesCache;
  }

  async function refreshSmallCaptureBar() {
    const titleEl = document.getElementById('selected-file-title');
    if (!titleEl || !selectedFileName) return;
    const headerRow = titleEl.parentElement;
    if (!headerRow) return;

    let bar = document.getElementById('small-capture-nav-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'small-capture-nav-bar';
      bar.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;';
      const actionsBox = headerRow.querySelector('.actions-group, div') || headerRow;
      actionsBox.style.marginLeft = 'auto';
      actionsBox.style.justifyContent = 'flex-end';
      actionsBox.prepend(bar);
    }

    const list = await getTinyFilesList(false);
    const curNorm = selectedFileName.replace(/\\/g, '/');
    const curOuter = curNorm.split(' -> ')[0];
    const idx = list.findIndex(f => { const fn = f.replace(/\\/g, '/'); return fn === curNorm || fn.split(' -> ')[0] === curOuter; });

    const prevPath = idx > 0 ? list[idx - 1] : '';
    const nextPath = (idx >= 0 && idx + 1 < list.length) ? list[idx + 1] : '';

    bar.innerHTML = '';

    if (idx >= 0) {
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'secondary';
      prevBtn.textContent = translate('◀ Captura anterior');
      prevBtn.disabled = !prevPath;
      prevBtn.onclick = () => prevPath && window.openSniffPacketsByPath(prevPath);

      const counter = document.createElement('span');
      counter.style.cssText = 'font-size:12px;color:#8b949e;padding:0 4px;font-family:monospace;';
      counter.textContent = `Small ${idx + 1}/${list.length}`;

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'secondary';
      nextBtn.textContent = translate('Siguiente captura ▶');
      nextBtn.disabled = !nextPath;
      nextBtn.onclick = () => nextPath && window.openSniffPacketsByPath(nextPath);

      bar.append(prevBtn, counter, nextBtn);
    }

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'secondary';
    delBtn.style.cssText = 'border-color:#f85149;color:#f85149;';
    delBtn.textContent = translate('Eliminar archivo');
    delBtn.onclick = async () => {
      if (!confirm(`Quarantine file and remove from index?\n\n${selectedFileName}`)) return;
      delBtn.disabled = true;
      try {
        const res = await fetch('/api/delete-error-sniff', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ rel_path: selectedFileName, delete_disk: true, force: true })
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.detail || 'Delete failed');
        if (typeof showToast === 'function') showToast('File quarantined and removed from index.', 'success');
        const updated = await getTinyFilesList(true);
        const jumpTo = nextPath || prevPath || updated[0] || '';
        if (jumpTo) {
          window.openSniffPacketsByPath(jumpTo);
        } else {
          backToFilesList();
        }
      } catch (err) {
        if (typeof showToast === 'function') showToast(err.message, 'error');
        delBtn.disabled = false;
      }
    };
    bar.append(delBtn);
  }

  const origLoadPackets = loadPackets;
  loadPackets = async function(offset, signal) {
    await origLoadPackets(offset, signal);
    if (!signal?.aborted) refreshSmallCaptureBar();
  };
})();
