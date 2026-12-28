(() => {
  const languages = ['en', 'es', 'fr'];
  // Keep upstream UI keys separate from the translated labels shown in the DOM.
  const tables = {en: window.WPP_LANG_EN, es: window.WPP_LANG_ES, fr: window.WPP_LANG_FR};
  window.WPP_LABELS = Object.entries(tables.en)
    .filter(([key]) => !Object.hasOwn(tables.es, key))
    .map(([es, en]) => [en, es, tables.fr[es]]);
  const labels = new Map();
  for (const row of window.WPP_LABELS) {
    for (const text of row) labels.set(text, row);
  }
  let saved;
  try { saved = localStorage.getItem('wpp_lang'); } catch { /* Private browsing can disable storage. */ }
  let current = languages.includes(saved) ? saved : 'en';
  document.documentElement.lang = current;

  // Reuse numeric templates when switching languages with existing results on screen.
  // Ignore arbitrary substitutions such as usernames, filenames and diagnostic details.
  function numericLabel(text) {
    const numbers = /\d+(?:[,.\u00a0\u202f]\d+)*/g;
    const values = text.match(numbers);
    if (!values || values.length > 2) return text;
    const names = values.length === 2 ? ['done', 'count'] : ['count'];
    let index = 0;
    const key = text.replace(numbers, () => '{' + names[index++] + '}');
    if (!labels.has(key)) return text;
    return t(key, {done:values[0], count:values.at(-1)});
  }

  function t(text, params = {}) {
    if (!text || typeof text !== 'string') return text;
    const value = Object.hasOwn(tables.es, text)
      ? tables[current][text] || tables.es[text]
      : labels.get(text)?.[languages.indexOf(current)] || text;
    return value.replace(/\{(\w+)\}/g, (token, name) => Object.hasOwn(params, name) ? String(params[name]) : token);
  }

  const skip = 'script,style,pre,code,textarea,svg,[data-raw],[translate=no]';
  const attributes = ['placeholder', 'title', 'aria-label'];
  function translate(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.data.trim();
      if (!value || node.parentElement?.closest(skip)) return;
      const prefix = value.match(/^[^\p{L}\d]+\s+/u)?.[0] || '';
      const translated = labels.has(value) ? t(value) : prefix + numericLabel(t(value.slice(prefix.length)));
      if (translated !== value) node.data = node.data.replace(value, () => translated);
    } else if (node.nodeType === Node.ELEMENT_NODE && !node.closest(skip)) {
      for (const name of attributes) {
        const value = node.getAttribute(name);
        if (value && value !== t(value)) node.setAttribute(name, t(value));
      }
      for (const child of node.childNodes) translate(child);
    }
  }

  window.WPP_I18N = {
    t,
    get current() { return current; },
    setLang(lang) {
      if (!languages.includes(lang)) return;
      try { localStorage.setItem('wpp_lang', lang); } catch { /* Use the language for this page. */ }
      current = document.documentElement.lang = lang;
      translate(document.body);
    }
  };
  translate(document.body);
  new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === 'childList') {
        for (const node of change.addedNodes) translate(node);
      } else translate(change.target);
    }
  }).observe(document.body, {childList: true, subtree: true, characterData: true, attributeFilter: attributes});
})();
