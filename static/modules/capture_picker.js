(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);

  window.WppCapturePicker = {
    async open(opts) {
      const cfg = Object.assign({
        title: 'Select Capture',
        actionLabel: 'Open',
        initialExp: window._wppActiveExpFilter || '',
        onSelect: () => {}
      }, opts || {});

      let modal = document.getElementById('wpp-shared-capture-picker');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'wpp-shared-capture-picker';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(1,4,9,0.86);z-index:10060;display:flex;align-items:center;justify-content:center;padding:16px;';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';
      modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:700px;width:100%;padding:20px;color:#e6edf3;display:flex;flex-direction:column;gap:12px;box-shadow:0 16px 40px rgba(0,0,0,0.85);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;color:#3fb950;">${_t(cfg.title)}</h3>
          <button type="button" id="wpp-cp-close" class="secondary">${_t('Cerrar')}</button>
        </div>
        <div style="color:#8b949e;font-size:13px;"><span class="wpp-spinner"></span>${_t('Cargando capturas y expansiones...')}</div>
      </div>`;
      modal.querySelector('#wpp-cp-close').onclick = () => { modal.style.display = 'none'; };
      modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

      const expRes = await fetch('/api/gameobject-expansions').then(r => r.ok ? r.json() : null).catch(() => null);
      const exps = (expRes && expRes.expansions) ? expRes.expansions : [];
      const totalAll = exps.reduce((acc, x) => acc + (x.sniff_count || 0), 0);

      modal.firstElementChild.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;color:#3fb950;">${_t(cfg.title)}</h3>
          <button type="button" id="wpp-cp-close" class="secondary">${_t('Cerrar')}</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select id="wpp-cp-exp" style="background:#0d1117;color:#e3b341;border:1px solid #30363d;border-radius:6px;padding:6px 8px;font-size:12.5px;">
            <option value="">All expansions (${totalAll})</option>
            ${exps.map(e => `<option value="${e.id}"${e.id === cfg.initialExp ? ' selected' : ''}>${e.label} (${e.sniff_count})</option>`).join('')}
          </select>
          <input id="wpp-cp-q" placeholder="Filter by filename or #ID..." style="flex:1;min-width:180px;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 10px;font-size:12.5px;">
        </div>
        <div id="wpp-cp-list" style="width:100%;height:310px;overflow-y:auto;background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:4px;font-family:monospace;font-size:12px;"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span id="wpp-cp-hint" style="font-size:11.5px;color:#8b949e;"></span>
          <button type="button" id="wpp-cp-go" class="secondary" style="border-color:#3fb950;color:#3fb950;font-weight:bold;padding:6px 16px;">${_t(cfg.actionLabel)}</button>
        </div>`;

      const pExp = modal.querySelector('#wpp-cp-exp');
      const pQ = modal.querySelector('#wpp-cp-q');
      const pList = modal.querySelector('#wpp-cp-list');
      const pHint = modal.querySelector('#wpp-cp-hint');
      let currentList = [], selectedCap = null, deb = null;

      const confirm = () => {
        if (!selectedCap) return;
        window._wppActiveExpFilter = pExp.value || '';
        window.selectedFileId = selectedCap.id;
        window.currentSelectedFileId = selectedCap.id;
        if (typeof selectedFileId !== 'undefined') selectedFileId = selectedCap.id;
        modal.style.display = 'none';
        cfg.onSelect(selectedCap);
      };

      const fetchList = async () => {
        pHint.innerHTML = '<span class="wpp-spinner"></span>Searching...';
        const url = '/api/indexed-captures?limit=1000&expansion=' + encodeURIComponent(pExp.value) + '&q=' + encodeURIComponent(pQ.value.trim());
        const d = await fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);
        currentList = (d && d.captures) ? d.captures : [];
        selectedCap = currentList[0] || null;
        pList.innerHTML = currentList.map((c, idx) => `<div class="wpp-cp-row" data-idx="${idx}" style="padding:7px 10px;border-bottom:1px solid #161b22;cursor:pointer;border-radius:5px;display:flex;justify-content:space-between;gap:8px;background:${idx === 0 ? '#1c2433' : 'transparent'};color:${idx === 0 ? '#ffffff' : '#58a6ff'};"><span><b>#${c.id}</b> · ${c.filename}</span><span style="color:#e3b341;font-size:11px;">${c.norm_exp || c.expansion || 'V3'}</span></div>`).join('') || '<div style="padding:12px;color:#8b949e;">No matching sniffs.</div>';
        pHint.textContent = `Showing ${currentList.length} sniffs (max 1000)`;
        pList.querySelectorAll('.wpp-cp-row').forEach(r => {
          r.onclick = () => {
            selectedCap = currentList[Number(r.dataset.idx)];
            pList.querySelectorAll('.wpp-cp-row').forEach(x => { x.style.background = 'transparent'; x.style.color = '#58a6ff'; });
            r.style.background = '#1c2433'; r.style.color = '#ffffff';
          };
          r.ondblclick = () => {
            selectedCap = currentList[Number(r.dataset.idx)];
            confirm();
          };
        });
      };

      modal.querySelector('#wpp-cp-close').onclick = () => { modal.style.display = 'none'; };
      modal.querySelector('#wpp-cp-go').onclick = confirm;
      pExp.onchange = fetchList;
      pQ.oninput = () => { clearTimeout(deb); deb = setTimeout(fetchList, 220); };
      await fetchList();
    }
  };
})();
