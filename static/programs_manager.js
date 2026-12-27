(function () {
  const CACHE_KEY = 'wpp_programs_cache_v2';
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    window._programsCache = cached.programs || [];
    window._programDirsCache = cached.directories || [];
    window._canManageProgramDirs = !!cached.can_manage_dirs;
  } catch (_) {
    window._programsCache = [];
    window._programDirsCache = [];
    window._canManageProgramDirs = false;
  }
  let _programsFetching = false;
  let _currentDirId = '';

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function visBadge(vis) {
    if (vis === 'owner') return '<span class="badge" style="background:rgba(248,81,73,0.18);color:#f85149;border:1px solid #f85149;margin:0;">Propietario</span>';
    if (vis === 'admin') return '<span class="badge" style="background:rgba(210,153,34,0.18);color:#d29922;border:1px solid #d29922;margin:0;">Admin</span>';
    return '<span class="badge" style="background:rgba(63,185,80,0.18);color:#3fb950;border:1px solid #3fb950;margin:0;">Usuario</span>';
  }

  window.openProgramDirectory = function (dirId) {
    _currentDirId = dirId || '';
    const grid = document.getElementById('programs-grid');
    if (grid) renderProgramsGrid(grid, window._programsCache, window._programDirsCache);
  };

  function renderProgramCard(p) {
    const manageBtns = p.can_manage
      ? `<button type="button" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;" onclick="openProgramModal('${p.id}')">Editar</button>
         <button type="button" class="danger" style="padding:5px 10px;font-size:12px;" onclick="deleteProgramItem('${p.id}', '${esc(p.name)}')">Borrar</button>`
      : '';
    const dlUrl = p.download_url || p.url || '';
    const dlBtn = dlUrl
      ? `<a href="${esc(dlUrl)}" target="_blank" rel="noopener" style="background:#238636;color:#fff;text-decoration:none;padding:6px 12px;border-radius:6px;font-size:12px;font-weight:600;">Descargar</a>`
      : '';
    const tag = p.category || p.tag || '';
    const tagBadge = tag ? `<span class="badge" style="background:#1f6feb;color:#fff;margin:0;">${esc(tag)}</span>` : '';
    return `
      <div style="background:#12151c;border:1px solid #30363d;border-radius:10px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <strong style="font-size:16px;color:#e6edf3;">${esc(p.name)}</strong>
            <div style="display:flex;gap:6px;align-items:center;">${tagBadge}${visBadge(p.visibility)}</div>
          </div>
          <p style="margin:0;font-size:13px;color:#8b949e;line-height:1.45;">${esc(p.description)}</p>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div>${dlBtn}</div>
          <div style="display:flex;gap:6px;">${manageBtns}</div>
        </div>
      </div>`;
  }

  function renderDirectoryCard(d, count) {
    const dirManageBtns = d.can_manage
      ? `<button type="button" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#d29922;color:#d29922;" onclick="event.stopPropagation();openDirectoryModal('${d.id}')">Opciones</button>
         <button type="button" class="danger" style="padding:5px 10px;font-size:12px;" onclick="event.stopPropagation();deleteProgramDirectory('${d.id}', '${esc(d.name)}')">Quitar</button>`
      : '';
    return `
      <div onclick="openProgramDirectory('${d.id}')" style="cursor:pointer;background:linear-gradient(180deg,#181f2c 0%,#12151c 100%);border:1px solid #388bfd55;border-radius:10px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;transition:border-color 0.15s;" onmouseover="this.style.borderColor='#58a6ff'" onmouseout="this.style.borderColor='#388bfd55'">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <strong style="font-size:16px;color:#79c0ff;display:flex;align-items:center;gap:6px;">📁 ${esc(d.name)}</strong>
            <div style="display:flex;gap:6px;align-items:center;">
              <span class="badge" style="background:rgba(56,139,253,0.18);color:#58a6ff;border:1px solid #388bfd66;margin:0;">${count} ${count === 1 ? 'programa' : 'programas'}</span>
              ${visBadge(d.visibility)}
            </div>
          </div>
          <p style="margin:0;font-size:13px;color:#8b949e;line-height:1.45;">${esc(d.description || 'Carpeta de programas y herramientas')}</p>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12px;color:#58a6ff;font-weight:600;">Abrir directorio →</span>
          <div style="display:flex;gap:6px;">${dirManageBtns}</div>
        </div>
      </div>`;
  }

  function ensureBreadcrumbBar(grid, activeDir) {
    let bar = document.getElementById('programs-dir-breadcrumb');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'programs-dir-breadcrumb';
      grid.parentElement.insertBefore(bar, grid);
    }
    if (!activeDir) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    const dirBtns = activeDir.can_manage
      ? `<div style="display:flex;gap:6px;">
           <button type="button" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#d29922;color:#d29922;" onclick="openDirectoryModal('${activeDir.id}')">Opciones del directorio</button>
           <button type="button" class="danger" style="padding:4px 10px;font-size:12px;" onclick="deleteProgramDirectory('${activeDir.id}', '${esc(activeDir.name)}')">Quitar directorio</button>
         </div>`
      : '';
    bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:#161b22;border:1px solid #30363d;border-radius:8px;padding:10px 14px;margin-bottom:14px;';
    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <button type="button" class="secondary" style="padding:5px 12px;font-size:12px;" onclick="openProgramDirectory('')">← Volver a todos</button>
        <strong style="color:#79c0ff;font-size:15px;">📁 ${esc(activeDir.name)}</strong>
        ${activeDir.description ? `<span style="color:#8b949e;font-size:12px;">— ${esc(activeDir.description)}</span>` : ''}
      </div>
      ${dirBtns}`;
  }

  function renderProgramsGrid(grid, list, dirs) {
    const dirList = dirs || [];
    const activeDir = _currentDirId ? dirList.find(d => d.id === _currentDirId) : null;
    if (_currentDirId && !activeDir) _currentDirId = '';
    ensureBreadcrumbBar(grid, activeDir);

    if (activeDir) {
      const inside = list.filter(p => (p.dir_id || '') === activeDir.id);
      if (!inside.length) {
        grid.innerHTML = '<div style="color:#8b949e;padding:12px;">Este directorio está vacío. Usa "+ Añadir Programa" para subir o mover herramientas aquí.</div>';
        return;
      }
      grid.innerHTML = inside.map(renderProgramCard).join('');
      return;
    }

    const validDirIds = new Set(dirList.map(d => d.id));
    const rootPrograms = list.filter(p => !p.dir_id || !validDirIds.has(p.dir_id));

    if (!dirList.length && !rootPrograms.length) {
      grid.innerHTML = '<div style="color:#8b949e;padding:12px;">No hay programas disponibles para tu nivel de acceso.</div>';
      return;
    }

    const dirCards = dirList.map(d => {
      const count = list.filter(p => p.dir_id === d.id).length;
      return renderDirectoryCard(d, count);
    }).join('');

    grid.innerHTML = dirCards + rootPrograms.map(renderProgramCard).join('');
  }

  function syncToolbarButtons(panel) {
    const headerRow = panel.querySelector('div > button.secondary')?.parentElement;
    if (!headerRow) return;

    let leftGroup = document.getElementById('programs-left-actions');
    if (!leftGroup) {
      leftGroup = document.createElement('div');
      leftGroup.id = 'programs-left-actions';
      leftGroup.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
      headerRow.prepend(leftGroup);
    }

    let addBtn = document.getElementById('btn-add-program');
    if (!addBtn) {
      addBtn = document.createElement('button');
      addBtn.id = 'btn-add-program';
      addBtn.type = 'button';
      addBtn.style.cssText = 'background:#238636;padding:6px 14px;font-size:13px;cursor:pointer;';
      addBtn.textContent = '+ Añadir Programa';
      addBtn.setAttribute('onclick', 'window.openProgramModal(null)');
      leftGroup.appendChild(addBtn);
    }

    let addDirBtn = document.getElementById('btn-add-program-dir');
    if (true) {
      if (!addDirBtn) {
        addDirBtn = document.createElement('button');
        addDirBtn.id = 'btn-add-program-dir';
        addDirBtn.type = 'button';
        addDirBtn.style.cssText = 'background:#1f6feb;padding:6px 14px;font-size:13px;cursor:pointer;';
        addDirBtn.textContent = '+ Añadir Directorio';
        addDirBtn.setAttribute('onclick', 'window.openDirectoryModal(null)');
        leftGroup.appendChild(addDirBtn);
      }
      addDirBtn.style.display = '';
    } else if (addDirBtn) {
      addDirBtn.style.display = 'none';
    }
  }

  window.loadProgramsPanel = async function (forceRefresh) {
    const panel = document.getElementById('programs-panel');
    const grid = document.getElementById('programs-grid');
    if (!panel || !grid) return;

    syncToolbarButtons(panel);
    if (window._programsCache.length || window._programDirsCache.length) {
      renderProgramsGrid(grid, window._programsCache, window._programDirsCache);
    } else if (!grid.children.length) {
      grid.innerHTML = '<div style="color:#8b949e;padding:10px;">Cargando programas...</div>';
    }

    if (_programsFetching && !forceRefresh) return;
    _programsFetching = true;
    try {
      const res = await fetch('/api/programs?t=' + Date.now(), { cache: 'no-store' });
      const data = await res.json();
      const list = data.programs || [];
      const dirs = data.directories || [];
      window._programsCache = list;
      window._programDirsCache = dirs;
      window._canManageProgramDirs = !!data.can_manage_dirs;
      syncToolbarButtons(panel);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          programs: list,
          directories: dirs,
          can_manage_dirs: window._canManageProgramDirs
        }));
      } catch (_) {}
      renderProgramsGrid(grid, list, dirs);
    } catch (e) {
      if (!window._programsCache.length && !window._programDirsCache.length) {
        grid.innerHTML = '<div style="color:#f85149;padding:10px;">Error cargando programas.</div>';
      }
    } finally {
      _programsFetching = false;
    }
  };

  window.openDirectoryModal = function (dirId) {
    let modal = document.getElementById('program-dir-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'program-dir-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100006;align-items:center;justify-content:center;padding:20px;';
      (document.getElementById('programs-panel') || document.body).appendChild(modal);
    }

    const dir = dirId ? window._programDirsCache.find(x => x.id === dirId) : null;
    const title = dir ? 'Opciones del Directorio' : 'Crear Nuevo Directorio';

    modal.innerHTML = `
      <div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:460px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.8);">
        <h3 style="margin:0 0 14px 0;color:#79c0ff;">📁 ${title}</h3>
        <div style="display:flex;flex-direction:column;gap:11px;font-size:13px;">
          <label>Nombre del directorio *
            <input id="pd-name" type="text" value="${dir ? esc(dir.name) : ''}" placeholder="Ej: Clientes Cataclysm (4.x)" style="width:100%;box-sizing:border-box;margin-top:4px;">
          </label>
          <label>Visibilidad
            <select id="pd-visibility" style="width:100%;box-sizing:border-box;margin-top:4px;">
              <option value="user" ${(!dir || dir.visibility === 'user') ? 'selected' : ''}>Usuario (Todos)</option>
              <option value="admin" ${(dir && dir.visibility === 'admin') ? 'selected' : ''}>Administrador</option>
              <option value="owner" ${(dir && dir.visibility === 'owner') ? 'selected' : ''}>Propietario</option>
            </select>
          </label>
          <label>Descripción (opcional)
            <textarea id="pd-desc" rows="2" placeholder="Ej: Ejecutables parcheados para ingeniería inversa..." style="width:100%;box-sizing:border-box;margin-top:4px;background:#222630;color:#fff;border:1px solid #333;border-radius:4px;padding:8px;">${dir ? esc(dir.description) : ''}</textarea>
          </label>
        </div>
        <div id="pd-err" style="color:#f85149;font-size:12px;margin-top:8px;display:none;"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;">
          <div>
            ${dir ? `<button type="button" class="danger" style="font-size:12px;" onclick="document.getElementById('program-dir-modal').style.display='none';deleteProgramDirectory('${dir.id}', '${esc(dir.name)}')">Quitar directorio</button>` : ''}
          </div>
          <div style="display:flex;gap:10px;">
            <button type="button" class="secondary" onclick="document.getElementById('program-dir-modal').style.display='none'">Cancelar</button>
            <button type="button" id="pd-save-btn" style="background:#1f6feb;">Guardar</button>
          </div>
        </div>
      </div>`;

    modal.style.setProperty('display', 'flex', 'important');
    document.getElementById('pd-save-btn').onclick = async () => {
      const name = document.getElementById('pd-name').value.trim();
      const visibility = document.getElementById('pd-visibility').value;
      const description = document.getElementById('pd-desc').value.trim();
      const errEl = document.getElementById('pd-err');

      if (!name) {
        errEl.textContent = 'El nombre del directorio es obligatorio.';
        errEl.style.display = 'block';
        return;
      }

      const fd = new FormData();
      fd.append('name', name);
      fd.append('visibility', visibility);
      fd.append('description', description);

      const btn = document.getElementById('pd-save-btn');
      btn.disabled = true;
      btn.textContent = 'Guardando...';
      try {
        const endpoint = dir ? `/api/program-dirs/${dir.id}` : '/api/program-dirs';
        const method = dir ? 'PUT' : 'POST';
        const res = await fetch(endpoint, { method, body: fd });
        const d = await res.json();
        if (!res.ok) {
          errEl.textContent = d.detail || 'Error al guardar directorio';
          errEl.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Guardar';
          return;
        }
        modal.style.display = 'none';
        loadProgramsPanel(true);
      } catch (e) {
        errEl.textContent = 'Error de red: ' + e;
        errEl.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Guardar';
      }
    };
  };

  window.deleteProgramDirectory = async function (dirId, dirName) {
    if (!confirm(`¿Quitar el directorio "${dirName}"? Los programas que contenga NO se borrarán, volverán a la vista principal.`)) return;
    const res = await fetch(`/api/program-dirs/${dirId}`, { method: 'DELETE' });
    if (res.ok) {
      if (_currentDirId === dirId) _currentDirId = '';
      loadProgramsPanel(true);
    } else {
      const d = await res.json().catch(() => ({}));
      alert(d.detail || 'No se pudo quitar el directorio.');
    }
  };

  window.openProgramModal = function (progId) {
    let modal = document.getElementById('program-editor-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'program-editor-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100005;align-items:center;justify-content:center;padding:20px;';
      (document.getElementById('programs-panel') || document.body).appendChild(modal);
    }

    const item = progId ? window._programsCache.find(x => x.id === progId) : null;
    const title = item ? 'Editar Programa' : 'Añadir Nuevo Programa';
    const selectedDirId = item ? (item.dir_id || '') : (_currentDirId || '');
    const dirOptions = [
      `<option value="">— Sin directorio (Raíz) —</option>`,
      ...(window._programDirsCache || []).map(d =>
        `<option value="${esc(d.id)}" ${selectedDirId === d.id ? 'selected' : ''}>📁 ${esc(d.name)}</option>`
      )
    ].join('');

    modal.innerHTML = `
      <div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:520px;width:100%;padding:22px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,0.8);">
        <h3 style="margin:0 0 14px 0;color:#58a6ff;">${title}</h3>
        <div style="display:flex;flex-direction:column;gap:11px;font-size:13px;">
          <label>Nombre del programa *
            <input id="pm-name" type="text" value="${item ? esc(item.name) : ''}" placeholder="Ej: WowPacketParser" style="width:100%;box-sizing:border-box;margin-top:4px;">
          </label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <label>Categoría / Etiqueta
              <input id="pm-tag" type="text" value="${item ? esc(item.tag) : 'Utilidad'}" placeholder="Sniffer, Parser..." style="width:100%;box-sizing:border-box;margin-top:4px;">
            </label>
            <label>Visibilidad
              <select id="pm-visibility" style="width:100%;box-sizing:border-box;margin-top:4px;">
                <option value="user" ${(!item || item.visibility === 'user') ? 'selected' : ''}>Usuario (Todos)</option>
                <option value="admin" ${(item && item.visibility === 'admin') ? 'selected' : ''}>Administrador</option>
                <option value="owner" ${(item && item.visibility === 'owner') ? 'selected' : ''}>Propietario</option>
              </select>
            </label>
          </div>
          <label>Directorio / Carpeta
            <select id="pm-dir" style="width:100%;box-sizing:border-box;margin-top:4px;">
              ${dirOptions}
            </select>
          </label>
          <label>Descripción
            <textarea id="pm-desc" rows="3" placeholder="Breve descripción de la herramienta..." style="width:100%;box-sizing:border-box;margin-top:4px;background:#222630;color:#fff;border:1px solid #333;border-radius:4px;padding:8px;">${item ? esc(item.description) : ''}</textarea>
          </label>
          <label>Subir archivo del programa (opcional si pones enlace)
            <div style="display:flex;align-items:center;gap:8px;margin-top:4px;background:#222630;border:1px solid #333;border-radius:4px;padding:6px 8px;">
              <input id="pm-file" type="file" style="display:none;" onchange="document.getElementById('pm-file-name').textContent = this.files[0] ? this.files[0].name : (window.WPP_I18N ? window.WPP_I18N.t('Ningún archivo seleccionado') : 'Ningún archivo seleccionado')">
              <button type="button" class="secondary" style="padding:4px 10px;font-size:12px;flex-shrink:0;" onclick="document.getElementById('pm-file').click()">Seleccionar archivo</button>
              <span id="pm-file-name" style="font-size:12px;color:#8b949e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Ningún archivo seleccionado</span>
            </div>
          </label>
          <label>O enlace externo / URL de descarga
            <input id="pm-url" type="text" value="${item ? esc(item.url) : ''}" placeholder="https://github.com..." style="width:100%;box-sizing:border-box;margin-top:4px;">
          </label>
        </div>
        <div id="pm-err" style="color:#f85149;font-size:12px;margin-top:8px;display:none;"></div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
          <button type="button" class="secondary" onclick="document.getElementById('program-editor-modal').style.display='none'">Cancelar</button>
          <button type="button" id="pm-save-btn" style="background:#238636;">Guardar</button>
        </div>
      </div>`;

    modal.style.setProperty('display', 'flex', 'important');
    document.getElementById('pm-save-btn').onclick = async () => {
      const name = document.getElementById('pm-name').value.trim();
      const tag = document.getElementById('pm-tag').value.trim();
      const visibility = document.getElementById('pm-visibility').value;
      const dirId = document.getElementById('pm-dir').value;
      const description = document.getElementById('pm-desc').value.trim();
      const url = document.getElementById('pm-url').value.trim();
      const fileInp = document.getElementById('pm-file');
      const errEl = document.getElementById('pm-err');

      if (!name) { errEl.textContent = 'El nombre es obligatorio.'; errEl.style.display = 'block'; return; }
      if (!url && (!fileInp.files || !fileInp.files.length)) {
        errEl.textContent = 'Debes subir un archivo o indicar una URL.';
        errEl.style.display = 'block';
        return;
      }

      const fd = new FormData();
      fd.append('name', name);
      fd.append('tag', tag);
      fd.append('visibility', visibility);
      fd.append('dir_id', dirId);
      fd.append('description', description);
      fd.append('url', url);
      if (fileInp.files && fileInp.files[0]) fd.append('file', fileInp.files[0]);

      const btn = document.getElementById('pm-save-btn');
      btn.disabled = true;
      btn.textContent = 'Guardando...';
      try {
        const endpoint = item ? `/api/programs/${item.id}` : '/api/programs';
        const method = item ? 'PUT' : 'POST';
        const res = await fetch(endpoint, { method, body: fd });
        const d = await res.json();
        if (!res.ok) {
          errEl.textContent = d.detail || 'Error al guardar';
          errEl.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Guardar';
          return;
        }
        modal.style.display = 'none';
        loadProgramsPanel(true);
      } catch (e) {
        errEl.textContent = 'Error de red: ' + e;
        errEl.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Guardar';
      }
    };
  };

  window.deleteProgramItem = async function (progId, progName) {
    if (!confirm(`¿Seguro que quieres borrar "${progName}"?`)) return;
    const res = await fetch(`/api/programs/${progId}`, { method: 'DELETE' });
    if (res.ok) loadProgramsPanel(true);
  };

  window.addEventListener('DOMContentLoaded', () => {
    const panel = document.getElementById('programs-panel');
    if (panel) {
      loadProgramsPanel();
      new MutationObserver(() => {
        if (!panel.classList.contains('hidden')) loadProgramsPanel();
      }).observe(panel, { attributes: true, attributeFilter: ['class'] });
    }
  });
})();

