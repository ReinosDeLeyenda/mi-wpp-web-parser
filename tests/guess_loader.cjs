// Run from the repository root with node --test tests/guess_loader.cjs.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

test('decoder loads only on demand, coalesces requests and escapes packet data', async () => {
  const requests = [], boxes = [];
  const env = vm.createContext({
    window: {}, TextDecoder, setTimeout, clearTimeout,
    fetch: async () => ({ ok: true, json: async () => ({ 47720: { 12676: { version: 'V3' } } }) }),
    document: {
      createElement: () => ({ remove() {}, insertAdjacentHTML(_, html) { boxes.push(html); } }),
      head: { appendChild(script) {
        requests.push(script.src);
        setImmediate(() => {
          const file = script.src.slice(1).split('?')[0];
          vm.runInContext(fs.readFileSync(file, 'utf8'), env);
          script.onload();
        });
      } }
    }
  });
  vm.runInContext(fs.readFileSync('static/ai_guess/core.js', 'utf8'), env);
  const page = fs.readFileSync('search.html', 'utf8');
  assert.equal(page.match(/src="\/static\/ai_guess\//g).length, 1);
  assert.equal(requests.length, 0);

  const render = (direction = "ClientToServer") => env.window.WPP_AI_GUESS.renderPacket({
    dataset: {}, querySelector: () => null, appendChild(item) { item.parentNode = this; }
  }, 'V3_47720/test.pkt', {
    direction, opcode: '12676', payload: 'Raw Data: 21 00 00 00\n<example>'
  });
  await render('unknown');
  assert.equal(requests.length, 0);
  await Promise.all([render(), render()]);
  assert.equal(requests.length, 1);
  assert.equal(boxes.length, 2);
  assert.match(boxes[0], /CMSG_CLIENT_HEARTBEAT_EMPTY/);
  assert.match(boxes[0], /33 \(0x00000021\)/);
  assert.match(boxes[0], /&lt;example&gt;/);
  assert.doesNotMatch(boxes[0], /<example>/);
});
