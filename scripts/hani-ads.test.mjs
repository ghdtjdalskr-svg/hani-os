import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const src = read('hani-main.js');
const html = read('index.html');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };

const ads = cut('const HANI_ADS=[', 'function renderHaniAd(');
const ctx = vm.createContext({});
vm.runInContext(`${ads};globalThis.ads=HANI_ADS;globalThis.slots=HANI_AD_SLOTS;globalThis.pick=haniAdFor`, ctx);

test('ads go to real views and never advertise the tab they sit on', () => {
  assert.equal(ctx.ads.length, 14);
  for (const ad of ctx.ads) assert.ok(html.includes(`<section id="${ad.go}"`), ad.go);
  for (const view of Object.keys(ctx.slots)) {
    assert.ok(html.includes(`<section id="${view}"`), view);
    for (let d = 0; d < 16; d++) assert.notEqual(ctx.pick(view, new Date(Date.UTC(2027, 0, 1 + d))).go, view);
  }
});

test('the ad changes at midnight in Korea', () => {
  const at = s => ctx.pick('home', new Date(s)).id;
  assert.equal(at('2027-01-03T15:00:00Z'), at('2027-01-04T14:59:00Z'));
  assert.notEqual(at('2027-01-04T14:59:00Z'), at('2027-01-04T15:00:00Z'));
});

test('focus screens and the lounge carry no ads', () => {
  for (const view of ['tasks', 'calendar', 'settings', 'deployment', 'board', 'intake', 'aura', 'dev']) assert.equal(view in ctx.slots, false, view);
});

test('ads store nothing', () => {
  assert.doesNotMatch(cut('const HANI_ADS=[', 'function renderHomeBusyWeek('), /localStorage|saveState|state\.\w+\s*=[^=]/);
});

test('an ad with a second line shows both lines over time', () => {
  for (const ad of ctx.ads.filter(a => a.alt)) {
    const seen = new Set();
    for (let d = 0; d < 60; d++) { const a = ctx.pick('wishlist', new Date(Date.UTC(2027, 0, 1 + d))); if (a.id === ad.id) seen.add(a.html); }
    assert.deepEqual([...seen].sort(), [ad.html, ad.alt].sort(), ad.id);
  }
});
