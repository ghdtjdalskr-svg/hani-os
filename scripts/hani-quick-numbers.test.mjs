import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
const NAMES = ['exerciseQuickItems', 'exerciseQuickPick', 'quickFill', 'quickWeightLast', 'quickStepChoices', 'quickNumberPick'];
function line(name) {
  const found = src.split(/\r?\n/).filter(l => l.startsWith('function ' + name + '('));
  assert.equal(found.length, 1, name);
  return found[0];
}

function setup(state) {
  const els = {}, events = [];
  const el = (id, type = 'number') => els[id] = {id, type, value: '', checked: false, dispatchEvent: e => events.push([id, e.type, e.bubbles])};
  el('bodyWeight'); el('exerciseSteps'); el('exerciseNote', 'textarea'); el('exerciseStrength', 'checkbox');
  el('bodyDate', 'date').value = '2026-12-23';
  const box = vm.createContext({
    state, $: id => els[id], today: () => '2026-12-23', setTimeout() {},
    Event: class { constructor(type, o) { this.type = type; this.bubbles = !!o?.bubbles; } },
    n: v => Number(v) || 0,
    optionalNumber: v => { const x = Number(v); return x > 0 ? x : null; },
  });
  vm.runInContext(NAMES.map(line).join('\n'), box);
  const press = (fn, dataset) => box[fn]({target: {closest: () => ({dataset, classList: {add() {}, remove() {}}})}});
  return {els, events, box, press};
}

test('최근처럼은 메모와 근력 체크를 저장이 알아듣게 채운다', () => {
  const t = setup({exercise: [{date: '2026-12-20', note: '푸시업 50회', strength: true}]});
  t.press('exerciseQuickPick', {exq: '0'});
  assert.equal(t.els.exerciseNote.value, '푸시업 50회');
  assert.equal(t.els.exerciseStrength.checked, true);
  assert.deepEqual(t.events, [['exerciseNote', 'input', true], ['exerciseStrength', 'input', true]]);
});

test('체중은 고른 날짜까지의 마지막 기록에서 시작하고 소수가 어긋나지 않는다', () => {
  const t = setup({body: [{date: '2026-12-25', weight: 90}, {date: '2026-12-20', weight: 100.8}, {date: '2026-12-10', weight: 102}]});
  const add = v => t.press('quickNumberPick', {qnFor: 'bodyWeight', qnMode: 'add', qn: String(v)});
  add(-0.5);
  assert.equal(t.els.bodyWeight.value, 100.3);
  add(0.1); add(0.1); add(0.1);
  assert.equal(t.els.bodyWeight.value, 100.6);
  t.els.bodyDate.value = '2026-12-12';
  assert.equal(t.box.quickWeightLast().weight, 102);
});

test('걸음 버튼은 평소 걸음 근처를 보여 주고 0보 아래로 내려가지 않는다', () => {
  const t = setup({exercise: [6200, 7100, 7400, 0].map((steps, i) => ({date: '2026-12-1' + i, steps}))});
  assert.deepEqual([...t.box.quickStepChoices()], [5000, 7000, 9000]);
  t.press('quickNumberPick', {qnFor: 'exerciseSteps', qnMode: 'add', qn: '-500'});
  assert.equal(t.els.exerciseSteps.value, '');
  assert.deepEqual([...setup({exercise: []}).box.quickStepChoices()], [5000, 7000, 9000]);
});

test('숫자 버튼은 칸만 채우고 저장하지 않는다', () => {
  for (const name of [...NAMES, 'renderQuickNumbers']) assert.doesNotMatch(line(name), /commit\(|localStorage|state\.(body|exercise)\.push/, name);
});
