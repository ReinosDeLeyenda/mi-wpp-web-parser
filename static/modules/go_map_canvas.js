(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);

  window.WppGoMapCanvas = {
    create(cv, hoverBar, callbacks) {
      const ctx = cv.getContext('2d');
      const { EXP_COLORS, ensureMeta, getMapImg } = window.WppGoMapAssets;
      let zoom = 1, panX = 0, panY = 0, dragging = false, lastMX = 0, lastMY = 0;
      let screenPts = [], lockedZone = null, hoverZone = null;
      let state = { selMap: 0, exp: 'V3', allGOs: [], filtered: [], selectedGuid: '', hoverGuid: '' };

      function getBounds() {
        if (lockedZone && lockedZone.bounds) return { bounds: lockedZone.bounds, isZoneView: true };
        const cleanExp = String(state.exp).replace('_CLASSIC', '');
        const wm = ensureMeta(state.selMap, cleanExp, () => { callbacks.onMetaReady && callbacks.onMetaReady(wm); draw(); });
        if (wm && wm.bounds) return { bounds: wm.bounds, isZoneView: false };
        const pts = state.allGOs.filter(g => g.map_id === state.selMap);
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const g of pts) { if (g.x < minX) minX = g.x; if (g.x > maxX) maxX = g.x; if (g.y < minY) minY = g.y; if (g.y > maxY) maxY = g.y; }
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
        const W = rect.width, H = rect.height; ctx.fillStyle = '#090d14'; ctx.fillRect(0, 0, W, H);
        const { bounds, isZoneView } = getBounds();
        const spanY = Math.max(1, bounds.maxY - bounds.minY), spanX = Math.max(1, bounds.maxX - bounds.minX);
        const sc = Math.min((W - 40) / spanY, (H - 40) / spanX) * zoom, cx = W / 2 + panX, cy = H / 2 + panY;
        const midY = (bounds.minY + bounds.maxY) / 2, midX = (bounds.minX + bounds.maxX) / 2;
        const toScreen = (wx, wy) => [cx - (wy - midY) * sc, cy - (wx - midX) * sc];
        const cleanExp = String(state.exp).replace('_CLASSIC', '');
        const wm = ensureMeta(state.selMap, cleanExp, () => { callbacks.onMetaReady && callbacks.onMetaReady(wm); draw(); });

        if (isZoneView && lockedZone) {
          const zImg = getMapImg(state.selMap, cleanExp, draw, lockedZone.area_name);
          if (zImg && zImg.ok && zImg.img) {
            const [zx0, zy0] = toScreen(bounds.maxX, bounds.maxY), [zx1, zy1] = toScreen(bounds.minX, bounds.minY);
            ctx.drawImage(zImg.img, zx0, zy0, zx1 - zx0, zy1 - zy0);
          }
        } else {
          const mapRec = getMapImg(state.selMap, cleanExp, draw, '');
          if (mapRec && mapRec.ok && mapRec.img) {
            const [x0, y0] = toScreen(bounds.maxX, bounds.maxY), [x1, y1] = toScreen(bounds.minX, bounds.minY);
            ctx.save(); ctx.globalAlpha = 0.88; ctx.drawImage(mapRec.img, x0, y0, x1 - x0, y1 - y0); ctx.restore();
          }
          if (wm && wm.zones && wm.zones.length) {
            for (const z of wm.zones) {
              const [zx0, zy0] = toScreen(z.bounds.maxX, z.bounds.maxY), [zx1, zy1] = toScreen(z.bounds.minX, z.bounds.minY);
              const isHovZ = hoverZone && hoverZone.area_id === z.area_id;
              ctx.save(); ctx.strokeStyle = isHovZ ? 'rgba(227,179,65,0.95)' : 'rgba(255,255,255,0.16)';
              ctx.lineWidth = isHovZ ? 2 : 1; ctx.strokeRect(zx0, zy0, zx1 - zx0, zy1 - zy0);
              if (isHovZ) { ctx.fillStyle = 'rgba(227,179,65,0.16)'; ctx.fillRect(zx0, zy0, zx1 - zx0, zy1 - zy0); }
              ctx.restore();
            }
          }
        }

        screenPts = [];
        for (const g of state.filtered) {
          if (isZoneView && (g.x < bounds.minX || g.x > bounds.maxX || g.y < bounds.minY || g.y > bounds.maxY)) continue;
          const [sx, sy] = toScreen(g.x, g.y); screenPts.push({ g, sx, sy });
          const isSel = g.guid === state.selectedGuid, isHov = g.guid === state.hoverGuid, baseCol = EXP_COLORS[g.expansion] || '#e3b341';
          ctx.beginPath(); ctx.arc(sx, sy, isSel ? 6 : (isHov ? 5 : 3.2), 0, Math.PI * 2);
          ctx.fillStyle = isSel ? '#ffffff' : (isHov ? '#58a6ff' : baseCol); ctx.fill();
          if (isSel || isHov) { ctx.lineWidth = 1.5; ctx.strokeStyle = '#0d1117'; ctx.stroke(); }
        }
      }

      function zoomToZone(z) {
        lockedZone = z || null; zoom = 1; panX = 0; panY = 0;
        if (callbacks.onZoneChange) callbacks.onZoneChange(lockedZone);
        draw();
      }
      function zoomToSubArea(sub) {
        if (!sub || !sub.bounds || !lockedZone) return;
        const rect = cv.getBoundingClientRect(), zb = lockedZone.bounds;
        const baseScale = Math.min((rect.width - 40) / Math.max(1, zb.maxY - zb.minY), (rect.height - 40) / Math.max(1, zb.maxX - zb.minX));
        const targetScale = Math.min((rect.width - 60) / Math.max(30, sub.bounds.maxY - sub.bounds.minY), (rect.height - 60) / Math.max(30, sub.bounds.maxX - sub.bounds.minX));
        zoom = Math.max(1.5, Math.min(150, targetScale / baseScale));
        const sc = baseScale * zoom;
        panX = (((sub.bounds.minY + sub.bounds.maxY) / 2) - ((zb.minY + zb.maxY) / 2)) * sc;
        panY = (((sub.bounds.minX + sub.bounds.maxX) / 2) - ((zb.minX + zb.maxX) / 2)) * sc;
        draw();
      }
      function focusPoint(gObj) {
        if (!gObj) return;
        const r = cv.getBoundingClientRect(), { bounds } = getBounds();
        const baseSc = Math.min((r.width - 40) / Math.max(1, bounds.maxY - bounds.minY), (r.height - 40) / Math.max(1, bounds.maxX - bounds.minX));
        zoom = Math.max(zoom, 18); const sc = baseSc * zoom;
        panX = (gObj.y - ((bounds.minY + bounds.maxY) / 2)) * sc; panY = (gObj.x - ((bounds.minX + bounds.maxX) / 2)) * sc;
        draw();
      }

      cv.onwheel = (e) => {
        e.preventDefault();
        const r = cv.getBoundingClientRect(), mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
        const nextZoom = Math.max(0.5, Math.min(150, zoom * (e.deltaY < 0 ? 1.25 : 0.8)));
        const ratio = nextZoom / zoom;
        panX = mx - (mx - panX) * ratio; panY = my - (my - panY) * ratio; zoom = nextZoom; draw();
      };
      cv.onmousedown = (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; cv.style.cursor = 'grabbing'; };
      window.addEventListener('mouseup', () => { dragging = false; cv.style.cursor = 'grab'; });
      cv.onmousemove = (e) => {
        if (dragging) { panX += e.clientX - lastMX; panY += e.clientY - lastMY; lastMX = e.clientX; lastMY = e.clientY; draw(); return; }
        const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
        let best = null, bd = 10;
        for (const p of screenPts) { const d = Math.hypot(p.sx - mx, p.sy - my); if (d < bd) { bd = d; best = p.g; } }
        state.hoverGuid = best ? best.guid : '';
        const wm = ensureMeta(state.selMap, String(state.exp).replace('_CLASSIC', ''), draw);
        hoverZone = null;
        if (!lockedZone && wm && wm.zones && wm.zones.length) {
          const { bounds } = getBounds(), sc = Math.min((r.width - 40) / Math.max(1, bounds.maxY - bounds.minY), (r.height - 40) / Math.max(1, bounds.maxX - bounds.minX)) * zoom;
          const wx = ((bounds.minX + bounds.maxX) / 2) - ((my - (r.height / 2 + panY)) / sc), wy = ((bounds.minY + bounds.maxY) / 2) - ((mx - (r.width / 2 + panX)) / sc);
          let bestArea = Infinity;
          for (const z of wm.zones) { if (wx >= z.bounds.minX && wx <= z.bounds.maxX && wy >= z.bounds.minY && wy <= z.bounds.maxY) { const area = (z.bounds.maxX - z.bounds.minX) * (z.bounds.maxY - z.bounds.minY); if (area < bestArea) { bestArea = area; hoverZone = z; } } }
        }
        cv.style.cursor = (best || hoverZone) ? 'pointer' : 'grab';
        hoverBar.textContent = best
          ? ('[' + (best.expansion || state.exp) + '] [' + best.entry + '] ' + (best.name || 'GameObject') + ' | Map ' + (best.map_id ?? best.map ?? state.mapId ?? 0) + ' | X:' + best.x + ' Y:' + best.y + ' Z:' + best.z + (hoverZone ? ' (' + hoverZone.area_name + ')' : ''))
          : (hoverZone ? ('Zona: ' + hoverZone.area_name + ' - Haz clic para ampliar esta zona') : (lockedZone ? ('Zona: ' + lockedZone.area_name) : _t('Rueda: Zoom - Arrastrar: Mover - Clic en zona: Ampliar')));
        draw();
      };
      cv.onclick = () => { if (state.hoverGuid && callbacks.onSelectGuid) callbacks.onSelectGuid(state.hoverGuid); else if (!lockedZone && hoverZone) zoomToZone(hoverZone); };

      return { setState(patch) { Object.assign(state, patch); draw(); }, resetView() { zoomToZone(null); }, zoomToZone, zoomToSubArea, focusPoint, getLockedZone: () => lockedZone };
    }
  };
})();
