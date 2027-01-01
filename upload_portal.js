(() => {
  const t = WPP_I18N.t;
  const form = document.getElementById('upload-form');
  const input = form.elements.files;
  const drop = document.getElementById('wpp-dropzone');
  const progress = document.getElementById('wpp-upload-progress');
  const results = document.getElementById('wpp-upload-results');
  const error = document.getElementById('upload-error');
  const submit = document.getElementById('submit-upload');

  drop.ondragover = event => {
    event.preventDefault();
    if (!input.disabled) drop.classList.add('hover');
  };
  drop.ondragleave = () => drop.classList.remove('hover');
  drop.ondrop = event => {
    event.preventDefault();
    drop.classList.remove('hover');
    if (input.disabled || !event.dataTransfer.files.length) return;
    input.files = event.dataTransfer.files;
    input.dispatchEvent(new Event('change'));
  };
  input.onchange = () => {
    error.textContent = input.files.length > 50 ? t('Choose up to 50 files at a time.') : '';
    submit.disabled = input.files.length > 50;
  };

  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled || input.files.length > 50) return;
    const body = new FormData(form);
    submit.disabled = input.disabled = form.elements.target_subdir.disabled = true;
    error.textContent = '';
    results.replaceChildren();
    progress.textContent = t('Uploading and validating…');
    try {
      const {results: items} = await api('/api/upload-sniffs', {method: 'POST', body});
      for (const item of items) {
        const accepted = item.status === 'accepted';
        const row = document.createElement('li');
        if (!accepted) row.className = 'rejected';
        const name = document.createElement('strong');
        name.dataset.raw = '';
        name.textContent = item.file;
        row.append(name);
        const status = document.createElement('p');
        const packets = {count: item.packets?.toLocaleString()};
        status.textContent = item.status === 'partial'
          ? t('Partially saved · {count} packets', packets)
          : accepted ? t('Accepted · {count} packets', packets) : t('Rejected');
        row.append(status);
        if (item.skipped) {
          const skipped = document.createElement('p');
          skipped.textContent = t('Skipped files in archive: {count}', {count: item.skipped});
          row.append(skipped);
        }
        for (const message of [item.reason, item.note, ...(item.saved_as || [])]) {
          if (!message) continue;
          const line = document.createElement('p');
          line.dataset.raw = '';
          line.textContent = item.saved_as?.includes(message) ? message : t(message);
          row.append(line);
        }
        if (item.not_saved?.length) {
          const retry = document.createElement('strong');
          retry.textContent = t('Retry only these unsaved captures.');
          row.append(retry);
          for (const path of item.not_saved) {
            const line = document.createElement('p');
            line.dataset.raw = '';
            line.textContent = path;
            row.append(line);
          }
        }
        results.append(row);
      }
      input.value = '';
    } catch (err) {
      error.textContent = err.message;
    } finally {
      progress.textContent = '';
      submit.disabled = input.disabled = form.elements.target_subdir.disabled = false;
    }
  };
})();
