(function () {
  const MAP_NAMES = {0:'Eastern Kingdoms',1:'Kalimdor',530:'Outland',571:'Northrend',595:'StratholmeCOT',603:'Ulduar',631:'Icecrown Citadel',870:'Pandaria',1116:'Draenor',1220:'Broken Isles',1642:'Zandalar',1643:'Kul Tiras',2222:'Shadowlands',2444:'Dragon Isles',2552:'Khaz Algar'};
  const EXP_COLORS = {V1:'#e6cc80',V1_CLASSIC:'#f5e6b3',V2:'#1eff00',V2_CLASSIC:'#80ff66',V3:'#0070dd',V3_CLASSIC:'#66b3ff',V4:'#ff8000',V4_CLASSIC:'#ffb366',V5:'#00ff96',V5_CLASSIC:'#80ffca',V6:'#a335ee',V7:'#ff4040',V8:'#40c0ff',V9:'#c084fc',V10:'#f59e0b',V11:'#38bdf8',V12:'#f43f5e'};
  const imgCache = {}, metaCache = {};

  function ensureMeta(mapId, exp, onLoaded) {
    const k = exp + ':' + mapId;
    if (metaCache[k]) return metaCache[k];
    const projBounds = (window.WPP_MAP_PROJECTION && window.WPP_MAP_PROJECTION[mapId] && window.WPP_MAP_PROJECTION[mapId].bounds) || null;
    const rec = { bounds: projBounds, zones: [] };
    metaCache[k] = rec;
    fetch('/api/wowee-worldmap-meta?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(exp))
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d && d.ok && d.bounds) {
          rec.bounds = d.bounds;
          rec.zones = (d.zones || []).slice().sort((a, b) => a.area_name.localeCompare(b.area_name));
          if (typeof onLoaded === 'function') onLoaded(rec);
        }
      }).catch(() => {});
    return rec;
  }

  function getMapImg(mapId, exp, cb, areaName) {
    const expRaw = String(exp || 'V3');
    const expLow = expRaw.toLowerCase();
    const aKey = areaName || '', k = expLow + ':' + mapId + ':' + aKey;
    if (imgCache[k]) return imgCache[k];
    const rec = { img: null, ok: false }; imgCache[k] = rec;
    const urls = aKey
      ? ['/api/wowee-worldmap-img?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(expRaw) + '&area_name=' + encodeURIComponent(aKey)]
      : [
          '/static/maps/' + expLow + '/map_' + mapId + '.png',
          '/static/maps/v3/map_' + mapId + '.png',
          '/static/maps/' + expRaw + '/map_' + mapId + '.png',
          '/static/maps/map_' + mapId + '.png',
          '/api/wowee-worldmap-img?map_id=' + encodeURIComponent(mapId) + '&expansion=' + encodeURIComponent(expRaw),
        ];
    let i = 0; const im = new Image();
    im.onload = () => { rec.img = im; rec.ok = true; if (typeof cb === 'function') cb(); };
    im.onerror = () => { i++; if (i < urls.length) im.src = urls[i]; };
    im.src = urls[0]; return rec;
  }

  window.WppGoMapAssets = { MAP_NAMES, EXP_COLORS, ensureMeta, getMapImg };
})();


window.WPP_PROJECT_530 = window.WPP_PROJECT_530 || function projectMap530(go) {
  if (!go) return null;
  const m = Number(go.map_id ?? go.map ?? 0);
  const x = Number(go.x || 0);
  const y = Number(go.y || 0);
  if (m !== 530) return { effMap: m, vx: x, vy: y };
  if (y < -10000) {
    return { effMap: 1, vx: x * 0.85 + 9800, vy: y * 0.85 + 13800 };
  }
  if (x > 5500 && y < -4500) {
    return { effMap: 0, vx: x * 0.65 + 1200, vy: y * 0.85 + 1380 };
  }
  return { effMap: 530, vx: x, vy: y };
};
