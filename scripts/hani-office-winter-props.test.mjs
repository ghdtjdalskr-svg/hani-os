// Office idea ⑤ (12/5): rooftop snowman + 1F cafe winter menu join the Christmas event, drawn from free space in the same atlas. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url));
const js = read('hani-office-live.js').toString('utf8'), css = read('hani-office-live.css').toString('utf8');
const atlas = read('assets/office-season/xmas.webp');
const W = 1 + atlas.readUIntLE(24, 3), H = 1 + atlas.readUIntLE(27, 3);
const rule = sprite => { const s = `.hani-office-live-prop[data-sprite="${sprite}"]{`, i = css.indexOf(s); assert.ok(i >= 0, sprite); return css.slice(i + s.length, css.indexOf('}', i)); };
const num = (r, k) => Number(r.match(new RegExp(k + ':(-?[\\d.]+)%'))[1]);

test('atlas keeps its 1536x400 canvas so every older Christmas rule stays valid; size stays modest', () => {
  assert.equal(atlas.slice(0, 4).toString(), 'RIFF'); assert.equal(atlas.slice(12, 16).toString(), 'VP8X');
  assert.deepEqual([W, H], [1536, 400]);
  assert.ok(atlas.length <= 100000, 'atlas bytes ' + atlas.length);
});

test('the five original decorations are unchanged and the two new ones follow them inside the same event', () => {
  const i = js.indexOf("Object.freeze({id:'christmas',atlas:'./assets/office-season/xmas.webp',startKst:'12-01T00:00',endKstExclusive:'12-27T00:00'"), j = js.indexOf('].map(Object.freeze))})', i);
  assert.ok(i > 0 && j > i);
  const rows = [...js.slice(i, j).matchAll(/\['(xmas-[a-z]+)','([a-z-]+)','(\w+)',(\d+),(\d+),(\d+),(\d+),'([a-z-]+)',(true|false)\]/g)].map(m => [m[1], m[2], m[3], ...m.slice(4, 8).map(Number), m[8], m[9] === 'true']);
  assert.deepEqual(rows, [
    ['xmas-tree', 'event-tall', '1f', 493, 435, 112, 136, 'bottom-center', false],
    ['xmas-snow', 'event-window', '1f', 1580, 230, 160, 204, 'center', false],
    ['xmas-wreath', 'event-wall', '1f', 832, 196, 76, 76, 'center', false],
    ['xmas-gifts', 'event-floor', '1f', 520, 443, 48, 36, 'bottom-center', false],
    ['xmas-lights', 'event-wide', '5f', 1344, 565, 384, 64, 'bottom-center', true],
    ['xmas-snowman', 'event-snowman', '5f', 975, 640, 96, 128, 'bottom-center', false],
    ['xmas-menu', 'event-menu', '1f', 1603, 615, 104, 60, 'center', false]
  ]);
  assert.match(js, /\.\.\.officeEventCalendar\.flatMap\(event=>event\.decorations\.map\(decoration=>\[\.\.\.decoration,event\]\)\)/, 'same single prop creation path');
});

test('new CSS rules point at the free atlas cells, static (no animation), map the same art size', () => {
  for (const [sprite, x, y, w, h] of [['event-snowman', 480, 4, 96, 128], ['event-menu', 600, 4, 104, 60]]) {
    const r = rule(sprite), size = r.match(/background-size:([\d.]+)% ([\d.]+)%/);
    assert.ok(Math.abs(Number(size[1]) * w / 100 - W) < 0.001 && Math.abs(Number(size[2]) * h / 100 - H) < 0.001, sprite + ' size');
    assert.ok(Math.abs(num(r, '--event-x') * (W - w) / 100 - x) < 0.001, sprite + ' x');
    assert.ok(Math.abs(num(r, '--event-y') * (H - h) / 100 - y) < 0.001, sprite + ' y');
    assert.equal(num(r, '--event-static'), num(r, '--event-x'), sprite + ' reduced motion shows the same cell');
    assert.match(r, /animation:none/);
    // The cells sit right of the four tree frames (x < 448) and above the wall/floor/lights rows (y >= 250).
    assert.ok(x >= 460 && x + w <= W && y + h <= 250, sprite + ' in free space');
  }
  const a = [480, 4, 96, 128], b = [600, 4, 104, 60];
  assert.ok(a[0] + a[2] <= b[0], 'cells do not overlap');
});
