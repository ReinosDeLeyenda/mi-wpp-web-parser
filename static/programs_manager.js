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
  // A previous version persisted one account's private catalog for the next visitor.
  try { localStorage.removeItem('wpp_programs_cache_v3'); } catch { /* Storage may be disabled. */ }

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
    } catch { /* A local download uses the authenticated API path below. */ }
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
      await loadProgramsPanel();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function editor(folder, item) {
    const local = localDownload(item);
    const dialog = document.createElement('dialog');
    dialog.id = folder ? 'program-dir-modal' : 'program-editor-modal';
    dialog.setAttribute('aria-labelledby', 'program-editor-title');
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
    document.body.append(dialog);
    dialog.showModal();
  }

  function renderCard(item, folder) {
    const card = document.createElement('article');
    card.className = 'sheet';
    card.style.cssText = 'display:grid;gap:12px;overflow-wrap:anywhere;padding:18px';
    card.innerHTML = `<h3 data-raw></h3><p data-raw></p><small class="actions-group"></small>
      <div class="actions-group" style="align-self:end"></div>`;
    card.querySelector('h3').textContent = item.name;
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
      if (item.tag) {
        const badge = document.createElement('span');
        badge.dataset.raw = '';
        badge.textContent = item.tag;
        details.append(badge);
      }
      detail('Downloads', Number(item.download_count) || 0);
    }
    details.append(' · ', translate({owner:'Owner', admin:'Administrator', user:'User'}[item.visibility] || 'User'));
    const actions = card.querySelector('div');
    actions.append(folder ? button('Open folder', () => render(item.id), 'main-action') : downloadLink(item));
    if (item.can_manage) {
      actions.append(button('Edit', () => editor(folder, item)), button('Delete', () => remove(folder, item), 'danger'));
    }
    return card;
  }

  function render(id) {
    const active = catalog.directories.find(d => d.id === id);
    current = active?.id || '';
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
        button('New folder', () => editor(true)));
    }
    toolbar.append(button('Refresh', () => loadProgramsPanel()));
    grid.replaceChildren();
    for (const dir of catalog.directories) {
      if ((dir.parent_id || '') === current) grid.append(renderCard(dir, true));
    }
    for (const item of catalog.programs) {
      if ((item.dir_id || '') === current) grid.append(renderCard(item, false));
    }
    if (!grid.childElementCount) grid.textContent = translate('This folder is empty.');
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
})();
