(function initSearchLoadingSpinner() {
  if (window._wppSearchSpinnerInit) return;
  window._wppSearchSpinnerInit = true;

  const style = document.createElement('style');
  style.textContent = `
    @keyframes wppSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .wpp-center-spinner {
      width: 52px;
      height: 52px;
      border: 4px solid rgba(88, 166, 255, 0.22);
      border-top-color: #58a6ff;
      border-radius: 50%;
      animation: wppSpin 0.75s linear infinite;
    }
  `;
  document.head.appendChild(style);

  let activeSearchRequests = 0;

  window.setCenterSearchOverlay = function(visible, labelText) {
    let overlay = document.getElementById('wpp-center-search-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'wpp-center-search-overlay';
      overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.75);backdrop-filter:blur(2px);z-index:2147483647;align-items:center;justify-content:center;';
      overlay.innerHTML =
        '<div style="background:#161b22;border:1px solid #30363d;border-radius:14px;padding:28px 36px;display:flex;flex-direction:column;align-items:center;gap:14px;box-shadow:0 16px 40px rgba(0,0,0,0.85);">' +
          '<div class="wpp-center-spinner"></div>' +
          '<div id="wpp-search-spinner-text" style="color:#e6edf3;font-size:14.5px;font-weight:600;">Buscando en sniffs...</div>' +
        '</div>';
      document.body.appendChild(overlay);
    }
    const txtEl = document.getElementById('wpp-search-spinner-text');
    if (txtEl && labelText) txtEl.textContent = labelText;
    overlay.style.display = visible ? 'flex' : 'none';
  };

  // 1) Envolver directamente window.runSearch() de explorer.js
  const hookRunSearch = () => {
if (typeof window.runSearch === 'function' && !window.runSearch._wrappedSpinner) {
      const origRunSearch = window.runSearch;
      const wrapped = async function() {
        activeSearchRequests++;
        window.setCenterSearchOverlay(true, 'Buscando en sniffs...');
        try {
          return await origRunSearch.apply(this, arguments);
        } finally {
          activeSearchRequests = Math.max(0, activeSearchRequests - 1);
          if (activeSearchRequests === 0) window.setCenterSearchOverlay(false);
        }
      };
      wrapped._wrappedSpinner = true;
      window.runSearch = wrapped;
    }
  };
  hookRunSearch();
  window.addEventListener('DOMContentLoaded', hookRunSearch);

  // 2) Interceptar tambien llamadas fetch de busqueda y extraccion de paquetes
  const origFetch = window.fetch;
  window.fetch = function(input, init) {
    const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const isSearchOrPacket =
      url.includes('/api/expansion-counts') ||
      url.includes('/api/files') ||
      url.includes('/api/search') ||
      url.includes('/api/packets');

    if (isSearchOrPacket) {
      activeSearchRequests++;
      window.setCenterSearchOverlay(true, url.includes('/api/packets') ? 'Extrayendo paquetes del sniff...' : 'Buscando en sniffs...');
    }
    return origFetch.apply(this, arguments).finally(() => {
      if (isSearchOrPacket) {
        activeSearchRequests = Math.max(0, activeSearchRequests - 1);
        if (activeSearchRequests === 0) window.setCenterSearchOverlay(false);
      }
    });
  };
})();
