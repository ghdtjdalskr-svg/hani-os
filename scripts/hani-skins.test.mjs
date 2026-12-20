// node --test scripts/hani-skins.test.mjs · 2027 신제품 테마 「낮과 밤」
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const source = read('hani-skins.js');

const KEY = 'hani_os_signature_finish_v1';
const main = read('hani-main.js');
const owner = main.match(/function applySignatureFinish\([^]*?\n\}/)[0];

// 실제 앱의 디자인 선택 함수와 신제품 파일을 함께 돌려요.
function boot(now, finish = 'sakura-pink') {
  const store = new Map([['hani_os_life_v23', 'sentinel'], [KEY, finish]]), writes = [], dataset = {};
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [Date.parse(now)])); } static now() { return Date.parse(now); } getHours() { return new Date(this.getTime() + 9 * 36e5).getUTCHours(); } }
  const ctx = vm.createContext({
    Date: Clock, console, Set, Math, Object, $: () => null, updateFinishScope() {}, syncSeasonCollection() {},
    document: {documentElement: {dataset}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => []},
    localStorage: {getItem: k => store.get(k) ?? null, setItem: (k, v) => { writes.push([k, v]); store.set(k, v); }}
  });
  vm.runInContext(source + '\n' + owner + `\napplySignatureFinish(localStorage.getItem('${KEY}'));`, ctx);
  return {skins: ctx.HaniSkins, apply: ctx.applySignatureFinish, dataset, store, writes};
}
test('before launch: countdown in Korean days, locked, nothing written', () => {
  const h = boot('2026-12-20T23:59:00+09:00', 'stationery');
  assert.equal(h.skins.phase(), 'teaser');
  assert.equal(h.skins.dday(), 12);
  assert.equal(h.skins.dday(Date.parse('2026-12-21T00:00:00+09:00')), 11);
  assert.equal(h.skins.dday(Date.parse('2026-12-31T23:59:59+09:00')), 1);
  assert.equal(h.skins.wear('stationery'), false);
  assert.equal(h.dataset.skin, undefined);
  assert.equal(h.dataset.finish, 'porcelain-cream');
  assert.deepEqual(h.writes, []);
});

test('launch opens at midnight KST and the campaign ends after two weeks', () => {
  const {skins} = boot('2027-01-01T00:00:00+09:00');
  assert.equal(skins.phase(), 'launch');
  assert.equal(skins.phase(Date.parse('2026-12-31T23:59:59+09:00')), 'teaser');
  assert.equal(skins.phase(Date.parse('2027-01-15T23:59:59+09:00')), 'launch');
  assert.equal(skins.phase(Date.parse('2027-01-16T00:00:00+09:00')), 'after');
  assert.equal(skins.ad('travel', Date.parse('2027-02-01T00:00:00+09:00')), null);
});

test('day and night choice follows the clock', () => {
  const {skins} = boot('2027-01-01T10:00:00+09:00');
  assert.deepEqual([6, 7, 17, 18, 23].map(h => skins.resolve('daynight', h)), ['nightbuilding', 'stationery', 'stationery', 'nightbuilding', 'nightbuilding']);
  assert.equal(skins.resolve('constructor'), '');
});

test('wearing uses the one existing design preference; reopening keeps it; taking it off restores the color', () => {
  const h = boot('2027-01-02T20:00:00+09:00');
  assert.equal(h.skins.wear('unknown'), false);
  assert.deepEqual(h.writes, []);
  assert.equal(h.skins.wear('daynight'), true);
  assert.deepEqual([h.dataset.skin, h.dataset.finish], ['nightbuilding', 'midnight-black']);
  assert.deepEqual(h.writes, [[KEY, 'daynight']]);
  h.skins.takeOff();
  assert.deepEqual([h.dataset.skin, h.dataset.finish], [undefined, 'sakura-pink']);
  assert.deepEqual(h.writes.at(-1), [KEY, 'sakura-pink']);
  const again = boot('2027-01-03T09:00:00+09:00', 'daynight');
  assert.deepEqual([again.dataset.skin, again.dataset.finish], ['stationery', 'porcelain-cream']);
  assert.deepEqual(again.writes, []);
  again.apply('alpine-blue', true);
  assert.deepEqual([again.dataset.skin, again.dataset.finish], [undefined, 'alpine-blue']);
  for (const x of [h, again]) assert.equal(x.store.get('hani_os_life_v23'), 'sentinel');
});

test('the six existing designs behave exactly as before, and unknown values still fall back to cream', () => {
  const h = boot('2027-01-02T20:00:00+09:00');
  for (const id of ['porcelain-cream', 'pure-white', 'titanium-graphite', 'midnight-black', 'sakura-pink', 'alpine-blue']) { h.apply(id); assert.deepEqual([h.dataset.skin, h.dataset.finish], [undefined, id]); }
  h.apply('constructor');
  assert.equal(h.dataset.finish, 'porcelain-cream');
  assert.deepEqual(h.writes, []);
});
test('launch ad rotates through tabs and hides the product until launch', () => {
  const {skins} = boot('2026-12-22T10:00:00+09:00');
  const tabs = ['investment', 'asset', 'ledger', 'diet', 'exercise', 'reading', 'study', 'travel', 'movie', 'diary'];
  for (const day of ['2026-12-21', '2026-12-22', '2026-12-23']) {
    const shown = tabs.map(t => skins.ad(t, Date.parse(day + 'T12:00:00+09:00'))).filter(Boolean);
    assert.ok(shown.length > 0 && shown.length < tabs.length, day);
    for (const ad of shown) { assert.equal(ad.id, 'launch27-teaser'); assert.equal(ad.go, 'aura'); }
  }
});

test('app is wired once and every art and font file is present', () => {
  const html = read('index.html');
  assert.equal(main.split('HaniSkins?.dress(finish)').length - 1, 1);
  assert.equal(main.split('HaniSkins?.refresh()').length - 1, 1);
  assert.equal(main.split('HaniSkins?.ad(view)').length - 1, 1);
  assert.equal(html.split('./hani-skins.js').length - 1, 1);
  assert.equal(html.split('./hani-skins.css').length - 1, 1);
  assert.ok(html.indexOf('./hani-skins.js') < html.indexOf('./hani-main.js'));
  assert.ok(!/localStorage|hani_os_life_v23|addEventListener|setInterval|googleapis/.test(source));
  for (const f of ['jua', 'dohyeon']) assert.ok(existsSync(new URL('../assets/fonts/' + f + '-v1.woff2', import.meta.url)), f);
  for (const f of ['skins/screen-day-v1.webp', 'skins/screen-night-v1.webp', 'ads/launch27-v1.webp', 'ads/launch27-teaser-v1.webp']) assert.ok(existsSync(new URL('../content/' + f, import.meta.url)), f);
});

test('the lineup offers six looks plus automatic day and night, all locked until launch', () => {
  const locked = boot('2026-12-31T23:59:00+09:00');
  const open = boot('2027-01-01T00:00:00+09:00');
  const bases = {stationery: 'porcelain-cream', nightbuilding: 'midnight-black', arcade: 'midnight-black', poster: 'midnight-black', glass: 'porcelain-cream', bignumber: 'pure-white'};
  for (const [id, base] of Object.entries(bases)) {
    assert.equal(locked.skins.wear(id), false, id);
    assert.equal(open.skins.wear(id), true, id);
    assert.deepEqual([open.dataset.skin, open.dataset.finish], [id, base]);
    assert.deepEqual(open.writes.at(-1), [KEY, id]);
    assert.ok(read('hani-skins.css').includes(`:root[data-skin="${id}"][data-skin][data-finish]{`), id);
  }
  open.skins.takeOff();
  assert.deepEqual([open.dataset.skin, open.dataset.finish], [undefined, 'sakura-pink']);
  for (const id of ['arcade', 'poster', 'glass', 'bignumber']) assert.ok(existsSync(new URL(`../content/skins/screen-${id}-v1.webp`, import.meta.url)), id);
});
