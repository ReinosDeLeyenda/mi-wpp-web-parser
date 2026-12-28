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
  box.textContent = 'Leyendo contenido del archivo...';

  try {
    const res = await fetch('/api/diagnose-sniff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rel_path: relPath })
    });
    const d = await res.json();
    if (!res.ok) { box.textContent = 'No se pudo leer el archivo: ' + (d.detail || 'Error'); return; }

    if (d.media_type === 'image' && d.media_url) {
      box.innerHTML = `<div style="margin-bottom:8px;color:#8b949e;">Imagen (${d.disk_mb || 0} MB)</div><img src="${d.media_url}&t=${Date.now()}" style="max-width:100%;max-height:360px;border-radius:6px;border:1px solid #30363d;">`;
    } else if (d.media_type === 'video' && d.media_url) {
      box.innerHTML = `<div style="margin-bottom:8px;color:#8b949e;">Vídeo (${d.disk_mb || 0} MB)</div><video src="${d.media_url}&t=${Date.now()}" controls muted style="max-width:100%;max-height:360px;border-radius:6px;border:1px solid #30363d;"></video>`;
    } else {
      box.textContent = d.summary
        ? `Tamaño: ${d.disk_mb || 0} MB\n${d.summary}`
        : `Diagnóstico: ${d.repair_hint || 'Archivo no-sniff'}\nTamaño: ${d.disk_mb || 0} MB\nCabecera (Hex): ${d.header_hex || ''}\n\n--- Contenido / Vista Previa ---\n${d.ascii_preview || '(Sin texto legible)'}`;
    }
  } catch (e) {
    box.textContent = 'Error de red leyendo el contenido: ' + e;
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

window.addEventListener('DOMContentLoaded', () => {
  if (typeof window.openHambSection === 'function' && !window.openHambSection._wrappedJunk) {
    const _origOpenHamb = window.openHambSection;
    window.openHambSection = function(section) {
      const jnk = document.getElementById('junk-panel');
      if (section === 'junk') {
        ['config-panel', 'stats-panel', 'duplicates-panel', 'programs-panel'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
        if (jnk) { jnk.classList.remove('hidden'); jnk.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        loadJunkManager();
        if (typeof syncPanelsVisibility === 'function') syncPanelsVisibility();
        return;
      }
      if (jnk) jnk.classList.add('hidden');
      return _origOpenHamb.apply(this, arguments);
    };
    window.openHambSection._wrappedJunk = true;
  }

  const p = new URLSearchParams(window.location.search);
  if (p.get('view') === 'junk') {
    setTimeout(() => { if (typeof openHambSection === 'function') openHambSection('junk'); }, 150);
  }
});