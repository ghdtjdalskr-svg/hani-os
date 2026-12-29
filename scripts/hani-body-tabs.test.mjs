import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
const cut = name => { const at = main.indexOf(`function ${name}(`); assert.ok(at >= 0, name); return main.slice(at, main.indexOf('\n', at)); };
const c = vm.createContext({n:v => Number(v) || 0});
vm.runInContext(['gardenBody', 'gardenStage', 'strengthWeekData'].map(cut).join('\n'), c);
const plain = v => JSON.parse(JSON.stringify(v));
const row = (date, weight, fat, muscle) => ({date, weight, fat, muscle});
const stage = (rows, goal = 0) => c.gardenStage(c.gardenBody(rows), goal);

test('나무는 체중이 아니라 근육과 지방으로 자란다', () => {
  assert.equal(stage([]), 1);
  assert.equal(stage([{date:'2027-01-01', weight:90}, {date:'2027-02-01', weight:80}]), 1, '체중만 줄면 그대로');
  assert.equal(stage([row('2027-01-01', 100, 30, 38)]), 1, '첫 측정은 출발점');
  assert.equal(stage([row('2027-01-01', 100, 30, 38), row('2027-02-01', 100, 28, 39)]), 3, '체중이 같아도 지방 2kg이 빠지면 자란다');
  assert.equal(stage([row('2027-01-01', 100, 30, 38), row('2027-02-01', 97, 28.5, 37.4)]), 2, '근육이 0.5kg 넘게 줄면 한 단계 쉰다');
  assert.equal(stage([row('2027-01-01', 100, 30, 38), row('2027-02-01', 100, 33, 38)]), 1, '늘어도 1단계 아래로는 가지 않는다');
});
test('지방 목표가 있으면 목표까지의 거리로 자라고, 도착해야 5단계다', () => {
  const start = row('2027-01-01', 100, 30, 38);
  assert.equal(stage([start, row('2027-02-01', 100, 25, 38)], 20), 3);
  assert.equal(stage([start, row('2027-02-01', 100, 20.4, 38)], 20), 4);
  assert.equal(stage([start, row('2027-02-01', 100, 20, 38)], 20), 5);
  assert.equal(c.gardenBody([{date:'2027-01-01', weight:100, fat:30, muscle:38, fatMass:29.5}]).fat, 29.5, '적힌 체지방량이 먼저');
});
test('이번 주 근력운동은 월요일부터, 앞날은 세지 않는다', () => {
  const rows = ['2027-04-05', '2027-04-07', '2027-04-12', '2027-04-14', '2027-04-16'].map(date => ({date, strength:true})).concat({date:'2027-04-13', strength:false}), before = JSON.stringify(rows);
  const d = plain(c.strengthWeekData(rows, '2027-04-12', '2027-04-14'));
  assert.deepEqual(d.days.map(x => x.on), [true, false, true, false, false, false, false]);
  assert.deepEqual(d.days.map(x => x.future), [false, false, false, true, true, true, true]);
  assert.deepEqual(d.weeks, [0, 0, 2, 2]); assert.equal(JSON.stringify(rows), before);
});
test('날짜 버튼은 새 저장 길을 만들지 않고 운동 저장 버튼을 쓴다', () => {
  const pick = cut('strengthDayPick');
  assert.match(pick, /\$\("addExercise"\)\.click\(\)/); assert.doesNotMatch(pick, /commit\(|save\(|localStorage|state\.exercise\s*=/);
  assert.match(pick, /exerciseChanged\.size\)return toast/, '적던 기록이 있으면 멈춘다');
});
