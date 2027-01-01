(function initWoW3DSceneViewer() {
  function mount(container, opts) {
    const o = opts || {};
    container.innerHTML = `
      <div style="display:flex;flex-direction:column;width:100%;height:100%;background:#070b10;border:1px solid #30363d;border-radius:8px;overflow:hidden;">
        <div style="position:relative;flex:1;display:flex;overflow:hidden;min-height:280px;">
          <canvas data-w3d="gl" style="position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;"></canvas>
          <canvas data-w3d="ov" style="position:relative;width:100%;height:100%;cursor:grab;display:block;background:transparent;"></canvas>
          <div data-w3d="dbg-box" style="display:none;position:absolute;top:8px;left:8px;max-width:440px;max-height:78%;overflow:auto;background:rgba(13,17,23,0.92);border:1px solid #f0883e;border-radius:6px;padding:8px;font-family:monospace;font-size:11px;color:#c9d1d9;z-index:5;">
            <strong style="color:#f0883e;">3D / WMO Debug</strong>
            <pre data-w3d="dbg-pre" style="margin:4px 0 0;white-space:pre-wrap;word-break:break-word;"></pre>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:#161b22;border-top:1px solid #21262d;font-size:11.5px;">
          <button type="button" data-w3d="play" class="secondary" style="padding:2px 8px;font-size:11px;">Play</button>
          <input type="range" data-w3d="slider" min="0" max="100" step="any" value="100" style="flex:1;">
          <span data-w3d="time" style="font-family:monospace;color:#8b949e;min-width:68px;text-align:right;">100%</span>
          <div style="position:relative;display:inline-block;">
            <button type="button" data-w3d="layers-btn" class="secondary" style="padding:2px 8px;font-size:11px;">Capas &#9662;</button>
            <div data-w3d="layers-menu" style="display:none;position:absolute;bottom:28px;right:0;min-width:165px;background:#161b22;border:1px solid #30363d;border-radius:8px;padding:8px 10px;box-shadow:0 8px 24px rgba(0,0,0,0.75);z-index:20;flex-direction:column;gap:6px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;color:#ff7b72;"><label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" data-w3d="boss" checked> Boss / NPC</label><label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8b949e;cursor:pointer;"><input type="checkbox" data-w3d="boss-trail" checked> Ruta</label></div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;color:#e3b341;"><label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" data-w3d="adds" checked> Adds</label><label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8b949e;cursor:pointer;"><input type="checkbox" data-w3d="adds-trail" checked> Ruta</label></div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;color:#3fb950;"><label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" data-w3d="players" checked> Players</label><label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8b949e;cursor:pointer;"><input type="checkbox" data-w3d="players-trail" checked> Ruta</label></div>
              <div style="height:1px;background:#21262d;margin:2px 0;"></div>
              <label style="display:flex;align-items:center;gap:6px;color:#c9d1d9;cursor:pointer;"><input type="checkbox" data-w3d="names" checked> Nombres</label>
              <label style="display:flex;align-items:center;gap:6px;color:#c9d1d9;cursor:pointer;"><input type="checkbox" data-w3d="wmo" checked> Sala WMO</label>
              <label style="display:flex;align-items:center;gap:6px;color:#c9d1d9;cursor:pointer;"><input type="checkbox" data-w3d="npcs" checked> NPCs 3D</label>
              <label style="display:flex;align-items:center;gap:6px;color:#f0883e;cursor:pointer;"><input type="checkbox" data-w3d="dbg"> Debug</label>
              <div style="height:1px;background:#21262d;margin:2px 0;"></div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;color:#c9d1d9;font-size:11.5px;"><span>Velocidad</span><select data-w3d="speed" style="background:#0d1117;color:#58a6ff;border:1px solid #30363d;border-radius:4px;padding:1px 4px;font-size:11px;"><option value="1" selected>1x</option><option value="2">2x</option><option value="3">3x</option><option value="5">5x</option><option value="10">10x</option><option value="25">25x</option><option value="50">50x</option></select></div>
            </div>
          </div>
          <button type="button" data-w3d="reset" class="secondary" style="padding:2px 8px;font-size:11px;">Centrar (WASD/QE)</button>
        </div>
      </div>`;
    const q = sel => container.querySelector(`[data-w3d="${sel}"]`);
    const glCvs = q('gl'), ovCvs = q('ov'), playBtn = q('play'), slider = q('slider'), timeLbl = q('time'), resetBtn = q('reset');
    const layersBtn = q('layers-btn'), layersMenu = q('layers-menu'), bossChk = q('boss'), addsChk = q('adds'), playersChk = q('players');
    const bossTrail = q('boss-trail'), addsTrail = q('adds-trail'), playersTrail = q('players-trail');
    const namesChk = q('names'), wmoChk = q('wmo'), npcsChk = q('npcs'), dbgChk = q('dbg'), dbgBox = q('dbg-box'), dbgPre = q('dbg-pre'), speedSel = q('speed');
    let tracks = Array.of(), mapId = null, exp = 'V3', wmoMesh = null, wmoKey = '', wmoDbg = null;
    let camYaw = 0.78, camPitch = 0.42, camX = 0, camY = 0, camZ = 0, hoverIdx = -1, screenPts = Array.of(), playTimer = null, glSt = null;
    layersBtn.onclick = e => { e.stopPropagation(); layersMenu.style.display = layersMenu.style.display === 'flex' ? 'none' : 'flex'; };
    layersMenu.onclick = e => e.stopPropagation();
    document.addEventListener('click', () => { if (layersMenu) layersMenu.style.display = 'none'; });
    Array.of(bossChk, addsChk, playersChk, bossTrail, addsTrail, playersTrail, namesChk, wmoChk, npcsChk, dbgChk).forEach(el => { if (el) el.onchange = draw; });
    function initGl() {
      if (glSt) return glSt;
      const gl = glCvs.getContext('webgl', { antialias: true, alpha: false });
      if (!gl || !gl.getExtension('OES_element_index_uint')) return null;
      const vsSrc = `attribute vec3 aPos; attribute vec3 aNorm; attribute vec2 aUv; uniform vec3 uCamPos, uCamRight, uCamUp, uCamFwd, uModelPos; uniform float uProjX, uProjY, uModelYaw, uModelScale; varying vec2 vUv; varying float vShade;
        void main() { float cy = cos(uModelYaw), sy = sin(uModelYaw); vec3 lp = aPos * uModelScale; vec3 wp = uModelPos + vec3(lp.x * cy - lp.y * sy, lp.x * sy + lp.y * cy, lp.z); vec3 d = wp - uCamPos;
          gl_Position = vec4(dot(d, uCamRight) * uProjX, dot(d, uCamUp) * uProjY, dot(d, uCamFwd) * 0.002 - 0.5, max(0.05, dot(d, uCamFwd))); vUv = aUv;
          vec3 wn = vec3(aNorm.x * cy - aNorm.y * sy, aNorm.x * sy + aNorm.y * cy, aNorm.z); vShade = clamp(0.68 + 0.42 * max(dot(normalize(wn), normalize(vec3(0.42, -0.35, 0.84))), 0.2), 0.55, 1.25); }`;
      const fsSrc = `precision mediump float; uniform sampler2D uTex; uniform int uHasTex, uAlphaTest; varying vec2 vUv; varying float vShade;
        void main() { vec4 c = (uHasTex == 1) ? texture2D(uTex, vUv) : vec4(0.32, 0.37, 0.44, 1.0); if (uAlphaTest == 1 && c.a < 0.5) discard; gl_FragColor = vec4(c.rgb * vShade, c.a); }`;
      const cmp = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null; };
      const vs = cmp(gl.VERTEX_SHADER, vsSrc), fs = cmp(gl.FRAGMENT_SHADER, fsSrc); if (!vs || !fs) return null;
      const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
      const texCache = {}, getGlTex = rel => { if (!rel) return null; if (texCache[rel]) return texCache[rel]; const rec = { tex: gl.createTexture(), ready: false }; texCache[rel] = rec; const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => { gl.bindTexture(gl.TEXTURE_2D, rec.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); rec.ready = true; requestAnimationFrame(draw); }; img.src = `/api/wmo-texture?path=${encodeURIComponent(rel)}&expansion=${encodeURIComponent(exp || 'V3')}`; return rec; };
      glSt = { gl, prog, aPos: gl.getAttribLocation(prog, 'aPos'), aNorm: gl.getAttribLocation(prog, 'aNorm'), aUv: gl.getAttribLocation(prog, 'aUv'), uCamPos: gl.getUniformLocation(prog, 'uCamPos'), uCamRight: gl.getUniformLocation(prog, 'uCamRight'), uCamUp: gl.getUniformLocation(prog, 'uCamUp'), uCamFwd: gl.getUniformLocation(prog, 'uCamFwd'), uProjX: gl.getUniformLocation(prog, 'uProjX'), uProjY: gl.getUniformLocation(prog, 'uProjY'), uModelPos: gl.getUniformLocation(prog, 'uModelPos'), uModelYaw: gl.getUniformLocation(prog, 'uModelYaw'), uModelScale: gl.getUniformLocation(prog, 'uModelScale'), uTex: gl.getUniformLocation(prog, 'uTex'), uHasTex: gl.getUniformLocation(prog, 'uHasTex'), uAlphaTest: gl.getUniformLocation(prog, 'uAlphaTest'), wmoGpu: null, npcCache: {}, getGlTex };
      return glSt;
    }
    function makeGpu(gl, m, fallbackTex) {
      const nV = m.verts.length, posA = new Float32Array(nV * 3), normA = new Float32Array(nV * 3), uvA = new Float32Array(nV * 2);
      for (let i = 0; i < nV; i++) {
        const v = m.verts[i], n = m.normals[i] || Array.of(0, 0, 1), u = m.uvs[i] || Array.of(0, 0);
        posA[i * 3] = v[0]; posA[i * 3 + 1] = v[1]; posA[i * 3 + 2] = v[2];
        normA[i * 3] = n[0]; normA[i * 3 + 1] = n[1]; normA[i * 3 + 2] = n[2];
        uvA[i * 2] = u[0]; uvA[i * 2 + 1] = u[1];
      }
      const vboPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboPos); gl.bufferData(gl.ARRAY_BUFFER, posA, gl.STATIC_DRAW);
      const vboNorm = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboNorm); gl.bufferData(gl.ARRAY_BUFFER, normA, gl.STATIC_DRAW);
      const vboUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vboUv); gl.bufferData(gl.ARRAY_BUFFER, uvA, gl.STATIC_DRAW);
      const srcB = Array.isArray(m.batches) && m.batches.length ? m.batches : Array.of({ tex: fallbackTex || '', blend: 0, tris: m.tris || Array.of() });
      const batches = srcB.map(b => { const ibo = gl.createBuffer(), idxA = new Uint32Array(b.tris || Array.of()); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxA, gl.STATIC_DRAW); return { tex: b.tex || fallbackTex || '', blend: Number(b.blend || 0), ibo, count: idxA.length }; });
      return { vboPos, vboNorm, vboUv, batches, scale: Number(m.scale || 1.0), ready: true };
    }
    function getNpcGpu(st, did) {
      if (!st || !did || did <= 0) return null;
      const k = `${exp || 'V3'}:${did}`; if (st.npcCache[k]) return st.npcCache[k];
      const rec = { ready: false }; st.npcCache[k] = rec;
      fetch(`/api/wowee-npc-mesh?display_id=${encodeURIComponent(did)}&expansion=${encodeURIComponent(exp || 'V3')}`).then(r => r.ok ? r.json() : null).then(m => { if (!m || !m.ok || !Array.isArray(m.verts) || !m.tris || !m.tris.length) return; Object.assign(rec, makeGpu(st.gl, m, m.tex || '')); requestAnimationFrame(draw); }).catch(() => {});
      return rec;
    }
    function getAnchorPt() {
      const mainTr = tracks.find(t => t.role === 'boss') || tracks[0];
      if (!mainTr || !mainTr.pts || !mainTr.pts.length) return null;
      const idx = (hoverIdx >= 0 && hoverIdx < mainTr.pts.length) ? hoverIdx : 0;
      return mainTr.pts[idx];
    }
    function centerCam() {
      const pts = tracks.flatMap(t => t.pts); if (!pts.length) return;
      const anc = getAnchorPt() || pts[0];
      const near = pts.filter(p => Math.hypot(p[1] - anc[1], p[2] - anc[2]) <= 180);
      const usePts = near.length >= 2 ? near : pts;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of usePts) { if (p[1] < minX) minX = p[1]; if (p[1] > maxX) maxX = p[1]; if (p[2] < minY) minY = p[2]; if (p[2] > maxY) maxY = p[2]; if (p[3] < minZ) minZ = p[3]; if (p[3] > maxZ) maxZ = p[3]; }
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2, dist = Math.min(220, Math.max(maxX - minX, maxY - minY, maxZ - minZ, 14) * 1.15);
      const cp = Math.cos(camPitch), sp = Math.sin(camPitch), cyw = Math.cos(camYaw), syw = Math.sin(camYaw);
      camX = cx - cp * cyw * dist; camY = cy - cp * syw * dist; camZ = cz + sp * dist + 2.0;
    }
    function loadWmo(overridePt) {
      const pts = tracks.flatMap(t => t.pts); if (mapId === null || mapId === undefined || !pts.length) return;
      const anc = overridePt || getAnchorPt() || pts[0];
      const mx = anc[1], my = anc[2], mz = anc[3], rKey = `${mapId}:${exp}:${Math.round(mx/90)}:${Math.round(my/90)}:${Math.round(mz/60)}`;
      if (wmoKey === rKey) return; wmoKey = rKey;
      fetch(`/api/wmo-room?map_id=${encodeURIComponent(mapId)}&x=${encodeURIComponent(mx)}&y=${encodeURIComponent(my)}&z=${encodeURIComponent(mz)}&expansion=${encodeURIComponent(exp || 'V3')}`).then(r => r.ok ? r.json() : null).then(m => { wmoDbg = m; wmoMesh = (m && m.ok) ? m : null; const st = initGl(); if (st) st.wmoGpu = (wmoMesh && wmoMesh.verts && wmoMesh.verts.length) ? makeGpu(st.gl, wmoMesh, '') : null; requestAnimationFrame(draw); }).catch(() => {});
    }
    function drawGpuObj(gl, st, obj, pos, yaw, scale) {
      gl.bindBuffer(gl.ARRAY_BUFFER, obj.vboPos); gl.enableVertexAttribArray(st.aPos); gl.vertexAttribPointer(st.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, obj.vboNorm); gl.enableVertexAttribArray(st.aNorm); gl.vertexAttribPointer(st.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, obj.vboUv); gl.enableVertexAttribArray(st.aUv); gl.vertexAttribPointer(st.aUv, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3f(st.uModelPos, pos[0], pos[1], pos[2]); gl.uniform1f(st.uModelYaw, yaw); gl.uniform1f(st.uModelScale, scale);
      for (const passGlow of Array.of(false, true)) {
        for (const b of obj.batches) {
          const isGlow = b.blend >= 2; if (isGlow !== passGlow) continue;
          if (isGlow) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); }
          const tRec = st.getGlTex(b.tex);
          if (tRec && tRec.ready) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tRec.tex); gl.uniform1i(st.uHasTex, 1); } else { gl.uniform1i(st.uHasTex, 0); }
          gl.uniform1i(st.uAlphaTest, b.blend <= 1 ? 1 : 0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibo); gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, 0);
        }
      }
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
    function draw() {
      const rect = ovCvs.parentElement.getBoundingClientRect(), W = Math.max(320, Math.round(rect.width || 600)), H = Math.max(260, Math.round(rect.height || 400));
      if (ovCvs.width !== W || ovCvs.height !== H) { ovCvs.width = W; ovCvs.height = H; } if (glCvs.width !== W || glCvs.height !== H) { glCvs.width = W; glCvs.height = H; }
      const cp = Math.cos(camPitch), sp = Math.sin(camPitch), cy = Math.cos(camYaw), sy = Math.sin(camYaw);
      const fwd = Array.of(cp * cy, cp * sy, -sp), right = Array.of(-sy, cy, 0), up = Array.of(sp * cy, sp * sy, cp), projY = 1 / Math.tan((55 * Math.PI / 180) / 2), projX = projY * (H / Math.max(1, W));
      const proj = (wx, wy, wz) => { const dx = wx - camX, dy = wy - camY, dz = wz - camZ, zC = dx * fwd[0] + dy * fwd[1] + dz * fwd[2], xC = dx * right[0] + dy * right[1] + dz * right[2], yC = dx * up[0] + dy * up[1] + dz * up[2], dn = Math.max(0.15, zC); return Array.of((W / 2) + (xC * projX / dn) * (W / 2), (H / 2) - (yC * projY / dn) * (H / 2), zC); };
      const ptsAll = tracks.flatMap(t => t.pts), minT = ptsAll.length ? Math.min(...ptsAll.map(p => p[0])) : 0, maxT = ptsAll.length ? Math.max(...ptsAll.map(p => p[0])) : 1, durT = Math.max(0.1, maxT - minT), cutoffT = minT + durT * (Number(slider.value || 100) / 100);
      timeLbl.textContent = `${(cutoffT - minT).toFixed(1)}s / ${durT.toFixed(1)}s`;
      const st = initGl();
      if (st) {
        const gl = st.gl; gl.viewport(0, 0, W, H); gl.clearColor(0.051, 0.067, 0.090, 1.0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(st.prog); gl.uniform3f(st.uCamPos, camX, camY, camZ); gl.uniform3fv(st.uCamRight, right); gl.uniform3fv(st.uCamUp, up); gl.uniform3fv(st.uCamFwd, fwd);
        gl.uniform1f(st.uProjX, projX); gl.uniform1f(st.uProjY, projY); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        if (wmoChk.checked && st.wmoGpu) drawGpuObj(gl, st, st.wmoGpu, Array.of(0, 0, 0), 0, 1.0);
        if (npcsChk.checked) {
          for (const tr of tracks) {
            if ((tr.role !== 'boss' && tr.role !== 'add') || !tr.display_id) continue;
            if ((tr.role === 'boss' && !bossChk.checked) || (tr.role === 'add' && !addsChk.checked)) continue;
            const vis = tr.pts.filter(p => p[0] <= cutoffT + 0.01); if (!vis.length) continue;
            const cur = (hoverIdx >= 0 && hoverIdx < tr.pts.length) ? tr.pts[hoverIdx] : vis[vis.length - 1], prev = vis.length >= 2 ? vis[vis.length - 2] : cur; if (tr.role === 'boss') loadWmo(cur);
            const yaw = (Math.hypot(cur[1] - prev[1], cur[2] - prev[2]) > 0.05) ? Math.atan2(cur[2] - prev[2], cur[1] - prev[1]) : 0;
            const npc = getNpcGpu(st, tr.display_id); if (npc && npc.ready) drawGpuObj(gl, st, npc, Array.of(cur[1], cur[2], cur[3]), yaw, npc.scale);
          }
        }
      }
      const ctx = ovCvs.getContext('2d'); ctx.clearRect(0, 0, W, H); if (!st) { ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, W, H); }
      screenPts = Array.of(); if (!ptsAll.length) return;
      for (const tr of tracks) {
        if ((tr.role === 'boss' && !bossChk.checked) || (tr.role === 'add' && !addsChk.checked) || (tr.role === 'player' && !playersChk.checked)) continue;
        const vis = tr.pts.filter(p => p[0] <= cutoffT + 0.01); if (!vis.length) continue;
        const col = tr.role === 'boss' ? '#f85149' : (tr.role === 'add' ? '#d29922' : '#3fb950');
        const showTrail = (tr.role === 'boss') ? bossTrail.checked : (tr.role === 'add' ? addsTrail.checked : playersTrail.checked);
        if (showTrail) {
          ctx.strokeStyle = col; ctx.lineWidth = tr.role === 'boss' ? 2.4 : 1.5; ctx.beginPath();
          vis.forEach((p, idx) => { const s = proj(p[1], p[2], p[3]); if (idx === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); }); ctx.stroke();
          if (tracks.length === 1) vis.forEach((p, idx) => { const s = proj(p[1], p[2], p[3]), isH = idx === hoverIdx; screenPts.push({ px: s[0], py: s[1], idx }); ctx.fillStyle = isH ? '#ffffff' : (idx === 0 ? '#3fb950' : (idx === vis.length - 1 ? '#f85149' : '#79c0ff')); ctx.beginPath(); ctx.arc(s[0], s[1], isH ? 6 : 3.2, 0, Math.PI * 2); ctx.fill(); });
        }
        const last = vis[vis.length - 1], lpt = proj(last[1], last[2], last[3]);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(lpt[0], lpt[1], tr.role === 'boss' ? 5.5 : 3.8, 0, Math.PI * 2); ctx.fill();
        if (namesChk.checked && tr.label) { ctx.fillStyle = tr.role === 'boss' ? '#ff7b72' : (tr.role === 'add' ? '#e3b341' : '#7ee787'); ctx.font = 'bold 11px sans-serif'; ctx.fillText(tr.label, lpt[0] + 7, lpt[1] + 4); }
      }
      if (dbgChk && dbgBox) { dbgBox.style.display = dbgChk.checked ? 'block' : 'none'; if (dbgChk.checked && dbgPre) dbgPre.textContent = JSON.stringify({ map_id: mapId, expansion: exp, cam: Array.of(camX.toFixed(1), camY.toFixed(1), camZ.toFixed(1)), wmo: wmoDbg && wmoDbg.debug ? wmoDbg.debug : (wmoMesh ? 'OK' : 'none') }, null, 2); }
    }
    let dragMode = null, lx = 0, ly = 0; ovCvs.oncontextmenu = e => e.preventDefault();
    ovCvs.onmousedown = e => { dragMode = e.button === 2 ? 'pan' : 'rot'; lx = e.clientX; ly = e.clientY; ovCvs.style.cursor = 'grabbing'; };
    window.addEventListener('mouseup', () => { dragMode = null; if (ovCvs) ovCvs.style.cursor = 'grab'; });
    ovCvs.onmousemove = e => {
      if (dragMode) { const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; if (dragMode === 'rot') { camYaw -= dx * 0.008; camPitch = Math.max(-1.45, Math.min(1.45, camPitch + dy * 0.008)); } else { camX -= (-Math.sin(camYaw) * dx) * 0.15; camY -= (Math.cos(camYaw) * dx) * 0.15; camZ += dy * 0.15; } draw(); return; }
      const rect = ovCvs.getBoundingClientRect(), mx = (e.clientX - rect.left) * (ovCvs.width / rect.width), my = (e.clientY - rect.top) * (ovCvs.height / rect.height);
      let best = -1, bestD = 12; for (const sp of screenPts) { const d = Math.hypot(sp.px - mx, sp.py - my); if (d < bestD) { bestD = d; best = sp.idx; } }
      if (best !== hoverIdx) { hoverIdx = best; draw(); if (o.onHover) o.onHover(best); }
    };
    ovCvs.onwheel = e => { e.preventDefault(); const step = (e.deltaY < 0 ? 1 : -1) * 3.0, cp = Math.cos(camPitch), sp = Math.sin(camPitch); camX += cp * Math.cos(camYaw) * step; camY += cp * Math.sin(camYaw) * step; camZ += -sp * step; draw(); };
    ovCvs.tabIndex = 0; ovCvs.onkeydown = e => { const k = e.key.toLowerCase(), step = 2.5, cy = Math.cos(camYaw), sy = Math.sin(camYaw); if (k === 'w' || e.key === 'ArrowUp') { camX += cy * step; camY += sy * step; draw(); } else if (k === 's' || e.key === 'ArrowDown') { camX -= cy * step; camY -= sy * step; draw(); } else if (k === 'a' || e.key === 'ArrowLeft') { camX -= sy * step; camY += cy * step; draw(); } else if (k === 'd' || e.key === 'ArrowRight') { camX += sy * step; camY -= cy * step; draw(); } else if (k === 'e') { camZ += step; draw(); } else if (k === 'q') { camZ -= step; draw(); } };
    resetBtn.onclick = () => { camYaw = 0.78; camPitch = 0.42; centerCam(); draw(); }; slider.oninput = draw;
    playBtn.onclick = () => { if (playTimer) { clearInterval(playTimer); playTimer = null; playBtn.textContent = 'Play'; return; } if (Number(slider.value) >= 100) slider.value = '0'; playBtn.textContent = 'Pause'; playTimer = setInterval(() => { const cur = Number(slider.value); if (cur >= 100) { clearInterval(playTimer); playTimer = null; playBtn.textContent = 'Play'; return; } const spd = Number(speedSel ? speedSel.value : 1) || 1, ptsAll = tracks.flatMap(t => t.pts), spanT = ptsAll.length ? Math.max(1, Math.max(...ptsAll.map(p => p[0])) - Math.min(...ptsAll.map(p => p[0]))) : 60; slider.value = String(Math.min(100, cur + Math.max(0.02, (0.06 * spd / spanT) * 100))); draw(); }, 60); };
    return { setScene(mId, ex, trks) { mapId = mId; exp = ex || 'V3'; tracks = Array.isArray(trks) ? trks : Array.of(); hoverIdx = -1; slider.value = '100'; centerCam(); loadWmo(); draw(); }, setView(y, p) { camYaw = y; camPitch = p; centerCam(); draw(); }, setHover(idx) { hoverIdx = idx; draw(); }, destroy() { if (playTimer) clearInterval(playTimer); } };
  }
  window.WoW3DSceneViewer = { mount };
})();