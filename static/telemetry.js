window._lastPartialErrors = [];

function showPartialErrorsModal() {
  const list = window._lastPartialErrors || [];
  if (!list.length) {
    alert('No hay sniffs registrados con errores parciales.');
    return;
  }
  alert('Sniffs con errores parciales / sin 100% (' + list.length + '):\n\n' + list.join('\n'));
}

async function refreshTelemetryGauges() {
  try {
    const res = await fetch('/api/system-stats');
    if (!res.ok) return;
    const d = await res.json();

    document.getElementById('g-ram-used').textContent = d.ram_used_gb.toFixed(2);
    document.getElementById('g-ram-avail').textContent = d.ram_avail_gb.toFixed(2);
    document.getElementById('g-ram-limit').textContent = d.ram_limit_gb.toFixed(1);
    const ramPct = d.ram_limit_gb > 0 ? Math.min(100, (d.ram_used_gb / d.ram_limit_gb) * 100) : 0;
    const barRam = document.getElementById('bar-ram');
    barRam.style.width = ramPct.toFixed(1) + '%';
    barRam.style.background = ramPct > 85 ? '#f85149' : (ramPct > 65 ? '#d29922' : 'linear-gradient(90deg,#2ea043,#58a6ff)');

    document.getElementById('g-workers-active').textContent = d.active_workers;
    document.getElementById('g-workers-max').textContent = d.max_workers;
    const workersPct = d.max_workers > 0 ? Math.min(100, (d.active_workers / d.max_workers) * 100) : 0;
    document.getElementById('bar-workers').style.width = workersPct.toFixed(1) + '%';

    document.getElementById('g-temp-free').textContent = d.temp_free_gb.toFixed(2);
    document.getElementById('g-temp-total').textContent = d.temp_total_gb.toFixed(2);
    const tempUsedPct = d.temp_total_gb > 0 ? Math.min(100, ((d.temp_total_gb - d.temp_free_gb) / d.temp_total_gb) * 100) : 0;
    const barTemp = document.getElementById('bar-temp');
    barTemp.style.width = tempUsedPct.toFixed(1) + '%';
    barTemp.style.background = d.temp_free_gb < 5.0 ? '#f85149' : 'linear-gradient(90deg,#1f6feb,#a371f7)';

    document.getElementById('g-sniffs-parsed').textContent = d.parsed_sniffs.toLocaleString();
    document.getElementById('g-sniffs-unparsed').textContent = d.unparsed_sniffs.toLocaleString();
    window._lastPartialErrors = d.partial_errors_list || [];
    const partialEl = document.getElementById('g-sniffs-partial');
    if (partialEl) {
      partialEl.textContent = (d.partial_errors || 0).toLocaleString();
      partialEl.style.color = (d.partial_errors || 0) > 0 ? '#f85149' : '#8b949e';
    }

    const totalSniffs = d.parsed_sniffs + d.unparsed_sniffs;
    const sniffsPct = totalSniffs > 0 ? Math.min(100, (d.parsed_sniffs / totalSniffs) * 100) : 0;
    document.getElementById('bar-sniffs').style.width = sniffsPct.toFixed(1) + '%';
  } catch (e) {}
}

let shuttingDown = false;
async function triggerSafeShutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  const overlay = document.getElementById('graceful-shutdown-overlay');
  const titleEl = document.getElementById('shutdown-modal-title');
  const listEl = document.getElementById('shutdown-sniffs-list');
  const footerEl = document.getElementById('shutdown-modal-footer');
  overlay.style.display = 'flex';

  const pollTimer = setInterval(async () => {
    try {
      const r = await fetch('/api/system-stats');
      if (!r.ok) return;
      const d = await r.json();
      const sniffs = d.active_sniffs || [];
      if (sniffs.length > 0) {
        listEl.innerHTML = sniffs.map(s => `<li>${s}</li>`).join('');
      } else {
        listEl.innerHTML = '<li>Finalizando limpieza de temporales...</li>';
      }
    } catch (err) {}
  }, 700);

  try {
    await fetch('/api/graceful-shutdown', { method: 'POST' });
  } catch (err) {}

  clearInterval(pollTimer);
  titleEl.style.color = '#3fb950';
  titleEl.textContent = 'Ahora puede cerrar esta pestaña.';
  listEl.style.display = 'none';
  footerEl.textContent = 'Todos los parseos activos han finalizado y el servidor se ha detenido de forma segura.';
}

window.shutdownServer = triggerSafeShutdown;

const _origFetch = window.fetch;
window.fetch = function(input, init) {
  const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
  if (url.includes('/shutdown') && !url.includes('/api/graceful-shutdown')) {
    triggerSafeShutdown();
    return new Promise(() => {});
  }
  return _origFetch.apply(this, arguments);
};

setInterval(refreshTelemetryGauges, 2500);
refreshTelemetryGauges();