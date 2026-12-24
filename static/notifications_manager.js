(function () {
  function injectNotificationsPanel() {
    if (document.getElementById('notifications-panel')) return;
    const refPanel = document.getElementById('config-panel') || document.getElementById('stats-panel');
    if (!refPanel || !refPanel.parentElement) return;

    const panel = document.createElement('div');
    panel.id = 'notifications-panel';
    panel.className = 'panel hidden';
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
        <div>
          <h3 style="margin:0;color:#58a6ff;">🔔 Notificaciones (Telegram, Discord y Personalizado)</h3>
          <div style="font-size:12px;color:#8b949e;margin-top:3px;">Configura alertas automáticas al subir sniffs, finalizar parseos o detectar errores.</div>
        </div>
        <div class="actions-group">
          <button type="button" id="btn-save-notifs" style="background:#238636;" onclick="saveNotificationsConfig()">Guardar Cambios</button>
          <button type="button" class="secondary" onclick="document.getElementById('notifications-panel').classList.add('hidden');">Cerrar</button>
        </div>
      </div>

      <div style="background:#12151c;border:1px solid #30363d;border-radius:8px;padding:12px 14px;margin-bottom:14px;">
        <strong style="color:#f8b700;font-size:13px;display:block;margin-bottom:8px;">Eventos activos</strong>
        <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:13px;">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="notif-ev-upload"> Notificar al subir un sniff</label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#3fb950;"><input type="checkbox" id="notif-ev-autoparse"> Parsear automáticamente al subir un sniff</label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="notif-ev-start"> Notificar al iniciar el parseo</label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="notif-ev-parsed"> Notificar al acabar el parseo (texto rico)</label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="notif-ev-error"> Notificar si el parseo falla (con razón)</label>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:14px;">
        <div style="background:#12151c;border:1px solid #30363d;border-radius:10px;padding:15px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <strong style="color:#29b6f6;font-size:15px;">✈️ Telegram</strong>
              <label style="font-size:12.5px;display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="notif-tg-enabled"> Activado</label>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
              <label>Bot Token<input type="password" id="notif-tg-token" placeholder="123456789:ABCdef..." style="width:100%;box-sizing:border-box;margin-top:4px;"></label>
              <label>Chat ID<input type="text" id="notif-tg-chat" placeholder="-1001234567890" style="width:100%;box-sizing:border-box;margin-top:4px;"></label>
            </div>
          </div>
          <button type="button" class="secondary" style="width:100%;border-color:#29b6f6;color:#29b6f6;" onclick="testNotificationChannel('telegram', this)">Probar Telegram</button>
        </div>

        <div style="background:#12151c;border:1px solid #30363d;border-radius:10px;padding:15px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <strong style="color:#7289da;font-size:15px;">💬 Discord</strong>
              <label style="font-size:12.5px;display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="notif-dc-enabled"> Activado</label>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
              <label>Webhook URL<input type="password" id="notif-dc-url" placeholder="https://discord.com..." style="width:100%;box-sizing:border-box;margin-top:4px;"></label>
              <label>Nombre del Bot<input type="text" id="notif-dc-user" placeholder="WPP Web Parser" style="width:100%;box-sizing:border-box;margin-top:4px;"></label>
            </div>
          </div>
          <button type="button" class="secondary" style="width:100%;border-color:#7289da;color:#7289da;" onclick="testNotificationChannel('discord', this)">Probar Discord</button>
        </div>

        <div style="background:#12151c;border:1px solid #30363d;border-radius:10px;padding:15px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <strong style="color:#a371f7;font-size:15px;">🔗 Webhook Personalizado</strong>
              <label style="font-size:12.5px;display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="notif-cu-enabled"> Activado</label>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
              <div style="display:grid;grid-template-columns:90px 1fr;gap:6px;">
                <label>Método<select id="notif-cu-method" style="width:100%;box-sizing:border-box;margin-top:4px;"><option value="POST">POST</option><option value="PUT">PUT</option><option value="GET">GET</option></select></label>
                <label>Endpoint URL<input type="text" id="notif-cu-url" placeholder="https://tu-servidor.com" style="width:100%;box-sizing:border-box;margin-top:4px;"></label>
              </div>
              <label>Cabeceras (JSON)<input type="text" id="notif-cu-headers" placeholder='{"Content-Type": "application/json"}' style="width:100%;box-sizing:border-box;margin-top:4px;font-family:monospace;font-size:11.5px;"></label>
              <label>Plantilla Payload ({event}, {title}, {message}, {timestamp})<textarea id="notif-cu-payload" rows="2" style="width:100%;box-sizing:border-box;margin-top:4px;background:#222630;color:#fff;border:1px solid #333;border-radius:4px;padding:6px;font-family:monospace;font-size:11.5px;"></textarea></label>
            </div>
          </div>
          <button type="button" class="secondary" style="width:100%;border-color:#a371f7;color:#a371f7;" onclick="testNotificationChannel('custom', this)">Probar Personalizado</button>
        </div>
      </div>
      <div id="notif-feedback" style="margin-top:10px;font-size:12.5px;"></div>
    `;
    refPanel.parentElement.insertBefore(panel, refPanel);
  }
  window.loadNotificationsConfig = async function () {
    injectNotificationsPanel();
    const fb = document.getElementById('notif-feedback');
    try {
      const res = await fetch('/api/notifications?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) {
        if (fb) fb.innerHTML = '<span style="color:#f85149;">Solo administradores o el propietario pueden configurar notificaciones.</span>';
        return;
      }
      const d = await res.json();
      document.getElementById('notif-ev-upload').checked = !!d.events?.on_upload;
      document.getElementById('notif-ev-autoparse').checked = !!d.events?.auto_parse_on_upload;
      document.getElementById('notif-ev-start').checked = !!d.events?.on_parse_start;
      document.getElementById('notif-ev-parsed').checked = !!d.events?.on_parse_done;
      document.getElementById('notif-ev-error').checked = !!d.events?.on_parse_error;

      document.getElementById('notif-tg-enabled').checked = !!d.telegram?.enabled;
      document.getElementById('notif-tg-token').value = d.telegram?.bot_token || '';
      document.getElementById('notif-tg-chat').value = d.telegram?.chat_id || '';

      document.getElementById('notif-dc-enabled').checked = !!d.discord?.enabled;
      document.getElementById('notif-dc-url').value = d.discord?.webhook_url || '';
      document.getElementById('notif-dc-user').value = d.discord?.username || 'WPP Web Parser';

      document.getElementById('notif-cu-enabled').checked = !!d.custom?.enabled;
      document.getElementById('notif-cu-method').value = d.custom?.method || 'POST';
      document.getElementById('notif-cu-url').value = d.custom?.url || '';
      document.getElementById('notif-cu-headers').value = d.custom?.headers_json || '{"Content-Type": "application/json"}';
      document.getElementById('notif-cu-payload').value = d.custom?.payload_template || '';
    } catch (e) {}
  };

  window.saveNotificationsConfig = async function () {
    const fb = document.getElementById('notif-feedback');
    const payload = {
      events: {
        on_upload: document.getElementById('notif-ev-upload').checked,
        auto_parse_on_upload: document.getElementById('notif-ev-autoparse').checked,
        on_parse_start: document.getElementById('notif-ev-start').checked,
        on_parse_done: document.getElementById('notif-ev-parsed').checked,
        on_parse_error: document.getElementById('notif-ev-error').checked
      },
      telegram: {
        enabled: document.getElementById('notif-tg-enabled').checked,
        bot_token: document.getElementById('notif-tg-token').value.trim(),
        chat_id: document.getElementById('notif-tg-chat').value.trim()
      },
      discord: {
        enabled: document.getElementById('notif-dc-enabled').checked,
        webhook_url: document.getElementById('notif-dc-url').value.trim(),
        username: document.getElementById('notif-dc-user').value.trim()
      },
      custom: {
        enabled: document.getElementById('notif-cu-enabled').checked,
        method: document.getElementById('notif-cu-method').value,
        url: document.getElementById('notif-cu-url').value.trim(),
        headers_json: document.getElementById('notif-cu-headers').value.trim(),
        payload_template: document.getElementById('notif-cu-payload').value
      }
    };
    const res = await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      if (fb) fb.innerHTML = '<span style="color:#3fb950;">✅ Configuración de notificaciones guardada correctamente.</span>';
      if (typeof showToast === 'function') showToast('Notificaciones guardadas', 'success');
    } else {
      if (fb) fb.innerHTML = '<span style="color:#f85149;">❌ Error al guardar configuración.</span>';
    }
  };

  window.testNotificationChannel = async function (channel, btn) {
    await saveNotificationsConfig();
    const fb = document.getElementById('notif-feedback');
    if (btn) btn.disabled = true;
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel })
      });
      const d = await res.json();
      if (res.ok) {
        if (fb) fb.innerHTML = `<span style="color:#3fb950;">✅ Notificación de prueba enviada a ${channel.toUpperCase()}.</span>`;
      } else {
        if (fb) fb.innerHTML = `<span style="color:#f85149;">❌ Error (${channel}): ${d.detail || 'Fallo de envío'}</span>`;
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    injectNotificationsPanel();

    if (typeof window.openHambSection === 'function' && !window.openHambSection._wrappedNotif) {
      const _orig = window.openHambSection;
      window.openHambSection = function (section) {
        const np = document.getElementById('notifications-panel');
        if (section === 'notifications') {
          ['config-panel', 'stats-panel', 'duplicates-panel', 'programs-panel', 'junk-panel', 'analyze-panel'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
          });
          if (np) { np.classList.remove('hidden'); np.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
          window.history.replaceState(null, '', '/search?view=notifications');
          loadNotificationsConfig();
          if (typeof syncPanelsVisibility === 'function') syncPanelsVisibility();
          return;
        }
        if (np) np.classList.add('hidden');
        return _orig.apply(this, arguments);
      };
      window.openHambSection._wrappedNotif = true;
    }

    const p = new URLSearchParams(window.location.search);
    if (p.get('view') === 'notifications') {
      setTimeout(() => { if (typeof openHambSection === 'function') openHambSection('notifications'); }, 180);
    }
  });
})();