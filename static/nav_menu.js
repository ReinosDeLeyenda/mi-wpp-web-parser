(function () {
  function navigateMenu(action, url) {
    if (typeof window.closeNavHamburger === 'function') window.closeNavHamburger();
    const isSearchPage = window.location.pathname === '/search' || window.location.pathname.endsWith('/search.html');

    if (isSearchPage) {
      if (action === 'search') {
        ['config-panel', 'stats-panel', 'duplicates-panel', 'programs-panel', 'junk-panel', 'analyze-panel', 'notifications-panel'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
        const tTabs = document.getElementById('tools-quick-tabs');
        if (tTabs) { tTabs.classList.add('hidden'); tTabs.style.display = 'none'; }
        window.history.replaceState(null, '', '/search');
        if (typeof window.showHome === 'function') window.showHome();
        if (typeof window.syncPanelsVisibility === 'function') window.syncPanelsVisibility();
        const hv = document.getElementById('home-view');
        if (hv) { hv.classList.remove('hidden'); hv.style.display = ''; }
        return;
      }
      if (action && typeof window.openHambSection === 'function') {
        window.openHambSection(action);
        return;
      }
    }
    window.location.href = url;
  }

  function renderUnifiedHamburgerMenu() {
    const items = document.querySelectorAll('.hamb-item');
    if (!items.length) return;
    const menuContainer = items[0].parentElement;
    if (!menuContainer || menuContainer.dataset.unified === '1') return;

    const entries = [
      { icon: '🏠', label: 'Portada', action: null, url: '/' },
      { icon: '🔍', label: 'Buscar Sniffs', action: 'search', url: '/search' },
      { icon: '⬆️', label: 'Subir Sniffs', action: null, url: '/upload' },
      { divider: true },
      { icon: '⚙️', label: 'Configuración', action: 'config', url: '/search?view=config' },
      { icon: '📥', label: 'Importación', action: 'import', url: '/search?view=import' },
      { divider: true },
      { icon: '🛠️', label: 'Herramientas', action: 'stats', url: '/search?view=stats' },
      { divider: true },
      { icon: '💻', label: 'Programas', action: 'programs', url: '/search?view=programs' }
    ];

    const footerNodes = Array.from(menuContainer.children).filter(el =>
      el.id === 'wpp-lang-switcher' ||
      el.querySelector('#wpp-lang-switcher') ||
      (el.tagName === 'BUTTON' && !el.classList.contains('hamb-item'))
    );

    menuContainer.innerHTML = '';
    entries.forEach(item => {
      if (item.divider) {
        const div = document.createElement('div');
        div.style.cssText = 'height:1px;background:#30363d;margin:3px 0;';
        menuContainer.appendChild(div);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hamb-item';
      btn.textContent = `${item.icon} ${item.label}`;
      btn.onclick = () => navigateMenu(item.action, item.url);
      menuContainer.appendChild(btn);
    });

    if (footerNodes.length) {
      const sep = document.createElement('div');
      sep.style.cssText = 'height:1px;background:#30363d;margin:3px 0;';
      menuContainer.appendChild(sep);
      footerNodes.forEach(n => menuContainer.appendChild(n));
    }

    menuContainer.dataset.unified = '1';
  }

  window.addEventListener('DOMContentLoaded', () => {
    renderUnifiedHamburgerMenu();
    setTimeout(renderUnifiedHamburgerMenu, 250);
  });
})();


(function () {
  const mapView = {
    config: '/search?view=config',
    import: '/search?view=import',
    stats: '/search?view=stats',
    dups: '/search?view=duplicates',
    junk: '/search?view=junk',
    analyze: '/search?view=analyze',
    programs: '/search?view=programs',
    search: '/search'
  };

  window.addEventListener('DOMContentLoaded', () => {
    if (typeof window.openHambSection === 'function' && !window.openHambSection._syncUrlWrapped) {
      const _orig = window.openHambSection;
      window.openHambSection = function(section) {
        const res = _orig.apply(this, arguments);
        if (mapView[section]) {
          window.history.replaceState(null, '', mapView[section]);
        }
        return res;
      };
      window.openHambSection._syncUrlWrapped = true;
    }

    if (typeof window.showHome === 'function' && !window.showHome._syncUrlWrapped) {
      const _origHome = window.showHome;
      window.showHome = function() {
        const res = _origHome.apply(this, arguments);
        window.history.replaceState(null, '', '/search');
        return res;
      };
      window.showHome._syncUrlWrapped = true;
    }
  });
})();
