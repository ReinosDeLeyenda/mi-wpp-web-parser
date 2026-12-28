portalReady.then(auth => {
  if (!auth) return;
  const t = WPP_I18N.t;
  const byId = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const view = params.get('view');

  function returnAfterLogin() {
    const target = loginTarget.read();
    loginTarget.set();
    location.replace(target === 'upload' ? '/upload' : target === '?' ? '/search' : target?.startsWith('?') ? '/search' + target : '/');
  }

  function bindForm(id, route, done) {
    const form = byId(id);
    const button = form.querySelector('[type=submit]');
    const alert = form.querySelector('.feedback');
    form.onsubmit = async event => {
      event.preventDefault();
      alert.textContent = '';
      button.disabled = true;
      try {
        const data = await api('/api/auth/' + route, {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        await done(data);
      } catch (err) {
        alert.textContent = err.message;
      } finally {
        button.disabled = false;
      }
    };
  }

  async function listUsers() {
    const {users} = await api('/api/auth/users');
    const list = byId('users-list-box');
    list.replaceChildren();
    for (const user of users) {
      const row = document.createElement('li');
      const details = document.createElement('span');
      details.dataset.raw = '';
      details.textContent = user.username;
      const meta = document.createElement('small');
      meta.textContent = [user.email, t({owner: 'Owner', admin: 'Administrator', user: 'User'}[user.role])].filter(Boolean).join(' · ');
      details.append(meta);
      const leftWrap = document.createElement('div');
      leftWrap.style.cssText = 'display:flex;align-items:center;gap:10px;min-width:0;';
      leftWrap.append(renderUserAvatar(user.username, user.avatar_url, 34), details);
      row.append(leftWrap);
      if (user.username !== auth.username && (user.role === 'user' || (WPP_OWNER && user.role === 'admin'))) {
        const remove = document.createElement('button');
        remove.textContent = 'Remove';
        remove.className = 'danger';
        remove.onclick = async () => {
          if (!confirm(t('Remove account {name}?', {name: user.username}))) return;
          try {
            await api('/api/auth/users/' + user.id, {method:'DELETE'});
            row.remove();
          } catch (err) {
            byId('users').querySelector('.feedback').textContent = err.message;
          }
        };
        row.append(remove);
      }
      list.append(row);
    }
  }

  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.querySelector('form').reset();
      loginTarget.set();
      history.replaceState(null, '', '/');
    };
  });
  if (auth.needs_setup) {
    byId('setup-token-label').hidden = !auth.setup_token_required;
    byId('setup-token').required = !!auth.setup_token_required;
    bindForm('setup', 'setup', () => location.replace('/search?view=config'));
    return;
  }

  byId('main-portal-view').hidden = false;
  if (!auth.authenticated) {
    bindForm('login', 'login', returnAfterLogin);
    byId('github-login-wrap').hidden = !auth.github_enabled;
    byId('sign-in').onclick = event => {
      event.preventDefault();
      byId('login-modal').showModal();
    };
    if (params.has('login') && !params.has('gh_err') && !loginTarget.read()) {
      loginTarget.set('?');
    }
    if (params.has('login') || params.has('gh_err')) byId('login-modal').showModal();
  } else {
    byId('primary-link').textContent = 'Explore captures';
    byId('primary-link').href = '/search';
    const profInfo = byId('prof-current-info');
    profInfo.style.cssText = 'display:flex;align-items:center;gap:12px;';
    profInfo.replaceChildren(
      renderUserAvatar(auth.username, auth.avatar_url, 46),
      document.createTextNode([auth.username, auth.email, t({owner:'Owner', admin:'Administrator', user:'User'}[auth.role])].filter(Boolean).join(' · '))
    );
    byId('link-github').hidden = !auth.github_enabled || auth.github_linked;
    byId('github-profile-help').hidden = !auth.github_linked;
    bindForm('profile', 'update-profile', () => location.replace('/'));
    if (view === 'profile') byId('profile-modal').showModal();
    if (WPP_ADMIN && view === 'users') {
      const admin = byId('users').elements.role.querySelector('[value=admin]');
      admin.disabled = admin.hidden = !WPP_OWNER;
      bindForm('users', 'users', listUsers);
      byId('users-admin-modal').showModal();
      listUsers().catch(err => byId('users').querySelector('.feedback').textContent = err.message);
    }
    if (WPP_OWNER) api('/api/settings').then(cfg => {
      byId('setup-guide').hidden = Boolean(cfg.sniffs_dir && cfg.temp_dir && !cfg.config_error);
    }).catch(err => byId('site-error').textContent = err.message);
  }
  if (params.has('gh_err')) {
    const msg = {
      access_denied: 'GitHub access denied.',
      invalid_state: 'Your GitHub sign-in expired. Please try again.',
      not_configured: 'GitHub sign-in is not configured.',
      link_required: 'Sign in with your password and link GitHub from My account.',
      already_linked: 'This GitHub account is already linked.'
    }[params.get('gh_err')];
    byId(auth.authenticated ? 'site-error' : 'login-err').textContent = msg || 'GitHub sign-in failed. Please try again.';
  } else if (auth.authenticated && loginTarget.read()) {
    returnAfterLogin();
  }
});
