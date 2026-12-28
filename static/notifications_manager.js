async function loadNotificationsConfig() {
    const form = byId('notification-form');
    const feedback = byId('notif-feedback');
    const fields = form.querySelectorAll('[name]');
    function fill(config) {
        for (const field of fields) {
            const [section, key] = field.name.split('.');
            const value = config[section][key];
            if (field.type === 'checkbox') field.checked = !!value;
            else field.value = value ?? '';
        }
    }
    function setBusy(busy) {
        for (const group of form.querySelectorAll('fieldset')) group.disabled = busy;
        byId('btn-save-notifs').disabled = busy;
    }
    try {
        fill(await api('/api/notifications', {cache: 'no-store'}));
    } catch (err) {
        const retry = document.createElement('button');
        retry.textContent = 'Retry';
        retry.onclick = () => {
            feedback.replaceChildren();
            loadNotificationsConfig();
        };
        feedback.replaceChildren(err.message + ' ', retry);
        return;
    }
    setBusy(false);
    for (const field of fields) {
        field.onfocus = () => { if (field.value === '********') field.select(); };
        field.oninput = () => {
            const partial = field.value !== '********' && field.value.includes('********');
            field.setCustomValidity(partial ? translate('Replace the entire masked value.') : '');
        };
    }
    // Implicit submission (Enter) should never send a test message.
    form.querySelectorAll('[data-test]').forEach(button => {
        button.onclick = () => { if (form.reportValidity()) save(button.dataset.test); };
    });
    form.onsubmit = event => {
        event.preventDefault();
        save();
    };

    async function save(channel) {
        const trigger = document.activeElement;
        let saved = false;
        setBusy(true);
        feedback.textContent = 'Saving…';
        try {
            const payload = {};
            for (const field of fields) {
                const [section, key] = field.name.split('.');
                const values = payload[section] ??= {};
                values[key] = field.type === 'checkbox' ? field.checked :
                    field.tagName === 'TEXTAREA' ? field.value : field.value.trim();
            }
            const {config} = await postJSON('/api/notifications', payload);
            saved = true;
            fill(config);
            feedback.textContent = 'Notification settings saved.';
            if (channel) {
                await postJSON('/api/notifications/test', {channel});
                feedback.textContent = 'Test message sent.';
            }
            showToast(feedback.textContent, 'success');
        } catch (err) {
            feedback.textContent = (saved ? translate('Notification settings saved.') + ' ' : '') + err.message;
            showToast(feedback.textContent, 'error');
        } finally {
            setBusy(false);
            if (document.activeElement === document.body) trigger?.focus();
        }
    }
}
