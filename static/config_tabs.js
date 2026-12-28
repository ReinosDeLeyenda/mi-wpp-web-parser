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
