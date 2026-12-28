(() => {
  const t = window.WPP_I18N.t;
  const page = location.pathname;
  const header = document.getElementById('site-header');
  const error = document.getElementById('site-error');

  // Redirects should still work if the browser disallows web storage.
  let memory;
  window.loginTarget = {
    read() {
      try { return sessionStorage.getItem('returnView'); } catch { return memory; }
    },
    set(value) {
      memory = value;
      try {
        if (value) sessionStorage.setItem('returnView', value);
        else sessionStorage.removeItem('returnView');
      } catch { /* Use the fallback for this page. */ }
    }
  };
  try { localStorage.removeItem('wpp_programs_cache_v3'); } catch { /* Storage is unavailable. */ }

  window.api = async (path, options = {}) => {
    let response;
    try {
      response = await fetch(path, options);
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      throw new Error(t('Connection failed. Check your network and try again.'));
    }
    if (response.status === 204) return {};
    const data = await response.json().catch(() => null);
    if (response.status === 401 && page === '/search') {
      loginTarget.set(location.search || '?');
      location.assign('/?login=1');
    }
    if (!response.ok || data == null || data.status === 'error') {
      const detail = Array.isArray(data?.detail) ? data.detail[0]?.msg : data?.detail || data?.message;
      throw new Error(typeof detail === 'string' ? t(detail) :
        t('Request failed ({status}). Please try again.', {status: response.status}));
    }
    return data;
  };

  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });

  header.innerHTML = `
    <a class="brand" href="/" aria-label="Home"><svg viewBox="0 0 42 46" aria-hidden="true">
      <path fill="#192435" stroke="currentColor" stroke-width="2" d="M21 2 39 9v17L21 43 3 26V9Z"/>
      <path fill="currentColor" d="M7 12h9l-2 3 4 10 3-10 4 10 3-10-2-3h9l-4 4-6 16-4-11-4 11-6-16Z"/>
    </svg><span>WoW <b>Packet Parser</b></span></a>
    <nav aria-label="Main navigation">
      <a href="/search" data-require="user">Search</a>
      <a href="/upload">Upload</a>
      <a href="/search?view=import" data-require="admin">Import</a>
      <a href="/search?view=stats" data-require="user">Tools</a>
      <a href="/search?view=programs" data-require="user">Programs</a>
    </nav>
    <select id="wpp-lang-switcher" aria-label="Language">
      <option value="en" lang="en">EN</option><option value="es" lang="es">ES</option><option value="fr" lang="fr">FR</option>
    </select>
    <a data-require="guest" href="/?login=1" id="sign-in" class="button">Sign in</a>
    <details class="account" data-require="user">
      <summary aria-label="Account menu"><span data-raw></span></summary>
      <div>
        <span class="identity" data-raw></span>
        <a href="/?view=profile">My account</a>
        <a href="/?view=users" data-require="admin">Manage users</a>
        <a href="/search?view=config" data-require="owner">Settings</a>
        <button id="btn-unified-logout" type="button">Sign out</button>
      </div>
    </details>`;

  const select = header.querySelector('select');
  select.value = WPP_I18N.current;
  select.onchange = () => WPP_I18N.setLang(select.value);
  const menu = header.querySelector('details');
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  header.querySelector('#btn-unified-logout').onclick = async () => {
    try {
      await api('/api/auth/logout', {method: 'POST'});
      loginTarget.set();
      location.assign('/');
    } catch (err) {
      menu.open = false;
      error.textContent = err.message;
    }
  };

  if (page === '/upload') header.querySelector('#sign-in').onclick = () => loginTarget.set('upload');

  window.renderUserAvatar = (username, avatarUrl, size = 36) => {
    const badge = document.createElement('span');
    badge.className = 'wpp-avatar';
    badge.style.width = badge.style.height = size + 'px';
    badge.style.fontSize = Math.round(size * 0.38) + 'px';
    const text = document.createElement('span');
    text.textContent = (username || '?').slice(0, 2).toUpperCase();
    badge.append(text);
    if (avatarUrl) {
      const img = document.createElement('img');
      img.src = avatarUrl;
      img.alt = username || '';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => { text.remove(); badge.append(img); };
      img.onerror = () => img.remove();
    }
    return badge;
  };

  window.portalReady = api('/api/auth/status').then(auth => {
    const role = auth.authenticated ? auth.role : auth.needs_setup ? 'setup' : 'guest';
    window.WPP_ROLE = role;
    window.WPP_OWNER = role === 'owner';
    window.WPP_ADMIN = WPP_OWNER || role === 'admin';
    document.body.dataset.role = role;
    document.body.dataset.mode = auth.mode;
    if (auth.authenticated) {
      const summary = menu.querySelector('summary');
      const initials = auth.username.slice(0, 2).toUpperCase();
      summary.querySelector('span').textContent = initials;
      if (auth.avatar_url) {
        const img = document.createElement('img');
        img.src = auth.avatar_url;
        img.alt = auth.username;
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
          summary.querySelector('span').style.display = 'none';
          summary.appendChild(img);
        };
        img.onerror = () => img.remove();
      }
      menu.querySelector('.identity').textContent = auth.username;
      if (page === '/upload') header.querySelector('nav a[href="/upload"]').setAttribute('aria-current', 'page');
    }
    return auth;
  }).catch(err => {
    error.textContent = err.message;
    return null;
  });
})();
