import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-insight.js', import.meta.url), 'utf8');
const box = {window:{}}; vm.createContext(box); vm.runInContext(source, box);
const I = box.window.HaniInsight, asOf = '2026-12-20', BAD = /NaN|undefined|Infinity|null/;
const day = back => new Date(Date.parse(asOf + 'T00:00:00Z') - back * 86400000).toISOString().slice(0, 10), dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
const study = (backs, min = 30, subject = '가') => backs.map(b => ({date:day(b), minutes:typeof min === 'function' ? min(day(b)) : min, subject}));
const range = (a, b) => Array.from({length:b - a + 1}, (_, i) => a + i);
const quiz = (back, correct, subject = '가') => ({date:day(back), total:10, correct, subject});
const book = (back, extra = {}) => ({status:'read', completedDate:day(back), title:'책' + back, topic:'소설', ...extra});

test('공부는 안 한 날을 0분으로 세고, 2주가 안 되면 평소를 말하지 않는다', () => {
  const r = I.analyseStudy({checkins:[...study([0, 1, 2], 60), ...study([8, 15, 22, 34], 30)], asOf});
  assert.deepEqual([r.recent.now, r.recent.past, r.recent.weeks], [180, 30, 4]); assert.equal(r.streak, 3); assert.match(I.studySheet(r), /3일째 이어서/);
  assert.equal(I.analyseStudy({checkins:study([0, 5]), asOf}).recent.need, 8);
});
test('오늘 아직 안 했어도 어제까지 이은 날은 끊지 않는다', () => {
  assert.equal(I.analyseStudy({checkins:study([1, 2, 3]), asOf}).streak, 3); assert.equal(I.analyseStudy({checkins:study([2, 3]), asOf}).streak, 0);
});
test('잘되는 요일은 여러 번 되풀이되고 차이가 클 때만 말한다', () => {
  assert.equal(I.analyseStudy({checkins:study(range(0, 55), d => dow(d) === 6 ? 120 : 20), asOf}).week.best.name, '토');
  assert.equal(I.analyseStudy({checkins:study(range(0, 55), 30), asOf}).week.clear, false);
  assert.equal(I.analyseStudy({checkins:study(range(0, 55), d => d === day(3) ? 5000 : 10), asOf}).week.days.length, 7);
});
test('퀴즈는 같은 과목끼리만, 네 번부터 견준다', () => {
  const r = I.analyseStudy({checkins:[], quizzes:[quiz(9, 10, '나'), quiz(8, 5), quiz(6, 5), quiz(4, 8), quiz(2, 8)], asOf}).quiz; assert.equal(r.name, '가'); assert.equal(Math.round(r.diff), 30);
  assert.equal(I.analyseStudy({checkins:[], quizzes:[quiz(3, 5), quiz(2, 5), quiz(1, 5)], asOf}).quiz.need, 1);
  assert.equal(I.analyseStudy({checkins:[], quizzes:[quiz(3, NaN), quiz(2, 12)], asOf}).quiz.have, 0);
});
test('올해 예상은 최근 반년 속도로 남은 날을 더한다', () => {
  const r = I.analyseReading({books:range(0, 17).map(i => book(i * 10)), goal:30, asOf}).pace;
  assert.equal(r.soFar, 18); assert.equal(r.left, 11); assert.equal(r.end, 19); assert.equal(Math.round(r.every), 10);
  assert.equal(I.analyseReading({books:[book(1), book(2)], goal:30, asOf}).pace.need, 1);
});
test('기록을 막 시작했으면 시작한 날부터 속도를 재고, 미래 완독일과 날짜 없는 책은 뺀다', () => {
  const r = I.analyseReading({books:[book(40), book(20), book(0), book(-5), {status:'read', title:'날짜 없음'}], goal:30, asOf}); assert.equal(r.count, 3); assert.equal(Math.round(r.pace.every), 14);
});
test('장르 별점은 두 권 이상, 차이가 있을 때만 말한다', () => {
  const b = (topic, rating, i) => book(i, {topic, rating});
  assert.equal(I.analyseReading({books:[b('소설', 5, 1), b('소설', 4.8, 2), b('교양', 3, 3), b('교양', 3.2, 4), b('역사', 5, 5)], goal:30, asOf}).taste.kind.name, '소설');
  assert.equal(I.analyseReading({books:[b('소설', 4, 1), b('소설', 4, 2), b('교양', 4, 3), b('교양', 4.1, 4), b('역사', 5, 5)], goal:30, asOf}).taste.kind, null);
});
test('기다리는 책은 가장 오래된 것을 찾는다', () => {
  const r = I.analyseReading({books:[{status:'wish', title:'오래', createdAt:day(100) + 'T03:00:00Z'}, {status:'wish', title:'최근', createdAt:day(3) + 'T03:00:00Z'}], goal:30, asOf}); assert.equal(r.oldest.title, '오래'); assert.equal(r.oldest.days, 100);
});
test('기록이 없거나 이름에 기호가 있어도 안전하고, 읽은 기록을 바꾸지 않는다', () => {
  for (const html of [I.studySheet(I.analyseStudy({checkins:[], asOf})), I.studySheet(I.analyseStudy({checkins:study([0]), asOf})), I.readingSheet(I.analyseReading({books:[], goal:30, asOf}), asOf)]) assert.doesNotMatch(html, BAD);
  const x = '<b>나쁜</b>', checkins = study(range(0, 60), 30, x), quizzes = [1, 2, 3, 4].map(b => quiz(b, 5, x)), books = [...range(0, 6).map(i => book(i, {topic:x, rating:5})), {status:'wish', title:x, createdAt:day(50) + 'T00:00:00Z'}], before = JSON.stringify([checkins, quizzes, books]);
  for (const html of [I.studySheet(I.analyseStudy({checkins, quizzes, asOf})), I.readingSheet(I.analyseReading({books, goal:30, asOf}), asOf)]) { assert.doesNotMatch(html, /<b>나쁜/); assert.doesNotMatch(html, BAD); }
  assert.equal(JSON.stringify([checkins, quizzes, books]), before);
});
