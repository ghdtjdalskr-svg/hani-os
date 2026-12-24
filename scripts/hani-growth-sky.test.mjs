import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = read('hani-insight.js'), css = read('hani-insight.css');
const source = js.slice(js.indexOf('/* 나의 별자리'));

function load() {
  const box = vm.createContext({ console });
  box.window = box;
  vm.runInContext(source, box);
  return box.HaniGrowth;
}
const G = load();
const project = (state, gold = [], year = '2026', today = '2026-12-25') => G.project(state, year, today, gold);

test('one star per recorded day, brighter when several kinds were recorded', () => {
  const v = project({
    exercise: [{ date: '2026-10-02', steps: 5000 }, { date: '2026-10-02', steps: 100 }, { date: '2026-10-03', steps: 0 }],
    body: [{ date: '2026-10-02', weight: 80 }, { date: '2026-11-01', weight: 0 }],
    diaries: [{ date: '2026-10-05', content: 'a' }, { date: '2026-10-06', content: '  ' }]
  });
  assert.equal(v.stars, 2);
  assert.equal(v.days.get('2026-10-02'), 2);
  assert.equal(v.months[9].stars, 2);
  assert.equal(v.months[9].kinds.move, 1);
  assert.equal(v.top, 9);
});

test('two books on one day count as two books but one star', () => {
  const book = id => ({ id, status: 'read', completedDate: '2026-03-04' });
  const v = project({ books: [book(1), book(2), { status: 'wish', completedDate: '2026-03-05' }] });
  assert.equal(v.stars, 1);
  assert.equal(v.months[2].kinds.book, 2);
});

test('other years, future days and broken dates are never counted', () => {
  const v = project({ exercise: ['2025-12-31', '2026-12-26', '2026-12-25', '', null, 'x'].map(date => ({ date, steps: 1 })) });
  assert.deepEqual([...v.days.keys()], ['2026-12-25']);
  assert.equal(project(null).stars, 0);
  assert.equal(project({ exercise: 'broken', books: [null] }).stars, 0);
});

test('timestamps use the Korean day', () => {
  const v = project({ learningQuizzes: [{ status: 'completed', completedAt: '2026-05-01T16:00:00Z' }] });
  assert.deepEqual([...v.days.keys()], ['2026-05-02']);
});

test('milestones become gold stars only in their own year, and titles are escaped', () => {
  const v = project({ exercise: [{ date: '2026-08-02', steps: 1 }] }, [
    { date: '2026-08-02', title: '<img src=x onerror=1>' }, { date: '2027-01-01', title: 'later' }, { date: '', title: 'none' }]);
  assert.equal(v.gold.length, 1);
  for (const narrow of [false, true]) {
    const html = G.markup(v, 7, narrow, { milestones: 1, badges: 0, stickers: null, stamps: 0 });
    assert.ok(!html.includes('<img src=x'));
    assert.equal((html.match(/class="hg-star"/g) || []).length, 1);
    assert.equal((html.match(/data-hg-month=/g) || []).length, 12);
    assert.ok(!/NaN|undefined/.test(html));
  }
});

test('an empty new year draws a sky without stars', () => {
  const html = G.markup(project({}, [], '2027', '2027-01-01'), 0, false, { milestones: 0, badges: 0, stickers: 0, stamps: 0 });
  assert.ok(html.includes('아직 별이 없어요'));
  assert.equal((html.match(/data-hg-month=/g) || []).length, 1);
  assert.ok(!html.includes('hg-now'));
});

test('read only, and a hidden archive stays hidden', () => {
  assert.ok(!/Storage|setItem|removeItem|commit\(|save\(|fetch\(|supabase/i.test(source));
  assert.ok(css.includes('.ms-archive:not([hidden]){display:grid'));
});

test('stamp count reads the attendance record and does not write', () => {
  let writes = 0;
  const box = vm.createContext({ console, localStorage: { getItem: () => JSON.stringify({ v: 1, days: ['2026-12-30', '2026-12-31', '2027-01-01'], restDays: ['2026-12-29'], unlocked: [], lastBonusDay: '' }), setItem: () => { writes++; } } });
  box.window = box;
  vm.runInContext(read('hani-attendance-core.js'), box);
  vm.runInContext(read('hani-main.js').match(/^function haniStampCount\(year\)\{.*\}\r?$/m)[0], box);
  assert.equal(box.haniStampCount('2026'), 2);
  assert.equal(box.haniStampCount('2027'), 1);
  assert.equal(box.haniStampCount('2025'), 0);
  assert.equal(writes, 0);
});
