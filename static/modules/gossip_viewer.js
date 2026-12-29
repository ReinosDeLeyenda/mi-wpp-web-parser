(function initGossipViewer() {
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
  async function openGossipModal() {
    if (typeof selectedFileId === 'undefined' || !selectedFileId) return;
    let modal = document.getElementById('wpp-gossip-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'wpp-gossip-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:100005;align-items:center;justify-content:center;padding:18px;';
      modal.onclick = e => { if (e.target === modal) modal.style.display = 'none'; };
      document.body.appendChild(modal);
    }
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:960px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.85);display:flex;flex-direction:column;gap:12px;max-height:92vh;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#e3b341;">${_t('Gossip Browser')}</h3><button type="button" id="gsp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div><div id="gsp-status" style="color:#8b949e;font-size:13px;">${_t('Buscando diálogos Gossip en la captura...')}</div></div>`;
    modal.style.display = 'flex';
    modal.querySelector('#gsp-close-btn').onclick = () => { modal.style.display = 'none'; };
    try {
      const res = await fetch(`/api/capture-gossip?file_id=${encodeURIComponent(selectedFileId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error');
      const menus = data.menus || [];
      if (!menus.length) { modal.querySelector('#gsp-status').textContent = _t('No se encontraron paquetes SMSG_GOSSIP_MESSAGE en esta captura.'); return; }
      const opts = menus.map((m, i) => `<option value="${i}">#${i + 1} · NPC ${m.npc_entry} · Menu ${m.menu_id} · TextID ${m.text_id}${m.seen_count > 1 ? ` (x${m.seen_count})` : ''} (Pkt #${m.pkt})</option>`).join('');
      const box = modal.firstElementChild;
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;"><h3 style="margin:0;font-size:17px;color:#e3b341;">${_t('Gossip Browser')} (${menus.length})</h3><div style="display:flex;gap:8px;"><button type="button" id="gsp-copy-sql" class="secondary" style="padding:4px 11px;font-size:12px;border-color:#58a6ff;color:#58a6ff;">${_t('Copiar SQL')}</button><button type="button" id="gsp-close-btn" class="secondary" style="padding:4px 12px;">${_t('Cerrar')}</button></div></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;"><select id="gsp-menu-select" style="flex:1;min-width:260px;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 9px;font-size:12.5px;">${opts}</select></div><div id="gsp-parchment-host" style="overflow-y:auto;display:flex;justify-content:center;padding:8px 0;"></div>`;
      box.querySelector('#gsp-close-btn').onclick = () => { modal.style.display = 'none'; };
      const sel = box.querySelector('#gsp-menu-select'), host = box.querySelector('#gsp-parchment-host');
      const fmtMoney = c => { const v = Number(c || 0); if (!v) return 'Free'; const g = Math.floor(v / 10000), s = Math.floor((v % 10000) / 100), cp = v % 100; return [g ? `${g}g` : '', s ? `${s}s` : '', cp ? `${cp}c` : ''].filter(Boolean).join(' '); };
      let curMenu = menus[0];
      function renderMenu(idx) {
        curMenu = menus[idx] || menus[0];
        const qHtml = (curMenu.quests || []).map(q => `<div style="display:flex;align-items:center;gap:7px;padding:4px 6px;border-radius:4px;color:#4a2500;font-weight:600;"><span style="color:#b8860b;font-weight:900;font-size:15px;">!</span><span>${q.title || ('Quest #' + q.quest_id)}</span><span style="margin-left:auto;font-size:11px;opacity:0.65;">[${q.quest_id}]</span></div>`).join('');
        const oHtml = (curMenu.options || []).map((o, oi) => {
          const ico = ICON_MAP[String(o.icon)] || '💬';
          const outTag = o.outcome ? `<span style="margin-left:6px;background:#1f6feb;color:#fff;border-radius:10px;padding:1px 7px;font-size:10.5px;">${o.outcome.type === 'vendor' ? `Shop (${o.outcome.items.length})` : o.outcome.type === 'trainer' ? `Trainer (${o.outcome.spells.length})` : o.outcome.type === 'submenu' ? `Menu ${o.outcome.menu_id}` : 'Taxi'}</span>` : '';
          const clickedTag = o.clicked ? `<span style="margin-left:auto;background:#2ea043;color:#fff;border-radius:10px;padding:1px 7px;font-size:10.5px;">${_t('Elegida en sniff')}</span>` : '';
          return `<div class="gsp-opt-row" data-opt-idx="${oi}" style="display:flex;align-items:center;gap:8px;padding:5px 7px;border-radius:5px;cursor:pointer;color:#2b1700;" onmouseover="this.style.background='rgba(120,75,15,0.16)'" onmouseout="this.style.background='transparent'"><span>${ico}</span><span>${o.text || ('Option #' + o.index)}</span>${outTag}${clickedTag}</div>`;
        }).join('');
        host.innerHTML = `<div style="width:100%;max-width:460px;background:linear-gradient(180deg,#f5e7b8 0%,#e7d298 100%);border:4px solid #5c3a14;border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,0.85),inset 0 0 24px rgba(120,75,20,0.35);color:#2b1700;font-family:Georgia,'Times New Roman',serif;overflow:hidden;"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #7c5222;font-weight:bold;font-size:14px;"><span>NPC Entry: ${curMenu.npc_entry}</span><span style="font-size:11px;color:#d6b87c;font-family:monospace;">Menu ${curMenu.menu_id} · Text ${curMenu.text_id}</span></div><div style="padding:16px 18px;min-height:240px;display:flex;flex-direction:column;gap:12px;"><div style="font-size:14px;line-height:1.48;color:#231200;">${formatWowGreeting(curMenu.greeting)}</div>${qHtml ? `<div style="border-top:1px solid rgba(92,58,20,0.28);padding-top:8px;display:grid;gap:3px;">${qHtml}</div>` : ''}${oHtml ? `<div style="border-top:1px solid rgba(92,58,20,0.28);padding-top:8px;display:grid;gap:3px;">${oHtml}</div>` : ''}</div><div style="background:#3a220b;padding:7px 14px;display:flex;justify-content:space-between;align-items:center;border-top:2px solid #7c5222;"><span style="font-size:11px;color:#d6b87c;font-family:monospace;">Pkt #${curMenu.pkt}</span><button type="button" id="gsp-goodbye-btn" style="background:linear-gradient(180deg,#8b1e1e 0%,#5a0f0f 100%);color:#ffd100;border:1px solid #c9973e;border-radius:4px;padding:3px 16px;font-family:Georgia,serif;font-weight:bold;cursor:pointer;">Goodbye</button></div></div>`;
        host.querySelector('#gsp-goodbye-btn').onclick = () => { modal.style.display = 'none'; };
        host.querySelectorAll('.gsp-opt-row').forEach(el => {
          const oi = parseInt(el.dataset.optIdx, 10), opt = (curMenu.options || [])[oi];
          el.onclick = () => {
            if (opt && opt.outcome && opt.outcome.type === 'vendor') {
              const cards = opt.outcome.items.map(it => `<div style="background:#1c2128;border:1px solid #30363d;border-radius:6px;padding:7px 9px;display:flex;flex-direction:column;gap:3px;"><div style="display:flex;justify-content:space-between;"><a href="https://wowhead.com{it.item_id}" target="_blank" rel="noopener noreferrer" style="color:#58a6ff;font-weight:bold;text-decoration:none;font-family:monospace;">Item #${it.item_id}</a><span style="color:#8b949e;font-size:11px;">Slot ${it.slot}</span></div><div style="font-size:11.5px;color:#e3b341;font-family:monospace;">${fmtMoney(it.price)}${it.ext_cost ? ` + ExtCost #${it.ext_cost}` : ''}</div><div style="font-size:11px;color:#8b949e;">Stock: ${it.max_count < 0 ? 'Unlimited' : it.max_count}</div></div>`).join('');
              host.innerHTML = `<div style="width:100%;max-width:560px;background:#161b22;border:2px solid #7c5222;border-radius:10px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.85);"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;"><strong>Vendor Shop · NPC ${curMenu.npc_entry} (${opt.outcome.items.length} items)</strong><button type="button" id="gsp-back-menu" class="secondary" style="padding:3px 10px;font-size:11.5px;">Back to Gossip</button></div><div style="padding:12px;display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-height:360px;overflow-y:auto;">${cards}</div><div style="background:#0d1117;padding:6px 12px;font-size:11px;color:#8b949e;font-family:monospace;">SMSG_LIST_INVENTORY · Pkt #${opt.outcome.pkt}</div></div>`;
              host.querySelector('#gsp-back-menu').onclick = () => renderMenu(idx);
              return;
            }
            if (opt && opt.outcome && opt.outcome.type === 'trainer') {
              const rows = opt.outcome.spells.map(sp => `<div style="display:flex;justify-content:space-between;padding:5px 8px;border-bottom:1px solid #21262d;font-family:monospace;font-size:12px;"><a href="https://wowhead.com{sp.spell_id}" target="_blank" rel="noopener noreferrer" style="color:#d2a8ff;text-decoration:none;">Spell #${sp.spell_id}</a><span style="color:#8b949e;">Lvl ${sp.req_level}</span><span style="color:#e3b341;">${fmtMoney(sp.cost)}</span></div>`).join('');
              host.innerHTML = `<div style="width:100%;max-width:520px;background:#161b22;border:2px solid #7c5222;border-radius:10px;overflow:hidden;"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;"><strong>Trainer List · NPC ${curMenu.npc_entry} (${opt.outcome.spells.length})</strong><button type="button" id="gsp-back-menu" class="secondary" style="padding:3px 10px;font-size:11.5px;">Back to Gossip</button></div><div style="max-height:360px;overflow-y:auto;">${rows}</div></div>`;
              host.querySelector('#gsp-back-menu').onclick = () => renderMenu(idx);
              return;
            }
            if (opt && opt.outcome && opt.outcome.type === 'submenu') {
              const tIdx = menus.findIndex(m => m.npc_entry === curMenu.npc_entry && String(m.menu_id) === String(opt.outcome.menu_id));
              if (tIdx >= 0) { sel.value = String(tIdx); renderMenu(tIdx); return; }
            }
            if (idx + 1 < menus.length && menus[idx + 1].npc_entry === curMenu.npc_entry) {
              sel.value = String(idx + 1);
              renderMenu(idx + 1);
              return;
            }
            const ic = String(opt?.icon || '0');
            const kindLabel = ic === '1' ? 'Vendor Shop (SMSG_LIST_INVENTORY)' : ic === '2' ? 'Flight Master (SMSG_SHOW_TAXI_NODES)' : ic === '3' ? 'Trainer (SMSG_TRAINER_LIST)' : 'Gossip Action';
            const msgText = opt?.clicked
              ? 'The player clicked this option (CMSG_GOSSIP_SELECT_OPTION), but the server did not send a follow-up packet in this capture.'
              : 'This option was not clicked by the player in this capture, so its follow-up packet was not recorded.';
            host.innerHTML = `<div style="width:100%;max-width:460px;background:#161b22;border:2px solid #7c5222;border-radius:10px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.85);"><div style="background:linear-gradient(180deg,#4a2c0f 0%,#2d1906 100%);color:#ffd100;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;"><strong>${kindLabel} · NPC ${curMenu.npc_entry}</strong><button type="button" id="gsp-back-menu" class="secondary" style="padding:3px 10px;font-size:11.5px;">Back to Gossip</button></div><div style="padding:18px;color:#e6edf3;font-size:13px;line-height:1.5;"><div style="margin-bottom:8px;color:#e3b341;font-weight:bold;">Option #${opt?.index ?? 0}: "${opt?.text || ''}"</div><div style="color:#8b949e;">${msgText}</div></div></div>`;
            host.querySelector('#gsp-back-menu').onclick = () => renderMenu(idx);
          };
        });
      }
      box.querySelector('#gsp-copy-sql').onclick = async () => {
        const mid = parseInt(curMenu.menu_id, 10) || 0, tid = parseInt(curMenu.text_id, 10) || 0, npc = parseInt(curMenu.npc_entry, 10) || 0;
        const parts = [`-- NPC ${npc} | Menu ${mid} | TextID ${tid} (Pkt #${curMenu.pkt})`];
        if (npc > 0 && mid > 0) parts.push(`UPDATE \`creature_template\` SET \`gossip_menu_id\` = ${mid} WHERE \`entry\` = ${npc};`);
        if (mid > 0) { parts.push(`DELETE FROM \`gossip_menu\` WHERE \`MenuID\` = ${mid} AND \`TextID\` = ${tid};`); parts.push(`INSERT INTO \`gossip_menu\` (\`MenuID\`, \`TextID\`) VALUES (${mid}, ${tid});`); }
        const optLines = (curMenu.options || []).map(o => `(${mid}, ${o.index}, ${parseInt(o.icon, 10) || 0}, '${String(o.text || '').replace(/'/g, "''")}', 0, 1, 0, 0, ${o.box_money || 0}, '${String(o.box_text || '').replace(/'/g, "''")}')`).join(',\n');
        if (optLines) { parts.push(`DELETE FROM \`gossip_menu_option\` WHERE \`MenuID\` = ${mid};`); parts.push(`INSERT INTO \`gossip_menu_option\` (\`MenuID\`, \`OptionID\`, \`OptionIcon\`, \`OptionText\`, \`OptionBroadcastTextID\`, \`OptionType\`, \`OptionNpcFlag\`, \`ActionMenuID\`, \`BoxMoney\`, \`BoxText\`) VALUES\n${optLines};`); }
        await navigator.clipboard.writeText(parts.join('\n'));
        if (typeof showToast === 'function') showToast('Gossip SQL copied to clipboard', 'success');
      };
      sel.onchange = () => renderMenu(parseInt(sel.value, 10) || 0);
      renderMenu(0);
    } catch (err) { modal.querySelector('#gsp-status').textContent = `Error: ${err.message}`; }
  }
  setInterval(injectGossipButton, 500);
})();