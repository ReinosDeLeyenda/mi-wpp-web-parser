(function () {
  window.openWowBatchBinariesModal = function openBatchModal() {
    let modal = document.getElementById('wow-batch-bin-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'wow-batch-bin-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:100040;background:rgba(1,4,9,0.88);display:flex;align-items:center;justify-content:center;padding:18px;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = [
      '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:min(96vw,880px);max-height:92vh;padding:20px;color:#e6edf3;display:flex;flex-direction:column;gap:12px;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;">',
      '    <h3 style="margin:0;color:#3fb950;">Batch WoW Executables — Hash Check &amp; Selective Import</h3>',
      '    <button type="button" id="wbb-close" class="secondary">Close</button>',
      '  </div>',
      '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">',
      '    <div style="background:#0d1117;border:1px solid #2ea04366;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;">',
      '      <div style="font-size:12px;color:#3fb950;font-weight:bold;">Option 1: Local Server Folder Path</div>',
      '      <div style="display:flex;gap:6px;align-items:center;">',
      '        <input id="wbb-local-path" type="text" placeholder="e.g. C:\\Almacen\\WoW_Exes" style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;">',
      '        <button type="button" id="wbb-browse-local" class="secondary" style="padding:5px 10px;border-color:#e3b341;color:#e3b341;">Browse...</button>',
      '        <button type="button" id="wbb-scan-local" class="main-action" style="padding:5px 10px;">Scan &amp; Hash</button>',
      '      </div>',
      '    </div>',
      '    <div style="background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;">',
      '      <div style="font-size:12px;color:#58a6ff;font-weight:bold;">Option 2: Browser File Upload</div>',
      '      <div style="display:flex;gap:6px;align-items:center;">',
      '        <button type="button" id="wbb-pick-files" class="secondary" style="padding:5px 10px;border-color:#58a6ff;color:#58a6ff;">Select .exe Files</button>',
      '        <input id="wbb-files-inp" type="file" multiple accept=".exe,.bin,.app" style="display:none;">',
      '        <span id="wbb-picked-count" style="font-size:11.5px;color:#8b949e;">No files chosen</span>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <div id="wbb-review-bar" style="display:none;align-items:center;gap:8px;flex-wrap:wrap;background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:8px 12px;">',
      '    <button type="button" id="wbb-chk-all" class="secondary" style="padding:4px 9px;font-size:11.5px;">Check All</button>',
      '    <button type="button" id="wbb-chk-new" class="secondary" style="padding:4px 9px;font-size:11.5px;border-color:#3fb950;color:#3fb950;">Only New (Skip Duplicates)</button>',
      '    <button type="button" id="wbb-unchk-all" class="secondary" style="padding:4px 9px;font-size:11.5px;">Uncheck All</button>',
      '    <span id="wbb-sel-summary" style="font-size:12px;color:#e3b341;margin-left:6px;"></span>',
      '    <label style="font-size:12px;color:#8b949e;margin-left:auto;">Visibility:</label>',
      '    <select id="wbb-vis" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;">',
      '      <option value="user" selected>Registered users (user)</option>',
      '      <option value="admin">Admins only (admin)</option>',
      '    </select>',
      '    <button type="button" id="wbb-commit" class="main-action" style="padding:6px 14px;font-weight:bold;">Import Selected</button>',
      '  </div>',
      '  <div id="wbb-out" style="flex:1;min-height:220px;max-height:420px;overflow-y:auto;font-family:monospace;font-size:12px;background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:10px;color:#8b949e;">Scan a local folder or select .exe files to verify SHA-256 hashes before importing.</div>',
      '</div>'
    ].join('\n');

    let mode = null;
    let previewItems = [];
    let rawBrowserFiles = [];

    const out = modal.querySelector('#wbb-out');
    const reviewBar = modal.querySelector('#wbb-review-bar');
    const selSummary = modal.querySelector('#wbb-sel-summary');
    const filesInp = modal.querySelector('#wbb-files-inp');
    const localInp = modal.querySelector('#wbb-local-path');

    function updateSummary() {
      const checked = out.querySelectorAll('.wbb-row-chk:checked').length;
      const dups = previewItems.filter(x => x.duplicate_of).length;
      selSummary.textContent = checked + ' / ' + previewItems.length + ' selected' + (dups ? ' (' + dups + ' duplicate hash' + (dups > 1 ? 'es' : '') + ' found)' : '');
    }

    function renderChecklist(items) {
      previewItems = items;
      reviewBar.style.display = 'flex';
      out.innerHTML = [
        '<table style="width:100%;border-collapse:collapse;font-size:12px;">',
        '  <thead>',
        '    <tr style="text-align:left;border-bottom:1px solid #30363d;color:#8b949e;">',
        '      <th style="padding:6px;width:28px;"></th>',
        '      <th style="padding:6px;">Executable</th>',
        '      <th style="padding:6px;">Version</th>',
        '      <th style="padding:6px;">Folder</th>',
        '      <th style="padding:6px;">Size</th>',
        '      <th style="padding:6px;">SHA-256 Status</th>',
        '    </tr>',
        '  </thead>',
        '  <tbody>',
        items.map((it, idx) => {
          const isDup = Boolean(it.duplicate_of);
          const shortHash = (it.sha256 || '').slice(0, 12);
          const statusHtml = isDup
            ? '<span style="color:#f85149;font-weight:bold;" title="SHA-256: ' + it.sha256 + '">DUPLICATE (' + it.duplicate_of + ')</span>'
            : '<span style="color:#3fb950;" title="SHA-256: ' + it.sha256 + '">NEW (' + shortHash + '...)</span>';
          return [
            '<tr style="border-bottom:1px solid #161b22;' + (isDup ? 'opacity:0.65;' : '') + '">',
            '  <td style="padding:5px 6px;"><input type="checkbox" class="wbb-row-chk" data-idx="' + idx + '" ' + (isDup ? '' : 'checked') + '></td>',
            '  <td style="padding:5px 6px;color:#e6edf3;"><b>' + it.filename + '</b></td>',
            '  <td style="padding:5px 6px;color:#e3b341;">' + it.version + '</td>',
            '  <td style="padding:5px 6px;color:#58a6ff;">' + it.expansion + '</td>',
            '  <td style="padding:5px 6px;color:#8b949e;">' + (it.size / 1048576).toFixed(1) + ' MB</td>',
            '  <td style="padding:5px 6px;">' + statusHtml + '</td>',
            '</tr>'
          ].join('');
        }).join(''),
        '  </tbody>',
        '</table>'
      ].join('\n');

      out.querySelectorAll('.wbb-row-chk').forEach(cb => {
        cb.onchange = updateSummary;
      });
      updateSummary();
    }
    modal.querySelector('#wbb-chk-all').onclick = () => {
      out.querySelectorAll('.wbb-row-chk').forEach(cb => { cb.checked = true; });
      updateSummary();
    };
    modal.querySelector('#wbb-unchk-all').onclick = () => {
      out.querySelectorAll('.wbb-row-chk').forEach(cb => { cb.checked = false; });
      updateSummary();
    };
    modal.querySelector('#wbb-chk-new').onclick = () => {
      out.querySelectorAll('.wbb-row-chk').forEach(cb => {
        const idx = Number(cb.dataset.idx);
        cb.checked = !previewItems[idx]?.duplicate_of;
      });
      updateSummary();
    };

    modal.querySelector('#wbb-browse-local').onclick = async () => {
      try {
        const res = await fetch('/api/programs/browse-local-folder').then(r => r.json());
        if (res && res.path) localInp.value = res.path;
      } catch (e) {
        out.innerHTML = '<span style="color:#f85149;">Native picker unavailable. Paste the folder path manually.</span>';
      }
    };

    modal.querySelector('#wbb-scan-local').onclick = async () => {
      const folderPath = localInp.value.trim();
      if (!folderPath) {
        out.innerHTML = '<span style="color:#f85149;">Enter or browse to a folder path first.</span>';
        return;
      }
      mode = 'local';
      reviewBar.style.display = 'none';
      out.innerHTML = '<span class="wpp-spinner"></span>Scanning folder, reading PE versions &amp; computing SHA-256 hashes...';
      try {
        const res = await fetch('/api/programs/preview-wow-binaries-local', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ folder_path: folderPath })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error scanning directory');
        renderChecklist(data.items);
      } catch (err) {
        out.innerHTML = '<span style="color:#f85149;">Error: ' + err.message + '</span>';
      }
    };

    modal.querySelector('#wbb-pick-files').onclick = () => filesInp.click();
    filesInp.onchange = async () => {
      rawBrowserFiles = Array.from(filesInp.files || []).filter(f => /\.(exe|app|bin)$/i.test(f.name));
      modal.querySelector('#wbb-picked-count').textContent = rawBrowserFiles.length ? rawBrowserFiles.length + ' file(s) selected' : 'No files chosen';
      if (!rawBrowserFiles.length) return;

      mode = 'remote';
      reviewBar.style.display = 'none';
      out.innerHTML = '<span class="wpp-spinner"></span>Checking SHA-256 hashes &amp; PE versions for ' + rawBrowserFiles.length + ' file(s)...';
      try {
        const fd = new FormData();
        rawBrowserFiles.forEach(f => fd.append('files', f, f.name));
        const res = await fetch('/api/programs/preview-wow-binaries', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error verifying files');
        renderChecklist(data.items);
      } catch (err) {
        out.innerHTML = '<span style="color:#f85149;">Error: ' + err.message + '</span>';
      }
    };

    modal.querySelector('#wbb-commit').onclick = async () => {
      const selectedIndices = Array.from(out.querySelectorAll('.wbb-row-chk:checked')).map(cb => Number(cb.dataset.idx));
      if (!selectedIndices.length) {
        alert('Select at least one executable to import.');
        return;
      }
      const vis = modal.querySelector('#wbb-vis').value;
      reviewBar.style.display = 'none';
      out.innerHTML = '<span class="wpp-spinner"></span>Importing ' + selectedIndices.length + ' approved executable(s)...';

      try {
        let data;
        if (mode === 'local') {
          const paths = selectedIndices.map(i => previewItems[i].path);
          const res = await fetch('/api/programs/commit-wow-binaries-local', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paths: paths, visibility: vis })
          });
          data = await res.json();
          if (!res.ok) throw new Error(data.detail || 'Import failed');
        } else {
          const fd = new FormData();
          selectedIndices.forEach(i => {
            const origIdx = previewItems[i].index;
            const f = rawBrowserFiles[origIdx];
            if (f) fd.append('files', f, f.name);
          });
          fd.append('visibility', vis);
          const res = await fetch('/api/programs/batch-wow-binaries', { method: 'POST', body: fd });
          data = await res.json();
          if (!res.ok) throw new Error(data.detail || 'Upload failed');
        }

        out.innerHTML = '<div style="color:#3fb950;font-weight:bold;margin-bottom:6px;">OK: ' + data.count + ' approved executable(s) imported &amp; sorted:</div>' +
          data.items.map(it => '<div style="padding:4px 0;border-bottom:1px solid #161b22;"><b>' + it.filename + '</b> &rarr; <span style="color:#e3b341;">' + it.version + '</span> <span style="color:#58a6ff;">[' + it.expansion + ']</span></div>').join('');
        if (typeof loadProgramsPanel === 'function') loadProgramsPanel();
      } catch (err) {
        out.innerHTML = '<span style="color:#f85149;">Error: ' + err.message + '</span>';
      }
    };

    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    modal.querySelector('#wbb-close').onclick = () => { modal.style.display = 'none'; };
  };
})();