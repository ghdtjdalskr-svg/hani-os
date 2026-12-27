import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-insight.js', import.meta.url), 'utf8'), from = source.indexOf('/* 새해 목표 추천');
assert.ok(from > 0);
const window = {}, context = vm.createContext({window, console:{warn() {}}, document:{getElementById:() => null}, Date, today:() => '2026-12-28'});
vm.runInContext(source.slice(from), context);
const {build, targetYear} = window.HaniGoalPick, plain = v => JSON.parse(JSON.stringify(v));
const day = n => new Date(Date.UTC(2026, 0, 1) + n * 864e5).toISOString().slice(0, 10), item = (view, id) => plain(view.items.find(i => i.id === id)), values = i => i.options.map(o => o.value);
const T = '2026-12-28', reads = (n, start, gap) => Array.from({length:n}, (_, i) => ({status:'read', completedDate:day(start + i * gap)}));

test('asks for next year from 12/28 and for this year until the end of March', () => {
  assert.deepEqual(['2026-12-27', '2026-12-28', '2027-01-01', '2027-03-31', '2027-04-01'].map(targetYear), [0, 2027, 2027, 2027, 0]);
  assert.equal(build({}, '2026-07-01', []), null);
});
test('a full year of books grows gently, a part year stays between the real and the yearly pace', () => {
  assert.deepEqual(values(item(build({books:reads(20, 0, 18)}, T, []), 'books_completed_count')), [20, 22, 25]);
  const part = values(item(build({books:reads(10, 240, 10)}, T, []), 'books_completed_count'));
  assert.equal(part[0], 10); assert.ok(part[1] > 10 && part[1] < part[2]);
  assert.deepEqual(values(item(build({books:reads(4, 0, 60)}, T, []), 'books_completed_count')), []);
});
test('the year being closed is used in January, and next-year records are left out', () => {
  const books = [...reads(20, 0, 18), {status:'read', completedDate:'2027-01-02'}], view = build({books}, '2027-01-05', []);
  assert.equal(view.year, 2027); assert.equal(view.start, '2027-01-05'); assert.equal(values(item(view, 'books_completed_count'))[0], 20);
});
test('weight never goes under a BMI of 22, and an own target close by is chosen first', () => {
  const weigh = (weight, goals) => item(build({body:[{date:'2026-12-20', weight}], profile:{heightCm:175}, goals}, T, []), 'body_weight_kg');
  assert.deepEqual(values(weigh(90)), [87.5, 85.5, 83]);
  assert.equal(weigh(85, {weight1:82}).best, 82);
  assert.deepEqual(values(weigh(68)), [68]);
  for (const kg of [71, 73, 76, 80, 120]) for (const v of values(weigh(kg, {weight1:50, weight2:60}))) assert.ok(v >= 67 && v <= kg, kg + ' ' + v);
  assert.deepEqual(values(item(build({body:[{date:'2026-12-20', weight:90}]}, T, []), 'body_weight_kg')), [90]);
});
test('a day saved twice counts once and thin records give no suggestion', () => {
  const exercise = Array.from({length:14}, (_, i) => ({date:day(300 + i), steps:7000, updatedAt:'2026-12-01T00:00:00Z'}));
  assert.deepEqual(values(item(build({exercise}, T, []), 'steps_daily_average')), [7000, 7500, 8500]);
  assert.deepEqual(values(item(build({exercise:[...exercise, {date:day(300), steps:90000, updatedAt:'2026-11-01T00:00:00Z'}]}, T, []), 'steps_daily_average')), [7000, 7500, 8500]);
  assert.deepEqual(values(item(build({exercise:exercise.slice(1)}, T, []), 'steps_daily_average')), []);
});
test('a goal that is already set is kept, and assets are never suggested', () => {
  const view = build({books:reads(20, 0, 18), goalRegistry:[{metric_id:'books_completed_count', goal_type:'annual', year:2027, status:'active', value:30}]}, T, []);
  assert.equal(item(view, 'books_completed_count').set, 30);
  assert.ok(!view.items.some(i => i.id === 'investment_total_krw'));
});
test('saving stays with the goal registry approval button', () => {
  const own = source.slice(from);
  assert.doesNotMatch(own, /localStorage|sessionStorage|commit\(|\bsave\(|state\.\w+\s*=[^=]/);
  assert.match(own, /bindGoalRegistryPreview\(\)/);
});
test('delete buttons are given to the goal history only, not to the notices above it', () => {
  const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
  const pick = main.match(/\.filter\((row=>!row\.closest\?\.\('#goalPick,#goalRegistryContent>\.note'\))\)\.forEach\(\(row,reverseIndex\)/);
  assert.ok(pick);
  const keep = vm.runInNewContext('(' + pick[1] + ')'), row = inside => ({closest:() => inside ? {} : null});
  assert.deepEqual([row(true), row(true), row(false)].map(keep), [false, false, true]);
});
