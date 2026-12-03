// 12/3 회장님 office decisions: only 식빵 follows among animals, mascots keep to their department hall strip,
// passing props are off, mascots and the after-school visitor may visit the 5F kids·pet lounge, and the
// 100ms clock reads visibility once per tick. Source-level guards plus a deterministic schedule check.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const src = fs.readFileSync(path.join(root, 'hani-office-live.js'), 'utf8');
const slice = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };

test('among the animals only 식빵 follows; kids keep their weekend / after-school rule', () => {
  assert.match(src, /const follows=person=>person\.id==='companion-sikppang'\?!!staff\?\.manualChairman:person\.kid\?weekend\|\|person\.id===visitor:false;/);
  assert.doesNotMatch(src, /atlasRow===weekday-1/);
});

test('department mascots use their own hall strip on their own floor', () => {
  const homes = slice('const companionHome=Object.freeze({', '  const companionStopCache');
  const rows = [...homes.matchAll(/'(companion-[a-z]+)':Object\.freeze\(\{floor:'(\w+)',zone:Object\.freeze\(\[([\d.,]+)\]\)\}\)/g)].map(m => [m[1], m[2], m[3].split(',').map(Number)]);
  assert.deepEqual(rows.map(r => r[0]).sort(), ['companion-chick', 'companion-fox', 'companion-frog', 'companion-otter', 'companion-penguin', 'companion-sikppang']);
  const floor = Object.fromEntries(rows.map(r => [r[0], r[1]]));
  assert.deepEqual(floor, {'companion-frog': '4f', 'companion-penguin': '3f', 'companion-otter': '2f', 'companion-chick': '2f', 'companion-fox': '2f', 'companion-sikppang': '4f'});
  for (const [id, , [x0, y0, x1, y1]] of rows) assert.ok(x0 >= 45 && x1 <= 58 && y0 < y1, id + ' zone stays in the central hall');
  const twoF = rows.filter(r => r[1] === '2f').map(r => r[2]).sort((a, b) => a[1] - b[1]);
  for (let i = 1; i < twoF.length; i++) assert.ok(twoF[i][1] >= twoF[i - 1][3], '2F strips do not overlap');
  assert.match(src, /floor=companionHome\[person\.id\]\.floor;/);
  assert.match(src, /const stops=companionStops\(person\.id\)\.filter\(a=>residentSafe\(floor,\[a\.x,a\.y\],a\.visual\)\);/);
});

test('passing props are off while staff acts remain', () => {
  assert.match(src, /const special=\[\];/);
  assert.match(src, /const solo=rows\(table\.solo,/);
});

test('lounge visits: weekend pairs kept, one weekday-evening mascot per hour, one after-school play, display only', () => {
  const fn = slice('  function creativePetState(', '  const companionHeld=new Map();');
  assert.match(fn, /seconds<32400\|\|seconds>=68400/);
  assert.match(fn, /seconds<64800\|\|seconds>=75600/);
  assert.match(fn, /target='lounge_kids_play_a';start=67200\+residentSeed\(day\+'\|kids-lounge'\)%6000;stay=900;/);
  assert.doesNotMatch(fn, /localStorage|sessionStorage|setTimeout|setInterval|addEventListener/);
  assert.match(src, /if\(child&&!child\.creative\)\{/);
  const seed = v => { let n = 2166136261; for (const ch of v) n = Math.imul(n ^ ch.charCodeAt(0), 16777619); return n >>> 0; };
  for (const day of ['2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09']) {
    const start = 67200 + seed(day + '|kids-lounge') % 6000;
    assert.ok(start >= 67200 && start + 900 + 120 < 79200, day + ' play fits inside the 18-22 after-school window');
  }
});

test('the 100ms clock memoizes visibility per tick and labels refit only on changed inputs', () => {
  assert.match(src, /visibleMemo=\{value:viewVisible\(\)\};try\{/);
  assert.match(src, /\}finally\{visibleMemo=null\}/);
  assert.match(src, /function viewVisible\(\)\{if\(visibleMemo\)return visibleMemo\.value;/);
  assert.match(src, /const signature=labelInputs\(\);if\(force!==true&&signature===labelSignature\)return;/);
  assert.match(src, /new ResizeObserver\(\(\)=>\{fitStatusLabels\(true\);fitBubble\(\)\}\)/);
  assert.doesNotMatch(src, /loadSprite\(actor,fitStatusLabels\)/);
});
