import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-insight.js', import.meta.url), 'utf8');
const box = {window:{}}; vm.createContext(box); vm.runInContext(source, box);
const I = box.window.HaniInsight, asOf = '2026-12-20';
const go = list => Array.from(list, f => f.go);
const walk = rate => ({recent:{now:8000, past:8000 / (1 + rate / 100), rate}, week:{clear:true, best:{name:'토', value:9000}, worst:{name:'월', value:5000}}});
const study = {streak:12, recent:{now:200, past:100, diff:100}, quiz:{name:'가', date:'2026-12-18', now:80, past:60, diff:20, half:4}};
const reading = {last:'2026-12-19', pace:{soFar:20, every:16}, taste:{kind:{name:'소설', rating:4.6}}, oldest:{title:'책', days:90}};
const asset = {fresh:true, count:5, prev:{period:'2026-11', total:1000}, last:{period:'2026-12', total:1120}};
const ledger = {fresh:true, count:6, usual:1000000, month:'2026-12', open:true, up:[{name:'외식', diff:200000, usual:300000}], down:[]};

test('최대 세 개, 한 기록에서 하나씩, 크게 달라진 것부터 고른다', () => {
  const r = I.findings({walk:walk(12), ledger, asset, study, reading, asOf});
  assert.equal(r.length, 3); assert.equal(new Set(go(r)).size, 3); assert.deepEqual(go(r), ['ledger', 'study', 'asset']);
});
test('달라진 게 없으면 습관으로 빈자리만 채우고, 그것도 없으면 비운다', () => {
  const r = I.findings({walk:walk(3), reading:{...reading, last:'2026-11-01'}, asOf}); assert.ok(r.length && r.every(f => f.kind === 'habit'));
  assert.equal(I.findings({asOf}).length, 0);
  assert.equal(I.findings({walk:I.analyse({exercise:[], body:[], asOf}), ledger:{count:0}, asset:{count:0}, study:I.analyseStudy({checkins:[], asOf}), reading:I.analyseReading({books:[], goal:30, asOf}), asOf}).length, 0);
});
test('습관은 주가 바뀌면 돌아가고, 같은 주에는 그대로다', () => {
  const calm = d => I.findings({walk:walk(0), reading:{...reading, last:''}, asOf:d}).map(f => f.big).join();
  assert.equal(calm('2026-12-14'), calm('2026-12-20')); assert.notEqual(calm('2026-12-20'), calm('2026-12-21'));
});
test('오래된 결산·투자·퀴즈·체중은 요즘 이야기로 꺼내지 않는다', () => {
  const trend = date => ({trend:{week:-.5, last:{date}}});
  assert.equal(I.findings({walk:trend('2026-11-20'), ledger:{...ledger, fresh:false}, asset:{...asset, fresh:false}, study:{quiz:{...study.quiz, date:'2026-11-01'}}, asOf}).length, 0);
  assert.equal(I.findings({walk:trend('2026-12-18'), asOf})[0].big, '일주일에 0.5kg씩 줄고 있어요');
});
test('이름에 기호가 있어도 글자로만 보이고, 입력을 바꾸지 않는다', () => {
  const input = {ledger:{...ledger, up:[{name:'<b>나쁜</b>', diff:200000, usual:0}]}, reading:{oldest:{title:'<i>책</i>', days:80}}, asOf}, before = JSON.stringify(input), html = I.findsSheet(I.findings(input));
  assert.doesNotMatch(html, /<b>나쁜|<i>책|NaN|undefined|null/); assert.equal(JSON.stringify(input), before);
});
