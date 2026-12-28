async function loadAnalyzeSniffsPanel() {
  const listEl = document.getElementById('analyze-sniffs-list');
  const subEl = document.getElementById('analyze-summary-sub');
  if (!listEl) return;

  listEl.innerHTML = '<div style="color:#8b949e;padding:10px;">Buscando sniffs dañados, corruptos y con errores...</div>';

  try {
    const [stats, corrupt] = await Promise.all([api('/api/stats'), api('/api/corrupt-sniffs')]);
    const itemsMap = new Map();
    for (const item of corrupt.items || []) {
      itemsMap.set(item.rel_path, {filename: item.rel_path, reason: [item.reason, Number(item.size_mb || 0) + ' MB'].filter(Boolean).join(' · '), tag: 'Corrupt'});
    }
    for (const e of stats.recent_errors || []) {
      if (!itemsMap.has(e.filename)) {
        itemsMap.set(e.filename, {filename: e.filename, reason: e.error_msg || WPP_I18N.t('Parse error'), tag: 'Error'});
      }
    }
    const items = [...itemsMap.values()];
    if (subEl) subEl.textContent = WPP_I18N.t('Select a capture to diagnose or repair') + ' (' + items.length + ')';
    listEl.replaceChildren();
    if (!items.length) {
      listEl.textContent = 'Great! No damaged or failed sniffs were found.';
      return;
    }
    for (const item of items) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'sniff-item secondary';
      row.style.cssText = 'display:flex;width:100%;text-align:left;gap:10px;align-items:center;margin-bottom:6px;';
      row.dataset.capture = item.filename;
      row.innerHTML = '<span style="flex:1;min-width:0;overflow-wrap:anywhere"><strong data-raw></strong> <small class="badge"></small>' +
        '<span data-raw class="diagnosis" style="display:block;font:12px monospace;color:#abb7c5"></span></span>' +
        '<span>Analyze / Repair</span>';
      row.querySelector('strong').textContent = item.filename;
      row.querySelector('small').textContent = item.tag;
      row.querySelector('.diagnosis').textContent = item.reason;
      row.onclick = () => openInspectSniffModal(item.filename, row);
      listEl.append(row);
    }
  } catch (err) {
    listEl.textContent = err.message;
  }
}
