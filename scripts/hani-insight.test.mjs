import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-insight.js', import.meta.url), 'utf8');
const box = {window:{}}; vm.createContext(box); vm.runInContext(source, box);
const I = box.window.HaniInsight, asOf = '2026-12-20';
const day = back => new Date(Date.parse(asOf + 'T00:00:00Z') - back * 86400000).toISOString().slice(0, 10);
const walks = (count, value) => Array.from({length:count}, (_, i) => ({id:'e' + i, date:day(i), steps:value(i, day(i))}));
const run = (exercise, body = [], target = null) => I.analyse({exercise, body, target, asOf});
const dow = date => new Date(date + 'T00:00:00Z').getUTCDay();

test('저장 동작이 없고 읽은 기록을 바꾸지 않는다', () => {
  assert.doesNotMatch(source, /\bcommit\(|\bsave\(|Storage|fetch\(|state\.\w+\s*=[^=]/);
  const rows = walks(40, () => 7000), body = [{date:day(3), weight:100}], before = JSON.stringify([rows, body]);
  I.sheet('exercise', run(rows, body), asOf); assert.equal(JSON.stringify([rows, body]), before);
});
test('기록이 없거나 적으면 결론을 말하지 않는다', () => {
  const r = run([], []); assert.equal(r.latest, null); assert.ok(r.recent.need && r.week.need && r.month.need && r.link.need && r.makeup.need); assert.equal(r.trend.week, undefined);
  for (const tab of ['exercise', 'diet']) assert.doesNotMatch(I.sheet(tab, r, asOf), /NaN|undefined|Infinity|null/);
  assert.ok(run(walks(2, () => 9000)).recent.need);
});
test('안 적은 날과 0보는 평균에 넣지 않고 미래 기록은 빼며 같은 날은 나중 것을 쓴다', () => {
  const rows = [...walks(35, i => i < 7 ? (i % 2 ? 0 : 8000) : 4000), {date:'2027-01-05', steps:99999}, {date:day(0), steps:8000, updatedAt:'2026-12-20T09:00:00Z'}, {date:'엉터리', steps:5}];
  const r = run(rows); assert.equal(r.recent.now, 8000); assert.equal(Math.round(r.recent.rate), 100); assert.equal(r.recent.days, 4); assert.match(I.walkLine(r), /100% 더/);
});
test('요일 습관은 차이가 뚜렷할 때만 말한다', () => {
  const sat = run(walks(84, (_, d) => dow(d) === 6 ? 12000 : 6000)).week; assert.equal(sat.best.name, '토'); assert.equal(sat.clear, true);
  assert.equal(run(walks(84, (_, d) => dow(d) === 6 ? 6300 : 6000)).week.clear, false);
});
test('마지막 기록은 같은 요일끼리 견준다', () => {
  const r = run(walks(60, (i, d) => i === 0 ? 9000 : dow(d) === 0 ? 5000 : 10000)); assert.equal(r.latest.name, '평소 일요일'); assert.equal(r.latest.diff, 4000); assert.match(I.walkReaction(r), /4,000보 많아요/);
});
test('월말 예상은 지금까지에 최근 4주 속도를 더한다', () => {
  const m = run(walks(60, () => 5000)).month; assert.equal(m.soFar, 100000); assert.equal(m.left, 11); assert.equal(Math.round(m.end), 155000);
});
test('체중 도착 날짜는 목표 쪽으로 움직일 때만 나온다', () => {
  const body = sign => Array.from({length:7}, (_, i) => ({date:day(i * 6), weight:100 + sign * i * 6 / 7 * .5}));
  const down = run([], body(1), 98).trend; assert.equal(down.week.toFixed(2), '-0.50'); assert.equal(down.eta, '2027-01-17');
  assert.equal(run([], body(-1), 98).trend.eta, undefined); assert.equal(run([], body(0), 98).trend.eta, undefined);
  assert.match(I.bodyLine(run([], body(1), 98)), /2027년 1월 17일쯤/);
});
test('걸음과 체중은 주가 충분하고 차이가 뚜렷할 때만 잇는다', () => {
  const make = effect => { const exercise = [], body = []; let w = 100;
    for (let k = 14; k >= 1; k--) { const monday = day(6 + k * 7), big = k % 2 === 0; w += effect ? (big ? -.6 : .1) : (k % 3 - 1) * .5; for (let j = 0; j < 5; j++) exercise.push({date:new Date(Date.parse(monday) + j * 86400000).toISOString().slice(0, 10), steps:big ? 10000 : 5000}); body.push({date:monday, weight:w}); }
    return run(exercise, body).link; };
  const yes = make(true); assert.equal(yes.clear, true); assert.ok(yes.gap < 0); assert.equal(make(false).clear, false);
  assert.ok(run(walks(40, () => 8000), [{date:day(1), weight:99}]).link.need);
});
test('지방과 근육을 나눠 본다', () => {
  const m = run([], [{date:day(40), weight:100, fat:30, muscle:38}, {date:day(2), weight:97, fat:28, muscle:38}]).makeup;
  assert.equal(m.fat.toFixed(2), '-2.84'); assert.equal(m.muscle, 0);
});
test('만보 도장은 1만 보와 6천 보를 나눠 세고 지난달은 같은 날짜까지만 견준다', () => {
  const rows = [['2026-12-01', 10000], ['2026-12-02', 9999], ['2026-12-03', 6000], ['2026-12-04', 5999], ['2026-12-25', 20000], ['2026-11-20', 12000], ['2026-11-21', 12000]].map(([date, steps]) => ({date, steps}));
  const r = run(rows), html = I.sheet('exercise', r, asOf);
  assert.deepEqual([r.manbo.ten, r.manbo.six, r.manbo.prev, r.manbo.days.length], [1, 3, 1, 31]); assert.match(html, /지난달 이맘때와 같아요/); assert.match(html, /만보 1일, 6천 보 이상 3일/);
  assert.equal(r.manbo.days[24].value, null, '앞날 기록은 세지 않는다'); assert.doesNotMatch(I.sheet('diet', r, asOf), /ins-manbo/);
  assert.equal(run([]).manbo.prev, null); assert.match(I.sheet('exercise', run([]), asOf), /걸은 날마다 도장이 찍혀요/);
});
