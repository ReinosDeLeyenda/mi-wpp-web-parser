(function () {
  function navigateMenu(action, url) {
    if (typeof window.closeNavHamburger === 'function') window.closeNavHamburger();
    const isSearchPage = window.location.pathname === '/search' || window.location.pathname.endsWith('/search.html');

    if (isSearchPage) {
      if (action === 'search') {
        ['config-panel', 'stats-panel', 'duplicates-panel', 'programs-panel', 'audit-panel', 'junk-panel', 'analyze-panel', 'notifications-panel'].forEach(id => {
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
    audit: '/search?view=audit',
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

/* === UNIFIED TOPBAR BY ROLE (OWNER / ADMIN) === */
(function () {
  function ensureShutdownModalAndHandler() {
    if (!document.getElementById('graceful-shutdown-overlay')) {
      const ov = document.createElement('div');
      ov.id = 'graceful-shutdown-overlay';
      ov.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.90);z-index:99999;align-items:center;justify-content:center;padding:20px;';
      ov.innerHTML =
        '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:580px;width:100%;padding:24px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.65);">' +
          '<h3 id="shutdown-modal-title" style="margin:0 0 12px 0;font-size:18px;color:#f0883e;">Esperando a que acabe el parseo de los siguientes sniffs:</h3>' +
          '<ul id="shutdown-sniffs-list" style="margin:0 0 16px 0;padding-left:20px;max-height:260px;overflow-y:auto;color:#c9d1d9;font-family:monospace;font-size:13px;line-height:1.6;"><li>Detectando archivos en proceso...</li></ul>' +
          '<div id="shutdown-modal-footer" style="font-size:13px;color:#8b949e;">No se iniciarán nuevos sniffs de la cola. El servidor se cerrará automáticamente al terminar estos archivos.</div>' +
        '</div>';
      document.body.appendChild(ov);
    }

    if (typeof window.triggerSafeShutdown !== 'function') {
      let shuttingDown = false;
      window.triggerSafeShutdown = async function () {
        if (shuttingDown) return;
        shuttingDown = true;
        const overlay = document.getElementById('graceful-shutdown-overlay');
        const titleEl = document.getElementById('shutdown-modal-title');
        const listEl = document.getElementById('shutdown-sniffs-list');
        const footerEl = document.getElementById('shutdown-modal-footer');
        if (overlay) overlay.style.display = 'flex';

        const pollTimer = setInterval(async () => {
          try {
            const r = await fetch('/api/system-stats');
            if (!r.ok) return;
            const d = await r.json();
            const sniffs = d.active_sniffs || [];
            if (listEl) {
              listEl.innerHTML = sniffs.length
                ? sniffs.map(s => '<li>' + s + '</li>').join('')
                : '<li>Ninguno (cerrando servidor...)</li>';
            }
          } catch (_) {}
        }, 1200);

        try {
          await fetch('/api/graceful-shutdown', { method: 'POST' });
          clearInterval(pollTimer);
          if (titleEl) titleEl.textContent = 'Servidor apagado correctamente.';
          if (footerEl) footerEl.textContent = 'Ya puedes cerrar esta pestaña.';
        } catch (_) {
          clearInterval(pollTimer);
          if (titleEl) titleEl.textContent = 'Servidor desconectado.';
        }
      };
    }
  }

  function buildUnifiedLangSelect() {
    let sel = document.getElementById('wpp-lang-switcher');
    if (!sel) {
      sel = document.createElement('select');
      sel.id = 'wpp-lang-switcher';
      sel.title = 'Language / Idioma / Langue';
      const cur = localStorage.getItem('wpp_lang') || 'es';
      [
        ['es', '🇪🇸 Español'],
        ['en', '🇬🇧 English'],
        ['fr', '🇫🇷 Français']
      ].forEach(([code, label]) => {
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = label;
        if (cur === code) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.onchange = () => {
        localStorage.setItem('wpp_lang', sel.value);
        if (window.WPP_I18N && typeof window.WPP_I18N.setLang === 'function') {
          window.WPP_I18N.setLang(sel.value);
        } else if (window.WPP_I18N && typeof window.WPP_I18N.setLanguage === 'function') {
          window.WPP_I18N.setLanguage(sel.value);
        } else {
          window.location.reload();
        }
      };
    }
    sel.style.cssText = 'background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 10px;font-size:12.5px;font-weight:600;cursor:pointer;height:34px;outline:none;';
    return sel;
  }

  async function applyUnifiedTopbar() {
    const topbar = document.querySelector('.topbar');
    if (!topbar) return;

    let auth = null;
    try {
      const res = await fetch('/api/auth/status?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) auth = await res.json();
    } catch (_) {}

    const user = (auth && auth.user) ? auth.user : auth;
    const isAuth = !!(auth && (auth.authenticated || (user && user.username)));
    const role = (user && user.role) ? String(user.role).toLowerCase() : '';

    if (!isAuth || (role !== 'owner' && role !== 'admin')) return;

    const hambWrap = document.getElementById('nav-hamburger-wrap');
    if (hambWrap) {
      hambWrap.style.setProperty('display', 'inline-flex', 'important');
      hambWrap.style.alignItems = 'center';
      hambWrap.style.marginRight = '12px';
      const hambBtn = document.getElementById('nav-hamburger-btn');
      const hambMenu = document.getElementById('nav-hamburger-menu');
      if (hambBtn && hambMenu && !hambBtn.dataset.unifiedBound) {
        hambBtn.dataset.unifiedBound = '1';
        hambBtn.removeAttribute('onclick');
        hambBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          hambMenu.style.display = (hambMenu.style.display === 'block') ? 'none' : 'block';
        });
        document.addEventListener('click', (ev) => {
          if (!hambWrap.contains(ev.target)) hambMenu.style.display = 'none';
        });
      }
      if (hambBtn) {
        hambBtn.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:36px;height:34px;border-radius:6px;background:#161b22;border:1px solid #30363d;color:#e6edf3;cursor:pointer;font-size:18px;line-height:1;';
      }
      const adminItems = document.getElementById('nav-hamburger-admin-items');
      if (adminItems) adminItems.style.display = 'block';
    }

    let rightGroup = topbar.querySelector('.actions-group');
    if (!rightGroup) {
      rightGroup = document.createElement('div');
      rightGroup.className = 'actions-group';
      topbar.appendChild(rightGroup);
    }
    rightGroup.style.cssText = 'display:flex;align-items:center;gap:8px;margin-left:auto;';

    const allLangs = Array.from(topbar.querySelectorAll('#wpp-lang-switcher'));
    allLangs.slice(1).forEach(extra => extra.remove());
    const pg = document.getElementById('portal-lang-dropdown'); if (pg) pg.remove(); topbar.querySelectorAll('select').forEach(s => { if (s.id !== 'wpp-lang-switcher') s.remove(); });
    const langSel = buildUnifiedLangSelect();
    const backHomeBtn = document.getElementById('btn-back-home');

    rightGroup.innerHTML = '';
    if (backHomeBtn) rightGroup.appendChild(backHomeBtn);
    rightGroup.appendChild(langSel);

    const logoutBtn = document.createElement('button');
    logoutBtn.id = 'btn-unified-logout';
    logoutBtn.type = 'button';
    logoutBtn.textContent = 'Log Out';
    logoutBtn.style.cssText = 'background:#21262d;color:#f85149;border:1px solid #30363d;border-radius:6px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;height:34px;';
    logoutBtn.onclick = async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    };
    rightGroup.appendChild(logoutBtn);

    if (role === 'owner') {
      ensureShutdownModalAndHandler();
      const shutBtn = document.createElement('button');
      shutBtn.id = 'btn-owner-shutdown';
      shutBtn.type = 'button';
      shutBtn.className = 'danger';
      shutBtn.textContent = 'Shutdown';
      shutBtn.style.cssText = 'background:#da3633;color:#ffffff;border:1px solid #f85149;border-radius:6px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;height:34px;';
      shutBtn.onclick = () => window.triggerSafeShutdown();
      rightGroup.appendChild(shutBtn);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    applyUnifiedTopbar();
    setTimeout(applyUnifiedTopbar, 250); setTimeout(applyUnifiedTopbar, 800);
  });
})();




