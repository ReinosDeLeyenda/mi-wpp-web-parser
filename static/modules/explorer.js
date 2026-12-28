async function renderExpansions() {
    await versionsLoadedPromise;
    const params = new URLSearchParams({ opcode: document.getElementById('opcode').value, search: document.getElementById('search').value, direction: document.getElementById('direction').value, t: Date.now() });
    const res = await fetch('/api/expansion-counts?' + params.toString(), { cache: 'no-store' });
    const data = await res.json();
    const counts = data.counts || {};
    const sub = document.getElementById('home-subtitle');
    if (sub) {
      const k = data.filtered ? 'Expansiones con sniffs coincidentes:' : 'ui.t0100';
      sub.setAttribute('data-i18n', k);
      sub.innerText = window._t ? _t(k) : (data.filtered ? 'Expansiones con sniffs coincidentes:' : 'Selecciona una expansion para explorar sus sniffs:');
    }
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
    listEl.innerHTML = '<div style="color:#aaa;">' + (window._t ? _t('Buscando archivos coincidentes...') : 'Buscando archivos coincidentes...') + '</div>';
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


