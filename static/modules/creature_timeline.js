 (function initCreatureTimeline() {
  function mountTimelineBtn() {
    const gBtn = document.getElementById('btn-open-gossip-modal');
    const topRow = gBtn ? gBtn.parentElement : null;
    if (!topRow) return;
    let btn = document.getElementById('btn-open-creature-timeline');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btn-open-creature-timeline';
      btn.className = 'secondary';
      btn.textContent = 'Creature Timeline';
      btn.style.cssText = 'padding:3px 10px;font-size:11.5px;border-color:#3fb950;color:#3fb950;font-weight:bold;cursor:pointer;';
      btn.onclick = () => openCreatureTimelineModal();
      topRow.appendChild(btn);
    }
  }
  setInterval(mountTimelineBtn, 500);
async function openCreatureTimelineModal(presetEntry = null, overrideFid = null) {
    const sumCard = document.getElementById('wpp-capture-summary-card');
    let fid = overrideFid || window.currentSelectedFileId || ((typeof selectedFileId !== 'undefined' && selectedFileId) ? selectedFileId : null) || (typeof currentFileId !== 'undefined' && currentFileId) || (sumCard && sumCard.dataset && sumCard.dataset.fileId) || null;
    let _ctCaps = [];
    try {
      const expQ = window._wppActiveExpFilter ? ('&expansion=' + encodeURIComponent(window._wppActiveExpFilter)) : '';
      const cr = await fetch('/api/indexed-captures?limit=1000' + expQ).then(r => r.ok ? r.json() : null);
      _ctCaps = (cr && cr.captures) ? cr.captures : [];

    } catch (e) {}
    const rawSniffTitle = (typeof selectedFileName !== 'undefined' && selectedFileName) ? String(selectedFileName) : (document.getElementById('selected-file-title')?.textContent?.trim() || (_ctCaps.find(x => String(x.id) === String(fid))?.filename || ''));
    const shortSniffName = rawSniffTitle ? rawSniffTitle.split(/[\\/]/).pop() : '';
    if (!fid) {
      let m = document.getElementById('creature-timeline-modal');
      if (!m) {
        m = document.createElement('div');
        m.id = 'creature-timeline-modal';
        m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;';
        document.body.appendChild(m);
      }
      m.style.display = 'flex';
      const expRes = await fetch('/api/gameobject-expansions').then(r => r.ok ? r.json() : null).catch(() => null);
      const exps = (expRes && expRes.expansions) ? expRes.expansions : [];
      const totalAll = exps.reduce((acc, x) => acc + (x.sniff_count || 0), 0);
      m.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:700px;width:100%;padding:20px;color:#e6edf3;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;color:#3fb950;">Creature Timeline</h3>
          <button type="button" id="ct-pick-close" class="secondary">Close</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select id="ct-pick-exp" style="background:#0d1117;color:#e3b341;border:1px solid #30363d;border-radius:6px;padding:6px 8px;font-size:12.5px;">
            <option value="">All expansions (${totalAll})</option>
            ${exps.map(e => `<option value="${e.id}">${e.label} (${e.sniff_count})</option>`).join('')}
          </select>
          <input id="ct-pick-q" placeholder="Filter by filename or #ID..." style="flex:1;min-width:180px;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 10px;font-size:12.5px;">
        </div>
        <div id="ct-pick-file" style="width:100%;height:300px;overflow-y:auto;background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:4px;font-family:monospace;font-size:12px;"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span id="ct-pick-hint" style="font-size:11.5px;color:#8b949e;">Showing up to 1000 matching sniffs</span>
          <button type="button" id="ct-pick-go" class="secondary" style="border-color:#3fb950;color:#3fb950;font-weight:bold;padding:6px 16px;">Open Timeline</button>
        </div>
      </div>`;
      const pExp = m.querySelector('#ct-pick-exp'), pQ = m.querySelector('#ct-pick-q'), pFile = m.querySelector('#ct-pick-file'), pHint = m.querySelector('#ct-pick-hint');
      let deb = null;
      const fetchList = async () => {
        pHint.textContent = 'Searching...';
        const url = '/api/indexed-captures?limit=1000&expansion=' + encodeURIComponent(pExp.value) + '&q=' + encodeURIComponent(pQ.value.trim());
        const d = await fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);
        const list = (d && d.captures) ? d.captures : [];
        pFile.dataset.val = list.length ? String(list[0].id) : '';
        pFile.innerHTML = list.map((c, idx) => `<div class="ct-pick-row" data-id="${c.id}" style="padding:7px 10px;border-bottom:1px solid #161b22;cursor:pointer;border-radius:5px;display:flex;justify-content:space-between;gap:8px;background:${idx===0?'#1c2433':'transparent'};color:${idx===0?'#ffffff':'#58a6ff'};"><span><b>#${c.id}</b> ? ${c.filename}</span><span style="color:#e3b341;font-size:11px;">${c.norm_exp || c.expansion || 'V3'}</span></div>`).join('') || '<div style="padding:12px;color:#8b949e;">No matching sniffs.</div>';
        pFile.querySelectorAll('.ct-pick-row').forEach(r => {
          r.onclick = () => {
            pFile.dataset.val = r.dataset.id;
            pFile.querySelectorAll('.ct-pick-row').forEach(x => { x.style.background = 'transparent'; x.style.color = '#58a6ff'; });
            r.style.background = '#1c2433'; r.style.color = '#ffffff';
          };
          r.ondblclick = () => { pFile.dataset.val = r.dataset.id; launch(); };
        });
        pHint.textContent = `Showing ${list.length} sniffs (max 1000)`;
      };
      await fetchList();
      pExp.onchange = fetchList;
      pQ.oninput = () => { clearTimeout(deb); deb = setTimeout(fetchList, 220); };
      m.querySelector('#ct-pick-close').onclick = () => { m.style.display = 'none'; };
      const launch = () => { const chosen = pFile.dataset.val || pFile.value; if (!chosen) return; window.selectedFileId = chosen; window.currentSelectedFileId = chosen; if (typeof selectedFileId !== 'undefined') selectedFileId = chosen; window._wppActiveExpFilter = pExp.value || ''; openCreatureTimelineModal(presetEntry, chosen); };
      pFile.ondblclick = launch;
      m.querySelector('#ct-pick-go').onclick = launch;
      return;
    }

    if (!presetEntry) {
      document.querySelectorAll('#search-rows-container .search-row').forEach(row => {
        const sel = row.querySelector('select')?.value || '';
        const val = (row.querySelector('input')?.value || '').trim();
        if (sel === 'Entry:' && /^\d+$/.test(val)) presetEntry = val;
      });
    }

    let modal = document.getElementById('creature-timeline-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'creature-timeline-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100004;align-items:center;justify-content:center;padding:16px;';
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1240px;width:100%;padding:18px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <h3 style="margin:0;font-size:16px;color:#3fb950;">Creature Behavior Timeline <span style="font-size:12px;color:#8b949e;font-weight:normal;margin-left:6px;">  Sniff #${fid}${shortSniffName ? ` (${shortSniffName})` : ''}</span></h3>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <input type="text" id="ct-npc-filter" placeholder="ID NPC (ej. 10000)..." value="${presetEntry || ''}" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;width:135px;">
          <button type="button" id="ct-go-btn" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#3fb950;color:#3fb950;font-weight:bold;">Analizar ID</button>
          <select id="ct-npc-sel" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;max-width:230px;"><option value="">Cargando Top NPCs...</option></select>
          <select id="ct-cat-sel" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;">
            <option value="all">Todos los eventos</option>
            <option value="combat">Combate / Aggro / HP</option>
            <option value="spell">Hechizos y Auras</option>
            <option value="related">Criaturas Relacionadas</option>
            <option value="move">Movimiento y Teleports</option>
            <option value="text">Textos / Emotes / Sonidos</option>
          </select>
          <button type="button" id="ct-3d-btn" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#f85149;color:#ff7b72;font-weight:bold;">3D View</button>
          <button type="button" id="ct-copy-btn" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">Copiar Resumen</button>
          
          <button type="button" id="ct-cap-badge" style="font-size:12px;color:#58a6ff;background:#0d1117;border:1px solid #30363d;border-radius:6px;padding:4px 10px;margin-right:6px;max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span><button type="button" id="ct-change-cap" class="secondary" style="padding:4px 10px;font-size:12px;margin-right:6px;border-color:#e3b341;color:#e3b341;">Change capture</button><button type="button" id="ct-close-btn" class="secondary" style="padding:4px 10px;font-size:12px;">Cerrar</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:220px 1fr 245px;gap:10px;height:68vh;">
        <div style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:10px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
          <select id="ct-left-cat-sel" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;font-weight:bold;">
            <option value="creatures">Criaturas</option>
            <option value="boss_spells">Hechizos de Boss</option>
            <option value="player_spells">Hechizos de PJs</option>
          </select>
          <div style="font-size:10.5px;color:#8b949e;line-height:1.35;">Pulsa el <strong style="color:#58a6ff;">titulo</strong> para abrir Wowhead o la <strong style="color:#3fb950;">ficha</strong> para centrar la camara 3D.</div>
          <div id="ct-left-list" style="display:flex;flex-direction:column;gap:5px;font-size:11.5px;color:#6e7681;">Sin datos cargados.</div>
        </div>
        <div style="position:relative;display:flex;flex-direction:column;background:#0d1117;border:1px solid #21262d;border-radius:8px;overflow:hidden;">
          <div id="ct-main-dbg-panel" style="display:none;background:#0d1117;border-bottom:1px solid #f0883e;padding:8px 10px;font-family:monospace;font-size:11px;color:#c9d1d9;max-height:190px;overflow:auto;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><strong style="color:#f0883e;">Timeline &amp; Capture Debug Log</strong><button type="button" id="ct-main-dbg-copy" class="secondary" style="padding:1px 8px;font-size:10.5px;">Debug</button></div><pre id="ct-main-dbg-pre" style="margin:0;white-space:pre-wrap;word-break:break-word;">Sin peticiones aun.</pre></div>
          <div id="ct-body" style="flex:1;overflow-y:auto;padding:10px;font-size:12.5px;">Selecciona un NPC de la lista o escribe su Entry ID y pulsa Analizar ID.</div>
          <div id="ct-3d-wrap" style="display:none;flex:1;flex-direction:column;background:#070b10;">
            <div style="position:relative;flex:1;display:flex;overflow:hidden;"><canvas id="ct-3d-gl" style="position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;"></canvas><canvas id="ct-3d-canvas" style="position:relative;width:100%;height:100%;cursor:grab;display:block;background:transparent;"></canvas><div id="ct-3d-dbg-box" style="display:none;position:absolute;top:8px;left:8px;max-width:440px;max-height:78%;overflow:auto;background:rgba(13,17,23,0.92);border:1px solid #f0883e;border-radius:6px;padding:8px;font-family:monospace;font-size:11px;color:#c9d1d9;z-index:5;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><strong style="color:#f0883e;">3D / WMO Debug Log</strong><button type="button" id="ct-3d-dbg-copy" class="secondary" style="padding:1px 6px;font-size:10px;">Copiar Log</button></div><pre id="ct-3d-dbg-pre" style="margin:0;white-space:pre-wrap;word-break:break-word;"></pre></div></div>
            <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:#161b22;border-top:1px solid #21262d;font-size:11.5px;">
              <button type="button" id="ct-3d-play" class="secondary" style="padding:2px 8px;font-size:11px;">Play</button>
              <input type="range" id="ct-3d-slider" min="0" max="100" step="any" value="100" style="flex:1;">
              <span id="ct-3d-time" style="font-family:monospace;color:#8b949e;min-width:65px;text-align:right;">100%</span>
              <div style="position:relative;display:inline-block;">
                <button type="button" id="ct-3d-layers-btn" class="secondary" style="padding:2px 8px;font-size:11px;">Capas &#9662;</button>
                <div id="ct-3d-layers-menu" style="display:none;position:absolute;bottom:28px;right:0;min-width:155px;background:#161b22;border:1px solid #30363d;border-radius:8px;padding:8px 10px;box-shadow:0 8px 24px rgba(0,0,0,0.75);z-index:20;flex-direction:column;gap:6px;font-size:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;color:#ff7b72;">
                    <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="ct-3d-boss" checked> Boss</label>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8b949e;cursor:pointer;"><input type="checkbox" id="ct-3d-boss-trail" checked> Ruta</label>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;color:#e3b341;">
                    <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="ct-3d-adds" checked> Adds</label>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8b949e;cursor:pointer;"><input type="checkbox" id="ct-3d-adds-trail" checked> Ruta</label>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;color:#3fb950;">
                    <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="ct-3d-players" checked> Players</label>
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8b949e;cursor:pointer;"><input type="checkbox" id="ct-3d-players-trail" checked> Ruta</label>
                  </div>
                  <div style="height:1px;background:#21262d;margin:2px 0;"></div>
                  <label style="display:flex;align-items:center;gap:6px;color:#c9d1d9;cursor:pointer;"><input type="checkbox" id="ct-3d-names" checked> Nombres</label>
                  <label style="display:flex;align-items:center;gap:6px;color:#c9d1d9;cursor:pointer;"><input type="checkbox" id="ct-3d-wmo" checked> Sala WMO</label>
                  <label style="display:flex;align-items:center;gap:6px;color:#c9d1d9;cursor:pointer;"><input type="checkbox" id="ct-3d-npcs" checked> NPCs 3D</label>
                  <label style="display:flex;align-items:center;gap:6px;color:#f0883e;cursor:pointer;"><input type="checkbox" id="ct-3d-dbg"> Debug</label>
                  <div style="height:1px;background:#21262d;margin:2px 0;"></div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;color:#c9d1d9;font-size:11.5px;">
                    <span>Velocidad</span>
                    <select id="ct-3d-speed" style="background:#0d1117;color:#58a6ff;border:1px solid #30363d;border-radius:4px;padding:1px 4px;font-size:11px;cursor:pointer;">
                      <option value="1" selected>1x</option>
                      <option value="2">2x</option>
                      <option value="3">3x</option>
                      <option value="5">5x</option>
                      <option value="10">10x</option>
                      <option value="25">25x</option>
                      <option value="50">50x</option>
                    </select>
                  </div>
                </div>
              </div>
              <button type="button" id="ct-3d-reset" class="secondary" style="padding:2px 8px;font-size:11px;" title="WASD: Mover | Q/E: Bajar/Subir | Click Izq: Rotar | Click Der: Desplazar | Rueda: Zoom">Centrar (WASD/QE)</button>
            </div>
          </div>
        </div>
        <div style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:10px;overflow:hidden;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #21262d;padding-bottom:5px;flex-shrink:0;">
            <span style="font-size:11.5px;font-weight:bold;color:#3fb950;">Progreso de la Lucha</span>
            <span id="ct-fight-pos-lbl" style="font-family:monospace;font-size:11px;color:#e3b341;">100%</span>
          </div>
          <div style="display:flex;gap:8px;flex:1;min-height:0;overflow:hidden;">
            <div id="ct-vert-track" title="Pulsa o arrastra para moverte por la lucha" style="width:14px;height:100%;background:#161b22;border:1px solid #30363d;border-radius:7px;position:relative;cursor:ns-resize;flex-shrink:0;overflow:hidden;">
              <div id="ct-fight-prog-fill" style="position:absolute;top:0;left:0;right:0;height:100%;background:linear-gradient(180deg,#2ea043 0%,#58a6ff 100%);pointer-events:none;"></div>
              <div id="ct-vert-thumb" style="position:absolute;left:1px;right:1px;top:calc(100% - 8px);height:8px;background:#ffd100;border-radius:4px;box-shadow:0 0 4px #000;pointer-events:none;"></div>
            </div>
            <div id="ct-right-timeline" style="display:flex;flex-direction:column;gap:3px;font-size:11px;color:#8b949e;overflow-y:auto;flex:1;padding-right:2px;">Sin eventos de lucha.</div>
          </div>
        </div>
      </div>
    </div>`;

    const ctBadge = modal.querySelector('#ct-cap-badge'), ctChg = modal.querySelector('#ct-change-cap');
    if (ctBadge) {
      const curObj = _ctCaps.find(c => String(c.id) === String(fid));
      ctBadge.textContent = curObj ? `#${curObj.id} ? ${curObj.filename}` : `Capture #${fid}`;
      ctBadge.title = ctBadge.textContent;
    }
    if (ctChg) {
      ctChg.onclick = () => {
        window.selectedFileId = '';
        window.currentSelectedFileId = '';
        if (typeof selectedFileId !== 'undefined') selectedFileId = '';
        openCreatureTimelineModal(presetEntry);
      };
    }
    modal.querySelector('#ct-close-btn').onclick = () => { modal.style.display = 'none'; };
    const npcSel = modal.querySelector('#ct-npc-sel'), filterInp = modal.querySelector('#ct-npc-filter'), goBtn = modal.querySelector('#ct-go-btn');
    const catSel = modal.querySelector('#ct-cat-sel'), leftCatSel = modal.querySelector('#ct-left-cat-sel'), leftListEl = modal.querySelector('#ct-left-list'), rightTlEl = modal.querySelector('#ct-right-timeline'), fightPosLbl = modal.querySelector('#ct-fight-pos-lbl'), fightProgFill = modal.querySelector('#ct-fight-prog-fill'), vertTrack = modal.querySelector('#ct-vert-track'), vertThumb = modal.querySelector('#ct-vert-thumb');
    const mainDbgBtn = modal.querySelector('#ct-main-dbg-btn'), mainDbgPanel = modal.querySelector('#ct-main-dbg-panel'), mainDbgPre = modal.querySelector('#ct-main-dbg-pre'), mainDbgCopy = modal.querySelector('#ct-main-dbg-copy'), bodyEl = modal.querySelector('#ct-body'), copyBtn = modal.querySelector('#ct-copy-btn'), btn3d = modal.querySelector('#ct-3d-btn'), wrap3d = modal.querySelector('#ct-3d-wrap'), glCvs3d = modal.querySelector('#ct-3d-gl'), cvs3d = modal.querySelector('#ct-3d-canvas'), slider3d = modal.querySelector('#ct-3d-slider'), time3d = modal.querySelector('#ct-3d-time'), play3d = modal.querySelector('#ct-3d-play'), layers3dBtn = modal.querySelector('#ct-3d-layers-btn'), layers3dMenu = modal.querySelector('#ct-3d-layers-menu'), boss3dChk = modal.querySelector('#ct-3d-boss'), adds3dChk = modal.querySelector('#ct-3d-adds'), players3dChk = modal.querySelector('#ct-3d-players'), bossTrailChk = modal.querySelector('#ct-3d-boss-trail'), addsTrailChk = modal.querySelector('#ct-3d-adds-trail'), playersTrailChk = modal.querySelector('#ct-3d-players-trail'), names3dChk = modal.querySelector('#ct-3d-names'), reset3dBtn = modal.querySelector('#ct-3d-reset'), wmo3dChk = modal.querySelector('#ct-3d-wmo'), npcs3dChk = modal.querySelector('#ct-3d-npcs'), dbg3dChk = modal.querySelector('#ct-3d-dbg'), speed3dSel = modal.querySelector('#ct-3d-speed'), dbg3dBox = modal.querySelector('#ct-3d-dbg-box'), dbg3dPre = modal.querySelector('#ct-3d-dbg-pre'), dbg3dCopy = modal.querySelector('#ct-3d-dbg-copy');
    let allNpcs = [], curEvents = [], curTracks3D = [], curMapId = null, curExp = 'V3', curWmoMesh = null, curTimeline = null, curTimelineDbg = null, curWmoDbg = null, curNpcTitle = '', selectedSpellId = null, is3dOpen = false, playTimer = null, camYaw = 0.78, camPitch = 0.42, camZoom = 1.0, panX = 0, panY = 0, panZ = 0, camX = 0, camY = 0, camZ = 0, camInitKey = '';

    const CAT_STYLE = {
      spawn:   { icon: ' ', color: '#3fb950' },
      combat:  { icon: ' ', color: '#f85149' },
      spell:   { icon: ' ', color: '#d2a8ff' },
      related: { icon: ' ', color: '#79c0ff' },
      move:    { icon: ' ', color: '#58a6ff' },
      text:    { icon: ' ', color: '#e3b341' },
      death:   { icon: ' ', color: '#8b949e' }
    };

    let curRelated = [], curMin3dT = 0;

    function getWowheadBase() {
      const e = (curExp || 'V3').toUpperCase();
      if (e === 'V1') return 'https://wowhead.com';
      if (e === 'V2') return 'https://wowhead.com';
      return 'https://wowhead.com';
    }

    // Tracks and events share one clock. curMin3dT is the time of the tracks when an event is at 0.
    function getTrackTimes() {
      let minT = Infinity, maxT = -Infinity;
      curTracks3D.forEach(tr => tr.pts.forEach(([t]) => { if (t < minT) minT = t; if (t > maxT) maxT = t; }));
      return [minT, maxT];
    }

    function focusCameraOnActor(actorLabelOrEntry, targetRelSec = null) {
      if (!is3dOpen) {
        is3dOpen = true;
        bodyEl.style.display = 'none';
        wrap3d.style.display = 'flex';
        btn3d.textContent = 'Ver Timeline';
      }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity, minT = Infinity, maxT = -Infinity;
      curTracks3D.forEach(tr => tr.pts.forEach(([t, x, y, z]) => {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        if (t < minT) minT = t; if (t > maxT) maxT = t;
      }));
      if (!Number.isFinite(minX)) return;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
      const needle = String(actorLabelOrEntry || '').toLowerCase();
      const tr = curTracks3D.find(t => t.label.toLowerCase().includes(needle)) || curTracks3D.find(t => t.role === 'boss') || curTracks3D[0];
      if (!tr || !tr.pts.length) return;
      if (targetRelSec !== null && Number.isFinite(targetRelSec) && maxT > minT) {
        const absT = curMin3dT + Number(targetRelSec);
        const pct = Math.max(0, Math.min(100, ((absT - minT) / (maxT - minT)) * 100));
        slider3d.value = String(pct);
      }
      const frac = Number(slider3d.value || 100) / 100;
      const cutoffT = minT + (maxT - minT) * frac;
      let pt = tr.pts[0];
      for (const p of tr.pts) { if (p[0] <= cutoffT + 0.05) pt = p; else break; }
      camX = pt[1] - Math.cos(camYaw) * 14; camY = pt[2] - Math.sin(camYaw) * 14; camZ = pt[3] + 6; camPitch = 0.35; camZoom = 1.0;
      updateRightTimelineHighlight();
      requestAnimationFrame(drawEncounter3D);
    }

    function renderLeftCards() {
      const mode = leftCatSel ? leftCatSel.value : 'creatures';
      const whBase = getWowheadBase();
      if (mode === 'creatures') {
        const items = [];
        const bossTr = curTracks3D.find(t => t.role === 'boss');
        if (bossTr) items.push({ entry: filterInp.value.trim(), name: bossTr.label.replace(/^\[\d+\]\s*/, ''), role: 'Boss', count: bossTr.pts.length, label: bossTr.label });
        curRelated.forEach(rn => items.push({ entry: rn.entry, name: rn.name || `NPC #${rn.entry}`, role: rn.role || 'Creature', count: rn.count, label: `[${rn.entry}]` }));
        if (!items.length) { leftListEl.innerHTML = '<span>Sin criaturas registradas.</span>'; return; }
        leftListEl.innerHTML = items.map(it => {
          const isBoss = it.role === 'Boss', isAdd = it.role === 'Summoned / Add';
          const col = isBoss ? '#ff7b72' : (isAdd ? '#e3b341' : '#79c0ff');
          return `<div class="ct-left-card" data-actor="${esc(it.label)}" style="background:#161b22;border:1px solid #30363d;border-radius:6px;padding:6px 8px;cursor:pointer;display:flex;flex-direction:column;gap:3px;">
            <a href="${whBase}/npc=${encodeURIComponent(it.entry)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();" style="color:${col};font-weight:bold;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">[${it.entry}] ${esc(it.name)} ↗</a>
            <div style="font-size:10px;color:#8b949e;">${it.role} · ${it.count} pkts</div>
          </div>`;
        }).join('');
      } else {
        const wantPlayer = (mode === 'player_spells');
        const mapSp = new Map();
        curEvents.forEach(ev => {
          const sid = Number(ev.spell_id || 0);
          if (!sid) return;
          const isPlr = (ev.caster_type === 'player') || /Player\s+[0-9a-fA-F]+/.test(ev.title || '');
          if (wantPlayer !== isPlr) return;
          const mName = (ev.title || '').match(/(?:castear|Canaliza|\(GO\)|Aura:)\s+(.+?)\s*\(#\d+\)/);
          const sName = mName ? mName[1] : `Spell #${sid}`;
          const caster = ev.caster_label || (wantPlayer ? 'Player' : 'Boss');
          if (!mapSp.has(sid)) mapSp.set(sid, { id: sid, name: sName, count: 0, caster, firstT: ev.t });
          mapSp.get(sid).count++;
        });
        const list = Array.from(mapSp.values()).sort((a, b) => b.count - a.count);
        if (!list.length) { leftListEl.innerHTML = `<span>Sin ${wantPlayer ? 'hechizos de PJs' : 'hechizos de boss'} registrados.</span>`; return; }
        const accent = wantPlayer ? '#3fb950' : '#d2a8ff';
        leftListEl.innerHTML = list.map(sp => `<div class="ct-left-card" data-actor="${esc(sp.caster)}" data-t="${sp.firstT}" style="background:#161b22;border:1px solid #30363d;border-radius:6px;padding:6px 8px;cursor:pointer;display:flex;flex-direction:column;gap:3px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <a href="${whBase}/spell=${sp.id}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();" style="color:${accent};font-weight:bold;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(sp.name)} (#${sp.id}) ↗</a>
            <span style="color:#8b949e;font-family:monospace;font-size:10.5px;">×${sp.count}</span>
          </div>
          <div style="font-size:10px;color:#8b949e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Causante: ${esc(sp.caster)} · +${Number(sp.firstT).toFixed(1)}s</div>
        </div>`).join('');
      }
      leftListEl.querySelectorAll('.ct-left-card').forEach(card => {
        card.onclick = () => focusCameraOnActor(card.dataset.actor, card.dataset.t !== undefined ? Number(card.dataset.t) : null);
      });
    }
        function updateRightTimelineHighlight() {
      if (!rightTlEl) return;
      const pct = Number(slider3d.value || 100);
      if (fightPosLbl) fightPosLbl.textContent = `${Math.round(pct)}%`;
      if (fightProgFill) fightProgFill.style.height = `${pct}%`;
      if (vertThumb) vertThumb.style.top = `calc(${pct}% - ${pct === 100 ? 8 : 4}px)`;
      const maxEvT = curEvents.length ? Math.max(...curEvents.map(e => Number(e.t || 0))) : 0;
      const [minT, maxT] = getTrackTimes();
      const curSec = maxT > minT ? minT + ((maxT - minT) * pct) / 100 - curMin3dT : (maxEvT * pct) / 100;
      let activeRow = null;
      rightTlEl.querySelectorAll('.ct-rtl-row').forEach(row => {
        const rt = Number(row.dataset.t || 0);
        const passed = rt <= curSec + 0.05;
        row.style.opacity = passed ? '1' : '0.45';
        row.style.borderLeft = '2px solid transparent';
        row.style.background = 'transparent';
        if (passed) activeRow = row;
      });
      if (activeRow) {
        activeRow.style.borderLeft = '2px solid #3fb950';
        activeRow.style.background = 'rgba(63, 185, 80, 0.14)';
        activeRow.scrollIntoView({ block: 'nearest' });
      }
    }

    function renderRightFightTimeline() {
      if (!rightTlEl) return;
      if (!curEvents.length) { rightTlEl.innerHTML = 'Sin eventos de lucha.'; return; }
      rightTlEl.innerHTML = curEvents.slice(0, 250).map(ev => {
        const st = CAT_STYLE[ev.cat] || { color: '#c9d1d9' };
        const actor = ev.caster_label || '';
        return `<div class="ct-rtl-row" data-t="${ev.t}" data-actor="${esc(actor)}" style="padding:4px 6px;border-radius:4px;cursor:pointer;display:flex;gap:6px;align-items:baseline;font-family:monospace;">
          <span style="color:#8b949e;min-width:46px;text-align:right;flex-shrink:0;">+${Number(ev.t).toFixed(1)}s</span>
          <span style="color:${st.color};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(ev.title)}">${esc(ev.title)}</span>
        </div>`;
      }).join('');
      rightTlEl.querySelectorAll('.ct-rtl-row').forEach(row => {
        row.onclick = () => focusCameraOnActor(row.dataset.actor || '', Number(row.dataset.t || 0));
      });
      updateRightTimelineHighlight();
    }
    const ctLogs = [];
    function logCtDebug(tag, payload) {
      const ts = new Date().toLocaleTimeString();
      ctLogs.unshift(`[${ts}] ${tag}: ${typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2)}`);
      if (ctLogs.length > 15) ctLogs.length = 15;
      if (mainDbgPre) mainDbgPre.textContent = ctLogs.join('\n----------------------------------------\n');
    }

    function renderEvents() {
      const cat = catSel.value || 'all';
      let filtered = cat === 'all' ? curEvents : curEvents.filter(e => e.cat === cat);
      if (selectedSpellId) filtered = filtered.filter(e => Number(e.spell_id || 0) === selectedSpellId);
      if (!filtered.length) {
        bodyEl.innerHTML = '<div style="color:#8b949e;padding:20px;text-align:center;">No hay eventos registrados para este filtro.</div>';
        return;
      }
      bodyEl.innerHTML = filtered.map(ev => {
        const st = CAT_STYLE[ev.cat] || { icon: ' ', color: '#c9d1d9' };
        return `<div style="display:flex;gap:10px;align-items:baseline;padding:5px 6px;border-bottom:1px solid #161b22;font-family:monospace;">
          <span style="color:#8b949e;min-width:64px;text-align:right;">+${Number(ev.t).toFixed(1)}s</span>
          <span>${st.icon}</span>
          <span style="color:${st.color};flex:1;">${esc(ev.title)}</span>
          <span style="color:#6e7681;font-size:11px;">Pkt #${ev.pkt}</span>
        </div>`;
      }).join('');
    }

    async function loadNpcTimeline(entryId, isAuto = false) {
      const cleanId = String(entryId || '').trim();
      if (!/^\d+$/.test(cleanId)) return;
      curTimeline = null;
      selectedSpellId = null;
      if (playTimer) { clearInterval(playTimer); playTimer = null; play3d.textContent = 'Play'; }
      slider3d.value = '100';
      camZoom = 1.0; panX = 0; panY = 0; panZ = 0; camInitKey = '';
      curTracks3D = []; curMapId = null; curWmoMesh = null; curTimelineDbg = null; curWmoDbg = null;
      if (is3dOpen) { fetchWmoRoomIfNeeded(); drawEncounter3D(); }
      bodyEl.innerHTML = `<div style="color:#8b949e;padding:20px;text-align:center;">Reconstruyendo cronolog a del NPC ${cleanId}...</div>`;
      let d;
      try {
        logCtDebug('REQ /api/capture-creature-timeline', { file_id: fid, entry: cleanId, isAuto });
        const r = await fetch(`/api/capture-creature-timeline?file_id=${encodeURIComponent(fid)}&entry=${encodeURIComponent(cleanId)}`);
        if (!r.ok) throw new Error(`HTTP ${r.status}: ${await r.text()}`);
        d = await r.json();
      } catch (err) {
        bodyEl.innerHTML = `<div style="color:#f85149;padding:16px;font-family:monospace;">Error analizando NPC ${cleanId}: ${err.message}</div>`;
        return;
      }
      curEvents = d.events || [];
      logCtDebug('RES /api/capture-creature-timeline', { file_id: fid, entry: d.entry, name: d.name, events_count: curEvents.length, tracks_3d_count: (d.tracks_3d || []).length, map_id: d.map_id, debug: d.debug });
      if (isAuto && !curEvents.length && !presetEntry && allNpcs.length > 0) {
        filterInp.value = String(allNpcs[0].entry);
        npcSel.value = String(allNpcs[0].entry);
        loadNpcTimeline(allNpcs[0].entry);
        return;
      }
      curTracks3D = Array.isArray(d.tracks_3d) ? d.tracks_3d : [];
      curMapId = d.map_id || null;
      curExp = d.expansion || 'V3';
      curTimelineDbg = d.debug || null;
      update3dDebugPanel();
      if (is3dOpen) { fetchWmoRoomIfNeeded(); requestAnimationFrame(drawEncounter3D); }
      curTimeline = d;
      renderPanels(d);
      renderEvents();
      fillMissingNames(d, fid);
    }

    function renderPanels(d) {
      curNpcTitle = `NPC ${d.entry}${d.name ? ` (${d.name})` : ''}`;
      curRelated = d.related || [];
      curMin3dT = Number(d.min_3d_t || 0);
      renderLeftCards();
      renderRightFightTimeline();
    }

    async function fillMissingNames(d, fid) {
      const { spells = [], npcs = [] } = d.missing_names || {};
      if (!spells.length && !npcs.length) return;
      let names;
      try {
        const qs = new URLSearchParams({ file_id: String(fid), spells: spells.join(','), npcs: npcs.join(',') });
        const r = await fetch(`/api/resolve-names?${qs}`);
        if (!r.ok) return;
        names = (await r.json()).names || {};
      } catch (_) { return; }
      if (curTimeline !== d) return;
      const spellName = id => names.spell?.[id]?.name, npcName = id => names.npc?.[id]?.name;
      curEvents.forEach(ev => {
        const sn = spellName(ev.spell_id), nn = npcName(ev.rel_entry);
        if (sn) ev.title = ev.title.replace(`Spell #${ev.spell_id}`, () => `${sn} (#${ev.spell_id})`);
        if (nn) ev.title = ev.title.replace(`NPC #${ev.rel_entry}`, () => `${nn} (#${ev.rel_entry})`);
      });
      const relabel = item => {
        const nn = npcName((item.label || item.caster_label || '').match(/^\[(\d+)\] /)?.[1]);
        const key = item.label ? 'label' : 'caster_label';
        if (nn) item[key] = item[key].replace(/\] .*/, () => `] ${nn}`);
      };
      curEvents.forEach(relabel);
      curTracks3D.forEach(relabel);
      (d.related || []).forEach(rn => { rn.name = npcName(rn.entry) || rn.name; });
      d.name = npcName(d.entry) || d.name;
      renderPanels(d);
      renderEvents();
      if (is3dOpen) requestAnimationFrame(drawEncounter3D);
    }



    let glState = null;
    function initWmoWebGL() {
      if (glState || !glCvs3d) return glState;
      const gl = glCvs3d.getContext('webgl', { antialias: true, alpha: false });
      if (!gl) return null;
      const vsSrc = `
        attribute vec3 aPos;
        attribute vec3 aNorm;
        attribute vec2 aUv;
        uniform vec3 uCamPos;
        uniform vec3 uModelPos;
        uniform float uModelYaw;
        uniform float uModelScale;
        uniform float uYaw;
        uniform float uPitch;
        uniform float uFov;
        uniform float uAspectRatio;
        varying vec2 vUv;
        varying float vShade;
        void main() {
          float mcy = cos(uModelYaw), msy = sin(uModelYaw);
          vec3 mScaled = aPos * uModelScale;
          vec3 mWorld = vec3(mScaled.x * mcy - mScaled.y * msy, mScaled.x * msy + mScaled.y * mcy, mScaled.z) + uModelPos;
          vec3 d = mWorld - uCamPos;
          float cy = cos(uYaw), sy = sin(uYaw);
          float cp = cos(uPitch), sp = sin(uPitch);
          float right = d.x * sy - d.y * cy;
          float fwdHoriz = d.x * cy + d.y * sy;
          float depth = fwdHoriz * cp - d.z * sp;
          float up = fwdHoriz * sp + d.z * cp;
          float nearP = 0.6;
          float farP = 600.0;
          float zNdc = (depth * (farP + nearP) - 2.0 * farP * nearP) / (farP - nearP);
          gl_Position = vec4((right * uFov) / uAspectRatio, up * uFov, zNdc, depth);
          vUv = aUv;
          vec3 lightDir = normalize(vec3(0.45, 0.35, 0.82));
          vShade = clamp(0.68 + 0.42 * max(dot(normalize(aNorm), lightDir), 0.2), 0.55, 1.25);
        }
      `;
      const fsSrc = `
        precision mediump float;
        uniform sampler2D uTex;
        uniform int uHasTex;
        uniform int uAlphaTest;
        varying vec2 vUv;
        varying float vShade;
        void main() {
          vec4 base = uHasTex == 1 ? texture2D(uTex, vUv) : vec4(0.32, 0.42, 0.56, 1.0);
          if (uAlphaTest == 1 && base.a < 0.35) discard;
          gl_FragColor = vec4(base.rgb * vShade, 1.0);
        }
      `;
      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      const texCache = {};
      const getGlTex = (texPath) => {
        if (!texPath) return null;
        if (texCache[texPath]) return texCache[texPath];
        const tex = gl.createTexture();
        const rec = { tex, ready: false };
        texCache[texPath] = rec;
        const img = new Image();
        img.onload = () => {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          rec.ready = true;
          if (is3dOpen) requestAnimationFrame(drawEncounter3D);
        };
        img.src = `/api/wmo-texture?path=${encodeURIComponent(texPath)}&expansion=${encodeURIComponent(curExp || 'V3')}`;
        return rec;
      };
      glState = {
        gl, prog,
        aPos: gl.getAttribLocation(prog, 'aPos'),
        aNorm: gl.getAttribLocation(prog, 'aNorm'),
        aUv: gl.getAttribLocation(prog, 'aUv'),
        uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
        uModelPos: gl.getUniformLocation(prog, 'uModelPos'),
        uModelYaw: gl.getUniformLocation(prog, 'uModelYaw'),
        uModelScale: gl.getUniformLocation(prog, 'uModelScale'),
        npcMeshCache: {},
        uYaw: gl.getUniformLocation(prog, 'uYaw'),
        uPitch: gl.getUniformLocation(prog, 'uPitch'),
        uFov: gl.getUniformLocation(prog, 'uFov'),
        uAspectRatio: gl.getUniformLocation(prog, 'uAspectRatio'),
        uTex: gl.getUniformLocation(prog, 'uTex'),
        uHasTex: gl.getUniformLocation(prog, 'uHasTex'),
        uAlphaTest: gl.getUniformLocation(prog, 'uAlphaTest'),
        getGlTex,
        meshKey: null,
        vboPos: null, vboNorm: null, vboUv: null,
        gpuBatches: []
      };
      return glState;
    }

    function renderWmoWebGL(W, H, cx, cy, cz, scale) {
      const st = initWmoWebGL();
      if (!st || !glCvs3d) return false;
      glCvs3d.width = W;
      glCvs3d.height = H;
      const gl = st.gl;
      gl.viewport(0, 0, W, H);
      gl.clearColor(0.03, 0.045, 0.065, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!curWmoMesh || !curWmoMesh.ok || (wmo3dChk && !wmo3dChk.checked) || !Array.isArray(curWmoMesh.batches) || !curWmoMesh.batches.length) {
        return false;
      }
      if (st.meshKey !== curWmoMesh) {
        st.meshKey = curWmoMesh;
        const nV = curWmoMesh.verts.length;
        const posArr = new Float32Array(nV * 3);
        const normArr = new Float32Array(nV * 3);
        const uvArr = new Float32Array(nV * 2);
        for (let i = 0; i < nV; i++) {
          const v = curWmoMesh.verts[i];
          const n = (curWmoMesh.normals && curWmoMesh.normals[i]) || [0, 0, 1];
          const u = (curWmoMesh.uvs && curWmoMesh.uvs[i]) || [0, 0];
          posArr[i * 3] = v[0]; posArr[i * 3 + 1] = v[1]; posArr[i * 3 + 2] = v[2];
          normArr[i * 3] = n[0]; normArr[i * 3 + 1] = n[1]; normArr[i * 3 + 2] = n[2];
          uvArr[i * 2] = u[0]; uvArr[i * 2 + 1] = u[1];
        }
        st.vboPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, st.vboPos); gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.STATIC_DRAW);
        st.vboNorm = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, st.vboNorm); gl.bufferData(gl.ARRAY_BUFFER, normArr, gl.STATIC_DRAW);
        st.vboUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, st.vboUv); gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.STATIC_DRAW);
        st.gpuBatches = curWmoMesh.batches.map(b => {
          const ibo = gl.createBuffer();
          const idxArr = new Uint32Array(b.tris);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxArr, gl.STATIC_DRAW);
          return { tex: b.tex, blend: b.blend, ibo, count: idxArr.length };
        });
        gl.getExtension('OES_element_index_uint');
      }
      gl.useProgram(st.prog);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.bindBuffer(gl.ARRAY_BUFFER, st.vboPos); gl.enableVertexAttribArray(st.aPos); gl.vertexAttribPointer(st.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, st.vboNorm); gl.enableVertexAttribArray(st.aNorm); gl.vertexAttribPointer(st.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, st.vboUv); gl.enableVertexAttribArray(st.aUv); gl.vertexAttribPointer(st.aUv, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3f(st.uCamPos, camX, camY, camZ);
      gl.uniform3f(st.uModelPos, 0.0, 0.0, 0.0);
      gl.uniform1f(st.uModelYaw, 0.0);
      gl.uniform1f(st.uModelScale, 1.0);
      gl.uniform1f(st.uYaw, camYaw);
      gl.uniform1f(st.uPitch, camPitch);
      gl.uniform1f(st.uFov, 1.35 * camZoom);
      gl.uniform1f(st.uAspectRatio, Math.max(0.1, W / Math.max(1, H)));
      gl.uniform1i(st.uTex, 0);
      for (const gb of st.gpuBatches) {
        const tRec = st.getGlTex(gb.tex);
        if (tRec && tRec.ready) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tRec.tex);
          gl.uniform1i(st.uHasTex, 1);
        } else {
          gl.uniform1i(st.uHasTex, 0);
        }
        gl.uniform1i(st.uAlphaTest, gb.blend === 1 ? 1 : 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gb.ibo);
        gl.drawElements(gl.TRIANGLES, gb.count, gl.UNSIGNED_INT, 0);
      }
      return true;
    }


    function getNpcGpuMesh(st, displayId) {
      if (!displayId || displayId <= 0) return null;
      const k = `${curExp || 'V3'}:${displayId}`;
      if (st.npcMeshCache[k]) return st.npcMeshCache[k];
      const entry = { ready: false };
      st.npcMeshCache[k] = entry;
      fetch(`/api/wowee-npc-mesh?display_id=${encodeURIComponent(displayId)}&expansion=${encodeURIComponent(curExp || 'V3')}`)
        .then(r => r.ok ? r.json() : null)
        .then(m => {
          if (!m || !m.ok || !Array.isArray(m.verts) || !m.tris || !m.tris.length) return;
          const gl = st.gl;
          const nV = m.verts.length;
          const posArr = new Float32Array(nV * 3);
          const normArr = new Float32Array(nV * 3);
          const uvArr = new Float32Array(nV * 2);
          const lb = String.fromCharCode(91), rb = String.fromCharCode(93);
          for (let i = 0; i < nV; i++) {
            const v = m.verts[i];
            const n = m.normals[i] || Array.of(0, 0, 1);
            const u = m.uvs[i] || Array.of(0, 0);
            posArr[i * 3] = v[0]; posArr[i * 3 + 1] = v[1]; posArr[i * 3 + 2] = v[2];
            normArr[i * 3] = n[0]; normArr[i * 3 + 1] = n[1]; normArr[i * 3 + 2] = n[2];
            uvArr[i * 2] = u[0]; uvArr[i * 2 + 1] = u[1];
          }
          entry.vboPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, entry.vboPos); gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.STATIC_DRAW);
          entry.vboNorm = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, entry.vboNorm); gl.bufferData(gl.ARRAY_BUFFER, normArr, gl.STATIC_DRAW);
          entry.vboUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, entry.vboUv); gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.STATIC_DRAW);
          const srcBatches = Array.isArray(m.batches) && m.batches.length ? m.batches : [{ tex: m.tex || '', blend: 0, tris: m.tris }];
          entry.batches = srcBatches.map(b => {
            const ibo = gl.createBuffer();
            const idxArr = new Uint32Array(b.tris);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxArr, gl.STATIC_DRAW);
            return { tex: b.tex || m.tex || '', blend: Number(b.blend || 0), ibo, count: idxArr.length };
          });
          entry.scale = Number(m.scale || 1.0);
          entry.ready = true;
          if (is3dOpen) requestAnimationFrame(drawEncounter3D);
        })
        .catch(() => {});
      return entry;
    }

    function renderNpcsWebGL(cutoffT) {
      const st = initWmoWebGL();
      if (!st || (npcs3dChk && !npcs3dChk.checked)) return;
      const gl = st.gl;
      gl.useProgram(st.prog);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      for (const tr of curTracks3D) {
        if ((tr.role !== 'boss' && tr.role !== 'add') || !tr.display_id) continue;
        if (tr.role === 'boss' && boss3dChk && !boss3dChk.checked) continue;
        if (tr.role === 'add' && adds3dChk && !adds3dChk.checked) continue;
        const vis = tr.pts.filter(p => p[0] <= cutoffT + 0.01);
        if (!vis.length) continue;
        const cur = vis[vis.length - 1];
        const prev = vis.length >= 2 ? vis[vis.length - 2] : cur;
        const dx = cur[1] - prev[1], dy = cur[2] - prev[2];
        const facing = (Math.hypot(dx, dy) > 0.05) ? Math.atan2(dy, dx) : 0.0;
        const mesh = getNpcGpuMesh(st, tr.display_id);
        if (!mesh || !mesh.ready || !mesh.batches) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboPos); gl.enableVertexAttribArray(st.aPos); gl.vertexAttribPointer(st.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboNorm); gl.enableVertexAttribArray(st.aNorm); gl.vertexAttribPointer(st.aNorm, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vboUv); gl.enableVertexAttribArray(st.aUv); gl.vertexAttribPointer(st.aUv, 2, gl.FLOAT, false, 0, 0);
        gl.uniform3f(st.uModelPos, cur[1], cur[2], cur[3]);
        gl.uniform1f(st.uModelYaw, facing);
        gl.uniform1f(st.uModelScale, mesh.scale);
        // Pass 1: Solid / Alpha-key armor & bones; Pass 2: Additive cyan fire & glow
        for (const passGlow of [false, true]) {
          for (const b of mesh.batches) {
            const isGlow = b.blend >= 2;
            if (isGlow !== passGlow) continue;
            if (isGlow) {
              gl.enable(gl.BLEND);
              gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
              gl.depthMask(false);
            } else {
              gl.disable(gl.BLEND);
              gl.depthMask(true);
            }
            const tRec = st.getGlTex(b.tex);
            if (tRec && tRec.ready) {
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, tRec.tex);
              gl.uniform1i(st.uHasTex, 1);
            } else {
              gl.uniform1i(st.uHasTex, 0);
            }
            gl.uniform1i(st.uAlphaTest, b.blend === 1 ? 1 : 0);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibo);
            gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, 0);
          }
        }
      }
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }

    function drawEncounter3D() {
      if (!cvs3d || !is3dOpen) return;
      const rect = cvs3d.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cvs3d.width = Math.floor(rect.width * (window.devicePixelRatio || 1));
        cvs3d.height = Math.floor(rect.height * (window.devicePixelRatio || 1));
      }
      const ctx = cvs3d.getContext('2d');
      const W = cvs3d.width, H = cvs3d.height;
      ctx.clearRect(0, 0, W, H);
      if (!curTracks3D.length) {
        ctx.fillStyle = '#8b949e'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('No hay coordenadas 3D registradas para este encuentro.', W / 2, H / 2);
        return;
      }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity, minT = Infinity, maxT = -Infinity;
      curTracks3D.forEach(tr => tr.pts.forEach(([t, x, y, z]) => {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        if (t < minT) minT = t;
        if (t > maxT) maxT = t;
      }));
      if (!Number.isFinite(minT)) { minT = 0; maxT = 1; }
      const durT = Math.max(0.5, maxT - minT);
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
      const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 12);
      const scale = (Math.min(W, H) * 0.42 * camZoom) / span;
      const encKey = `${curMapId}:${cx.toFixed(1)},${cy.toFixed(1)},${cz.toFixed(1)}`;
      if (camInitKey !== encKey) {
        camInitKey = encKey;
        camYaw = 0.78; camPitch = 0.38; camZoom = 1.0;
        camX = cx - 26; camY = cy - 26; camZ = cz + 14;
      }
      const cosY = Math.cos(camYaw), sinY = Math.sin(camYaw), cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
      const fov = 1.35 * camZoom;
      const aspRatio = Math.max(0.1, W / Math.max(1, H));
      const proj = (x, y, z) => {
        const dx = x - camX, dy = y - camY, dz = z - camZ;
        const right = dx * sinY - dy * cosY;
        const fwdHoriz = dx * cosY + dy * sinY;
        const depth = fwdHoriz * cosP - dz * sinP;
        const up = fwdHoriz * sinP + dz * cosP;
        if (depth <= 0.6) return [-9999, -9999];
        const ndcX = (right * fov) / (depth * aspRatio);
        const ndcY = (up * fov) / depth;
        return [W * 0.5 * (1 + ndcX), H * 0.5 * (1 - ndcY)];
      };
      if (!curWmoMesh && curMapId && !window._ctFetchingWmo) {
        window._ctFetchingWmo = true;
        fetchWmoRoomIfNeeded().finally(() => { window._ctFetchingWmo = false; });
      }
      const didWebgl = renderWmoWebGL(W, H, cx, cy, cz, scale);
      // Fallback wireframe only if WebGL batches are unavailable
      if (!didWebgl)
      if (curWmoMesh && curWmoMesh.ok && (!wmo3dChk || wmo3dChk.checked) && Array.isArray(curWmoMesh.verts) && Array.isArray(curWmoMesh.edges)) {
        ctx.strokeStyle = 'rgba(88, 166, 255, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const vs = curWmoMesh.verts;
        const R2 = 145 * 145;
        for (let i = 0; i < curWmoMesh.edges.length; i++) {
          const e = curWmoMesh.edges[i];
          const v0 = vs[e[0]], v1 = vs[e[1]];
          if (!v0 || !v1) continue;
          const d0 = (v0[0] - cx) ** 2 + (v0[1] - cy) ** 2;
          const d1 = (v1[0] - cx) ** 2 + (v1[1] - cy) ** 2;
          if (d0 > R2 || d1 > R2) continue;
          const p0 = proj(v0[0], v0[1], v0[2]), p1 = proj(v1[0], v1[1], v1[2]);
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
        }
        ctx.stroke();
      }
      // Draw ground grid
      ctx.strokeStyle = 'rgba(48,54,61,0.45)'; ctx.lineWidth = 1;
      const step = Math.max(5, Math.round(span / 8));
      for (let g = -4; g <= 4; g++) {
        const a1 = proj(cx + g * step, cy - 4 * step, minZ), b1 = proj(cx + g * step, cy + 4 * step, minZ);
        ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke();
        const a2 = proj(cx - 4 * step, cy + g * step, minZ), b2 = proj(cx + 4 * step, cy + g * step, minZ);
        ctx.beginPath(); ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
      }
      const frac = Number(slider3d.value || 100) / 100;
      const elapsed = durT * frac;
      const cutoffT = minT + elapsed;
      renderNpcsWebGL(cutoffT);
      time3d.textContent = `${elapsed.toFixed(1)}s / ${durT.toFixed(1)}s`;
      const COLORS = { boss: '#ff7b72', add: '#e3b341', player: '#3fb950' };
      curTracks3D.forEach(tr => {
        const vis = tr.pts.filter(p => p[0] <= cutoffT + 0.01);
        if (!vis.length) return;
        const col = COLORS[tr.role] || '#8b949e';
        const showTrail = (tr.role === 'boss') ? (!bossTrailChk || bossTrailChk.checked)
                        : (tr.role === 'add') ? (!addsTrailChk || addsTrailChk.checked)
                        : (!playersTrailChk || playersTrailChk.checked);
        if (showTrail) {
        ctx.strokeStyle = col; ctx.lineWidth = tr.role === 'boss' ? 2.6 : 1.4;
        ctx.beginPath();
        vis.forEach((p, idx) => {
          const [sx, sy] = proj(p[1], p[2], p[3]);
          if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
        }
        const last = vis[vis.length - 1];
        const [lx, ly] = proj(last[1], last[2], last[3]);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(lx, ly, tr.role === 'boss' ? 5.5 : 3.8, 0, Math.PI * 2); ctx.fill();
        if (!names3dChk || names3dChk.checked) {
          ctx.fillStyle = tr.role === 'boss' ? '#ff7b72' : (tr.role === 'add' ? '#e3b341' : '#7ee787');
          ctx.font = tr.role === 'boss' ? 'bold 12px monospace' : '11px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(tr.label, lx + 7, ly + 4);
        }
      });
    }

    function update3dDebugPanel() {
      if (!dbg3dBox || !dbg3dPre) return;
      const show = !!(dbg3dChk && dbg3dChk.checked);
      dbg3dBox.style.display = show ? 'block' : 'none';
      if (!show) return;
      const dump = {
        timeline: curTimelineDbg || 'Sin datos de timeline aun',
        wmo_room: curWmoDbg || (curMapId ? 'Pendiente de pedir /api/wmo-room' : 'curMapId es null (no se detecto Map ID)'),
      };
      dbg3dPre.textContent = JSON.stringify(dump, null, 2);
    }

    async function fetchWmoRoomIfNeeded() {
      if (curWmoMesh) { update3dDebugPanel(); return; }
      if (!curMapId || !curTracks3D.length) {
        curWmoDbg = { skipped: true, reason: !curMapId ? 'curMapId es null' : 'curTracks3D vacio' };
        update3dDebugPanel();
        return;
      }
      const refTr = curTracks3D.find(t => t.role === 'boss') || curTracks3D[0];
      if (!refTr || !refTr.pts || !refTr.pts.length) return;
      const [, rx, ry, rz] = refTr.pts[0];
      const dbgFlag = (dbg3dChk && dbg3dChk.checked) ? 1 : 0;
      try {
        const r = await fetch(`/api/wmo-room?map_id=${encodeURIComponent(curMapId)}&x=${rx}&y=${ry}&z=${rz}&expansion=${encodeURIComponent(curExp)}&debug=${dbgFlag}`);
        if (r.ok) {
          curWmoMesh = await r.json();
          curWmoDbg = curWmoMesh.debug || { ok: curWmoMesh.ok, reason: curWmoMesh.reason };
        } else {
          curWmoDbg = { http_error: r.status, text: await r.text() };
        }
      } catch (e) {
        curWmoDbg = { fetch_error: String(e) };
      }
      update3dDebugPanel();
      if (is3dOpen) requestAnimationFrame(drawEncounter3D);
    }

    let dragMode = null, lastMX = 0, lastMY = 0;
    cvs3d.oncontextmenu = (e) => e.preventDefault();
    cvs3d.onmousedown = (e) => {
      dragMode = (e.button === 2 || e.button === 1 || e.shiftKey) ? 'pan' : 'orbit';
      lastMX = e.clientX; lastMY = e.clientY;
      cvs3d.style.cursor = 'grabbing';
    };
    window.addEventListener('mouseup', () => { dragMode = null; if (cvs3d) cvs3d.style.cursor = 'grab'; });
    let rafPending = false;
    window.addEventListener('mousemove', (e) => {
      if (!dragMode || !is3dOpen) return;
      const ddx = e.clientX - lastMX, ddy = e.clientY - lastMY;
      lastMX = e.clientX; lastMY = e.clientY;
      if (dragMode === 'pan') {
        const cy = Math.cos(camYaw), sy = Math.sin(camYaw);
        camX += (-ddx * sy) * 0.18;
        camY += (ddx * cy) * 0.18;
        camZ += ddy * 0.18;
      } else {
        camYaw += ddx * 0.008;
        camPitch = Math.max(-1.4, Math.min(1.4, camPitch + ddy * 0.008));
      }
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(() => { rafPending = false; drawEncounter3D(); });
      }
    });
    window.addEventListener('keydown', (e) => {
      if (!is3dOpen || document.activeElement === filterInp) return;
      const k = e.key.toLowerCase();
      let moved = true;
      const spd = 2.8;
      const fwdX = Math.cos(camYaw) * Math.cos(camPitch), fwdY = Math.sin(camYaw) * Math.cos(camPitch), fwdZ = -Math.sin(camPitch);
      const rightX = Math.sin(camYaw), rightY = -Math.cos(camYaw);
      if (k === 'w' || e.key === 'ArrowUp') { camX += fwdX * spd; camY += fwdY * spd; camZ += fwdZ * spd; }
      else if (k === 's' || e.key === 'ArrowDown') { camX -= fwdX * spd; camY -= fwdY * spd; camZ -= fwdZ * spd; }
      else if (k === 'd' || e.key === 'ArrowRight') { camX += rightX * spd; camY += rightY * spd; }
      else if (k === 'a' || e.key === 'ArrowLeft') { camX -= rightX * spd; camY -= rightY * spd; }
      else if (k === 'e') { camZ += spd * 0.8; }
      else if (k === 'q') { camZ -= spd * 0.8; }
      else { moved = false; }
      if (moved) { e.preventDefault(); drawEncounter3D(); }
    });
    if (reset3dBtn) reset3dBtn.onclick = () => { camInitKey = ''; drawEncounter3D(); };
    cvs3d.onwheel = (e) => {
      e.preventDefault();
      const dStep = e.deltaY < 0 ? 4.5 : -4.5;
      camX += Math.cos(camYaw) * Math.cos(camPitch) * dStep;
      camY += Math.sin(camYaw) * Math.cos(camPitch) * dStep;
      camZ += -Math.sin(camPitch) * dStep;
      drawEncounter3D();
    };
    slider3d.oninput = () => { updateRightTimelineHighlight(); drawEncounter3D(); };
        if (vertTrack) {
      let scrubbingVert = false;
      const scrubToClientY = (clientY) => {
        const rect = vertTrack.getBoundingClientRect();
        if (rect.height <= 0) return;
        const pct = Math.max(0, Math.min(100, Math.round(((clientY - rect.top) / rect.height) * 100)));
        slider3d.value = String(pct);
        updateRightTimelineHighlight();
        if (!is3dOpen) {
          is3dOpen = true;
          bodyEl.style.display = 'none';
          wrap3d.style.display = 'flex';
          btn3d.textContent = 'Ver Timeline';
        }
        requestAnimationFrame(drawEncounter3D);
      };
      vertTrack.onmousedown = (e) => { scrubbingVert = true; scrubToClientY(e.clientY); };
      window.addEventListener('mouseup', () => { scrubbingVert = false; });
      window.addEventListener('mousemove', (e) => { if (scrubbingVert) scrubToClientY(e.clientY); });
    }
    if (leftCatSel) leftCatSel.onchange = renderLeftCards;
    if (layers3dBtn && layers3dMenu) {
      layers3dBtn.onclick = (e) => {
        e.stopPropagation();
        layers3dMenu.style.display = (layers3dMenu.style.display === 'flex') ? 'none' : 'flex';
      };
      layers3dMenu.onclick = (e) => e.stopPropagation();
      modal.addEventListener('click', () => { layers3dMenu.style.display = 'none'; });
    }
    if (boss3dChk) boss3dChk.onchange = drawEncounter3D;
    if (adds3dChk) adds3dChk.onchange = drawEncounter3D;
    if (players3dChk) players3dChk.onchange = drawEncounter3D;
    if (bossTrailChk) bossTrailChk.onchange = drawEncounter3D;
    if (addsTrailChk) addsTrailChk.onchange = drawEncounter3D;
    if (playersTrailChk) playersTrailChk.onchange = drawEncounter3D;
    if (names3dChk) names3dChk.onchange = drawEncounter3D;
    if (wmo3dChk) wmo3dChk.onchange = drawEncounter3D;
    if (npcs3dChk) npcs3dChk.onchange = drawEncounter3D;
    if (dbg3dChk) dbg3dChk.onchange = () => { update3dDebugPanel(); if (dbg3dChk.checked && !curWmoMesh) fetchWmoRoomIfNeeded(); };
    if (dbg3dCopy) dbg3dCopy.onclick = () => navigator.clipboard && navigator.clipboard.writeText(dbg3dPre.textContent || '');
    play3d.onclick = () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; play3d.textContent = 'Play'; return; }
      if (Number(slider3d.value) >= 100) slider3d.value = '0';
      play3d.textContent = 'Pause';
      playTimer = setInterval(() => {
        const cur = Number(slider3d.value);
        if (cur >= 100) { clearInterval(playTimer); playTimer = null; play3d.textContent = 'Play'; return; }
        const spd = Number(speed3dSel ? speed3dSel.value : 1) || 1;
        const ptsAll = curTracks3D.flatMap(t => t.pts);
        const spanT = ptsAll.length ? Math.max(1, Math.max(...ptsAll.map(p => p[0])) - Math.min(...ptsAll.map(p => p[0]))) : 60;
        const deltaPct = Math.max(0.02, (0.06 * spd / spanT) * 100);
        slider3d.value = String(Math.min(100, cur + deltaPct));
        updateRightTimelineHighlight();
        drawEncounter3D();
      }, 60);
    };
    btn3d.onclick = () => {
      is3dOpen = !is3dOpen;
      bodyEl.style.display = is3dOpen ? 'none' : 'block';
      wrap3d.style.display = is3dOpen ? 'flex' : 'none';
      btn3d.textContent = is3dOpen ? 'Ver Timeline' : 'Vista 3D';
      if (is3dOpen) drawEncounter3D();
    };

    if (mainDbgBtn) mainDbgBtn.onclick = () => { mainDbgPanel.style.display = mainDbgPanel.style.display === 'none' ? 'block' : 'none'; };
    if (mainDbgCopy) mainDbgCopy.onclick = () => navigator.clipboard && navigator.clipboard.writeText(mainDbgPre.textContent || '');
    
    goBtn.onclick = () => loadNpcTimeline(filterInp.value);
    filterInp.onkeydown = (e) => { if (e.key === 'Enter') loadNpcTimeline(filterInp.value); };
    npcSel.onchange = () => { if (npcSel.value) { filterInp.value = npcSel.value; loadNpcTimeline(npcSel.value); } };
    catSel.onchange = renderEvents;
    copyBtn.onclick = async () => {
      const lines = [`=== ${curNpcTitle} ===`].concat(curEvents.map(e => `[+${Number(e.t).toFixed(1)}s] ${e.title} (Pkt #${e.pkt})`));
      await navigator.clipboard.writeText(lines.join('\n'));
      copyBtn.textContent = 'Copiado!';
      setTimeout(() => { copyBtn.textContent = 'Copiar Resumen'; }, 1500);
    };

    try {
      const r = await fetch(`/api/capture-creature-timeline?file_id=${encodeURIComponent(fid)}`);
      const d = await r.json();
      allNpcs = d.npcs || [];
      npcSel.innerHTML = '<option value="">-- Elegir Top NPC --</option>' + allNpcs.map(n => `<option value="${n.entry}">[${n.entry}] ${n.name || 'Creature'} (${n.hits})</option>`).join('');
      if (presetEntry) {
        npcSel.value = String(presetEntry);
        loadNpcTimeline(presetEntry);
      }
    } catch (e) {
      bodyEl.innerHTML = `<div style="color:#f85149;">Error: ${e.message}</div>`;
    }
  }

  function injectTimelineToolTab() {
    const tabsBar = document.getElementById('tools-quick-tabs');
    if (tabsBar && !document.getElementById('tab-tools-creature-timeline')) {
      const a = document.createElement('a');
      a.id = 'tab-tools-creature-timeline';
      a.href = '/timeline';
      a.textContent = (typeof window.t === 'function' ? window.t('Creature Timeline') : 'Creature Timeline');
      if (window.location.pathname === '/timeline') a.setAttribute('aria-current', 'page');
      a.onclick = (e) => { e.preventDefault(); history.pushState(null, '', '/timeline'); openCreatureTimelineModal(); };
      tabsBar.appendChild(a);
    }
  }
  setInterval(injectTimelineToolTab, 800);
  if (window.location.pathname === '/timeline') { setTimeout(() => openCreatureTimelineModal(), 400); }
})();
