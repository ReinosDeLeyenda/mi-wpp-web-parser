(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);
  const registry = [];

  window.WppToolsNav = {
    register(item) {
      if (!registry.some(x => x.id === item.id)) {
        registry.push(item);
        this.render();
        if (window.location.pathname === item.path && typeof item.onOpen === 'function') {
          setTimeout(() => item.onOpen(), 350);
        }
      }
    },
    render() {
      const tabsBar = document.getElementById('tools-quick-tabs');
      if (!tabsBar) return;
      for (const item of registry) {
        if (document.getElementById(item.id)) continue;
        const a = document.createElement('a');
        a.id = item.id;
        a.href = item.path;
        a.textContent = _t(item.label);
        if (window.location.pathname === item.path) a.setAttribute('aria-current', 'page');
        a.onclick = (e) => {
          e.preventDefault();
          history.pushState(null, '', item.path);
          tabsBar.querySelectorAll('a').forEach(el => el.removeAttribute('aria-current'));
          a.setAttribute('aria-current', 'page');
          if (typeof item.onOpen === 'function') item.onOpen();
        };
        tabsBar.appendChild(a);
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => window.WppToolsNav.render()); else window.WppToolsNav.render();
  setInterval(() => window.WppToolsNav.render(), 1000);
})();
