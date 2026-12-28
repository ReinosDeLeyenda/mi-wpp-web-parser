const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

test('English by default, translated controls, raw data preserved', () => {
  const raw = {nodeType: 3, data: 'Search', parentElement: {closest: () => true}};
  const label = {nodeType: 3, data: 'Search', parentElement: {closest: () => false}};
  const body = {nodeType: 1, closest: () => false, getAttribute: () => null, childNodes: [raw, label]};
  const env = vm.createContext({
    Node: {ELEMENT_NODE: 1, TEXT_NODE: 3}, window: {}, document: {documentElement: {}, body},
    MutationObserver: class { observe() {} }
  });
  for (const file of ['es.js', 'en.js', 'fr.js', 'core.js']) {
    vm.runInContext(fs.readFileSync('static/i18n/' + file, 'utf8'), env);
  }
  const i18n = env.window.WPP_I18N;
  assert.equal(i18n.current, 'en');
  assert.equal(i18n.t('ui.t0002'), 'Menu');
  const count = {nodeType: 3, data: i18n.t('{count} captures', {count: '1,234'}), parentElement: label.parentElement};
  body.childNodes.push(count);
  assert.equal(i18n.t('Base de datos completa'), 'Entire library');
  const progression = {nodeType: 3, data: '2 of 37 indexed', parentElement: label.parentElement};
  body.childNodes.push(progression);
  for (const [locale, text] of [['fr', 'Recherche'], ['es', 'Buscar'], ['en', 'Search']]) {
    i18n.setLang(locale);
    assert.equal(label.data, text);
    assert.equal(count.data, locale === 'es' ? '1,234 capturas' : '1,234 captures');
    assert.equal(progression.data, i18n.t('{done} of {count} indexed', {done: 2, count: 37}));
    assert.equal(raw.data, 'Search');
  }
  const known = new Map();
  for (const entry of env.window.WPP_LABELS) {
    for (const text of new Set(entry)) {
      assert.ok(text.trim());
      assert.ok(!known.has(text), 'Ambiguous translation of ' + text);
      known.set(text, entry);
      assert.equal(i18n.t(i18n.t(text)), entry[0]);
    }
    assert.equal(entry.length, 3);
    const params = text => (text.match(/\{\w+\}/g) || []);
    entry.forEach(text => assert.deepEqual(params(text), params(entry[0])));
  }
});
