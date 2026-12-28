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
