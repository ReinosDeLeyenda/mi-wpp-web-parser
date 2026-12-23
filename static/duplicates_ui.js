function enhanceDuplicatesWithCheckboxes() {
  const panel = document.getElementById('duplicates-panel');
  const listEl = document.getElementById('duplicates-list');
  if (!panel || !listEl) return;

  const allRows = Array.from(listEl.querySelectorAll('.dup-item-row'));
  if (!allRows.length) return;

  const headerActions = panel.querySelector('.actions-group');
  if (headerActions && !document.getElementById('btn-keep-checked-dups')) {
    const keepSelBtn = document.createElement('button');
    keepSelBtn.id = 'btn-keep-checked-dups';
    keepSelBtn.className = 'secondary';
    keepSelBtn.style.cssText = 'border-color:#3fb950;color:#3fb950;font-weight:bold;';
    keepSelBtn.textContent = 'Conservar Seleccionados (borra 0)';
    keepSelBtn.disabled = true;
    keepSelBtn.onclick = () => keepCheckedDuplicates(keepSelBtn);

    let delSelBtn = document.getElementById('btn-delete-checked-dups');
    if (!delSelBtn) {
      delSelBtn = document.createElement('button');
      delSelBtn.id = 'btn-delete-checked-dups';
      delSelBtn.className = 'danger';
      headerActions.prepend(delSelBtn);
    }
    delSelBtn.textContent = 'Borrar Seleccionados (0)';
    delSelBtn.disabled = true;
    delSelBtn.onclick = () => deleteCheckedDuplicates(delSelBtn);

    let toggleBtn = document.getElementById('btn-toggle-all-dups');
    if (!toggleBtn) {
      toggleBtn = document.createElement('button');
      toggleBtn.id = 'btn-toggle-all-dups';
      toggleBtn.className = 'secondary';
      headerActions.prepend(toggleBtn);
    }
    toggleBtn.textContent = 'Desmarcar Todos';
    toggleBtn.onclick = () => {
      listEl.querySelectorAll('.dup-select-cb').forEach(c => { c.checked = false; });
      updateCheckedDupsCount();
    };

    headerActions.prepend(keepSelBtn);
  }

  allRows.forEach((row) => {
    if (row.querySelector('.dup-select-cb')) return;
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'dup-select-cb';
    cb.checked = false;
    cb.style.cssText = 'width:16px;height:16px;cursor:pointer;margin-right:8px;accent-color:#3fb950;flex-shrink:0;';
    cb.onchange = updateCheckedDupsCount;

    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.gap = '10px';
    const rightEl = row.lastElementChild;
    const textWrap = document.createElement('div');
    textWrap.style.cssText = 'flex:1;min-width:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;word-break:break-all;';
    Array.from(row.childNodes).forEach(n => {
      if (n !== rightEl && n !== cb) textWrap.appendChild(n);
    });
    row.insertBefore(textWrap, rightEl);
    row.prepend(cb);
  });

  updateCheckedDupsCount();
}

function getUnselectedSiblingsToDelete() {
  const listEl = document.getElementById('duplicates-list');
  if (!listEl) return [];
  const groups = Array.from(listEl.children);
  const rowsToDelete = [];
  for (const grp of groups) {
    const groupRows = Array.from(grp.querySelectorAll('.dup-item-row'));
    const checkedInGroup = groupRows.filter(r => r.querySelector('.dup-select-cb')?.checked);
    if (checkedInGroup.length > 0 && checkedInGroup.length < groupRows.length) {
      const unchecked = groupRows.filter(r => !r.querySelector('.dup-select-cb')?.checked);
      rowsToDelete.push(...unchecked);
    }
  }
  return rowsToDelete;
}

function updateCheckedDupsCount() {
  const listEl = document.getElementById('duplicates-list');
  const delSelBtn = document.getElementById('btn-delete-checked-dups');
  const keepSelBtn = document.getElementById('btn-keep-checked-dups');
  if (!listEl) return;

  const checkedCount = Array.from(listEl.querySelectorAll('.dup-select-cb:checked')).length;
  if (delSelBtn) {
    delSelBtn.textContent = 'Borrar Seleccionados (' + checkedCount + ')';
    delSelBtn.disabled = checkedCount === 0;
  }

  const toDeleteViaKeep = getUnselectedSiblingsToDelete().length;
  if (keepSelBtn) {
    keepSelBtn.textContent = 'Conservar Seleccionados (borra ' + toDeleteViaKeep + ')';
    keepSelBtn.disabled = toDeleteViaKeep === 0;
  }
}
function openBatchDeleteModal(rows, triggerBtn, customTitle) {
  let modal = document.getElementById('batch-delete-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'batch-delete-modal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100000;align-items:center;justify-content:center;padding:20px;';
    document.body.appendChild(modal);
  }

  const fileIds = [];
  const fileNames = [];
  for (const row of rows) {
    const fid = parseInt(row.dataset.fileId || '0', 10);
    if (fid > 0) {
      fileIds.push(fid);
      fileNames.push(row.dataset.filename || row.innerText.trim());
    }
  }
  if (!fileIds.length) return;

  const previewItems = fileNames.slice(0, 15).map(n => '<li style="margin-bottom:3px;">' + n + '</li>').join('');
  const extraItem = fileNames.length > 15 ? '<li style="color:#8b949e;">... y ' + (fileNames.length - 15) + ' archivos más.</li>' : '';
  const titleText = customTitle || ('Confirmar Eliminación de Duplicados (' + fileIds.length + ')');

  modal.innerHTML =
    '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:560px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.75);">' +
      '<h3 style="margin:0 0 10px 0;font-size:17px;color:#f85149;">' + titleText + '</h3>' +
      '<p style="margin:0 0 10px 0;font-size:13px;color:#c9d1d9;">Se van a eliminar <strong>' + fileIds.length + '</strong> copias redundantes (conservando tus archivos elegidos):</p>' +
      '<ul style="margin:0 0 14px 0;padding-left:18px;max-height:150px;overflow-y:auto;background:#0d1117;border:1px solid #21262d;border-radius:6px;padding:8px 12px 8px 24px;font-family:monospace;font-size:11.5px;color:#8b949e;">' +
        previewItems + extraItem +
      '</ul>' +
      '<div style="display:flex;flex-direction:column;gap:10px;background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:12px;margin-bottom:16px;">' +
        '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13.5px;color:#e6edf3;">' +
          '<input type="checkbox" id="chk-del-db" style="width:16px;height:16px;accent-color:#f85149;cursor:pointer;">' +
          '<span>Borrar de la base de datos (SQLite)</span>' +
        '</label>' +
        '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13.5px;color:#ffb74d;">' +
          '<input type="checkbox" id="chk-del-disk" style="width:16px;height:16px;accent-color:#f85149;cursor:pointer;">' +
          '<span>Borrar del disco duro (L:\\sniffs)</span>' +
        '</label>' +
      '</div>' +
      '<div id="batch-del-status" style="display:none;margin-bottom:12px;padding:10px;border-radius:6px;font-size:13px;"></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:10px;">' +
        '<button id="btn-cancel-batch-modal" class="secondary" style="padding:6px 14px;">Cancelar</button>' +
        '<button id="btn-exec-batch-modal" class="danger" style="padding:6px 14px;" disabled>Ejecutar Borrado</button>' +
      '</div>' +
    '</div>';

  modal.style.display = 'flex';
  const chkDb = document.getElementById('chk-del-db');
  const chkDisk = document.getElementById('chk-del-disk');
  const execBtn = document.getElementById('btn-exec-batch-modal');
  const cancelBtn = document.getElementById('btn-cancel-batch-modal');
  const statusBox = document.getElementById('batch-del-status');

  const syncExecState = () => { execBtn.disabled = !(chkDb.checked || chkDisk.checked); };
  chkDb.onchange = syncExecState;
  chkDisk.onchange = syncExecState;
  cancelBtn.onclick = () => { modal.style.display = 'none'; };

  execBtn.onclick = async () => {
    execBtn.disabled = true;
    cancelBtn.disabled = true;
    execBtn.textContent = 'Eliminando...';
    statusBox.style.display = 'block';
    statusBox.style.background = '#1f2937';
    statusBox.style.color = '#93c5fd';
    statusBox.textContent = 'Procesando ' + fileIds.length + ' archivos...';

    try {
      const res = await fetch('/api/delete-files-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_ids: fileIds, delete_db: chkDb.checked, delete_disk_files: chkDisk.checked })
      });
      if (res.ok) {
        const d = await res.json();
        rows.forEach(row => {
          row.style.opacity = '0.35';
          const cb = row.querySelector('.dup-select-cb');
          if (cb) cb.checked = false;
        });
        statusBox.style.background = '#0f291e';
        statusBox.style.color = '#3fb950';
        statusBox.innerHTML = '<strong>¡Completado!</strong> Borrados de BD: <strong>' + d.deleted + '</strong> | Borrados del disco: <strong>' + d.disk_deleted + '</strong>';
        execBtn.style.display = 'none';
        cancelBtn.disabled = false;
        cancelBtn.textContent = 'Cerrar';
        updateCheckedDupsCount();
        if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
      } else {
        statusBox.style.background = '#2d1215';
        statusBox.style.color = '#f85149';
        statusBox.textContent = 'Error: ' + (await res.text());
        execBtn.disabled = false;
        cancelBtn.disabled = false;
      }
    } catch (e) {
      statusBox.style.background = '#2d1215';
      statusBox.style.color = '#f85149';
      statusBox.textContent = 'Error de red: ' + e;
      execBtn.disabled = false;
      cancelBtn.disabled = false;
    }
  };
}

async function deleteCheckedDuplicates(triggerBtn) {
  const listEl = document.getElementById('duplicates-list');
  if (!listEl) return;
  const rows = Array.from(listEl.querySelectorAll('.dup-select-cb:checked')).map(cb => cb.closest('.dup-item-row')).filter(Boolean);
  if (!rows.length) return;
  openBatchDeleteModal(rows, triggerBtn, 'Borrar Duplicados Seleccionados (' + rows.length + ')');
}

async function keepCheckedDuplicates(triggerBtn) {
  const rowsToDelete = getUnselectedSiblingsToDelete();
  if (!rowsToDelete.length) return;
  openBatchDeleteModal(rowsToDelete, triggerBtn, 'Conservar Elegidos y Borrar Restantes (' + rowsToDelete.length + ')');
}

window.addEventListener('DOMContentLoaded', () => {
  const dupList = document.getElementById('duplicates-list');
  if (dupList) {
    const obs = new MutationObserver(() => enhanceDuplicatesWithCheckboxes());
    obs.observe(dupList, { childList: true, subtree: true });
  }
});