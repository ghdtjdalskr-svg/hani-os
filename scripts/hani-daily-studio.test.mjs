import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const src = read('hani-main.js');
const html = read('index.html');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const daily = cut('function homeDailyArt(', '// 하니 데일리 끝');
const studio = cut('const STUDIO_CHIBI=', '// 깔끔한 스튜디오 끝');

const run = (over = {}) => {
  const o = { exams: [], picks: [], todayCount: 0, busy: null, late: [], books: 0, movies: 0, exercise: [], totals: [null, null], ...over };
  const ctx = vm.createContext({
    console, n: v => Number(v) || 0, esc: s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`),
    nullableNum: v => v ?? null, state: { exercise: o.exercise }, window: { HaniProcrastination: { project: () => o.late } },
    homeTodayModel: () => ({ day: '2026-12-19', ddays: o.exams, picks: o.picks, todayCount: o.todayCount }),
    homeWeekModel: () => ({ mon: '2026-12-14' }), crossLinkModel: () => ({ books: o.books, movies: o.movies }),
    busyWeekModel: () => ({ exam: o.busy }), officialBrokerLatest: () => o.totals[0] === null ? null : { period: '2026-11', total: o.totals[0] },
    previousOfficialBroker: () => o.totals[1] === null ? null : { total: o.totals[1] }, investmentAmountKnown: r => !!r, brokerCalc: r => ({ total: r.total }),
  });
  vm.runInContext(`${daily};globalThis.model=homeDailyModel();globalThis.html=homeDailyMarkup(model)`, ctx);
  return ctx;
};

test('empty records show a calm front page without fake numbers', () => {
  const { model, html: h } = run();
  assert.equal(model.move, null);
  assert.equal(model.lead.go, 'diary');
  assert.doesNotMatch(h, /NaN|undefined|null|Infinity/);
  assert.equal((h.match(/<strong/g) || []).length, 0);
});

test('lead story picks exam, then the longest put-off task, then today', () => {
  const picks = [{ route: 'exercise', days: 9, title: '걸음' }];
  assert.equal(run({ busy: { name: '시험', k: 3 }, picks }).model.lead.go, 'certificate');
  assert.equal(run({ busy: { name: '기말', k: 0 }, exams: [{ label: '대학교', k: 0 }] }).model.lead.go, 'university');
  assert.equal(run({ picks, todayCount: 2 }).model.lead.go, 'exercise');
  assert.equal(run({ todayCount: 2 }).model.lead.go, 'tasks');
});

test('numbers come from the records', () => {
  const { model, html: h } = run({
    totals: [102, 100], exams: [{ label: '할 일 마감', k: 1 }, { label: '자격증', name: '시험', k: 21 }], books: 12, movies: 7,
    late: [{ id: 'a', level: 2 }, { id: 'b', level: 0 }, { id: 'release', level: 3 }],
    exercise: [{ date: '2026-12-13', steps: 5000 }, { date: '2026-12-14', steps: 9200 }, { date: '2026-12-19', steps: 800 }, { date: '2026-12-20', steps: 70 }],
  });
  assert.equal(model.steps, 10000);
  assert.equal(model.late, 1);
  for (const s of ['+2.0%', 'D-21', '10,000보', '1건', '영화 7편', '올해 12권째']) assert.ok(h.includes(s), s);
});

test('titles are escaped and every pane opens a real view', () => {
  const { html: h } = run({ picks: [{ route: 'tasks', days: 3, title: '<img onerror=x>' }] });
  assert.doesNotMatch(h, /<img onerror/);
  const go = [...h.matchAll(/data-daily-go="([^"]+)"/g)].map(m => m[1]);
  assert.equal(go.length, 6);
  for (const v of [...go, 'certificate', 'university', 'diary']) assert.ok(html.includes(`<section id="${v}"`), v);
});

test('the new screens store nothing and the dashboard keeps its own banner', () => {
  for (const code of [daily, studio]) assert.doesNotMatch(code, /localStorage|saveState|state\.\w+\s*=[^=]/);
  assert.match(studio, /view!=="home"/);
});

test('empty study notice is readable on dark finishes', () => {
  assert.match(read('hani-design-system.css'), /data-finish="midnight-black"\],\[data-finish="titanium-graphite"\]\) #app #study \.study-main-empty/);
});
