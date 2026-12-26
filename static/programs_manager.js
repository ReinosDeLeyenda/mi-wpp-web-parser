(function () {
  const CACHE_KEY = 'wpp_programs_cache_v1';
  try {
    window._programsCache = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
  } catch (_) {
    window._programsCache = [];
  }
  let _programsFetching = false;

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function visBadge(vis) {
    if (vis === 'owner') return '<span class="badge" style="background:rgba(248,81,73,0.18);color:#f85149;border:1px solid #f85149;margin:0;">Propietario</span>';
    if (vis === 'admin') return '<span class="badge" style="background:rgba(210,153,34,0.18);color:#d29922;border:1px solid #d29922;margin:0;">Admin</span>';
    return '<span class="badge" style="background:rgba(63,185,80,0.18);color:#3fb950;border:1px solid #3fb950;margin:0;">Usuario</span>';
  }

  function renderProgramsGrid(grid, list) {
    if (!list.length) {
      grid.innerHTML = '<div style="color:#8b949e;padding:12px;">No hay programas disponibles para tu nivel de acceso.</div>';
      return;
    }
    grid.innerHTML = list.map(p => {
      const manageBtns = p.can_manage
        ? `<button type="button" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#58a6ff;color:#58a6ff;" onclick="openProgramModal('${p.id}')">Editar</button>
           <button type="button" class="danger" style="padding:5px 10px;font-size:12px;" onclick="deleteProgramItem('${p.id}', '${esc(p.name)}')">Borrar</button>`
        : '';
      const dlBtn = p.download_url
        ? `<a href="${esc(p.download_url)}" target="_blank" rel="noopener" style="background:#238636;color:#fff;text-decoration:none;padding:6px 12px;border-radius:6px;font-size:12px;font-weight:600;">Descargar</a>`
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
    }).join('');
  }

  window.loadProgramsPanel = async function (forceRefresh) {
    const panel = document.getElementById('programs-panel');
    const grid = document.getElementById('programs-grid');
    if (!panel || !grid) return;

    const headerActions = panel.querySelector('div > button.secondary')?.parentElement;
    if (headerActions && !document.getElementById('btn-add-program')) {
      const addBtn = document.createElement('button');
      addBtn.id = 'btn-add-program';
      addBtn.type = 'button';
      addBtn.style.cssText = 'background:#238636;padding:6px 14px;font-size:13px;';
      addBtn.textContent = '+ Añadir Programa';
      addBtn.onclick = () => openProgramModal(null);
      headerActions.prepend(addBtn);
    }

    if (window._programsCache.length) {
      renderProgramsGrid(grid, window._programsCache);
    } else if (!grid.children.length) {
      grid.innerHTML = '<div style="color:#8b949e;padding:10px;">Cargando programas...</div>';
    }

    if (_programsFetching && !forceRefresh) return;
    _programsFetching = true;
    try {
      const res = await fetch('/api/programs?t=' + Date.now(), { cache: 'no-store' });
      const data = await res.json();
      const list = data.programs || [];
      window._programsCache = list;
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)); } catch (_) {}
      renderProgramsGrid(grid, list);
    } catch (e) {
      if (!window._programsCache.length) {
        grid.innerHTML = '<div style="color:#f85149;padding:10px;">Error cargando programas.</div>';
      }
    } finally {
      _programsFetching = false;
    }
  };
  window.openProgramModal = function (progId) {
    let modal = document.getElementById('program-editor-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'program-editor-modal';
      modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100005;align-items:center;justify-content:center;padding:20px;';
      document.body.appendChild(modal);
    }

    const item = progId ? window._programsCache.find(x => x.id === progId) : null;
    const title = item ? 'Editar Programa' : 'Añadir Nuevo Programa';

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

    modal.style.display = 'flex';
    document.getElementById('pm-save-btn').onclick = async () => {
      const name = document.getElementById('pm-name').value.trim();
      const tag = document.getElementById('pm-tag').value.trim();
      const visibility = document.getElementById('pm-visibility').value;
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
        loadProgramsPanel();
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
    if (res.ok) loadProgramsPanel();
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
