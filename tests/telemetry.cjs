const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('batch repairs use the visible rows, require confirmation and report partial failures', async () => {
  const called = [], reports = [];
  const env = vm.createContext({
    translate: text => text, alert: msg => reports.push(msg), confirm: () => false,
    setInterval() {}, loadGlobalStats() {},
    document: {addEventListener() {}, getElementById: () => ({})},
    postJSON: async (url, body) => {
      called.push([url, body.rel_path, body.delete_original]);
      if (body.rel_path === 'two.pkt') throw new Error('changed');
      return {rescued_packets: 2};
    }
  });
  env.window = env;
  for (const file of ['gauges_and_shutdown', 'stats_cards', 'builds_table', 'dups_batch']) {
    vm.runInContext(fs.readFileSync('static/modules/telemetry/' + file + '.js', 'utf8'), env);
  }
  const reviewed = ['one.pkt', 'two.pkt'].map(rel_path => ({rel_path}));
  const button = {dataset: {}, closest: () => ({reviewed})};
  await env.runReviewed(button, 'quarantine');
  assert.equal(called.length, 0);
  env.confirm = () => true;
  await env.runReviewed(button, 'quarantine');
  assert.deepEqual(called, reviewed.map(item => ['/api/repair-corrupt', item.rel_path, true]));
  assert.match(reports[0], /two.pkt · changed/);
  assert.equal(button.disabled, false);
  const name = "50% d'été.pkt";
  button.dataset.path = encodeURIComponent(name);
  await env.runReviewed(button, 'repair');
  assert.deepEqual(called.at(-1), ['/api/repair-corrupt', name, false]);
  await env.runReviewed({dataset:{}, closest: () => null}, 'repair');
  assert.equal(called.length, 3);
});
