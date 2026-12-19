import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const start = src.indexOf('const BUSY_WEEK_DUES=');
const end = src.indexOf('// Today 그래픽 (2.9.385)');
const block = src.slice(start, end);
const NOW = new Date('2027-01-04T03:00:00Z');
const at = v => Date.parse(`${String(v).slice(0, 10)}T00:00:00+09:00`);

function run(state) {
  const ctx = {
    state,
    careKoreaPeriod: () => ({ day: '2027-01-04' }),
    careDateAt: at,
    campusSemestersSorted: () => state.campusSemesters || [],
    taskIsDerived: t => ['university', 'quiz', 'auto'].includes(t.sourceType),
    taskDueDay: t => String(t.dueAt || t.due || '').slice(0, 10)
  };
  vm.createContext(ctx);
  vm.runInContext(`${block};globalThis.out=busyWeekModel(now)`, Object.assign(ctx, { now: NOW }));
  return JSON.parse(JSON.stringify(ctx.out));
}
const cert = (examDate, status = 'planned') => ({ name: '시험', examDate, status });
const tasks = (count, due, extra = {}) => Array.from({ length: count }, () => ({ due, done: false, ...extra }));

test('a quiet week is not busy', () => {
  assert.deepEqual(run({}), { busy: false, exam: null, dues: 0 });
  assert.equal(run({ tasks: tasks(3, '2027-01-06') }).busy, false);
});

test('an exam within seven days makes the week busy', () => {
  assert.equal(run({ certificates: [cert('2027-01-04')] }).exam.k, 0);
  assert.equal(run({ certificates: [cert('2027-01-10')] }).busy, true);
  assert.equal(run({ certificates: [cert('2027-01-11')] }).busy, false);
  assert.equal(run({ certificates: [cert('2027-01-03')] }).busy, false);
  assert.equal(run({ certificates: [cert('2027-01-06', 'pass')] }).busy, false);
  assert.equal(run({ certificates: [cert('')] }).busy, false);
});

test('school exams count only while the semester is open and the exam is not done', () => {
  const sem = (status, done) => ({ campusSemesters: [{ status, events: [{ title: '기말', type: '시험', date: '2027-01-07', done }] }] });
  assert.equal(run(sem('active', false)).busy, true);
  assert.equal(run(sem('active', true)).busy, false);
  assert.equal(run(sem('archived', false)).busy, false);
});

test('four open deadlines make the week busy; done, past and automatic ones do not count', () => {
  assert.equal(run({ tasks: tasks(4, '2027-01-10') }).busy, true);
  assert.equal(run({ tasks: tasks(4, '2027-01-10', { sourceType: 'university' }) }).busy, true);
  assert.equal(run({ tasks: tasks(4, '2027-01-10', { done: true }) }).busy, false);
  assert.equal(run({ tasks: tasks(4, '2027-01-03') }).busy, false);
  assert.equal(run({ tasks: tasks(4, '2027-01-10', { sourceType: 'auto' }) }).busy, false);
});

test('the signal only reads: no save path in the block', () => {
  assert.ok(start > 0 && end > start);
  assert.doesNotMatch(block, /localStorage|commit\(|save\(|fetch\(/);
});
