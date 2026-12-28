let currentSubpath = '', activeImport, folderRequest;
const configKeys = {wpp_path: 'cfg_wpp', sniffs_dir: 'cfg_sniffs', temp_dir: 'cfg_temp', workers: 'cfg_workers', max_ram_gb: 'cfg_ram'};
const flags = ['full_text_index', 'auto_delete_verified'];
let replaceEnabled = false;

async function loadSettings() {
    const settings = await api('/api/settings');
    for (const [key, id] of Object.entries(configKeys)) byId(id).value = settings[key] ?? '';
    for (const flag of flags) byId(flag).checked = Boolean(settings[flag]);
    replaceEnabled = byId('auto_delete_verified').checked;
    byId('save-settings').disabled = false;
    byId('settings-result').textContent = settings.config_error || '';
}

function togglePrivacy() {
    const visible = byId('cfg_wpp').type === 'password';
    for (const id of ['cfg_wpp', 'cfg_sniffs', 'cfg_temp']) byId(id).type = visible ? 'text' : 'password';
    byId('privacy-btn').textContent = visible ? 'Hide paths' : 'Show paths';
}

async function pickPath(id) {
    try {
        const result = await api(id === 'cfg_wpp' ? '/api/browse-file' : '/api/browse-folder');
        if (result.path) byId(id).value = result.path;
    } catch (err) { showToast(err.message, 'error'); }
}

function postJSON(url, data) {
    return api(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)});
}

byId('server-config').onsubmit = async event => {
    event.preventDefault();
    const settings = {};
    for (const [key, id] of Object.entries(configKeys)) {
        settings[key] = byId(id).type === 'number' ? byId(id).valueAsNumber : byId(id).value;
    }
    for (const flag of flags) settings[flag] = byId(flag).checked;
    if (settings.auto_delete_verified && !replaceEnabled &&
        !confirm(translate('Allow replacement of standalone SQLite files after verified archival?'))) {
        byId('auto_delete_verified').checked = false;
        return;
    }
    byId('save-settings').disabled = true;
    try {
        await postJSON('/api/settings', settings);
        replaceEnabled = settings.auto_delete_verified;
        byId('settings-result').textContent = 'Settings saved. Open Import to index your captures.';
    } catch (err) {
        byId('settings-result').textContent = err.message;
    } finally { byId('save-settings').disabled = false; }
};

function confirmShutdown() {
    if (confirm(translate('Shut down the server after active imports finish?'))) triggerSafeShutdown();
}

function configureGitHub(auth) {
    const form = byId('github-form');
    byId('callback-url').textContent = location.origin + '/api/auth/github/callback';
    function showStatus(state) {
        byId('github-status').textContent = state.github_enabled ? 'GitHub sign-in enabled' : 'GitHub sign-in disabled';
    }
    showStatus(auth);
    async function save(values) {
        try {
            const state = await postJSON('/api/auth/github/config', values);
            form.reset();
            showStatus(state);
        } catch (err) {
            byId('github-status').textContent = err.message;
        }
    }
    form.onsubmit = event => {
        event.preventDefault();
        save(Object.fromEntries(new FormData(form)));
    };
    byId('github-disable').onclick = () => {
        if (confirm(translate('Remove the stored GitHub credentials?'))) save({client_id: '', client_secret: ''});
    };
}

async function openCurrentSniffFolder() {
    try { await postJSON('/api/open-sniffs-folder', {subpath: currentSubpath}); }
    catch (err) { showToast(err.message, 'error'); }
}

function updateSelectionUI() {
    const selected = document.querySelectorAll('.item-chk:checked').length;
    const button = byId('btn-parse-selected');
    button.disabled = !selected;
    button.textContent = translate('Import selected ({count})', {count: selected});
}

async function loadLocalSniffs(subpath = currentSubpath) {
    folderRequest?.abort();
    const {signal} = folderRequest = new AbortController();
    currentSubpath = subpath;
    const list = byId('local-sniffs-list');
    const sort = byId('cfg-sort-sniffs');
    sort.onchange = null;
    list.textContent = 'Loading…';
    try {
        const [data, meta] = await Promise.all([api('/api/local-sniffs?subpath=' + encodeURIComponent(subpath), {signal}), getVersions()]);
        if (signal.aborted) return;
        if (data.error) {
            list.textContent = 'Capture folder unavailable. Check the server settings.';
            return;
        }
        list.innerHTML = `<div class="heading">
            <label class="check"><input type="checkbox">Select all</label>
            <strong data-raw></strong><button id="btn-parse-selected" disabled onclick="parseSelected(this)">Import selected</button></div>`;
        const toolbar = list.firstElementChild;
        toolbar.querySelector('strong').textContent = subpath || translate('Library root');
        toolbar.querySelector('input').onchange = event => {
            list.querySelectorAll('.item-chk').forEach(box => box.checked = event.target.checked);
            updateSelectionUI();
        };
        if (subpath) {
            const up = document.createElement('button');
            up.textContent = 'Parent folder';
            up.onclick = () => loadLocalSniffs(subpath.split(/[\\/]/).slice(0, -1).join('/'));
            toolbar.prepend(up);
        }
        function makeRow(file, path) {
            const row = document.createElement('div');
            row.className = 'sniff-item';
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.className = 'item-chk';
            box.value = path;
            box.ariaLabel = file.name;
            box.dataset.raw = '';
            box.onchange = updateSelectionUI;
            row.append(box);
            return row;
        }
        for (const folder of data.folders) {
            const row = makeRow(folder, folder.rel_path);
            const link = document.createElement('button');
            link.dataset.raw = '';
            link.textContent = '▸ ' + folder.name;
            link.onclick = () => loadLocalSniffs(folder.rel_path);
            row.append(link, translate('{done} of {count} indexed', {done: folder.imported_count, count: folder.items_count}));
            if (folder.extra_in_archives) row.append(translate('Additional archive entries: {count}', {count: folder.extra_in_archives}));
            list.append(row);
        }
        const entries = [];
        for (const file of data.files) {
            const row = makeRow(file, file.filename);
            const name = document.createElement('span');
            name.dataset.raw = '';
            name.textContent = [file.name, file.size_mb + ' MB', file.archive_summary].filter(Boolean).join(' · ');
            row.append(name);
            if (file.file_id) {
                const expansion = document.createElement('select');
                expansion.ariaLabel = translate('Expansion');
                for (const exp of meta.expansions) expansion.add(new Option(translate(exp.name), exp.id));
                expansion.value = file.expansion;
                expansion.onchange = async () => {
                    try {
                        await api('/api/files/' + file.file_id + '/expansion?expansion=' + encodeURIComponent(expansion.value), {method:'PATCH'});
                        file.expansion = expansion.value;
                    } catch (err) {
                        expansion.value = file.expansion;
                        showToast(err.message, 'error');
                    }
                };
                const remove = document.createElement('button');
                remove.className = 'danger';
                remove.textContent = 'Remove from index';
                remove.onclick = async () => {
                    if (!confirm(translate('Remove {name} from the index? The file will stay on disk.', {name: file.filename}))) return;
                    try {
                        await api('/api/files/' + file.file_id, {method: 'DELETE'});
                        loadLocalSniffs();
                    } catch (err) { showToast(err.message, 'error'); }
                };
                row.append(expansion, remove);
            }
            const parse = document.createElement('button');
            parse.textContent = file.imported ? 'Reimport' : 'Import';
            parse.onclick = () => importCaptures(parse, '/api/parse?filename=' + encodeURIComponent(file.filename));
            row.append(parse);
            entries.push({file, row});
        }
        // Move the existing rows so checked files and expansion controls keep their state.
        sort.onchange = () => {
            const direction = sort.value === 'size_desc' ? -1 : sort.value === 'size_asc' ? 1 : 0;
            entries.sort(({file: a}, {file: b}) =>
                direction * (a.size_bytes - b.size_bytes) || a.name.localeCompare(b.name));
            const fragment = document.createDocumentFragment();
            for (const {row} of entries) fragment.append(row);
            list.append(fragment);
        };
        sort.onchange();
        if (!data.files.length && !data.folders.length) list.append(translate('No supported captures in this folder.'));
    } catch (err) { if (!signal.aborted) list.textContent = err.message; }
}

async function cancelParse(button) {
    button.disabled = true;
    try { await api('/api/cancel-parse', {method:'POST'}); }
    catch (err) { button.disabled = false; showToast(err.message, 'error'); }
}

async function refreshProgress(signal) {
    try {
        const state = await api('/api/progress', {signal});
        if (signal.aborted || !state.total) return;
        const percent = Math.min(99, Math.max(0, Math.round((state.current - 1 + (state.sub_pct || 0)) * 100 / state.total)));
        byId('progress-text').textContent = state.current_file;
        byId('progress-counter').textContent = `${state.current} / ${state.total} (${percent}%)`;
        byId('progress-fill').style.width = percent + '%';
    } catch (err) {
        if (!signal.aborted) byId('progress-text').textContent = err.message;
    } finally {
        if (!signal.aborted) activeImport.timer = setTimeout(() => refreshProgress(signal), 1000);
    }
}

async function importCaptures(button, url, body) {
    if (activeImport) return;
    const {signal} = activeImport = new AbortController();
    button.disabled = true;
    byId('parse-summary-box').classList.add('hidden');
    byId('parse-progress-box').classList.remove('hidden');
    byId('progress-text').textContent = 'Preparing import…';
    byId('btn-cancel-parse').disabled = false;
    byId('progress-fill').style.width = '0%';
    byId('progress-counter').textContent = '';
    activeImport.timer = setTimeout(() => refreshProgress(signal), 1000);
    try {
        const data = body ? await postJSON(url, body) : await api(url, {method:'POST'});
        byId('parse-summary-box').classList.remove('hidden');
        const summary = [
            translate(data.cancelled ? 'Import interrupted' : 'Import complete'),
            translate(data.files_processed === 1 ? '1 file' : '{count} files', {count:data.files_processed}),
            translate('Packets: {count}', {count:data.packets_imported?.toLocaleString()}),
            translate('Skipped: {count}', {count:data.skipped_existing || 0}),
            translate('Errors: {count}', {count:data.errors?.length || 0}),
            data.elapsed_seconds + ' s'
        ];
        const stats = byId('parse-summary-stats');
        stats.replaceChildren();
        summary.forEach((item, index) => {
            if (index) stats.append(' · ');
            stats.append(item);
        });
        byId('parse-summary-details').textContent = [...(data.errors || []), ...(data.processed_files || [])].join('\n');
        await loadLocalSniffs();
    } catch (err) { showToast(err.message, 'error'); }
    finally {
        clearTimeout(activeImport.timer);
        activeImport.abort();
        activeImport = null;
        byId('parse-progress-box').classList.add('hidden');
        button.disabled = false;
    }
}

function parseSelected(button) {
    const paths = Array.from(document.querySelectorAll('.item-chk:checked'), box => box.value);
    if (paths.length) importCaptures(button, '/api/parse-selected', {paths});
}

function parseAll(onlyNew, button) {
    if (!onlyNew && !confirm(translate('Reimport all captures in this folder?'))) return;
    importCaptures(button, '/api/parse-all?' + new URLSearchParams({only_new: onlyNew, subpath: currentSubpath}));
}
