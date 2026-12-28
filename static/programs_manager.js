(function () {
  const CACHE_KEY = 'wpp_programs_cache_v3';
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
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '\u0027' }[c]));
  }

  function visBadge(vis) {
    if (vis === 'owner') return '<span class="badge" style="background:rgba(248,81,73,0.18);color:#f85149;border:1px solid #f85149;margin:0;">Propietario</span>';
    if (vis === 'admin') return '<span class="badge" style="background:rgba(210,153,34,0.18);color:#d29922;border:1px solid #d29922;margin:0;">Admin</span>';
    return '<span class="badge" style="background:rgba(63,185,80,0.18);color:#3fb950;border:1px solid #3fb950;margin:0;">Usuario</span>';
  }

  function getDirTrail(dirId, dirs) {
    const trail = [];
    const seen = new Set();
    const byId = new Map((dirs || []).map(d => [d.id, d]));
    let cur = byId.get(dirId);
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      trail.unshift(cur);
      cur = cur.parent_id ? byId.get(cur.parent_id) : null;
    }
    return trail;
  }

  function getDirDescendantIds(dirId, dirs) {
    const res = new Set();
    const stack = [dirId];
    while (stack.length) {
      const id = stack.pop();
      for (const d of (dirs || [])) {
        if ((d.parent_id || '') === id && !res.has(d.id)) {
          res.add(d.id);
          stack.push(d.id);
        }
      }
    }
    return res;
  }

  function buildDirHierarchyOptions(dirs, selectedId, excludeIds) {
    const excluded = excludeIds || new Set();
    const validDirs = (dirs || []).filter(d => !excluded.has(d.id));
    const byParent = new Map();
    for (const d of validDirs) {
      const pid = (d.parent_id && validDirs.some(x => x.id === d.parent_id)) ? d.parent_id : "";
      if (!byParent.has(pid)) byParent.set(pid, []);
      byParent.get(pid).push(d);
    }
    const lines = [];
    function walk(pid, depth) {
      for (const d of (byParent.get(pid) || [])) {
        const pad = depth > 0 ? "\u00A0\u00A0\u00A0\u00A0".repeat(depth) + "\u2514\u00A0" : "";
        const label = `${pad}\uD83D\uDCC1 ${esc(d.name)}`;
        lines.push(`<option value="${esc(d.id)}" ${selectedId === d.id ? "selected" : ""}>${label}</option>`);
        walk(d.id, depth + 1);
      }
    }
    walk("", 0);
    return lines.join("");
  }

  
  window.trackProgramDownload = function (progId) {
    try {
      fetch(`/api/programs/${progId}/track-download`, { method: "POST", keepalive: true }).catch(() => {});
      const item = (window._programsCache || []).find(x => x.id === progId);
      if (item) {
        item.download_count = Number(item.download_count || 0) + 1;
        const grid = document.getElementById("programs-grid");
        if (grid) renderProgramsGrid(grid, window._programsCache, window._programDirsCache);
      }
    } catch (_) {}
  };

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
      ? `<a href="${esc(dlUrl)}" target="_blank" rel="noopener" style="background:#238636;color:#fff;text-decoration:none;padding:6px 12px;border-radius:6px;font-size:12px;font-weight:600;">${window._t ? _t('Descargar') : 'Descargar'}</a>`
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

  function renderDirectoryCard(d, progCount, subDirCount) {
    const dirManageBtns = d.can_manage
      ? `<button type="button" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#d29922;color:#d29922;" onclick="event.stopPropagation();openDirectoryModal('${d.id}')">Opciones</button>
         <button type="button" class="danger" style="padding:5px 10px;font-size:12px;" onclick="event.stopPropagation();deleteProgramDirectory('${d.id}', '${esc(d.name)}')">Quitar</button>`
      : '';
    const subBadge = subDirCount > 0
      ? `<span class="badge" style="background:rgba(163,113,247,0.18);color:#d2a8ff;border:1px solid #a371f766;margin:0;">${subDirCount} ${window._t ? _t(subDirCount === 1 ? 'subcarpeta' : 'subcarpetas') : (subDirCount === 1 ? 'subcarpeta' : 'subcarpetas')}</span>`
      : '';
    return `
      <div onclick="openProgramDirectory('${d.id}')" style="cursor:pointer;background:linear-gradient(180deg,#181f2c 0%,#12151c 100%);border:1px solid #388bfd55;border-radius:10px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;transition:border-color 0.15s;" onmouseover="this.style.borderColor='#58a6ff'" onmouseout="this.style.borderColor='#388bfd55'">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <strong style="font-size:16px;color:#79c0ff;display:flex;align-items:center;gap:6px;">📁 ${esc(d.name)}</strong>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              ${subBadge}
              <span class="badge" style="background:rgba(56,139,253,0.18);color:#58a6ff;border:1px solid #388bfd66;margin:0;">${progCount} ${window._t ? _t(progCount === 1 ? 'programa' : 'programas') : (progCount === 1 ? 'programa' : 'programas')}</span>
              ${visBadge(d.visibility)}
            </div>
          </div>
          <p style="margin:0;font-size:13px;color:#8b949e;line-height:1.45;">${esc(d.description || (window._t ? _t('Carpeta de programas y herramientas') : 'Carpeta de programas y herramientas'))}</p>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12px;color:#58a6ff;font-weight:600;">Abrir directorio →</span>
          <div style="display:flex;gap:6px;">${dirManageBtns}</div>
        </div>
      </div>`;
  }

  function ensureBreadcrumbBar(grid, activeDir, dirs) {
    let bar = document.getElementById("programs-dir-breadcrumb");
    if (!bar) { bar = document.createElement("div"); bar.id = "programs-dir-breadcrumb"; grid.parentElement.insertBefore(bar, grid); }
    if (!activeDir) { bar.style.display = "none"; bar.innerHTML = ""; return; }
    const trail = getDirTrail(activeDir.id, dirs);
    const parentId = trail.length > 1 ? trail[trail.length - 2].id : "";
    const crumbsHtml = [`<a href="javascript:void(0)" onclick="openProgramDirectory('')" style="color:#58a6ff;text-decoration:none;font-weight:600;">Raiz</a>`, ...trail.map((d, i) => i === trail.length - 1 ? `<strong style="color:#79c0ff;">${esc(d.name)}</strong>` : `<a href="javascript:void(0)" onclick="openProgramDirectory('${d.id}')" style="color:#58a6ff;text-decoration:none;">${esc(d.name)}</a>`)].join(" / ");
    const dirBtns = activeDir.can_manage ? `<div style="display:flex;gap:6px;"><button type="button" style="background:#1f6feb;padding:4px 10px;font-size:12px;" onclick="openDirectoryModal(null)">+ Subdirectorio</button><button type="button" class="secondary" style="padding:4px 10px;font-size:12px;border-color:#d29922;color:#d29922;" onclick="openDirectoryModal('${activeDir.id}')">Opciones</button><button type="button" class="danger" style="padding:4px 10px;font-size:12px;" onclick="deleteProgramDirectory('${activeDir.id}', '${esc(activeDir.name)}')">Quitar</button></div>` : "";
    bar.style.cssText = "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:#161b22;border:1px solid #30363d;border-radius:8px;padding:10px 14px;margin-bottom:14px;";
    bar.innerHTML = `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;"><button type="button" class="secondary" style="padding:4px 10px;font-size:12px;" onclick="openProgramDirectory('${parentId}')">Subir</button>${crumbsHtml}</div>${dirBtns}`;
  }

  function renderProgramsGrid(grid, list, dirs) {
    const dirList = dirs || [], validDirIds = new Set(dirList.map(d => d.id));
    const activeDir = _currentDirId ? dirList.find(d => d.id === _currentDirId) : null;
    if (_currentDirId && !activeDir) _currentDirId = "";
    ensureBreadcrumbBar(grid, activeDir, dirList);
    const curPid = activeDir ? activeDir.id : "";
    const childDirs = dirList.filter(d => ((d.parent_id && validDirIds.has(d.parent_id)) ? d.parent_id : "") === curPid);
    const childProgs = list.filter(p => ((p.dir_id && validDirIds.has(p.dir_id)) ? p.dir_id : "") === curPid);
    if (!childDirs.length && !childProgs.length) { grid.innerHTML = "<div style='color:#8b949e;padding:12px;'>Directorio vacio.</div>"; return; }
    grid.innerHTML = childDirs.map(d => renderDirectoryCard(d, list.filter(p => p.dir_id === d.id).length, dirList.filter(s => s.parent_id === d.id).length)).join("") + childProgs.map(renderProgramCard).join("");
  }

  function syncToolbarButtons(panel) {
    const headerRow = panel.querySelector("div > button.secondary")?.parentElement;
    if (!headerRow) return;
    let leftGroup = document.getElementById("programs-left-actions");
    if (!leftGroup) { leftGroup = document.createElement("div"); leftGroup.id = "programs-left-actions"; leftGroup.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;"; headerRow.prepend(leftGroup); }
    if (!document.getElementById("btn-add-program")) { const b = document.createElement("button"); b.id = "btn-add-program"; b.type = "button"; b.style.cssText = "background:#238636;padding:6px 14px;font-size:13px;"; b.textContent = (window._t ? _t("+ Añadir Programa") : "+ Añadir Programa"); b.setAttribute("onclick", "window.openProgramModal(null)"); leftGroup.appendChild(b); }
    if (!document.getElementById("btn-add-program-dir")) { const b = document.createElement("button"); b.id = "btn-add-program-dir"; b.type = "button"; b.style.cssText = "background:#1f6feb;padding:6px 14px;font-size:13px;"; b.textContent = (window._t ? _t("+ Añadir Directorio") : "+ Añadir Directorio"); b.setAttribute("onclick", "window.openDirectoryModal(null)"); leftGroup.appendChild(b); }
  }

  window.loadProgramsPanel = async function (forceRefresh) {
    const panel = document.getElementById("programs-panel"), grid = document.getElementById("programs-grid");
    if (!panel || !grid) return;
    syncToolbarButtons(panel);
    if (window._programsCache.length || window._programDirsCache.length) renderProgramsGrid(grid, window._programsCache, window._programDirsCache);
    if (_programsFetching && !forceRefresh) return;
    _programsFetching = true;
    try {
      const res = await fetch("/api/programs?t=" + Date.now(), { cache: "no-store" });
      const data = await res.json();
      window._programsCache = data.programs || []; window._programDirsCache = data.directories || []; window._canManageProgramDirs = !!data.can_manage_dirs;
      syncToolbarButtons(panel);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ programs: window._programsCache, directories: window._programDirsCache, can_manage_dirs: window._canManageProgramDirs })); } catch (_) {}
      renderProgramsGrid(grid, window._programsCache, window._programDirsCache);
    } finally { _programsFetching = false; }
  };

  window.openDirectoryModal = function (dirId) {
    let modal = document.getElementById("program-dir-modal");
    if (!modal) { modal = document.createElement("div"); modal.id = "program-dir-modal"; modal.style.cssText = "display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100006;align-items:center;justify-content:center;padding:20px;"; (document.getElementById("programs-panel") || document.body).appendChild(modal); }
    const dir = dirId ? window._programDirsCache.find(x => x.id === dirId) : null;
    const selectedParentId = dir ? (dir.parent_id || "") : (_currentDirId || "");
    const excludeIds = dir ? new Set([dir.id, ...getDirDescendantIds(dir.id, window._programDirsCache)]) : new Set();
    const parentOpts = `<option value="">-- Raiz --</option>` + buildDirHierarchyOptions(window._programDirsCache, selectedParentId, excludeIds);
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:460px;width:100%;padding:22px;color:#e6edf3;"><h3 style="margin:0 0 14px 0;color:#79c0ff;">${dir ? "Opciones del Directorio" : "Nuevo Directorio"}</h3><div style="display:flex;flex-direction:column;gap:10px;font-size:13px;"><label>${window._t ? _t('Nombre *') : 'Nombre *'}<input id="pd-name" type="text" value="${dir ? esc(dir.name) : ""}" style="width:100%;box-sizing:border-box;margin-top:4px;"></label><label>Directorio padre<select id="pd-parent" style="width:100%;box-sizing:border-box;margin-top:4px;">${parentOpts}</select></label><label>${window._t ? _t('Visibilidad') : 'Visibilidad'}<select id="pd-visibility" style="width:100%;box-sizing:border-box;margin-top:4px;"><option value="user" ${(!dir || dir.visibility === "user") ? "selected" : ""}>Usuario</option><option value="admin" ${(dir && dir.visibility === "admin") ? "selected" : ""}>Admin</option><option value="owner" ${(dir && dir.visibility === "owner") ? "selected" : ""}>${window._t ? _t('Propietario') : 'Propietario'}</option></select></label><label>${window._t ? _t('Descripcion') : 'Descripcion'}<textarea id="pd-desc" rows="2" style="width:100%;box-sizing:border-box;margin-top:4px;background:#222630;color:#fff;border:1px solid #333;border-radius:4px;padding:8px;">${dir ? esc(dir.description) : ""}</textarea></label></div><div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;"><button type="button" class="secondary" onclick="document.getElementById('program-dir-modal').style.display='none'">${window._t ? _t('Cancelar') : 'Cancelar'}</button><button type="button" id="pd-save-btn" style="background:#1f6feb;">${window._t ? _t('Guardar') : 'Guardar'}</button></div></div>`;
    modal.style.setProperty("display", "flex", "important");
    document.getElementById("pd-save-btn").onclick = async () => {
      const name = document.getElementById("pd-name").value.trim();
      if (!name) return;
      const fd = new FormData();
      fd.append("name", name); fd.append("parent_id", document.getElementById("pd-parent").value); fd.append("visibility", document.getElementById("pd-visibility").value); fd.append("description", document.getElementById("pd-desc").value.trim());
      const res = await fetch(dir ? `/api/program-dirs/${dir.id}` : "/api/program-dirs", { method: dir ? "PUT" : "POST", body: fd });
      if (res.ok) { modal.style.display = "none"; loadProgramsPanel(true); }
    };
  };

  window.deleteProgramDirectory = async function (dirId, dirName) {
    if (!confirm(`Quitar directorio "${dirName}"?`)) return;
    const res = await fetch(`/api/program-dirs/${dirId}`, { method: "DELETE" });
    if (res.ok) { if (_currentDirId === dirId) _currentDirId = ""; loadProgramsPanel(true); }
  };

  window.openProgramModal = function (progId) {
    let modal = document.getElementById("program-editor-modal");
    if (!modal) { modal = document.createElement("div"); modal.id = "program-editor-modal"; modal.style.cssText = "display:none;position:fixed;inset:0;background:rgba(1,4,9,0.85);z-index:100005;align-items:center;justify-content:center;padding:20px;"; (document.getElementById("programs-panel") || document.body).appendChild(modal); }
    const item = progId ? window._programsCache.find(x => x.id === progId) : null;
    const selDir = item ? (item.dir_id || "") : (_currentDirId || "");
    const dirOpts = `<option value="">${window._t ? _t('-- Sin directorio --') : '-- Sin directorio --'}</option>` + buildDirHierarchyOptions(window._programDirsCache, selDir, null);
    modal.innerHTML = `<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:520px;width:100%;padding:22px;color:#e6edf3;"><h3 style="margin:0 0 14px 0;color:#58a6ff;">${window._t ? _t(item ? "Editar Programa" : "Añadir Programa") : (item ? "Editar Programa" : "Añadir Programa")}</h3><div style="display:flex;flex-direction:column;gap:10px;font-size:13px;"><label>${window._t ? _t('Nombre *') : 'Nombre *'}<input id="pm-name" type="text" value="${item ? esc(item.name) : ""}" style="width:100%;box-sizing:border-box;margin-top:4px;"></label><label>${window._t ? _t('Etiqueta') : 'Etiqueta'}<input id="pm-tag" type="text" value="${item ? esc(item.tag) : "Utilidad"}" style="width:100%;box-sizing:border-box;margin-top:4px;"></label><label>${window._t ? _t('Visibilidad') : 'Visibilidad'}<select id="pm-visibility" style="width:100%;box-sizing:border-box;margin-top:4px;"><option value="user" ${(!item || item.visibility === "user") ? "selected" : ""}>Usuario</option><option value="admin" ${(item && item.visibility === "admin") ? "selected" : ""}>Admin</option><option value="owner" ${(item && item.visibility === "owner") ? "selected" : ""}>${window._t ? _t('Propietario') : 'Propietario'}</option></select></label><label>${window._t ? _t('Directorio') : 'Directorio'}<select id="pm-dir" style="width:100%;box-sizing:border-box;margin-top:4px;">${dirOpts}</select></label><label>${window._t ? _t('Descripcion') : 'Descripcion'}<textarea id="pm-desc" rows="2" style="width:100%;box-sizing:border-box;margin-top:4px;background:#222630;color:#fff;border:1px solid #333;border-radius:4px;padding:8px;">${item ? esc(item.description) : ""}</textarea></label><label>${window._t ? _t('Archivo') : 'Archivo'}<input id="pm-file" type="file" style="margin-top:4px;"></label><label>URL<input id="pm-url" type="text" value="${item ? esc(item.url) : ""}" style="width:100%;box-sizing:border-box;margin-top:4px;"></label></div><div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;"><button type="button" class="secondary" onclick="document.getElementById('program-editor-modal').style.display='none'">${window._t ? _t('Cancelar') : 'Cancelar'}</button><button type="button" id="pm-save-btn" style="background:#238636;">${window._t ? _t('Guardar') : 'Guardar'}</button></div></div>`;
    modal.style.setProperty("display", "flex", "important");
    document.getElementById("pm-save-btn").onclick = async () => {
      const fd = new FormData();
      fd.append("name", document.getElementById("pm-name").value.trim()); fd.append("tag", document.getElementById("pm-tag").value.trim()); fd.append("visibility", document.getElementById("pm-visibility").value); fd.append("dir_id", document.getElementById("pm-dir").value); fd.append("description", document.getElementById("pm-desc").value.trim()); fd.append("url", document.getElementById("pm-url").value.trim());
      const f = document.getElementById("pm-file").files[0]; if (f) fd.append("file", f);
      const res = await fetch(item ? `/api/programs/${item.id}` : "/api/programs", { method: item ? "PUT" : "POST", body: fd });
      if (res.ok) { modal.style.display = "none"; loadProgramsPanel(true); }
    };
  };

  window.deleteProgramItem = async function (progId, progName) {
    if (!confirm(`Borrar "${progName}"?`)) return;
    const res = await fetch(`/api/programs/${progId}`, { method: "DELETE" });
    if (res.ok) loadProgramsPanel(true);
  };

  window.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("programs-panel");
    if (panel) { loadProgramsPanel(); new MutationObserver(() => { if (!panel.classList.contains("hidden")) loadProgramsPanel(); }).observe(panel, { attributes: true, attributeFilter: ["class"] }); }
  });
})();

if (window.WPP_I18N && typeof window.WPP_I18N.setLang === "function") { setTimeout(() => window.WPP_I18N.setLang(window.WPP_I18N.current), 50); }
