(function initGuidTracker() {
  window.highlightGuidsInHtml = function(html) {
    return html.replace(/\b(Full|GUID|CasterGUID|TargetGUID|UnitGUID|OwnerGUID|CreatorGUID|MoverGUID)(:\s*)(0x[0-9A-Fa-f]{8,32})\b/gi,
      (match, label, sep, hex) => {
        if (/^0x0+$/i.test(hex)) return match;
        return `${label}${sep}<a href="#" class="wpp-guid-link" data-guid="${hex}" title="${translate('Rastrear este GUID en toda la captura')}" style="color:#d2a8ff;background:#211d30;border:1px solid #6e40c9;border-radius:4px;padding:0 5px;text-decoration:none;font-weight:600;">${hex}</a>`;
      }
    );
  };

  function updateTrackerBanner(guid) {
    const sec = document.getElementById('packets-section');
    if (!sec) return;
    let banner = document.getElementById('wpp-guid-tracker-banner');
    if (!guid) {
      if (banner) banner.remove();
      return;
    }
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'wpp-guid-tracker-banner';
      banner.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;background:#211d30;border:1px solid #8957e5;border-radius:8px;padding:8px 12px;margin:8px 0;font-size:12.5px;color:#e6edf3;flex-wrap:wrap;';
      const results = document.getElementById('results');
      if (results && results.parentElement) {
        results.parentElement.insertBefore(banner, results);
      } else {
        sec.prepend(banner);
      }
    }
    banner.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span style="color:#d2a8ff;font-weight:bold;">${translate('Rastreando GUID:')}</span>
        <code style="background:#0d1117;padding:2px 7px;border-radius:5px;border:1px solid #30363d;color:#79c0ff;">${guid}</code>
        <span style="color:#8b949e;font-size:12px;">Showing chronological packets for this entity in the active capture.</span>
      </div>
      <button type="button" id="wpp-guid-clear-btn" class="secondary" style="padding:3px 10px;font-size:12px;border-color:#f85149;color:#f85149;">${translate('Quitar filtro GUID')}</button>
    `;
    banner.querySelector('#wpp-guid-clear-btn').onclick = () => window.trackGuidInCapture('');
  }

  window.trackGuidInCapture = function(guid) {
    const searchInput = document.getElementById('search');
    const firstRowInput = document.querySelector('#search-rows-container .filter-row input[type="search"]');
    const firstRowSelect = document.querySelector('#search-rows-container .filter-row select');
    if (firstRowSelect) firstRowSelect.value = '';
    if (firstRowInput) firstRowInput.value = guid;
    if (searchInput) searchInput.value = guid;
    updateTrackerBanner(guid);
    if (typeof syncSearchQueries === 'function') syncSearchQueries();
    if (typeof runSearch === 'function') runSearch(0);
  };

  document.addEventListener('click', e => {
    const link = e.target.closest('a.wpp-guid-link');
    if (!link) return;
    e.preventDefault();
    e.stopPropagation();
    const guid = link.dataset.guid || link.textContent.trim();
    if (guid) window.trackGuidInCapture(guid);
  });
})();
