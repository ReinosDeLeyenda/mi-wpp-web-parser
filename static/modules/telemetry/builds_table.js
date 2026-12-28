window._buildStatsList = [];
window._buildSortKey = 'errors';
window._buildSortAsc = false;

function sortBuildStats(key) {
  if (window._buildSortKey === key) {
    window._buildSortAsc = !window._buildSortAsc;
  } else {
    window._buildSortKey = key;
    window._buildSortAsc = false;
  }
  renderBuildStatsTable();
}

function renderBuildStatsTable() {
  const container = document.getElementById('stats-content');
  if (!container) return;
  let right = document.getElementById('stats-right-col');
  if (!right) {
    const title = container.querySelector('#imperfect-title');
    const grid = document.createElement('div');
    grid.id = 'stats-bottom-two-col';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr));gap:16px;align-items:start;margin-top:14px;';
    if (title) {
      const left = document.createElement('div');
      left.id = 'stats-left-col';
      left.className = 'panel';
      const listBox = title.nextElementSibling;
      if (listBox) listBox.style.maxHeight = '560px';
      left.append(title, listBox);
      grid.append(left);
    }
    right = document.createElement('div');
    right.id = 'stats-right-col';
    right.className = 'panel';
    grid.append(right);
    container.append(grid);
  }
  window._missingCache = window._missingCache || loadPersistentMissingCache();
  const gCounts = window._aiGuessedCounts || {};
  const list = [...(window._buildStatsList || [])].filter(b => ((b.skipped || 0) + (b.errors || 0) + (b.no_struct || 0)) > 0).map(b => {
    const totalBad = (b.skipped || 0) + (b.errors || 0) + (b.no_struct || 0);
    if (totalBad === 0) {
      return { ...b, missing: 0 };
    }
    const gCnt = gCounts[String(b.build)];
    if (b.missing !== null && b.missing !== undefined) {
      if (gCnt !== undefined) savePersistentMissingEntry(b.build, b.missing, totalBad, gCnt);
      return b;
    }
    if (gCnt !== undefined) {
      const cached = getPersistentMissingEntry(b.build, totalBad, gCnt);
      if (cached !== null) return { ...b, missing: cached };
    }
    return b;
  });
  const k = window._buildSortKey;
  const asc = window._buildSortAsc;

  list.sort((a, b) => {
    const va = k === 'build' ? (parseInt(a.build, 10) || 0) : (a[k] == null ? -1 : a[k]);
    const vb = k === 'build' ? (parseInt(b.build, 10) || 0) : (b[k] == null ? -1 : b[k]);
    return asc ? (va - vb) : (vb - va);
  });

  const arrow = (colKey) => window._buildSortKey === colKey ? (window._buildSortAsc ? ' ▲' : ' ▼') : '';
  const rowsHtml = list.slice(0, 80).map(b => {
    const hasMiss = b.missing !== null && b.missing !== undefined;
    const missText = hasMiss ? Number(b.missing).toLocaleString() : (b._scanning ? '<span class="wpp-spin" title="Escaneando sniffs de esta build..."></span>' : '—');
    const missColor = !hasMiss ? '#8b949e' : (Number(b.missing) === 0 ? '#3fb950' : '#ffa657');
    return `
    <tr style="border-bottom:1px solid #21262d;cursor:pointer;" onmouseover="this.style.background='#161b22'" onmouseout="this.style.background='transparent'" data-build="${esc(b.build)}" onclick="openBuildOpcodesModal(this.dataset.build)">
      <td style="padding:5px 5px;font-family:monospace;color:#58a6ff;font-weight:bold;white-space:nowrap;">${esc(b.build)}</td>
      <td style="padding:5px 5px;text-align:right;color:#e6edf3;white-space:nowrap;">${(b.sniffs || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#d29922;white-space:nowrap;">${(b.skipped || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#f85149;white-space:nowrap;">${(b.errors || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#a371f7;white-space:nowrap;">${(b.no_struct || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:${missColor};font-weight:600;white-space:nowrap;" title="Opcodes únicos con Skipped, Errores o Sin Estructura sin AI Guess">${missText}</td>
    </tr>
  `;
  }).join('');

  right.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="color:#f8b700;font-size:13.5px;">Builds con más Skipped, Errores y Sin Estructura</strong>
      <span style="display:inline-flex;align-items:center;gap:6px;"><span id="wpp-missing-status" style="font-size:11px;color:#8b949e;">${window._missingStatusHtml || 'Clic en columna para ordenar'}</span><button type="button" onclick="resetMissingCacheAndScan()" title="Recalcular columna Missing" style="background:#21262d;border:1px solid #30363d;color:#8b949e;border-radius:4px;padding:1px 6px;font-size:11px;cursor:pointer;">↻</button></span>
    </div>
    <div style="max-height:560px;overflow-y:auto;">
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead>
          <tr style="background:#0d1117;border-bottom:1px solid #30363d;color:#8b949e;user-select:none;">
            <th style="padding:6px 5px;text-align:left;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('build')">Build${arrow('build')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('sniffs')">Sniffs${arrow('sniffs')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('skipped')">Skipped${arrow('skipped')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('errors')">Errores${arrow('errors')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('no_struct')">Sin Estructura${arrow('no_struct')}</th>
            <th style="padding:6px 5px;text-align:right;cursor:pointer;white-space:nowrap;" onclick="sortBuildStats('missing')" title="Opcodes únicos con fallos sin AI Guess">Missing${arrow('missing')}</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="6" style="padding:12px;text-align:center;color:#8b949e;">Sin datos de builds todavía.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

async function fetchAndRenderBuildStats() {
  try {
    const res = await fetch('/api/build-stats');
    if (!res.ok) return;
    const d = await res.json();
    if (_missingWorkerRunning) return;
    window._buildStatsList = d.builds || [];
    renderBuildStatsTable();
    if (window._buildStatsList.some(b => b.errors || b.skipped || b.no_struct)) {
      populateMissingStatsInBackground();
    }
  } catch (e) {}
}
