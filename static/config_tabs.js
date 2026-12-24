(function () {
  function setupConfigSubTabs() {
    const cfgPanel = document.getElementById('config-panel');
    const notifPanel = document.getElementById('notifications-panel');
    if (!cfgPanel || document.getElementById('cfg-subtabs-bar')) return;

    // 1. Envolver el contenido actual de #config-panel en #cfg-tab-routes
    const routesWrapper = document.createElement('div');
    routesWrapper.id = 'cfg-tab-routes';
    while (cfgPanel.firstChild) {
      routesWrapper.appendChild(cfgPanel.firstChild);
    }

    // 2. Crear contenedor para #cfg-tab-notifs y mover dentro #notifications-panel sin borde duplicado
    const notifsWrapper = document.createElement('div');
    notifsWrapper.id = 'cfg-tab-notifs';
    notifsWrapper.style.display = 'none';
    if (notifPanel) {
      notifPanel.classList.remove('hidden', 'panel');
      notifPanel.style.cssText = 'margin:0;padding:0;border:none;background:transparent;box-shadow:none;';
      notifsWrapper.appendChild(notifPanel);
    }

    // 3. Crear barra superior de selección entre "Rutas y Rendimiento" y "Notificaciones"
    const bar = document.createElement('div');
    bar.id = 'cfg-subtabs-bar';
    bar.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid #30363d;';
    bar.innerHTML = `
      <button type="button" id="btn-subtab-routes" onclick="switchConfigSubTab('routes')" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:12px 16px;border-radius:10px;border:1px solid #58a6ff;background:rgba(88,166,255,0.14);color:#e6edf3;font-size:14px;font-weight:bold;cursor:pointer;">
        <span>📁 Rutas y Rendimiento</span>
      </button>
      <button type="button" id="btn-subtab-notifs" onclick="switchConfigSubTab('notifs')" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:12px 16px;border-radius:10px;border:1px solid #30363d;background:#12151c;color:#8b949e;font-size:14px;font-weight:bold;cursor:pointer;">
        <span>🔔 Notificaciones</span>
      </button>
    `;

    cfgPanel.appendChild(bar);
    cfgPanel.appendChild(routesWrapper);
    cfgPanel.appendChild(notifsWrapper);
  }

  window.switchConfigSubTab = function (tab) {
    setupConfigSubTabs();
    const rWrap = document.getElementById('cfg-tab-routes');
    const nWrap = document.getElementById('cfg-tab-notifs');
    const bRoutes = document.getElementById('btn-subtab-routes');
    const bNotifs = document.getElementById('btn-subtab-notifs');
    if (!rWrap || !nWrap) return;

    if (tab === 'notifs') {
      rWrap.style.display = 'none';
      nWrap.style.display = 'block';
      if (bRoutes) { bRoutes.style.borderColor = '#30363d'; bRoutes.style.background = '#12151c'; bRoutes.style.color = '#8b949e'; }
      if (bNotifs) { bNotifs.style.borderColor = '#58a6ff'; bNotifs.style.background = 'rgba(88,166,255,0.14)'; bNotifs.style.color = '#e6edf3'; }
      if (typeof window.loadNotificationsConfig === 'function') window.loadNotificationsConfig();
      window.history.replaceState(null, '', '/search?view=notifications');
    } else {
      nWrap.style.display = 'none';
      rWrap.style.display = 'block';
      if (bNotifs) { bNotifs.style.borderColor = '#30363d'; bNotifs.style.background = '#12151c'; bNotifs.style.color = '#8b949e'; }
      if (bRoutes) { bRoutes.style.borderColor = '#58a6ff'; bRoutes.style.background = 'rgba(88,166,255,0.14)'; bRoutes.style.color = '#e6edf3'; }
      window.history.replaceState(null, '', '/search?view=config');
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      setupConfigSubTabs();

      if (typeof window.openHambSection === 'function' && !window.openHambSection._wrappedCfgTabs) {
        const _orig = window.openHambSection;
        window.openHambSection = function (section) {
          if (section === 'notifications') {
            _orig.call(this, 'config');
            switchConfigSubTab('notifs');
            return;
          }
          if (section === 'config' || section === 'import') {
            _orig.call(this, section);
            switchConfigSubTab('routes');
            return;
          }
          return _orig.apply(this, arguments);
        };
        window.openHambSection._wrappedCfgTabs = true;
      }

      const p = new URLSearchParams(window.location.search);
      if (p.get('view') === 'notifications') {
        if (typeof window.openHambSection === 'function') window.openHambSection('notifications');
      }
    }, 220);
  });
})();