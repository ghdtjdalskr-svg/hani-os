// S10 갓생 칭호 배지 (12/5): read-only badges from existing records, shown above the milestone archive. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = read('hani-life-badges.js'), html = read('index.html'), main = read('hani-main.js'), css = read('hani-design-system.css');
const api = (() => { const c = {window: {}}; vm.createContext(c); vm.runInContext(src, c); return c.window.HaniLifeBadges; })();
const plain = v => JSON.parse(JSON.stringify(v));
const NOW = Date.parse('2026-12-05T12:00:00+09:00');

test('module is read-only: no storage, save, timers, observers or network', () => {
  assert.doesNotMatch(src, /localStorage|sessionStorage|\bsave\(|setTimeout|setInterval|requestAnimationFrame|Observer|fetch\(|XMLHttpRequest|supabase|innerHTML/);
  assert.match(src, /^\/\* S10 /);
  const state = {exercise: [{date: '2026-12-01', steps: 12000}], books: [{status: 'read', rating: 5}], tasks: [{done: true}]};
  const before = JSON.stringify(state); api.project(state, NOW); assert.equal(JSON.stringify(state), before, 'input untouched');
});

test('catalog: seven families with the agreed thresholds, every line polite and short', () => {
  const view = api.project({}, NOW);
  assert.deepEqual(plain(view.families.map(f => [f.id, f.owner, f.unit, f.tiers.map(t => t.need)])), [
    ['walk', 'naeun', '일', [1, 10, 30, 100, 365]], ['books', 'minji', '권', [1, 5, 10, 30, 50]], ['critic', 'minji', '권', [1, 5, 15]],
    ['movies', 'minji', '편', [1, 10, 30, 100]], ['quiz', 'hina', '개', [1, 10, 30, 100]], ['campus', 'hina', '학기', [1, 2, 4, 8]], ['tasks', 'gaeun', '개', [10, 50, 100, 300]]
  ]);
  assert.equal(view.max, 30); assert.equal(view.total, 0);
  const lines = [...view.families.flatMap(f => [f.cheer, ...f.tiers.map(t => t.line)]), view.clean.on, view.clean.off];
  for (const line of lines) { assert.match(line, /회장님/); assert.ok(line.length >= 12 && line.length <= 30, line); assert.doesNotMatch(line, /\d/); }
  for (const f of view.families) assert.equal(new Set(f.tiers.map(t => t.title)).size, f.tiers.length, f.id + ' titles unique');
});

test('counts: steps summed per day, only finished books/movies/quizzes/tasks, critic needs 4.5+', () => {
  const c = api.counts({
    exercise: [{date: '2026-12-01', steps: 6000}, {date: '2026-12-01', steps: 5000}, {date: '2026-12-02', steps: 9999}, {date: '2026-12-03', steps: 'x'}, {date: 'bad', steps: 20000}, {date: '2026-12-04', steps: 10000}],
    books: [{status: 'read', rating: 4.5}, {status: 'read', rating: '5'}, {status: 'read', rating: 4.4}, {status: 'wish', rating: 5}],
    movies: [{status: 'watched'}, {status: 'wish'}],
    learningQuizzes: [{status: 'completed'}, {status: 'pending'}],
    tasks: [{done: true}, {done: true}, {done: false, due: '2026-12-04'}, {done: false, due: '2026-12-05'}]
  }, NOW);
  assert.deepEqual(plain(c), {walk: 2, books: 3, critic: 2, movies: 1, quiz: 1, tasks: 2, campus: 0, overdue: 1, clean: false});
  assert.equal(api.counts({tasks: [{done: false, due: '2026-12-05'}]}, NOW).clean, true, 'due today is not overdue');
  assert.equal(api.counts({tasks: []}, NOW).clean, false, 'no tasks, no badge');
  assert.equal(api.counts(null, NOW).walk, 0);
  // KST day: 12/5 00:30 KST is still 12/4 in UTC, the 12/4 task is overdue already.
  assert.equal(api.counts({tasks: [{done: false, due: '2026-12-04'}]}, Date.parse('2026-12-05T00:30:00+09:00')).overdue, 1);
});

test('detail: earned badge says its line + distance to the next; locked says cheer first, then waiting line', () => {
  const state = {exercise: [...Array(12)].map((_, i) => ({date: `2026-11-${String(i + 1).padStart(2, '0')}`, steps: 10500}))};
  const view = api.project(state, NOW);
  const walk = view.families[0];
  assert.equal(walk.earned, 2); assert.equal(walk.left, 18);
  const d1 = api.detail(view, 'walk:1');
  assert.equal(d1.earned, true); assert.equal(d1.line, walk.tiers[1].line); assert.equal(d1.note, `지금 12일 · 다음 「${walk.tiers[2].title}」까지 18일 남았어요`);
  const d2 = api.detail(view, 'walk:4');
  assert.equal(d2.earned, false); assert.equal(d2.line, `회장님, 「${walk.tiers[4].title}」 배지가 기다리고 있어요!`); assert.match(d2.note, /353일 남았어요$/);
  const q = api.detail(view, 'quiz:0'); assert.equal(q.line, view.families[4].cheer);
  assert.equal(api.detail(view, 'nope:9'), null);
  const top = api.project({learningQuizzes: [...Array(100)].map(() => ({status: 'completed'}))}, NOW);
  assert.match(api.detail(top, 'quiz:3').note, /공부 최고 칭호예요!$/);
});

test('wiring: one hidden slot in the milestone archive, one render call on view open, script loaded after milestones, CSS present', () => {
  assert.equal(html.split('data-life-badges').length - 1, 1);
  assert.match(html, /<section class="lb-shelf" data-life-badges hidden aria-label="갓생 칭호 배지"><\/section>\r?\n\s*<div class="ms-tiers"/);
  assert.match(html, /<script src="\.\/hani-milestones\.js\?v=[\d.]+"><\/script>\r?\n<script src="\.\/hani-life-badges\.js\?v=[\d.]+"><\/script>/);
  assert.equal(main.split('HaniLifeBadges').length - 1, 1);
  assert.match(main, /if\(id==="milestones"\)\{window\.HaniMilestones\?\.enter\(\);window\.HaniLifeBadges\?\.render\(state\)\}/);
  for (const sel of ['.lb-shelf {', '.lb-shelf[hidden] { display:none; }', '.lb-badge.is-on {', '.lb-detail[hidden] { display:none; }']) assert.ok(css.includes(sel), sel);
  assert.equal(src.split("root.addEventListener('click'").length - 1, 1, 'one delegated listener, attached on first build only');
});

test('campus: semesters whose credit-weighted GPA (graded courses only) is 4.0+, same rule as the 대학교 tab', () => {
  const sem = (...courses) => ({courses: courses.map(([credits, gradePoint]) => ({credits, gradePoint}))});
  const c = api.counts({campusSemesters: [
    sem([3, 4.5], [3, 4], [3, 4]),
    sem([3, 4], [3, 3.5]),
    sem([3, 4.5], [3, null]),
    sem([3, null]),
    sem(),
    {courses: 'x'}, null
  ]}, NOW);
  assert.equal(c.campus, 2);
  const view = api.project({campusSemesters: [sem([3, 4.5])]}, NOW), campus = view.families.find(f => f.id === 'campus');
  assert.equal(campus.earned, 1); assert.equal(campus.top.title, '화려한 대학생활의 서막');
  assert.equal(api.detail(view, 'campus:0').note, '지금 1학기 · 다음 「두 학기 연속 우등생」까지 1학기 남았어요');
});
