async function loadJunkManager() {
  const listEl = document.getElementById('junk-files-list');
  const subEl = document.getElementById('junk-summary-sub');
  const delBtn = document.getElementById('btn-delete-all-junk');
  if (!listEl) return;

  listEl.innerHTML = '<div style="color:#8b949e;padding:8px;">' + (window._t ? _t('Buscando archivos no-sniff en el disco...') : 'Buscando archivos no-sniff en el disco...') + '</div>';
  if (delBtn) delBtn.disabled = true;

  try {
    const res = await fetch('/api/junk-files?t=' + Date.now(), { cache: 'no-store' });
    const d = await res.json();
    const files = (d.files || []).filter(f => !/\.(pkt|awps|sqlite|sqlite3|db|7z|zip|gz|rar)$/i.test(f.rel_path));
    if (!files.length) {
      if (subEl) subEl.textContent = '0 archivos basura encontrados.';
      listEl.innerHTML = '<div style="color:#3fb950;padding:12px;">No se encontraron archivos basura en la carpeta de sniffs.</div>';
      return;
    }

    if (subEl) subEl.textContent = `Se encontraron ${d.count} archivos no-sniff (${d.total_mb} MB recuperables).`;
    if (delBtn) {
      delBtn.disabled = false;
      delBtn.textContent = `Eliminar Todos (${d.count} • ${d.total_mb} MB)`;
    }

    listEl.innerHTML = files.map(f => {
      const enc = encodeURIComponent(f.rel_path);
      return `<div class="sniff-item" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;border-bottom:1px solid #21262d;cursor:pointer;" onclick="previewJunkFile(decodeURIComponent('${enc}'), this)">
        <div style="flex:1;min-width:0;word-break:break-all;font-family:monospace;font-size:12px;">
          <strong style="color:#e6edf3;">${esc(f.rel_path)}</strong>
          <span style="color:#d29922;margin-left:6px;">(${f.size_kb} KB)</span>
        </div>
        <button type="button" class="secondary" style="font-size:11px;padding:3px 9px;border-color:#58a6ff;color:#58a6ff;flex-shrink:0;">Ver contenido</button>
      </div>`;
    }).join('');

    if (files[0]) previewJunkFile(files[0].rel_path, listEl.firstElementChild);
  } catch (e) {
    listEl.innerHTML = '<div style="color:#f85149;">Error cargando archivos basura: ' + e + '</div>';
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
  if (!confirm('¿Eliminar permanentemente del disco TODOS los archivos basura listados?')) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Eliminando...'; }
  try {
    const res = await fetch('/api/delete-junk-files', { method: 'POST' });
    const d = await res.json();
    if (typeof showToast === 'function') showToast(`Limpieza completada: ${d.deleted} archivos eliminados (${d.freed_mb} MB liberados).`, 'success');
    loadJunkManager();
    if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
  } finally {
    if (btn) btn.disabled = false;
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