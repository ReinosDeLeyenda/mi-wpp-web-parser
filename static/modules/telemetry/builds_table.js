window._buildStatsList = [];
window._buildSortKey = 'errors';
window._buildSortAsc = false;

function ensureTwoColumnStatsLayout() {
  const container = document.getElementById('stats-content');
  if (!container) return null;

  // Si existía el grid antiguo envolviendo todo, extraer sus hijos primero
  const oldGrid = document.getElementById('stats-two-col-grid');
  if (oldGrid && oldGrid.parentElement === container && oldGrid.id !== 'stats-bottom-two-col') {
    const left = document.getElementById('stats-left-col');
    if (left) {
      Array.from(left.childNodes).forEach(ch => container.insertBefore(ch, oldGrid));
    }
    oldGrid.remove();
  }

  let grid = document.getElementById('stats-bottom-two-col');
  if (!grid) {
    // Localizar el bloque/tabla donde empieza "Sniffs con paquetes erróneos" (o el último bloque de tabla de app.js)
    const summaryIds = new Set([
      'corrupt-sniffs-summary-box',
      'ram-stats-summary-box',
      'packet-stats-summary-box',
      'format-stats-summary-box'
    ]);
    const allChildren = Array.from(container.children);
      const errPackIdx = allChildren.findIndex(el => /Sniffs con paquetes err/i.test(el.textContent || ''));
      const bottomNodes = errPackIdx >= 0 ? allChildren.slice(errPackIdx) : (allChildren.length ? [allChildren[allChildren.length - 1]] : []);
    if (!bottomNodes.length) return null;

    grid = document.createElement('div');
    grid.id = 'stats-bottom-two-col';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(440px,1fr));gap:16px;align-items:stretch;margin-top:8px;';

    const leftCol = document.createElement('div');
    leftCol.id = 'stats-left-col';
    bottomNodes.forEach(ch => leftCol.appendChild(ch));

    const rightCol = document.createElement('div');
    rightCol.id = 'stats-right-col';
    rightCol.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;';

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    container.appendChild(grid);
  }
  return {
    left: document.getElementById('stats-left-col'),
    right: document.getElementById('stats-right-col'),
  };
}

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
  const cols = ensureTwoColumnStatsLayout();
  if (!cols || !cols.right) return;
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
    <tr style="border-bottom:1px solid #21262d;cursor:pointer;" onmouseover="this.style.background='#161b22'" onmouseout="this.style.background='transparent'" onclick="if(typeof openBuildOpcodesModal==='function') openBuildOpcodesModal('${b.build}')">
      <td style="padding:5px 5px;font-family:monospace;color:#58a6ff;font-weight:bold;white-space:nowrap;">${b.build}</td>
      <td style="padding:5px 5px;text-align:right;color:#e6edf3;white-space:nowrap;">${(b.sniffs || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#d29922;white-space:nowrap;">${(b.skipped || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#f85149;white-space:nowrap;">${(b.errors || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:#a371f7;white-space:nowrap;">${(b.no_struct || 0).toLocaleString()}</td>
      <td style="padding:5px 5px;text-align:right;color:${missColor};font-weight:600;white-space:nowrap;" title="Opcodes únicos con Skipped, Errores o Sin Estructura sin AI Guess">${missText}</td>
    </tr>
  `;
  }).join('');

  cols.right.innerHTML = `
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
    if (d.builds && d.builds.length > 0) {
      const prevMap = {};
      (window._buildStatsList || []).forEach(p => {
        if (p.missing !== null && p.missing !== undefined) prevMap[String(p.build)] = p.missing;
      });
      window._buildStatsList = d.builds.map(b => {
        if ((b.missing === null || b.missing === undefined) && prevMap[String(b.build)] !== undefined) {
          return { ...b, missing: prevMap[String(b.build)] };
        }
        return b;
      });
      renderBuildStatsTable();
      populateMissingStatsInBackground();
    }
  } catch (e) {}
}


function applyEnhancedStatsLayout() {
  const container = document.getElementById('stats-content');
  if (!container) return;

  // 1) Localizar el heading h4 ("Sniffs con paquetes erroneos...") y su lista .sniff-list para dividir SOLO esa parte en 2 columnas
  const h4s = Array.from(container.querySelectorAll('h4'));
  const targetH4 = h4s.find(h => h.textContent.toLowerCase().includes('paquetes erroneos') || h.textContent.toLowerCase().includes('sin estructura'));

  if (targetH4 && !document.getElementById('stats-bottom-two-col')) {
    const listDiv = targetH4.nextElementSibling;
    const grid = document.createElement('div');
    grid.id = 'stats-bottom-two-col';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(440px,1fr));gap:16px;align-items:start;margin-top:14px;';

    const leftCol = document.createElement('div');
    leftCol.id = 'stats-left-col';
    leftCol.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;';
    targetH4.style.cssText = 'color:#ffb74d;margin:0 0 10px 0;font-size:13.5px;';
    leftCol.appendChild(targetH4);
    if (listDiv) {
      listDiv.style.maxHeight = '560px';
      listDiv.style.overflowY = 'auto';
      leftCol.appendChild(listDiv);
    }

    const rightCol = document.createElement('div');
    rightCol.id = 'stats-right-col';
    rightCol.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:8px;padding:12px 14px;';

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    container.appendChild(grid);
  }

  // 2) Pintar tarjetas superiores (Corruptos, RAM, Paquetes, Formatos) arriba del todo sin romper el grid inferior
  renderCorruptSniffsCard(); renderTimeoutSniffsCard();
  renderRamStatsCard();
  renderPacketStatsCard();
  renderFormatStatsCard();
  fetchAndRenderBuildStats();
}

window.addEventListener('DOMContentLoaded', () => {
  if (typeof window.loadGlobalStats === 'function' && !window._hookedGlobalStats) {
    window._hookedGlobalStats = true;
    const origLoadGlobalStats = window.loadGlobalStats;
    window.loadGlobalStats = async function() {
      await origLoadGlobalStats.apply(this, arguments);
      applyEnhancedStatsLayout();
    };
  }
});


