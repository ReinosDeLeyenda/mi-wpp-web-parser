(function initGossipViewer() {
  const TAXI_DB = {
  2:{n:"Stormwind",m:0,x:-8835.8,y:490.1},4:{n:"Sentinel Hill",m:0,x:-10628,y:1037.3},5:{n:"Lakeshire",m:0,x:-9435.2,y:-2234.9},
  6:{n:"Ironforge",m:0,x:-4821.1,y:-1152.4},7:{n:"Menethil Harbor",m:0,x:-3793.2,y:-782.1},8:{n:"Thelsamar",m:0,x:-5424.9,y:-2929.9},
  11:{n:"Undercity",m:0,x:1565.9,y:271.9},12:{n:"Darkshire",m:0,x:-10513.8,y:-1258.8},13:{n:"Tarren Mill",m:0,x:-315.4,y:-812.6},
  14:{n:"Southshore",m:0,x:-715.2,y:-512.1},16:{n:"Refuge Pointe",m:0,x:-1240,y:-2513.9},17:{n:"Hammerfall",m:0,x:-937.4,y:-3538.9},
  18:{n:"Booty Bay",m:0,x:-14477.9,y:464.1},19:{n:"Booty Bay (A)",m:0,x:-14477.9,y:464.1},20:{n:"Grom'gol",m:0,x:-12436.7,y:210.1},
  21:{n:"Kargath",m:0,x:-6622.5,y:-3896.8},22:{n:"Thunder Bluff",m:1,x:-1196.2,y:29.1},23:{n:"Orgrimmar",m:1,x:1676.2,y:-4315.3},
  25:{n:"Crossroads",m:1,x:-441.1,y:-2596},26:{n:"Auberdine",m:1,x:6343.2,y:561.7},27:{n:"Rut'theran",m:1,x:8640.6,y:841.1},
  28:{n:"Astranaar",m:1,x:2827.5,y:-287.6},29:{n:"Sun Rock Retreat",m:1,x:929.9,y:904.6},30:{n:"Freewind Post",m:1,x:-5463.7,y:-2462.6},
  31:{n:"Thalanaar",m:1,x:-4490.2,y:-778.1},32:{n:"Theramore",m:1,x:-3828.9,y:-4517.2},33:{n:"Stonard",m:0,x:-10457.5,y:-3263.5},
  37:{n:"Nijel's Point",m:1,x:135.4,y:1283.1},38:{n:"Shadowprey",m:1,x:-1606.8,y:3117.1},39:{n:"Gadgetzan",m:1,x:-7224.8,y:-3738.2},
  40:{n:"Gadgetzan (H)",m:1,x:-7224.8,y:-3738.2},41:{n:"Feathermoon",m:1,x:-4370.5,y:3340},42:{n:"Camp Mojache",m:1,x:-4398.9,y:259.6},
  43:{n:"Aerie Peak",m:0,x:282.1,y:-2001.3},44:{n:"Valormok",m:1,x:3626.3,y:-4418.4},45:{n:"Nethergarde",m:0,x:-11110.2,y:-3437.4},
  48:{n:"Bloodvenom Post",m:1,x:5104.2,y:-362.5},49:{n:"Moonglade",m:1,x:7452.9,y:-2492.4},52:{n:"Everlook",m:1,x:6800.4,y:-4742.6},
  53:{n:"Everlook (H)",m:1,x:6800.4,y:-4742.6},55:{n:"Brackenwall",m:1,x:-3152.9,y:-2877.8},58:{n:"Zoram'gar",m:1,x:3361.9,y:1002.1},
  61:{n:"Splintertree",m:1,x:2319.9,y:-2540.3},65:{n:"Talonbranch",m:1,x:6206.3,y:-1948.9},66:{n:"Chillwind Camp",m:0,x:928.2,y:-1429.9},
  67:{n:"Light's Hope",m:0,x:2269.8,y:-5345.4},68:{n:"Light's Hope (H)",m:0,x:2269.8,y:-5345.4},70:{n:"Flame Crest",m:0,x:-7508.2,y:-2183.1},
  71:{n:"Morgan's Vigil",m:0,x:-8365.1,y:-2737.4},72:{n:"Cenarion Hold",m:1,x:-6758.5,y:775.6},74:{n:"Thorium Point",m:0,x:-6559.1,y:-1169.3},
  76:{n:"Revantusk",m:0,x:-606.8,y:-4576.1},77:{n:"Camp Taurajo",m:1,x:-2374.1,y:-1883.8},79:{n:"Marshal's Refuge",m:1,x:-6110.9,y:-1140.4},
  80:{n:"Ratchet",m:1,x:-897.8,y:-3770.1},99:{n:"Thrallmar",m:530,x:263.4,y:2617.3},100:{n:"Honor Hold",m:530,x:-640.5,y:2746.1},
  101:{n:"Temple of Telhamat",m:530,x:196.7,y:4325.6},102:{n:"Falcon Watch",m:530,x:-592.3,y:4078.1},117:{n:"Telredor",m:530,x:212.1,y:6164.1},
  118:{n:"Zabra'jin",m:530,x:199.1,y:7854.1},119:{n:"Telaar",m:530,x:-2718.6,y:7301.2},120:{n:"Garadar",m:530,x:-1253.7,y:7144.3},
  121:{n:"Allerian Stronghold",m:530,x:-2978.1,y:4032.3},122:{n:"Area 52",m:530,x:3046.9,y:3687.2},123:{n:"Shadowmoon Village",m:530,x:-3031.2,y:2566.1},
  124:{n:"Wildhammer Stronghold",m:530,x:-4003.9,y:2178.4},125:{n:"Sylvanaar",m:530,x:1961.1,y:6887.2},126:{n:"Thunderlord",m:530,x:2368.1,y:5995.1},
  127:{n:"Stonebreaker Hold",m:530,x:-2589.1,y:4416.2},128:{n:"Shattrath",m:530,x:-1827.1,y:5312.4},129:{n:"Dark Portal (A)",m:530,x:-248.1,y:958.2},
  130:{n:"Dark Portal (H)",m:530,x:-177.2,y:1028.1},139:{n:"The Stormspire",m:530,x:4148.1,y:2979.2},140:{n:"Altar of Sha'tar",m:530,x:-3084.2,y:872.1},
  141:{n:"Spinebreaker Ridge",m:530,x:-1312.1,y:2667.2},149:{n:"Shattered Sun Staging",m:530,x:12807.1,y:-6916.2},150:{n:"Cosmowrench",m:530,x:2515.1,y:1906.2},
  151:{n:"Swamprat Post",m:530,x:-78.1,y:5556.2},156:{n:"Toshley's Station",m:530,x:1901.1,y:5569.2},159:{n:"Sanctum of the Stars",m:530,x:-4091.1,y:1091.2},
  160:{n:"Evergrove",m:530,x:2898.1,y:5990.2},163:{n:"Mok'Nathal Village",m:530,x:2033.1,y:4767.2},164:{n:"Orebor Harborage",m:530,x:1029.1,y:7378.2},165:{n:"Silvermoon City",m:530,x:9374.1,y:-7166.2},166:{n:"Tranquillien",m:530,x:7555.1,y:-6887.2},167:{n:"The Exodar",m:530,x:-4052.1,y:-11787.2},168:{n:"Blood Watch",m:530,x:-2098.1,y:-11859.2},
  179:{n:"Mudsprocket",m:1,x:-4588.1,y:-3176.2},183:{n:"Valgarde Port",m:571,x:589.1,y:-5097.2},184:{n:"Fort Wildervar",m:571,x:1738.1,y:-4366.2},
  185:{n:"Westguard Keep",m:571,x:920.1,y:-3239.2},190:{n:"New Agamand",m:571,x:527.1,y:-4576.2},191:{n:"Vengeance Landing",m:571,x:1933.1,y:-6165.2},
  192:{n:"Camp Winterhoof",m:571,x:2368.1,y:-4674.2},195:{n:"Rebel Camp",m:0,x:-11328.1,y:-203.2},213:{n:"Emerald Sanctuary",m:1,x:3995.1,y:-1292.2},
  226:{n:"Transitus Shield",m:571,x:3566.1,y:6646.2},244:{n:"Wintergarde Keep",m:571,x:3678.1,y:-676.2},245:{n:"Valiance Keep",m:571,x:2274.1,y:5141.2},
  246:{n:"Fizzcrank Airstrip",m:571,x:4148.1,y:5307.2},247:{n:"Stars' Rest",m:571,x:3557.1,y:2033.2},248:{n:"Apothecary Camp",m:571,x:1765.1,y:-3404.2},
  249:{n:"Camp Oneqwah",m:571,x:3832.1,y:-4531.2},250:{n:"Conquest Hold",m:571,x:3255.1,y:-2241.2},251:{n:"Fordragon Hold",m:571,x:4705.1,y:182.2},
  252:{n:"Wyrmrest Temple",m:571,x:3521.1,y:272.2},253:{n:"Amberpine Lodge",m:571,x:3433.1,y:-2846.2},254:{n:"Venomspite",m:571,x:3421.1,y:-1178.2},
  255:{n:"Westfall Brigade",m:571,x:4653.1,y:-4229.2},256:{n:"Agmar's Hammer",m:571,x:3761.1,y:1572.2},257:{n:"Warsong Hold",m:571,x:2840.1,y:6176.2},
  258:{n:"Taunka'le Village",m:571,x:3451.1,y:4135.2},259:{n:"Bor'gorok Outpost",m:571,x:4480.1,y:5693.2},260:{n:"Kor'koron Vanguard",m:571,x:4565.1,y:621.2},
  289:{n:"Amber Ledge",m:571,x:3541.1,y:6155.2},294:{n:"Moa'ki",m:571,x:2678.1,y:511.2},295:{n:"Kamagua",m:571,x:-117.1,y:-3471.2},
  296:{n:"Unu'pe",m:571,x:2438.1,y:4519.2},303:{n:"Valiance Landing",m:571,x:5106.1,y:2186.2},304:{n:"Argent Stand",m:571,x:5466.1,y:-2637.2},
  305:{n:"Ebon Watch",m:571,x:4847.1,y:-1788.2},306:{n:"Light's Breach",m:571,x:4899.1,y:-2315.2},307:{n:"Zim'Torga",m:571,x:5771.1,y:-3628.2},
  308:{n:"River's Heart",m:571,x:5603.1,y:4769.2},309:{n:"Nesingwary Base",m:571,x:5571.1,y:5742.2},310:{n:"Dalaran",m:571,x:5813.1,y:448.2},
  315:{n:"Acherus",m:0,x:2349.1,y:-5696.2},320:{n:"K3",m:571,x:6121.1,y:-1066.2},321:{n:"Frosthold",m:571,x:6646.1,y:-292.2},
  322:{n:"Dun Nifflelem",m:571,x:6728.1,y:-3401.2},323:{n:"Grom'arsh",m:571,x:6818.1,y:-1691.2},324:{n:"Camp Tunka'lo",m:571,x:7273.1,y:-2411.2},
  325:{n:"Death's Rise",m:571,x:7683.1,y:3592.2},326:{n:"Ulduar",m:571,x:8838.1,y:-1311.2},327:{n:"Bouldercrag's Refuge",m:571,x:7666.1,y:-461.2},
  331:{n:"Gundrak",m:571,x:6721.1,y:-4438.2},332:{n:"Warsong Camp",m:571,x:5106.1,y:3446.2},333:{n:"Shadow Vault",m:571,x:7473.1,y:2992.2},
  334:{n:"Argent Vanguard",m:571,x:6188.1,y:438.2},335:{n:"Crusaders' Pinnacle",m:571,x:6863.1,y:448.2},340:{n:"Argent Tournament",m:571,x:8418.1,y:738.2},
  383:{n:"Thondroril River",m:0,x:2268.1,y:-3325.2}
};
  const _t = s => (typeof translate === 'function' ? translate(s) : s);
  const ICON_MAP = {
    '0': '💬', '1': '💰', '2': '✈️', '3': '⚒️', '4': 'BIND',
    '5': '🪦', '6': '🏦', '7': '🛡️', '8': 'TABARD', '9': '⚔️', '10': '•'
  };

  function formatWowGreeting(raw) {
    const safe = String(raw || _t('(Sin texto de saludo indexado en este paquete)'))
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return safe
      .replace(/\$B/gi, '<br>')
      .replace(/\$N/gi, '<span style="color:#1b4f72;font-weight:bold;">&lt;Player&gt;</span>')
      .replace(/\$C/gi, '<span style="color:#1b4f72;font-weight:bold;">&lt;Class&gt;</span>')
      .replace(/\$R/gi, '<span style="color:#1b4f72;font-weight:bold;">&lt;Race&gt;</span>');
  }

  function injectGossipButton() {
    const card = document.getElementById('wpp-capture-summary-card');
    if (!card) return;
    const topRow = card.firstElementChild;
    if (!topRow) return;
    let btn = document.getElementById('btn-open-gossip-modal');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'btn-open-gossip-modal'; btn.className = 'secondary';
      btn.onclick = () => { if (!btn.disabled) openGossipModal(); };
      topRow.appendChild(btn);
    }
    const gCount = parseInt(card.dataset.gossipCount || '0', 10);
    const hasGossip = card.dataset.loaded === '1' && gCount > 0;
    btn.disabled = !hasGossip;
    btn.title = hasGossip ? '' : _t('No hay paquetes SMSG_GOSSIP_MESSAGE en esta captura.');
    btn.textContent = hasGossip ? `${_t('Gossip Browser')} (${gCount})` : _t('Gossip Browser');
    btn.style.cssText = hasGossip
      ? 'padding:3px 10px;font-size:11.5px;border-color:#d29922;color:#e3b341;font-weight:bold;cursor:pointer;'
      : 'padding:3px 10px;font-size:11.5px;border-color:#30363d;color:#6e7681;opacity:0.45;cursor:not-allowed;';
  }

  function renderGeoTaxi(host, curMenu, opt, onBack) {
    const curN = Number(opt.outcome.current_node || 0);
    const nodes = (opt.outcome.unlocked_nodes || []).map(Number);
    const allNodes = curN && !nodes.includes(curN) ? [curN, ...nodes] : nodes;
    const PROJS = window.WPP_MAP_PROJECTION || {};
    const MAP_NAMES = {
      1: (PROJS[1]?.name || 'Kalimdor'),
      0: (PROJS[0]?.name || 'Eastern Kingdoms'),
      530: (PROJS[530]?.name || 'Outland'),
      571: (PROJS[571]?.name || 'Northrend')
    };
    const getProjectedInfo = (info, nid) => {
      if (!info) return null;
      const m = Number(info.map);
      if (m === 530 && Number(info.y) < -10000) {
        return { ...info, effMap: 1, vx: Number(info.x) * 0.85 + 9800, vy: Number(info.y) * 0.85 + 13800 };
      }
      if (m === 530 && Number(info.x) > 5500 && Number(info.y) < -4500) {
        return { ...info, effMap: 0, vx: Number(info.x) * 0.65 + 1200, vy: Number(info.y) * 0.85 + 1380 };
      }
      return { ...info, effMap: m, vx: info.x, vy: info.y };
    };
    host.innerHTML = `<div style="width:100%;max-width:760px;background:#161b22;border:2px solid #7c5222;border-radius:10px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.85);"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><strong id="gsp-taxi-title">Flight Map · NPC ${curMenu.npc_entry} · Node #${curN}</strong><div style="display:flex;gap:6px;align-items:center;"><select id="gsp-taxi-map-sel" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:3px 8px;font-size:12px;"><option value="1">Kalimdor (Map 1)</option><option value="0">Eastern Kingdoms (Map 0)</option><option value="530">Outland (Map 530)</option><option value="571">Northrend (Map 571)</option></select><button type="button" id="gsp-back-menu" class="secondary" style="padding:3px 10px;font-size:11.5px;">Back to Gossip</button></div></div><div style="padding:12px;display:flex;flex-direction:column;gap:8px;"><canvas id="gsp-taxi-canvas" width="720" height="420" style="width:100%;height:420px;background:#0a111a;border:1px solid #30363d;border-radius:8px;cursor:crosshair;"></canvas><div id="gsp-taxi-hover" style="font-family:monospace;font-size:12px;color:#8b949e;">Hover over any flight point to see its real WoW zone name and coordinates.</div><div id="gsp-taxi-chips" style="display:flex;gap:5px;flex-wrap:wrap;max-height:95px;overflow-y:auto;"></div></div><div style="background:#0d1117;padding:6px 12px;font-size:11px;color:#8b949e;font-family:monospace;">SMSG_SHOW_TAXI_NODES · Pkt #${opt.outcome.pkt}</div></div>`;
    host.querySelector('#gsp-back-menu').onclick = onBack;
    const db = Object.fromEntries(Object.entries(TAXI_DB).map(([k, v]) => [k, getProjectedInfo({ name: v.n, map: v.m, x: v.x, y: v.y }, Number(k))]));
    const curInfo = db[String(curN)], mapSel = host.querySelector('#gsp-taxi-map-sel'), titleEl = host.querySelector('#gsp-taxi-title'), chipsEl = host.querySelector('#gsp-taxi-chips'), cvs = host.querySelector('#gsp-taxi-canvas'), hoverEl = host.querySelector('#gsp-taxi-hover');
    if (curInfo && String(curInfo.effMap) in MAP_NAMES) mapSel.value = String(curInfo.effMap);
    else { const counts = {0:0,1:0,530:0,571:0}; allNodes.forEach(n => { const inf = db[String(n)]; if (inf && inf.effMap in counts) counts[inf.effMap]++; }); mapSel.value = Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][0]; }
    if (curInfo) titleEl.textContent = `Flight Map · ${curInfo.name} (#${curN}) · ${allNodes.length} unlocked`;
    const titleStr = (typeof selectedFileName !== 'undefined' && selectedFileName) ? String(selectedFileName) : (document.getElementById('selected-file-title')?.textContent || '');
    const expMatch = titleStr.match(/\b(V(?:1[0-2]|[1-9]))\b/i);
    const wowVerMatch = titleStr.match(/\bwow_([1-5])_/i);
    const curExp = expMatch ? expMatch[1].toUpperCase() : (wowVerMatch ? `V${wowVerMatch[1]}` : 'V3');
    const imgCache = {};
    const woweeMetaCache = {};
    function ensureWoweeMeta(mapId, onReady) {
      const mk = `${curExp || 'V3'}:${mapId}`;
      if (woweeMetaCache[mk]) return woweeMetaCache[mk];
      const entry = { loaded: false, bounds: null, nodes: null };
      woweeMetaCache[mk] = entry;
      fetch(`/api/wowee-worldmap-meta?map_id=${encodeURIComponent(mapId)}&expansion=${encodeURIComponent(curExp || 'V3')}`)
        .then(r => r.ok ? r.json() : null)
        .then(d => {
          entry.loaded = true;
          if (d && d.ok) {
            entry.bounds = d.bounds;
            entry.nodes = d.nodes;
            if (d.nodes) {
              Object.entries(d.nodes).forEach(([nid, info]) => {
                db[nid] = getProjectedInfo({ name: info.n, map: info.m, x: info.x, y: info.y }, Number(nid));
              });
            }
            onReady();
          }
        }).catch(() => { entry.loaded = true; });
      return entry;
    }

    function getMapImg(mapId, onReady) {
      const cacheKey = `${curExp}:${mapId}`;
      if (imgCache[cacheKey]) return imgCache[cacheKey];
      const rec = { img: null, ok: false }; imgCache[cacheKey] = rec;
      const prefixes = curExp ? [`/static/maps/${curExp}/map_${mapId}`, `/static/maps/map_${mapId}`] : [`/static/maps/map_${mapId}`];
      const candidates = [`/api/wowee-worldmap-img?map_id=${encodeURIComponent(mapId)}&expansion=${encodeURIComponent(curExp || 'V3')}`];
      for (const p of prefixes) for (const e of ['png', 'jpg', 'jpeg', 'webp']) candidates.push(`${p}.${e}`);
      let ci = 0; const im = new Image();
      im.onload = () => { rec.img = im; rec.ok = true; onReady(); };
      im.onerror = () => { ci++; if (ci < candidates.length) im.src = candidates[ci]; };
      im.src = candidates[0]; return rec;
    }
    let plotted = [];
    function drawGeoMap(hoverId = -1) {
      const selMap = Number(mapSel.value), ctx = cvs.getContext('2d'), W = cvs.width, H = cvs.height;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a111a'; ctx.fillRect(0, 0, W, H);
      const FALLBACK_PROJS = {
        0: { aspect: 1.606, bounds: { maxX: 11738.0, minX: -15722.0, maxY: 25042.0, minY: -23834.0 } },
        1: { aspect: 1.606, bounds: { maxX: 14440.0, minX: -13920.0, maxY: 18020.0, minY: -20950.0 } },
        530: { aspect: 1.606, bounds: { maxX: 6794.0, minX: -7018.0, maxY: 13012.0, minY: -4808.0 } },
        571: { aspect: 1.606, bounds: { maxX: 10870.0, minX: -1615.0, maxY: 8058.0, minY: -9190.0 } }
      };
      const wMeta = ensureWoweeMeta(selMap, () => drawGeoMap(hoverId));
      if (selMap !== 530) ensureWoweeMeta(530, () => drawGeoMap(hoverId));
      const proj = (wMeta && wMeta.bounds) ? { aspect: 1.5, bounds: wMeta.bounds } : ((window.WPP_MAP_PROJECTION && window.WPP_MAP_PROJECTION[selMap]) || FALLBACK_PROJS[selMap]);
      const b = proj.bounds;
      const mRec = getMapImg(selMap, () => drawGeoMap(hoverId));
      const asp = (mRec && mRec.ok && mRec.img && mRec.img.naturalHeight) ? (mRec.img.naturalWidth / mRec.img.naturalHeight) : (proj.aspect || 1.5);
      let rw = W - 16, rh = rw / asp; if (rh > H - 16) { rh = H - 16; rw = rh * asp; }
      const rx = (W - rw) / 2, ry = (H - rh) / 2;
      if (mRec && mRec.ok && mRec.img) {
        ctx.drawImage(mRec.img, rx, ry, rw, rh); ctx.fillStyle = 'rgba(10, 17, 26, 0.20)'; ctx.fillRect(rx, ry, rw, rh);
      } else {
        ctx.strokeStyle = '#131d2b'; ctx.lineWidth = 1;
        for (let gx = 40; gx < W; gx += 45) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
        for (let gy = 40; gy < H; gy += 45) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
        ctx.fillStyle = 'rgba(139,148,158,0.16)'; ctx.font = 'bold 28px Georgia, serif'; ctx.fillText(MAP_NAMES[selMap] || `Map ${selMap}`, 18, 36);
      }
      const toScr = (wx, wy) => ({ px: rx + ((b.maxY - wy) / (b.maxY - b.minY)) * rw, py: ry + ((b.maxX - wx) / (b.maxX - b.minX)) * rh });
      const continentNodes = allNodes.filter(nid => { const info = db[String(nid)]; return info && Number(info.effMap) === selMap; });
      chipsEl.innerHTML = continentNodes.map(nid => { const info = db[String(nid)]; const lbl = info ? `#${nid} ${info.name}` : `#${nid}`; return `<span style="padding:2px 8px;border-radius:12px;font-family:monospace;font-size:11px;${nid === curN ? 'background:#3d2e00;color:#ffd100;border:1px solid #ffd100;font-weight:bold;' : 'background:#1c2128;color:#79c0ff;border:1px solid #30363d;'}">${lbl}</span>`; }).join('') || `<span style="color:#8b949e;font-size:11.5px;">No unlocked flight points on ${MAP_NAMES[selMap] || 'this map'}.</span>`;
      const mapPts = continentNodes.map(nid => { const info = db[String(nid)]; const s = toScr(info.vx, info.vy); return { nid, info, px: s.px, py: s.py }; });
      plotted = mapPts;
      const hub = mapPts.find(p => p.nid === curN);
      if (hub) { ctx.strokeStyle = 'rgba(255,220,40,0.78)'; ctx.lineWidth = 1.8; ctx.shadowColor = '#000'; ctx.shadowBlur = 4; for (const p of mapPts) { if (p.nid !== curN) { ctx.beginPath(); ctx.moveTo(hub.px, hub.py); ctx.lineTo(p.px, p.py); ctx.stroke(); } } }
      for (const p of mapPts) {
        const isCur = p.nid === curN, isHov = p.nid === hoverId;
        ctx.fillStyle = isCur ? '#ffd100' : isHov ? '#3fb950' : '#58a6ff';
        ctx.beginPath(); ctx.arc(p.px, p.py, isCur ? 7 : isHov ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0d1117'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.shadowColor = '#000'; ctx.shadowBlur = 4; ctx.fillStyle = isCur ? '#ffd100' : isHov ? '#ffffff' : '#f0f6fc'; ctx.font = isCur || isHov ? 'bold 11px sans-serif' : '10px sans-serif';
        ctx.fillText(p.info.name.split(',')[0], p.px + 7, p.py + 3);
      }
      ctx.shadowBlur = 0;
    }
    cvs.onmousemove = e => {
      const rect = cvs.getBoundingClientRect(), mx = (e.clientX - rect.left) * (cvs.width / rect.width), my = (e.clientY - rect.top) * (cvs.height / rect.height);
      let best = null, bestD = 14;
      for (const p of plotted) { const d = Math.hypot(p.px - mx, p.py - my); if (d < bestD) { bestD = d; best = p; } }
      drawGeoMap(best ? best.nid : -1);
      if (best) hoverEl.textContent = `Node #${best.nid}: ${best.info.name} · Map ${best.info.map} (X: ${best.info.x}, Y: ${best.info.y})`;
    };
    mapSel.onchange = () => drawGeoMap(-1);
    drawGeoMap(-1);
  }

  async function openGossipModal() {
    if (typeof selectedFileId === 'undefined' || !selectedFileId) return;
    let modal = document.getElementById('wpp-gossip-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'wpp-gossip-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100005;align-items:center;justify-content:center;padding:18px;';
      modal.onclick = e => { if (e.target === modal) modal.style.display = 'none'; };
      document.body.appendChild(modal);
    }
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1120px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);display:flex;flex-direction:column;gap:12px;max-height:92vh;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#e3b341;">${_t('Gossip Browser')}</h3><button type="button" id="gsp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div id="gsp-status" style="color:#8b949e;font-size:13px;">${_t('Buscando diálogos Gossip en la captura...')}</div>`;
    modal.style.display = 'flex';
    modal.querySelector('#gsp-close-btn').onclick = () => { modal.style.display = 'none'; };
    try {
      const res = await fetch(`/api/capture-gossip?file_id=${encodeURIComponent(selectedFileId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error');
      const menus = data.menus || [];
      if (!menus.length) { modal.querySelector('#gsp-status').textContent = _t('No se encontraron paquetes SMSG_GOSSIP_MESSAGE en esta captura.'); return; }
      const getMenuRoles = m => {
          const roles = new Set();
          if ((m.quests || []).length) roles.add('quest');
          for (const o of (m.options || [])) {
            const ic = String(o.icon ?? ''), ot = o.outcome?.type || '';
            if (ic === '1' || ot === 'vendor') roles.add('vendor');
            if (ic === '2' || ot === 'taxi') roles.add('taxi');
            if (ic === '3' || ot === 'trainer') roles.add('trainer');
            if (['4', '5', '6', '7', '8', '9'].includes(ic)) roles.add('service');
          }
          if (!roles.size) roles.add('gossip');
          return roles;
        };
        const enriched = menus.map((m, origIdx) => ({ ...m, _origIdx: origIdx, _roles: getMenuRoles(m) }));
        const cntRole = r => r === 'all' ? enriched.length : enriched.filter(m => m._roles.has(r)).length;
        const roleOpts = [
          ['all', `Todos (${cntRole('all')})`],
          ['quest', `Quest Giver (${cntRole('quest')})`],
          ['vendor', `Vendor / Shop (${cntRole('vendor')})`],
          ['taxi', `Taxi / Flight Master (${cntRole('taxi')})`],
          ['trainer', `Trainer (${cntRole('trainer')})`],
          ['service', `Innkeeper / Bank / Battle (${cntRole('service')})`],
          ['gossip', `Gossip Only (${cntRole('gossip')})`]
        ].map(([v, lbl]) => `<option value="${v}">${lbl}</option>`).join('');

        const box = modal.firstElementChild;
        box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;"><h3 style="margin:0;font-size:17px;color:#e3b341;">${_t('Gossip Browser')} (${menus.length})</h3><div style="display:flex;gap:8px;"><button type="button" id="gsp-copy-sql" class="secondary" style="padding:4px 11px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">${_t('Copiar SQL')}</button><button type="button" id="gsp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;"><select id="gsp-role-filter" style="background:#0d1117;color:#e3b341;border:1px solid #30363d;border-radius:6px;padding:6px 9px;font-size:12.5px;font-weight:600;">${roleOpts}</select><select id="gsp-menu-select" style="flex:1;min-width:240px;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 9px;font-size:12.5px;"></select></div><div id="gsp-parchment-host" style="overflow-y:auto;display:flex;justify-content:center;padding:8px 0;"></div>`;
        box.querySelector('#gsp-close-btn').onclick = () => { modal.style.display = 'none'; };
        const roleSel = box.querySelector('#gsp-role-filter'), sel = box.querySelector('#gsp-menu-select'), host = box.querySelector('#gsp-parchment-host');
        function rebuildMenuOptions() {
          const rf = roleSel.value;
          const filtered = rf === 'all' ? enriched : enriched.filter(m => m._roles.has(rf));
          sel.innerHTML = filtered.length
            ? filtered.map(m => {
                const tags = [...m._roles].filter(r => r !== 'gossip').map(r => r.toUpperCase()).join('/');
                return `<option value="${m._origIdx}">#${m._origIdx + 1} · NPC ${m.npc_entry}${tags ? ` [${tags}]` : ''} · Menu ${m.menu_id} · TextID ${m.text_id}${m.seen_count > 1 ? ` (x${m.seen_count})` : ''} (Pkt #${m.pkt})</option>`;
              }).join('')
            : '<option value="-1">Sin resultados para este filtro</option>';
          if (filtered.length) renderMenu(filtered[0]._origIdx);
          else host.innerHTML = `<div style="color:#8b949e;padding:24px;">No hay NPCs de tipo "${roleSel.options[roleSel.selectedIndex].text}" en esta captura.</div>`;
        }
        roleSel.onchange = rebuildMenuOptions;
        const fmtMoney = c => { const v = Number(c || 0); if (!v) return 'Free'; const g = Math.floor(v / 10000), s = Math.floor((v % 10000) / 100), cp = v % 100; return [g ? `${g}g` : '', s ? `${s}s` : '', cp ? `${cp}c` : ''].filter(Boolean).join(' '); };
                      const getWhPrefix = () => {
          const t = (typeof selectedFileName !== 'undefined' && selectedFileName) ? String(selectedFileName) : (document.getElementById('selected-file-title')?.textContent || '');
          const m = t.match(/\b(V(?:1[0-2]|[1-9]))\b/i);
          const e = m ? m[1].toUpperCase() : '';
          return ({ V1: '/classic', V2: '/tbc', V3: '/wotlk', V4: '/cata', V5: '/mop-classic' })[e] || '';
        };
        const Q_COLORS = ['#9d9d9d', '#ffffff', '#1eff00', '#0070dd', '#a335ee', '#ff8000', '#e6cc80', '#00ccff'];
        const nameCache = { item: {}, spell: {}, npc: {}, quest: {} };
        async function hydrateGossipNames(menuObj) {
          const items = new Set(), spells = new Set(), npcs = new Set(), quests = new Set();
          if (menuObj.npc_entry && Number(menuObj.npc_entry) > 0) npcs.add(Number(menuObj.npc_entry));
          for (const q of (menuObj.quests || [])) if (q.quest_id) quests.add(Number(q.quest_id));
          for (const o of (menuObj.options || [])) {
            if (o.outcome?.type === 'vendor') for (const it of (o.outcome.items || [])) items.add(Number(it.item_id));
            if (o.outcome?.type === 'trainer') for (const sp of (o.outcome.spells || [])) spells.add(Number(sp.spell_id));
          }
          const req = {
            items: [...items].filter(id => !nameCache.item[id]),
            spells: [...spells].filter(id => !nameCache.spell[id]),
            npcs: [...npcs].filter(id => !nameCache.npc[id]),
            quests: [...quests].filter(id => !nameCache.quest[id])
          };
          const applyCached = () => {
            box.querySelectorAll('[data-resolve-kind]').forEach(el => {
              const k = el.dataset.resolveKind, id = el.dataset.resolveId, info = nameCache[k]?.[id];
              if (info?.name) {
                el.textContent = info.name;
                if (k === 'item' && Q_COLORS[info.quality]) el.style.color = Q_COLORS[info.quality];
              }
            });
          };
          applyCached();
          if (!req.items.length && !req.spells.length && !req.npcs.length && !req.quests.length) return;
          try {
            const qs = new URLSearchParams({
              file_id: String(selectedFileId || ''),
              items: req.items.join(','),
              spells: req.spells.join(','),
              npcs: req.npcs.join(','),
              quests: req.quests.join(',')
            });
            const r = await fetch(`/api/resolve-names?${qs.toString()}`);
            if (!r.ok) return;
            const d = await r.json();
            for (const k of ['item', 'spell', 'npc', 'quest']) Object.assign(nameCache[k], d.names?.[k] || {});
            box.querySelectorAll('[data-resolve-kind]').forEach(el => {
              const k = el.dataset.resolveKind, id = el.dataset.resolveId, info = nameCache[k]?.[id];
              if (info?.name) {
                el.textContent = info.name;
                if (k === 'item' && Q_COLORS[info.quality]) el.style.color = Q_COLORS[info.quality];
              }
            });
          } catch (_) {}
        }
        let curMenu = menus[0];
      function renderMenu(idx) {
        curMenu = menus[idx] || menus[0];
        const titleS = (typeof selectedFileName !== 'undefined' && selectedFileName) ? String(selectedFileName) : '';
        const expM = titleS.match(/\b(V(?:1[0-2]|[1-9]))\b/i) || titleS.match(/\bwow_([1-5])_/i);
        const expTag = expM ? (expM[1].toUpperCase().startsWith('V') ? expM[1].toUpperCase() : `V${expM[1]}`) : 'V3';
        const portraitCardHtml = (curMenu && curMenu.display_id)
          ? `<div id="gsp-npc-portrait-box" style="width:300px;flex-shrink:0;background:linear-gradient(180deg,#1c2128 0%,#0d1117 100%);border:3px solid #7c5222;border-radius:10px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px;box-shadow:0 12px 32px rgba(0,0,0,0.85);"><img src="/api/wowee-npc-portrait?display_id=${encodeURIComponent(curMenu.display_id)}&expansion=${encodeURIComponent(expTag)}" alt="NPC Portrait" onerror="document.getElementById('gsp-npc-portrait-box').style.display='none'" style="width:276px;height:290px;border-radius:8px;border:1px solid #c9973e;background:#090d13;object-fit:contain;"><div style="font-family:monospace;font-size:11px;color:#d6b87c;text-align:center;">DisplayID #${curMenu.display_id}</div></div>`
          : '';
        const qHtml = (curMenu.quests || []).map(q => `<div style="display:flex;align-items:center;gap:7px;padding:4px 6px;border-radius:4px;color:#4a2500;font-weight:600;"><span style="color:#b8860b;font-weight:900;font-size:15px;">!</span><span>${q.title || ('Quest #' + q.quest_id)}</span><span style="margin-left:auto;font-size:11px;opacity:0.65;">[${q.quest_id}]</span></div>`).join('');
        const oHtml = (curMenu.options || []).map((o, oi) => {
          const ico = ICON_MAP[String(o.icon)] || '💬';
          const outTag = o.outcome ? `<span style="margin-left:6px;background:#1f6feb;color:#fff;border-radius:10px;padding:1px 7px;font-size:10.5px;">${o.outcome.type === 'vendor' ? `Shop (${o.outcome.items.length})` : o.outcome.type === 'trainer' ? `Trainer (${o.outcome.spells.length})` : o.outcome.type === 'submenu' ? `Menu ${o.outcome.menu_id}` : 'Taxi Map'}</span>` : '';
          const clickedTag = o.clicked ? `<span style="margin-left:auto;background:#2ea043;color:#fff;border-radius:10px;padding:1px 7px;font-size:10.5px;">${_t('Elegida en sniff')}</span>` : '';
          return `<div class="gsp-opt-row" data-opt-idx="${oi}" style="display:flex;align-items:center;gap:8px;padding:5px 7px;border-radius:5px;cursor:pointer;color:#2b1700;" onmouseover="this.style.background='rgba(120,75,15,0.16)'" onmouseout="this.style.background='transparent'"><span>${ico}</span><span>${o.text || ('Option #' + o.index)}</span>${outTag}${clickedTag}</div>`;
        }).join('');
        host.innerHTML = `<div style="width:100%;display:flex;justify-content:center;align-items:flex-start;gap:18px;flex-wrap:wrap;">${portraitCardHtml}<div style="width:100%;max-width:480px;background:linear-gradient(180deg,#f5e7b8 0%,#e7d298 100%);border:4px solid #5c3a14;border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,0.85),inset 0 0 24px rgba(120,75,20,0.35);color:#2b1700;font-family:Georgia,'Times New Roman',serif;overflow:hidden;"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #7c5222;font-weight:bold;font-size:14px;"><span><span data-resolve-kind="npc" data-resolve-id="${curMenu.npc_entry}">NPC #${curMenu.npc_entry}</span> <small style="opacity:0.75;">(${curMenu.npc_entry})</small></span><span style="font-size:11px;color:#d6b87c;font-family:monospace;">Menu ${curMenu.menu_id} · Text ${curMenu.text_id}</span></div><div style="padding:16px 18px;min-height:240px;display:flex;flex-direction:column;gap:12px;"><div style="font-size:14px;line-height:1.48;color:#231200;">${formatWowGreeting(curMenu.greeting)}</div>${qHtml ? `<div style="border-top:1px solid rgba(92,58,20,0.28);padding-top:8px;display:grid;gap:3px;">${qHtml}</div>` : ''}${oHtml ? `<div style="border-top:1px solid rgba(92,58,20,0.28);padding-top:8px;display:grid;gap:3px;">${oHtml}</div>` : ''}</div><div style="background:#3a220b;padding:7px 14px;display:flex;justify-content:space-between;align-items:center;border-top:2px solid #7c5222;"><span style="font-size:11px;color:#d6b87c;font-family:monospace;">Pkt #${curMenu.pkt}</span><button type="button" id="gsp-goodbye-btn" style="background:linear-gradient(180deg,#8b1e1e 0%,#5a0f0f 100%);color:#ffd100;border:1px solid #c9973e;border-radius:4px;padding:3px 16px;font-family:Georgia,serif;font-weight:bold;cursor:pointer;">Goodbye</button></div></div></div>`;
        host.querySelector('#gsp-goodbye-btn').onclick = () => { modal.style.display = 'none'; };
        host.querySelectorAll('.gsp-opt-row').forEach(el => {
          const oi = parseInt(el.dataset.optIdx, 10), opt = (curMenu.options || [])[oi];
          el.onclick = () => {
            if (opt && opt.outcome && opt.outcome.type === 'taxi') { renderGeoTaxi(host, curMenu, opt, () => renderMenu(idx)); return; }
            if (opt && opt.outcome && opt.outcome.type === 'vendor') {
              const cards = opt.outcome.items.map(it => `<div style="background:#1c2128;border:1px solid #30363d;border-radius:6px;padding:7px 9px;display:flex;flex-direction:column;gap:3px;"><div style="display:flex;justify-content:space-between;"><a href="https://${['www','wowhead','com'].join('.')}${getWhPrefix()}/item=${it.item_id}" target="_blank" rel="noopener noreferrer" style="color:#58a6ff;font-weight:bold;text-decoration:none;font-family:monospace;"><span data-resolve-kind="item" data-resolve-id="${it.item_id}">Item #${it.item_id}</span></a><span style="color:#8b949e;font-size:11px;">Slot ${it.slot}</span></div><div style="font-size:11.5px;color:#e3b341;font-family:monospace;">${fmtMoney(it.price)}${it.ext_cost ? ` + ExtCost #${it.ext_cost}` : ''}</div><div style="font-size:11px;color:#8b949e;">Stock: ${it.max_count < 0 ? 'Unlimited' : it.max_count}</div></div>`).join('');
              host.innerHTML = `<div style="width:100%;max-width:560px;background:#161b22;border:2px solid #7c5222;border-radius:10px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.85);"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;"><strong>Vendor Shop · NPC ${curMenu.npc_entry} (${opt.outcome.items.length} items)</strong><button type="button" id="gsp-back-menu" class="secondary" style="padding:3px 10px;font-size:11.5px;">Back to Gossip</button></div><div style="padding:12px;display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-height:360px;overflow-y:auto;">${cards}</div><div style="background:#0d1117;padding:6px 12px;font-size:11px;color:#8b949e;font-family:monospace;">SMSG_LIST_INVENTORY · Pkt #${opt.outcome.pkt}</div></div>`;
              host.querySelector('#gsp-back-menu').onclick = () => renderMenu(idx);
              return;
            }
            if (opt && opt.outcome && opt.outcome.type === 'trainer') {
              const rows = opt.outcome.spells.map(sp => `<div style="display:grid;grid-template-columns:1fr 70px 92px;align-items:center;gap:8px;padding:5px 10px;border-bottom:1px solid #21262d;font-family:monospace;font-size:12px;"><a href="https://${['www','wowhead','com'].join('.')}${getWhPrefix()}/spell=${sp.spell_id}" target="_blank" rel="noopener noreferrer" style="color:#d2a8ff;text-decoration:none;"><span data-resolve-kind="spell" data-resolve-id="${sp.spell_id}">Spell #${sp.spell_id}</span></a><span style="color:#8b949e;text-align:right;">Lvl ${sp.req_level}</span><span style="color:#e3b341;text-align:right;">${fmtMoney(sp.cost)}</span></div>`).join('');
              host.innerHTML = `<div style="width:100%;max-width:520px;background:#161b22;border:2px solid #7c5222;border-radius:10px;overflow:hidden;"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;"><strong>Trainer List · NPC ${curMenu.npc_entry} (${opt.outcome.spells.length})</strong><button type="button" id="gsp-back-menu" class="secondary" style="padding:3px 10px;font-size:11.5px;">Back to Gossip</button></div><div style="max-height:360px;overflow-y:auto;">${rows}</div></div>`;
              host.querySelector('#gsp-back-menu').onclick = () => renderMenu(idx);
              return;
            }
            if (opt && opt.outcome && opt.outcome.type === 'submenu') {
              const tIdx = menus.findIndex(m => m.npc_entry === curMenu.npc_entry && String(m.menu_id) === String(opt.outcome.menu_id));
              if (tIdx >= 0) { sel.value = String(tIdx); renderMenu(tIdx); return; }
            }
            if (idx + 1 < menus.length && menus[idx + 1].npc_entry === curMenu.npc_entry) { sel.value = String(idx + 1); renderMenu(idx + 1); return; }
            const ic = String(opt?.icon || '0');
            const kindLabel = ic === '1' ? 'Vendor Shop (SMSG_LIST_INVENTORY)' : ic === '2' ? 'Flight Master (SMSG_SHOW_TAXI_NODES)' : ic === '3' ? 'Trainer (SMSG_TRAINER_LIST)' : 'Gossip Action';
            const msgText = opt?.clicked ? 'The player clicked this option (CMSG_GOSSIP_SELECT_OPTION), but the server did not send a follow-up packet in this capture.' : 'This option was not clicked by the player in this capture, so its follow-up packet was not recorded.';
            host.innerHTML = `<div style="width:100%;max-width:460px;background:#161b22;border:2px solid #7c5222;border-radius:10px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.85);"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;"><strong>${kindLabel} · NPC ${curMenu.npc_entry}</strong><button type="button" id="gsp-back-menu" class="secondary" style="padding:3px 10px;font-size:11.5px;">Back to Gossip</button></div><div style="padding:18px;color:#e6edf3;font-size:13px;line-height:1.5;"><div style="margin-bottom:8px;color:#e3b341;font-weight:bold;">Option #${opt?.index ?? 0}: "${opt?.text || ''}"</div><div style="color:#8b949e;">${msgText}</div></div></div>`;
            host.querySelector('#gsp-back-menu').onclick = () => renderMenu(idx);
          };
        });
      }
      box.querySelector('#gsp-copy-sql').onclick = async () => {
          const mid = parseInt(curMenu.menu_id, 10) || 0, tid = parseInt(curMenu.text_id, 10) || 0, npc = parseInt(curMenu.npc_entry, 10) || 0;
          const npcName = nameCache.npc?.[String(npc)]?.name || '';
          const parts = [`-- NPC ${npc}${npcName ? ` (${npcName})` : ''} | Menu ${mid} | TextID ${tid} (Pkt #${curMenu.pkt})`];

          let vendorItems = [], trainerSpells = [], hasTaxi = false;
          for (const o of (curMenu.options || [])) {
            if (o.outcome?.type === 'vendor' && o.outcome.items?.length) vendorItems = o.outcome.items;
            if (o.outcome?.type === 'trainer' && o.outcome.spells?.length) trainerSpells = o.outcome.spells;
            if (o.outcome?.type === 'taxi' || String(o.icon) === '2') hasTaxi = true;
          }

          let flags = 0;
          if (mid > 0) flags |= 1;
          if ((curMenu.quests || []).length) flags |= 2;
          if (trainerSpells.length) flags |= 16;
          if (vendorItems.length) flags |= 128;
          if (hasTaxi) flags |= 8192;

          if (npc > 0 && (mid > 0 || flags > 0)) {
            const sets = [];
            if (mid > 0) sets.push(`\`gossip_menu_id\` = ${mid}`);
            if (flags > 0) sets.push(`\`npcflag\` = \`npcflag\` | ${flags}`);
            parts.push(`UPDATE \`creature_template\` SET ${sets.join(', ')} WHERE \`entry\` = ${npc};`);
          }

          if (mid > 0) {
            parts.push(`DELETE FROM \`gossip_menu\` WHERE \`MenuID\` = ${mid} AND \`TextID\` = ${tid};`);
            parts.push(`INSERT INTO \`gossip_menu\` (\`MenuID\`, \`TextID\`) VALUES (${mid}, ${tid});`);
            const optLines = (curMenu.options || []).map(o => {
              const ot = o.outcome?.type || '';
              const optType = ot === 'vendor' ? 3 : ot === 'trainer' ? 5 : ot === 'taxi' ? 4 : 1;
              const optFlag = ot === 'vendor' ? 128 : ot === 'trainer' ? 16 : ot === 'taxi' ? 8192 : 1;
              const actMenu = ot === 'submenu' ? (parseInt(o.outcome.menu_id, 10) || 0) : 0;
              return `(${mid}, ${o.index}, ${parseInt(o.icon, 10) || 0}, '${String(o.text || '').replace(/'/g, "''")}', 0, ${optType}, ${optFlag}, ${actMenu}, ${o.box_money || 0}, '${String(o.box_text || '').replace(/'/g, "''")}')`;
            }).join(',\n');
            if (optLines) {
              parts.push(`DELETE FROM \`gossip_menu_option\` WHERE \`MenuID\` = ${mid};`);
              parts.push(`INSERT INTO \`gossip_menu_option\` (\`MenuID\`, \`OptionID\`, \`OptionIcon\`, \`OptionText\`, \`OptionBroadcastTextID\`, \`OptionType\`, \`OptionNpcFlag\`, \`ActionMenuID\`, \`BoxMoney\`, \`BoxText\`) VALUES\n${optLines};`);
            }
          }

          if (npc > 0 && (curMenu.quests || []).length) {
            const qLines = curMenu.quests.map(q => `(${npc}, ${parseInt(q.quest_id, 10) || 0}) -- ${String(q.title || '').replace(/[\r\n]+/g, ' ')}`).join(',\n');
            parts.push(`\n-- Quests offered by NPC ${npc}`);
            parts.push(`DELETE FROM \`creature_queststarter\` WHERE \`id\` = ${npc};`);
            parts.push(`INSERT INTO \`creature_queststarter\` (\`id\`, \`quest\`) VALUES\n${qLines};`);
          }

          if (npc > 0 && vendorItems.length) {
            const vLines = vendorItems.map((it, idx) => {
              const mc = Number(it.max_count) < 0 ? 0 : Number(it.max_count || 0);
              const incr = mc > 0 ? 3600 : 0;
              const nm = nameCache.item?.[String(it.item_id)]?.name || '';
              return `(${npc}, ${it.slot || (idx + 1)}, ${it.item_id}, ${mc}, ${incr}, ${it.ext_cost || 0})${idx === vendorItems.length - 1 ? ';' : ','}${nm ? ` -- ${nm}` : ''}`;
            }).join('\n');
            parts.push(`\n-- Vendor items (${vendorItems.length})`);
            parts.push(`DELETE FROM \`npc_vendor\` WHERE \`entry\` = ${npc};`);
            parts.push(`INSERT INTO \`npc_vendor\` (\`entry\`, \`slot\`, \`item\`, \`maxcount\`, \`incrtime\`, \`ExtendedCost\`) VALUES\n${vLines}`);
          }

          if (npc > 0 && trainerSpells.length) {
            const tLines = trainerSpells.map((sp, idx) => {
              const nm = nameCache.spell?.[String(sp.spell_id)]?.name || '';
              return `(${npc}, ${sp.spell_id}, ${sp.cost || 0}, 0, 0, ${sp.req_level || 0})${idx === trainerSpells.length - 1 ? ';' : ','}${nm ? ` -- ${nm}` : ''}`;
            }).join('\n');
            parts.push(`\n-- Trainer spells (${trainerSpells.length})`);
            parts.push(`DELETE FROM \`npc_trainer\` WHERE \`entry\` = ${npc};`);
            parts.push(`INSERT INTO \`npc_trainer\` (\`entry\`, \`SpellID\`, \`MoneyCost\`, \`ReqSkill\`, \`ReqSkillValue\`, \`ReqLevel\`) VALUES\n${tLines}`);
          }

          await navigator.clipboard.writeText(parts.join('\n'));
          if (typeof showToast === 'function') showToast('Complete NPC SQL (Gossip / Vendor / Trainer / Quests) copied', 'success');
        };
        sel.onchange = () => { const v = parseInt(sel.value, 10); if (v >= 0) renderMenu(v); };
        rebuildMenuOptions();
    } catch (err) { modal.querySelector('#gsp-status').textContent = `Error: ${err.message}`; }
  }
  setInterval(injectGossipButton, 500);
})();