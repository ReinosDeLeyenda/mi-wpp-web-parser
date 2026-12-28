(function () {
  let _auditData = { logins: [], failed_logins: [], sniffs: [], programs: [], sniff_downloads: [], program_downloads: [], bans: [] };
  let _activeTab = 'logins';
  let _filterText = '';

  const TAB_KEYS = ['logins', 'failed_logins', 'sniffs', 'programs', 'sniff_downloads', 'program_downloads', 'download_stats', 'bans'];

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function roleBadge(role) {
    const r = String(role || 'user').toLowerCase();
    if (r === 'owner') return '<span style="background:rgba(248,81,73,0.18);color:#f85149;border:1px solid #f85149;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;">OWNER</span>';
    if (r === 'admin') return '<span style="background:rgba(210,153,34,0.18);color:#d29922;border:1px solid #d29922;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;">ADMIN</span>';
    if (r === 'guest') return '<span style="background:rgba(139,148,158,0.18);color:#8b949e;border:1px solid #8b949e;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;">INVITADO</span>';
    return '<span style="background:rgba(63,185,80,0.18);color:#3fb950;border:1px solid #3fb950;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;">USER</span>';
  }

  function ensureAuditPanel() {
    let panel = document.getElementById('audit-panel');
    if (panel) return panel;

    const anchor = document.getElementById('analyze-panel') || document.getElementById('stats-panel');
    if (!anchor || !anchor.parentElement) return null;

    panel = document.createElement('div');
    panel.id = 'audit-panel';
    panel.className = 'panel hidden';
    panel.style.borderColor = '#58a6ff';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">' +
        '<div>' +
          '<h3 style="margin:0;color:#58a6ff;">🛡️ Auditoría de Conexiones, Subidas y Descargas</h3>' +
          '<div style="font-size:12px;color:#8b949e;margin-top:3px;">Acceso exclusivo para Propietario y Administradores · Registro de IP, ISP y País</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
          '<input id="audit-filter-input" type="text" placeholder="Filtrar usuario, IP, ISP, país o archivo..." style="background:#161b22;border:1px solid #30363d;color:#e6edf3;border-radius:6px;padding:6px 10px;font-size:12.5px;min-width:230px;">' +
          '<button id="audit-refresh-btn" type="button" class="secondary" style="padding:6px 12px;font-size:12.5px;">Refrescar</button>' +
          '<button type="button" class="secondary" onclick="document.getElementById(\'audit-panel\').classList.add(\'hidden\');if(typeof syncPanelsVisibility===\'function\')syncPanelsVisibility();">Cerrar</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
        '<button id="audit-tab-logins" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">🔌 Conexiones (<span id="audit-cnt-logins">0</span>)</button>' +
        '<button id="audit-tab-failed_logins" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">🚫 Conexiones Fallidas (<span id="audit-cnt-failed_logins">0</span>)</button>' +
        '<button id="audit-tab-sniffs" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">⬆️ Sniffs Subidos (<span id="audit-cnt-sniffs">0</span>)</button>' +
        '<button id="audit-tab-sniff_downloads" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">⬇️ Sniffs Bajados (<span id="audit-cnt-sniff_downloads">0</span>)</button>' +
        '<button id="audit-tab-programs" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">💻 Programas Subidos (<span id="audit-cnt-programs">0</span>)</button>' +
        '<button id="audit-tab-program_downloads" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">💾 Programas Bajados (<span id="audit-cnt-program_downloads">0</span>)</button>' +
        '<button id="audit-tab-download_stats" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">📊 Estadísticas Descargas</button>' +
        '<button id="audit-tab-bans" type="button" style="border:1px solid #30363d;border-radius:6px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">⛔ Bans IP / ASN (<span id="audit-cnt-bans">0</span>)</button>' +
      '</div>' +
      '<div style="overflow-x:auto;max-height:480px;overflow-y:auto;border:1px solid #21262d;border-radius:8px;background:#0d1117;">' +
        '<table style="width:100%;border-collapse:collapse;">' +
          '<thead id="audit-stats-table-head" style="background:#161b22;position:sticky;top:0;"></thead>' +
          '<tbody id="audit-stats-table-body"></tbody>' +
        '</table>' +
      '</div>';

    anchor.parentElement.insertBefore(panel, anchor.nextSibling);

    TAB_KEYS.forEach(t => {
      document.getElementById('audit-tab-' + t).onclick = () => { _activeTab = t; updateTabStyles(); renderAuditTable(); };
    });
    document.getElementById('audit-filter-input').oninput = (e) => { _filterText = e.target.value || ''; renderAuditTable(); };
    document.getElementById('audit-refresh-btn').onclick = () => window.loadServerAuditStats();

    if (typeof window.syncPanelsVisibility === 'function') {
      new MutationObserver(window.syncPanelsVisibility).observe(panel, { attributes: true, attributeFilter: ['style', 'class'] });
    }
    return panel;
  }

  
  function renderDownloadStatsView(head, body) {
    const pLogs = _auditData.program_downloads || [];
    const sLogs = _auditData.sniff_downloads || [];
    const allLogs = [
      ...pLogs.map(x => ({ ...x, kind: 'Programa' })),
      ...sLogs.map(x => ({ ...x, kind: 'Sniff' }))
    ];

    const q = (_filterText || '').toLowerCase();
    const filtered = q ? allLogs.filter(item =>
      (item.username || '').toLowerCase().includes(q) ||
      (item.target_item || '').toLowerCase().includes(q) ||
      (item.kind || '').toLowerCase().includes(q)
    ) : allLogs;

    const byFile = new Map();
    const byUser = new Map();

    for (const r of filtered) {
      const fname = (r.target_item || 'Desconocido').trim();
      const uname = (r.username || 'Invitado').trim();
      const fKey = r.kind + '::' + fname;
      if (!byFile.has(fKey)) {
        byFile.set(fKey, { name: fname, kind: r.kind, count: 0, users: new Map(), lastAt: r.created_at || '' });
      }
      const fObj = byFile.get(fKey);
      fObj.count += 1;
      fObj.users.set(uname, (fObj.users.get(uname) || 0) + 1);
      if ((r.created_at || '') > fObj.lastAt) fObj.lastAt = r.created_at || '';

      if (!byUser.has(uname)) {
        byUser.set(uname, { username: uname, role: r.role || 'user', progCount: 0, sniffCount: 0, total: 0, files: new Map() });
      }
      const uObj = byUser.get(uname);
      uObj.total += 1;
      if (r.kind === 'Programa') uObj.progCount += 1; else uObj.sniffCount += 1;
      const itemLabel = `[${r.kind}] ${fname}`;
      uObj.files.set(itemLabel, (uObj.files.get(itemLabel) || 0) + 1);
    }

    const fileRows = Array.from(byFile.values()).sort((a, b) => b.count - a.count);
    const userRows = Array.from(byUser.values()).sort((a, b) => b.total - a.total);
    const topFile = fileRows[0] ? `${esc(fileRows[0].name)} (${fileRows[0].count})` : '—';
    const topUser = userRows[0] ? `${esc(userRows[0].username)} (${userRows[0].total})` : '—';

    head.innerHTML = '';
    if (!filtered.length) {
      body.innerHTML = '<tr><td colspan="6" style="padding:16px;color:#8b949e;text-align:center;">No hay estadísticas de descargas registradas todavía.</td></tr>';
      return;
    }

    const summaryCards = `
      <tr><td colspan="6" style="padding:12px;background:#0d1117;border-bottom:1px solid #30363d;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">
          <div style="background:#161b22;border:1px solid #30363d;border-radius:8px;padding:10px 12px;">
            <div style="font-size:11px;color:#8b949e;">Descargas de Programas</div>
            <div style="font-size:18px;font-weight:700;color:#58a6ff;margin-top:2px;">${pLogs.length}</div>
          </div>
          <div style="background:#161b22;border:1px solid #30363d;border-radius:8px;padding:10px 12px;">
            <div style="font-size:11px;color:#8b949e;">Descargas de Sniffs</div>
            <div style="font-size:18px;font-weight:700;color:#3fb950;margin-top:2px;">${sLogs.length}</div>
          </div>
          <div style="background:#161b22;border:1px solid #30363d;border-radius:8px;padding:10px 12px;">
            <div style="font-size:11px;color:#8b949e;">Archivo más descargado</div>
            <div style="font-size:13px;font-weight:700;color:#79c0ff;margin-top:4px;word-break:break-all;">${topFile}</div>
          </div>
          <div style="background:#161b22;border:1px solid #30363d;border-radius:8px;padding:10px 12px;">
            <div style="font-size:11px;color:#8b949e;">Usuario más activo</div>
            <div style="font-size:13px;font-weight:700;color:#d2a8ff;margin-top:4px;">${topUser}</div>
          </div>
        </div>
      </td></tr>`;

    const fileHeader = `
      <tr style="background:#161b22;">
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#58a6ff;font-size:12px;">📦 Archivo Descargado</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Tipo</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Descargas</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Descargado por (usuario y veces)</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;" colspan="2">Última descarga</th>
      </tr>`;

    const fileHtml = fileRows.map(f => {
      const kindBadge = f.kind === 'Programa'
        ? '<span style="background:rgba(31,111,235,0.2);color:#79c0ff;border:1px solid #388bfd66;border-radius:4px;padding:1px 6px;font-size:11px;">Programa</span>'
        : '<span style="background:rgba(63,185,80,0.2);color:#3fb950;border:1px solid #3fb95066;border-radius:4px;padding:1px 6px;font-size:11px;">Sniff</span>';
      const whoList = Array.from(f.users.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([u, c]) => `<span style="display:inline-block;background:#161b22;border:1px solid #30363d;border-radius:4px;padding:1px 6px;margin:2px 4px 2px 0;font-size:11.5px;color:#e6edf3;">${esc(u)} <strong style="color:#58a6ff;">(${c})</strong></span>`)
        .join('');
      return `<tr style="border-bottom:1px solid #21262d;">
        <td style="padding:8px 10px;color:#79c0ff;font-family:monospace;font-size:12px;" data-raw>${esc(f.name)}</td>
        <td style="padding:8px 10px;">${kindBadge}</td>
        <td style="padding:8px 10px;color:#3fb950;font-weight:700;font-size:13px;">${f.count}</td>
        <td style="padding:8px 10px;">${whoList}</td>
        <td style="padding:8px 10px;color:#8b949e;font-size:12px;white-space:nowrap;" colspan="2">${esc(f.lastAt)}</td>
      </tr>`;
    }).join('');

    const userHeader = `
      <tr style="background:#161b22;">
        <th style="text-align:left;padding:9px 10px;border-top:2px solid #30363d;border-bottom:1px solid #30363d;color:#d2a8ff;font-size:12px;">👤 Usuario</th>
        <th style="text-align:left;padding:9px 10px;border-top:2px solid #30363d;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Programas</th>
        <th style="text-align:left;padding:9px 10px;border-top:2px solid #30363d;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Sniffs</th>
        <th style="text-align:left;padding:9px 10px;border-top:2px solid #30363d;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Total</th>
        <th style="text-align:left;padding:9px 10px;border-top:2px solid #30363d;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;" colspan="2">Detalle de archivos descargados</th>
      </tr>`;

    const userHtml = userRows.map(u => {
      const filesList = Array.from(u.files.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([fn, c]) => `<span style="display:inline-block;background:#161b22;border:1px solid #30363d;border-radius:4px;padding:1px 6px;margin:2px 4px 2px 0;font-size:11.5px;color:#c9d1d9;">${esc(fn)} <strong style="color:#ffa657;">×${c}</strong></span>`)
        .join('');
      return `<tr style="border-bottom:1px solid #21262d;">
        <td style="padding:8px 10px;color:#e6edf3;font-weight:600;font-size:12.5px;">${esc(u.username)} ${roleBadge(u.role)}</td>
        <td style="padding:8px 10px;color:#79c0ff;font-weight:700;">${u.progCount}</td>
        <td style="padding:8px 10px;color:#3fb950;font-weight:700;">${u.sniffCount}</td>
        <td style="padding:8px 10px;color:#ffa657;font-weight:700;">${u.total}</td>
        <td style="padding:8px 10px;" colspan="2">${filesList}</td>
      </tr>`;
    }).join('');

    body.innerHTML = summaryCards + fileHeader + fileHtml + userHeader + userHtml;
  }

  

  async function changeBan(path, options) {
    try {
      await api(path, options);
      await window.loadServerAuditStats();
    } catch (error) {
      alert(error.message);
    }
  }

  function addBan(ban_type, target, reason) {
    return changeBan('/api/audit-bans', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ban_type, target, reason})
    });
  }

  window.banAuditTarget = function (banType, target, defaultReason) {
    const cleanTarget = String(target || '').trim();
    if (!cleanTarget) return;
    const reason = prompt(WPP_I18N.t('Reason for blocking {target}', {target: cleanTarget}), defaultReason);
    if (reason !== null) return addBan(banType, cleanTarget, reason);
  };

  window.unbanAuditTarget = function (banId, target) {
    if (confirm(WPP_I18N.t('Unblock {target}?', {target}))) {
      return changeBan('/api/audit-bans/' + encodeURIComponent(banId), {method: 'DELETE'});
    }
  };

  window.submitManualAuditBan = function () {
    const bt = document.getElementById('audit-ban-type').value;
    const tg = document.getElementById('audit-ban-target').value.trim();
    const rs = document.getElementById('audit-ban-reason').value.trim();
    if (!tg) { alert(WPP_I18N.t('Enter an IP address, CIDR range or ASN.')); return; }
    return addBan(bt, tg, rs || WPP_I18N.t('Manual audit block'));
  };

  function renderBansView(head, body) {
    const bans = (_auditData.bans || []).filter(b => {
      if (!_filterText) return true;
      const q = _filterText.toLowerCase();
      return (b.target || '').toLowerCase().includes(q) || (b.reason || '').toLowerCase().includes(q) || (b.ban_type || '').toLowerCase().includes(q);
    });

    head.innerHTML = '';
    const formRow = `
      <tr><td colspan="7" style="padding:12px;background:#0d1117;border-bottom:1px solid #30363d;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="audit-ban-type" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 10px;font-size:12.5px;">
            <option value="ip">IP o CIDR (ej: 1.2.3.4 o 1.2.3.0/24)</option>
            <option value="asn">ASN (ej: AS14061)</option>
          </select>
          <input id="audit-ban-target" type="text" placeholder="IP, CIDR o ASN..." style="min-width:210px;padding:6px 10px;font-size:12.5px;">
          <input id="audit-ban-reason" type="text" placeholder="Motivo (opcional)..." style="min-width:220px;padding:6px 10px;font-size:12.5px;">
          <button type="button" class="danger" style="padding:6px 14px;font-size:12.5px;font-weight:600;" onclick="window.submitManualAuditBan()">⛔ Banear</button>
        </div>
      </td></tr>
      <tr style="background:#161b22;">
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Tipo</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#f85149;font-size:12px;">IP / Rango / ASN Baneado</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Motivo</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Por</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">Fecha</th>
        <th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;" colspan="2">Acción</th>
      </tr>`;

    if (!bans.length) {
      body.innerHTML = formRow + '<tr><td colspan="7" style="padding:16px;color:#8b949e;text-align:center;">No hay IPs ni ASNs baneados actualmente.</td></tr>';
      return;
    }

    const rowsHtml = bans.map((b, index) => {
      const badge = b.ban_type === 'asn'
        ? '<span style="background:rgba(163,113,247,0.2);color:#d2a8ff;border:1px solid #a371f766;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;">ASN</span>'
        : '<span style="background:rgba(248,81,73,0.2);color:#f85149;border:1px solid #f8514966;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;">IP / CIDR</span>';
      return `<tr style="border-bottom:1px solid #21262d;">
        <td style="padding:8px 10px;">${badge}</td>
        <td style="padding:8px 10px;color:#ffa657;font-family:monospace;font-weight:700;font-size:12.5px;" data-raw>${esc(b.target)}</td>
        <td style="padding:8px 10px;color:#c9d1d9;font-size:12.5px;" data-raw>${esc(b.reason)}</td>
        <td style="padding:8px 10px;color:#8b949e;font-size:12px;" data-raw>${esc(b.created_by)}</td>
        <td style="padding:8px 10px;color:#8b949e;font-size:12px;white-space:nowrap;">${esc(b.created_at)}</td>
        <td style="padding:8px 10px;" colspan="2"><button type="button" class="secondary" style="padding:4px 10px;font-size:11.5px;border-color:#3fb950;color:#3fb950;" data-unban="${index}">Desbanear</button></td>
      </tr>`;
    }).join('');

    body.innerHTML = formRow + rowsHtml;
    body.querySelectorAll('[data-unban]').forEach(button => {
      const ban = bans[button.dataset.unban];
      button.onclick = () => window.unbanAuditTarget(ban.id, ban.target);
    });
  }

  function renderAuditTable() {
    const body = document.getElementById('audit-stats-table-body');
    const head = document.getElementById('audit-stats-table-head');
    if (!body || !head) return;
    if (_activeTab === 'download_stats') { renderDownloadStatsView(head, body); return; }
    if (_activeTab === 'bans') { renderBansView(head, body); return; }

    const rows = (_auditData[_activeTab] || []).filter(item => {
      if (!_filterText) return true;
      const q = _filterText.toLowerCase();
      return (
        (item.username || '').toLowerCase().includes(q) ||
        (item.target_item || '').toLowerCase().includes(q) ||
        (item.ip || '').toLowerCase().includes(q) ||
        (item.isp || '').toLowerCase().includes(q) ||
        (item.country || '').toLowerCase().includes(q)
      );
    });

    const col3Map = {
      logins: 'Rol',
      failed_logins: 'Motivo del Fallo',
      sniffs: 'Sniff Subido',
      sniff_downloads: 'Sniff Descargado',
      programs: 'Programa Subido',
      program_downloads: 'Programa Descargado'
    };
    head.innerHTML = '<tr>' + ['Fecha / Hora', 'Usuario', col3Map[_activeTab] || 'Detalle', 'IP', 'ISP / ASN', 'País', 'Acciones'].map(h =>
      `<th style="text-align:left;padding:9px 10px;border-bottom:1px solid #30363d;color:#8b949e;font-size:12px;">${h}</th>`
    ).join('') + '</tr>';

    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="7" style="padding:16px;color:#8b949e;text-align:center;">No hay registros en esta categoría todavía.</td></tr>';
      return;
    }

    body.innerHTML = rows.map((r, index) => {
      const col3 = (_activeTab === 'logins')
        ? roleBadge(r.role)
        : (_activeTab === 'failed_logins'
            ? `<span style="color:#f85149;font-weight:600;font-size:12px;">${esc(r.target_item || 'Credenciales inválidas')}</span>`
            : `<span style="color:#79c0ff;font-family:monospace;font-size:12px;">${esc(r.target_item)}</span>`);
      const asnTag = r.asn ? ` <span style="color:#d2a8ff;font-family:monospace;font-size:11px;">(${esc(r.asn)})</span>` : '';
      const isLocal = !r.ip || r.ip === '127.0.0.1' || r.ip === '::1' || r.ip === '0.0.0.0';
      const banIpBtn = !isLocal
        ? `<button type="button" class="danger" style="padding:3px 7px;font-size:11px;margin-right:4px;" data-ban="ip" data-row="${index}">Ban IP</button>`
        : '';
      const banAsnBtn = r.asn
        ? `<button type="button" class="secondary" style="padding:3px 7px;font-size:11px;border-color:#a371f7;color:#d2a8ff;" data-ban="asn" data-row="${index}">Ban ${esc(r.asn)}</button>`
        : '';
      return `<tr style="border-bottom:1px solid #21262d;">
        <td style="padding:8px 10px;color:#8b949e;font-size:12px;white-space:nowrap;">${esc(r.created_at)}</td>
        <td style="padding:8px 10px;color:#e6edf3;font-weight:600;font-size:12.5px;" data-raw>${esc(r.username)}</td>
        <td style="padding:8px 10px;">${col3}</td>
        <td style="padding:8px 10px;color:#ffa657;font-family:monospace;font-size:12px;" data-raw>${esc(r.ip)}</td>
        <td style="padding:8px 10px;color:#c9d1d9;font-size:12.5px;" data-raw>${esc(r.isp)}${asnTag}</td>
        <td style="padding:8px 10px;color:#3fb950;font-size:12.5px;" data-raw>${esc(r.country)}</td>
        <td style="padding:8px 10px;white-space:nowrap;">${banIpBtn}${banAsnBtn}</td>
      </tr>`;
    }).join('');
    body.querySelectorAll('[data-ban]').forEach(button => {
      const row = rows[button.dataset.row];
      const kind = button.dataset.ban;
      const label = kind === 'ip' ? 'Suspicious activity' : 'Blocked ASN';
      button.onclick = () => window.banAuditTarget(kind, row[kind],
        WPP_I18N.t(label) + ' (' + (kind === 'ip' ? row.username : row.isp) + ')');
    });
  }

  function updateTabStyles() {
    TAB_KEYS.forEach(t => {
      const btn = document.getElementById('audit-tab-' + t);
      if (!btn) return;
      const active = (t === _activeTab);
      btn.style.background = active ? '#1f6feb' : '#161b22';
      btn.style.color = active ? '#ffffff' : '#c9d1d9';
      btn.style.borderColor = active ? '#58a6ff' : '#30363d';
    });
  }

  window.loadServerAuditStats = async function () {
    const panel = ensureAuditPanel();
    if (!panel) return;
    try {
      const data = await api('/api/audit-stats', {cache: 'no-store'});
      _auditData = {
        logins: data.logins || [],
        failed_logins: data.failed_logins || [],
        sniffs: data.sniffs || [],
        programs: data.programs || [],
        sniff_downloads: data.sniff_downloads || [],
        program_downloads: data.program_downloads || [],
        bans: data.bans || []
      };
      TAB_KEYS.forEach(k => {
        const el = document.getElementById('audit-cnt-' + k);
        if (el) el.textContent = _auditData[k]?.length || 0;
      });
      updateTabStyles();
      renderAuditTable();
    } catch (err) {
      document.getElementById('audit-stats-table-body').textContent = err.message;
    }
  };

  window.loadAuditStats = window.loadServerAuditStats;
  window.addEventListener('DOMContentLoaded', ensureAuditPanel);
})();
