import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const load = file => { const box = {window: {}, console, Date}; vm.createContext(box); vm.runInContext(read(file), box); return box.window; };
const P = load('hani-procrastination-board.js').HaniProcrastination, I = load('hani-insight.js').HaniInsight, C = load('hani-campaign.js').HaniCampaign;
const now = '2026-12-23T12:00:00Z', ids = r => [...r.items].map(x => x.id);

test('복사기는 오늘 끝낸 기록만 먹는다 (한국 날짜)', () => {
  const s = {learningQuizzes: [{status: 'completed', completedAt: '2026-12-22T15:30:00Z'}, {status: 'completed', completedAt: '2026-12-22T14:00:00Z'}, {status: 'pending', completedAt: now}],
    learningWrongAnswers: [{reviewStatus: 'retry_completed', lastRetryAt: now}, {reviewStatus: 'review', lastRetryAt: now}, {reviewStatus: 'mastered', masteredAt: now, reviewedAt: '2026-12-01T00:00:00Z'}],
    spendReviews: [{reviews: [{date: '2026-12-23', score: 4}, {date: '2026-12-01', score: 2}]}], exercise: [{date: '2026-12-23', steps: 8000}, {date: '2026-12-22', strength: true}],
    tasks: [{done: true, updatedAt: now}], books: [{status: 'wish', completedDate: '2026-12-23'}]};
  const before = JSON.stringify(s), r = P.feed(s, now);
  assert.deepEqual(ids(r), ['quiz', 'wrong', 'spend', 'steps']);
  assert.equal(r.items[0].count, 1); assert.equal(r.items[1].count, 1);
  assert.equal(r.items[3].text, '8,000보'); assert.equal(r.stamps.length, 8);
  assert.equal(JSON.stringify(s), before, '기록을 바꾸지 않는다');
  assert.equal(P.feed(s, now).pages[0].title, r.pages[0].title, '새로고침해도 같은 종이');
});
test('재료마다 종이가 있고, 섞으면 섞은 종이가 먼저 나온다', () => {
  const all = {learningQuizzes: [{status: 'completed', completedAt: now}], learningWrongAnswers: [{reviewStatus: 'reviewed', reviewedAt: now}], spendReviews: [{reviews: [{date: '2026-12-23'}]}], studyCheckins: [{date: '2026-12-23'}], exercise: [{date: '2026-12-23', steps: 1, strength: true}], body: [{date: '2026-12-23', weight: 80}], books: [{status: 'read', completedDate: '2026-12-23'}], movies: [{status: 'watched', watchedDate: '2026-12-23'}], travelPlaces: [{type: '식당', visitDate: '2026-12-23'}], diaries: [{date: '2026-12-23', content: '비밀'}], morningRoutine: [{date: '2026-12-23', items: [{done: true}]}]};
  const r = P.feed(all, now); assert.equal(r.items.length, 12); assert.doesNotMatch(JSON.stringify(r), /비밀/);
  for (const x of r.items) assert.ok(r.pages.some(p => p.need.length === 1 && p.need[0] === x.id), x.id);
  assert.equal(r.pages[0].need.length, 2); assert.equal(new Set([...r.pages].map(p => p.title)).size, r.pages.length);
  for (const p of r.pages) { assert.ok(p.need.every(id => ids(r).includes(id))); assert.ok(p.title.length <= 20 && p.body.length <= 48 && p.say.length <= 32, p.title); }
});
test('빈 기록이나 깨진 기록에도 멈추지 않는다', () => {
  for (const s of [null, {}, {learningQuizzes: 'x', exercise: [null, 3], spendReviews: [{reviews: null}]}]) assert.equal(P.feed(s, now).pages.length, 0);
});

const day = '2026-12-23', book = (title, rating, d = '2026-11-01') => ({status: 'read', title, rating, completedDate: d}), film = (title, rating) => ({status: 'watched', title, rating, watchedDate: '2026-10-01'});
test('별점 재판: 정답은 늘 별이 더 많은 쪽이고, 동점과 별 없는 기록은 빠진다', () => {
  const books = [book('가', 5), book('나', 3), book('다', 4), book('라', 0), book('마', 4)], movies = [film('하나', 2), film('둘', 4.5), film('셋', 3)];
  const cases = I.courtCases({books, movies, day}); assert.ok(cases.length >= 3 && cases.length <= 5);
  for (const c of cases) { const [a, b] = c.sides; assert.notEqual(a.score, b.score); assert.equal(c.answer, a.score > b.score ? 0 : 1); assert.ok(a.name !== '라' && b.name !== '라'); }
  const keys = [...cases].map(c => [...c.sides].map(s => s.name).sort().join()); assert.equal(new Set(keys).size, keys.length, '같은 사건은 하루에 한 번');
  assert.equal(JSON.stringify(I.courtCases({books, movies, day})), JSON.stringify(cases), '같은 날엔 같은 사건');
});
test('별점 재판: 기록이 적으면 사건이 없고, 소비는 마지막 후기와 처음 별점을 함께 본다', () => {
  assert.equal(I.courtCases({day}).length, 0); assert.equal(I.courtCases({books: [book('가', 5)], day}).length, 0); assert.equal(I.courtCases({books: [book('가', 5), book('나', 5)], day}).length, 0);
  assert.equal(I.courtCases({books: [book('가', 5), book('나', 2, '2027-01-01')], day}).length, 0, '앞날 기록은 뺀다');
  const [c] = I.courtCases({spends: [{name: '의자', reviews: [{date: '2026-12-01', score: 2}, {date: '2026-10-01', score: 5}]}, {name: '컵', reviews: [{date: '2026-11-01', score: 4}]}], day});
  const late = I.courtCases({spends: [{name: '의자', reviews: [{date: '2026-12-01', score: 2}, {date: '2027-01-01', score: 5}]}, {name: '컵', reviews: [{date: '2026-11-01', score: 4}]}], day}); assert.equal(late[0].sides[late[0].answer].name, '컵', '앞날 후기만 빼고 지난 후기는 살린다');
  assert.equal(c.sides[c.answer].name, '컵'); assert.equal(c.sides[1 - c.answer].first, 5);
});
test('새해 첫 주에 지난해 운동은 점수가 되지 않는다', () => {
  const run = exercise => C.analyseHealth({morning: [], exercise, entries: [], asOf: '2027-01-02', year: '2027'});
  assert.equal(run([{date: '2026-12-30', strength: true}, {date: '2026-12-31', strength: true}]).xp, 0);
  assert.equal(run([{date: '2026-12-31', strength: true}, {date: '2027-01-01', strength: true}]).xp, 0);
  assert.equal(run([{date: '2027-01-01', strength: true}, {date: '2027-01-02', strength: true}]).xp, 3);
});
test('사무실 장난감은 저장도 통신도 하지 않는다', () => {
  const js = read('hani-office-live.js'), a = js.indexOf('  // 12/23: two toys on 4F.'), block = js.slice(a, js.indexOf('  // Annual KST windows are read-only', a));
  assert.ok(a > 0 && block.length > 1000); assert.doesNotMatch(block, /localStorage|sessionStorage|commit\(|fetch\(|setInterval|setTimeout|Observer/);
});
