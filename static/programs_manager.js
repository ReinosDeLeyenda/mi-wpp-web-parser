(() => {
  const grid = byId('programs-grid');
  const toolbar = document.createElement('div');
  toolbar.className = 'actions-group';
  toolbar.style.marginBottom = '14px';
  grid.before(toolbar);
  grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))';
  let current = '';
  let catalog;
  let request = 0;
  const selectedProgs = new Set();
  const selectedDirs = new Set();
  let sortMode = 'name_asc';
  let viewMode = localStorage.getItem('wpp_programs_view') || 'grid';
  let searchQuery = '';

  function parseVersionTuple(str) {
    const m = String(str || '').match(/(\d+(?:\.\d+)+|\b\d{4,6}\b)/);
    if (!m) return null;
    return m[1].split('.').map(n => parseInt(n, 10) || 0);
  }

  function compareVersionTuples(aStr, bStr) {
    const va = parseVersionTuple(aStr);
    const vb = parseVersionTuple(bStr);
    if (!va && !vb) return 0;
    if (!va) return 1;
    if (!vb) return -1;
    const len = Math.max(va.length, vb.length);
    for (let i = 0; i < len; i++) {
      const diff = (va[i] || 0) - (vb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  function countDirItemsRecursive(dirId) {
    let total = catalog.programs.filter(p => p.dir_id === dirId).length;
    for (const sub of catalog.directories.filter(d => d.parent_id === dirId)) {
      total += 1 + countDirItemsRecursive(sub.id);
    }
    return total;
  }

  function cmpName(a, b) {
    return String(a.name || '').trim().localeCompare(String(b.name || '').trim(), 'en', { numeric: true, sensitivity: 'base' });
  }

  function sortEntries(list, isFolder) {
    return [...list].sort((a, b) => {
      if (sortMode === 'name_desc') {
        return cmpName(b, a);
      }
      if (sortMode === 'count_desc' || sortMode === 'count_asc') {
        const ca = isFolder ? countDirItemsRecursive(a.id) : (Number(a.download_count) || 0);
        const cb = isFolder ? countDirItemsRecursive(b.id) : (Number(b.download_count) || 0);
        const diff = sortMode === 'count_desc' ? (cb - ca) : (ca - cb);
        return diff !== 0 ? diff : cmpName(a, b);
      }
      if (sortMode === 'date_desc' || sortMode === 'date_asc') {
        const da = Date.parse(a.created_at || '') || 0;
        const db = Date.parse(b.created_at || '') || 0;
        const diff = sortMode === 'date_desc' ? (db - da) : (da - db);
        return diff !== 0 ? diff : cmpName(a, b);
      }
      if (sortMode === 'ver_desc' || sortMode === 'ver_asc') {
        const labelA = `${a.name || ''} ${a.tag || ''} ${a.description || ''}`;
        const labelB = `${b.name || ''} ${b.tag || ''} ${b.description || ''}`;
        const diff = compareVersionTuples(labelA, labelB);
        const signed = sortMode === 'ver_desc' ? -diff : diff;
        return signed !== 0 ? signed : cmpName(a, b);
      }
      return cmpName(a, b);
    });
  }

  function button(label, action, style = 'secondary') {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = translate(label);
    node.className = style;
    node.onclick = action;
    return node;
  }

  function trail(folder) {
    const path = [];
    const seen = new Set();
    while (folder && !seen.has(folder.id)) {
      seen.add(folder.id);
      path.unshift(folder);
      folder = catalog.directories.find(d => d.id === folder.parent_id);
    }
    return path;
  }

  function route(folder, item) {
    const endpoint = folder ? '/api/program-dirs' : '/api/programs';
    return item ? endpoint + '/' + encodeURIComponent(item.id) : endpoint;
  }

  function externalLink(value) {
    try {
      const url = new URL(value);
      if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url;
    } catch { }
    return null;
  }

  function localDownload(item) {
    const path = route(false, item) + '/download';
    return item && (item.download_url || item.url) === path ? path : null;
  }

  function downloadLink(item) {
    const local = localDownload(item);
    const external = externalLink(item.download_url || item.url);
    if (!local && !external) return document.createTextNode(translate('Download unavailable'));
    const link = document.createElement('a');
    link.className = 'button main-action';
    link.textContent = translate(local ? 'Download' : 'External link');
    link.href = local || external.href;
    if (local) {
      link.download = '';
    } else {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = external.host;
      link.onclick = () => {
        api(route(false, item) + '/track-download', {method: 'POST', keepalive: true})
          .catch(err => showToast(err.message, 'error'));
      };
    }
    return link;
  }

  async function remove(folder, item) {
    const question = folder ? 'Remove the folder “{name}”?' :
      localDownload(item) ? 'Delete “{name}” and its uploaded file?' : 'Remove the link “{name}”?';
    if (!confirm(translate(question, {name: item.name}))) return;
    try {
      await api(route(folder, item), {method: 'DELETE'});
      selectedProgs.delete(item.id);
      selectedDirs.delete(item.id);
      await loadProgramsPanel();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function runBatch(payload) {
    try {
      await api('/api/programs/batch', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          ...payload,
          program_ids: [...selectedProgs],
          dir_ids: [...selectedDirs]
        })
      });
      selectedProgs.clear();
      selectedDirs.clear();
      await loadProgramsPanel();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function editor(folder, item, droppedFile = null) {
    const local = localDownload(item);
    const dialog = document.createElement('dialog');
    dialog.id = folder ? 'program-dir-modal' : 'program-editor-modal';
    dialog.setAttribute('aria-labelledby', 'program-editor-title'); dialog.style.cssText = 'background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:12px;padding:20px;width:min(92vw,480px);max-width:480px;margin:auto;box-shadow:0 16px 48px rgba(0,0,0,0.75);'; dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.innerHTML = `
      <h2 id="program-editor-title"></h2>
      <form>
        <label>Name<input name="name" required autofocus></label>
        <label><span>${folder ? 'Parent folder' : 'Folder'}</span>
          <select name="${folder ? 'parent_id' : 'dir_id'}"><option value="">All programs</option></select>
        </label>
        <label>Visibility<select name="visibility">
          <option value="user">User</option><option value="admin">Administrator</option>
          ${catalog.user.role === 'owner' ? '<option value="owner">Owner</option>' : ''}
        </select></label>
        <label>Description<textarea name="description" rows="2"></textarea></label>
        ${folder ? '' : `
          <label>Category / Tag<input name="tag"></label>
          <label><span>${local ? 'Replace file' : 'Choose file'}</span><input name="file" type="file"></label>
          <label>Or external download link / URL<input name="url" type="url" placeholder="https://"></label>
          ${local ? '<small>Leave both fields empty to keep the current file.</small>' : ''}`}
        <div class="feedback" role="alert"></div>
        <div class="buttons"><button type="button" class="secondary">Cancel</button>
          <button type="submit" class="main-action">Save</button></div>
      </form>`;
    dialog.querySelector('h2').textContent = folder ? (item ? 'Edit folder' : 'New folder') :
      (item ? 'Edit program' : 'New program');
    const form = dialog.querySelector('form');
    const destination = form.elements[folder ? 'parent_id' : 'dir_id'];
    for (const dir of catalog.directories) {
      const path = trail(dir);
      if (folder && item && path.some(d => d.id === item.id)) continue;
      const option = new Option(path.map(d => d.name).join(' / '), dir.id);
      option.dataset.raw = '';
      destination.add(option);
    }
    destination.value = item ? item[destination.name] || '' : current;
    if (item) {
      for (const key of ['name', 'description', 'visibility', 'tag']) {
        if (form.elements[key]) form.elements[key].value = item[key] || '';
      }
      if (!folder && !local) form.elements.url.value = item.download_url || item.url || '';
    }
    dialog.onclose = () => dialog.remove();
    form.querySelector('button[type=button]').onclick = () => dialog.close();
    form.onsubmit = async event => {
      event.preventDefault();
      const feedback = form.querySelector('[role=alert]');
      const data = new FormData(form);
      const save = form.querySelector('[type=submit]');
      if (!folder) {
        const url = data.get('url').trim();
        if (!data.get('file').name) {
          data.delete('file');
          if (!local && !url) {
            feedback.textContent = translate('Choose a file or enter an external link.');
            return;
          }
          if (url && !externalLink(url)) {
            feedback.textContent = translate('Provide an HTTP(S) link or upload a file.');
            return;
          }
          if (local && url && !confirm(translate('Replace the current file with an external link?'))) return;
        } else {
          data.delete('url');
        }
      }
      save.disabled = true;
      feedback.textContent = '';
      try {
        await api(route(folder, item), {method: item ? 'PUT' : 'POST', body: data});
        dialog.close();
        await loadProgramsPanel();
      } catch (err) {
        feedback.textContent = err.message;
        save.disabled = false;
      }
    };
    if (!folder && form.elements.file) {
      const fileInput = form.elements.file;
      const fileLabel = fileInput.closest('label');
      if (fileLabel) {
        fileLabel.style.cssText = 'border:2px dashed #557799;border-radius:10px;padding:12px;background:#0e1929;transition:border-color 0.15s;';
        fileLabel.ondragover = e => { e.preventDefault(); fileLabel.style.borderColor = 'var(--gold)'; };
        fileLabel.ondragleave = () => { fileLabel.style.borderColor = '#557799'; };
        fileLabel.ondrop = e => {
          e.preventDefault();
          e.stopPropagation();
          fileLabel.style.borderColor = '#557799';
          if (e.dataTransfer?.files?.length) {
            fileInput.files = e.dataTransfer.files;
            if (!form.elements.name.value.trim()) {
              form.elements.name.value = e.dataTransfer.files[0].name.replace(/\.[^.]+$/, '');
            }
          }
        };
      }
      if (droppedFile) {
        const dt = new DataTransfer();
        dt.items.add(droppedFile);
        fileInput.files = dt.files;
        if (!form.elements.name.value.trim()) {
          form.elements.name.value = droppedFile.name.replace(/\.[^.]+$/, '');
        }
      }
    }
    document.body.append(dialog);
    dialog.showModal();
  }

  function renderCard(item, folder) {
    const card = document.createElement('article');
    card.className = 'sheet'; card.dataset.itemId = item.id; card.dataset.isFolder = folder ? '1' : '0';
    card.style.cssText = 'display:grid;gap:12px;overflow-wrap:anywhere;padding:18px';
    card.innerHTML = `<div style="display:flex;align-items:center;gap:10px;"><h3 data-raw style="margin:0;flex:1;"></h3></div><p data-raw></p><small class="actions-group"></small>
      <div class="actions-group" style="align-self:end"></div>`;
    const headRow = card.firstElementChild;
    headRow.querySelector('h3').textContent = item.name;

    if (item.can_manage) {
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'prog-batch-chk';
      const setRef = folder ? selectedDirs : selectedProgs;
      chk.checked = setRef.has(item.id);
      chk.onchange = () => {
        if (chk.checked) setRef.add(item.id);
        else setRef.delete(item.id);
        renderToolbar();
      };
      headRow.prepend(chk);
    }

    const description = card.querySelector('p');
    description.textContent = item.description || '';
    description.hidden = !item.description;
    const details = card.querySelector('small');
    function detail(label, value) {
      const text = document.createElement('span');
      text.textContent = translate(label);
      details.append(text, String(value));
    }
    if (folder) {
      detail('Programs', catalog.programs.filter(p => p.dir_id === item.id).length);
      detail('Folders', catalog.directories.filter(d => d.parent_id === item.id).length);
    } else {
      if (searchQuery.trim() && item.dir_id) {
        const parentDir = catalog.directories.find(d => d.id === item.dir_id);
        if (parentDir) {
          const loc = document.createElement('span');
          loc.dataset.raw = '';
          loc.style.cssText = 'color:#58a6ff;font-weight:bold;';
          loc.textContent = '📁 ' + trail(parentDir).map(d => d.name).join(' / ');
          details.append(loc);
        }
      }
      if (item.tag) {
        const badge = document.createElement('span');
        badge.dataset.raw = '';
        badge.textContent = item.tag;
        details.append(badge);
      }
      detail('Downloads', Number(item.download_count) || 0);
    }
    details.append(' · ', translate({owner:'Owner', admin:'Administrator', user:'User'}[item.visibility] || 'User'));
    const actions = card.querySelector('div:last-child');
    actions.append(folder ? button('Open folder', () => render(item.id), 'main-action') : downloadLink(item));
    if (item.can_manage) {
      actions.append(button('Edit', () => editor(folder, item)), button('Delete', () => remove(folder, item), 'danger'));
    }
    return card;
  }

  function renderToolbar() {
    const active = catalog.directories.find(d => d.id === current);
    toolbar.replaceChildren();
    if (active) {
      toolbar.append(button('All programs', () => render('')));
      for (const dir of trail(active)) {
        const crumb = button('', () => render(dir.id));
        crumb.dataset.raw = '';
        crumb.textContent = dir.name;
        crumb.disabled = dir.id === current;
        toolbar.append(' / ', crumb);
      }
    }
    if (catalog.can_manage_dirs) {
      toolbar.append(button('New program', () => editor(false), 'main-action'),
        button('New folder', () => editor(true)),
        button('Batch WoW (.exe)', () => window.openWowBatchBinariesModal && window.openWowBatchBinariesModal()));
    }
    toolbar.append(button('Refresh', () => loadProgramsPanel()));

    const sortSel = document.createElement('select');
    sortSel.ariaLabel = translate('Sort files');
    [
      ['name_asc', 'Ordenar: Nombre (A → Z)'],
      ['name_desc', 'Ordenar: Nombre (Z → A)'],
      ['count_desc', 'Ordenar: Cantidad (Mayor a menor)'],
      ['count_asc', 'Ordenar: Cantidad (Menor a mayor)'],
      ['date_desc', 'Ordenar: Fecha (Más recientes)'],
      ['date_asc', 'Ordenar: Fecha (Más antiguos)'],
      ['ver_desc', 'Ordenar: Versión (Mayor a menor)'],
      ['ver_asc', 'Ordenar: Versión (Menor a mayor)']
    ].forEach(([val, lbl]) => {
      const opt = new Option(translate(lbl), val);
      if (sortMode === val) opt.selected = true;
      sortSel.add(opt);
    });
    sortSel.onchange = () => {
      sortMode = sortSel.value;
      render(current);
    };
    const viewBtn = button(viewMode === 'list' ? 'Vista: Listado' : 'Vista: Rejilla', () => {
      viewMode = viewMode === 'list' ? 'grid' : 'list';
      localStorage.setItem('wpp_programs_view', viewMode);
      render(current);
    });
    toolbar.append(viewBtn);
    toolbar.append(sortSel);

    const searchWrap = document.createElement('div');
    searchWrap.style.cssText = 'display:inline-flex;align-items:center;position:relative;';
    const searchInp = document.createElement('input');
    searchInp.type = 'search';
    searchInp.placeholder = translate('Search programs or versions...');
    searchInp.value = searchQuery;
    searchInp.style.cssText = 'padding:6px 10px;border-radius:6px;border:1px solid #30363d;background:#0d1117;color:#e6edf3;font-size:13px;min-width:210px;';
    searchInp.oninput = () => {
      searchQuery = searchInp.value;
      render(current);
      const nextInp = toolbar.querySelector('input[type="search"]');
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(searchQuery.length, searchQuery.length);
      }
    };
    searchWrap.append(searchInp);
    toolbar.append(searchWrap);

    const visibleDirs = catalog.directories.filter(d => (d.parent_id || '') === current && d.can_manage);
    const visibleProgs = catalog.programs.filter(p => (p.dir_id || '') === current && p.can_manage);
    if (visibleDirs.length + visibleProgs.length > 0) {
      const allSelected = visibleDirs.every(d => selectedDirs.has(d.id)) && visibleProgs.every(p => selectedProgs.has(p.id));
      toolbar.append(button(allSelected ? 'Uncheck All' : 'Select all', () => {
        if (allSelected) {
          visibleDirs.forEach(d => selectedDirs.delete(d.id));
          visibleProgs.forEach(p => selectedProgs.delete(p.id));
        } else {
          visibleDirs.forEach(d => selectedDirs.add(d.id));
          visibleProgs.forEach(p => selectedProgs.add(p.id));
        }
        render(current);
      }));
    }

    const totalSel = selectedProgs.size + selectedDirs.size;
    if (totalSel > 0) {
      const moveSel = document.createElement('select');
      moveSel.add(new Option(`${translate('Move to…')} (${totalSel})`, ''));
      moveSel.add(new Option(translate('All programs'), '**ROOT**'));
      for (const dir of catalog.directories) {
        if (selectedDirs.has(dir.id)) continue;
        const opt = new Option(trail(dir).map(d => d.name).join(' / '), dir.id);
        opt.dataset.raw = '';
        moveSel.add(opt);
      }
      moveSel.onchange = () => {
        const val = moveSel.value;
        moveSel.selectedIndex = 0;
        if (!val) return;
        runBatch({action: 'move', target_dir_id: val === '**ROOT**' ? '' : val});
      };
      toolbar.append(moveSel);

      const visSel = document.createElement('select');
      visSel.add(new Option(`${translate('Visibility…')} (${totalSel})`, ''));
      visSel.add(new Option(translate('User'), 'user'));
      visSel.add(new Option(translate('Administrator'), 'admin'));
      if (catalog.user.role === 'owner') visSel.add(new Option(translate('Owner'), 'owner'));
      visSel.onchange = () => {
        const val = visSel.value;
        visSel.selectedIndex = 0;
        if (!val) return;
        runBatch({action: 'visibility', visibility: val});
      };
      toolbar.append(visSel);

      toolbar.append(button(`${translate('Delete selected')} (${totalSel})`, () => {
        if (confirm(translate('Delete {count} selected items?', {count: totalSel}))) {
          runBatch({action: 'delete'});
        }
      }, 'danger'));
    }
  }

  function render(id) {
    const active = catalog.directories.find(d => d.id === id);
    current = active?.id || '';
    renderToolbar();
    grid.style.gridTemplateColumns = viewMode === 'list' ? '1fr' : 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))';
    grid.style.gap = viewMode === 'list' ? '6px' : '';
    grid.replaceChildren();
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery = (obj) => {
      if (!q) return true;
      const hay = `${obj.name || ''} ${obj.description || ''} ${obj.tag || ''} ${obj.original_filename || ''} ${obj.sha256 || ''}`.toLowerCase();
      return q.split(/\s+/).every(term => hay.includes(term));
    };
    const curDirs = sortEntries(
      q ? catalog.directories.filter(matchesQuery) : catalog.directories.filter(d => (d.parent_id || '') === current),
      true
    );
    const curProgs = sortEntries(
      q ? catalog.programs.filter(matchesQuery) : catalog.programs.filter(p => (p.dir_id || '') === current),
      false
    );
    if (sortMode.endsWith('_desc')) {
      for (const item of curProgs) grid.append(renderCard(item, false));
      for (const dir of curDirs) grid.append(renderCard(dir, true));
    } else {
      for (const dir of curDirs) grid.append(renderCard(dir, true));
      for (const item of curProgs) grid.append(renderCard(item, false));
    }
    if (!grid.childElementCount) grid.textContent = translate('This folder is empty.');
  }


  const panel = byId('programs-panel');
  if (panel && !panel.dataset.dndBound) {
    panel.dataset.dndBound = '1';
    let dragDepth = 0;
    panel.addEventListener('dragenter', e => {
      if (!catalog?.can_manage_dirs || !e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepth++;
      panel.style.outline = '2px dashed var(--gold)';
      panel.style.outlineOffset = '-6px';
    });
    panel.addEventListener('dragover', e => {
      if (!catalog?.can_manage_dirs || !e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
    });
    panel.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) panel.style.outline = '';
    });
    panel.addEventListener('drop', async e => {
      if (!catalog?.can_manage_dirs || !e.dataTransfer?.files?.length) return;
      if (e.target.closest('dialog')) return;
      e.preventDefault();
      dragDepth = 0;
      panel.style.outline = '';
      const files = Array.from(e.dataTransfer.files);
      if (files.length === 1) {
        editor(false, null, files[0]);
        return;
      }
      grid.textContent = `${translate('Uploading and validating…')} (${files.length})`;
      for (const f of files) {
        const fd = new FormData();
        fd.append('name', f.name.replace(/\.[^.]+$/, '') || f.name);
        fd.append('tag', 'Utility');
        fd.append('description', '');
        fd.append('visibility', 'user');
        fd.append('dir_id', current);
        fd.append('file', f);
        try {
          await api('/api/programs', {method: 'POST', body: fd});
        } catch (err) {
          showToast(`${f.name}: ${err.message}`, 'error');
        }
      }
      await loadProgramsPanel();
    });
  }

  window.loadProgramsPanel = async () => {
    const generation = ++request;
    toolbar.replaceChildren();
    grid.textContent = translate('Loading directory...');
    try {
      const data = await api('/api/programs', {cache: 'no-store'});
      if (generation !== request) return;
      catalog = data;
      render(current);
    } catch (err) {
      if (generation !== request) return;
      grid.textContent = err.message;
      toolbar.append(button('Refresh', () => loadProgramsPanel()));
    }
  };

  // Rubber-band marquee drag selection on Programs grid
  let rbBox = null;
  let rbStart = null;
  let rbBaseProgs = null;
  let rbBaseDirs = null;

  grid.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button, a, input, select, textarea, label, dialog')) return;
    const clickedCard = e.target.closest('article.sheet');
    if (clickedCard && e.target.closest('h3, p, small')) return;

    rbStart = { x: e.clientX, y: e.clientY };
    const additive = e.ctrlKey || e.metaKey || e.shiftKey;
    rbBaseProgs = additive ? new Set(selectedProgs) : new Set();
    rbBaseDirs = additive ? new Set(selectedDirs) : new Set();

    rbBox = document.createElement('div');
    rbBox.id = 'wpp-rubber-band';
    rbBox.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;border:1px solid #58a6ff;background:rgba(56,139,253,0.18);border-radius:4px;display:none;';
    document.body.appendChild(rbBox);
  });

  window.addEventListener('mousemove', (e) => {
    if (!rbStart || !rbBox) return;
    const dx = Math.abs(e.clientX - rbStart.x);
    const dy = Math.abs(e.clientY - rbStart.y);
    if (dx < 6 && dy < 6) return;

    if (rbBox.style.display === 'none') {
      rbBox.style.display = 'block';
      document.body.style.userSelect = 'none';
    }

    const left = Math.min(rbStart.x, e.clientX);
    const top = Math.min(rbStart.y, e.clientY);
    const width = Math.abs(e.clientX - rbStart.x);
    const height = Math.abs(e.clientY - rbStart.y);

    rbBox.style.left = left + 'px';
    rbBox.style.top = top + 'px';
    rbBox.style.width = width + 'px';
    rbBox.style.height = height + 'px';

    const selRect = { left, top, right: left + width, bottom: top + height };
    selectedProgs.clear();
    rbBaseProgs.forEach(id => selectedProgs.add(id));
    selectedDirs.clear();
    rbBaseDirs.forEach(id => selectedDirs.add(id));

    grid.querySelectorAll('article.sheet').forEach((cardEl) => {
      const chk = cardEl.querySelector('.prog-batch-chk');
      if (!chk) return;
      const r = cardEl.getBoundingClientRect();
      const hits = !(r.right < selRect.left || r.left > selRect.right || r.bottom < selRect.top || r.top > selRect.bottom);
      const id = cardEl.dataset.itemId;
      const isDir = cardEl.dataset.isFolder === '1';
      const targetSet = isDir ? selectedDirs : selectedProgs;

      if (hits) targetSet.add(id);
      const isChecked = targetSet.has(id);
      chk.checked = isChecked;
      cardEl.style.outline = isChecked ? '2px solid #58a6ff' : '';
    });
  });

  window.addEventListener('mouseup', () => {
    if (!rbStart) return;
    const wasDragging = rbBox && rbBox.style.display !== 'none';
    if (rbBox) {
      rbBox.remove();
      rbBox = null;
    }
    rbStart = null;
    document.body.style.userSelect = '';
    if (wasDragging) renderToolbar();
  });
})();
