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
// 1. Añadir checkbox "Seleccionar todo" a la izquierda del titulo "Opcode"
    const firstTh = table.querySelector('thead th');
    if (firstTh && !firstTh.querySelector('#bop-select-all-chk')) {
      const allChk = document.createElement('input');
      allChk.type = 'checkbox';
      allChk.id = 'bop-select-all-chk';
      allChk.title = 'Seleccionar / Deseleccionar todos';
      allChk.style.cssText = 'margin-right:8px;vertical-align:middle;cursor:pointer;accent-color:#3fb950;';
      allChk.onclick = (ev) => {
        ev.stopPropagation();
        table.querySelectorAll('tbody input.bop-row-chk').forEach(cb => {
          cb.checked = allChk.checked;
        });
      };
      firstTh.insertBefore(allChk, firstTh.firstChild);
    }

    // 2. Añadir checkbox a la izquierda de cada fila de opcode
    table.querySelectorAll('tbody tr').forEach(tr => {
      const firstTd = tr.querySelector('td');
      if (!firstTd || firstTd.querySelector('input.bop-row-chk')) return;
      const opName = tr.dataset.op;
      if (!opName) return;

      const rowChk = document.createElement('input');
      rowChk.type = 'checkbox';
      rowChk.className = 'bop-row-chk';
      rowChk.value = opName;
      rowChk.style.cssText = 'margin-right:8px;vertical-align:middle;cursor:pointer;accent-color:#3fb950;';
      rowChk.onclick = (ev) => {
        ev.stopPropagation();
        const allChk = document.getElementById('bop-select-all-chk');
        if (allChk) {
          const allBoxes = Array.from(table.querySelectorAll('tbody input.bop-row-chk'));
          allChk.checked = allBoxes.length > 0 && allBoxes.every(b => b.checked);
        }
      };
      firstTd.insertBefore(rowChk, firstTd.firstChild);
    });
  }

  setInterval(() => {
    // Conectar desplegable "📥 Exportar ▾"
    const topSel = document.getElementById('sel-export-build-examples');
    if (topSel && !topSel.dataset.bound) {
      topSel.dataset.bound = '1';
      topSel.onchange = () => {
        const val = topSel.value;
        if (val) triggerBuildMassExport(window._currentBuildOpStr || '', val, topSel);
      };
    }

    // Eliminar boton morado "Exportar Opcode" si existe
    const singleSel = document.getElementById('sel-export-single-bop-examples');
    if (singleSel) singleSel.remove();
    const singleBtn = document.getElementById('btn-export-single-bop-examples');
    if (singleBtn) singleBtn.remove();

    // Inyectar checkboxes en la tabla
    enhanceBuildOpcodeTableCheckboxes();
  }, 250);
})();


  window._hideAiGuessInModal = false;
  window._aiGuessModalSet = null;

  async function ensureAiGuessSetForBuild(buildStr) {
    if (window._aiGuessModalSet && window._aiGuessModalSet._build === buildStr && window._aiGuessModalSet.set.size > 0) {
      return window._aiGuessModalSet.set;
    }
    const set = new Set();
    const addEntry = (k, v) => {
      const ku = String(k || '').trim().toUpperCase().replace(/^(SMSG|CMSG):/, '');
      if (ku) {
        set.add(ku);
        if (ku.startsWith('OP_')) set.add(ku.slice(3));
        else if (/^\d+$/.test(ku)) set.add('OP_' + ku);
      }
      if (typeof v === 'string') {
        const vu = v.trim().toUpperCase();
        set.add(vu);
        if (vu.startsWith('OP_')) set.add(vu.slice(3));
      } else if (v && typeof v === 'object') {
        if (v.hex) set.add(String(v.hex).trim().toUpperCase());
        if (v.opcode) {
          const ou = String(v.opcode).trim().toUpperCase();
          set.add(ou);
          if (ou.startsWith('OP_')) set.add(ou.slice(3));
        }
        if (v.title) {
          const hm = String(v.title).match(/0x[0-9A-Fa-f]{1,4}/i);
          if (hm) set.add(hm[0].toUpperCase());
        }
      }
    };
    try {
      const r = await fetch('/api/ai-guessed-catalog');
      if (r.ok) {
        const cat = await r.json();
        const bNum = (String(buildStr).match(/\d{4,6}/) || [String(buildStr)])[0];
        let target = cat[bNum] || cat[String(buildStr)];
        if (!target && cat && typeof cat === 'object') {
          for (const val of Object.values(cat)) {
            if (val && typeof val === 'object' && (val[bNum] || val[String(buildStr)])) {
              target = val[bNum] || val[String(buildStr)];
              break;
            }
          }
        }
        if (Array.isArray(target)) {
          target.forEach(item => addEntry(typeof item === 'string' ? item : (item.opcode || item.name), item));
        } else if (target && typeof target === 'object') {
          for (const [k, v] of Object.entries(target)) {
            if ((k === 'SMSG' || k === 'CMSG') && v && typeof v === 'object') {
              if (Array.isArray(v)) v.forEach(it => addEntry(it, it));
              else Object.entries(v).forEach(([k2, v2]) => addEntry(k2, v2));
            } else {
              addEntry(k, v);
            }
          }
        }
      }
    } catch (e) {}
    window._aiGuessModalSet = { _build: buildStr, set };
    return set;
  }

  async function applyHideAiGuessFilter() {
    const listCol = document.getElementById('build-op-list-col');
    const btn = document.getElementById('btn-toggle-hide-aiguess');
    if (!listCol) return;
    const hide = !!window._hideAiGuessInModal;
    if (btn) {
      btn.style.borderColor = hide ? '#3fb950' : '#8b949e';
      btn.style.color = hide ? '#3fb950' : '#c9d1d9';
      btn.textContent = hide ? '🙈 Mostrando solo Missing' : '👁️ Ocultar AI Guess';
    }
    const gSet = hide ? await ensureAiGuessSetForBuild(window._currentBuildOpStr || '') : new Set();
    let hiddenCnt = 0;
    listCol.querySelectorAll('tr.build-op-row').forEach(tr => {
      const opRaw = String(tr.dataset.op || '').trim().toUpperCase();
      const noPref = opRaw.startsWith('OP_') ? opRaw.slice(3) : opRaw;
      const hexM = tr.textContent.match(/\((0x[0-9A-Fa-f]+)\)/);
      const hx = hexM ? hexM[1].toUpperCase() : '';
      const isGuessed = hide && (gSet.has(opRaw) || gSet.has(noPref) || gSet.has('OP_' + noPref) || (hx && gSet.has(hx)));
      tr.style.display = isGuessed ? 'none' : '';
      const chk = tr.querySelector('input.bop-row-chk');
      if (chk && isGuessed) chk.checked = false;
      if (isGuessed) hiddenCnt++;
    });
    if (hide) {
      const visChks = Array.from(listCol.querySelectorAll('tr.build-op-row')).filter(tr => tr.style.display !== 'none').map(tr => tr.querySelector('input.bop-row-chk')).filter(Boolean);
      if (visChks.length > 0 && !visChks.some(c => c.checked)) {
        visChks.slice(0, 35).forEach(c => { c.checked = true; });
      }
    }
  }

  setInterval(() => {
    const hideBtn = document.getElementById('btn-toggle-hide-aiguess');
    if (hideBtn && !hideBtn.dataset.bound) {
      hideBtn.dataset.bound = '1';
      hideBtn.onclick = async () => {
        window._hideAiGuessInModal = !window._hideAiGuessInModal;
        await applyHideAiGuessFilter();
      };
    }
    if (window._hideAiGuessInModal) {
      applyHideAiGuessFilter();
    }
  }, 350);
