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

(function () {
  async function triggerBuildMassExport(buildStr, perOp, selEl) {
    if (!buildStr || !perOp) return;
    const checkedBoxes = Array.from(document.querySelectorAll('#build-op-list-col input.bop-row-chk:checked')).filter(cb => { const tr = cb.closest('tr'); return !tr || tr.style.display !== 'none'; });
    if (checkedBoxes.length === 0) {
      alert(WPP_I18N.t('Choose at least one opcode to export.'));
      selEl.selectedIndex = 0;
      return;
    }
    const selectedOps = checkedBoxes.map(cb => cb.value).join(',');
    const origText = selEl.options[0].textContent;
    selEl.disabled = true;
    selEl.options[0].textContent = `⏳ Exportando (${checkedBoxes.length} ops)...`;
    selEl.selectedIndex = 0;
    try {
      const urlApi = `/api/export-build-examples/${encodeURIComponent(buildStr)}?per_opcode=${encodeURIComponent(perOp)}&opcodes=${encodeURIComponent(selectedOps)}`;
      const r = await fetch(urlApi);
      if (!r.ok) throw new Error(r.statusText || String(r.status));
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ejemplos_build_${buildStr}_${checkedBoxes.length}ops_${perOp}ej.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert(WPP_I18N.t('Export failed') + ' · ' + e.message);
    } finally {
      selEl.disabled = false;
      selEl.options[0].textContent = origText;
    }
  }

  function enhanceBuildOpcodeTableCheckboxes() {
    const listCol = document.getElementById('build-op-list-col');
    if (!listCol) return;
    const table = listCol.querySelector('table');
    if (!table) return;
