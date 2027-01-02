(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);

  function openPoolEditor() {
    let modal = document.getElementById('tdb-pool-editor-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'tdb-pool-editor-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:100050;background:rgba(1,4,9,0.9);display:flex;align-items:center;justify-content:center;padding:16px;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = [
      '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:99vw;max-width:none;height:94vh;display:flex;flex-direction:column;gap:10px;padding:16px;color:#e6edf3;overflow:hidden;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:1px solid #30363d;padding-bottom:10px;">',
      '    <div style="display:flex;align-items:center;gap:10px;">',
      '      <h3 style="margin:0;color:#58a6ff;">TDB Pool Editor (pool_template / creature / gameobject / pool_pool)</h3>',
      '      <select id="pe-source" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 9px;font-size:12.5px;"></select>',
      '    </div>',
      '    <div style="display:flex;align-items:center;gap:8px;">',
      '      <button type="button" id="pe-new-pool" class="secondary" style="border-color:#3fb950;color:#3fb950;">+ New Pool</button>',
      '      <button type="button" id="pe-close" class="secondary">Close</button>',
      '    </div>',
      '  </div>',
      '  <div id="pe-main-grid" style="display:grid;grid-template-columns:240px minmax(640px,1fr);gap:12px;flex:1;min-height:0;min-width:0;">',
      '    <div style="background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0;">',
      '      <div style="font-size:12px;font-weight:bold;color:#8b949e;">Existing Pools in TDB</div>',
      '      <div style="display:flex;gap:6px;">',
      '        <input id="pe-search-q" type="text" placeholder="Pool ID, GUID or name..." style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;">',
      '        <button type="button" id="pe-search-btn" class="secondary" style="padding:5px 9px;">Find</button>',
      '      </div>',
      '      <div id="pe-pool-list" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:4px;font-size:12px;"></div>',
      '    </div>',
      '    <div id="pe-center-panel" style="display:none;background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:10px;flex-direction:column;gap:8px;min-height:0;min-width:0;">',
      '      <div style="display:grid;grid-template-columns:110px 90px 1fr;gap:8px;align-items:end;">',
      '        <div><label style="font-size:11px;color:#8b949e;">Pool Entry</label><input id="pe-entry" type="number" value="10000" style="width:100%;background:#161b22;color:#e3b341;font-weight:bold;border:1px solid #30363d;border-radius:6px;padding:5px 8px;"></div>',
      '        <div><label style="font-size:11px;color:#8b949e;">Max Limit</label><input id="pe-max" type="number" min="1" value="1" style="width:100%;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;"></div>',
      '        <div><label style="font-size:11px;color:#8b949e;">Description</label><input id="pe-desc" type="text" placeholder="Pool description..." style="width:100%;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;"></div>',
      '      </div>',
      '      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding-top:4px;border-top:1px solid #21262d;">',
      '        <select id="pe-add-kind" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 7px;font-size:12px;">',
      '          <option value="gameobject">GameObject (GUID)</option>',
      '          <option value="creature">Creature (GUID)</option>',
      '          <option value="pool">Sub-Pool (pool_id)</option>',
      '        </select>',
      '        <input id="pe-add-guid" type="number" placeholder="GUID / Pool ID" style="width:135px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;">',
      '        <input id="pe-add-chance" type="number" step="0.1" value="0" style="width:65px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;">',
      '        <input id="pe-add-desc" type="text" placeholder="Comment" style="flex:1;min-width:100px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;">',
      '        <button type="button" id="pe-add-btn" class="secondary" style="padding:4px 10px;border-color:#58a6ff;color:#58a6ff;">+ Add</button>',
      '        <button type="button" id="pe-equalize-btn" class="secondary" style="padding:4px 8px;font-size:11px;">Equalize (0)</button>',
      '      </div>',
      '      <div id="pe-members-wrap" style="flex:1;overflow:auto;min-width:0;border:1px solid #21262d;border-radius:6px;"></div>',
      '      <div style="display:flex;gap:8px;align-items:center;">',
      '        <button type="button" id="pe-gen-sql" class="main-action" style="padding:6px 12px;">Generate TDB SQL</button>',
      '        <button type="button" id="pe-copy-sql" class="secondary" style="padding:6px 10px;">Copy SQL</button>',
      '        <button type="button" id="pe-apply-db" class="danger" style="padding:6px 12px;margin-left:auto;">Apply to World DB</button>',
      '      </div>',
      '      <textarea id="pe-sql-out" readonly placeholder="Generated SQL..." style="height:125px;background:#090c10;color:#7ee787;border:1px solid #21262d;border-radius:6px;padding:8px;font-family:monospace;font-size:11.5px;resize:none;"></textarea>',
      '    </div>',
      '    <div style="background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0;">',
      '      <div style="font-size:12px;font-weight:bold;color:#e3b341;">2D Spawn Radar (Click dot to add/remove)</div>',
      '      <div style="display:grid;grid-template-columns: 64px minmax(155px, 195px) 112px minmax(110px, 1fr) auto;gap:6px;align-items:center;">',
      '        <input id="pe-map-id" type="number" value="0" placeholder="Map ID" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 7px;font-size:12px;"><select id="pe-map-select" style="min-width:0;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 6px;font-size:11.5px;"></select>',
      '        <select id="pe-scan-kind" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 6px;font-size:12px;">',
      '          <option value="gameobject">GameObject</option>',
      '          <option value="creature">Creature</option>',
      '        </select>',
      '        <input id="pe-scan-entry" type="number" placeholder="Entry (opt)" style="min-width:0;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 7px;font-size:12px;">',
      '        <button type="button" id="pe-scan-btn" class="secondary" style="white-space:nowrap;flex-shrink:0;padding:4px 9px;border-color:#e3b341;color:#e3b341;">Load Spawns</button>',
      '      </div>',
      '      <canvas id="pe-radar-canvas" width="900" height="620" style="width:100%;flex:1;background:#090c10;border:1px solid #21262d;border-radius:6px;cursor:crosshair;"></canvas>',
      '      <div id="pe-radar-info" style="font-size:11px;color:#8b949e;display:flex;justify-content:space-between;"><span>Green = In Pool | Gold = Free | Red = Other</span><span id="pe-radar-hover">-</span></div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');
    let members = [];
    let areaSpawns = [];
    let plottedDots = [];
    let expandedPoolId = null;
    const poolMembersCache = {};

    const srcSel = modal.querySelector('#pe-source');
    const poolList = modal.querySelector('#pe-pool-list');
    const membersWrap = modal.querySelector('#pe-members-wrap');
    const sqlOut = modal.querySelector('#pe-sql-out');
    const canvas = modal.querySelector('#pe-radar-canvas');
    const ctx = canvas.getContext('2d');

    function getRadarBg(mapId, exp) {
      const e = exp || 'V3';
      const assets = window.WppGoMapAssets;
      if (assets) {
        const metaRec = assets.ensureMeta(mapId, e, () => drawRadar());
        const imgRec = assets.getMapImg(mapId, e, () => drawRadar());
        return { imgRec, metaRec };
      }
      return { imgRec: { img: null, ok: false }, metaRec: { bounds: null } };
    }


    async function togglePoolAccordion(poolEntry, rowEl, detailEl) {
      if (expandedPoolId === poolEntry) {
        expandedPoolId = null;
        detailEl.style.display = 'none';
        detailEl.innerHTML = '';
        return;
      }
      expandedPoolId = poolEntry;
      detailEl.style.display = 'flex';
      detailEl.style.flexDirection = 'column';
      detailEl.style.gap = '3px';
      detailEl.style.padding = '6px 8px';
      detailEl.style.margin = '2px 0 4px 10px';
      detailEl.style.borderLeft = '2px solid #30363d';
      detailEl.style.background = '#161b22';
      detailEl.style.borderRadius = '0 6px 6px 0';
      detailEl.innerHTML = '<div style="color:#8b949e;font-size:11px;">Loading members...</div>';

      let data = poolMembersCache[poolEntry];
      if (!data) {
        const srcId = encodeURIComponent(srcSel.value || '');
        const res = await fetch(`/api/world-db/pools/detail?source_id=${srcId}&pool_entry=${encodeURIComponent(poolEntry)}`);
        data = res.ok ? await res.json() : { members: [] };
        poolMembersCache[poolEntry] = data;
      }
      const list = Array.isArray(data.members) ? data.members : [];
      if (!list.length) {
        detailEl.innerHTML = '<div style="color:#8b949e;font-size:11px;">(no members)</div>';
        return;
      }
      detailEl.innerHTML = '';
      list.forEach((m) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.style.cssText = 'text-align:left;background:transparent;border:0;color:#c9d1d9;font-size:11px;padding:3px 4px;border-radius:4px;cursor:pointer;display:flex;justify-content:space-between;gap:6px;';
        const label = `${m.kind || 'member'} ${m.guid ?? ''}${m.name ? ' - ' + m.name : ''}`;
        item.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${label}</span><span style="color:#8b949e;flex-shrink:0;">${m.chance ?? 0}%</span>`;
        item.onclick = (ev) => {
          ev.stopPropagation();
          if (rowEl && typeof rowEl.click === 'function') rowEl.click();
        };
        detailEl.appendChild(item);
      });
    }


    let activeAccordionEntry = null;
    function ensurePopupDraggable(centerEl) {
      if (!centerEl || centerEl.dataset.dragReady === '1') return;
      centerEl.dataset.dragReady = '1';

      let bar = centerEl.querySelector('#pe-popup-drag-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'pe-popup-drag-bar';
        bar.style.cssText = [
          'display:flex',
          'align-items:center',
          'justify-content:space-between',
          'gap:8px',
          'padding:6px 10px',
          'margin:-12px -12px 6px -12px',
          'background:#161b22',
          'border-bottom:1px solid #30363d',
          'border-radius:10px 10px 0 0',
          'cursor:grab',
          'user-select:none',
          'touch-action:none'
        ].join(';');

        const title = document.createElement('span');
        title.id = 'pe-popup-title';
        title.textContent = 'Pool Editor (arrastra para mover)';
        title.style.cssText = 'font-size:12px;color:#8b949e;font-weight:600;';

        const closeBtn = document.createElement('button');
        closeBtn.id = 'pe-popup-close';
        closeBtn.type = 'button';
        closeBtn.className = 'secondary';
        closeBtn.textContent = 'Close Panel';
        closeBtn.style.cssText = 'padding:2px 8px;font-size:11.5px;cursor:pointer;';
        closeBtn.onclick = (ev) => {
          ev.stopPropagation();
          activeAccordionEntry = null;
          centerEl.dataset.popupOpen = '0';
          centerEl.style.display = 'none';
          const gridEl = modal.querySelector('#pe-main-grid');
          if (gridEl) gridEl.style.gridTemplateColumns = '240px minmax(640px, 1fr)';
          if (typeof scheduleRadarRedraw === 'function') scheduleRadarRedraw(); else if (typeof drawRadar === 'function') requestAnimationFrame(() => drawRadar());
      if (typeof searchPools === 'function') searchPools();
        };

        bar.append(title, closeBtn);
        centerEl.prepend(bar);
      }

      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;

      bar.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0 || ev.target.closest('button')) return;
        dragging = true;
        bar.style.cursor = 'grabbing';
        const rect = centerEl.getBoundingClientRect();
        startX = ev.clientX;
        startY = ev.clientY;
        origLeft = rect.left;
        origTop = rect.top;
        bar.setPointerCapture(ev.pointerId);
      });

      bar.addEventListener('pointermove', (ev) => {
        if (!dragging) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const maxLeft = Math.max(8, window.innerWidth - Math.min(centerEl.offsetWidth, window.innerWidth - 16));
        const maxTop = Math.max(8, window.innerHeight - 64);
        const nextLeft = Math.min(Math.max(8, origLeft + dx), maxLeft);
        const nextTop = Math.min(Math.max(8, origTop + dy), maxTop);
        centerEl.style.left = `${Math.round(nextLeft)}px`;
        centerEl.style.top = `${Math.round(nextTop)}px`;
        centerEl.style.right = 'auto';
        centerEl.style.bottom = 'auto';
      });

      const stopDrag = (ev) => {
        if (!dragging) return;
        dragging = false;
        bar.style.cursor = 'grab';
        if (ev && bar.hasPointerCapture && bar.hasPointerCapture(ev.pointerId)) {
          bar.releasePointerCapture(ev.pointerId);
        }
      };

      bar.addEventListener('pointerup', stopDrag);
      bar.addEventListener('pointercancel', stopDrag);
    }

    function attachCenterUnderPool(rowEl, poolEntry) {
      const gridEl = modal.querySelector('#pe-main-grid');
      const centerEl = modal.querySelector('#pe-center-panel');
      if (!centerEl) return;

      const isSameOpen = (activeAccordionEntry === poolEntry && centerEl.dataset.popupOpen === '1');
      poolList.querySelectorAll('.pe-pool-slot').forEach(s => {
        s.style.display = 'none';
        s.innerHTML = '';
      });

      if (isSameOpen) {
        activeAccordionEntry = null;
        centerEl.dataset.popupOpen = '0';
        centerEl.style.display = 'none';
        if (gridEl) gridEl.style.gridTemplateColumns = '240px minmax(640px, 1fr)';
        if (typeof scheduleRadarRedraw === 'function') scheduleRadarRedraw(); else if (typeof drawRadar === 'function') requestAnimationFrame(() => drawRadar());
        return;
      }

      activeAccordionEntry = poolEntry;
      centerEl.dataset.popupOpen = '1';
      if (centerEl.parentElement !== modal) {
        modal.appendChild(centerEl);
      }

      const rect = rowEl ? rowEl.getBoundingClientRect() : null;
      const left = rect ? Math.min(Math.max(rect.right + 12, 260), window.innerWidth - 780) : 280;
      const top = rect ? Math.min(Math.max(rect.top, 64), window.innerHeight - 620) : 80;

      centerEl.style.cssText = [
        'position:fixed',
        `left:${Math.round(left)}px`,
        `top:${Math.round(top)}px`,
        'width:min(760px, calc(100vw - 300px))',
        'max-height:calc(100vh - 96px)',
        'z-index:100060',
        'background:#0d1117',
        'border:1px solid #58a6ff',
        'border-radius:10px',
        'padding:12px',
        'display:flex',
        'flex-direction:column',
        'gap:8px',
        'overflow:auto','resize:both',
        'box-shadow:0 18px 48px rgba(0,0,0,0.65)'
      ].join(';');

      ensurePopupDraggable(centerEl);
      const titleEl = centerEl.querySelector('#pe-popup-title');
      if (titleEl) titleEl.textContent = `Pool #${poolEntry} (arrastra para mover)`;

      if (gridEl) gridEl.style.gridTemplateColumns = '240px minmax(640px, 1fr)';
      if (typeof scheduleRadarRedraw === 'function') scheduleRadarRedraw(); else if (typeof drawRadar === 'function') requestAnimationFrame(() => drawRadar());
    }


    function initMapSelector() {
      const mapInput = modal.querySelector('#pe-map-id');
      const mapSelect = modal.querySelector('#pe-map-select');
      if (!mapInput || !mapSelect || mapSelect.dataset.ready === '1') return;
      mapSelect.dataset.ready = '1';

      const baseMaps = [
        [0, '0 - Eastern Kingdoms'],
        [1, '1 - Kalimdor'],
        [530, '530 - Outland'],
        [571, '571 - Northrend'],
        [30, '30 - Alterac Valley'],
        [489, '489 - Warsong Gulch'],
        [529, '529 - Arathi Basin'],
        [566, '566 - Eye of the Storm'],
        [607, '607 - Strand of the Ancients'],
        [628, '628 - Isle of Conquest'],
      ];

      const mapIds = new Map(baseMaps);
      if (window.WPP_MAP_PROJECTION && typeof window.WPP_MAP_PROJECTION === 'object') {
        Object.keys(window.WPP_MAP_PROJECTION).forEach((k) => {
          const id = Number(k);
          if (!Number.isNaN(id) && !mapIds.has(id)) {
            const label = window.WPP_MAP_PROJECTION[k]?.name || `Map ${id}`;
            mapIds.set(id, `${id} - ${label}`);
          }
        });
      }

      const syncSelectFromInput = window.__peSyncMapSelect = () => {
        const cur = String(mapInput.value ?? '0').trim();
        if (cur !== '' && !Array.from(mapSelect.options).some(o => o.value === cur)) {
          const opt = document.createElement('option');
          opt.value = cur;
          opt.textContent = `${cur} - Custom`;
          mapSelect.appendChild(opt);
        }
        mapSelect.value = cur || '0';
      };

      mapSelect.innerHTML = Array.from(mapIds.entries())
        .map(([id, label]) => `<option value="${id}">${label}</option>`)
        .join('') + '<option value="__custom__">Custom ID...</option>';

      syncSelectFromInput();

      mapSelect.onchange = () => {
        if (mapSelect.value === '__custom__') {
          mapInput.focus();
          return;
        }
        mapInput.value = mapSelect.value;
        if (typeof searchPools === 'function') searchPools();
        if (typeof scheduleRadarRedraw === 'function') scheduleRadarRedraw(); else if (typeof drawRadar === 'function') requestAnimationFrame(() => drawRadar());
      };

      mapInput.addEventListener('change', () => {
        syncSelectFromInput();
        if (typeof scheduleRadarRedraw === 'function') scheduleRadarRedraw(); else if (typeof drawRadar === 'function') requestAnimationFrame(() => drawRadar());
      });
    }

    
    function syncMapSelect() { if (typeof window.__peSyncMapSelect === 'function') window.__peSyncMapSelect(); }
    let radarResizeTimer = null;
    function scheduleRadarRedraw() {
      if (typeof drawRadar !== 'function') return;
      requestAnimationFrame(() => {
        try { drawRadar(); } catch (_) {}
      });
      clearTimeout(radarResizeTimer);
      radarResizeTimer = setTimeout(() => {
        try { drawRadar(); } catch (_) {}
      }, 180);
    }
    // === RADAR_RESIZE_OBSERVER ===
    if (typeof ResizeObserver !== 'undefined') {
      const radarHost = (typeof canvas !== 'undefined' && canvas && canvas.parentElement) ? canvas.parentElement : null;
      if (radarHost) {
        const ro = new ResizeObserver(() => scheduleRadarRedraw());
        ro.observe(radarHost);
        if (radarHost.parentElement) ro.observe(radarHost.parentElement);
      }
    }
    window.addEventListener('resize', scheduleRadarRedraw);

    function drawRadar() {
      if (typeof initMapSelector === 'function') initMapSelector();
      const w = canvas.width = canvas.clientWidth || 400;
      const h = canvas.height = canvas.clientHeight || 340;
      ctx.fillStyle = '#090c10';
      ctx.fillRect(0, 0, w, h);
      const curMapId = parseInt(modal.querySelector('#pe-map-id')?.value, 10) || 0;
      const bg = getRadarBg(curMapId, 'V3');

      const pts = [];
      const memberKeys = new Set(members.map(m => `${m.kind}:${m.guid}`));
      for (const m of members) {
        if (m.x != null && m.y != null) pts.push({ ...m, inPool: true, otherPool: false });
      }
      for (const s of areaSpawns) {
        const k = `${s.kind}:${s.guid}`;
        if (!memberKeys.has(k) && s.x != null && s.y != null) {
          pts.push({ ...s, inPool: false, otherPool: Boolean(s.existing_pool) });
        }
      }

      plottedDots = [];
      if (!pts.length && !(bg.imgRec.ok && bg.imgRec.img)) {
        ctx.fillStyle = '#8b949e';
        ctx.font = '12px monospace';
        ctx.fillText('No coordinates loaded. Load a pool or scan Map ID.', 18, 28);
        return;
      }

      const projFallback = (window.WPP_MAP_PROJECTION && window.WPP_MAP_PROJECTION[curMapId] && window.WPP_MAP_PROJECTION[curMapId].bounds) || null;
      let bounds = (bg.metaRec && bg.metaRec.bounds) || projFallback;
      if (!bounds) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const p of pts) {
          if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
        }
        const pad = Math.max(maxX - minX, maxY - minY, 40) * 0.12;
        bounds = { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
      }

      const spanX = Math.max(1, bounds.maxX - bounds.minX);
      const spanY = Math.max(1, bounds.maxY - bounds.minY);
      const pad = 20;
      const scale = Math.min((w - pad * 2) / spanY, (h - pad * 2) / spanX);
      const midX = (bounds.minX + bounds.maxX) / 2;
      const midY = (bounds.minY + bounds.maxY) / 2;
      const toScreen = (wx, wy) => ({
        sx: w / 2 - (wy - midY) * scale,
        sy: h / 2 - (wx - midX) * scale
      });

      if (bg.imgRec.ok && bg.imgRec.img) {
        const im = bg.imgRec.img;
        const p0 = toScreen(bounds.maxX, bounds.maxY);
        const p1 = toScreen(bounds.minX, bounds.minY);
        ctx.save();
        ctx.globalAlpha = 0.78;
        ctx.drawImage(im, p0.sx, p0.sy, p1.sx - p0.sx, p1.sy - p0.sy);
        ctx.restore();
      }

      if (!pts.length) {
        ctx.fillStyle = '#8b949e';
        ctx.font = '12px monospace';
        ctx.fillText('No coordinates loaded. Load a pool or scan Map ID.', 18, 28);
        return;
      }

      const mapPts = pts.filter(p => p.map_id == null || Number(p.map_id) === curMapId);
      const poolPts = mapPts.filter(p => p.inPool).map(p => ({ ...p, ...toScreen(p.x, p.y) }));
      if (poolPts.length > 1) {
        ctx.strokeStyle = 'rgba(63, 185, 80, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        poolPts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy));
        ctx.stroke();
      }
      const otherMapCount = pts.length - mapPts.length;
      if (otherMapCount > 0) {
        ctx.fillStyle = '#e3b341';
        ctx.font = '11px monospace';
        ctx.fillText(`(${otherMapCount} member(s) on other map_id hidden)`, 10, 18);
      }
      for (const p of mapPts) {
        const { sx, sy } = toScreen(p.x, p.y);
        ctx.beginPath();
        ctx.arc(sx, sy, p.inPool ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = p.inPool ? '#3fb950' : (p.otherPool ? '#f85149' : '#e3b341');
        ctx.fill();
        ctx.strokeStyle = '#0d1117';
        ctx.lineWidth = 1;
        ctx.stroke();
        plottedDots.push({ sx, sy, item: p });
      }
    }

    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = plottedDots.find(d => Math.hypot(d.sx - mx, d.sy - my) <= 8);
      modal.querySelector('#pe-radar-hover').textContent = hit
        ? `${hit.item.kind.toUpperCase()} GUID ${hit.item.guid} (${hit.item.name || 'Entry ' + hit.item.entry}) [${hit.item.x}, ${hit.item.y}]`
        : '-';
    };

    canvas.onclick = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = plottedDots.find(d => Math.hypot(d.sx - mx, d.sy - my) <= 8);
      if (!hit) return;
      const it = hit.item;
      const idx = members.findIndex(m => m.kind === it.kind && Number(m.guid) === Number(it.guid));
      if (idx >= 0) {
        members.splice(idx, 1);
      } else {
        members.push({
          kind: it.kind, guid: Number(it.guid), chance: 0,
          description: it.name || `${it.kind} ${it.guid}`,
          entry: it.entry, name: it.name, map_id: it.map_id, x: it.x, y: it.y, z: it.z
        });
      }
      renderMembers();
      drawRadar();
    };
    function renderMembers() {
      if (!members.length) {
        membersWrap.innerHTML = '<div style="padding:14px;color:#8b949e;font-size:12px;">No members in this pool yet. Add by GUID or click dots on the 2D Radar.</div>';
        return;
      }
      membersWrap.innerHTML = [
        '<table style="width:100%;border-collapse:collapse;font-size:12px;">',
        '  <thead><tr style="background:#161b22;color:#8b949e;text-align:left;border-bottom:1px solid #30363d;">',
        '    <th style="padding:6px;">Type</th><th style="padding:6px;">GUID / Pool</th><th style="padding:6px;">Name / Coords</th><th style="padding:6px;width:75px;">Chance</th><th style="padding:6px;">Comment</th><th style="padding:6px;width:34px;"></th>',
        '  </tr></thead><tbody>',
        members.map((m, idx) => {
          const badgeColor = m.kind === 'creature' ? '#58a6ff' : (m.kind === 'gameobject' ? '#e3b341' : '#d2a8ff');
          const coordTxt = (m.x != null) ? `${m.name || ''} (${m.x}, ${m.y})` : (m.name || '-');
          return `<tr style="border-bottom:1px solid #161b22;">
            <td style="padding:5px 6px;color:${badgeColor};font-weight:bold;">${m.kind}</td>
            <td style="padding:5px 6px;font-family:monospace;">${m.guid}</td>
            <td style="padding:5px 6px;color:#8b949e;">${coordTxt}</td>
            <td style="padding:5px 6px;"><input type="number" step="0.1" class="pe-m-chance" data-idx="${idx}" value="${m.chance}" style="width:65px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:4px;padding:2px 5px;"></td>
            <td style="padding:5px 6px;"><input type="text" class="pe-m-desc" data-idx="${idx}" value="${(m.description || '').replace(/"/g, '&quot;')}" style="width:100%;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:4px;padding:2px 5px;"></td>
            <td style="padding:5px 6px;"><button type="button" class="pe-m-del danger" data-idx="${idx}" style="padding:2px 6px;font-size:11px;">X</button></td>
          </tr>`;
        }).join(''),
        '  </tbody></table>'
      ].join('\n');

      membersWrap.querySelectorAll('.pe-m-chance').forEach(inp => {
        inp.onchange = () => { members[Number(inp.dataset.idx)].chance = parseFloat(inp.value) || 0; };
      });
      membersWrap.querySelectorAll('.pe-m-desc').forEach(inp => {
        inp.onchange = () => { members[Number(inp.dataset.idx)].description = inp.value; };
      });
      membersWrap.querySelectorAll('.pe-m-del').forEach(btn => {
        btn.onclick = () => { members.splice(Number(btn.dataset.idx), 1); renderMembers(); drawRadar(); };
      });
    }

    const poolMapsCache = {};
    async function getPoolMapIds(pool, sid) {
      const entry = Number(pool.pool_entry);
      const key = `${sid}:${entry}`;
      if (Array.isArray(pool.map_ids)) {
        const ids = pool.map_ids.map(Number).filter(n => !Number.isNaN(n));
        poolMapsCache[key] = ids;
        return ids;
      }
      if (Object.prototype.hasOwnProperty.call(poolMapsCache, key)) {
        return poolMapsCache[key];
      }
      if (pool.map_id != null && !Number.isNaN(Number(pool.map_id))) {
        const ids = [Number(pool.map_id)];
        poolMapsCache[key] = ids;
        return ids;
      }
      try {
        const r = await fetch(`/api/world-db/pools/${entry}?source_id=${encodeURIComponent(sid)}`);
        if (!r.ok) {
          poolMapsCache[key] = [];
          return [];
        }
        const det = await r.json();
        const ids = Array.from(new Set(
          (det.members || [])
            .filter(m => m.map_id != null && !Number.isNaN(Number(m.map_id)))
            .map(m => Number(m.map_id))
        ));
        poolMapsCache[key] = ids;
        return ids;
      } catch {
        poolMapsCache[key] = [];
        return [];
      }
    }

    async function filterPoolsStrictByMap(pools, curMapId, sid) {
      const onlyMap = modal.querySelector('#pe-only-map');
      if (onlyMap && !onlyMap.checked) return pools;
      const targetMap = Number(curMapId);
      const concurrency = 8;
      const mapsPerPool = new Array(pools.length);
      let cursor = 0;
      async function worker() {
        while (cursor < pools.length) {
          const idx = cursor++;
          mapsPerPool[idx] = await getPoolMapIds(pools[idx], sid);
        }
      }
      await Promise.all(
        Array.from({ length: Math.min(concurrency, pools.length) }, () => worker())
      );
      return pools.filter((_, idx) => (mapsPerPool[idx] || []).includes(targetMap));
    }

    async function searchPools() {
      const sid = srcSel.value;
      if (!sid) return;
      const q = modal.querySelector('#pe-search-q').value.trim();
      poolList.innerHTML = '<div style="color:#8b949e;">Searching...</div>';
      const __peMapEl = modal.querySelector('#pe-map-id') || modal.querySelector('#pe-map-select');
      const __peOnlyMap = modal.querySelector('#pe-only-map')?.checked;
      const __peMapParam = (__peOnlyMap && __peMapEl && __peMapEl.value !== '') ? `&map_id=${encodeURIComponent(Number(__peMapEl.value))}` : '';
      const res = await fetch(`/api/world-db/pools/search?source_id=${encodeURIComponent(sid)}&q=${encodeURIComponent(q)}&limit=5000${__peMapParam}`).then(r => r.json()).catch(() => ({ pools: [] }));
      const curMapId = Number(modal.querySelector('#pe-map-id')?.value ?? 0);
      const pools = await filterPoolsStrictByMap(res.pools || [], curMapId, sid);
      poolList.innerHTML = pools.map(p =>
        `<div class="pe-pool-row" data-pool-entry="${p.pool_entry}" style="display:flex;flex-direction:column;gap:4px;">
          <button type="button" class="secondary pe-pick-pool" data-id="${p.pool_entry}" style="text-align:left;padding:6px 8px;font-size:11.5px;display:flex;justify-content:space-between;gap:6px;">
            <span style="color:#e3b341;font-weight:bold;">#${p.pool_entry}</span>
            <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.description || '(no description)'}</span>
            <span style="color:#8b949e;">max:${p.max_limit}</span>
          </button>
          <div class="pe-pool-slot" style="display:none;"></div>
        </div>`
      ).join('') || '<div style="color:#8b949e;">No pools found.</div>';

      poolList.querySelectorAll('.pe-pick-pool').forEach(b => {
        b.onclick = async () => {
          const entry = Number(b.dataset.id);
          await loadPool(entry);
          if (typeof attachCenterUnderPool === 'function') {
            attachCenterUnderPool(b, entry);
          }
        };
      });
    }
    async function loadPool(poolEntry) {
      const sid = srcSel.value;
      const r = await fetch(`/api/world-db/pools/${poolEntry}?source_id=${encodeURIComponent(sid)}`);
      if (!r.ok) {
        let detail = "";
        try { const j = await r.json(); detail = j.detail || ""; } catch {}
        membersWrap.innerHTML = `<div style="padding:12px;color:#f85149;">Error ${r.status} cargando pool #${poolEntry}${detail ? `: ${detail}` : ""}</div>`;
        return;
      }
      const res = await r.json();
      if (!res || !res.template) return;
      modal.querySelector('#pe-entry').value = res.template.pool_entry;
      modal.querySelector('#pe-max').value = res.template.max_limit;
      modal.querySelector('#pe-desc').value = res.template.description || '';
      members = res.members || [];
      poolMapsCache[`${sid}:${poolEntry}`] = Array.from(new Set(
        members
          .filter(m => m.map_id != null && !Number.isNaN(Number(m.map_id)))
          .map(m => Number(m.map_id))
      ));
      const firstCoord = members.find(m => m.map_id != null && m.x != null);
      const mapInput = modal.querySelector('#pe-map-id');
      const onlyMapEl = modal.querySelector('#pe-only-map');
      const keepSelectedMap = Boolean(onlyMapEl && onlyMapEl.checked && mapInput && mapInput.value !== '');
      if (firstCoord) {
        if (mapInput && !keepSelectedMap) {
          mapInput.value = firstCoord.map_id;
        }
        modal.querySelector('#pe-scan-kind').value = firstCoord.kind === 'creature' ? 'creature' : 'gameobject';
        if (firstCoord.entry) modal.querySelector('#pe-scan-entry').value = firstCoord.entry;
      }
      if (typeof syncMapSelect === 'function') {
        syncMapSelect();
      } else if (mapInput) {
        mapInput.dispatchEvent(new Event('change'));
      }
      renderMembers();
      drawRadar();
    }

    modal.querySelector('#pe-search-btn').onclick = searchPools;
    modal.querySelector('#pe-new-pool').onclick = async () => {
      const sid = srcSel.value;
      if (sid) {
        const nxt = await fetch(`/api/world-db/pools/next-id?source_id=${encodeURIComponent(sid)}`).then(r => r.json()).catch(() => ({ next_id: 10000 }));
        modal.querySelector('#pe-entry').value = nxt.next_id || 10000;
      }
      modal.querySelector('#pe-max').value = 1;
      modal.querySelector('#pe-desc').value = '';
      members = [];
      sqlOut.value = '';
      renderMembers();
      drawRadar();
    };

    modal.querySelector('#pe-add-btn').onclick = () => {
      const kind = modal.querySelector('#pe-add-kind').value;
      const guid = parseInt(modal.querySelector('#pe-add-guid').value, 10);
      const chance = parseFloat(modal.querySelector('#pe-add-chance').value) || 0;
      const description = modal.querySelector('#pe-add-desc').value.trim();
      if (!guid) return;
      if (!members.some(m => m.kind === kind && Number(m.guid) === guid)) {
        members.push({ kind, guid, chance, description });
        renderMembers();
        drawRadar();
      }
      modal.querySelector('#pe-add-guid').value = '';
    };

    modal.querySelector('#pe-equalize-btn').onclick = () => { members.forEach(m => { m.chance = 0; }); renderMembers(); };

    modal.querySelector('#pe-scan-btn').onclick = async () => {
      const sid = srcSel.value;
      if (!sid) return;
      const mapId = parseInt(modal.querySelector('#pe-map-id').value, 10) || 0;
      const kind = modal.querySelector('#pe-scan-kind').value;
      const entry = parseInt(modal.querySelector('#pe-scan-entry').value, 10) || 0;
      const anchor = members.find(m => m.x != null && m.y != null);
      const qs = new URLSearchParams({ source_id: sid, map_id: String(mapId), kind });
      if (entry) qs.set('entry', String(entry));
      if (anchor && !entry) {
        qs.set('center_x', String(anchor.x));
        qs.set('center_y', String(anchor.y));
        qs.set('radius', '300');
      }
      const res = await fetch('/api/world-db/pools/spawns/area?' + qs.toString()).then(r => r.json()).catch(() => ({ spawns: [] }));
      areaSpawns = (res.spawns || []).map(s => ({ ...s, kind }));
      drawRadar();
    };

    async function submitSql(executeDb) {
      const sid = srcSel.value;
      if (!sid) { alert('Configure a World DB source first.'); return; }
      const payload = {
        source_id: sid,
        pool_entry: parseInt(modal.querySelector('#pe-entry').value, 10) || 10000,
        max_limit: parseInt(modal.querySelector('#pe-max').value, 10) || 1,
        description: modal.querySelector('#pe-desc').value.trim(),
        members: members.map(m => ({ kind: m.kind, guid: Number(m.guid), chance: Number(m.chance) || 0, description: m.description || '' })),
        execute_db: executeDb
      };
      if (executeDb && !confirm(`Execute pool SQL directly against "${srcSel.options[srcSel.selectedIndex]?.text}"?`)) return;
      const res = await fetch('/api/world-db/pools/generate-sql', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      }).then(r => r.json());
      if (res && res.sql) {
        sqlOut.value = res.sql;
        if (res.executed) { alert(`Pool ${payload.pool_entry} saved to World DB!`); searchPools(); }
      }
    }

    modal.querySelector('#pe-gen-sql').onclick = () => submitSql(false);
    modal.querySelector('#pe-apply-db').onclick = () => submitSql(true);
    modal.querySelector('#pe-copy-sql').onclick = () => { if (sqlOut.value) navigator.clipboard.writeText(sqlOut.value); };
    modal.querySelector('#pe-close').onclick = () => { modal.style.display = 'none'; };

    fetch('/api/world-db/sources').then(r => r.json()).then(data => {
      const list = data.sources || [];
      srcSel.innerHTML = list.length ? list.map(s => `<option value="${s.id}">${s.name} (${s.type})</option>`).join('') : '<option value="">No World DB sources</option>';
      if (list.length) searchPools();
      renderMembers();
      drawRadar();
    });
  }

  window.openTdbPoolEditor = openPoolEditor;
  if (window.WppToolsNav && typeof window.WppToolsNav.register === 'function') {
    window.WppToolsNav.register({ id: 'nav-tdb-pool-editor', path: '/pools-editor', label: _t('Editor de Pools (TDB)'), onOpen: openPoolEditor });
  }
})();


/* MAP_SYNC_HELPER: usar los mismos bounds/aspecto que /map */
function wppProjectWorldToCanvas(x, y, canvasW, canvasH, bounds, imgAspect) {
  const worldW = (bounds.maxX - bounds.minX) || 1;
  const worldH = (bounds.maxY - bounds.minY) || 1;
  // Normalizar en [0..1] (en WoW, X suele ir invertido respecto a pantalla; ajusta flipX/flipY segun /map)
  let nx = (bounds.maxX - x) / worldW;
  let ny = (bounds.maxY - y) / worldH;
  if (bounds.flipX) nx = 1 - nx;
  if (bounds.flipY) ny = 1 - ny;

  // Ajustar al rectangulo real donde se dibuja el mapa (evita desbordes arriba/abajo)
  const canvasAspect = canvasW / Math.max(1, canvasH);
  let drawW = canvasW, drawH = canvasH, offX = 0, offY = 0;
  if (imgAspect && canvasAspect > imgAspect) {
    drawW = canvasH * imgAspect;
    offX = (canvasW - drawW) / 2;
  } else if (imgAspect) {
    drawH = canvasW / imgAspect;
    offY = (canvasH - drawH) / 2;
  }
  return {
    px: offX + nx * drawW,
    py: offY + ny * drawH,
    rect: { offX, offY, drawW, drawH }
  };
}
