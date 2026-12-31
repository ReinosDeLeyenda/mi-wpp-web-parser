(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);
  const MAP_NAMES = { 0: 'Eastern Kingdoms', 1: 'Kalimdor', 530: 'Outland', 571: 'Northrend', 595: 'StratholmeCOT', 603: 'Ulduar', 631: 'Icecrown Citadel' };
  const imgCache = {}, metaCache = {};

  function ensureMeta(mapId, exp, cb) {
    const k = exp + ':' + mapId;
    if (metaCache[k]) return metaCache[k];
    const rec = { bounds: null };
    metaCache[k] = rec;
    fetch('/api/wowee-worldmap-meta?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(exp))
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d && d.ok && d.bounds) { rec.bounds = d.bounds; cb(); } })
      .catch(() => {});
    return rec;
  }

  function getMapImg(mapId, exp, cb) {
    const k = exp + ':' + mapId;
    if (imgCache[k]) return imgCache[k];
    const rec = { img: null, ok: false };
    imgCache[k] = rec;
    const urls = ['/api/wowee-worldmap-img?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(exp), '/static/maps/' + exp + '/map_' + mapId + '.png', '/static/maps/map_' + mapId + '.png'];
    let i = 0;
    const im = new Image();
    im.onload = () => { rec.img = im; rec.ok = true; cb(); };
    im.onerror = () => { i++; if (i < urls.length) im.src = urls[i]; };
    im.src = urls[0];
    return rec;
  }

  function getActiveFileId() {
    if (typeof selectedFileId !== 'undefined' && selectedFileId) return String(selectedFileId);
    if (window.selectedFileId) return String(window.selectedFileId);
    const sel = document.getElementById('fileSelect') || document.querySelector('select[name="file_id"]');
    if (sel && sel.value) return sel.value;
    return new URLSearchParams(window.location.search).get('file_id') || '';
  }

  function injectButton() {
    const tabsBar = document.getElementById('tools-quick-tabs');
    if (tabsBar && !document.getElementById('tab-tools-go-map')) {
      const a = document.createElement('a');
      a.id = 'tab-tools-go-map';
      a.href = '#go-map';
      a.textContent = _t('GameObjects 2D Map');
      a.onclick = (e) => { e.preventDefault(); openModal(); };
      tabsBar.appendChild(a);
    }
    const card = document.getElementById('wpp-capture-summary-card');
    if (card && !document.getElementById('btn-open-go-map')) {
      const topRow = card.firstElementChild;
      if (topRow) {
        const btn = document.createElement('button');
        btn.id = 'btn-open-go-map';
        btn.type = 'button';
        btn.className = 'secondary';
        btn.style.cssText = 'padding:3px 10px;font-size:11.5px;border-color:#e3b341;color:#e3b341;font-weight:bold;';
        btn.textContent = _t('Mapa 2D GameObjects');
        btn.onclick = () => openModal();
        topRow.appendChild(btn);
      }
    }
  }

  async function openModal(overrideFid) {
    let modal = document.getElementById('go-map-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'go-map-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:100010;background:rgba(1,4,9,0.88);display:flex;align-items:center;justify-content:center;padding:18px;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    const capRes = await fetch('/api/indexed-captures?limit=200').then(r => r.ok ? r.json() : null).catch(() => null);
    const caps = (capRes && capRes.captures) ? capRes.captures : [];
    let fid = overrideFid || getActiveFileId() || (caps.length ? String(caps[0].id) : '');
    const capOptsHtml = caps.map(c => '<option value="' + c.id + '"' + (String(c.id) === String(fid) ? ' selected' : '') + '>#' + c.id + ' · ' + c.filename + '</option>').join('');
    if (!fid) {
      modal.innerHTML = '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:92vw;max-width:760px;padding:18px;color:#e6edf3;display:flex;flex-direction:column;gap:12px;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;color:#e3b341;">Mapa 2D de GameObjects</h3><button type="button" id="go-close-empty" class="secondary">Cerrar</button></div><div style="display:flex;gap:8px;"><input type="text" id="go-cap-q" placeholder="Buscar captura por nombre o Entry (ej. icc10, 36612)..." style="flex:1;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 10px;" /><button type="button" id="go-cap-go" class="secondary">Buscar</button></div><div id="go-cap-results" style="max-height:360px;overflow-y:auto;font-family:monospace;font-size:12px;color:#8b949e;">Reinicia start.bat si acabas de instalar el modulo, o busca una captura arriba.</div></div>';
      modal.querySelector('#go-close-empty').onclick = () => { modal.style.display = 'none'; };
      const runCapSearch = async () => {
        const q = modal.querySelector('#go-cap-q').value || '';
        const r2 = await fetch('/api/indexed-captures?limit=100&q=' + encodeURIComponent(q)).then(r => r.ok ? r.json() : null).catch(() => null);
        const list = (r2 && r2.captures) ? r2.captures : [];
        const boxR = modal.querySelector('#go-cap-results');
        boxR.innerHTML = list.map(c => '<div data-fid="' + c.id + '" style="padding:6px 8px;border-bottom:1px solid #21262d;cursor:pointer;color:#58a6ff;">#' + c.id + ' · ' + c.filename + '</div>').join('') || 'Sin resultados.';
        boxR.querySelectorAll('[data-fid]').forEach(el => { el.onclick = () => openModal(el.dataset.fid); });
      };
      modal.querySelector('#go-cap-go').onclick = runCapSearch;
      modal.querySelector('#go-cap-q').onkeydown = (e) => { if (e.key === 'Enter') runCapSearch(); };
      return;
    }

    modal.style.display = 'flex';
    modal.innerHTML = '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:96vw;max-width:1380px;height:90vh;display:flex;flex-direction:column;gap:10px;padding:14px;color:#e6edf3;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;color:#e3b341;">Mapa 2D de GameObjects Spawneados</h3><button type="button" id="go-close-top" class="secondary">Cerrar</button></div><div id="go-status" style="color:#8b949e;">Analizando GameObjects en el sniff...</div></div>';
    modal.querySelector('#go-close-top').onclick = () => { modal.style.display = 'none'; };

    const res = await fetch('/api/capture-gameobjects?file_id=' + encodeURIComponent(fid)).then(r => r.json()).catch(() => null);
    if (!res || !res.gameobjects || !res.gameobjects.length) {
      modal.querySelector('#go-status').textContent = _t('No se encontraron GameObjects spawneados en esta captura.');
      return;
    }

    const allGOs = res.gameobjects, exp = res.expansion || 'V3', maps = res.maps || [];
    let selMap = maps[0], filtered = [], selectedGuid = '', hoverGuid = '';
    let zoom = 1, panX = 0, panY = 0, dragging = false, lastMX = 0, lastMY = 0;

    const mapOpts = maps.map(m => '<option value="' + m + '">Map ' + m + (MAP_NAMES[m] ? ' - ' + MAP_NAMES[m] : '') + '</option>').join('');
    modal.firstElementChild.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;">' +
      '<h3 style="margin:0;font-size:17px;color:#e3b341;">Mapa 2D de GameObjects Spawneados <span id="go-count-badge" style="font-size:12px;color:#8b949e;font-weight:normal;"></span></h3>' +
      '<button type="button" id="go-close-btn" class="secondary" style="padding:4px 12px;">Cerrar</button></div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0d1117;padding:8px 12px;border-radius:8px;border:1px solid #21262d;">' +
      '<select id="go-cap-sel" style="max-width:300px;background:#161b22;color:#58a6ff;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;">' + capOptsHtml + '</select>' + '<select id="go-map-sel" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;">' + mapOpts + '</select>' +
      '<input type="text" id="go-filter-inp" placeholder="Filtrar Entry o Nombre (ej. 190, ^190, Cofre)..." style="flex:1;min-width:210px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;" />' +
      '<select id="go-filter-mode" style="background:#161b22;color:#8b949e;border:1px solid #30363d;border-radius:6px;padding:5px 6px;font-size:12px;"><option value="any">Contiene</option><option value="starts">Empieza por</option></select>' +
      '<button type="button" id="go-reset-view" class="secondary" style="padding:5px 10px;font-size:12px;">Centrar Mapa</button>' +
      '<button type="button" id="go-copy-sql" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">Copiar SQL</button></div>' +
      '<div style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;flex:1;min-height:0;overflow:hidden;">' +
      '<div style="display:flex;flex-direction:column;gap:6px;min-height:0;">' +
      '<canvas id="go-2d-canvas" style="width:100%;height:100%;background:#090d14;border:1px solid #21262d;border-radius:8px;cursor:grab;"></canvas>' +
      '<div id="go-hover-bar" style="font-family:monospace;font-size:11.5px;color:#8b949e;">Rueda: Zoom - Arrastrar: Mover - Clic: Seleccionar</div></div>' +
      '<div id="go-list" style="overflow-y:auto;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:6px;font-family:monospace;font-size:11.5px;"></div></div>';

    const cv = modal.querySelector('#go-2d-canvas'), ctx = cv.getContext('2d');
    const listEl = modal.querySelector('#go-list'), hoverBar = modal.querySelector('#go-hover-bar');
    const badgeEl = modal.querySelector('#go-count-badge'), mapSel = modal.querySelector('#go-map-sel');
    const inpFilter = modal.querySelector('#go-filter-inp'), selMode = modal.querySelector('#go-filter-mode');
    let screenPts = [];
    function getBounds() {
      const wm = ensureMeta(selMap, exp, draw);
      const wp = (window.WPP_MAP_PROJECTION && window.WPP_MAP_PROJECTION[selMap]) || null;
      if (wm && wm.bounds) return { bounds: wm.bounds, hasWorldImg: true };
      if (wp && wp.bounds) return { bounds: wp.bounds, hasWorldImg: true };
      const pts = allGOs.filter(g => g.map_id === selMap);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const g of pts) {
        if (g.x < minX) minX = g.x; if (g.x > maxX) maxX = g.x;
        if (g.y < minY) minY = g.y; if (g.y > maxY) maxY = g.y;
      }
      if (!isFinite(minX)) return { bounds: { minX: -500, maxX: 500, minY: -500, maxY: 500 }, hasWorldImg: false };
      const pad = Math.max(maxX - minX, maxY - minY, 40) * 0.12;
      return { bounds: { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad }, hasWorldImg: false };
    }

    function draw() {
      const rect = cv.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = rect.width, H = rect.height;
      ctx.fillStyle = '#090d14'; ctx.fillRect(0, 0, W, H);
      const info = getBounds(), b = info.bounds;
      const mRec = info.hasWorldImg ? getMapImg(selMap, exp, draw) : null;
      const asp = (mRec && mRec.ok && mRec.img && mRec.img.naturalHeight) ? (mRec.img.naturalWidth / mRec.img.naturalHeight) : 1.5;
      let baseW = W - 24, baseH = baseW / asp;
      if (baseH > H - 24) { baseH = H - 24; baseW = baseH * asp; }
      const rw = baseW * zoom, rh = baseH * zoom;
      const rx = (W - rw) / 2 + panX, ry = (H - rh) / 2 + panY;
      if (mRec && mRec.ok && mRec.img) {
        ctx.drawImage(mRec.img, rx, ry, rw, rh);
        ctx.fillStyle = 'rgba(9, 13, 20, 0.25)'; ctx.fillRect(rx, ry, rw, rh);
      } else {
        ctx.strokeStyle = '#161f2e'; ctx.lineWidth = 1;
        for (let gx = rx % 50; gx < W; gx += 50) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
        for (let gy = ry % 50; gy < H; gy += 50) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
        ctx.fillStyle = 'rgba(139,148,158,0.18)'; ctx.font = 'bold 24px sans-serif';
        ctx.fillText(MAP_NAMES[selMap] || ('Map ' + selMap), 18, 34);
      }
      const spanY = Math.max(1, b.maxY - b.minY), spanX = Math.max(1, b.maxX - b.minX);
      screenPts = [];
      for (const g of filtered) {
        const sx = rx + ((b.maxY - g.y) / spanY) * rw, sy = ry + ((b.maxX - g.x) / spanX) * rh;
        screenPts.push({ g, sx, sy });
        const isSel = g.guid === selectedGuid, isHov = g.guid === hoverGuid;
        ctx.beginPath(); ctx.arc(sx, sy, isSel ? 7 : (isHov ? 6 : 4), 0, Math.PI * 2);
        ctx.fillStyle = isSel ? '#3fb950' : (isHov ? '#58a6ff' : '#e3b341'); ctx.fill();
        ctx.lineWidth = isSel || isHov ? 2 : 1; ctx.strokeStyle = '#0d1117'; ctx.stroke();
        if (isSel || isHov) {
          const ang = -g.o - Math.PI / 2;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(ang) * 14, sy + Math.sin(ang) * 14);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px monospace';
          ctx.fillText('[' + g.entry + '] ' + (g.name || 'GameObject'), sx + 10, sy - 6);
        }
      }
    }

    function applyFilter() {
      let q = (inpFilter.value || '').trim().toLowerCase(), mode = selMode.value;
      if (q.startsWith('^')) { mode = 'starts'; q = q.slice(1); }
      else if (q.endsWith('*')) { mode = 'starts'; q = q.slice(0, -1); }
      filtered = allGOs.filter(g => g.map_id === selMap && (!q || (mode === 'starts' ? (String(g.entry).startsWith(q) || (g.name || '').toLowerCase().startsWith(q)) : (String(g.entry).includes(q) || (g.name || '').toLowerCase().includes(q)))));
      badgeEl.textContent = '(' + filtered.length + ' GameObjects en Map ' + selMap + ')';
      listEl.innerHTML = filtered.slice(0, 600).map(g => '<div data-go-guid="' + g.guid + '" style="padding:5px 7px;border-bottom:1px solid #161b22;cursor:pointer;' + (g.guid === selectedGuid ? 'background:#1f2937;border-left:3px solid #3fb950;' : '') + '"><div style="display:flex;justify-content:space-between;"><strong style="color:#e3b341;">[' + g.entry + '] ' + (g.name || 'GameObject') + '</strong><span style="color:#8b949e;">pkt #' + g.pkt + '</span></div><div style="color:#8b949e;font-size:10.5px;">X:' + g.x + ' Y:' + g.y + ' Z:' + g.z + ' O:' + g.o + '</div></div>').join('') || 'Sin coincidencias.';
      listEl.querySelectorAll('[data-go-guid]').forEach(row => {
        row.onmouseenter = () => { hoverGuid = row.dataset.goGuid; draw(); };
        row.onmouseleave = () => { hoverGuid = ''; draw(); };
        row.onclick = () => { selectedGuid = row.dataset.goGuid; const g = filtered.find(it => it.guid === selectedGuid); if (g) hoverBar.textContent = 'Seleccionado: [' + g.entry + '] ' + (g.name || 'GameObject') + ' X:' + g.x + ' Y:' + g.y + ' Z:' + g.z + ' O:' + g.o; applyFilter(); };
      });
      draw();
    }

    cv.onwheel = (e) => { e.preventDefault(); zoom = Math.max(0.4, Math.min(25, zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2))); draw(); };
    cv.onmousedown = (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; cv.style.cursor = 'grabbing'; };
    window.addEventListener('mouseup', () => { dragging = false; cv.style.cursor = 'grab'; });
    window.addEventListener('mousemove', (e) => {
      if (dragging) { panX += e.clientX - lastMX; panY += e.clientY - lastMY; lastMX = e.clientX; lastMY = e.clientY; draw(); return; }
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      if (mx < 0 || my < 0 || mx > r.width || my > r.height) return;
      let best = null, bestD = 12;
      for (const sp of screenPts) { const d = Math.hypot(sp.sx - mx, sp.sy - my); if (d < bestD) { bestD = d; best = sp.g; } }
      const nh = best ? best.guid : '';
      if (nh !== hoverGuid) { hoverGuid = nh; if (best) hoverBar.textContent = '[' + best.entry + '] ' + (best.name || 'GameObject') + ' X:' + best.x + ' Y:' + best.y + ' Z:' + best.z + ' O:' + best.o + ' (pkt #' + best.pkt + ')'; draw(); }
    });
    cv.onclick = () => { if (hoverGuid) { selectedGuid = hoverGuid; applyFilter(); } };
    modal.querySelector('#go-close-btn').onclick = () => { modal.style.display = 'none'; };
    modal.querySelector('#go-reset-view').onclick = () => { zoom = 1; panX = 0; panY = 0; draw(); };
    const capSel = modal.querySelector('#go-cap-sel'); if (capSel) capSel.onchange = () => openModal(capSel.value);
    mapSel.onchange = () => { selMap = parseInt(mapSel.value, 10) || 0; zoom = 1; panX = 0; panY = 0; applyFilter(); };
    inpFilter.oninput = applyFilter; selMode.onchange = applyFilter;
    modal.querySelector('#go-copy-sql').onclick = async () => {
      const target = selectedGuid ? filtered.filter(g => g.guid === selectedGuid) : filtered;
      if (!target.length) return;
      const rows = target.map((g, i) => '(@GUID + ' + i + ', ' + g.entry + ', ' + g.map_id + ', 1, 1, ' + g.x + ', ' + g.y + ', ' + g.z + ', ' + g.o + ', 0, 0, 0, 1, 120, 0, 1)').join(',\n');
      const sql = 'SET @GUID := XXXXXX;\nINSERT INTO gameobject (guid, id, map, spawnMask, phaseMask, position_x, position_y, position_z, orientation, rotation0, rotation1, rotation2, rotation3, spawntimesecs, animprogress, state) VALUES\n' + rows + ';';
      await navigator.clipboard.writeText(sql);
      if (typeof showToast === 'function') showToast('SQL de ' + target.length + ' GameObject(s) copiado', 'success');
    };
    applyFilter();
  }
  setInterval(injectButton, 500);
})();
