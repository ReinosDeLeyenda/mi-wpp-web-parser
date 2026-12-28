(function () {
  const TOOLS = [
    { key: 'stats', panelId: 'stats-panel', icon: '📊', label: 'Estadísticas', color: '#4fc3f7', view: 'stats' },
    { key: 'dups', panelId: 'duplicates-panel', icon: '🔍', label: 'Buscar Duplicados', color: '#f8b700', view: 'duplicates' },
    { key: 'junk', panelId: 'junk-panel', icon: '🧹', label: 'Limpiar Archivos Basura', color: '#d29922', view: 'junk' },
    { key: 'analyze', panelId: 'analyze-panel', icon: '🔬', label: 'Analizar Sniffs', color: '#f85149', view: 'analyze' },
    { key: 'audit', panelId: 'audit-panel', icon: '🛡️', label: 'Auditoría', color: '#58a6ff', view: 'audit' }
  ];

  function ensureToolsTabsBar() {
    let bar = document.getElementById('tools-quick-tabs');
    if (bar) return bar;

    const anchor = document.getElementById('stats-panel') || document.getElementById('duplicates-panel');
    if (!anchor || !anchor.parentElement) return null;

    bar = document.createElement('div');
    bar.id = 'tools-quick-tabs';
    bar.className = 'hidden';
    bar.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;padding:10px;background:#161b22;border:1px solid #30363d;border-radius:10px;';

    bar.innerHTML = TOOLS.map(t => `
      <button type="button" id="btn-tooltab-${t.key}" onclick="openHambSection('${t.key}')" style="display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px;border-radius:8px;border:1px solid #30363d;background:#12151c;color:#8b949e;font-size:13.5px;font-weight:bold;cursor:pointer;transition:all 0.15s;">
        <span>${t.icon} ${window._t ? _t(t.label) : t.label}</span>
      </button>
    `).join('');

    anchor.parentElement.insertBefore(bar, anchor);
    return bar;
  }

  function updateToolsTabsState(activeKey) {
    const bar = ensureToolsTabsBar();
    if (!bar) return;

    if (!activeKey) {
      bar.classList.add('hidden');
      bar.style.display = 'none';
      return;
    }

    bar.classList.remove('hidden');
    bar.style.display = 'grid';

    TOOLS.forEach(t => {
      const btn = document.getElementById('btn-tooltab-' + t.key);
      if (!btn) return;
      if (t.key === activeKey) {
        btn.style.borderColor = t.color;
        btn.style.background = 'rgba(88,166,255,0.12)';
        btn.style.color = '#e6edf3';
      } else {
        btn.style.borderColor = '#30363d';
        btn.style.background = '#12151c';
        btn.style.color = '#8b949e';
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      ensureToolsTabsBar();

      if (typeof window.openHambSection === 'function' && !window.openHambSection._wrappedToolTabs) {
        const _orig = window.openHambSection;
        window.openHambSection = function (section) {
          const isTool = TOOLS.some(t => t.key === section) && section !== 'config' && section !== 'import';
          updateToolsTabsState(isTool ? section : null);
          return _orig.apply(this, arguments);
        };
        window.openHambSection._wrappedToolTabs = true;
      }

      if (typeof window.showHome === 'function' && !window.showHome._wrappedToolTabs) {
        const _origHome = window.showHome;
        window.showHome = function () {
          updateToolsTabsState(null);
          return _origHome.apply(this, arguments);
        };
        window.showHome._wrappedToolTabs = true;
      }

      const p = new URLSearchParams(window.location.search);
      const v = p.get('view');
      const mapUrlToKey = { stats: 'stats', duplicates: 'dups', junk: 'junk', analyze: 'analyze', audit: 'audit' };
      if (mapUrlToKey[v]) {
        updateToolsTabsState(mapUrlToKey[v]);
      }

      // Ocultar la barra de pestañas si el usuario pulsa "Cerrar" en cualquiera de los 4 paneles
      TOOLS.forEach(t => {
        const el = document.getElementById(t.panelId);
        if (el) {
          new MutationObserver(() => {
            const anyToolOpen = TOOLS.some(x => {
              const pEl = document.getElementById(x.panelId);
              return pEl && !pEl.classList.contains('hidden');
            });
            if (!anyToolOpen) updateToolsTabsState(null);
          }).observe(el, { attributes: true, attributeFilter: ['class'] });
        }
      });
    }, 260);
  });
})();

(function() {
  function enforceToolsTabsContext() {
    const isToolOpen = ['stats-panel', 'duplicates-panel', 'junk-panel', 'analyze-panel', 'audit-panel'].some(id => {
      const el = document.getElementById(id);
      return el && !el.classList.contains('hidden') && el.style.display !== 'none';
    });

    let bar = document.getElementById('tools-quick-tabs');
    if (!bar) {
      document.querySelectorAll('button').forEach(b => {
        if (b.closest('#nav-hamburger-menu')) return;
        const txt = (b.textContent || '').trim();
        if (/^(Statistics|Estadísticas|Find Duplicates|Buscar Duplicados|Clean Junk Files|Limpiar Archivos Basura|Analyze Sniffs|Analizar Sniffs)$/i.test(txt)) {
          if (b.parentElement && b.parentElement.children.length >= 3) {
            bar = b.parentElement;
          }
        }
      });
    }

    if (bar) {
      bar.style.setProperty('display', isToolOpen ? 'grid' : 'none', 'important');
    }
  }

  const obs = new MutationObserver(enforceToolsTabsContext);
  if (document.body) {
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  }
  setInterval(enforceToolsTabsContext, 150);
  enforceToolsTabsContext();
})();



