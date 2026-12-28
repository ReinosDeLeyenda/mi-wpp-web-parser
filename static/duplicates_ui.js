async function renderQuarantine(panel) {
  const t = window.WPP_I18N.t;
  const { files } = await api('/api/quarantine');
  panel.querySelector('.quarantine')?.remove();
  if (!files.length) return;
  const box = document.createElement('details');
  box.className = 'quarantine panel';
  const label = document.createElement('summary');
  label.textContent = t('Quarantine') + ' (' + files.length + ')';
  box.append(label);
  const hint = document.createElement('p');
  hint.textContent = t('Restore returns the original file. Import it again to rebuild its index.');
  box.append(hint);
  for (const file of files) {
    const row = document.createElement('div');
    row.className = 'sniff-item';
    const button = document.createElement('button');
    button.textContent = t('Restore');
    button.onclick = async () => {
      button.disabled = true;
      try {
        await api('/api/restore-file', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id:file.id})});
        row.remove();
        if (!box.querySelector('button')) box.remove();
        else label.textContent = t('Quarantine') + ' (' + box.querySelectorAll('button').length + ')';
        showToast(t('File restored.'));
      } catch (err) {
        showToast(err.message, 'error');
        button.disabled = false;
      }
    };
    const name = document.createElement('code');
    name.textContent = file.rel_path;
    row.append(name, button);
    box.append(row);
  }
  panel.prepend(box);
}

async function checkDuplicates() {
  const t = window.WPP_I18N.t;
  const panel = document.getElementById('duplicates-panel');
  const list = document.getElementById('duplicates-list');
  panel.classList.remove('hidden');
  list.textContent = t('Comparing capture files…');
  try {
    await renderQuarantine(list.parentElement);
    const result = await api('/api/duplicates');
    list.textContent = result.groups.length ? '' : t('No duplicate captures found.');
    const selected = new Map();
    const actions = document.createElement('div');
    actions.className = 'actions-group';
    for (const disk of [false, true]) {
      const action = document.createElement('button');
      action.className = disk ? 'danger' : 'secondary';
      action.disabled = true;
      action.textContent = t(disk ? 'Quarantine selected files' : 'Remove from index only');
      action.onclick = async () => {
        const prompt = disk ? 'Move these files to quarantine and remove them from the index?' : 'Remove these entries from the index? Files will stay on disk.';
        if (!selected.size || !confirm(t(prompt) + '\n\n' + [...selected.values()].join('\n'))) return;
        actions.querySelectorAll('button').forEach(b => b.disabled = true);
        try {
          await api('/api/delete-files-batch', {method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({file_ids:[...selected.keys()], delete_db:true, delete_disk_files:disk})});
        } catch (err) {
          showToast(err.message, 'error');
        }
        await checkDuplicates();
      };
      actions.append(action);
    }
    if (result.total_redundant) list.append(actions);
    for (const group of result.groups) {
      const section = document.createElement('section');
      section.className = 'panel';
      const title = document.createElement('h4');
      title.textContent = t(group.verified ? 'Exact copies · Keep at least one' : 'Probable match · Review only');
      section.append(title);
      const boxes = [];
      for (const item of [group.keep, ...group.duplicates]) {
        const row = document.createElement('label');
        row.className = 'sniff-item';
        if (group.verified) {
          const box = document.createElement('input');
          box.type = 'checkbox';
          boxes.push(box);
          box.onchange = () => {
            if (box.checked) selected.set(item.id, item.filename);
            else selected.delete(item.id);
            const last = boxes.filter(b => !b.checked).length === 1;
            boxes.forEach(b => b.disabled = last && !b.checked);
            actions.querySelectorAll('button').forEach(b => b.disabled = !selected.size);
          };
          row.append(box);
        }
        const name = document.createElement('code');
        name.textContent = item.filename;
        row.append(name, ' · ' + item.pkt_count.toLocaleString() + ' ' + t('packets'));
        section.append(row);
      }
      list.append(section);
    }
  } catch (err) {
    list.textContent = err.message;
  }
}
