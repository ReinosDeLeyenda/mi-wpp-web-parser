(function () {

  function getCfgTabTexts() {
    const lang = (window.WPP_I18N && window.WPP_I18N.current) || localStorage.getItem('wpp_lang') || 'es';
    const dict = {
      es: {
        routes: '\u{1F4C1} Rutas y Rendimiento',
        notifs: '\u{1F514} Notificaciones',
        openPath: '\u{1F4C2} Abrir Ruta',
        openPathTitle: 'Abrir la carpeta de sniffs configurada en el explorador'
      },
      en: {
        routes: '\u{1F4C1} Paths & Performance',
        notifs: '\u{1F514} Notifications',
        openPath: '\u{1F4C2} Open Path',
        openPathTitle: 'Open the configured sniffs folder in file explorer'
      },
      fr: {
        routes: '\u{1F4C1} Chemins et Performances',
        notifs: '\u{1F514} Notifications',
        openPath: '\u{1F4C2} Ouvrir le dossier',
        openPathTitle: 'Ouvrir le dossier des sniffs configur\u00E9 dans l\u2019explorateur'
      }
    };
    return dict[lang] || dict.es;
  }

  function syncCfgSubtabsLanguage() {
    const t = getCfgTabTexts();
    const bRoutes = document.getElementById('btn-subtab-routes');
    if (bRoutes) {
      const sp = bRoutes.querySelector('span');
      if (sp) sp.textContent = t.routes;
    }
    const bNotifs = document.getElementById('btn-subtab-notifs');
    if (bNotifs) {
      const sp = bNotifs.querySelector('span');
      if (sp) sp.textContent = t.notifs;
    }
    const bOpen = document.getElementById('btn-open-sniff-path');
    if (bOpen) {
      bOpen.textContent = t.openPath;
      bOpen.title = t.openPathTitle;
    }
  }

  function setupConfigSubTabs() {
    if (typeof window.injectNotificationsPanel === 'function') window.injectNotificationsPanel();
    const cfgPanel = document.getElementById('config-panel');
    const notifPanel = document.getElementById('notifications-panel');
    if (!cfgPanel) return;

    const existingNotifs = document.getElementById('cfg-tab-notifs');
    if (existingNotifs) {
      if (notifPanel && !existingNotifs.contains(notifPanel)) {
        notifPanel.classList.remove('hidden', 'panel');
        notifPanel.style.cssText = 'margin:0;padding:0;border:none;background:transparent;box-shadow:none;';
        existingNotifs.appendChild(notifPanel);
      }
      return;
    }

    const routesWrapper = document.createElement('div');
    routesWrapper.id = 'cfg-tab-routes';
    while (cfgPanel.firstChild) {
      routesWrapper.appendChild(cfgPanel.firstChild);
    }

    const notifsWrapper = document.createElement('div');
    notifsWrapper.id = 'cfg-tab-notifs';
    notifsWrapper.style.display = 'none';
    if (notifPanel) {
      notifPanel.classList.remove('hidden', 'panel');
      notifPanel.style.cssText = 'margin:0;padding:0;border:none;background:transparent;box-shadow:none;';
      notifsWrapper.appendChild(notifPanel);
    }

    const bar = document.createElement('div');
    bar.id = 'cfg-subtabs-bar';
    bar.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid #30363d;';
    bar.innerHTML = `
      <button type="button" id="btn-subtab-routes" onclick="switchConfigSubTab('routes')" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:12px 16px;border-radius:10px;border:1px solid #58a6ff;background:rgba(88,166,255,0.14);color:#e6edf3;font-size:14px;font-weight:bold;cursor:pointer;">
        <span>${getCfgTabTexts().routes}</span>
      </button>
      <button type="button" id="btn-subtab-notifs" onclick="switchConfigSubTab('notifs')" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:12px 16px;border-radius:10px;border:1px solid #30363d;background:#12151c;color:#8b949e;font-size:14px;font-weight:bold;cursor:pointer;">
        <span>${getCfgTabTexts().notifs}</span>
      </button>
    `;

    cfgPanel.appendChild(bar);
    cfgPanel.appendChild(routesWrapper);
    cfgPanel.appendChild(notifsWrapper);
  }

  window.switchConfigSubTab = function (tab) {
    setupConfigSubTabs();
    const tBar = document.getElementById('tools-quick-tabs');
    if (tBar) { tBar.classList.add('hidden'); tBar.style.setProperty('display', 'none', 'important'); }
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

  function openNotificationsDirect() {
    setupConfigSubTabs();
    ['stats-panel', 'duplicates-panel', 'programs-panel', 'junk-panel', 'analyze-panel'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    const cfgPanel = document.getElementById('config-panel');
    if (cfgPanel) {
      cfgPanel.classList.remove('hidden');
      cfgPanel.style.display = 'block';
    }
    switchConfigSubTab('notifs');
    if (typeof syncPanelsVisibility === 'function') syncPanelsVisibility();
  }

  window.addEventListener('DOMContentLoaded', () => {
    setupConfigSubTabs();
    const p = new URLSearchParams(window.location.search);
    const v = p.get('view');
    if (v === 'notifications') {
      openNotificationsDirect();
    }

    setTimeout(() => {
      setupConfigSubTabs();
      if (typeof window.openHambSection === 'function' && !window.openHambSection._wrappedCfgTabs) {
        const _orig = window.openHambSection;
        window.openHambSection = function (section) {
          if (section === 'notifications') {
            openNotificationsDirect();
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
    }, 50);
  });

  function syncConfigCleanState() {
    const cfg = document.getElementById('config-panel');
    if (!cfg || cfg.classList.contains('hidden')) return;

    // 1. Ocultar siempre la barra de herramientas si Configuracion/Importacion esta visible
    const tBar = document.getElementById('tools-quick-tabs');
    if (tBar) {
      tBar.classList.add('hidden');
      tBar.style.setProperty('display', 'none', 'important');
    }

    // 2. Asegurar boton Open Path / Abrir Ruta junto a Parse Selected
    if (!document.getElementById('btn-open-sniff-path')) {
      const parseSelBtn = Array.from(cfg.querySelectorAll('button')).find(b =>
        /Parsear Seleccionados|Parse Selected|Analyser la sélection/i.test(b.textContent || '')
      );
      if (parseSelBtn && parseSelBtn.parentElement) {
        const btn = document.createElement('button');
        btn.id = 'btn-open-sniff-path';
        btn.type = 'button';
        btn.className = 'secondary';
        btn.style.cssText = 'border-color:#58a6ff;color:#58a6ff;font-weight:bold;';
        const lang = (window.WPP_I18N && window.WPP_I18N.current) || 'es';
        btn.textContent = lang === 'en' ? '📂 Open Path' : (lang === 'fr' ? '📂 Ouvrir le Chemin' : '📂 Abrir Ruta');
        btn.onclick = () => {
          const pathText = (document.getElementById('local-sniffs-path')?.textContent || '');
          let sub = '';
          const m = pathText.match(/(?:Raiz|Root|Racine)[^\\\/]*[\\\/](.+)$/i);
          if (m && m[1]) {
            sub = m[1].split(/[\\\/]/).map(s => s.trim()).filter(Boolean).join('/');
          } else if (window._currentLocalSubdir) {
            sub = window._currentLocalSubdir;
          }
          fetch('/api/open-sniffs-folder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subpath: sub })
          });
        };
        parseSelBtn.parentElement.insertBefore(btn, parseSelBtn.nextSibling);
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const cfg = document.getElementById('config-panel');
    if (cfg) {
      new MutationObserver(syncConfigCleanState).observe(cfg, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
      syncConfigCleanState();
    }
  });
})();

setInterval(syncCfgSubtabsLanguage, 500);
