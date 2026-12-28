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

