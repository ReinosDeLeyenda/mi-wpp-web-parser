(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);

  function getActiveFileId() {
    if (typeof selectedFileId !== 'undefined' && selectedFileId) return String(selectedFileId);
    if (window.selectedFileId) return String(window.selectedFileId);
    const sel = document.getElementById('fileSelect') || document.querySelector('select[name="file_id"]');
    return (sel && sel.value) ? sel.value : (new URLSearchParams(window.location.search).get('file_id') || '');
  }

  function injectButton() {
    const card = document.getElementById('wpp-capture-summary-card');
    if (card && !document.getElementById('btn-open-go-map')) {
      const topRow = card.firstElementChild;
      if (topRow) {
        const btn = document.createElement('button');
        btn.id = 'btn-open-go-map'; btn.type = 'button'; btn.className = 'secondary';
        btn.style.cssText = 'padding:3px 10px;font-size:11.5px;border-color:#e3b341;color:#e3b341;font-weight:bold;';
        btn.textContent = _t('Mapa 2D GameObjects'); btn.onclick = () => openModal();
        topRow.appendChild(btn);
      }
    }
  }

  async function openModal(overrideFid) {
    const { MAP_NAMES, EXP_COLORS, ensureMeta } = window.WppGoMapAssets;
    let modal = document.getElementById('go-map-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'go-map-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:100010;background:rgba(1,4,9,0.88);display:flex;align-items:center;justify-content:center;padding:18px;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:96vw;max-width:1380px;height:90vh;display:flex;flex-direction:column;gap:10px;padding:14px;color:#e6edf3;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;color:#e3b341;">${_t('Mapa 2D de GameObjects Spawneados')}</h3><button type="button" id="go-close-top" class="secondary">Close</button></div><div style="color:#8b949e;"><span class="wpp-spinner"></span>${_t('Cargando capturas y expansiones...')}</div></div>`;
    modal.querySelector('#go-close-top').onclick = () => { modal.style.display = 'none'; };

    const [capRes, expRes] = await Promise.all([
      fetch('/api/indexed-captures?limit=250').then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/gameobject-expansions').then(r => r.ok ? r.json() : null).catch(() => null)
    ]);
    const caps = (capRes && capRes.captures) ? capRes.captures : [];
    const availExps = (expRes && expRes.expansions && expRes.expansions.length) ? expRes.expansions : Object.keys(EXP_COLORS).map(k => ({ id: k, label: k, sniff_count: 0 }));
    const fid = overrideFid !== undefined ? overrideFid : getActiveFileId();

    let mode = fid ? 'single' : 'global', selectedExps = new Set(availExps.map(e => e.id));
    let allGOs = [], exp = 'V3', maps = [], selMap = 0, filtered = [], selectedGuid = '', bgTimer = null;

    const capOptsHtml = `<option value="**GLOBAL**"${mode === 'global' ? ' selected' : ''}>\uD83C\uDF10 ${_t('Todos los sniffs (por expansión)')}</option>` + caps.map(c => `<option value="${c.id}"${mode === 'single' && String(c.id) === String(fid) ? ' selected' : ''}>#${c.id} \u00B7 ${c.filename}</option>`).join('');
    modal.firstElementChild.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#e3b341;">${_t('Mapa 2D de GameObjects Spawneados')} <span id="go-count-badge" style="font-size:12px;color:#8b949e;font-weight:normal;"></span></h3><button type="button" id="go-close-btn" class="secondary" style="padding:4px 12px;">Close</button></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0d1117;padding:8px 12px;border-radius:8px;border:1px solid #21262d;">
        <select id="go-cap-sel" style="max-width:250px;background:#161b22;color:#58a6ff;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;">${capOptsHtml}</select>
        <div id="go-exp-dd-wrap" style="position:relative;display:${mode === 'global' ? 'inline-block' : 'none'};">
          <button type="button" id="go-exp-dd-btn" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#e3b341;color:#e3b341;display:flex;align-items:center;gap:6px;"><span id="go-exp-dd-lbl"></span><span>&#9662;</span></button>
          <div id="go-exp-dd-menu" style="display:none;position:absolute;top:112%;left:0;min-width:265px;background:#161b22;border:1px solid #30363d;border-radius:8px;padding:8px 10px;z-index:99999;box-shadow:0 10px 28px rgba(0,0,0,0.85);">
            <div style="display:flex;justify-content:space-between;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid #21262d;font-size:11.5px;"><a href="#" id="go-exp-all" style="color:#58a6ff;text-decoration:none;">${_t('Marcar todas')}</a><a href="#" id="go-exp-none" style="color:#f85149;text-decoration:none;">${_t('Limpiar')}</a></div>
            <div id="go-exp-dd-list" style="display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto;"></div>
          </div>
        </div>
        <select id="go-map-sel" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;"></select>
        <select id="go-zone-sel" style="max-width:180px;background:#161b22;color:#e3b341;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"><option value="">${_t('Continente completo')}</option></select>
        <select id="go-subzone-sel" style="display:none;max-width:170px;background:#161b22;color:#58a6ff;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"><option value="">${_t('Toda la zona')}</option></select>
        <input type="text" id="go-filter-inp" placeholder="${_t('Filtrar Entry o Nombre...')}" style="flex:1;min-width:160px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;" />
        <select id="go-filter-mode" style="background:#161b22;color:#8b949e;border:1px solid #30363d;border-radius:6px;padding:5px 6px;font-size:12px;"><option value="any">${_t('Contiene')}</option><option value="starts">${_t('Empieza por')}</option></select>
        <select id="go-limit-sel" title="Max GameObjects to load" style="background:#161b22;color:#3fb950;border:1px solid #30363d;border-radius:6px;padding:5px 6px;font-size:12px;"><option value="1000">1,000</option><option value="5000" selected>5,000</option><option value="10000">10,000</option><option value="15000">15,000</option><option value="20000">20,000</option><option value="25000">25,000</option><option value="50000">50,000</option><option value="100000">All</option></select>
        <button type="button" id="go-reset-view" class="secondary" style="padding:5px 10px;font-size:12px;">${_t('Centrar Mapa')}</button>
        <button type="button" id="go-copy-sql" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">Copy SQL</button>
      </div>
      <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;flex:1;min-height:0;overflow:hidden;">
        <div style="display:flex;flex-direction:column;gap:6px;min-height:0;"><canvas id="go-2d-canvas" style="width:100%;height:100%;background:#090d14;border:1px solid #21262d;border-radius:8px;cursor:grab;"></canvas><div id="go-hover-bar" style="font-family:monospace;font-size:11.5px;color:#8b949e;">${_t('Rueda: Zoom - Arrastrar: Mover - Clic en zona: Ampliar')}</div></div>
        <div id="go-list" style="overflow-y:auto;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:6px;font-family:monospace;font-size:11.5px;"></div>
      </div>`;

    const cv = modal.querySelector('#go-2d-canvas'), listEl = modal.querySelector('#go-list'), hoverBar = modal.querySelector('#go-hover-bar');
    const badgeEl = modal.querySelector('#go-count-badge'), mapSel = modal.querySelector('#go-map-sel'), zoneSel = modal.querySelector('#go-zone-sel'), subZoneSel = modal.querySelector('#go-subzone-sel');
    const capSel = modal.querySelector('#go-cap-sel'), expWrap = modal.querySelector('#go-exp-dd-wrap'), expBtn = modal.querySelector('#go-exp-dd-btn');
    const expMenu = modal.querySelector('#go-exp-dd-menu'), expList = modal.querySelector('#go-exp-dd-list'), expLbl = modal.querySelector('#go-exp-dd-lbl');
    const inpFilter = modal.querySelector('#go-filter-inp'), selMode = modal.querySelector('#go-filter-mode'), limitSel = modal.querySelector('#go-limit-sel');

    const mapCanvas = window.WppGoMapCanvas.create(cv, hoverBar, {
      onMetaReady(wm) {
        const curZ = mapCanvas.getLockedZone() ? String(mapCanvas.getLockedZone().area_id) : '';
        zoneSel.innerHTML = `<option value="">${_t('Continente completo')}</option>` + (wm.zones || []).map(z => `<option value="${z.area_id}"${String(z.area_id) === curZ ? ' selected' : ''}>${z.area_name}</option>`).join('');
      },
      onZoneChange(z) {
        zoneSel.value = z ? String(z.area_id) : '';
        const subs = (z && z.subareas) ? z.subareas.slice().sort((a, b) => a.name.localeCompare(b.name)) : [];
        subZoneSel.style.display = subs.length ? 'inline-block' : 'none';
        subZoneSel.innerHTML = `<option value="">${_t('Toda la zona (' + subs.length + ' areas)')}</option>` + subs.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
      },
      onSelectGuid(guid) { selectedGuid = guid; applyFilter(); }
    });

    function updateExpLabel() {
      expLbl.textContent = selectedExps.size === 0 ? _t('Expansiones (0 sel.)') : (selectedExps.size === availExps.length ? _t('Todas las expansiones (' + availExps.length + ')') : _t('Expansiones (' + selectedExps.size + '/' + availExps.length + ')'));
    }

    availExps.forEach(item => {
      const col = EXP_COLORS[item.id] || '#e3b341', lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#e6edf3;cursor:pointer;padding:3px 4px;border-radius:4px;';
      lbl.innerHTML = `<span style="display:flex;align-items:center;gap:6px;"><input type="checkbox" value="${item.id}" checked style="accent-color:${col};cursor:pointer;"><span style="width:9px;height:9px;border-radius:50%;background:${col};display:inline-block;"></span><span>${item.label}</span></span><span style="color:#8b949e;font-family:monospace;font-size:11px;">${item.sniff_count}</span>`;
      const cb = lbl.querySelector('input');
      cb.onchange = () => { if (cb.checked) selectedExps.add(item.id); else selectedExps.delete(item.id); updateExpLabel(); if (mode === 'global') loadData(selMap); };
      expList.appendChild(lbl);
    });
    updateExpLabel();
    expBtn.onclick = (e) => { e.stopPropagation(); expMenu.style.display = expMenu.style.display === 'none' ? 'block' : 'none'; };
    expMenu.onclick = (e) => e.stopPropagation();
    modal.addEventListener('click', () => { expMenu.style.display = 'none'; });
    modal.querySelector('#go-exp-all').onclick = (e) => { e.preventDefault(); expList.querySelectorAll('input').forEach(cb => { cb.checked = true; selectedExps.add(cb.value); }); updateExpLabel(); if (mode === 'global') loadData(selMap); };
    modal.querySelector('#go-exp-none').onclick = (e) => { e.preventDefault(); expList.querySelectorAll('input').forEach(cb => { cb.checked = false; }); selectedExps.clear(); updateExpLabel(); if (mode === 'global') loadData(selMap); };

    let lastMatchedTotal = 0;
    let lastBaseCount = 0;
    let lastOverlay530Count = 0;
    function applyFilter() {
      const q = (inpFilter.value || '').trim().toLowerCase(), starts = selMode.value === 'starts' || q.startsWith('^'), term = q.replace(/^\^/, '');
      const _in530Box = g => Number(g.x) > 4000 && Number(g.x) < 11000 && Number(g.y) > -9000 && Number(g.y) < -1000; filtered = allGOs.filter(g => (Number(g.map_id) === Number(selMap) || (Number(selMap) === 0 && Number(g.map_id) === 530 && _in530Box(g))) && (!term || (starts ? (String(g.entry).startsWith(term) || (g.name || '').toLowerCase().startsWith(term)) : (String(g.entry).includes(term) || (g.name || '').toLowerCase().includes(term)))));
      const _extraTxt = lastOverlay530Count > 0 ? ` + ${lastOverlay530Count} de 530` : ''; const _totTxt = lastMatchedTotal > 0 ? ` / ${lastMatchedTotal} en BD` : ''; badgeEl.textContent = `(${filtered.length} cargados${_extraTxt}${_totTxt} en Map ${selMap})`;
      listEl.innerHTML = filtered.slice(0, 600).map(g => {
        const col = EXP_COLORS[g.expansion] || '#e3b341', isSel = g.guid === selectedGuid;
        const srcTag = mode === 'global' ? `[${g.expansion || 'V3'}] Sniff #${g.file_id} \u00B7 ` : '';
        return `<div class="go-row" data-guid="${g.guid}" style="padding:6px 8px;border-bottom:1px solid #21262d;cursor:pointer;background:${isSel ? '#1c2433' : 'transparent'};"><div style="display:flex;justify-content:space-between;gap:6px;"><span style="color:${col};font-weight:bold;">[${g.entry}] ${g.name || 'GameObject'}</span><span style="color:#8b949e;">${srcTag}pkt #${g.pkt || 0}</span></div><div style="color:#8b949e;margin-top:2px;">X:${g.x} Y:${g.y} Z:${g.z} O:${g.o}</div></div>`;
      }).join('') || _t('Sin GameObjects para este filtro.');
      listEl.querySelectorAll('.go-row').forEach(row => {
        row.onclick = () => { selectedGuid = row.dataset.guid; applyFilter(); };
        row.onmouseenter = () => { mapCanvas.setState({ hoverGuid: row.dataset.guid }); };
        row.ondblclick = () => { const gObj = filtered.find(x => x.guid === row.dataset.guid); mapCanvas.focusPoint(gObj); };
      });
      const _drawGOs = filtered.map(g => {
        if (Number(g.map_id) === 530 && Number(selMap) === 0 && typeof window.WPP_PROJECT_530 === 'function') {
          const pr = window.WPP_PROJECT_530(g);
          if (pr && pr.effMap === 0) return { ...g, x: pr.vx, y: pr.vy, _overlay530: true };
        }
        return g;
      });
      mapCanvas.setState({ selMap, exp, allGOs, filtered: _drawGOs, selectedGuid });
    }

    function triggerBgIndex() {
      const expsParam = Array.from(selectedExps).join(','); if (!expsParam) return;
      fetch('/api/gameobjects/index-bg?expansions=' + encodeURIComponent(expsParam), { method: 'POST' }).then(r => r.ok ? r.json() : null).then(() => {
        if (bgTimer) clearInterval(bgTimer);
        bgTimer = setInterval(async () => {
          if (modal.style.display === 'none' || mode !== 'global') { clearInterval(bgTimer); return; }
          const st = await fetch('/api/gameobjects/index-status').then(r => r.ok ? r.json() : null).catch(() => null);
          if (!st) return;
          if (st.running && st.total > 0) { hoverBar.textContent = `Indexando: ${st.done}/${st.total} (${st.current})...`; if (st.done > 0 && st.done % 3 === 0) loadData(selMap); }
          else if (!st.running) { clearInterval(bgTimer); if (st.total > 0) loadData(selMap); }
        }, 2500);
      }).catch(() => {});
    }

    const goCacheByKey = new Map();
    let loadGen = 0;

    async function fetchGlobalBatch(expsParam, limitVal, preferredMap, offsetVal = 0) {
      const safeLimit = Math.min(Math.max(Number(limitVal) || 5000, 1), 100000);
      const qs = '/api/global-gameobjects?expansions=' + encodeURIComponent(expsParam)
        + '&limit=' + encodeURIComponent(safeLimit)
        + (offsetVal ? '&offset=' + encodeURIComponent(offsetVal) : '')
        + (preferredMap !== undefined ? '&map_id=' + encodeURIComponent(preferredMap) : '');
      const r = await fetch(qs);
      if (!r.ok) return null;
      return r.json().catch(() => null);
    }

    async function loadData(preferredMap) {
      listEl.innerHTML = `<span class="wpp-spinner"></span>${_t('Consultando GameObjects...')}`;
      let res = null;
      const myGen = ++loadGen;
      if (mode === 'global') {
        const expsParam = Array.from(selectedExps).join(',');
        if (!expsParam) { allGOs = []; maps = []; selMap = 0; mapSel.innerHTML = `<option value="0">${_t('Sin expansiones seleccionadas')}</option>`; applyFilter(); return; }
        const cacheKey = `${expsParam}::${preferredMap ?? ''}`;
        const cached = goCacheByKey.get(cacheKey);
        const requestedLimit = Math.min(Number(limitSel.value) || 20000, 100000);
        if (cached && Array.isArray(cached.gameobjects) && cached.gameobjects.length) {
          res = { ...cached, gameobjects: cached.gameobjects.slice(0, requestedLimit) };
          allGOs = res.gameobjects;
          maps = res.maps || maps;
          exp = res.expansion || exp;
          selMap = (preferredMap !== undefined && maps.includes(Number(preferredMap))) ? Number(preferredMap) : (res.active_map !== undefined ? res.active_map : (maps[0] || 0));
          mapSel.innerHTML = maps.map(m => `<option value="${m}"${m === selMap ? ' selected' : ''}>Map ${m}${MAP_NAMES[m] ? ' - ' + MAP_NAMES[m] : ''}</option>`).join('') || `<option value="0">${_t('Sin mapas')}</option>`;
          applyFilter();
          hoverBar.textContent = `Mostrando ${allGOs.length} en cache ? actualizando...`;
        }
        const fresh = await fetchGlobalBatch(expsParam, requestedLimit, preferredMap, 0);
        if (myGen !== loadGen) return;
        if ((!fresh || !(fresh.gameobjects || []).length) && requestedLimit > 50000) {
          const fallback = await fetchGlobalBatch(expsParam, Math.min(requestedLimit, 100000), preferredMap, 0);
          if (myGen !== loadGen) return;
          res = fallback || fresh;
        } else {
          res = fresh;
        }
        triggerBgIndex();
      } else {
        res = await fetch('/api/capture-gameobjects?file_id=' + encodeURIComponent(capSel.value)).then(r => r.json()).catch(() => null);
      }
      if (myGen !== loadGen) return;
      if (!res) {
        if (allGOs.length) { hoverBar.textContent = 'Error refrescando; manteniendo cache.'; return; }
        listEl.innerHTML = _t('Error cargando datos.');
        return;
      }
      const nextGOs = res.gameobjects || [];
      let mergedGOs = nextGOs;
      let baseCount = nextGOs.length;
      let overlay530Count = 0;
      if (mode === 'global') {
        const expsParam = Array.from(selectedExps).join(',');
        const cacheKey = `${expsParam}::${preferredMap ?? ''}`;
        const prev = goCacheByKey.get(cacheKey);
        if (nextGOs.length || !prev || !prev.gameobjects?.length) {
          goCacheByKey.set(cacheKey, res);
          mergedGOs = nextGOs;
          baseCount = nextGOs.length;
        } else {
          mergedGOs = prev.gameobjects;
          baseCount = mergedGOs.length;
          res = prev;
        }
      }
      maps = res.maps || [];
      const _selArr = Array.from(selectedExps);
      exp = res.expansion || (_selArr.length ? _selArr[_selArr.length - 1] : 'V3');
      selMap = (preferredMap !== undefined && maps.includes(Number(preferredMap))) ? Number(preferredMap) : (res.active_map !== undefined ? res.active_map : (maps[0] || 0));
      if (mode === 'global' && Number(selMap) === 0) {
        const expsParam = Array.from(selectedExps).join(',');
        const r530 = await fetchGlobalBatch(expsParam, 50000, 530, 0).catch(() => null);
        if (myGen !== loadGen) return;
        const extra530 = (r530 && Array.isArray(r530.gameobjects)) ? r530.gameobjects : [];
        if (extra530.length) {
          const seen = new Set(mergedGOs.map(g => g.guid));
          const unique530 = extra530.filter(g => !seen.has(g.guid));
          overlay530Count = unique530.length;
          mergedGOs = mergedGOs.concat(unique530);
        }
      }
      allGOs = mergedGOs;
      lastBaseCount = baseCount;
      lastOverlay530Count = overlay530Count;
      lastMatchedTotal = Number(res.matched_total || 0);
      mapSel.innerHTML = maps.map(m => `<option value="${m}"${m === selMap ? ' selected' : ''}>Map ${m}${MAP_NAMES[m] ? ' - ' + MAP_NAMES[m] : ''}</option>`).join('') || `<option value="0">${_t('Sin mapas')}</option>`;
      mapCanvas.resetView(); applyFilter();
    }

    capSel.onchange = () => { mode = capSel.value === '**GLOBAL**' ? 'global' : 'single'; expWrap.style.display = mode === 'global' ? 'inline-block' : 'none'; loadData(); };
    mapSel.onchange = () => { const m = Number(mapSel.value); if (mode === 'global') loadData(m); else { selMap = m; mapCanvas.resetView(); applyFilter(); } };
    zoneSel.onchange = () => { const aid = Number(zoneSel.value); if (!aid) { mapCanvas.resetView(); return; } const wm = ensureMeta(selMap, String(exp).replace('_CLASSIC', '')); const found = (wm && wm.zones) ? wm.zones.find(z => z.area_id === aid) : null; if (found) mapCanvas.zoomToZone(found); };
    subZoneSel.onchange = () => { const sid = Number(subZoneSel.value), z = mapCanvas.getLockedZone(); if (!sid) { if (z) mapCanvas.zoomToZone(z); return; } const found = (z && z.subareas) ? z.subareas.find(s => s.id === sid) : null; if (found) mapCanvas.zoomToSubArea(found); };
    inpFilter.oninput = applyFilter; selMode.onchange = applyFilter; limitSel.onchange = () => { if (mode === 'global') loadData(selMap); };
    modal.querySelector('#go-reset-view').onclick = () => mapCanvas.resetView();
    modal.querySelector('#go-close-btn').onclick = () => { if (bgTimer) clearInterval(bgTimer); modal.style.display = 'none'; };
    modal.querySelector('#go-copy-sql').onclick = () => { const target = filtered.filter(g => !selectedGuid || g.guid === selectedGuid).slice(0, 200); navigator.clipboard.writeText(target.map(g => `INSERT INTO gameobject (id, map, position_x, position_y, position_z, orientation) VALUES (${g.entry}, ${g.map_id}, ${g.x}, ${g.y}, ${g.z}, ${g.o}); -- ${g.name || 'GO'} (${g.expansion || exp})`).join('\n')); hoverBar.textContent = _t('SQL copiado (' + target.length + ' filas)'); };

    await loadData();
  }

  if (window.WppToolsNav) {
    window.WppToolsNav.register({ id: 'tab-tools-go-map', path: '/map', label: 'GameObjects 2D Map', onOpen: () => openModal() });
  }
  setInterval(injectButton, 1200);
})();
