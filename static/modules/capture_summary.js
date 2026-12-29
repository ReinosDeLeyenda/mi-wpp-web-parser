(function initCaptureSummary() {
  const _t = s => (typeof translate === 'function' ? translate(s) : s);

  function applyQuickEntityFilter(prefix, rawLabel) {
    const idOnly = String(rawLabel || '').split(/\s+/)[0].trim();
    if (!idOnly) return;
    const firstRowSelect = document.querySelector('#search-rows-container .filter-row select');
    const firstRowInput = document.querySelector('#search-rows-container .filter-row input[type="search"]');
    const searchInput = document.getElementById('search');
    if (firstRowSelect && prefix) {
      firstRowSelect.value = prefix;
      if (firstRowInput) firstRowInput.value = idOnly;
      if (searchInput) searchInput.value = `${prefix}${idOnly}`;
    } else if (searchInput) {
      searchInput.value = `${prefix}${idOnly}`;
    }
    if (typeof syncSearchQueries === 'function') syncSearchQueries();
    if (typeof runSearch === 'function') runSearch(0);
  }

  function renderPillGroup(titleText, items, prefix, accentColor) {
    if (prefix !== 'Map:') items = (items || []).filter(it => String(it.label || '').trim().split(/\s+/)[0] !== '0');
    if (!items || !items.length) return '';
    const pills = items.map(it => {
      const cnt = it.count ? ` <span style="opacity:0.75;">(${it.count})</span>` : '';
      const safeLbl = String(it.label).replace(/"/g, '&quot;');
      return `<button type="button" class="wpp-sum-pill" data-prefix="${prefix}" data-label="${safeLbl}" title="${_t('Filtrar captura por este elemento')}" style="background:#0d1117;color:${accentColor};border:1px solid #30363d;border-radius:14px;padding:2px 9px;font-size:11.5px;font-family:monospace;cursor:pointer;">${it.label}${cnt}</button>`;
    }).join('');
    return `<div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;"><strong style="color:#8b949e;font-size:11.5px;min-width:130px;">${titleText}:</strong><div style="display:flex;gap:5px;flex-wrap:wrap;flex:1;">${pills}</div></div>`;
  }

  let lastRenderedFileId = null;

  async function loadCaptureSummary(fileId) {
    const sec = document.getElementById('packets-section');
    const results = document.getElementById('results');
    if (!sec || !results || !fileId) return;

    let box = document.getElementById('wpp-capture-summary-card');
    if (!box) {
      box = document.createElement('div');
      box.id = 'wpp-capture-summary-card';
      box.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:10px 14px;margin:10px 0;display:grid;gap:7px;font-size:12px;';
      results.parentElement.insertBefore(box, results);
      box.addEventListener('click', e => {
        const pill = e.target.closest('button.wpp-sum-pill');
        if (!pill) return;
        applyQuickEntityFilter(pill.dataset.prefix || '', pill.dataset.label || '');
      });
    }

    if (lastRenderedFileId === String(fileId) && box.dataset.loaded === '1') return;
    lastRenderedFileId = String(fileId);
    box.dataset.loaded = '0';
    box.innerHTML = `<div style="color:#8b949e;font-size:12px;">${_t('Cargando resumen de la captura...')}</div>`;

    try {
      const res = await fetch(`/api/capture-summary?file_id=${encodeURIComponent(fileId)}`);
      if (!res.ok) { box.style.display = 'none'; return; }
      const d = await res.json();
      box.style.display = 'grid';
      box.dataset.loaded = '1';
      box.dataset.gossipCount = String(d.gossip_count || 0);

      const headerLine = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;border-bottom:1px solid #21262d;padding-bottom:6px;">
          <strong style="color:#58a6ff;font-size:12.5px;">${_t('Resumen de la captura')}</strong>
          <div style="display:flex;gap:12px;color:#8b949e;font-size:11.5px;font-family:monospace;">
            <span>${_t('Paquetes')}: <strong style="color:#e6edf3;">${Number(d.total_packets || 0).toLocaleString()}</strong></span>
            <span>${_t('Opcodes únicos')}: <strong style="color:#e6edf3;">${Number(d.unique_opcodes || 0).toLocaleString()}</strong></span>
          </div>
        </div>`;

      const groupsHtml = [
        renderPillGroup(_t('Mapas más visitados (Top 5)'), d.maps, 'Map:', '#3fb950'),
        renderPillGroup(_t('Hechizos más usados (Top 10)'), d.spells, 'Spell:', '#d2a8ff'),
        renderPillGroup(_t('Criaturas más vistas (Top 10)'), d.creatures, 'Entry:', '#79c0ff'),
        renderPillGroup(_t('Misiones (Top 5)'), d.quests, 'Quest:', '#d29922'),
        renderPillGroup(_t('Objetos (Top 5)'), d.objects, 'GameObject:', '#ffa657'),
        renderPillGroup(_t('Opcodes frecuentes'), (d.top_opcodes || []).map(o => ({ label: o.name, count: o.count })), 'OPCODE_NAME', '#c9d1d9')
      ].filter(Boolean).join('');

      box.innerHTML = headerLine + (groupsHtml || `<div style="color:#8b949e;">${_t('Sin entidades indexadas en esta captura.')}</div>`);
    } catch (_) {
      box.style.display = 'none';
    }
  }

  setInterval(() => {
    const sec = document.getElementById('packets-section');
    if (!sec || sec.classList.contains('hidden')) {
      lastRenderedFileId = null;
      return;
    }
    if (typeof selectedFileId !== 'undefined' && selectedFileId) {
      loadCaptureSummary(selectedFileId);
    }
  }, 400);
})();
