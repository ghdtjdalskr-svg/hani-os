// November queen photo, office prop strips packed into one sheet, now-line short names (12/5). Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const exists = f => fs.existsSync(new URL('../' + f, import.meta.url));
const css = read('hani-office-live.css'), js = read('hani-office-live.js'), board = read('hani-board.js'), html = read('index.html');

function webpSize(file) {
  const b = fs.readFileSync(new URL('../' + file, import.meta.url));
  assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  for (let i = 12; i < b.length - 8;) {
    const t = b.toString('ascii', i, i + 4), n = b.readUInt32LE(i + 4);
    if (t === 'VP8X') return [1 + b.readUIntLE(i + 12, 3), 1 + b.readUIntLE(i + 15, 3)];
    if (t === 'VP8 ') return [b.readUInt16LE(i + 14) & 0x3fff, b.readUInt16LE(i + 16) & 0x3fff];
    if (t === 'VP8L') { const v = b.readUInt32LE(i + 9); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
    i += 8 + n + (n % 2);
  }
  throw new Error('no size ' + file);
}

const sheet = './assets/office-props/office-props-sheet-v1.webp';
const rows = {
  'coffee-steam': ['800% 620.833333%', '0%', '57.142857%', '14.285714%', '42.857143%'],
  'plant-sway': ['533.333333% 465.625%', '85.470085%', '92.307692%', '23.076923%', '69.230769%'],
  'monitor-glow': ['400% 745%', '41.860465%', '133.333333%', '33.333333%', '100%'],
  'lantern-flicker': ['640% 532.142857%', '20.661157%', '74.074074%', '18.518519%', '55.555556%'],
  'stamp-sparkle': ['800% 931.25%', '100%', '57.142857%', '14.285714%', '42.857143%'],
  'paper-flutter': ['640% 620.833333%', '60%', '74.074074%', '18.518519%', '55.555556%']
};

test('six prop strips are read from one 256x298 sheet; the old strip files are no longer referenced', () => {
  assert.ok(exists(sheet.slice(2)));
  assert.deepEqual(webpSize(sheet.slice(2)), [256, 298]);
  for (const [name, [size, y, end, st, last]] of Object.entries(rows)) {
    const rule = new RegExp('\\.hani-office-live-prop\\[data-sprite="' + name + '"\\]\\{background-image:url\\("' + sheet.replace(/[.\/]/g, '\\$&') + '"\\);background-size:' + size.replace(/[.%]/g, '\\$&') + ';--prop-y:' + y.replace(/[.%]/g, '\\$&') + ';--prop-end:' + end.replace(/[.%]/g, '\\$&') + ';--prop-static:' + st.replace(/[.%]/g, '\\$&') + ';--prop-last:' + last.replace(/[.%]/g, '\\$&'));
    assert.match(css, rule, name);
    assert.ok(!css.includes('./assets/office-props/' + name + '.webp'), name + ' strip still referenced');
  }
  assert.ok(!/assets\/office-props\/(coffee-steam|plant-sway|monitor-glow|lantern-flicker|stamp-sparkle|paper-flutter)\.webp/.test(js + html));
});

test('frame keyframes keep the old single-strip values as defaults and add the row offset', () => {
  assert.match(css, /@keyframes hani-office-prop-frames\{from\{background-position:0% var\(--prop-y,0\)\}to\{background-position:var\(--prop-end,133\.333333%\) var\(--prop-y,0\)\}\}/);
  assert.match(css, /@keyframes hani-office-prop-sparkle\{0%\{opacity:1;background-position:0% var\(--prop-y,0\)\}6\.666667%\{opacity:1;background-position:var\(--prop-end,133\.333333%\) var\(--prop-y,0\)\}6\.666668%,100%\{opacity:0;background-position:var\(--prop-last,100%\) var\(--prop-y,0\)\}\}/);
  assert.match(css, / \.hani-office-live-props \.hani-office-live-prop\{animation:none;background-position:var\(--prop-static,33\.333333%\) var\(--prop-y,0\)\}/);
  assert.match(css, /\.hani-office-live-prop\{[^}]*background-size:400% 100%/, 'base fallback unchanged');
  // Frame stops follow the sheet: frame k sits at k*fw/(256-fw).
  for (const [name, [, , end, st, last]] of Object.entries(rows)) {
    const fw = { 'coffee-steam': 32, 'plant-sway': 48, 'monitor-glow': 64, 'lantern-flicker': 40, 'stamp-sparkle': 32, 'paper-flutter': 40 }[name];
    const p = k => +(k * fw / (256 - fw) * 100).toFixed(6);
    assert.deepEqual([parseFloat(st), parseFloat(last), parseFloat(end)], [p(1), p(3), p(4)], name);
  }
});

test('November queen photo is wired for the lounge banner, lobby frame and museum, and is preloaded', () => {
  assert.match(board, /const queenImages=Object\.freeze\(\{'2026-10':'\.\/assets\/queen\/2026-10\.webp','2026-11':'\.\/assets\/queen\/2026-11\.webp'\}\);/);
  assert.deepEqual(webpSize('assets/queen/2026-11.webp'), webpSize('assets/queen/2026-10.webp'));
  assert.ok(fs.statSync(new URL('../assets/queen/2026-11.webp', import.meta.url)).size <= 92160);
  assert.match(html, /<link rel="preload" as="image" href="\.\/assets\/queen\/2026-11\.webp">/);
  assert.ok(exists('assets/queen/2026-10.webp'), 'October photo stays for the museum');
});

test('now line shows the short name for roster names like "뮤즈 · 가은"', () => {
  const i = js.indexOf('  const nowGeneric='), j = js.indexOf('  function updateBuilding(', i);
  assert.ok(i > 0 && j > i);
  const people = [{ id: 'gaeun', name: '뮤즈 · 가은', home: '4f', plain: true, line: '근무 중' }];
  const actors = new Map(people.map(p => [p.id, { dataset: { name: p.name, line: p.line, status: 'work' }, officeTravel: null }]));
  const c = { actors, HaniBuildingScene: { labels: { short: s => s } } };
  vm.createContext(c); vm.runInContext(js.slice(i, j) + '\nglobalThis.f=floorNowText;', c);
  assert.equal(c.f({ id: '4f' }, people), '가은 혼자 집중하는 중');
  const two = [{ id: 'gaeun', name: '뮤즈 · 가은', home: '4f', plain: false, line: '도착 인사' }, { id: 'ieum', name: '이음', home: '4f', plain: false, line: '창밖 구경' }];
  const a2 = new Map(two.map(p => [p.id, { dataset: { name: p.name, line: p.line, status: 'work' }, officeTravel: null }]));
  const c2 = { actors: a2, HaniBuildingScene: { labels: { short: s => s } } };
  vm.createContext(c2); vm.runInContext(js.slice(i, j) + '\nglobalThis.f=floorNowText;', c2);
  assert.equal(c2.f({ id: '4f' }, two), '가은 도착 인사, 이음 창밖 구경');
});
