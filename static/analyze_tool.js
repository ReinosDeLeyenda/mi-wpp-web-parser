async function loadAnalyzeSniffsPanel() {
  const listEl = document.getElementById('analyze-sniffs-list');
  const subEl = document.getElementById('analyze-summary-sub');
  if (!listEl) return;

  listEl.innerHTML = '<div style="color:#8b949e;padding:10px;">' + (window._t ? _t('Buscando sniffs dañados, corruptos y con errores...') : 'Buscando sniffs dañados, corruptos y con errores...') + '</div>';

  try {
    const [statsRes, corrRes] = await Promise.all([
      fetch('/api/stats?t=' + Date.now(), { cache: 'no-store' }),
      fetch('/api/corrupt-sniffs?t=' + Date.now(), { cache: 'no-store' }).catch(() => null)
    ]);

    const itemsMap = new Map();

    if (corrRes && corrRes.ok) {
      const cd = await corrRes.json();
      (cd.items || []).forEach(it => {
        itemsMap.set(it.rel_path, {
          filename: it.rel_path,
          reason: `Corrupto / Truncado (${it.size_mb || 0} MB)`,
          tag: 'CORRUPTO'
        });
      });
    }

    if (statsRes && statsRes.ok) {
      const sd = await statsRes.json();
      (sd.recent_errors || []).forEach(e => {
        if (!itemsMap.has(e.filename)) {
          itemsMap.set(e.filename, {
            filename: e.filename,
            reason: e.error_msg || 'Error de parseo',
            tag: 'ERROR'
          });
        }
      });
    }

    const allItems = Array.from(itemsMap.values());
    if (subEl) {
      subEl.textContent = `Se encontraron ${allItems.length} sniffs dañados o con error. Pulsa cualquiera para diagnosticar o reparar.`;
    }

    if (!allItems.length) {
      listEl.innerHTML = '<div style="color:#3fb950;padding:12px;">¡Genial! No hay sniffs dañados ni con errores registrados.</div>';
      return;
    }

    listEl.innerHTML = allItems.map(it => {
      const enc = encodeURIComponent(it.filename);
      const badgeColor = it.tag === 'CORRUPTO' ? '#f85149' : '#d29922';
      return `<div class="sniff-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border-bottom:1px solid #21262d;cursor:pointer;" onmouseover="this.style.background='#1c2128'" onmouseout="this.style.background='transparent'" onclick="if(typeof openInspectSniffModal==='function') openInspectSniffModal(decodeURIComponent('${enc}'), this)">
        <div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;flex:1;min-width:0;word-break:break-all;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="color:#ffcdd2;font-family:monospace;font-size:12.5px;">${esc(it.filename)}</strong>
            <span class="badge" style="background:rgba(248,81,73,0.15);color:${badgeColor};border:1px solid ${badgeColor};margin:0;font-size:10.5px;">${it.tag}</span>
          </div>
          <span style="color:#8b949e;font-family:monospace;font-size:11.5px;">${esc(it.reason)}</span>
        </div>
        <button type="button" class="secondary" style="font-size:11.5px;padding:5px 12px;border-color:#58a6ff;color:#58a6ff;flex-shrink:0;" data-enc="${enc}" onclick="event.stopPropagation(); if(typeof openInspectSniffModal==='function') openInspectSniffModal(decodeURIComponent('${enc}'), this.closest('.sniff-item'))">Analizar / Reparar</button>
      </div>`;
    }).join('');
  } catch (e) {
    listEl.innerHTML = '<div style="color:#f85149;padding:10px;">Error cargando sniffs dañados: ' + e + '</div>';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (typeof window.openHambSection === 'function' && !window.openHambSection._wrappedAnalyze) {
    const _origOpenHamb = window.openHambSection;
    window.openHambSection = function(section) {
      const anz = document.getElementById('analyze-panel');
      if (section === 'analyze') {
        ['config-panel', 'stats-panel', 'duplicates-panel', 'programs-panel', 'junk-panel'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
        if (anz) { anz.classList.remove('hidden'); anz.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        loadAnalyzeSniffsPanel();
        if (typeof syncPanelsVisibility === 'function') syncPanelsVisibility();
        return;
      }
      if (anz) anz.classList.add('hidden');
      return _origOpenHamb.apply(this, arguments);
    };
    window.openHambSection._wrappedAnalyze = true;
  }

  const p = new URLSearchParams(window.location.search);
  if (p.get('view') === 'analyze') {
    setTimeout(() => { if (typeof openHambSection === 'function') openHambSection('analyze'); }, 150);
  }
});