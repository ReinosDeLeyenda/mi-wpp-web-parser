(function () {
  const _t = (s) => (typeof window.t === 'function' ? window.t(s) : s);
  function injectDbButtons() {

    const goHeader = document.querySelector('#go-map-modal h3');
    if (goHeader && !document.getElementById('btn-go-compare-db')) {
      const btn = document.createElement('button');
      btn.id = 'btn-go-compare-db'; btn.type = 'button'; btn.className = 'secondary';
      btn.style.cssText = 'margin-left:10px;padding:3px 9px;font-size:11.5px;border-color:#3fb950;color:#3fb950;';
      btn.textContent = _t('Comparar vs World DB');
      btn.onclick = () => openWorldDbModal();
      goHeader.parentElement.insertBefore(btn, goHeader.nextSibling);
    }
  }

  async function openWorldDbModal() {
    let modal = document.getElementById('world-db-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'world-db-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:100020;background:rgba(1,4,9,0.88);display:flex;align-items:center;justify-content:center;padding:18px;';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = '<div style="background:#161b22;border:1px solid #30363d;border-radius:12px;width:95vw;max-width:1280px;height:88vh;display:flex;flex-direction:column;gap:12px;padding:16px;color:#e6edf3;overflow:hidden;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;color:#3fb950;">' + _t('Gestor y Comparador de Bases de Datos World (TrinityCore / SQL / SQLite)') + '</h3><button type="button" id="wdb-close" class="secondary">' + _t('Cerrar') + '</button></div><div style="display:grid;grid-template-columns:360px 1fr;gap:14px;flex:1;min-height:0;overflow:hidden;"><div id="wdb-left" style="overflow-y:auto;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:10px;display:flex;flex-direction:column;gap:10px;"></div><div id="wdb-right" style="overflow-y:auto;border:1px solid #21262d;border-radius:8px;background:#0d1117;padding:12px;display:flex;flex-direction:column;gap:10px;"></div></div></div>';
    modal.querySelector('#wdb-close').onclick = () => { modal.style.display = 'none'; };

    const leftEl = modal.querySelector('#wdb-left'), rightEl = modal.querySelector('#wdb-right');
    let sources = [], schemas = {}, sniffExps = [];

    async function refreshSources() {
      const [res, expRes] = await Promise.all([
        fetch('/api/world-db/sources').then(r => r.json()).catch(() => ({ sources: [], schemas: {} })),
        fetch('/api/gameobject-expansions').then(r => r.ok ? r.json() : null).catch(() => null)
      ]);
      sources = res.sources || []; schemas = res.schemas || {}; sniffExps = (expRes && expRes.expansions) ? expRes.expansions : [];
      renderLeft(); renderRight();
    }

    function renderLeft() {
      const schemaOpts = Object.entries(schemas).map(([k, v]) => '<option value="' + k + '">' + v.label + '</option>').join('');
      leftEl.innerHTML =
        '<div style="font-weight:bold;color:#e3b341;font-size:13px;">' + _t('1. A?adir / Importar Base de Datos') + '</div>' +
        '<input id="wdb-name" placeholder="' + _t('Nombre (ej. Trinity 3.3.5 Local)') + '" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 8px;font-size:12px;">' +
        '<div style="display:flex;gap:6px;">' +
          '<select id="wdb-type" style="flex:1;background:#161b22;color:#58a6ff;border:1px solid #30363d;border-radius:6px;padding:6px;font-size:12px;"><option value="mysql">' + _t('Servidor MySQL directo') + '</option><option value="sqlite">' + _t('Importar .SQL / .7z / .zip a SQLite') + '</option></select>' +
          '<select id="wdb-schema" style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px;font-size:12px;">' + schemaOpts + '</select>' +
        '</div>' +
        '<div id="wdb-mysql-box" style="display:flex;flex-direction:column;gap:6px;">' +
          '<div style="display:flex;gap:6px;"><input id="wdb-host" value="127.0.0.1" placeholder="Host" style="flex:2;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"><input id="wdb-port" value="3306" placeholder="Puerto" style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"></div>' +
          '<div style="display:flex;gap:6px;"><input id="wdb-user" value="trinity" placeholder="Usuario" style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"><input id="wdb-pass" type="password" value="trinity" placeholder="Contrase\u00F1a" style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;"></div>' +
          '<input id="wdb-db" value="world" placeholder="' + _t('Base de datos (ej. world)') + '" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 8px;font-size:12px;">' +
        '</div>' +
        '<div id="wdb-sql-box" style="display:none;flex-direction:column;gap:6px;">' +
          '<div style="display:flex;gap:6px;"><input id="wdb-sql-path" placeholder="' + _t('Ruta al .sql, .7z o .zip...') + '" style="flex:1;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 8px;font-size:12px;"><button type="button" id="wdb-browse-btn" class="secondary" style="padding:5px 10px;font-size:12px;border-color:#e3b341;color:#e3b341;">' + _t('Examinar...') + '</button></div>' +
          '<div style="font-size:11px;color:#8b949e;">' + _t('Extrae gameobject, creature, waypoints y gossips a SQLite indexado.') + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" id="wdb-test-btn" class="secondary" style="flex:1;font-size:12px;">' + _t('Probar') + '</button>' +
          '<button type="button" id="wdb-save-btn" class="secondary" style="flex:1;font-size:12px;border-color:#3fb950;color:#3fb950;">' + _t('Guardar / Importar') + '</button>' +
        '</div>' +
        '<div id="wdb-msg" style="font-size:11.5px;color:#8b949e;"></div>' +
        '<hr style="border-color:#21262d;width:100%;margin:4px 0;">' +
        '<div style="font-weight:bold;color:#e3b341;font-size:13px;">Fuentes Guardadas (' + sources.length + ')</div>' +
        '<div id="wdb-src-list" style="display:flex;flex-direction:column;gap:6px;">' +
          (sources.map(s => '<div style="padding:7px;border:1px solid #21262d;border-radius:6px;background:#161b22;display:flex;justify-content:space-between;align-items:center;font-size:12px;"><div><div style="font-weight:bold;color:#e6edf3;">' + s.name + '</div><div style="font-size:11px;color:#8b949e;">' + s.type.toUpperCase() + ' \u00B7 ' + s.schema + '</div></div><button type="button" class="wdb-del secondary" data-id="' + s.id + '" style="padding:2px 7px;color:#f85149;border-color:#f85149;font-size:11px;">X</button></div>').join('') || '<div style="font-size:11.5px;color:#8b949e;">' + _t('A?n no hay bases de datos guardadas.') + '</div>') +
        '</div>';

      const typeSel = leftEl.querySelector('#wdb-type'), myBox = leftEl.querySelector('#wdb-mysql-box'), sqBox = leftEl.querySelector('#wdb-sql-box'), msgEl = leftEl.querySelector('#wdb-msg');
      typeSel.onchange = () => { myBox.style.display = typeSel.value === 'mysql' ? 'flex' : 'none'; sqBox.style.display = typeSel.value === 'sqlite' ? 'flex' : 'none'; };

      const getPayload = () => ({
        name: leftEl.querySelector('#wdb-name').value.trim() || 'World DB',
        type: typeSel.value, schema: leftEl.querySelector('#wdb-schema').value,
        host: leftEl.querySelector('#wdb-host').value.trim(), port: Number(leftEl.querySelector('#wdb-port').value || 3306),
        user: leftEl.querySelector('#wdb-user').value.trim(), password: leftEl.querySelector('#wdb-pass').value,
        database: leftEl.querySelector('#wdb-db').value.trim(), sql_path: leftEl.querySelector('#wdb-sql-path').value.trim()
      });

      leftEl.querySelector('#wdb-browse-btn').onclick = async () => { const r = await fetch('/api/world-db/browse-sql').then(x => x.json()).catch(() => null); if (r && r.path) leftEl.querySelector('#wdb-sql-path').value = r.path; };
      leftEl.querySelector('#wdb-test-btn').onclick = async () => {
        msgEl.textContent = _t('Probando conexi?n...');
        const r = await fetch('/api/world-db/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(getPayload()) }).then(x => x.json()).catch(e => ({ ok: false, message: String(e) }));
        msgEl.style.color = r.ok ? '#3fb950' : '#f85149'; msgEl.textContent = r.message;
      };

      leftEl.querySelector('#wdb-save-btn').onclick = async () => {
        msgEl.style.color = '#e3b341'; msgEl.textContent = _t('Guardando fuente...');
        const r = await fetch('/api/world-db/sources', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(getPayload()) }).then(x => x.json()).catch(() => null);
        if (!r || !r.ok) { msgEl.style.color = '#f85149'; msgEl.textContent = _t('Error al guardar.'); return; }
        if (r.job_id) {
          const poll = setInterval(async () => {
            const st = await fetch('/api/world-db/import-status/' + r.job_id).then(x => x.json()).catch(() => ({ running: false }));
            if (st.running) { msgEl.textContent = 'Importando ' + st.table + ': ' + st.rows + ' filas...'; }
            else { clearInterval(poll); msgEl.style.color = st.error ? '#f85149' : '#3fb950'; msgEl.textContent = st.error || _t('Importaci?n completada!'); refreshSources(); }
          }, 1200);
        } else { msgEl.style.color = '#3fb950'; msgEl.textContent = _t('Guardada!'); refreshSources(); }
      };

      leftEl.querySelectorAll('.wdb-del').forEach(b => { b.onclick = async () => { await fetch('/api/world-db/sources/' + b.dataset.id, { method: 'DELETE' }); refreshSources(); }; });
    }

    function renderRight() {
      const fid = (typeof selectedFileId !== 'undefined' && selectedFileId) ? selectedFileId : (window.selectedFileId || '');
      const srcOptsB = sources.map(s => '<option value="' + s.id + '">' + s.name + ' (' + s.schema + ')</option>').join('');
      const sniffExpOpts = sniffExps.map(e => '<option value="sniffs_exp:' + e.id + '"' + (e.id === 'V3' && !fid ? ' selected' : '') + '>Sniffs: ' + e.label + ' (' + e.sniff_count + ')</option>').join('');
      const srcOptsA = (fid ? '<option value="sniff:' + fid + '" selected>Sniff activo (#' + fid + ')</option>' : '') + sniffExpOpts + srcOptsB;

      rightEl.innerHTML =
        '<div style="font-weight:bold;color:#58a6ff;font-size:13.5px;">' + _t('2. Comparador (Sniff vs DB o DB A vs DB B)') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<select id="cmp-kind" style="background:#161b22;color:#e3b341;border:1px solid #30363d;border-radius:6px;padding:6px;font-size:12px;"><option value="gameobject">' + _t('GameObjects (Spawns)') + '</option><option value="creature">' + _t('Creatures (Spawns)') + '</option><option value="waypoints">' + _t('Waypoints (Path ID)') + '</option><option value="gossips">' + _t('Gossips (Menu ID)') + '</option></select>' +
          '<select id="cmp-src-a" style="flex:1;min-width:160px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px;font-size:12px;">' + srcOptsA + '</select>' +
          '<span style="color:#8b949e;font-weight:bold;">VS</span>' +
          '<select id="cmp-src-b" style="flex:1;min-width:160px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px;font-size:12px;">' + srcOptsB + '</select>' +
          '<input id="cmp-id" value="0" placeholder="Map ID / Path ID / Menu ID" style="width:120px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 8px;font-size:12px;">' +
          '<input id="cmp-entry" placeholder="' + _t('Entry (opcional)') + '" style="width:115px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 8px;font-size:12px;">' +
          '<button type="button" id="cmp-run" class="secondary" style="padding:6px 14px;border-color:#58a6ff;color:#58a6ff;font-weight:bold;">' + _t('Comparar') + '</button>' +
        '</div>' +
        '<div id="cmp-out" style="flex:1;overflow-y:auto;font-family:monospace;font-size:12px;color:#e6edf3;padding-top:6px;">' + _t('Selecciona las fuentes y pulsa Comparar.') + '</div>';

      rightEl.querySelector('#cmp-run').onclick = async () => {
        const kind = rightEl.querySelector('#cmp-kind').value, a = rightEl.querySelector('#cmp-src-a').value, b = rightEl.querySelector('#cmp-src-b').value;
        const idVal = Number(rightEl.querySelector('#cmp-id').value || 0), entryVal = rightEl.querySelector('#cmp-entry').value.trim();
        const out = rightEl.querySelector('#cmp-out');
        if (!a || !b) { out.innerHTML = '<span style="color:#f85149;">' + _t('Debes a?adir al menos una base de datos primero.') + '</span>'; return; }
        out.textContent = _t('Comparando registros...');
        if (kind === 'gameobject' || kind === 'creature') {
          const url = '/api/world-db/compare-spawns?map_id=' + idVal + '&kind=' + kind + '&source_a=' + encodeURIComponent(a) + '&source_b=' + encodeURIComponent(b) + (entryVal ? '&entry=' + entryVal : '');
          const res = await fetch(url).then(r => r.json()).catch(() => null);
          if (!res) { out.textContent = _t('Error en la comparaci?n.'); return; }
          const s = res.summary;
          out.innerHTML =
            '<div style="display:flex;gap:12px;margin-bottom:10px;padding:8px;background:#161b22;border-radius:6px;border:1px solid #21262d;">' +
              '<span style="color:#f85149;">Solo en A (Faltan en B): <b>' + s.only_a + '</b></span>' +
              '<span style="color:#d29922;">Movidos (&lt;25y): <b>' + s.moved + '</b></span>' +
              '<span style="color:#3fb950;">Coinciden (&lt;2.5y): <b>' + s.matched + '</b></span>' +
              '<span style="color:#58a6ff;">Solo en B: <b>' + s.only_b + '</b></span>' +
            '</div>' +
            (res.only_a.length > 0
              ? ('<div style="font-weight:bold;color:#f85149;margin-bottom:4px;">Spawns en A que faltan en B (' + res.only_a.length + '):</div>' +
                 res.only_a.slice(0, 150).map(x => '<div style="padding:4px 6px;border-bottom:1px solid #21262d;">[' + x.entry + '] ' + (x.name || kind) + ' -> Map:' + x.map_id + ' X:' + x.x + ' Y:' + x.y + ' Z:' + x.z + ' O:' + x.o + '</div>').join(''))
              : '<div style="color:#3fb950;padding:6px 0;">✓ ' + _t('Todos los spawns de A existen en B.') + '</div>') +
            (res.moved.length > 0
              ? ('<div style="font-weight:bold;color:#d29922;margin:10px 0 4px;">Spawns movidos entre A y B (' + res.moved.length + '):</div>' +
                 res.moved.slice(0, 100).map(x => '<div style="padding:4px 6px;border-bottom:1px solid #21262d;">[' + x.entry + '] ' + (x.name || kind) + ' (dist: ' + x.dist + 'y) -> A(' + x.x + ', ' + x.y + ', ' + x.z + ') vs B(' + x.ref.x + ', ' + x.ref.y + ', ' + x.ref.z + ')</div>').join(''))
              : '');
        } else if (kind === 'waypoints') {
          const res = await fetch('/api/world-db/compare-waypoints?path_id=' + idVal + '&source_a=' + encodeURIComponent(a) + '&source_b=' + encodeURIComponent(b)).then(r => r.json()).catch(() => null);
          out.innerHTML = '<div>Puntos en A: <b>' + (res.a || []).length + '</b> | Puntos en B: <b>' + (res.b || []).length + '</b></div><pre style="white-space:pre-wrap;color:#8b949e;">' + JSON.stringify(res, null, 2) + '</pre>';
        } else {
          const res = await fetch('/api/world-db/compare-gossips?menu_id=' + idVal + '&source_a=' + encodeURIComponent(a) + '&source_b=' + encodeURIComponent(b)).then(r => r.json()).catch(() => null);
          out.innerHTML = '<div>Opciones en A: <b>' + (res.a || []).length + '</b> | Opciones en B: <b>' + (res.b || []).length + '</b></div><pre style="white-space:pre-wrap;color:#8b949e;">' + JSON.stringify(res, null, 2) + '</pre>';
        }
      };
    }

    await refreshSources();
  }

  if (window.WppToolsNav) {
    window.WppToolsNav.register({ id: 'tab-tools-world-db', path: '/world-db', label: 'World DB / Comparador', onOpen: () => openWorldDbModal() });
  }
  setInterval(injectDbButtons, 1500);
})();
