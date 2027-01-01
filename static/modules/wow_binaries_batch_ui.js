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
      '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:min(94vw,740px);padding:20px;color:#e6edf3;display:flex;flex-direction:column;gap:14px;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;">',
      '    <h3 style="margin:0;color:#3fb950;">Batch WoW Executables — Import &amp; Auto-Sort</h3>',
      '    <button type="button" id="wbb-close" class="secondary">Close</button>',
      '  </div>',
      '  <div style="background:#0d1117;border:1px solid #2ea04366;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;">',
      '    <div style="font-size:12.5px;color:#3fb950;font-weight:bold;">Option 1: Local Server Folder Path (No browser upload prompt)</div>',
      '    <div style="font-size:12px;color:#8b949e;">Reads directly from disk, skips MPQ/Data/DLLs, reads PE versions, and sorts into expansion folders.</div>',
      '    <div style="display:flex;gap:8px;align-items:center;">',
      '      <input id="wbb-local-path" type="text" placeholder="e.g. D:\\WoW_Exes" style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 10px;font-size:12.5px;">',
      '      <button type="button" id="wbb-browse-local" class="secondary" style="padding:6px 12px;border-color:#e3b341;color:#e3b341;">Browse...</button>',
      '      <button type="button" id="wbb-scan-local" class="main-action" style="padding:6px 14px;">Scan &amp; Auto-Sort</button>',
      '    </div>',
      '  </div>',
      '  <div style="background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;">',
      '    <div style="font-size:12.5px;color:#58a6ff;font-weight:bold;">Option 2: Browser File Upload (Remote)</div>',
      '    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">',
      '      <button type="button" id="wbb-pick-files" class="secondary" style="padding:6px 12px;border-color:#58a6ff;color:#58a6ff;">Select .exe Files</button>',
      '      <input id="wbb-files-inp" type="file" multiple accept=".exe,.bin,.app" style="display:none;">',
      '      <label style="font-size:12px;color:#8b949e;margin-left:auto;">Visibility:</label>',
      '      <select id="wbb-vis" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;">',
      '        <option value="user" selected>Registered users (user)</option>',
      '        <option value="admin">Admins only (admin)</option>',
      '      </select>',
      '      <button type="button" id="wbb-upload" class="secondary" style="padding:6px 14px;border-color:#3fb950;color:#3fb950;font-weight:bold;">Upload Files</button>',
      '    </div>',
      '  </div>',
      '  <div id="wbb-out" style="max-height:260px;overflow-y:auto;font-family:monospace;font-size:12px;background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:10px;color:#8b949e;">Paste a folder path above or select .exe files to begin.</div>',
      '</div>'
    ].join('\n');

    let queuedFiles = [];
    const out = modal.querySelector('#wbb-out');
    const filesInp = modal.querySelector('#wbb-files-inp');
    const localInp = modal.querySelector('#wbb-local-path');

    modal.querySelector('#wbb-browse-local').onclick = async () => {
      try {
        const res = await fetch('/api/programs/browse-local-folder').then(r => r.json());
        if (res && res.path) localInp.value = res.path;
      } catch (e) {
        out.innerHTML = '<span style="color:#f85149;">Native picker requires local mode. Paste the path manually.</span>';
      }
    };

    modal.querySelector('#wbb-scan-local').onclick = async () => {
      const folderPath = localInp.value.trim();
      if (!folderPath) {
        out.innerHTML = '<span style="color:#f85149;">Enter or browse to a folder path first.</span>';
        return;
      }
      out.innerHTML = '<span class="wpp-spinner"></span>Scanning folder on server...';
      try {
        const res = await fetch('/api/programs/batch-wow-binaries-local', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ folder_path: folderPath, visibility: modal.querySelector('#wbb-vis').value })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error scanning directory');
        out.innerHTML = '<div style="color:#3fb950;font-weight:bold;margin-bottom:6px;">OK: ' + data.count + ' executables imported &amp; sorted:</div>' +
          data.items.map(it => '<div style="padding:4px 0;border-bottom:1px solid #161b22;"><b>' + it.filename + '</b> &rarr; <span style="color:#e3b341;">' + it.version + '</span> <span style="color:#58a6ff;">[' + it.expansion + ']</span></div>').join('');
        if (typeof loadProgramsPanel === 'function') loadProgramsPanel();
      } catch (err) {
        out.innerHTML = '<span style="color:#f85149;">Error: ' + err.message + '</span>';
      }
    };

    modal.querySelector('#wbb-pick-files').onclick = () => filesInp.click();
    filesInp.onchange = () => {
      queuedFiles = Array.from(filesInp.files || []).filter(f => /\.(exe|app|bin)$/i.test(f.name));
      if (!queuedFiles.length) { out.innerHTML = 'No valid executables selected.'; return; }
      out.innerHTML = '<div style="color:#58a6ff;margin-bottom:6px;">Ready to upload <b>' + queuedFiles.length + '</b> executable(s):</div>' +
        queuedFiles.map(f => '<div style="padding:3px 0;border-bottom:1px solid #161b22;">' + f.name + ' <span style="color:#8b949e;">(' + (f.size / 1048576).toFixed(1) + ' MB)</span></div>').join('');
    };

    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    modal.querySelector('#wbb-close').onclick = () => { modal.style.display = 'none'; };

    modal.querySelector('#wbb-upload').onclick = async () => {
      if (!queuedFiles.length) { out.innerHTML = 'Select executables first.'; return; }
      out.innerHTML = '<span class="wpp-spinner"></span>Uploading ' + queuedFiles.length + ' binaries...';
      const fd = new FormData();
      for (const f of queuedFiles) fd.append('files', f, f.name);
      fd.append('visibility', modal.querySelector('#wbb-vis').value);
      const res = await fetch('/api/programs/batch-wow-binaries', { method: 'POST', body: fd }).then(r => r.json()).catch(() => null);
      if (!res || !res.ok) { out.innerHTML = 'Upload failed.'; return; }
      out.innerHTML = '<div style="color:#3fb950;font-weight:bold;margin-bottom:6px;">OK: ' + res.count + ' executables sorted:</div>' +
        res.items.map(it => '<div style="padding:4px 0;border-bottom:1px solid #161b22;"><b>' + it.filename + '</b> &rarr; <span style="color:#e3b341;">' + it.version + '</span> <span style="color:#58a6ff;">[' + it.expansion + ']</span></div>').join('');
      if (typeof loadProgramsPanel === 'function') loadProgramsPanel();
    };
  };
})();