(function () {
  let isAuth = undefined;

  function ensureLangDropdown() {
    const actionsEl = document.getElementById('portal-top-actions');
    if (!actionsEl || document.getElementById('portal-lang-dropdown')) return;

    const cur = localStorage.getItem('wpp_lang') || 'es';
    if (document.getElementById('wpp-lang-switcher') || document.getElementById('btn-unified-logout')) return; const sel = document.createElement('select');
    sel.id = 'portal-lang-dropdown';
    sel.style.cssText = 'background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 10px;font-size:13px;cursor:pointer;outline:none;margin-right:8px;';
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
      } else {
        if (!window.WPP_I18N) window.location.reload();
      }
    };
    actionsEl.insertBefore(sel, actionsEl.firstChild);
  }

  function syncDomWithAuth() {
    const isLanding = window.location.pathname === '/' || window.location.pathname === '/index.html';
    if (!isLanding) return;

    ensureLangDropdown();
    if (isAuth === undefined) return;

    const hamb = document.getElementById('nav-hamburger-wrap');
    const grid = document.getElementById('portal-cards-grid');

    if (isAuth) {
      document.documentElement.classList.remove('wpp-guest-mode');
      if (hamb) hamb.style.setProperty('display', 'inline-flex', 'important');
    } else {
      document.documentElement.classList.add('wpp-guest-mode');
      if (hamb) hamb.style.setProperty('display', 'none', 'important');
      if (grid) {
        Array.from(grid.children).forEach(card => {
          const href = card.getAttribute('href') || '';
          if (href === '/upload' || href.endsWith('/upload')) {
            card.style.setProperty('display', 'flex', 'important');
            card.style.setProperty('width', '100%', 'important');
            card.style.setProperty('max-width', '340px', 'important');
            card.style.setProperty('margin', '0 auto', 'important');
          } else {
            card.style.setProperty('display', 'none', 'important');
          }
        });
        grid.style.setProperty('display', 'flex', 'important');
        grid.style.setProperty('justify-content', 'center', 'important');
        grid.style.setProperty('align-items', 'center', 'important');
      }
    }
  }

  async function initGuestGuard() {
    try {
      const r = await fetch('/api/auth/status', { cache: 'no-store' });
      const d = r.ok ? await r.json() : {};
      isAuth = !!(d && d.authenticated);
    } catch (e) {
      isAuth = false;
    }
    syncDomWithAuth();
  }

  const obs = new MutationObserver(() => syncDomWithAuth());
  if (document.body) {
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    });
  }

  initGuestGuard();
})();

