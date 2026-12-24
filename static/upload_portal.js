(function initLandingAndUploadPortal() {
  if (window._wppUploadPortalInit) return;
  window._wppUploadPortalInit = true;

  function buildLandingAndUploadViews() {
    const topbar = document.querySelector('.topbar');
    if (!topbar || document.getElementById('wpp-landing-portal')) return;

    const actionsGroup = topbar.querySelector('.actions-group');
    if (actionsGroup && !document.getElementById('btn-nav-portal-home')) {
      const homeBtn = document.createElement('button');
      homeBtn.id = 'btn-nav-portal-home';
      homeBtn.className = 'secondary';
      homeBtn.style.cssText = 'border-color:#58a6ff;color:#58a6ff;font-weight:bold;';
      homeBtn.textContent = 'Inicio (Buscar / Subir)';
      homeBtn.onclick = () => showPortalMode('landing');
      actionsGroup.prepend(homeBtn);
    }

    const landing = document.createElement('div');
    landing.id = 'wpp-landing-portal';
    landing.style.cssText = 'max-width:860px;margin:48px auto;padding:20px;display:flex;flex-direction:column;align-items:center;gap:28px;';
    landing.innerHTML =
      '<div style="text-align:center;">' +
        '<h1 style="margin:0 0 8px 0;font-size:26px;color:#e6edf3;">WoW Packet Parser — Portal de Sniffs</h1>' +
        '<p style="margin:0;color:#8b949e;font-size:14px;">Elige si quieres buscar en la colección existente o subir nuevos sniffs</p>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;width:100%;">' +
        '<div id="card-mode-search" style="background:#161b22;border:1px solid #30363d;border-radius:16px;padding:34px 26px;display:flex;flex-direction:column;align-items:center;text-align:center;cursor:pointer;transition:all 0.2s ease;box-shadow:0 8px 24px rgba(0,0,0,0.45);">' +
          '<div style="width:74px;height:74px;border-radius:50%;background:rgba(88,166,255,0.12);border:1px solid rgba(88,166,255,0.4);display:flex;align-items:center;justify-content:center;margin-bottom:16px;">' +
            '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#58a6ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
          '</div>' +
          '<h2 style="margin:0 0 8px 0;font-size:20px;color:#58a6ff;">Buscar Sniffs</h2>' +
          '<p style="margin:0;color:#8b949e;font-size:13px;line-height:1.45;">Explora expansiones, busca opcodes o entidades, inspecciona paquetes y lanza el parseo.</p>' +
        '</div>' +
        '<div id="card-mode-upload" style="background:#161b22;border:1px solid #30363d;border-radius:16px;padding:34px 26px;display:flex;flex-direction:column;align-items:center;text-align:center;cursor:pointer;transition:all 0.2s ease;box-shadow:0 8px 24px rgba(0,0,0,0.45);">' +
          '<div style="width:74px;height:74px;border-radius:50%;background:rgba(63,185,80,0.12);border:1px solid rgba(63,185,80,0.4);display:flex;align-items:center;justify-content:center;margin-bottom:16px;">' +
            '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#3fb950" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>' +
          '</div>' +
          '<h2 style="margin:0 0 8px 0;font-size:20px;color:#3fb950;">Subir Sniffs</h2>' +
          '<p style="margin:0;color:#8b949e;font-size:13px;line-height:1.45;">Sube sniffs comprimidos o sin comprimir. Valida &ge;100 paquetes, filtra basura y comprime con 7-Zip.</p>' +
        '</div>' +
      '</div>';
    const uploadPanel = document.createElement('div');
    uploadPanel.id = 'wpp-upload-panel';
    uploadPanel.style.cssText = 'display:none;max-width:920px;margin:24px auto;padding:24px;background:#161b22;border:1px solid #30363d;border-radius:14px;color:#e6edf3;box-shadow:0 12px 32px rgba(0,0,0,0.5);';
    uploadPanel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">' +
        '<div>' +
          '<h2 style="margin:0;font-size:19px;color:#3fb950;">Subir y Validar Sniffs</h2>' +
          '<div style="font-size:12px;color:#8b949e;margin-top:4px;">Acepta .pkt, .txt (parseados WPP), .awps, .sqlite, .7z, .zip, .gz, .rar | Mínimo 100 paquetes | Rechaza SQL, imágenes y links</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button id="btn-up-go-search" class="secondary" style="border-color:#58a6ff;color:#58a6ff;">Ir a Buscar</button>' +
          '<button id="btn-up-go-back" class="secondary">Volver</button>' +
        '</div>' +
      '</div>' +
      '<div style="margin-bottom:14px;">' +
        '<label style="display:block;font-size:12px;color:#8b949e;margin-bottom:5px;">Subcarpeta destino opcional (vacío = autodetección por Build):</label>' +
        '<input id="upload-target-subdir" type="text" placeholder="Ej: V12\\V12_0_0_67186 (opcional)" style="width:100%;max-width:420px;padding:8px 10px;background:#0d1117;border:1px solid #30363d;border-radius:6px;color:#e6edf3;font-size:13px;">' +
      '</div>' +
      '<div id="wpp-dropzone" style="border:2px dashed #30363d;border-radius:12px;padding:38px 20px;text-align:center;background:#0d1117;cursor:pointer;transition:border-color 0.2s;">' +
        '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#3fb950" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:10px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>' +
        '<div style="font-size:15px;font-weight:bold;color:#e6edf3;margin-bottom:6px;">Arrastra tus archivos aquí o haz clic para seleccionarlos</div>' +
        '<div style="font-size:12px;color:#8b949e;">• Comprimidos con 1 sniff: se guardan intactos sin recomprimir<br>• Comprimidos con varios sniffs: se dividen y comprimen individualmente en .7z<br>• Sin comprimir: se comprimen automáticamente con 7-Zip</div>' +
        '<input id="wpp-upload-input" type="file" multiple style="display:none;">' +
      '</div>' +
      '<div id="wpp-upload-progress" style="display:none;margin-top:16px;padding:12px;background:#0d1117;border:1px solid #30363d;border-radius:8px;color:#79c0ff;font-size:13px;">Subiendo y validando archivos...</div>' +
      '<div id="wpp-upload-results" style="margin-top:16px;"></div>';

    topbar.insertAdjacentElement('afterend', uploadPanel);
    topbar.insertAdjacentElement('afterend', landing);
    document.getElementById('btn-up-go-search').onclick = () => showPortalMode('search');
    document.getElementById('btn-up-go-back').onclick = () => showPortalMode('landing');

    const cardSearch = document.getElementById('card-mode-search');
    const cardUpload = document.getElementById('card-mode-upload');
    cardSearch.onmouseover = () => { cardSearch.style.borderColor = '#58a6ff'; cardSearch.style.transform = 'translateY(-3px)'; };
    cardSearch.onmouseout = () => { cardSearch.style.borderColor = '#30363d'; cardSearch.style.transform = 'none'; };
    cardSearch.onclick = () => showPortalMode('search');

    cardUpload.onmouseover = () => { cardUpload.style.borderColor = '#3fb950'; cardUpload.style.transform = 'translateY(-3px)'; };
    cardUpload.onmouseout = () => { cardUpload.style.borderColor = '#30363d'; cardUpload.style.transform = 'none'; };
    cardUpload.onclick = () => showPortalMode('upload');

    const dz = document.getElementById('wpp-dropzone');
    const fileInput = document.getElementById('wpp-upload-input');
    dz.onclick = () => fileInput.click();
    dz.ondragover = (e) => { e.preventDefault(); dz.style.borderColor = '#3fb950'; };
    dz.ondragleave = () => { dz.style.borderColor = '#30363d'; };
    dz.ondrop = (e) => {
      e.preventDefault();
      dz.style.borderColor = '#30363d';
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleSniffFilesUpload(e.dataTransfer.files);
      }
    };
    fileInput.onchange = () => {
      if (fileInput.files && fileInput.files.length > 0) {
        handleSniffFilesUpload(fileInput.files);
        fileInput.value = '';
      }
    };
  }

  function setSearchUiVisible(visible) {
    const skipIds = new Set(['live-telemetry-bar', 'wpp-landing-portal', 'wpp-upload-panel', 'stats-panel', 'duplicates-panel', 'config-panel', 'toast-container', 'graceful-shutdown-overlay', 'partial-errors-html-modal', 'inspect-sniff-detail-modal', 'build-opcodes-modal', 'wpp-center-search-overlay']);
    Array.from(document.body.children).forEach(el => {
      if (el.classList.contains('topbar') || skipIds.has(el.id) || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
      if (visible) {
        if (el.dataset.prevDisplay !== undefined) el.style.display = el.dataset.prevDisplay;
      } else {
        if (el.dataset.prevDisplay === undefined) el.dataset.prevDisplay = el.style.display || '';
        el.style.display = 'none';
      }
    });
  }

  window.showPortalMode = function(mode) {
    const landing = document.getElementById('wpp-landing-portal');
    const uploadPanel = document.getElementById('wpp-upload-panel');
    if (!landing || !uploadPanel) return;
    if (mode === 'landing') {
      setSearchUiVisible(false);
      uploadPanel.style.display = 'none';
      landing.style.display = 'flex';
    } else if (mode === 'upload') {
      setSearchUiVisible(false);
      landing.style.display = 'none';
      uploadPanel.style.display = 'block';
    } else {
      landing.style.display = 'none';
      uploadPanel.style.display = 'none';
      setSearchUiVisible(true);
    }
  };
  async function handleSniffFilesUpload(fileList) {
    const progEl = document.getElementById('wpp-upload-progress');
    const resEl = document.getElementById('wpp-upload-results');
    const subdirEl = document.getElementById('upload-target-subdir');

    progEl.style.display = 'block';
    progEl.textContent = 'Subiendo ' + fileList.length + ' archivo(s), validando paquetes (>=100) y comprimiendo con 7-Zip...';

    const fd = new FormData();
    fd.append('target_subdir', subdirEl ? subdirEl.value : '');
    for (let i = 0; i < fileList.length; i++) {
      fd.append('files', fileList[i]);
    }

    try {
      const resp = await fetch('/api/upload-sniffs', { method: 'POST', body: fd });
      const data = await resp.json();
      progEl.style.display = 'none';

      if (!resp.ok || data.status === 'error') {
        resEl.innerHTML = '<div style="padding:10px;background:#2d1215;border:1px solid #f85149;border-radius:6px;color:#f85149;">Error: ' + (data.detail || 'Fallo al subir') + '</div>';
        return;
      }

      const rows = (data.results || []).map(item => {
        if (item.status === 'accepted') {
          const savedPaths = (item.saved_as || []).map(p => '<div style="font-family:monospace;font-size:11.5px;color:#79c0ff;margin-top:3px;">→ ' + p + '</div>').join('');
          return (
            '<div style="padding:10px 12px;background:#0f291e;border:1px solid #2ea043;border-radius:8px;margin-bottom:8px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                '<strong style="color:#3fb950;">✔ ' + item.file + '</strong>' +
                '<span style="font-family:monospace;font-size:12px;color:#e6edf3;">' + (item.packets || 0).toLocaleString() + ' paquetes</span>' +
              '</div>' +
              '<div style="font-size:12px;color:#c9d1d9;margin-top:4px;">' + (item.note || '') + '</div>' +
              savedPaths +
            '</div>'
          );
        }
        return (
          '<div style="padding:10px 12px;background:#2d1215;border:1px solid #f85149;border-radius:8px;margin-bottom:8px;">' +
            '<strong style="color:#f85149;">✖ ' + item.file + '</strong>' +
            '<div style="font-size:12px;color:#ffcdd2;margin-top:4px;">' + (item.reason || 'Rechazado') + '</div>' +
          '</div>'
        );
      }).join('');

      resEl.innerHTML = rows;
      if (typeof refreshTelemetryGauges === 'function') refreshTelemetryGauges();
    } catch (err) {
      progEl.style.display = 'none';
      resEl.innerHTML = '<div style="padding:10px;background:#2d1215;border:1px solid #f85149;border-radius:6px;color:#f85149;">Error de red: ' + err + '</div>';
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    buildLandingAndUploadViews();
    showPortalMode('landing');
  });
})();