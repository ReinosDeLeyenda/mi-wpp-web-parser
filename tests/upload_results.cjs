const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

test('partial uploads distinguish published captures from retry candidates', async () => {
  const node = () => ({
    children: [], dataset: {},
    append(child) { this.children.push(child); },
    replaceChildren() { this.children = []; }
  });
  const form = { elements: {files: {files: [{}]}, target_subdir: {}} };
  const results = node();
  const controls = {'upload-form': form, 'wpp-upload-results': results};
  const item = {file: 'pair.zip', packets: 101, status: 'partial', skipped: 1,
    saved_as: ['Uploaded/one.7z'], not_saved: ['nested/two.txt']};
  const env = {
    document: {createElement: node, getElementById: id => controls[id] || node()},
    WPP_I18N: {t: (s, params) => s.replace('{count}', params?.count)},
    FormData: class {}, api: async () => ({results: [item]})
  };
  vm.runInNewContext(fs.readFileSync('static/upload_portal.js', 'utf8'), env);
  await form.onsubmit({preventDefault() {}});
  const lines = results.children[0].children.map(child => child.textContent);
  assert.match(lines.join(' '), /Partially saved.*101/);
  assert.ok(lines.includes('Uploaded/one.7z'));
  assert.match(lines.join(' '), /Retry.*nested\/two.txt/);
  assert.ok(!lines.includes('Rejected'));
});
