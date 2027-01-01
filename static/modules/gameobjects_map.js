(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);
  const MAP_NAMES = {0:'Eastern Kingdoms',1:'Kalimdor',530:'Outland',571:'Northrend',595:'StratholmeCOT',603:'Ulduar',631:'Icecrown Citadel',870:'Pandaria',1116:'Draenor',1220:'Broken Isles',1642:'Zandalar',1643:'Kul Tiras',2222:'Shadowlands',2444:'Dragon Isles',2552:'Khaz Algar'};
  const EXP_COLORS = {V1:'#e6cc80',V1_CLASSIC:'#f5e6b3',V2:'#1eff00',V2_CLASSIC:'#80ff66',V3:'#0070dd',V3_CLASSIC:'#66b3ff',V4:'#ff8000',V4_CLASSIC:'#ffb366',V5:'#00ff96',V5_CLASSIC:'#80ffca',V6:'#a335ee',V7:'#ff4040',V8:'#40c0ff',V9:'#c084fc',V10:'#f59e0b',V11:'#38bdf8',V12:'#f43f5e'};
  const imgCache = {}, metaCache = {};

  function ensureMeta(mapId, exp, cb) {
    const k = exp + ':' + mapId;
    if (metaCache[k]) return metaCache[k];
    const rec = { bounds: null, zones: [] };
    metaCache[k] = rec;
    fetch('/api/wowee-worldmap-meta?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(exp))
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d && d.ok && d.bounds) {
          rec.bounds = d.bounds;
          rec.zones = (d.zones || []).slice().sort((a, b) => a.area_name.localeCompare(b.area_name));
          const zSel = document.getElementById('go-zone-sel');
          if (zSel) {
            const curZ = window._wppLockedZone ? String(window._wppLockedZone.area_id) : '';
            zSel.innerHTML = '<option value="">' + _t('Continente completo') + '</option>' + rec.zones.map(z => '<option value="' + z.area_id + '"' + (String(z.area_id) === curZ ? ' selected' : '') + '>' + z.area_name + '</option>').join('');
          }
          cb();
        }
      }).catch(() => {});
    return rec;
  }

  function getMapImg(mapId, exp, cb, areaName) {
    const aKey = areaName || '', k = exp + ':' + mapId + ':' + aKey;
    if (imgCache[k]) return imgCache[k];
    const rec = { img: null, ok: false }; imgCache[k] = rec;
    const urls = aKey ? ['/api/wowee-worldmap-img?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(exp) + '&area_name=' + encodeURIComponent(aKey)] : ['/api/wowee-worldmap-img?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(exp), '/static/maps/' + exp + '/map_' + mapId + '.png', '/static/maps/map_' + mapId + '.png'];
    let i = 0; const im = new Image();
    im.onload = () => { rec.img = im; rec.ok = true; cb(); };
    im.onerror = () => { i++; if (i < urls.length) im.src = urls[i]; };
    im.src = urls[0]; return rec;
  }

  function getActiveFileId() {
    if (typeof selectedFileId !== 'undefined' && selectedFileId) return String(selectedFileId);
    if (window.selectedFileId) return String(window.selectedFileId);
    const sel = document.getElementById('fileSelect') || document.querySelector('select[name="file_id"]');
    return (sel && sel.value) ? sel.value : (new URLSearchParams(window.location.search).get('file_id') || '');
  }

  function injectButton() {
    const tabsBar = document.getElementById('tools-quick-tabs');
    if (tabsBar && !document.getElementById('tab-tools-go-map')) {
      const a = document.createElement('a'); a.id = 'tab-tools-go-map'; a.href = '/map'; a.textContent = _t('GameObjects 2D Map');
      if (window.location.pathname === '/map') a.setAttribute('aria-current', 'page');
      a.onclick = (e) => { e.preventDefault(); history.pushState(null, '', '/map'); openModal(); }; tabsBar.appendChild(a);
    }
    const card = document.getElementById('wpp-capture-summary-card');
    if (card && !document.getElementById('btn-open-go-map')) {
      const topRow = card.firstElementChild;
      if (topRow) {
        const btn = document.createElement('button'); btn.id = 'btn-open-go-map'; btn.type = 'button'; btn.className = 'secondary';
        btn.style.cssText = 'padding:3px 10px;font-size:11.5px;border-color:#e3b341;color:#e3b341;font-weight:bold;';
        btn.textContent = _t('Mapa 2D GameObjects'); btn.onclick = () => openModal(); topRow.appendChild(btn);
      }
    }
  }
  async function openModal(overrideFid) {
    let modal = document.getElementById('go-map-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'go-map-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:100010;background:rgba(1,4,9,0.88);display:flex;align-items:center;justify-content:center;padding:18px;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:96vw;max-width:1380px;height:90vh;display:flex;flex-direction:column;gap:10px;padding:14px;color:#e6edf3;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;color:#e3b341;">' + _t('Mapa 2D de GameObjects Spawneados') + '</h3><button type="button" id="go-close-top" class="secondary">Close</button></div><div style="color:#8b949e;">' + _t('Cargando capturas y expansiones...') + '</div></div>';
    modal.querySelector('#go-close-top').onclick = () => { modal.style.display = 'none'; };

    const [capRes, expRes] = await Promise.all([
      fetch('/api/indexed-captures?limit=200').then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/gameobject-expansions').then(r => r.ok ? r.json() : null).catch(() => null)
    ]);
    const caps = (capRes && capRes.captures) ? capRes.captures : [];
    const availExps = (expRes && expRes.expansions && expRes.expansions.length) ? expRes.expansions : Object.keys(EXP_COLORS).map(k => ({ id: k, label: k, sniff_count: 0 }));
    const fid = overrideFid !== undefined ? overrideFid : getActiveFileId();

    let mode = fid ? 'single' : 'global', selectedExps = new Set(availExps.map(e => e.id));
    let allGOs = [], exp = 'V3', maps = [], selMap = 0, filtered = [], selectedGuid = '', hoverGuid = '';
    let zoom = 1, panX = 0, panY = 0, dragging = false, lastMX = 0, lastMY = 0, bgTimer = null, screenPts = [];
    window._wppLockedZone = null; window._wppHoverZone = null;
    function detectCapExp(c) {
      const raw = String((c.expansion || '') + ' ' + (c.patch || '') + ' ' + (c.filename || '')).toUpperCase();
      const bm = raw.match(/(?:_|BUILD\s*|\b)(\d{4,6})(?:_|\b)/), build = bm ? parseInt(bm[1], 10) : 0;
      let base = 'V3'; const m = raw.match(/(?:^|[^A-Z0-9])(V1[0-2]|V[1-9])(?:[^0-9]|$)/);
      if (m) base = m[1];
      else if (raw.includes('CLASSIC') || raw.includes('VANILLA')) base = 'V1';
      else if (raw.includes('TBC')) base = 'V2';
      else if (raw.includes('WOTLK')) base = 'V3';
      else if (raw.includes('CATA')) base = 'V4';
      else if (raw.includes('MOP')) base = 'V5';
      else if (raw.includes('WOD')) base = 'V6';
      else if (raw.includes('LEGION')) base = 'V7';
      else if (raw.includes('BFA')) base = 'V8';
      else if (raw.includes('SHADOWLANDS')) base = 'V9';
      else if (raw.includes('DRAGONFLIGHT')) base = 'V10';
      else if (raw.includes('WAR WITHIN')) base = 'V11';
      else if (raw.includes('MIDNIGHT')) base = 'V12';
      if (['V1','V2','V3','V4','V5'].includes(base) && (build >= 30000 || /\b(?:1\.1[3-9]|2\.5\.|3\.4\.|4\.4\.|5\.5\.)/.test(raw) || raw.includes('CLASSIC_ERA'))) return base + '_CLASSIC';
      return base;
    }

    const capOptsHtml = '<option value="**GLOBAL**"' + (mode === 'global' ? ' selected' : '') + '>\uD83C\uDF10 ' + _t('Todos los sniffs (por expansi?n)') + '</option>' + caps.map(c => '<option value="' + c.id + '"' + (mode === 'single' && String(c.id) === String(fid) ? ' selected' : '') + '>#' + c.id + ' \u00B7 ' + c.filename + '</option>').join('');
    modal.firstElementChild.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#e3b341;">' + _t('Mapa 2D de GameObjects Spawneados') + ' <span id="go-count-badge" style="font-size:12px;color:#8b949e;font-weight:normal;"></span></h3><button type="button" id="go-close-btn" class="secondary" style="padding:4px 12px;">Close</button></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0d1117;padding:8px 12px;border-radius:8px;border:1px solid #21262d;"><select id="go-cap-sel" style="max-width:250px;background:#161b22;color:#58a6ff;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;">' + capOptsHtml + '</select><div id="go-exp-dd-wrap" style="position:relative;display:' + (mode === 'global' ? 'inline-block' : 'none') + ';"><button type="button" id="go-exp-dd-btn" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#e3b341;color:#e3b341;display:flex;align-items:center;gap:6px;"><span id="go-exp-dd-lbl">Expansiones (' + selectedExps.size + ')</span><span>&#9662;</span></button><div id="go-exp-dd-menu" style="display:none;position:absolute;top:112%;left:0;min-width:265px;background:#161b22;border:1px solid #30363d;border-radius:8px;padding:8px 10px;z-index:99999;box-shadow:0 10px 28px rgba(0,0,0,0.85);"><div style="display:flex;justify-content:space-between;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid #21262d;font-size:11.5px;"><a href="#" id="go-exp-all" style="color:#58a6ff;text-decoration:none;">' + _t('Marcar todas') + '</a><a href="#" id="go-exp-none" style="color:#f85149;text-decoration:none;">' + _t('Limpiar') + '</a></div><div id="go-exp-dd-list" style="display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto;"></div></div></div><select id="go-map-sel" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;"></select><select id="go-zone-sel" style="max-width:180px;background:#161b22;color:#e3b341;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"><option value="">' + _t('Continente completo') + '</option></select><select id="go-subzone-sel" style="display:none;max-width:170px;background:#161b22;color:#58a6ff;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"><option value="">Toda la zona</option></select><input type="text" id="go-filter-inp" placeholder="' + _t('Filtrar Entry o Nombre...') + '" style="flex:1;min-width:170px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;" /><select id="go-filter-mode" style="background:#161b22;color:#8b949e;border:1px solid #30363d;border-radius:6px;padding:5px 6px;font-size:12px;"><option value="any">' + _t('Contiene') + '</option><option value="starts">' + _t('Empieza por') + '</option></select><button type="button" id="go-reset-view" class="secondary" style="padding:5px 10px;font-size:12px;">' + _t('Centrar Mapa') + '</button><button type="button" id="go-copy-sql" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">Copy SQL</button></div><div style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;flex:1;min-height:0;overflow:hidden;"><div style="display:flex;flex-direction:column;gap:6px;min-height:0;"><canvas id="go-2d-canvas" style="width:100%;height:100%;background:#090d14;border:1px solid #21262d;border-radius:8px;cursor:grab;"></canvas><div id="go-hover-bar" style="font-family:monospace;font-size:11.5px;color:#8b949e;">' + _t(_t('Rueda: Zoom - Arrastrar: Mover - Clic en zona: Ampliar')) + '</div></div><div id="go-list" style="overflow-y:auto;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:6px;font-family:monospace;font-size:11.5px;"></div></div>';
    const cv = modal.querySelector('#go-2d-canvas'), ctx = cv.getContext('2d'), listEl = modal.querySelector('#go-list'), hoverBar = modal.querySelector('#go-hover-bar');
    const badgeEl = modal.querySelector('#go-count-badge'), mapSel = modal.querySelector('#go-map-sel'), zoneSel = modal.querySelector('#go-zone-sel'), subZoneSel = modal.querySelector('#go-subzone-sel');
    const capSel = modal.querySelector('#go-cap-sel'), expWrap = modal.querySelector('#go-exp-dd-wrap'), expBtn = modal.querySelector('#go-exp-dd-btn');
    const expMenu = modal.querySelector('#go-exp-dd-menu'), expList = modal.querySelector('#go-exp-dd-list'), expLbl = modal.querySelector('#go-exp-dd-lbl');
    const inpFilter = modal.querySelector('#go-filter-inp'), selMode = modal.querySelector('#go-filter-mode');

    function refreshCapSelect() {
      const curVal = capSel.value, visibleCaps = caps.filter(c => selectedExps.size === 0 || selectedExps.has(detectCapExp(c)));
      capSel.innerHTML = '<option value="**GLOBAL**"' + (mode === 'global' ? ' selected' : '') + '>\uD83C\uDF10 ' + _t('Todos los sniffs (por expansi?n)') + '</option>' + visibleCaps.map(c => '<option value="' + c.id + '"' + (String(c.id) === String(curVal) ? ' selected' : '') + '>#' + c.id + ' \u00B7 ' + c.filename + '</option>').join('');
    }
    function updateExpLabel() {
      expLbl.textContent = selectedExps.size === 0 ? _t('Expansiones (0 sel.)') : (selectedExps.size === availExps.length ? _t('Todas las expansiones (' + availExps.length + ')') : _t('Expansiones (' + selectedExps.size + '/' + availExps.length + ')'));
      refreshCapSelect();
    }
    availExps.forEach(item => {
      const col = EXP_COLORS[item.id] || '#e3b341', lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#e6edf3;cursor:pointer;padding:3px 4px;border-radius:4px;';
      lbl.innerHTML = '<span style="display:flex;align-items:center;gap:6px;"><input type="checkbox" value="' + item.id + '" checked style="accent-color:' + col + ';cursor:pointer;"><span style="width:9px;height:9px;border-radius:50%;background:' + col + ';display:inline-block;"></span><span>' + item.label + '</span></span><span style="color:#8b949e;font-family:monospace;font-size:11px;">' + item.sniff_count + '</span>';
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
        function getBounds() {
      if (window._wppLockedZone && window._wppLockedZone.bounds) {
        return { bounds: window._wppLockedZone.bounds, isZoneView: true };
      }
      const cleanExp = String(exp).replace('_CLASSIC', ''), wm = ensureMeta(selMap, cleanExp, draw);
      if (wm && wm.bounds) return { bounds: wm.bounds, isZoneView: false };
      const pts = allGOs.filter(g => g.map_id === selMap);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const g of pts) {
        if (g.x < minX) minX = g.x; if (g.x > maxX) maxX = g.x;
        if (g.y < minY) minY = g.y; if (g.y > maxY) maxY = g.y;
      }
      if (!isFinite(minX)) return { bounds: { minX: -500, maxX: 500, minY: -500, maxY: 500 }, isZoneView: false };
      const pad = Math.max(maxX - minX, maxY - minY, 40) * 0.12;
      return { bounds: { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad }, isZoneView: false };
    }

    function draw() {
      const rect = cv.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = rect.width, H = rect.height;
      ctx.fillStyle = '#090d14'; ctx.fillRect(0, 0, W, H);

      const { bounds, isZoneView } = getBounds();
      const spanY = Math.max(1, bounds.maxY - bounds.minY), spanX = Math.max(1, bounds.maxX - bounds.minX);
      const sc = Math.min((W - 40) / spanY, (H - 40) / spanX) * zoom;
      const cx = W / 2 + panX, cy = H / 2 + panY;
      const midY = (bounds.minY + bounds.maxY) / 2, midX = (bounds.minX + bounds.maxX) / 2;
      const toScreen = (wx, wy) => [cx - (wy - midY) * sc, cy - (wx - midX) * sc];
      const cleanExp = String(exp).replace('_CLASSIC', ''), wm = ensureMeta(selMap, cleanExp, draw);

      if (isZoneView && window._wppLockedZone) {
        const zImg = getMapImg(selMap, cleanExp, draw, window._wppLockedZone.area_name);
        if (zImg && zImg.ok && zImg.img) {
          const [zx0, zy0] = toScreen(bounds.maxX, bounds.maxY);
          const [zx1, zy1] = toScreen(bounds.minX, bounds.minY);
          ctx.drawImage(zImg.img, zx0, zy0, zx1 - zx0, zy1 - zy0);
        }
      } else {
        const mapRec = getMapImg(selMap, cleanExp, draw, '');
        if (mapRec && mapRec.ok && mapRec.img) {
          const [x0, y0] = toScreen(bounds.maxX, bounds.maxY);
          const [x1, y1] = toScreen(bounds.minX, bounds.minY);
          ctx.save(); ctx.globalAlpha = 0.88;
          ctx.drawImage(mapRec.img, x0, y0, x1 - x0, y1 - y0);
          ctx.restore();
        }
        if (wm && wm.zones && wm.zones.length) {
          for (const z of wm.zones) {
            const [zx0, zy0] = toScreen(z.bounds.maxX, z.bounds.maxY);
            const [zx1, zy1] = toScreen(z.bounds.minX, z.bounds.minY);
            const isHovZ = window._wppHoverZone && window._wppHoverZone.area_id === z.area_id;
            ctx.save();
            ctx.strokeStyle = isHovZ ? 'rgba(227,179,65,0.95)' : 'rgba(255,255,255,0.16)';
            ctx.lineWidth = isHovZ ? 2 : 1;
            ctx.strokeRect(zx0, zy0, zx1 - zx0, zy1 - zy0);
            if (isHovZ) {
              ctx.fillStyle = 'rgba(227,179,65,0.16)';
              ctx.fillRect(zx0, zy0, zx1 - zx0, zy1 - zy0);
            }
            ctx.restore();
          }
        }
      }

      screenPts = [];
      for (const g of filtered) {
        if (isZoneView && (g.x < bounds.minX || g.x > bounds.maxX || g.y < bounds.minY || g.y > bounds.maxY)) continue;
        const [sx, sy] = toScreen(g.x, g.y);
        screenPts.push({ g, sx, sy });
        const isSel = g.guid === selectedGuid, isHov = g.guid === hoverGuid;
        const baseCol = EXP_COLORS[g.expansion] || '#e3b341';
        ctx.beginPath();
        ctx.arc(sx, sy, isSel ? 6 : (isHov ? 5 : 3.2), 0, Math.PI * 2);
        ctx.fillStyle = isSel ? '#ffffff' : (isHov ? '#58a6ff' : baseCol);
        ctx.fill();
        if (isSel || isHov) {
          ctx.lineWidth = 1.5; ctx.strokeStyle = '#0d1117'; ctx.stroke();
        }
      }
    }

    function applyFilter() {
      const q = (inpFilter.value || '').trim().toLowerCase(), starts = selMode.value === 'starts' || q.startsWith('^'), term = q.replace(/^\^/, '');
      filtered = allGOs.filter(g => {
        if (g.map_id !== selMap) return false;
        if (!term) return true;
        const eStr = String(g.entry), nStr = (g.name || '').toLowerCase();
        return starts ? (eStr.startsWith(term) || nStr.startsWith(term)) : (eStr.includes(term) || nStr.includes(term));
      });
      badgeEl.textContent = _t('(' + filtered.length + ' GameObjects en Map ' + selMap + ')');
      listEl.innerHTML = filtered.slice(0, 600).map(g => {
        const col = EXP_COLORS[g.expansion] || '#e3b341', isSel = g.guid === selectedGuid;
        const srcTag = mode === 'global' ? ('[' + (g.expansion || 'V3') + '] Sniff #' + g.file_id + ' \u00B7 ') : '';
        return '<div class="go-row" data-guid="' + g.guid + '" style="padding:6px 8px;border-bottom:1px solid #21262d;cursor:pointer;background:' + (isSel ? '#1c2433' : 'transparent') + ';"><div style="display:flex;justify-content:space-between;gap:6px;"><span style="color:' + col + ';font-weight:bold;">[' + g.entry + '] ' + (g.name || 'GameObject') + '</span><span style="color:#8b949e;">' + srcTag + 'pkt #' + (g.pkt || 0) + '</span></div><div style="color:#8b949e;margin-top:2px;">X:' + g.x + ' Y:' + g.y + ' Z:' + g.z + ' O:' + g.o + '</div></div>';
      }).join('') || _t('Sin GameObjects para este filtro.');
      listEl.querySelectorAll('.go-row').forEach(row => { row.onclick = () => { selectedGuid = row.dataset.guid; applyFilter(); }; row.ondblclick = () => { const gObj = filtered.find(x => x.guid === row.dataset.guid); if (!gObj) return; const r = cv.getBoundingClientRect(), { bounds } = getBounds(); const baseSc = Math.min((r.width - 40) / Math.max(1, bounds.maxY - bounds.minY), (r.height - 40) / Math.max(1, bounds.maxX - bounds.minX)); zoom = Math.max(zoom, 18); const sc = baseSc * zoom; panX = (gObj.y - (bounds.minY + bounds.maxY) / 2) * sc; panY = (gObj.x - (bounds.minX + bounds.maxX) / 2) * sc; draw(); }; row.onmouseenter = () => { hoverGuid = row.dataset.guid; draw(); }; });
      draw();
    }

    function triggerBgIndex() {
      const expsParam = Array.from(selectedExps).join(','); if (!expsParam) return;
      fetch('/api/gameobjects/index-bg?expansions=' + encodeURIComponent(expsParam), { method: 'POST' }).then(r => r.ok ? r.json() : null).then(() => {
        if (bgTimer) clearInterval(bgTimer);
        bgTimer = setInterval(async () => {
          if (modal.style.display === 'none' || mode !== 'global') { clearInterval(bgTimer); return; }
          const st = await fetch('/api/gameobjects/index-status').then(r => r.ok ? r.json() : null).catch(() => null);
          if (!st) return;
          if (st.running && st.total > 0) { hoverBar.textContent = 'Indexando sniffs en segundo plano: ' + st.done + '/' + st.total + ' (' + st.current + ')...'; if (st.done > 0 && st.done % 3 === 0) loadData(selMap); }
          else if (!st.running) { clearInterval(bgTimer); if (st.total > 0) loadData(selMap); }
        }, 2500);
      }).catch(() => {});
    }

    async function loadData(preferredMap) {
      listEl.innerHTML = _t('Consultando GameObjects...');
      let res = null;
      if (mode === 'global') {
        const expsParam = Array.from(selectedExps).join(',');
        if (!expsParam) { allGOs = []; maps = []; selMap = 0; mapSel.innerHTML = '<option value="0">Sin expansiones seleccionadas</option>'; applyFilter(); return; }
        const mQ = preferredMap !== undefined ? '&map_id=' + encodeURIComponent(preferredMap) : '';
        res = await fetch('/api/global-gameobjects?expansions=' + encodeURIComponent(expsParam) + mQ).then(r => r.json()).catch(() => null);
        triggerBgIndex();
      } else {
        res = await fetch('/api/capture-gameobjects?file_id=' + encodeURIComponent(capSel.value)).then(r => r.json()).catch(() => null);
      }
      if (!res) { listEl.innerHTML = _t('Error cargando datos.'); return; }
      allGOs = res.gameobjects || []; maps = res.maps || [];
      const _selArr = Array.from(selectedExps);
      exp = res.expansion || (_selArr.length ? _selArr[_selArr.length - 1] : 'V3');
      selMap = (preferredMap !== undefined && maps.includes(Number(preferredMap))) ? Number(preferredMap) : (res.active_map !== undefined ? res.active_map : (maps[0] || 0));
      mapSel.innerHTML = maps.map(m => '<option value="' + m + '"' + (m === selMap ? ' selected' : '') + '>Map ' + m + (MAP_NAMES[m] ? ' - ' + MAP_NAMES[m] : '') + '</option>').join('') || '<option value="0">Sin mapas</option>';
      window._wppLockedZone = null; zoneSel.value = ''; subZoneSel.style.display = 'none'; zoom = 1; panX = 0; panY = 0; applyFilter();
    }
        function zoomToSubArea(sub) {
      if (!sub || !sub.bounds || !window._wppLockedZone) return;
      const rect = cv.getBoundingClientRect();
      const zb = window._wppLockedZone.bounds;
      const baseScale = Math.min((rect.width - 40) / Math.max(1, zb.maxY - zb.minY), (rect.height - 40) / Math.max(1, zb.maxX - zb.minX));
      const targetScale = Math.min((rect.width - 60) / Math.max(30, sub.bounds.maxY - sub.bounds.minY), (rect.height - 60) / Math.max(30, sub.bounds.maxX - sub.bounds.minX));
      zoom = Math.max(1.5, Math.min(150, targetScale / baseScale));
      const sc = baseScale * zoom;
      const midY = (zb.minY + zb.maxY) / 2, midX = (zb.minX + zb.maxX) / 2;
      panX = (((sub.bounds.minY + sub.bounds.maxY) / 2) - midY) * sc;
      panY = (((sub.bounds.minX + sub.bounds.maxX) / 2) - midX) * sc;
      hoverBar.textContent = 'Sub-area: ' + sub.name + ' (' + window._wppLockedZone.area_name + ')';
      draw();
    }

    function zoomToZone(z) {
      if (!z || !z.bounds) return;
      window._wppLockedZone = z;
      zoneSel.value = String(z.area_id);
      const subs = (z.subareas || []).slice().sort((a, b) => a.name.localeCompare(b.name));
      if (subs.length) {
        subZoneSel.style.display = 'inline-block';
        subZoneSel.innerHTML = '<option value="">Toda la zona (' + subs.length + ' areas)</option>' + subs.map(s => '<option value="' + s.id + '">' + s.name + '</option>').join('');
      } else {
        subZoneSel.style.display = 'none';
      }
      zoom = 1;
      panX = 0;
      panY = 0;
      hoverBar.textContent = 'Zona: ' + z.area_name + ' (Elige una sub-area o usa la rueda hasta 150x)';
      draw();
    }

    capSel.onchange = () => { mode = capSel.value === '**GLOBAL**' ? 'global' : 'single'; expWrap.style.display = mode === 'global' ? 'inline-block' : 'none'; loadData(); };
    mapSel.onchange = () => { const m = Number(mapSel.value); if (mode === 'global') loadData(m); else { selMap = m; window._wppLockedZone = null; zoneSel.value = ''; subZoneSel.style.display = 'none'; zoom = 1; panX = 0; panY = 0; applyFilter(); } };
    subZoneSel.onchange = () => { const sid = Number(subZoneSel.value); if (!sid) { zoom = 1; panX = 0; panY = 0; draw(); return; } const found = (window._wppLockedZone && window._wppLockedZone.subareas) ? window._wppLockedZone.subareas.find(s => s.id === sid) : null; if (found) zoomToSubArea(found); };
    zoneSel.onchange = () => { const aid = Number(zoneSel.value); if (!aid) { window._wppLockedZone = null; zoom = 1; panX = 0; panY = 0; draw(); return; } const wm = ensureMeta(selMap, String(exp).replace('_CLASSIC', ''), draw); const found = (wm && wm.zones) ? wm.zones.find(z => z.area_id === aid) : null; if (found) zoomToZone(found); };
    inpFilter.oninput = applyFilter; selMode.onchange = applyFilter;
    modal.querySelector('#go-reset-view').onclick = () => { window._wppLockedZone = null; zoneSel.value = ''; subZoneSel.style.display = 'none'; zoom = 1; panX = 0; panY = 0; draw(); };
    modal.querySelector('#go-close-btn').onclick = () => { if (bgTimer) clearInterval(bgTimer); modal.style.display = 'none'; };
    modal.querySelector('#go-copy-sql').onclick = () => { const target = filtered.filter(g => !selectedGuid || g.guid === selectedGuid).slice(0, 200); navigator.clipboard.writeText(target.map(g => 'INSERT INTO gameobject (id, map, position_x, position_y, position_z, orientation) VALUES (' + g.entry + ', ' + g.map_id + ', ' + g.x + ', ' + g.y + ', ' + g.z + ', ' + g.o + '); -- ' + (g.name || 'GO') + ' (' + (g.expansion || exp) + ')').join('\n')); hoverBar.textContent = _t('SQL copiado (' + target.length + ' filas)'); };

    cv.onwheel = (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left - r.width / 2;
      const my = e.clientY - r.top - r.height / 2;
      const factor = e.deltaY < 0 ? 1.25 : 0.8;
      const nextZoom = Math.max(0.5, Math.min(150, zoom * factor));
      const ratio = nextZoom / zoom;
      panX = mx - (mx - panX) * ratio;
      panY = my - (my - panY) * ratio;
      zoom = nextZoom;
      draw();
    };

    cv.onmousedown = (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; cv.style.cursor = 'grabbing'; };
    window.addEventListener('mouseup', () => { dragging = false; cv.style.cursor = 'grab'; });

    cv.onmousemove = (e) => {
      if (dragging) { panX += e.clientX - lastMX; panY += e.clientY - lastMY; lastMX = e.clientX; lastMY = e.clientY; draw(); return; }
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bd = 10;
      for (const p of screenPts) { const d = Math.hypot(p.sx - mx, p.sy - my); if (d < bd) { bd = d; best = p.g; } }
      hoverGuid = best ? best.guid : '';

      const wm = ensureMeta(selMap, String(exp).replace('_CLASSIC', ''), draw);
      let hovZone = null;
      if (!window._wppLockedZone && wm && wm.zones && wm.zones.length) {
        const { bounds } = getBounds();
        const sc = Math.min((r.width - 40) / Math.max(1, bounds.maxY - bounds.minY), (r.height - 40) / Math.max(1, bounds.maxX - bounds.minX)) * zoom;
        const wx = ((bounds.minX + bounds.maxX) / 2) - ((my - (r.height / 2 + panY)) / sc);
        const wy = ((bounds.minY + bounds.maxY) / 2) - ((mx - (r.width / 2 + panX)) / sc);
        let bestArea = Infinity;
        for (const z of wm.zones) {
          if (wx >= z.bounds.minX && wx <= z.bounds.maxX && wy >= z.bounds.minY && wy <= z.bounds.maxY) {
            const area = (z.bounds.maxX - z.bounds.minX) * (z.bounds.maxY - z.bounds.minY);
            if (area < bestArea) { bestArea = area; hovZone = z; }
          }
        }
      }
      window._wppHoverZone = hovZone;
      cv.style.cursor = (best || hovZone) ? 'pointer' : 'grab';
      hoverBar.textContent = best
        ? ('[' + (best.expansion || exp) + '] [' + best.entry + '] ' + (best.name || 'GameObject') + ' | X:' + best.x + ' Y:' + best.y + ' Z:' + best.z + (hovZone ? ' (' + hovZone.area_name + ')' : ''))
        : (hovZone ? ('Zona: ' + hovZone.area_name + ' - Haz clic para ampliar esta zona') : (window._wppLockedZone ? ('Zona: ' + window._wppLockedZone.area_name + ' - Rueda: Zoom - Clic en "Centrar Mapa" para volver') : _t('Rueda: Zoom - Arrastrar: Mover - Clic en zona: Ampliar')));
      draw();
    };

    cv.onclick = () => {
      if (hoverGuid) { selectedGuid = hoverGuid; applyFilter(); }
      else if (!window._wppLockedZone && window._wppHoverZone) { zoomToZone(window._wppHoverZone); }
    };

    await loadData();
  }
  setInterval(injectButton, 800);
})();