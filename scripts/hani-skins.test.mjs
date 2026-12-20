// node --test scripts/hani-skins.test.mjs · 2027 신제품 테마 「낮과 밤」
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const source = read('hani-skins.js');

function boot(now, saved = {}) {
  const store = new Map(Object.entries({hani_os_life_v23: 'sentinel', hani_os_signature_finish_v1: 'sakura-pink', ...saved})), writes = [], finishes = [];
  const dataset = {finish: 'sakura-pink'};
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [Date.parse(now)])); } static now() { return Date.parse(now); } getHours() { return new Date(this.getTime() + 9 * 36e5).getUTCHours(); } }
  const ctx = vm.createContext({
    Date: Clock, console, Set, Math, Object,
    document: {documentElement: {dataset}, getElementById: () => null, querySelector: () => null},
    localStorage: {getItem: k => store.get(k) ?? null, setItem: (k, v) => { writes.push([k, v]); store.set(k, v); }},
    applySignatureFinish: value => { finishes.push(value); dataset.finish = value; }
  });
  vm.runInContext(source, ctx);
  return {skins: ctx.HaniSkins, dataset, store, writes, finishes};
}

test('before launch: countdown in Korean days, locked, nothing written', () => {
  const h = boot('2026-12-20T23:59:00+09:00', {hani_os_skin_v1: 'stationery'});
  assert.equal(h.skins.phase(), 'teaser');
  assert.equal(h.skins.dday(), 12);
  assert.equal(h.skins.dday(Date.parse('2026-12-21T00:00:00+09:00')), 11);
  assert.equal(h.skins.dday(Date.parse('2026-12-31T23:59:59+09:00')), 1);
  assert.equal(h.skins.wear('stationery'), false);
  assert.equal(h.dataset.skin, undefined);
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

test('wearing writes only the theme name; reopening keeps it; taking it off restores the saved color', () => {
  const h = boot('2027-01-02T20:00:00+09:00');
  assert.equal(h.skins.wear('unknown'), false);
  assert.equal(h.skins.wear('daynight'), true);
  assert.equal(h.dataset.skin, 'nightbuilding');
  assert.equal(h.dataset.finish, 'midnight-black');
  assert.deepEqual(h.writes, [['hani_os_skin_v1', 'daynight']]);
  const again = boot('2027-01-03T09:00:00+09:00', {hani_os_skin_v1: 'daynight'});
  assert.equal(again.dataset.skin, 'stationery');
  assert.deepEqual(again.writes, []);
  again.skins.takeOff();
  assert.equal(again.dataset.skin, undefined);
  assert.equal(again.dataset.finish, 'sakura-pink');
  assert.deepEqual(again.writes, [['hani_os_skin_v1', '']]);
  for (const x of [h, again]) {
    assert.equal(x.store.get('hani_os_life_v23'), 'sentinel');
    assert.equal(x.store.get('hani_os_signature_finish_v1'), 'sakura-pink');
  }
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
  const main = read('hani-main.js'), html = read('index.html');
  assert.equal(main.split('HaniSkins?.release()').length - 1, 2);
  assert.equal(main.split('HaniSkins?.refresh()').length - 1, 1);
  assert.equal(main.split('HaniSkins?.ad(view)').length - 1, 1);
  assert.equal(html.split('./hani-skins.js').length - 1, 1);
  assert.equal(html.split('./hani-skins.css').length - 1, 1);
  assert.equal(source.split('localStorage.setItem').length - 1, 1);
  assert.ok(!/hani_os_life_v23|addEventListener|setInterval|googleapis/.test(source));
  for (const f of ['skins/screen-day-v1.webp', 'skins/screen-night-v1.webp', 'skins/jua-v1.woff2', 'skins/dohyeon-v1.woff2', 'ads/launch27-v1.webp', 'ads/launch27-teaser-v1.webp']) assert.ok(existsSync(new URL('../content/' + f, import.meta.url)), f);
});
