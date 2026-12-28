const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

test('English by default, translated controls, raw data preserved', () => {
  const raw = {nodeType: 3, data: 'Search', parentElement: {closest: () => true}};
  const label = {nodeType: 3, data: 'Search', parentElement: {closest: () => false}};
  const body = {nodeType: 1, matches: () => false, getAttribute: () => null, childNodes: [raw, label]};
  const env = vm.createContext({
    Node: {ELEMENT_NODE: 1, TEXT_NODE: 3}, window: {}, document: {documentElement: {}, body},
    MutationObserver: class { observe() {} }
  });
  for (const file of ['i18n_dict.js', 'i18n.js']) {
    vm.runInContext(fs.readFileSync('static/' + file, 'utf8'), env);
  }
  const i18n = env.window.WPP_I18N;
  assert.equal(i18n.current, 'en');
  for (const [locale, text] of [['fr', 'Recherche'], ['es', 'Buscar'], ['en', 'Search']]) {
    i18n.setLang(locale);
    assert.equal(label.data, text);
    assert.equal(raw.data, 'Search');
  }
  for (const entry of env.window.WPP_LABELS) {
    assert.equal(entry.length, 3);
    const params = text => (text.match(/\{\w+\}/g) || []).sort();
    entry.forEach(text => assert.deepEqual(params(text), params(entry[0])));
  }
});
