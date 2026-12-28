async function loadGlobalStats() {
    const box = document.getElementById('stats-content');
    box.innerHTML = 'Loading…';
    try {
        const d = await api('/api/stats');
        const pk = d.packets;
        let errHtml = '';
        if (d.recent_errors && d.recent_errors.length > 0) {
            errHtml = `<h4 style="color:#ff8a80; margin:14px 0 8px 0;"><span>Recent failures</span> (${d.error_files})</h4><div class="sniff-list" style="max-height:240px; overflow-y:auto; border:1px solid #2c303a; border-radius:6px; padding:6px;">` +
                d.recent_errors.map(e => `<div class="sniff-item" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:8px; border-bottom:1px solid #222630;"><div style="display:flex; flex-direction:column; align-items:flex-start; gap:3px; flex:1; min-width:0; word-break:break-all;"><strong style="color:#ffcdd2; font-size:12px;" data-raw>${esc(e.filename)}</strong><span style="color:#aaa; font-family:monospace; font-size:11px;" data-raw>${esc(e.error_msg)}</span></div><button type="button" class="secondary" style="font-size:11px; padding:4px 10px; border-color:#58a6ff; color:#58a6ff; flex-shrink:0;" data-require="admin" data-enc="${encodeURIComponent(e.filename)}" onclick="if(typeof openInspectSniffModal==='function') openInspectSniffModal(decodeURIComponent(this.dataset.enc), this.closest('.sniff-item'))">Ver Sniff</button></div>`).join('') +
                `</div>`;
        }
        box.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; margin-bottom:14px;">
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #2c303a;"><div style="color:#888; font-size:11px;">Sniffs en Disco</div><strong style="font-size:18px; color:#fff;">${d.total_disk_files.toLocaleString()}</strong></div>
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #2e7d32;"><div style="color:#81c784; font-size:11px;">Parseados OK</div><strong style="font-size:18px; color:#81c784;">${d.parsed_files.toLocaleString()}</strong></div>
                <div style="background:#12151c; padding:10px; border-radius:6px; border:1px solid #ef5350;"><div style="color:#ff8a80; font-size:11px;">Con Errores</div><strong style="font-size:18px; color:#ff8a80;">${d.error_files.toLocaleString()}</strong></div>
            </div>
            <div style="background:#12151c; padding:12px; border-radius:6px; border:1px solid #2c303a;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <span style="color:#f8b700; font-weight:bold;"><span>Packets processed</span> · ${pk.total.toLocaleString()}</span>
                    <button type="button" data-require="admin" id="btn-export-guessed-html" class="secondary" onclick="window.WPP_AI_GUESS.exportGuessedHtml()">Export guessed opcodes (.html)</button>
                    <button type="button" class="secondary" style="padding:4px 10px; font-size:12px; border-color:#f8b700; color:#f8b700;" onclick="window.location.href='/api/export-unparsed'">Exportar Opcodes No Parseados (.txt)</button>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px; font-family:monospace; font-size:12px;">
                    <div style="color:#81c784;"><span>Decoded:</span> <strong>${pk.ok.toLocaleString()}</strong> (${pk.ok_pct}%)</div>
                    <div style="color:#ff8a80;"><span>Errors:</span> <strong>${pk.err.toLocaleString()}</strong> (${pk.err_pct}%)</div>
                    <div style="color:#ffb74d;"><span>Skipped:</span> <strong>${pk.skipped.toLocaleString()}</strong> (${pk.skipped_pct}%)</div>
                    <div style="color:#90a4ae;"><span>Unknown structure:</span> <strong>${pk.no_struct.toLocaleString()}</strong> (${pk.no_struct_pct}%)</div>
                </div>
            </div>
            ${errHtml}
            ${(d.imperfect_files && d.imperfect_files.length > 0) ? `
                <h4 id="imperfect-title" style="color:#ffb74d; margin:14px 0 8px 0;"><span>Captures with errors or missing structures</span> (${d.imperfect_files.length})</h4>
                <div class="sniff-list" style="max-height:260px; overflow-y:auto; border:1px solid #2c303a; border-radius:6px; padding:6px;">
                    ${d.imperfect_files.map(f => {
                        const okPct = f.total_wpp > 0 ? ((f.parsed_ok / f.total_wpp) * 100).toFixed(1) : '0.0';
                        return `<div class="sniff-item" style="flex-direction:column; align-items:flex-start; gap:4px; padding:8px; border-bottom:1px solid #222630;">
                            <strong style="color:#e2e8f0; font-size:12px;" data-raw>${esc(f.filename)}</strong>
                            <div style="font-family:monospace; font-size:11px; display:flex; gap:12px; flex-wrap:wrap;">
                                <span style="color:#81c784;">OK: ${f.parsed_ok.toLocaleString()} (${okPct}%)</span>
                                <span style="color:#ff8a80;"><span>Errors:</span> ${f.parsed_err.toLocaleString()}</span>
                                <span style="color:#ffb74d;"><span>Skipped:</span> ${f.skipped.toLocaleString()}</span>
                                <span style="color:#90a4ae;"><span>Unknown structure:</span> ${f.no_struct.toLocaleString()}</span>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            ` : ''}
        `;
        if (window.WPP_ADMIN) refreshTelemetryGauges();
    } catch (e) {
        box.textContent = e.message;
    }
}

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
