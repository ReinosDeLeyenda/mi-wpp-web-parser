async function renderTimeoutSniffsCard() {
  const container = document.getElementById('stats-content');
  if (!container) return;
  try {
    const res = await fetch('/api/timeout-sniffs');
    if (!res.ok) return;
    const d = await res.json();
    let box = document.getElementById('timeout-sniffs-summary-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'timeout-sniffs-summary-box';
      box.style.cssText = 'background:#161b22;border:1px solid #d29922;border-radius:8px;padding:12px 14px;margin-bottom:14px;';
      const corrBox = document.getElementById('corrupt-sniffs-summary-box');
      if (corrBox && corrBox.nextSibling) {
        container.insertBefore(box, corrBox.nextSibling);
      } else {
        container.prepend(box);
      }
    }
    if (!d.count) {
      box.style.borderColor = '#30363d';
      box.innerHTML = '<strong style="color:#8b949e;font-size:13px;">Sniffs con Timeout: 0 detectados</strong>';
      return;
    }
    box.style.borderColor = '#d29922';
    box.reviewed = d.items;
    const rowsHtml = d.items.map(it => {
      const encPath = encodeURIComponent(it.rel_path);
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:#0d1117;border:1px solid #21262d;border-radius:6px;margin-top:6px;flex-wrap:wrap;">' +
        '<div style="font-family:monospace;font-size:12px;color:#e6edf3;">' + esc(it.rel_path) + ' <span style="color:#8b949e;">(' + it.size_mb + ' MB - ' + esc(it.reason) + ')</span></div>' +
        '<button class="secondary" style="font-size:11px;padding:3px 10px;border-color:#d29922;color:#d29922;font-weight:bold;" onclick="runReviewed(this, &quot;retry&quot;)" data-path="' + encPath + '">Retry without a timeout</button>' +
      '</div>';
    }).join('');
    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px;">' +
        '<strong style="color:#d29922;font-size:13.5px;"><span>Sniffs con Timeout</span> (' + d.count + ')</strong>' +
        '<button class="secondary" style="font-size:11px;padding:3px 9px;border-color:#d29922;color:#d29922;" onclick="runReviewed(this, &quot;retry&quot;)">Retry all without a timeout</button>' +
      '</div>' +
      '<div style="max-height:220px;overflow-y:auto;">' + rowsHtml + '</div>';
  } catch (e) {}
}


if (!document.getElementById('wpp-missing-spin-style')) {
  const st = document.createElement('style');
  st.id = 'wpp-missing-spin-style';
  st.textContent = `
    @keyframes wppSpin { to { transform: rotate(360deg); } }
    .wpp-spin {
      display: inline-block;
      width: 11px;
      height: 11px;
      border: 2px solid rgba(248, 183, 0, 0.25);
      border-top-color: #f8b700;
      border-radius: 50%;
      animation: wppSpin 0.75s linear infinite;
      vertical-align: -1px;
    }
  `;
  document.head.appendChild(st);
}

const MISSING_STORAGE_KEY = 'wpp_missing_cache_v5';
function loadPersistentMissingCache() {
  try {
    return JSON.parse(localStorage.getItem(MISSING_STORAGE_KEY) || '{}');
  } catch (e) {
    return {};
  }
}
function getPersistentMissingEntry(build, totalBad, gCnt) {
  window._missingCache = window._missingCache || loadPersistentMissingCache();
  const ent = window._missingCache[String(build)];
  if (!ent || typeof ent !== 'object') return null;
  if (ent.totalBad !== totalBad || ent.gCnt !== gCnt) return null;
  return ent.missing;
}
function savePersistentMissingEntry(build, missing, totalBad, gCnt) {
  window._missingCache = window._missingCache || loadPersistentMissingCache();
  window._missingCache[String(build)] = { missing: Number(missing), totalBad: Number(totalBad), gCnt: Number(gCnt), ts: Date.now() };
  try {
    localStorage.setItem(MISSING_STORAGE_KEY, JSON.stringify(window._missingCache));
  } catch (e) {}
}

function resetMissingCacheAndScan() {
  try { localStorage.removeItem(MISSING_STORAGE_KEY); } catch (e) {}
  window._missingCache = {};
  window._missingAttempted = {};
  if (Array.isArray(window._buildStatsList)) {
    window._buildStatsList.forEach(b => { b.missing = null; });
    renderBuildStatsTable();
    populateMissingStatsInBackground();
  }
}

window._missingAttempted = window._missingAttempted || {};
let _missingWorkerRunning = false;

async function populateMissingStatsInBackground() {
  if (document.hidden || !statsVisible() || !window.WPP_ADMIN || _missingWorkerRunning || !Array.isArray(window._buildStatsList)) return;
  _missingWorkerRunning = true;

  const setStatus = (html) => {
    window._missingStatusHtml = html;
    const el = document.getElementById('wpp-missing-status');
    if (el) el.innerHTML = html;
  };

  try {
    const cat = window.WPP_AI_GUESS.getCatalog();
    if (!Object.keys(cat).length) return;

    const gCounts = {};
    for (const [bKey, bMap] of Object.entries(cat || {})) {
      gCounts[String(bKey)] = bMap ? Object.keys(bMap).length : 0;
    }
    window._aiGuessedCounts = gCounts;

    const pending = window._buildStatsList.filter(x => {
      if (!x.build || x.build === 'Desconocida') return false;
      const totalBad = (x.skipped || 0) + (x.errors || 0) + (x.no_struct || 0);
      if (totalBad <= 0) {
        x.missing = 0;
        return false;
      }
      const gCnt = gCounts[String(x.build)] || 0;
      if (x.missing !== null && x.missing !== undefined) {
        savePersistentMissingEntry(x.build, x.missing, totalBad, gCnt);
        return false;
      }
      const cached = getPersistentMissingEntry(x.build, totalBad, gCnt);
      if (cached !== null) {
        x.missing = cached;
        return false;
      }
      return !window._missingAttempted[x.build];
    });

    renderBuildStatsTable();
    if (pending.length === 0) return;

    let done = 0;
    const total = pending.length;
    setStatus(`<span class="wpp-spin"></span> 0/${total}…`);

    for (const item of pending) {
      if (document.hidden || !statsVisible()) break;
      window._missingAttempted[item.build] = true;
      const totalBad = (item.skipped || 0) + (item.errors || 0) + (item.no_struct || 0);
      const gCnt = gCounts[String(item.build)] || 0;

      item._scanning = true;
      setStatus(`<span class="wpp-spin"></span> Build ${esc(item.build)} (${done + 1}/${total})...`);
      renderBuildStatsTable();

      try {
        const res = await fetch(`/api/build-opcodes/${encodeURIComponent(item.build)}`);
        if (res.ok) {
          const data = await res.json();
          const ops = data.opcodes || [];
          const bNum = (String(item.build).match(/\d{4,6}/) || [String(item.build)])[0];
          const rawCat = cat[bNum] || cat[String(item.build)] || {};
          const normSet = new Set();
          for (const [k, v] of Object.entries(rawCat)) {
            const ku = String(k).trim().toUpperCase();
            normSet.add(ku);
            if (ku.startsWith('OP_')) normSet.add(ku.slice(3));
            else if (/^\d+$/.test(ku)) normSet.add('OP_' + ku);
            if (v && typeof v === 'object') {
              if (v.hex) normSet.add(String(v.hex).trim().toUpperCase());
              if (v.opcode) normSet.add(String(v.opcode).trim().toUpperCase());
            }
          }
          let miss = 0;
          for (const opObj of ops) {
            const bad = (opObj.skipped || 0) + (opObj.errors || 0) + (opObj.no_struct || 0);
            if (bad <= 0) continue;
            const raw = String(opObj.opcode || '').trim();
            const up = raw.toUpperCase();
            const hx = String(opObj.hex || '').trim().toUpperCase();
            const noPref = up.startsWith('OP_') ? up.slice(3) : up;
            if (!up) continue;
            if (normSet.has(up) || normSet.has(noPref) || normSet.has('OP_' + noPref) || (hx && normSet.has(hx))) continue;
            miss++;
          }
          item.missing = miss;
          savePersistentMissingEntry(item.build, miss, totalBad, gCnt);
        }
      } catch (e) {}
      item._scanning = false;
      done++;
      renderBuildStatsTable();
    }
  } finally {
    _missingWorkerRunning = false;
    setStatus('Clic en columna para ordenar');
  }
}
