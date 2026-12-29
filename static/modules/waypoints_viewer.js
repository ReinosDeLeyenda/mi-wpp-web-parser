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

  function create3DViewport(canvas, hoverInfo, onHoverChange) {
    const state = { points: [], yaw: -0.65, pitch: 0.58, zoom: 1.0, panX: 0, panY: 0, hoverIdx: -1, screenPts: [], dragging: null, lastX: 0, lastY: 0 };

    function projectPoint(nx, ny, nz, w, h, baseScale) {
      const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
      const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
      const x1 = nx * cy - ny * sy;
      const y1 = nx * sy + ny * cy;
      const y2 = y1 * cp - nz * sp;
      const z2 = y1 * sp + nz * cp;
      const fov = 3.2, persp = fov / Math.max(0.4, fov - y2 * 0.45);
      const s = baseScale * state.zoom * persp;
      return { px: w / 2 + state.panX + x1 * s, py: h / 2 + state.panY - z2 * s, depth: y2 };
    }

    function render() {
      const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, w, h);
      const pts = state.points;
      if (!pts || pts.length < 2) { state.screenPts = []; return; }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of pts) {
        if (-p.y < minX) minX = -p.y; if (-p.y > maxX) maxX = -p.y;
        if (p.x < minY) minY = p.x; if (p.x > maxY) maxY = p.x;
        if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
      }
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
      const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1), baseScale = Math.min(w, h) * 0.66;
      const norm = p => ({ nx: (-p.y - cx) / span, ny: (p.x - cy) / span, nz: (p.z - cz) / span });
      const floorZ = (minZ - cz) / span;
      ctx.strokeStyle = '#161b22'; ctx.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        const t = -0.62 + (i / 8) * 1.24;
        const a1 = projectPoint(t, -0.62, floorZ, w, h, baseScale), b1 = projectPoint(t, 0.62, floorZ, w, h, baseScale);
        ctx.beginPath(); ctx.moveTo(a1.px, a1.py); ctx.lineTo(b1.px, b1.py); ctx.stroke();
        const a2 = projectPoint(-0.62, t, floorZ, w, h, baseScale), b2 = projectPoint(0.62, t, floorZ, w, h, baseScale);
        ctx.beginPath(); ctx.moveTo(a2.px, a2.py); ctx.lineTo(b2.px, b2.py); ctx.stroke();
      }
      const origin = projectPoint(0, 0, 0, 92, 92, 34);
      for (const ax of [{ p: projectPoint(0.75, 0, 0, 92, 92, 34), c: '#f85149', l: 'W(-Y)' }, { p: projectPoint(0, 0.75, 0, 92, 92, 34), c: '#3fb950', l: 'N(+X)' }, { p: projectPoint(0, 0, 0.75, 92, 92, 34), c: '#58a6ff', l: '+Z' }]) {
        ctx.strokeStyle = ax.c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(origin.px, origin.py); ctx.lineTo(ax.p.px, ax.p.py); ctx.stroke();
        ctx.fillStyle = ax.c; ctx.font = '10px monospace'; ctx.fillText(ax.l, ax.p.px + 3, ax.p.py + 3);
      }
      const projected = pts.map((p, i) => {
        const n = norm(p), sp = projectPoint(n.nx, n.ny, n.nz, w, h, baseScale), fp = projectPoint(n.nx, n.ny, floorZ, w, h, baseScale);
        return { ...sp, fpx: fp.px, fpy: fp.py, idx: i };
      });
      state.screenPts = projected;
      ctx.strokeStyle = 'rgba(139,148,158,0.22)'; ctx.lineWidth = 1;
      for (const sp of projected) { if (Math.hypot(sp.px - sp.fpx, sp.py - sp.fpy) > 2) { ctx.beginPath(); ctx.moveTo(sp.px, sp.py); ctx.lineTo(sp.fpx, sp.fpy); ctx.stroke(); } }
      ctx.strokeStyle = '#58a6ff'; ctx.lineWidth = 2.2; ctx.beginPath();
      projected.forEach((sp, i) => { if (i === 0) ctx.moveTo(sp.px, sp.py); else ctx.lineTo(sp.px, sp.py); });
      ctx.stroke();
      for (let i = 1; i < projected.length; i++) {
        const a = projected[i - 1], b = projected[i];
        if (Math.hypot(b.px - a.px, b.py - a.py) < 20) continue;
        const mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2, ang = Math.atan2(b.py - a.py, b.px - a.px);
        ctx.fillStyle = '#79c0ff'; ctx.beginPath();
        ctx.moveTo(mx + Math.cos(ang) * 6, my + Math.sin(ang) * 6);
        ctx.lineTo(mx + Math.cos(ang + 2.5) * 6, my + Math.sin(ang + 2.5) * 6);
        ctx.lineTo(mx + Math.cos(ang - 2.5) * 6, my + Math.sin(ang - 2.5) * 6);
        ctx.closePath(); ctx.fill();
      }
      for (const sp of [...projected].sort((a, b) => a.depth - b.depth)) {
        const i = sp.idx, isStart = i === 0, isEnd = i === pts.length - 1, isHover = i === state.hoverIdx;
        ctx.fillStyle = isHover ? '#f0883e' : isStart ? '#3fb950' : isEnd ? '#f85149' : '#d2a8ff';
        ctx.beginPath(); ctx.arc(sp.px, sp.py, isHover || isStart || isEnd ? 5.5 : 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0d1117'; ctx.lineWidth = 1.2; ctx.stroke();
        if (isStart || isEnd || isHover || pts.length <= 28) { ctx.fillStyle = '#e6edf3'; ctx.font = '10px monospace'; ctx.fillText(`#${i + 1}`, sp.px + 6, sp.py - 4); }
      }
      ctx.fillStyle = '#8b949e'; ctx.font = '10.5px monospace';
      ctx.fillText(`Yaw: ${Math.round((state.yaw * 180 / Math.PI) % 360)}° · Pitch: ${Math.round(state.pitch * 180 / Math.PI)}° · Zoom: ${state.zoom.toFixed(2)}x`, 12, h - 10);
    }

    canvas.oncontextmenu = e => e.preventDefault();
    canvas.onmousedown = e => { state.dragging = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit'; state.lastX = e.clientX; state.lastY = e.clientY; };
    window.addEventListener('mouseup', () => { state.dragging = null; });
    canvas.onmousemove = e => {
      if (state.dragging) {
        const dx = e.clientX - state.lastX, dy = e.clientY - state.lastY; state.lastX = e.clientX; state.lastY = e.clientY;
        if (state.dragging === 'orbit') { state.yaw += dx * 0.01; state.pitch = Math.max(-1.52, Math.min(1.52, state.pitch + dy * 0.01)); }
        else { state.panX += dx; state.panY += dy; }
        render(); return;
      }
      if (!state.screenPts.length) return;
      const rect = canvas.getBoundingClientRect(), mx = (e.clientX - rect.left) * (canvas.width / rect.width), my = (e.clientY - rect.top) * (canvas.height / rect.height);
      let best = -1, bestDist = 14;
      state.screenPts.forEach((sp, i) => { const d = Math.hypot(sp.px - mx, sp.py - my); if (d < bestDist) { bestDist = d; best = i; } });
      if (best !== state.hoverIdx) { state.hoverIdx = best; render(); if (onHoverChange) onHoverChange(best); }
      if (best >= 0) { const p = state.points[best]; hoverInfo.textContent = `Nodo #${best + 1}: X=${p.x}, Y=${p.y}, Z=${p.z} (Pkt #${p.pkt} · ${p.op})`; }
    };
    canvas.onwheel = e => { e.preventDefault(); state.zoom = Math.max(0.25, Math.min(8.0, state.zoom * (e.deltaY < 0 ? 1.12 : 0.89))); render(); };
    return { setPoints(pts) { state.points = pts || []; state.hoverIdx = -1; render(); }, setHover(idx) { state.hoverIdx = idx; render(); }, setView(yaw, pitch, zoom = 1.0) { state.yaw = yaw; state.pitch = pitch; state.zoom = zoom; state.panX = 0; state.panY = 0; render(); } };
  }

  async function openWaypointsModal() {
    if (typeof selectedFileId === 'undefined' || !selectedFileId) return;
    let modal = document.getElementById('wpp-waypoints-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'wpp-waypoints-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100004;align-items:center;justify-content:center;padding:18px;';
      modal.onclick = e => { if (e.target === modal) modal.style.display = 'none'; };
      document.body.appendChild(modal);
    }
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1060px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);display:flex;flex-direction:column;gap:12px;max-height:92vh;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#3fb950;">${_t('Visor 3D de Waypoints y Esquema de Ruta')}</h3><button type="button" id="wp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div id="wp-status" style="color:#8b949e;font-size:13px;">${_t('Extrayendo puntos de movimiento de la captura...')}</div></div>`;
    modal.style.display = 'flex';
    modal.querySelector('#wp-close-btn').onclick = () => { modal.style.display = 'none'; };
    try {
      const res = await fetch(`/api/capture-waypoints?file_id=${encodeURIComponent(selectedFileId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error');
      const movers = data.movers || [];
      if (!movers.length) { modal.querySelector('#wp-status').textContent = _t('No se encontraron rutas con múltiples waypoints en esta captura.'); return; }
      const opts = movers.map((m, idx) => `<option value="${idx}">${m.key} · ${m.count} pts (${m.distance} yd)</option>`).join('');
      const box = modal.firstElementChild;
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#3fb950;">${_t('Visor 3D de Waypoints y Esquema de Ruta')}</h3><button type="button" id="wp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0d1117;padding:9px 12px;border-radius:8px;border:1px solid #21262d;"><select id="wp-mover-select" style="flex:1;min-width:220px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;">${opts}</select><div style="display:flex;gap:4px;"><button type="button" id="wp-view-iso" class="secondary" style="padding:4px 8px;font-size:11.5px;">3D Iso</button><button type="button" id="wp-view-top" class="secondary" style="padding:4px 8px;font-size:11.5px;">Superior</button><button type="button" id="wp-view-side" class="secondary" style="padding:4px 8px;font-size:11.5px;">Lateral (Z)</button></div><button type="button" id="wp-copy-sql" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">${_t('Copiar SQL')}</button><button type="button" id="wp-copy-cs" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#d2a8ff;color:#d2a8ff;">${_t('Copiar C#')}</button></div><div style="display:grid;grid-template-columns:1.3fr 1fr;gap:12px;min-height:380px;overflow:hidden;"><div style="display:flex;flex-direction:column;gap:6px;"><canvas id="wp-schema-canvas" width="580" height="400" style="width:100%;height:400px;border:1px solid #30363d;border-radius:8px;background:#0d1117;cursor:grab;"></canvas><div id="wp-hover-info" style="font-family:monospace;font-size:11.5px;color:#8b949e;">Arrastra para rotar 360° · Rueda para zoom · Clic derecho para mover.</div></div><div id="wp-points-list" style="overflow-y:auto;max-height:425px;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:8px;font-family:monospace;font-size:11.5px;"></div></div>`;
      box.querySelector('#wp-close-btn').onclick = () => { modal.style.display = 'none'; };
      const sel = box.querySelector('#wp-mover-select'), canvas = box.querySelector('#wp-schema-canvas'), hoverInfo = box.querySelector('#wp-hover-info'), listEl = box.querySelector('#wp-points-list');
      let currentMover = movers[0];
      const view3d = create3DViewport(canvas, hoverInfo, idx => { listEl.querySelectorAll('[data-wp-row]').forEach((el, ri) => { el.style.background = ri === idx ? '#1f2937' : 'transparent'; }); });
      box.querySelector('#wp-view-iso').onclick = () => view3d.setView(-0.65, 0.58, 1.0);
      box.querySelector('#wp-view-top').onclick = () => view3d.setView(0, 1.55, 1.0);
      box.querySelector('#wp-view-side').onclick = () => view3d.setView(0, 0.04, 1.0);
      function selectMover(idx) {
        currentMover = movers[idx] || movers[0];
        view3d.setPoints(currentMover.points);
        listEl.innerHTML = currentMover.points.map((p, i) => `<div data-wp-row="${i}" style="padding:4px 6px;border-bottom:1px solid #161b22;display:flex;justify-content:space-between;gap:6px;cursor:pointer;"><span style="color:#d2a8ff;">#${i + 1}</span><span style="color:#e6edf3;">X:${p.x} Y:${p.y} Z:${p.z}</span><span style="color:#8b949e;">pkt #${p.pkt}</span></div>`).join('');
        listEl.querySelectorAll('[data-wp-row]').forEach(row => { row.onmouseenter = () => view3d.setHover(parseInt(row.dataset.wpRow, 10)); row.onmouseleave = () => view3d.setHover(-1); });
      }
      box.querySelector('#wp-copy-sql').onclick = async () => {
        const entryId = currentMover.entry || 0, rows = currentMover.points.map((p, i) => `(@PATH_ID, ${i + 1}, ${p.x}, ${p.y}, ${p.z}, 0, 0)`).join(',\n');
        const sql = `-- ${currentMover.key} (${currentMover.count} waypoints, ${currentMover.distance} yd)\nSET @ENTRY := ${entryId};\nSET @PATH_ID := @ENTRY * 10;\nDELETE FROM \`waypoint_data\` WHERE \`id\` = @PATH_ID;\nINSERT INTO \`waypoint_data\` (\`id\`, \`point\`, \`position_x\`, \`position_y\`, \`position_z\`, \`delay\`, \`move_type\`) VALUES\n${rows};`;
        await navigator.clipboard.writeText(sql);
        if (typeof showToast === 'function') showToast('SQL copied to clipboard', 'success');
      };
      box.querySelector('#wp-copy-cs').onclick = async () => {
        const lines = currentMover.points.map((p, i) => `    new Position(${p.x}f, ${p.y}f, ${p.z}f), // #${i + 1} (pkt ${p.pkt})`).join('\n');
        const cs = `// ${currentMover.key} (${currentMover.count} waypoints)\nPosition[] path = new Position[]\n{\n${lines}\n};`;
        await navigator.clipboard.writeText(cs);
        if (typeof showToast === 'function') showToast('C# Positions copied to clipboard', 'success');
      };
      sel.onchange = () => selectMover(parseInt(sel.value, 10) || 0);
      selectMover(0);
    } catch (err) { modal.querySelector('#wp-status').textContent = `Error: ${err.message}`; }
  }
  setInterval(injectWaypointsButton, 500);
})();
