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

  async function openCreatureTimelineModal(presetEntry = null) {
    const fid = window.currentSelectedFileId || (typeof currentFileId !== 'undefined' ? currentFileId : (typeof selectedFileId !== 'undefined' ? selectedFileId : null));
    if (!fid) return;

    // Detect if user already searched a Unit Entry in search filters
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
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100004;align-items:center;justify-content:center;padding:20px;';
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:960px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <h3 style="margin:0;font-size:16px;color:#3fb950;">Creature Behavior Timeline</h3>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <input type="text" id="ct-npc-filter" placeholder="ID NPC (ej. 10000)..." value="${presetEntry || ''}" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;width:145px;">
          <button type="button" id="ct-go-btn" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#3fb950;color:#3fb950;font-weight:bold;">Analizar ID</button>
          <select id="ct-npc-sel" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;max-width:250px;"><option value="">Cargando Top NPCs...</option></select>
          <select id="ct-cat-sel" style="background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;">
            <option value="all">Todos los eventos</option>
            <option value="combat">Combate / Aggro / HP</option>
            <option value="spell">Hechizos y Auras</option>
            <option value="move">Movimiento y Teleports</option>
            <option value="text">Textos / Emotes / Sonidos</option>
          </select>
          <button type="button" id="ct-copy-btn" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">Copiar Resumen</button>
          <button type="button" id="ct-close-btn" class="secondary" style="padding:4px 10px;font-size:12px;">Cerrar</button>
        </div>
      </div>
      <div id="ct-body" style="max-height:66vh;overflow-y:auto;background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:12px;font-size:12.5px;">Selecciona un NPC de la lista o escribe su Entry ID y pulsa Analizar ID.</div>
    </div>`;

    modal.querySelector('#ct-close-btn').onclick = () => { modal.style.display = 'none'; };
    const npcSel = modal.querySelector('#ct-npc-sel'), filterInp = modal.querySelector('#ct-npc-filter'), goBtn = modal.querySelector('#ct-go-btn'), catSel = modal.querySelector('#ct-cat-sel'), bodyEl = modal.querySelector('#ct-body'), copyBtn = modal.querySelector('#ct-copy-btn');
    let allNpcs = [], curEvents = [], curNpcTitle = '';

    const CAT_STYLE = {
      spawn:  { icon: '🟢', color: '#3fb950' },
      combat: { icon: '⚔️', color: '#f85149' },
      spell:  { icon: '✨', color: '#d2a8ff' },
      move:   { icon: '🌀', color: '#58a6ff' },
      text:   { icon: '💬', color: '#e3b341' },
      death:  { icon: '💀', color: '#8b949e' }
    };

    function renderEvents() {
      const cat = catSel.value || 'all';
      const filtered = cat === 'all' ? curEvents : curEvents.filter(e => e.cat === cat);
      if (!filtered.length) {
        bodyEl.innerHTML = '<div style="color:#8b949e;padding:20px;text-align:center;">No hay eventos registrados para este NPC con el filtro actual.</div>';
        return;
      }
      bodyEl.innerHTML = filtered.map(ev => {
        const st = CAT_STYLE[ev.cat] || { icon: '•', color: '#c9d1d9' };
        return `<div style="display:flex;gap:10px;align-items:baseline;padding:5px 6px;border-bottom:1px solid #161b22;font-family:monospace;">
          <span style="color:#8b949e;min-width:64px;text-align:right;">+${Number(ev.t).toFixed(1)}s</span>
          <span>${st.icon}</span>
          <span style="color:${st.color};flex:1;">${ev.title}</span>
          <span style="color:#6e7681;font-size:11px;">Pkt #${ev.pkt}</span>
        </div>`;
      }).join('');
    }

    async function loadNpcTimeline(entryId) {
      const cleanId = String(entryId || '').trim();
      if (!/^\d+$/.test(cleanId)) return;
      bodyEl.innerHTML = `<div style="color:#8b949e;padding:20px;text-align:center;">Reconstruyendo cronología del NPC ${cleanId}...</div>`;
      const r = await fetch(`/api/capture-creature-timeline?file_id=${encodeURIComponent(fid)}&entry=${encodeURIComponent(cleanId)}`);
      const d = await r.json();
      curEvents = d.events || [];
      curNpcTitle = `NPC ${d.entry}${d.name ? ` (${d.name})` : ''}`;
      renderEvents();
    }

    goBtn.onclick = () => loadNpcTimeline(filterInp.value);
    filterInp.onkeydown = (e) => { if (e.key === 'Enter') loadNpcTimeline(filterInp.value); };
    npcSel.onchange = () => { if (npcSel.value) { filterInp.value = npcSel.value; loadNpcTimeline(npcSel.value); } };
    catSel.onchange = renderEvents;
    copyBtn.onclick = async () => {
      const lines = [`=== ${curNpcTitle} ===`].concat(curEvents.map(e => `[+${Number(e.t).toFixed(1)}s] ${e.title} (Pkt #${e.pkt})`));
      await navigator.clipboard.writeText(lines.join('\n'));
      copyBtn.textContent = '¡Copiado!';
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
})();
