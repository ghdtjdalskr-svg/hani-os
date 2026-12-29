// 투자총액 목표 카드와 수연의 여권: 계산 규칙과 「새 저장 경로 없음」을 지켜요. 숫자는 모두 예시예요.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const main = fs.readFileSync(path.join(root, 'hani-main.js'), 'utf8'), intake = fs.readFileSync(path.join(root, 'hani-asset-update-v1.js'), 'utf8');
const block = main.slice(main.indexOf('// 투자총액 목표 카드'), main.indexOf('function travelPlanGrid('));
const goals = {invest:8e6, trips:2};
const c = vm.createContext({n:v => Number(v) || 0, esc:String, console, HaniYearGoals:{targetYear:d => Number(d.slice(0, 4)) + (d.slice(5) >= '12-28' ? 1 : 0), goals:() => goals},
  brokerCalc:s => { const accounts = s.accounts.filter(a => a.enabled).map(a => ({...a, assets:a.estimatedAssets})); return {accounts, total:accounts.reduce((t, a) => t + a.assets, 0)}; }});
vm.runInContext(block + ';globalThis.api={investGoalData,investGoalMarkup,travelSplit,travelDayWord,travelWorldPlan}', c);
const {investGoalData, investGoalMarkup, travelSplit, travelDayWord, travelWorldPlan} = c.api, plain = v => JSON.parse(JSON.stringify(v));
const snap = (period, ...values) => ({mode:'actual', status:'confirmed', period, accounts:values.map((v, i) => ({accountId:'a' + i, accountName:'예시' + i, enabled:true, estimatedAssets:v}))});

test('투자총액은 가장 최근에 확정한 달만 읽고, 남은 달로 나눠요', () => {
  const source = {accounts:[], investmentBrokerSnapshots:[snap('2027-03', 3e6, 1e6), snap('2027-02', 1e6), {...snap('2027-05', 9e6), status:'draft'}, {...snap('2027-06', 9e6), recordType:'positions'}]};
  const d = investGoalData(source, '2027-04-14');
  assert.deepEqual([d.year, d.total, d.gap, d.left, d.monthly, d.period], [2027, 4e6, 4e6, 9, 45e4, '2027-03']);
  assert.equal(investGoalData({...source, investmentBrokerSnapshots:[snap('2027-04', 4e6)]}, '2027-04-14').left, 8, '이번 달을 적었으면 다음 달부터 세요');
  assert.equal(investGoalData(source, '2026-12-30').left, 12);
  assert.equal(investGoalData({accounts:[], investmentBrokerSnapshots:[snap('2027-12', 4e6)]}, '2027-12-20').monthly, 0);
});
test('기록이나 목표가 없어도 숫자를 지어내지 않아요', () => {
  const d = investGoalData({}, '2027-04-14'); assert.deepEqual([d.total, d.gap, d.monthly], [null, null, 0]);
  assert.match(investGoalMarkup(d), /아직 월간 기록이 없어요/); assert.doesNotMatch(investGoalMarkup(d), /NaN|undefined|null/);
  assert.match(investGoalMarkup(investGoalData({investmentBrokerSnapshots:[snap('2027-03', 9e6)]}, '2027-04-14')), /다 모았어요/);
});
test('적금은 없으면 넣기, 이번 달 금액이 비면 적기, 적었으면 조용히 있어요', () => {
  const accounts = [{id:'a1', name:'예시 적금', type:'적금'}], html = s => investGoalMarkup(investGoalData(s, '2027-04-14'));
  assert.match(html({accounts:[]}), /data-ig="add"/);
  assert.match(html({accounts, investmentBrokerSnapshots:[snap('2027-03', 1e6, 1e5)]}), /data-ig="edit" data-ig-id="a1"/);
  assert.doesNotMatch(html({accounts, investmentBrokerSnapshots:[snap('2027-04', 1e6, 1e5)]}), /data-ig="(?:add|edit)"/);
});
test('끝나는 날이 지나야 도장이고, 그 전에는 다가오는 여행이에요', () => {
  const T = (id, startDate, endDate) => ({id, destination:id, startDate, endDate}), trips = [T('나중', '2027-07-10', '2027-07-13'), T('지금', '2027-04-13', '2027-04-15'), T('오늘끝', '2027-04-10', '2027-04-14'), T('작년', '2026-03-01', ''), {id:'날짜없음', destination:'날짜없음'}];
  const ids = v => plain(v).map(t => t.id), s = travelSplit(trips, '2027-04-14');
  assert.deepEqual([ids(s.done), ids(s.planned)], [['날짜없음', '작년', '오늘끝'], ['지금', '나중']]);
  assert.deepEqual([travelDayWord('2027-04-20', '2027-04-14'), travelDayWord('2027-04-14', '2027-04-14'), travelDayWord('2027-04-13', '2027-04-14'), travelDayWord('', '2027-04-14')], ['D-6', '오늘 출발', '여행 중', '']);
  const p = travelWorldPlan({travelTrips:trips, travelWishlist:[]}, '2027-04-14');
  assert.deepEqual([p.count, p.all, p.empty.length, p.next.name], [1, 3, 1, '지금']);
});
test('도장과 빈 칸을 합쳐 여권 12칸을 넘지 않아요', () => {
  const p = travelWorldPlan({travelTrips:Array.from({length:30}, (_, i) => ({destination:'예시' + i, startDate:'2025-01-' + String(i + 1).padStart(2, '0')}))}, '2027-04-14');
  assert.deepEqual([p.stamps.length, p.empty.length, p.stamps.at(-1).destination], [10, 2, '예시29']);
});
test('새 저장 경로가 없고, 새 계좌에는 기존 계좌를 고르라고 하지 않아요', () => {
  assert.doesNotMatch(block, /\b(?:commit|save|saveBroker)\(|localStorage|\.push\(\{id/);
  assert.match(intake, /if\(!account&&d\.mode!=="new"\)add\(\{scope:"account",key:"accountId",label:"기존 계좌 선택"\}\)/);
});
