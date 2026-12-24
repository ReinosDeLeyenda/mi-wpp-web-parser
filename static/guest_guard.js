(function () {
  async function applyGuestView() {
    // 1. Si hay boton de Cerrar Sesion / Log Out / Mi Cuenta / Apagar, el usuario SI esta logueado
    const hasLoggedUi = Array.from(document.querySelectorAll('button')).some(b =>
      /Cerrar Sesión|Log Out|Déconnexion|Mi Cuenta|My Account|Mon Compte|Apagar|Shutdown|Éteindre/i.test(b.textContent || '')
    );
    if (hasLoggedUi) return;

    let loggedIn = false;
    try {
      const res = await fetch('/api/auth/me?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        if (d && (d.username || d.user || d.role || d.authenticated)) {
          loggedIn = true;
        }
      }
    } catch (e) {}

    if (loggedIn) return;

    // Solo ocultar si realmente hay boton de Iniciar Sesion (usuario invitado)
    const loginBtn = Array.from(document.querySelectorAll('button')).find(b =>
      /Iniciar Sesión|Log In|Connexion/i.test(b.textContent || '')
    );
    if (!loginBtn) return;

    document.querySelectorAll('.hamb-item').forEach(el => {
      const menu = el.parentElement;
      if (menu) menu.style.display = 'none';
    });
    document.querySelectorAll('button').forEach(btn => {
      const txt = (btn.textContent || '').trim();
      if (txt === '☰' || txt === 'Apagar' || txt === 'Shutdown' || txt === 'Éteindre') {
        btn.style.display = 'none';
      }
    });

    const cards = Array.from(document.querySelectorAll('a[href], div[onclick]')).filter(el => {
      const h2 = el.querySelector('h2');
      return h2 && /Subir Sniffs|Upload Sniffs|Envoyer des Sniffs|Herramientas|Tools|Outils|Programas|Programs|Programmes|Buscar Sniffs|Search Sniffs|Rechercher des Sniffs/i.test(h2.textContent);
    });

    if (cards.length) {
      const grid = cards[0].parentElement;
      cards.forEach(card => {
        const title = (card.querySelector('h2')?.textContent || '').trim();
        const isUpload = /Subir Sniffs|Upload Sniffs|Envoyer des Sniffs/i.test(title);
        if (!isUpload) {
          card.style.display = 'none';
        } else {
          card.style.maxWidth = '380px';
          card.style.width = '100%';
          card.style.margin = '0 auto';
        }
      });
      if (grid) {
        grid.style.display = 'flex';
        grid.style.justifyContent = 'center';
      }
    }

    const sel = document.getElementById('wpp-lang-switcher');
    if (sel && loginBtn.parentElement && sel.parentElement !== loginBtn.parentElement) {
      loginBtn.parentElement.insertBefore(sel, loginBtn);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    applyGuestView();
    setTimeout(applyGuestView, 300);
  });
})();
