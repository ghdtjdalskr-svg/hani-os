import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-toons.js', import.meta.url), 'utf8');
const row = (id, date) => ({ id, title: id, date, parts: [id], thumb: id });

async function load(iso, base, extra) {
  const now = Date.parse(iso);
  const root = { innerHTML: '', addEventListener() {} };
  class FixedDate extends Date { static now() { return now; } }
  const window = {};
  vm.runInNewContext(source, {
    window, Date: FixedDate,
    document: { querySelector: () => root },
    fetch: async url => {
      const items = url.includes('/content/') ? extra : base;
      return items ? { ok: true, json: async () => ({ v: 1, items }) } : { ok: false };
    }
  });
  await window.HaniToons.enter();
  return { ids: [...root.innerHTML.matchAll(/data-toon-open="([^"]+)"/g)].map(m => m[1]), latest: window.HaniToons.latestDate() };
}

const base = [row('c', '2026-11-28'), row('b', '2026-11-28'), row('a', '2026-11-13')];
const extra = [row('new-year', '2027-01-01')];

test('an episode stays hidden until its day in Korea', async () => {
  const before = await load('2026-12-31T14:59:59Z', base, extra);
  assert.deepEqual(before.ids, ['c', 'b', 'a']);
  assert.equal(before.latest, '2026-11-28');
});

test('it opens at midnight in Korea and comes first', async () => {
  const after = await load('2026-12-31T15:00:00Z', base, extra);
  assert.deepEqual(after.ids, ['new-year', 'c', 'b', 'a']);
  assert.equal(after.latest, '2027-01-01');
});

test('same-day order is kept and undated episodes stay visible at the end', async () => {
  const r = await load('2027-01-02T00:00:00Z', [row('x', null), ...base], extra);
  assert.deepEqual(r.ids, ['new-year', 'c', 'b', 'a', 'x']);
});

test('a missing content catalog still shows the built-in episodes', async () => {
  assert.deepEqual((await load('2027-01-02T00:00:00Z', base, null)).ids, ['c', 'b', 'a']);
});
