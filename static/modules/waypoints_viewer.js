(function initWaypointsViewer() {
  const _t = s => (typeof translate === 'function' ? translate(s) : s);

  function injectWaypointsButton() {
    const card = document.getElementById('wpp-capture-summary-card');
    if (!card || document.getElementById('btn-open-waypoints-modal')) return;
    const topRow = card.firstElementChild;
    if (!topRow) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'btn-open-waypoints-modal'; btn.className = 'secondary';
    btn.style.cssText = 'padding:3px 10px;font-size:11.5px;border-color:#3fb950;color:#3fb950;font-weight:bold;';
    btn.textContent = _t('Waypoints 3D y Ruta');
    btn.onclick = () => openWaypointsModal();
    topRow.appendChild(btn);
  }

  async function openWaypointsModal(overrideFid) {
    let activeFid = overrideFid || ((typeof selectedFileId !== 'undefined' && selectedFileId) ? selectedFileId : (window.selectedFileId || ''));
    let _wpCaps = [];
    try {
      const expQ = window._wppActiveExpFilter ? ('&expansion=' + encodeURIComponent(window._wppActiveExpFilter)) : '';
      const cr = await fetch('/api/indexed-captures?limit=1000' + expQ).then(r => r.ok ? r.json() : null);
      _wpCaps = (cr && cr.captures) ? cr.captures : [];

    } catch (e) {}
    if (!activeFid) {
      if (window.WppCapturePicker) {
        window.WppCapturePicker.open({
          title: 'Waypoints & Path Schema',
          actionLabel: 'Open Waypoints',
          onSelect: (cap) => openWaypointsModal(cap.id)
        });
      }
      return;
    }
    let modal = document.getElementById('wpp-waypoints-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'wpp-waypoints-modal';
      modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1100px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);display:flex;flex-direction:column;gap:12px;max-height:92vh;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#3fb950;">${_t('Visor 3D de Waypoints y Esquema de Ruta')}</h3><button type="button" id="wp-cap-badge" style="font-size:12px;color:#58a6ff;background:#0d1117;border:1px solid #30363d;border-radius:6px;padding:4px 10px;margin-right:6px;max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span><button type="button" id="wp-change-cap" class="secondary" style="padding:4px 10px;font-size:12px;margin-right:6px;border-color:#e3b341;color:#e3b341;">Change capture</button><button type="button" id="wp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div id="wp-status" style="color:#8b949e;font-size:13px;"><span class="wpp-spinner"></span>${_t('Extrayendo puntos de movimiento de la captura...')}</div></div>`;
    const box = modal.firstElementChild;
    const wpBadge = box.querySelector('#wp-cap-badge'), wpChg = box.querySelector('#wp-change-cap');
    if (wpBadge) {
      const curObj = _wpCaps.find(c => String(c.id) === String(activeFid));
      wpBadge.textContent = curObj ? `#${curObj.id} ? ${curObj.filename}` : `Capture #${activeFid}`;
      wpBadge.title = wpBadge.textContent;
    }
    if (wpChg) {
      wpChg.onclick = () => {
        window.selectedFileId = '';
        if (typeof selectedFileId !== 'undefined') selectedFileId = '';
        openWaypointsModal('');
      };
    }
    box.querySelector('#wp-close-btn').onclick = () => { modal.style.display = 'none'; };
    modal.onclick = (e) => { if (e.target === modal) { const c = box.querySelector('#wp-close-btn'); if (c) c.click(); else modal.style.display = 'none'; } };
    try {
      const res = await fetch(`/api/capture-waypoints?file_id=${encodeURIComponent(activeFid)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error');
      const movers = data.movers || Array.of(), wpMapId = data.map_id, wpExp = data.expansion || 'V3';
      if (!movers.length) { modal.querySelector('#wp-status').textContent = _t('No se encontraron rutas con mÃºltiples waypoints en esta captura.'); return; }
      const opts = movers.map((m, idx) => `<option value="${idx}">${m.key} · ${m.count} pts (${m.distance} yd)</option>`).join('');
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#3fb950;">${_t('Visor 3D de Waypoints y Esquema de Ruta')}</h3><button type="button" id="wp-cap-sel" style="max-width:260px;background:#0d1117;color:#58a6ff;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;margin-right:8px;"></select><button type="button" id="wp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0d1117;padding:9px 12px;border-radius:8px;border:1px solid #21262d;"><input type="text" id="wp-id-filter" placeholder="Filtrar ID (ej. 24, ^24, 50)..." style="width:185px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;" /><select id="wp-id-mode" style="background:#161b22;color:#8b949e;border:1px solid #30363d;border-radius:6px;padding:5px 6px;font-size:12px;"><option value="any">Contiene</option><option value="starts">Empieza por</option></select><select id="wp-mover-select" style="flex:1;min-width:220px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;">${opts}</select><div style="display:flex;gap:4px;"><button type="button" id="wp-view-iso" class="secondary" style="padding:4px 8px;font-size:11.5px;">3D Iso</button><button type="button" id="wp-view-top" class="secondary" style="padding:4px 8px;font-size:11.5px;">Superior</button><button type="button" id="wp-view-side" class="secondary" style="padding:4px 8px;font-size:11.5px;">Lateral (Z)</button></div><button type="button" id="wp-copy-sql" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">${_t('Copiar SQL')}</button><button type="button" id="wp-copy-cs" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#d2a8ff;color:#d2a8ff;">${_t('Copiar C#')}</button></div><div style="display:grid;grid-template-columns:1.45fr 1fr;gap:12px;min-height:420px;overflow:hidden;"><div style="display:flex;flex-direction:column;gap:6px;min-height:400px;"><div id="wp-3d-host" style="flex:1;min-height:380px;"></div><div id="wp-hover-info" style="font-family:monospace;font-size:11.5px;color:#8b949e;">WASD/QE: Mover · Arrastrar: Rotar 360° · Clic derecho: Desplazar · Rueda: Zoom</div></div><div id="wp-points-list" style="overflow-y:auto;max-height:435px;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:8px;font-family:monospace;font-size:11.5px;"></div></div>`;
      const sel = box.querySelector('#wp-mover-select'), listEl = box.querySelector('#wp-points-list'), hoverInfo = box.querySelector('#wp-hover-info');
      let currentMover = movers[0];
      const scene3d = window.WoW3DSceneViewer.mount(box.querySelector('#wp-3d-host'), {
        onHover(idx) {
          listEl.querySelectorAll('[data-wp-row]').forEach((el, ri) => { el.style.background = ri === idx ? '#1f2937' : 'transparent'; });
          if (idx >= 0 && currentMover && currentMover.points[idx]) { const p = currentMover.points[idx]; hoverInfo.textContent = `#${idx + 1} · X: ${p.x} Y: ${p.y} Z: ${p.z} (pkt #${p.pkt})`; }
        }
      });
      box.querySelector('#wp-close-btn').onclick = () => { scene3d.destroy(); modal.style.display = 'none'; };
      box.querySelector('#wp-view-iso').onclick = () => scene3d.setView(0.78, 0.42);
      box.querySelector('#wp-view-top').onclick = () => scene3d.setView(0, 1.52);
      box.querySelector('#wp-view-side').onclick = () => scene3d.setView(0, 0.02);
      function selectMover(idx) {
        currentMover = movers[idx] || movers[0];
        const pts3d = currentMover.points.map((p, i) => Array.of(typeof p.t === 'number' ? p.t : i, p.x, p.y, p.z));
        scene3d.setScene(currentMover.map_id ?? wpMapId, wpExp, Array.of({ role: 'boss', label: currentMover.key || '', display_id: currentMover.display_id || 0, pts: pts3d }));
        listEl.innerHTML = currentMover.points.map((p, i) => `<div data-wp-row="${i}" style="padding:4px 6px;border-bottom:1px solid #161b22;display:flex;justify-content:space-between;gap:6px;cursor:pointer;"><span style="color:#d2a8ff;">#${i + 1}</span><span style="color:#e6edf3;">X:${p.x} Y:${p.y} Z:${p.z}</span><span style="color:#8b949e;">pkt #${p.pkt}</span></div>`).join('');
        listEl.querySelectorAll('[data-wp-row]').forEach(row => { row.onmouseenter = () => scene3d.setHover(parseInt(row.dataset.wpRow, 10)); row.onmouseleave = () => scene3d.setHover(-1); });
      }
      box.querySelector('#wp-copy-sql').onclick = async () => { const entryId = currentMover.entry || 0, rows = currentMover.points.map((p, i) => `(@PATH_ID, ${i + 1}, ${p.x}, ${p.y}, ${p.z}, 0, 0)`).join(',\n'); const sql = `-- ${currentMover.key} (${currentMover.count} waypoints, ${currentMover.distance} yd)\nSET @ENTRY := ${entryId};\nSET @PATH_ID := @ENTRY * 10;\nDELETE FROM \`waypoint_data\` WHERE \`id\` = @PATH_ID;\nINSERT INTO \`waypoint_data\` (\`id\`, \`point\`, \`position_x\`, \`position_y\`, \`position_z\`, \`delay\`, \`move_type\`) VALUES\n${rows};`; await navigator.clipboard.writeText(sql); if (typeof showToast === 'function') showToast('SQL copied to clipboard', 'success'); };
      box.querySelector('#wp-copy-cs').onclick = async () => { const lines = currentMover.points.map((p, i) => `    new Position(${p.x}f, ${p.y}f, ${p.z}f), // #${i + 1} (pkt ${p.pkt})`).join('\n'); const cs = `// ${currentMover.key} (${currentMover.count} waypoints)\nPosition[] path = new Position[]\n{\n${lines}\n};`; await navigator.clipboard.writeText(cs); if (typeof showToast === 'function') showToast('C# Positions copied to clipboard', 'success'); };
      const inpFilter = box.querySelector('#wp-id-filter');
      const selMode = box.querySelector('#wp-id-mode');
      function applyMoverFilter() {
        let q = (inpFilter.value || '').trim().toLowerCase();
        let mode = selMode.value;
        if (q.startsWith('^')) { mode = 'starts'; q = q.slice(1); }
        else if (q.endsWith('*')) { mode = 'starts'; q = q.slice(0, -1); }
        const indexed = movers.map((m, idx) => ({ m, idx })).filter(({ m }) => {
          if (!q) return true;
          const eid = String(m.entry || '').toLowerCase();
          const key = String(m.key || '').toLowerCase();
          return mode === 'starts' ? (eid.startsWith(q) || key.startsWith('entry ' + q)) : (eid.includes(q) || key.includes(q));
        });
        if (mode !== 'starts' && q) {
          indexed.sort((a, b) => (String(b.m.entry || '').startsWith(q) ? 1 : 0) - (String(a.m.entry || '').startsWith(q) ? 1 : 0));
        }
        sel.innerHTML = indexed.length
          ? indexed.map(({ m, idx }) => `<option value="${idx}">${m.key} · ${m.count} pts (${m.distance} yd)</option>`).join('')
          : '<option value="-1">Sin coincidencias</option>';
        if (indexed.length) selectMover(indexed[0].idx);
      }
      inpFilter.oninput = applyMoverFilter;
      selMode.onchange = applyMoverFilter;
      sel.onchange = () => { const v = parseInt(sel.value, 10); if (v >= 0) selectMover(v); };
      selectMover(0);
    } catch (err) { modal.querySelector('#wp-status').textContent = `Error: ${err.message}`; }
  }
  setInterval(injectWaypointsButton, 500);

  if (window.WppToolsNav) {
    window.WppToolsNav.register({ id: 'tab-tools-waypoints', path: '/waypoints', label: 'Waypoints', onOpen: () => openWaypointsModal() });
  }
})();
