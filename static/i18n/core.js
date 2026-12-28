(function () {
  const DICTS = {
    es: window.WPP_LANG_ES || {},
    en: window.WPP_LANG_EN || {},
    fr: window.WPP_LANG_FR || {}
  };

  const LANG_META = {
    es: { label: "ES", name: "Español" },
    en: { label: "EN", name: "English" },
    fr: { label: "FR", name: "Français" }
  };

  function lookupInTable(str, table) {
    if (!str || !table) return null;
    if (table[str]) return table[str];
    const mEmoji = str.match(/^([^\w\s¿¡]+)\s+(.+)$/u);
    if (mEmoji && table[mEmoji[2]]) {
      return mEmoji[1] + " " + table[mEmoji[2]];
    }
    return null;
  }

  function translateString(keyOrText, lang) {
    if (!keyOrText) return "";
    const cur = lang || (window.WPP_I18N && window.WPP_I18N.current) || "es";
    const esTable = DICTS.es;
    const curTable = DICTS[cur] || {};

    if (cur === "es") {
      return esTable[keyOrText] || keyOrText;
    }

    const directHit = lookupInTable(keyOrText, curTable);
    if (directHit) return directHit;

    const baseEs = esTable[keyOrText] || keyOrText;
    const esHit = lookupInTable(baseEs, curTable);
    if (esHit) return esHit;

    if (cur === "en") {
      return baseEs
        .replace(/^Ubicacion:\s*Raiz\s*\(carpeta principal\)/i, "Location: Root (main folder)")
        .replace(/^Ubicacion:\s*Raiz\s*\\/i, "Location: Root \\")
        .replace(/^Subdirectorios\s*\((\d+)\)/i, "Subdirectories ($1)")
        .replace(/^Sniffs y Comprimidos\s*\((\d+)\)/i, "Sniffs & Archives ($1)")
        .replace(/\((\d[\d.,]*)\s+muestras\)/gi, "($1 samples)")
        .replace(/\(([^)]+)\s+archivos con paquetes\)/gi, "($1 files with packets)")
        .replace(/Estad[ií]sticas Globales de Parseo \(WPP\)/gi, "Global Parsing Statistics (WPP)")
        .replace(/\(Top\s+(\d+)\)/gi, "(Top $1)")
        .replace(/(\d+)\s+sniffs\b/gi, "$1 sniffs");
    }
    if (cur === "fr") {
      return baseEs
        .replace(/^Ubicacion:\s*Raiz\s*\(carpeta principal\)/i, "Emplacement : Racine (dossier principal)")
        .replace(/^Ubicacion:\s*Raiz\s*\\/i, "Emplacement : Racine \\")
        .replace(/^Subdirectorios\s*\((\d+)\)/i, "Sous-répertoires ($1)")
        .replace(/^Sniffs y Comprimidos\s*\((\d+)\)/i, "Sniffs et Archives ($1)")
        .replace(/\((\d[\d.,]*)\s+muestras\)/gi, "($1 échantillons)")
        .replace(/\(([^)]+)\s+archivos con paquetes\)/gi, "($1 fichiers avec paquets)")
        .replace(/Estad[ií]sticas Globales de Parseo \(WPP\)/gi, "Statistiques Globales d'Analyse (WPP)")
        .replace(/\(Top\s+(\d+)\)/gi, "(Top $1)");
    }
    return baseEs;
  }

  let _obsPaused = false;

  function applyTranslations(root) {
    if (!root) return;
    _obsPaused = true;
    try {
      const lang = window.WPP_I18N.current;
      root.querySelectorAll("[data-i18n]").forEach(el => {
        const k = el.getAttribute("data-i18n");
        if (!k) return;
        const val = translateString(k, lang);
        if (el.tagName === "TITLE") document.title = val;
        else if (el.textContent !== val) el.textContent = val;
      });

      root.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        const k = el.getAttribute("data-i18n-placeholder");
        if (k) el.placeholder = translateString(k, lang);
      });

      root.querySelectorAll("[data-i18n-title]").forEach(el => {
        const k = el.getAttribute("data-i18n-title");
        if (k) el.title = translateString(k, lang);
      });

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          const p = n.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          const tag = p.tagName;
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "PRE" || tag === "CODE" || tag === "TEXTAREA" || p.closest(".wpp-no-i18n") || p.hasAttribute("data-i18n")) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      let curr;
      while ((curr = walker.nextNode())) {
        const raw = curr.nodeValue;
        if (!raw || !raw.trim()) continue;
        if (curr._origEs === undefined) curr._origEs = raw;
        const base = curr._origEs.trim();
        const tr = translateString(base, lang);
        if (tr && tr !== base) {
          const lead = (curr._origEs.match(/^\s*/) || [""])[0];
          const trail = (curr._origEs.match(/\s*$/) || [""])[0];
          curr.nodeValue = lead + tr + trail;
        } else if (lang === "es" && curr.nodeValue !== curr._origEs) {
          curr.nodeValue = curr._origEs;
        }
      }
    } finally {
      _obsPaused = false;
    }
  }

  function renderLangSelector() {
    const allSels = document.querySelectorAll("#wpp-lang-switcher");
    allSels.forEach((s, i) => { if (i > 0) s.remove(); });
    let sel = document.getElementById("wpp-lang-switcher");
    if (!sel) {
      sel = document.createElement("select");
      sel.id = "wpp-lang-switcher";
      sel.style.cssText = "background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:5px 9px;font-size:12.5px;cursor:pointer;outline:none;";
      Object.entries(LANG_META).forEach(([code, meta]) => {
        const opt = document.createElement("option");
        opt.value = code;
        opt.textContent = `${meta.label} — ${meta.name}`;
        sel.appendChild(opt);
      });
      sel.onchange = () => window.WPP_I18N.setLang(sel.value);
      const topActions = document.getElementById("portal-top-actions") || document.querySelector(".topbar .actions-group");
      if (topActions) topActions.insertBefore(sel, topActions.firstChild);
    }
    sel.value = window.WPP_I18N.current;
  }

  window.WPP_I18N = {
    langs: LANG_META,
    dict: DICTS,
    current: localStorage.getItem("wpp_lang") || "es",
    t(key) {
      return translateString(key, this.current);
    },
    setLang(lang) {
      if (!LANG_META[lang]) return;
      this.current = lang;
      localStorage.setItem("wpp_lang", lang);
      document.documentElement.lang = lang;
      applyTranslations(document.documentElement);
      renderLangSelector();
    }
  };

  window._t = function (key, vars) {
    let out = window.WPP_I18N.t(key);
    if (vars && typeof vars === "object") {
      Object.keys(vars).forEach(k => {
        out = out.split("{" + k + "}").join(String(vars[k]));
      });
    }
    return out;
  };

  function bootI18n() {
    document.documentElement.lang = window.WPP_I18N.current;
    renderLangSelector();
    applyTranslations(document.documentElement);

    const obs = new MutationObserver((mutations) => {
      if (_obsPaused) return;
      for (const m of mutations) {
        m.addedNodes.forEach(n => {
          if (n.nodeType === 1) applyTranslations(n);
        });
      }
    });
    if (document.body) {
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  applyTranslations(document.documentElement);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootI18n);
  } else {
    bootI18n();
  }
})();
