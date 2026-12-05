// Office smooth walk 2 + idea ① "now on this floor" line (12/4). Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = read('hani-office-live.js');
const css = read('hani-office-live.css');
const between = (a, b) => { const i = js.indexOf(a), j = js.indexOf(b, i); assert.ok(i > 0 && j > i, 'block ' + a); return js.slice(i, j); };

test('walking blend is .15s while walking only, reduced motion still has no transition', () => {
  assert.match(css, /Smooth walk 2 \(12\/4\)[^*]*\*\/\s*\.hani-office-live:not\(\[data-paused="true"\]\) \.hani-office-actor\[data-walking="true"\]\{transition:opacity \.3s,left \.15s linear,top \.15s linear\}/);
  assert.doesNotMatch(css, /left \.1s linear,top \.1s linear/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.hani-office-live \.hani-office-actor\[data-walking="true"\]\{transition:none\}\}/);
});

test('residentSafe memo: same answers as the plain check, bounded, dropped when the floor registry changes', () => {
  const block = between('  function someOf2(', '  function residentSafeCheck(');
  assert.doesNotMatch(block, /localStorage|sessionStorage|setTimeout|setInterval|fetch\(/);
  const c = { calls: 0, floorRegistry: { id: 1 } };
  vm.createContext(c);
  vm.runInContext(block + '\nfunction residentSafeCheck(f,p,v,pet){calls++;return (p[0]+v[1]+(pet?1:0))%3!==0}\nglobalThis.api={residentSafe,someOf2};', c);
  const pts = [];
  for (let i = 0; i < 60; i++) pts.push(['2f', [i * 7 % 13, i % 5], [i % 9, i * 3 % 11], i % 2 === 0]);
  const expect = pts.map(([f, p, v, pet]) => (p[0] + v[1] + (pet ? 1 : 0)) % 3 !== 0);
  assert.deepEqual(pts.map(a => c.api.residentSafe(...a)), expect);
  const first = c.calls;
  assert.deepEqual(pts.map(a => c.api.residentSafe(...a)), expect, 'second pass same answers');
  assert.equal(c.calls, first, 'second pass served from memory');
  assert.equal(c.api.residentSafe('2f', null, [1, 1]), false);
  c.floorRegistry = { id: 2 };
  c.api.residentSafe(...pts[0]);
  assert.equal(c.calls, first + 1, 'new registry recomputes');
  assert.match(block, /residentSafeMemo\.size>=20000\)residentSafeMemo\.clear\(\)/);
  assert.equal(c.api.someOf2([1], [2], x => x === 2), true);
  assert.equal(c.api.someOf2([1], [2], x => x === 3), false);
});

test('occupancy predicates no longer build a concat array per sampled point', () => {
  assert.doesNotMatch(js, /people\.concat\(states\)\.some\(/);
  assert.equal((js.match(/someOf2\(people,states,/g) || []).length, 2);
});

test('now line: one persistent slot in the caption, refreshed only in updateBuilding before label fitting', () => {
  assert.match(js, /const nowLine=document\.createElement\('small'\);nowLine\.className='hani-building-now-line';nowLine\.hidden=true;caption\.append\(floorLabel,overflowChip,nowLine,presenceNote\);/);
  assert.equal((js.match(/nowLine\.textContent=/g) || []).length, 1);
  assert.match(js, /updateAtmosphere\(now\);\r?\n    \{const text=selected\?'':'지금 · '\+floorNowText\(floor,entries\);if\(nowLine\.textContent!==text\)nowLine\.textContent=text;nowLine\.hidden=!text\}\r?\n    fitStatusLabels\(\);fitBubble\(\);updateGroupSceneBubble\(\);/);
  assert.match(css, /\.hani-building-now-line\{[^}]*color:inherit[^}]*\}\s*\.hani-building-now-line\[hidden\]\{display:none\}/);
});

function nowText(people, floorId = '2f', lines = {}) {
  const block = between('  const nowGeneric=', '  function updateBuilding(');
  assert.doesNotMatch(block, /localStorage|sessionStorage|setTimeout|setInterval|Math\.random|seongmin'\)\.dataset/);
  const actors = new Map(people.map(p => [p.id, { dataset: { name: p.name, line: lines[p.id] ?? p.line ?? '', status: 'work' }, officeTravel: null }]));
  const c = { actors, HaniBuildingScene: { labels: { short: s => s } } };
  vm.createContext(c);
  vm.runInContext(block + '\nglobalThis.f=floorNowText;', c);
  return c.f({ id: floorId }, people);
}

test('now line wording: guests first, same doing grouped, plain work and generic states left out', () => {
  assert.equal(nowText([]), '조용한 시간이에요');
  assert.equal(nowText([{ id: 'a', name: '가', home: '2f', plain: true, line: '근무 중' }, { id: 'b', name: '나', home: '2f', plain: true, line: '근무 중' }]), '모두 자리에서 일하는 중');
  assert.equal(nowText([{ id: 'a', name: '가', home: '2f', plain: true, line: '근무 중' }]), '가 혼자 집중하는 중');
  const t = nowText([
    { id: 'c', name: '다', home: '2f', plain: false, line: '수다 나누기' },
    { id: 'b', name: '나', home: '2f', plain: false, line: '수다 나누기' },
    { id: 'g', name: '손', home: '4f', plain: true, line: '휴식 중' },
    { id: 'd', name: '라', home: '2f', plain: false, line: '휴식 중' },
    { id: 'e', name: '마', home: '2f', plain: false, line: '퀴즈 풀기' }
  ]);
  assert.equal(t, '손 놀러 옴, 나·다 수다 나누기 외 1명');
  assert.equal(nowText([{ id: 'w', name: '걷', home: '2f', plain: true, walking: true, line: '퀴즈 풀기' }, { id: 'v', name: '뛰', home: '4f', plain: true, walking: true }]), '뛰·걷 이동 중', 'walkers are shown moving, guests first');
  assert.equal(nowText([{ id: 'seongmin', name: '회장', home: '2f', plain: false, line: '산책' }, { id: 'pet-cat', name: '냥', plain: false, line: '낮잠' }]), '조용한 시간이에요', 'chairman and residents are not summarised');
});
