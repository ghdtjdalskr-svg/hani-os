import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const src = read('hani-main.js');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const exists = p => fs.existsSync(new URL(`../${p.replace('./', '')}`, import.meta.url));

const ctx = vm.createContext({ document: { documentElement: { dataset: { season: 'winter' } } } });
vm.runInContext(`${cut('const SEASON_ART_PATH=', '// Quarterly collections')};${cut('const SEASON_HOLIDAYS=', 'function renderSeasonColorMatch(')};
globalThis.art=SEASON_COLLECTION_ARTWORK;globalThis.holidays=SEASON_HOLIDAYS;globalThis.holiday=seasonHoliday;globalThis.now=seasonArtworkNow`, ctx);

test('the four season names stay the same and their 2027 pictures exist', () => {
  assert.deepEqual(Object.keys(ctx.art), ['spring', 'summer', 'autumn', 'winter']);
  for (const scene of [...Object.values(ctx.art), ...ctx.holidays]) assert.ok(exists(scene.src), scene.src);
});

test('holidays start and end at midnight in Korea', () => {
  const on = s => ctx.holiday(new Date(s))?.id || '';
  assert.equal(on('2026-12-22T23:59:59+09:00'), '');
  assert.equal(on('2026-12-23T00:00:00+09:00'), 'christmas');
  assert.equal(on('2026-12-26T23:59:59+09:00'), 'christmas');
  assert.equal(on('2026-12-27T00:00:00+09:00'), '');
  assert.equal(on('2027-02-05T00:00:00+09:00'), 'seollal');
  assert.equal(on('2027-02-09T23:59:59+09:00'), 'seollal');
  assert.equal(on('2027-02-10T00:00:00+09:00'), '');
  assert.equal(on('2027-12-25T12:00:00+09:00'), '');
});

test('a holiday changes the picture only, never the chosen season', () => {
  const block = cut('const SEASON_HOLIDAYS=', 'function applySeasonTheme(');
  assert.doesNotMatch(block, /localStorage|dataset\.season\s*=[^=]|saveState/);
  assert.ok(ctx.now('winter').src);
  assert.equal(ctx.document.documentElement.dataset.season, 'winter');
});

test('every ad picture exists', () => {
  const c = vm.createContext({});
  vm.runInContext(`${cut('const HANI_ADS=[', 'const HANI_AD_SLOTS=')};globalThis.ads=HANI_ADS`, c);
  assert.ok(c.ads.length >= 14); // hani-ads.test.mjs owns the exact count
  assert.equal(new Set(c.ads.map(a => a.id)).size, c.ads.length);
  for (const a of c.ads) {
    assert.ok(exists(`content/ads/${a.id}-v1.webp`), a.id);
    assert.ok(exists(a.who.includes('/') ? `content/worlds/${a.who}.webp` : `content/ads/chibi-${a.who}-v1.webp`), a.who);
  }
});
