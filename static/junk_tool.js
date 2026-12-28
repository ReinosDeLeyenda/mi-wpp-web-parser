const reviewedJunk = new Map();

async function loadJunkManager() {
  const list = document.getElementById('junk-files-list');
  const sub = document.getElementById('junk-summary-sub');
  const button = document.getElementById('btn-delete-all-junk');
  const t = window.WPP_I18N.t;
  if (!list) return;
  reviewedJunk.clear();
  button.disabled = true;
  button.textContent = t('Quarantine selected files');
  list.textContent = t('Scanning files…');
  try {
    await renderQuarantine(document.getElementById('junk-panel'));
    const {files} = await api('/api/junk-files');
    sub.textContent = t('Select files to quarantine') + ' · ' + files.length;
    list.textContent = files.length ? '' : t('No cleanup candidates found.');
    for (const file of files) {
      const row = document.createElement('div');
      row.className = 'sniff-item';
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.onchange = () => {
        if (box.checked) reviewedJunk.set(file.rel_path, file);
        else reviewedJunk.delete(file.rel_path);
        button.disabled = !reviewedJunk.size;
      };
      const name = document.createElement('code');
      name.textContent = file.rel_path;
      label.append(box, name, ' · ' + file.size_kb + ' KB');
      const preview = document.createElement('button');
      preview.textContent = t('Preview');
      preview.onclick = () => previewJunkFile(file.rel_path, row);
      row.append(label, preview);
      list.append(row);
    }
  } catch (err) {
    list.textContent = err.message;
  }
}

async function previewJunkFile(relPath, rowEl) {
  const box = document.getElementById('junk-preview-box');
  const meta = document.getElementById('junk-preview-meta');
  if (!box) return;

  document.querySelectorAll('#junk-files-list .sniff-item').forEach(r => r.style.background = 'transparent');
  if (rowEl) rowEl.style.background = '#1c2128';
  if (meta) meta.textContent = relPath;
  box.textContent = WPP_I18N.t('Reading file…');
  box.dataset.path = relPath;
  try {
    const data = await postJSON('/api/diagnose-sniff', {rel_path: relPath});
    if (box.dataset.path !== relPath) return;
    box.textContent = (data.disk_mb || 0) + ' MB\n';
    if (data.media_type && /^data:(image|video)\//.test(data.media_url)) {
      const video = data.media_type === 'video';
      const media = document.createElement(video ? 'video' : 'img');
      if (video) media.controls = true;
      else media.alt = relPath;
      media.src = data.media_url;
      media.style.cssText = 'max-width:100%;max-height:360px;border-radius:6px';
      box.append(media);
    } else {
      box.append(data.summary || data.ascii_preview || data.header_hex || '');
    }
  } catch (err) {
    if (box.dataset.path === relPath) box.textContent = err.message;
  }
}

async function deleteAllJunkFromPanel(btn) {
  const t = window.WPP_I18N.t;
  if (!reviewedJunk.size || !confirm(t('Move the selected files to quarantine?') + '\n\n' + [...reviewedJunk.keys()].join('\n'))) return;
  btn.disabled = true;
  try {
    const data = await api('/api/delete-junk-files', {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({files:[...reviewedJunk.values()]})});
    showToast(t('Quarantined') + ': ' + data.quarantined.length);
    if (data.skipped.length) alert(t('Skipped changed or unavailable files') + '\n' + data.skipped.join('\n'));
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    await loadJunkManager();
  }
}
