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
    btn.textContent = _t('Waypoints y Esquema de Ruta');
    btn.onclick = () => openWaypointsModal();
    topRow.appendChild(btn);
  }

  function drawPathSchema(canvas, points, hoverIdx = -1) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, w, h);
    if (!points || points.length < 2) return [];

    const sx = p => -p.y, sy = p => -p.x;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      const x = sx(p), y = sy(p);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const pad = 42, spanX = Math.max(maxX - minX, 1), spanY = Math.max(maxY - minY, 1);
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
    const offX = (w - spanX * scale) / 2, offY = (h - spanY * scale) / 2;
    const toScreen = p => ({ px: offX + (sx(p) - minX) * scale, py: offY + (sy(p) - minY) * scale });

    ctx.strokeStyle = '#161b22'; ctx.lineWidth = 1;
    for (let gx = 40; gx < w; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (let gy = 40; gy < h; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

    ctx.fillStyle = '#8b949e'; ctx.font = '11px monospace';
    ctx.fillText('N (+X)', w / 2 - 18, 16); ctx.fillText('S (-X)', w / 2 - 18, h - 8);
    ctx.fillText('W (+Y)', 8, h / 2); ctx.fillText('E (-Y)', w - 48, h / 2);

    const screenPts = points.map(toScreen);
    ctx.strokeStyle = '#58a6ff'; ctx.lineWidth = 2; ctx.beginPath();
    screenPts.forEach((sp, i) => { if (i === 0) ctx.moveTo(sp.px, sp.py); else ctx.lineTo(sp.px, sp.py); });
    ctx.stroke();

    for (let i = 1; i < screenPts.length; i++) {
      const a = screenPts[i - 1], b = screenPts[i];
      if (Math.hypot(b.px - a.px, b.py - a.py) < 18) continue;
      const mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2, ang = Math.atan2(b.py - a.py, b.px - a.px);
      ctx.fillStyle = '#79c0ff'; ctx.beginPath();
      ctx.moveTo(mx + Math.cos(ang) * 6, my + Math.sin(ang) * 6);
      ctx.lineTo(mx + Math.cos(ang + 2.5) * 6, my + Math.sin(ang + 2.5) * 6);
      ctx.lineTo(mx + Math.cos(ang - 2.5) * 6, my + Math.sin(ang - 2.5) * 6);
      ctx.closePath(); ctx.fill();
    }

    screenPts.forEach((sp, i) => {
      const isStart = i === 0, isEnd = i === screenPts.length - 1, isHover = i === hoverIdx;
      ctx.fillStyle = isHover ? '#f0883e' : isStart ? '#3fb950' : isEnd ? '#f85149' : '#d2a8ff';
      ctx.beginPath(); ctx.arc(sp.px, sp.py, isHover || isStart || isEnd ? 5.5 : 3.5, 0, Math.PI * 2); ctx.fill();
      if (isStart || isEnd || isHover || screenPts.length <= 25) {
        ctx.fillStyle = '#e6edf3'; ctx.font = '10px monospace'; ctx.fillText(`#${i + 1}`, sp.px + 6, sp.py - 4);
      }
    });
    return screenPts;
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
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1040px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);display:flex;flex-direction:column;gap:12px;max-height:92vh;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#3fb950;">${_t('Buscador de Waypoints y Esquema de Ruta')}</h3><button type="button" id="wp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div id="wp-status" style="color:#8b949e;font-size:13px;">${_t('Extrayendo puntos de movimiento de la captura...')}</div></div>`;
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
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#3fb950;">${_t('Buscador de Waypoints y Esquema de Ruta')}</h3><button type="button" id="wp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0d1117;padding:9px 12px;border-radius:8px;border:1px solid #21262d;"><select id="wp-mover-select" style="flex:1;min-width:240px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;">${opts}</select><button type="button" id="wp-copy-sql" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">${_t('Copiar SQL')}</button><button type="button" id="wp-copy-cs" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#d2a8ff;color:#d2a8ff;">${_t('Copiar C#')}</button></div><div style="display:grid;grid-template-columns:1.25fr 1fr;gap:12px;min-height:360px;overflow:hidden;"><div style="display:flex;flex-direction:column;gap:6px;"><canvas id="wp-schema-canvas" width="560" height="380" style="width:100%;height:380px;border:1px solid #30363d;border-radius:8px;background:#0d1117;"></canvas><div id="wp-hover-info" style="font-family:monospace;font-size:11.5px;color:#8b949e;">Inicio (verde) · Fin (rojo) · Pasa el ratón sobre un nodo para ver XYZ.</div></div><div id="wp-points-list" style="overflow-y:auto;max-height:405px;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:8px;font-family:monospace;font-size:11.5px;"></div></div>`;
      box.querySelector('#wp-close-btn').onclick = () => { modal.style.display = 'none'; };
      const sel = box.querySelector('#wp-mover-select'), canvas = box.querySelector('#wp-schema-canvas'), hoverInfo = box.querySelector('#wp-hover-info'), listEl = box.querySelector('#wp-points-list');
      let screenPts = [], currentMover = movers[0];
      function selectMover(idx) {
        currentMover = movers[idx] || movers[0];
        screenPts = drawPathSchema(canvas, currentMover.points, -1);
        listEl.innerHTML = currentMover.points.map((p, i) => `<div style="padding:4px 6px;border-bottom:1px solid #161b22;display:flex;justify-content:space-between;gap:6px;"><span style="color:#d2a8ff;">#${i + 1}</span><span style="color:#e6edf3;">X:${p.x} Y:${p.y} Z:${p.z}</span><span style="color:#8b949e;">pkt #${p.pkt}</span></div>`).join('');
      }
      canvas.onmousemove = e => {
        if (!screenPts.length) return;
        const rect = canvas.getBoundingClientRect(), mx = (e.clientX - rect.left) * (canvas.width / rect.width), my = (e.clientY - rect.top) * (canvas.height / rect.height);
        let best = -1, bestDist = 14;
        screenPts.forEach((sp, i) => { const d = Math.hypot(sp.px - mx, sp.py - my); if (d < bestDist) { bestDist = d; best = i; } });
        drawPathSchema(canvas, currentMover.points, best);
        if (best >= 0) { const p = currentMover.points[best]; hoverInfo.textContent = `Nodo #${best + 1}: X=${p.x}, Y=${p.y}, Z=${p.z} (Pkt #${p.pkt} · ${p.op})`; }
      };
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