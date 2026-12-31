const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const label = 'O\'Brien & <File> "Name"';
const source = file => fs.readFileSync('static/' + file + '.js', 'utf8');
const escaped = /O&#39;Brien &amp; &lt;File&gt; &quot;Name&quot;/;

function page(elements) {
  const env = vm.createContext({
    WPP_I18N: {t: text => text}, setInterval() {}, addEventListener() {},
    document: {
      addEventListener() {},
      head: {appendChild() {}}, createElement: () => ({}),
      getElementById: id => elements[id]
    }
  });
  env.window = env;
  vm.runInContext(source('modules/utils'), env);
  return env;
}

test('capture names retain their exact identity outside markup and handlers', () => {
  const button = {dataset: {entry: '0'}};
  const modal = {style: {}, querySelectorAll: () => [button]};
  const table = {querySelectorAll: () => []};
  const env = page({'partial-errors-html-modal': modal, 'build-op-list-col': table});
  vm.runInContext(source('modules/modals/partial_errors'), env);
  vm.runInContext(source('modules/modals/build_opcodes'), env);
  let opened;
  env.openInspectSniffModal = name => { opened = name; };
  env._latestPartialErrorsList = [{filename: label + ' -> a : b.pkt', reason: label}];
  env.openPartialErrorsHtmlModal();
  assert.match(modal.innerHTML, escaped);
  assert.ok(!modal.innerHTML.includes('<File>'));
  button.dataset.entry = '99'; // Binding keeps its original identity if the view changes.
  button.onclick();
  assert.equal(opened, env._latestPartialErrorsList[0].filename);
  assert.equal(env.confirmationPath('a\nb\u202epkt'), '"a\\nb\\u202epkt"');

  env._currentBuildOpsList = [{opcode: label, hex: label, errors: 1}];
  env._currentBuildOpStr = label;
  env.renderBuildOpcodesTable();
  assert.match(table.innerHTML, escaped);
  assert.ok(!table.innerHTML.includes('<File>'));
});

test('audit actions bind row data without inserting it into JavaScript', async () => {
  const button = {dataset: {row: '0', ban: 'ip'}};
  const body = {querySelectorAll: () => [button]};
  const env = page({'audit-panel': {}, 'audit-stats-table-head': {}, 'audit-stats-table-body': body});
  vm.runInContext(source('audit_stats'), env);
  const ip = '192.0.2.10';
  env.api = async () => ({logins: [{username: label, ip}]});
  await env.loadServerAuditStats();
  assert.match(body.innerHTML, escaped);
  assert.doesNotMatch(body.innerHTML, /onclick|<File>/);
  let args;
  env.banAuditTarget = (...values) => { args = values; };
  button.onclick();
  assert.deepEqual(args, ['ip', ip, 'Suspicious activity (' + label + ')']);
});

test('analysis rows display text and open the correct capture', async () => {
  let row;
  const fields = {strong: {}, small: {}, '.diagnosis': {}};
  const env = page({'analyze-sniffs-list': {replaceChildren() {}, append(item) { row = item; }}});
  env.document.createElement = () => ({style: {}, dataset: {}, querySelector: key => fields[key]});
  const name = label + '\ud800';
  env.api = async () => ({recent_errors: [{filename: name, error_msg: label}]});
  vm.runInContext(source('analyze_tool'), env);
  await env.loadAnalyzeSniffsPanel();
  assert.ok(!row.innerHTML.includes(label));
  assert.equal(fields.strong.textContent, name);
  assert.equal(fields['.diagnosis'].textContent, label);
  let opened;
  env.openInspectSniffModal = name => { opened = name; };
  row.onclick();
  assert.equal(opened, name);
});
