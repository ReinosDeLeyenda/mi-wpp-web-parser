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





  
  // Enrutador unificado para URL (?view=...) y Menu Hamburguesa
  (function () {
    const PANEL_MAP = {
      stats: 'stats-panel',
      dups: 'duplicates-panel',
      duplicates: 'duplicates-panel',
      junk: 'junk-panel',
      analyze: 'analyze-panel',
      audit: 'audit-panel',
      config: 'config-panel',
      import: 'config-panel',
      programs: 'programs-panel'
    };
    const ALL_PANELS = ['stats-panel', 'duplicates-panel', 'junk-panel', 'analyze-panel', 'audit-panel', 'config-panel', 'programs-panel', 'notifications-panel'];
    const TOOL_KEYS = ['stats', 'dups', 'junk', 'analyze', 'audit'];

    function clearDirectViewLock() {
      document.documentElement.classList.remove('wpp-direct-view');
      const st = document.getElementById('wpp-direct-view-style');
      if (st) st.remove();
    }

    function findSearchBox() {
      const hv = document.getElementById('home-view');
      const sInp = document.getElementById('search');
      if (!hv || !sInp) return null;
      let box = sInp;
      while (box.parentElement && !box.parentElement.contains(hv)) {
        box = box.parentElement;
      }
      return (box !== hv && !box.contains(hv)) ? box : null;
    }

    function hideSearchViews() {
      ['home-view', 'explorer-view'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.classList.add('hidden'); el.style.setProperty('display', 'none', 'important'); }
      });
      const sb = findSearchBox();
      if (sb) { sb.classList.add('hidden'); sb.style.setProperty('display', 'none', 'important'); }
    }

    function showSearchViews() {
      const sb = findSearchBox();
      if (sb) { sb.classList.remove('hidden'); sb.style.removeProperty('display'); }
      const home = document.getElementById('home-view');
      if (home) { home.classList.remove('hidden'); home.style.removeProperty('display'); }
    }

    window.switchWppSection = function (section) {
      clearDirectViewLock();

      if (!section || section === 'search') {
        ALL_PANELS.forEach(pid => {
          const el = document.getElementById(pid);
          if (el) { el.classList.add('hidden'); el.style.setProperty('display', 'none', 'important'); }
        });
        const bar = document.getElementById('tools-quick-tabs');
        if (bar) bar.style.setProperty('display', 'none', 'important');
        showSearchViews();
        try { window.history.replaceState(null, '', '/search'); } catch (e) {}
        return;
      }

      if (section === 'audit') {
        if (!document.getElementById('audit-panel') && typeof window.loadServerAuditStats === 'function') {
          try { window.loadServerAuditStats(); } catch (e) {}
        }
      }

      const targetId = PANEL_MAP[section];
      if (!targetId) return;

      hideSearchViews();

      ALL_PANELS.forEach(pid => {
        const el = document.getElementById(pid);
        if (!el) return;
        if (pid === targetId) {
          el.classList.remove('hidden');
          el.style.setProperty('display', 'block', 'important');
        } else {
          el.classList.add('hidden');
          el.style.setProperty('display', 'none', 'important');
        }
      });

      const normKey = (section === 'duplicates') ? 'dups' : (section === 'import' ? 'config' : section);
      const isTool = TOOL_KEYS.includes(normKey);
      const bar = document.getElementById('tools-quick-tabs');
      if (bar) {
        bar.classList.toggle('hidden', !isTool);
        bar.style.setProperty('display', isTool ? 'grid' : 'none', 'important');
      }

      document.querySelectorAll('#tools-quick-tabs button').forEach(b => {
        const active = b.id === 'btn-tooltab-' + normKey;
        b.style.background = active ? 'rgba(88,166,255,0.16)' : '#12151c';
        b.style.borderColor = active ? '#58a6ff' : '#30363d';
        b.style.color = active ? '#ffffff' : '#8b949e';
      });

      const urlView = (normKey === 'dups') ? 'duplicates' : normKey;
      try { window.history.replaceState(null, '', '/search?view=' + urlView); } catch (e) {}

      if (normKey === 'stats' && typeof window.toggleStatsModal === 'function') {
        const sp = document.getElementById('stats-panel');
        if (sp) { sp.classList.remove('hidden'); sp.style.setProperty('display', 'block', 'important'); }
        const sc = document.getElementById('stats-content');
        if (sc && (!sc.innerHTML.trim() || sc.innerHTML.includes('Calculando') || sc.innerHTML.includes('Calculating'))) {
          window.toggleStatsModal();
          setTimeout(() => {
            if (sp) { sp.classList.remove('hidden'); sp.style.setProperty('display', 'block', 'important'); }
            hideSearchViews();
          }, 50);
        }
      } else if (normKey === 'dups' && typeof window.checkDuplicates === 'function') {
        window.checkDuplicates();
      } else if (normKey === 'junk' && typeof window.scanJunkFiles === 'function') {
        window.scanJunkFiles();
      } else if (normKey === 'analyze' && typeof window.scanAnalyzeSniffs === 'function') {
        window.scanAnalyzeSniffs();
      } else if (normKey === 'audit' && typeof window.loadServerAuditStats === 'function') {
        window.loadServerAuditStats();
      } else if (normKey === 'config' && typeof window.loadSettings === 'function') {
        window.loadSettings();
      }
    };

    window.openHambSection = function (section) {
      window.switchWppSection(section);
    };

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('#tools-quick-tabs button');
      if (!btn || !btn.id.startsWith('btn-tooltab-')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const key = btn.id.replace('btn-tooltab-', '');
      window.switchWppSection(key);
    }, true);

    function initFromUrl() {
      const v = new URLSearchParams(window.location.search).get('view');
      if (v && PANEL_MAP[v]) {
        window.switchWppSection(v);
        if (v === 'audit') {
          setTimeout(() => window.switchWppSection('audit'), 250);
          setTimeout(() => window.switchWppSection('audit'), 650);
        }
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initFromUrl);
    } else {
      initFromUrl();
    }
  })();
