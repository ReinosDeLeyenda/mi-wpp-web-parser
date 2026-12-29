const _trDiff = s => (typeof translate === 'function' ? translate(s) : s);
(function initBuildOpcodeDiff() {
  const EXP_NAMES = {
    V1: 'V1 - Classic / Vanilla', V2: 'V2 - TBC / Classic', V3: 'V3 - WotLK / Classic',
    V4: 'V4 - Cataclysm / Classic', V5: 'V5 - MoP / Classic', V6: 'V6 - WoD',
    V7: 'V7 - Legion', V8: 'V8 - BFA', V9: 'V9 - Shadowlands',
    V10: 'V10 - Dragonflight', V11: 'V11 - The War Within', V12: 'V12 - Midnight'
  };
  const C_V1 = new Set([31687,31727,31830,31882,32089,32790,32887,33526,33598,33645,33728,33920,34219,35186,35395,35753,36035,36325,36714,37497,44730,44834,44908,45437,46575,48611,52129,52188,54332,54649,55002,55140,55639,56857,57134,57716,57807,57917,57979,58555,58844,58866,58912,59185,59415,70790,70840,70862,70888,70938,70959,71037,71139,71309]);
  const C_V2 = new Set([40011,40120,40203,40593,40617,40725,40892,41446,41510,41812,42010,42083,42328,42598,42873,42917,42940,43400,43638,43861,44061,44171,44232,44325,44400,44833,69110]);
  const C_V3 = new Set([35854,45327,45338,45435,45506,45572,45613,45704,45745,45770,45772,45854,45942,46158,46182,46248,46368,46779,46902,47168,47612,47631,47720,47800,47966,48019,48120,48340,48503,48632,49345,49822,49936,49890,50000,50063,50129,50172,50250,50375,50438,50664,51739,51943,52237,52393,52607,52649,52808,53622,53788,54261]);
  const C_V4 = new Set([54481,54525,54558,54647,54670,54737,54851,54901,55006,55056,55141,55262,55460,55639,56014,56489,56713,57564,57916,58158,58558,59069,59185,59297,59346,59734,59962,60142]);
  const C_V5 = new Set([66565,66839,67158,67509,68317]);

  function guessExp(bStr, hint) {
    if (hint && /^V([1-9]|1[0-2])$/i.test(hint)) return hint.toUpperCase();
    const b = parseInt(bStr, 10) || 0;
    if (C_V1.has(b)) return 'V1'; if (C_V2.has(b)) return 'V2'; if (C_V3.has(b)) return 'V3';
    if (C_V4.has(b)) return 'V4'; if (C_V5.has(b)) return 'V5';
    if (b <= 6141) return 'V1'; if (b <= 8606) return 'V2'; if (b <= 12340) return 'V3';
    if (b <= 15595) return 'V4'; if (b <= 18414) return 'V5'; if (b <= 21742) return 'V6';
    if (b <= 26972) return 'V7'; if (b <= 35662) return 'V8'; if (b <= 45745) return 'V9';
    if (b <= 55000) return 'V10'; if (b <= 64999) return 'V11';
    return 'V12';
  }

  function mountDiffButton() {
    if (document.getElementById('btn-open-build-diff')) return;
    const sp = document.getElementById('stats-panel');
    if (!sp) return;
    const act = sp.querySelector('.heading .actions-group, .heading div, .actions-group') || sp.querySelector('.heading');
    if (!act) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'btn-open-build-diff'; btn.className = 'secondary';
    btn.style.cssText = 'padding:5px 11px;font-size:12.5px;border-color:#a371f7;color:#d2a8ff;margin-right:6px;';
    btn.textContent = _trDiff('Comparar Builds (Diff)');
    btn.onclick = () => openBuildDiffModal();
    act.prepend(btn);
  }
  async function openBuildDiffModal() {
    let modal = document.getElementById('build-opcode-diff-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'build-opcode-diff-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100003;align-items:center;justify-content:center;padding:18px;';
      modal.onclick = e => { if (e.target === modal) modal.style.display = 'none'; };
      document.body.appendChild(modal);
    }
    let raw = Array.from(document.querySelectorAll('#stats-content table tbody tr td:first-child')).map(td => ({ build: td.textContent.trim(), exp: guessExp(td.textContent.trim(), '') })).filter(x => x.build);
    try {
      const r = await fetch('/api/build-stats');
      if (r.ok) {
        const d = await r.json();
        const ab = (d.builds || d || []).map(x => { const v = typeof x === 'object' ? String(x.build || x.id || '') : String(x); return (v && /^\d+$/.test(v)) ? { build: v, exp: guessExp(v, typeof x === 'object' ? x.expansion : '') } : null; }).filter(Boolean);
        if (ab.length) raw = ab;
      }
    } catch (_) {}
    const byExp = {}, seen = new Set();
    for (const it of raw) {
      const k = `${it.exp}:${it.build}`;
      if (seen.has(k)) continue; seen.add(k);
      (byExp[it.exp] = byExp[it.exp] || []).push(it.build);
    }
    for (const k of Object.keys(byExp)) byExp[k].sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0));
    const exps = Object.keys(byExp).sort((a, b) => (parseInt(a.slice(1), 10) || 0) - (parseInt(b.slice(1), 10) || 0));
    const expOpts = exps.map(k => `<option value="${k}">${EXP_NAMES[k] || k} (${byExp[k].length})</option>`).join('');
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:1020px;width:100%;padding:20px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.8);display:flex;flex-direction:column;gap:12px;max-height:90vh;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;color:#d2a8ff;">${_trDiff('Comparador (Diff) de Opcodes entre Builds')}</h3><button type="button" id="diff-close-btn" class="secondary" style="padding:4px 12px;">${_trDiff('Cerrar')}</button></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#0d1117;padding:10px 12px;border-radius:8px;border:1px solid #21262d;"><span style="font-size:12px;color:#8b949e;">${_trDiff('Base (A):')}</span><select id="diff-exp-a" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 7px;font-size:12px;">${expOpts}</select><select id="diff-build-a" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;"></select><span style="color:#8b949e;font-weight:bold;">-></span><span style="font-size:12px;color:#8b949e;">${_trDiff('Destino (B):')}</span><select id="diff-exp-b" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 7px;font-size:12px;">${expOpts}</select><select id="diff-build-b" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12.5px;"></select><button type="button" id="diff-run-btn" class="secondary" style="padding:5px 14px;border-color:#a371f7;color:#d2a8ff;font-weight:bold;margin-left:auto;">${_trDiff('Comparar')}</button></div><div id="diff-filters-bar" style="display:none;gap:8px;align-items:center;flex-wrap:wrap;"></div><div id="diff-body" style="overflow-y:auto;flex:1;min-height:180px;font-size:12.5px;color:#8b949e;">Elige expansión y build base/destino y pulsa <strong>${_trDiff('Comparar')}</strong>.</div></div>`;
    modal.style.display = 'flex';
    modal.querySelector('#diff-close-btn').onclick = () => { modal.style.display = 'none'; };
    const expA = modal.querySelector('#diff-exp-a'), expB = modal.querySelector('#diff-exp-b'), selA = modal.querySelector('#diff-build-a'), selB = modal.querySelector('#diff-build-b');
    const fill = (eSel, bSel, idx = 0) => { const l = byExp[eSel.value] || []; bSel.innerHTML = l.map(b => `<option value="${b}">Build ${b}</option>`).join(''); if (l.length) bSel.selectedIndex = Math.min(idx, l.length - 1); };
    if (exps.length) { const def = exps.includes('V9') ? 'V9' : exps[exps.length - 1]; expA.value = def; expB.value = def; fill(expA, selA, 0); fill(expB, selB, 1); }
    expA.onchange = () => { fill(expA, selA, 0); expB.value = expA.value; fill(expB, selB, 1); };
    expB.onchange = () => fill(expB, selB, 0);
    selA.onchange = () => { if (expA.value === expB.value && selA.selectedIndex + 1 < selB.options.length) selB.selectedIndex = selA.selectedIndex + 1; };
    let lastData = null, activeFilter = 'changes', searchQuery = '';
    function renderTable() {
      const bodyEl = modal.querySelector('#diff-body'), barEl = modal.querySelector('#diff-filters-bar');
      if (!lastData) return;
      const c = lastData.counts;
      const filters = [['changes', `${_trDiff('Cambios')} (${c.fixed + c.regressed + c.added + c.removed + c.hex_changed})`], ['fixed', `${_trDiff('Corregidos')} (${c.fixed})`], ['regressed', `${_trDiff('Regresiones')} (${c.regressed})`], ['added', `${_trDiff('Nuevos en B')} (${c.added})`], ['removed', `${_trDiff('Solo en A')} (${c.removed})`], ['hex_changed', `${_trDiff('Hex cambiado')} (${c.hex_changed})`], ['all', `${_trDiff('Todos')} (${lastData.items.length})`]];
      barEl.style.display = 'flex';
      barEl.innerHTML = filters.map(([k, lbl]) => `<button type="button" data-fk="${k}" class="secondary" style="padding:3px 9px;font-size:11.5px;${activeFilter === k ? 'border-color:#a371f7;color:#d2a8ff;background:#211d30;' : ''}">${lbl}</button>`).join('') + `<input type="search" id="diff-search-input" placeholder="${_trDiff('Filtrar opcode o hex...')}" value="${searchQuery}" style="margin-left:auto;background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;width:200px;">`;
      barEl.querySelectorAll('button[data-fk]').forEach(b => { b.onclick = () => { activeFilter = b.dataset.fk; renderTable(); }; });
      barEl.querySelector('#diff-search-input').oninput = e => { searchQuery = e.target.value.trim().toLowerCase(); renderTable(); };
      const filtered = lastData.items.filter(it => (activeFilter !== 'changes' || it.kind !== 'unchanged') && (activeFilter === 'changes' || activeFilter === 'all' || it.kind === activeFilter) && (!searchQuery || `${it.opcode} ${it.hex_a} ${it.hex_b}`.toLowerCase().includes(searchQuery)));
      if (!filtered.length) { bodyEl.innerHTML = `<div style="padding:16px;text-align:center;color:#8b949e;">${_trDiff('Sin resultados para este filtro.')}</div>`; return; }
      const badge = { fixed: `<span style="color:#3fb950;">${_trDiff('Corregido')}</span>`, regressed: `<span style="color:#f85149;">${_trDiff('Regresión')}</span>`, added: `<span style="color:#58a6ff;">${_trDiff('Nuevo en B')}</span>`, removed: `<span style="color:#d29922;">${_trDiff('Solo en A')}</span>`, hex_changed: `<span style="color:#d2a8ff;">${_trDiff('Hex cambiado')}</span>`, unchanged: `<span style="color:#8b949e;">${_trDiff('Igual')}</span>` };
      const fmt = st => st ? `OK:${st.ok} | Err:${st.errors} | NoStr:${st.no_struct}` : '-';
      const rows = filtered.slice(0, 500).map(it => `<tr style="border-bottom:1px solid #21262d;"><td style="padding:6px 8px;font-family:monospace;color:#e6edf3;">${it.opcode}</td><td style="padding:6px 8px;">${badge[it.kind] || it.kind}</td><td style="padding:6px 8px;font-family:monospace;color:#8b949e;">${it.hex_a || '-'} -> ${it.hex_b || '-'}</td><td style="padding:6px 8px;font-family:monospace;">${fmt(it.a)}</td><td style="padding:6px 8px;font-family:monospace;">${fmt(it.b)}</td></tr>`).join('');
      bodyEl.innerHTML = `<table style="width:100%;border-collapse:collapse;text-align:left;"><thead><tr style="border-bottom:1px solid #30363d;color:#8b949e;font-size:11.5px;"><th style="padding:6px 8px;">Opcode</th><th style="padding:6px 8px;">${_trDiff('Estado')}</th><th style="padding:6px 8px;">Hex (A -> B)</th><th style="padding:6px 8px;">Build ${lastData.build_a} (${lastData.scanned_a} sniffs)</th><th style="padding:6px 8px;">Build ${lastData.build_b} (${lastData.scanned_b} sniffs)</th></tr></thead><tbody>${rows}</tbody></table>`;
    }
    modal.querySelector('#diff-run-btn').onclick = async () => {
      const ba = selA.value, bb = selB.value;
      if (!ba || !bb || ba === bb) { modal.querySelector('#diff-body').innerHTML = 'Elige dos builds distintas.'; return; }
      const btn = modal.querySelector('#diff-run-btn'); btn.disabled = true;
      modal.querySelector('#diff-body').innerHTML = `<div style="color:#8b949e;">Comparando ${ba} vs ${bb}...</div>`;
      try {
        const res = await fetch(`/api/compare-builds?build_a=${encodeURIComponent(ba)}&build_b=${encodeURIComponent(bb)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error');
        lastData = data; renderTable();
      } catch (err) { modal.querySelector('#diff-body').innerHTML = `<div style="color:#f85149;">Error: ${err.message}</div>`; }
      finally { btn.disabled = false; }
    };
  }
  mountDiffButton(); setInterval(mountDiffButton, 1000);
})();