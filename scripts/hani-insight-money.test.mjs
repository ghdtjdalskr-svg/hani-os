import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-insight.js', import.meta.url), 'utf8');
const box = {window:{}}; vm.createContext(box); vm.runInContext(source, box);
const I = box.window.HaniInsight, asOf = '2026-12-20', BAD = /NaN|undefined|Infinity|null/;
const add = (month, by) => { const t = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + by, 1)); return t.toISOString().slice(0, 7); };
const item = (date, amount, category = 'variable', subcategory = '외식', reimbursement = 0) => ({date, amount, category, subcategory, reimbursement});
const ledger = (month, items, target = 1000000) => ({month, start:add(month, -1) + '-18', end:month + '-17', target, items});
const plain = (month, food) => ledger(month, [item(month + '-01', 500000, 'fixed', '통신'), item(month + '-02', food)]);

test('가계부는 앞선 달 평균과 견주고, 세 달이 안 되면 기다린다', () => {
  const months = ['2026-08', '2026-09', '2026-10', '2026-11'].map(m => plain(m, 300000)).concat(plain('2026-12', 500000));
  const r = I.analyseLedger({months, month:'2026-12', asOf});
  assert.equal(r.usual, 800000); assert.equal(r.diff, 200000); assert.equal(r.open, false); assert.equal(r.up[0].name, '외식');
  assert.match(I.ledgerSheet(r), /12월은 평소보다 20만원 더 쓰셨어요/);
  assert.equal(I.analyseLedger({months:months.slice(2), month:'2026-12', asOf}).need, 1);
});
test('한 달 크게 쓴 일이 평소를 부풀리지 않는다', () => {
  const months = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map(m => plain(m, m === '2026-10' ? 5000000 : 300000));
  const r = I.analyseLedger({months, month:'2026-12', asOf}); assert.equal(r.usual, 800000); assert.equal(r.diff, 0); assert.equal(r.up.length + r.down.length, 0);
});
test('금융·자산 이체와 돌려받을 돈은 쓴 돈에서 뺀다', () => {
  const r = I.analyseLedger({months:[ledger('2026-12', [item('2026-12-01', 900000, 'finance', '적금'), item('2026-12-02', 100000, 'variable', '외식', 40000)])], month:'2026-12', asOf});
  assert.equal(r.spent, 60000);
});
test('안 끝난 달은 앞선 달도 같은 날짜까지만 견준다', () => {
  const two = m => ledger(m, [item(add(m, -1) + '-18', 100000), item(m + '-10', 900000)]);
  const r = I.analyseLedger({months:['2026-10', '2026-11', '2026-12'].map(two).concat(ledger('2027-01', [item('2026-12-18', 100000)])), month:'2027-01', asOf});
  assert.equal(r.open, true); assert.equal(r.usual, 100000); assert.equal(r.diff, 0); assert.equal(r.left, 28); assert.match(I.ledgerSheet(r), /1월 지금까지는 평소만큼/);
});
test('고른 달 뒤의 기록은 쓰지 않는다', () => {
  const months = ['2026-07', '2026-08', '2026-09', '2026-10'].map(m => plain(m, 300000)).concat(plain('2026-11', 9000000));
  const r = I.analyseLedger({months, month:'2026-10', asOf}); assert.equal(r.month, '2026-10'); assert.equal(r.diff, 0);
});
test('쓰는 요일은 큰 지출 한 번 때문이면 습관이라고 하지 않는다', () => {
  const days = (start, n) => Array.from({length:n}, (_, i) => new Date(Date.parse(start + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10)), dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
  const make = pay => ['2026-11', '2026-12'].map(m => ledger(m, days(add(m, -1) + '-18', 30).map(d => item(d, pay(d)))));
  const habit = I.analyseLedger({months:make(d => dow(d) === 6 ? 50000 : 10000), month:'2026-12', asOf}).days; assert.equal(habit.best.name, '토'); assert.equal(habit.clear, true);
  const once = I.analyseLedger({months:make(d => d === '2026-12-05' ? 2000000 : 10000), month:'2026-12', asOf}).days; assert.equal(once.clear, false);
});

const snap = (period, total, pnl, extra = {}) => ({period, total, pnl, flow:0, flowKnown:false, holdings:[], ...extra});
test('자산은 입출금이 다 적혀 있으면 그걸로, 아니면 평가손익으로 나눈다', () => {
  const flow = I.analyseAsset({months:[snap('2026-10', 1e7, 0), snap('2026-11', 12e6, 0, {flow:15e5, flowKnown:true}), snap('2026-12', 14e6, 0, {flow:15e5, flowKnown:true})]}).change;
  assert.deepEqual([flow.way, flow.put, flow.market], ['flow', 3e6, 1e6]);
  const part = I.analyseAsset({months:[snap('2026-10', 1e7, 1e6), snap('2026-11', 12e6, 1e6, {flow:15e5, flowKnown:true}), snap('2026-12', 14e6, 35e5)]}).change;
  assert.deepEqual([part.way, part.put, part.market], ['pnl', 15e5, 25e5]);
  assert.match(I.assetSheet(I.analyseAsset({months:[snap('2026-10', 1e7, 1e6), snap('2026-12', 14e6, 35e5)]})), /2달 동안 400만원 늘었어요, 시세 덕이 더 커요/);
});
test('평가손익을 모르면 시세 몫을 지어내지 않는다', () => {
  const r = I.analyseAsset({months:[snap('2026-11', 1e7, null), snap('2026-12', 12e6, 1e6)]}); assert.equal(r.change.market, undefined); assert.doesNotMatch(I.assetSheet(r), /시세 덕/);
  assert.equal(I.analyseAsset({months:[snap('2026-12', null, null)]}).count, 0);
});
test('움직인 종목은 두 달 모두 가진 종목끼리만 견준다', () => {
  const h = (key, pnl, evaluation = 1e6) => ({key, name:key, pnl, evaluation});
  const r = I.analyseAsset({months:[snap('2026-11', 1e7, 0, {holdings:[h('가', 0), h('나', 5e5)]}), snap('2026-12', 1e7, 0, {holdings:[h('가', 3e5, 3e6), h('나', 1e5), h('새로', 9e5)]})]});
  assert.equal(r.moves.up.name, '가'); assert.equal(r.moves.down.name, '나'); assert.equal(r.moves.sum, -1e5); assert.equal(Math.round(r.focus.share), 60);
});
test('다음 고지는 늘고 있을 때만 시기를 말한다', () => {
  const run = step => I.analyseAsset({months:[0, 1, 2, 3].map(i => snap(add('2026-09', i), 55e6 + step * i, 0))}).pace;
  assert.deepEqual([run(1e6).goal, run(1e6).wait], [6e7, 2]); assert.equal(run(-1e6).wait, null);
});
test('기록이 없거나 이름에 기호가 있어도 안전하고, 읽은 기록을 바꾸지 않는다', () => {
  for (const html of [I.ledgerSheet(I.analyseLedger({months:[], month:'2026-12', asOf})), I.assetSheet(I.analyseAsset({months:[]})), I.assetSheet(I.analyseAsset({months:[snap('2026-12', 1e7, 0)]}))]) assert.doesNotMatch(html, BAD);
  const months = ['2026-09', '2026-10', '2026-11', '2026-12'].map((m, i) => ledger(m, [item(m + '-02', i === 3 ? 900000 : 10000, 'variable', '<b>외식</b>')])), before = JSON.stringify(months);
  const html = I.ledgerSheet(I.analyseLedger({months, month:'2026-12', asOf})); assert.doesNotMatch(html, /<b>외식/); assert.doesNotMatch(html, BAD); assert.equal(JSON.stringify(months), before);
});
