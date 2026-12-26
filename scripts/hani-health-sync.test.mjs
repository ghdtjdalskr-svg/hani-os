import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const body = main.slice(main.indexOf('const HEALTH_COOLDOWN_MS'), main.indexOf('async function healthCall('));
function world(state) {
  let made = 0;
  const box = vm.createContext({console:{warn() {}}, structuredClone, today:() => '2026-12-26', uid:() => 'u' + ++made, freshState:() => ({meta:{keep:1}}),
    normalizeBodyRecord:r => ({...r, id:r.id || 'b' + ++made}), saveOk:true, toasts:[], toast:t => box.toasts.push(t), renderAll() {}, cloudUser:{id:'me'},
    cloudRuntime:{sync:'ON'}, cloudSyncBusy:false, cloudSyncPending:false, cloudApplyingRemote:false, document:{activeElement:null, visibilityState:'visible', querySelector:() => null}});
  vm.runInContext(`let state=${JSON.stringify({exercise:[], body:[], meta:{}, ...state})};function commit(){globalThis.saves=(globalThis.saves||0)+1;return saveOk}
    function intakeApplyRow(r){(r.target==="body"?state.body:state.exercise).push({id:uid(),...r.data})}\n${body}
    globalThis.fill=days=>{healthRt.owner='me';healthRt.today='2026-12-26';healthRt.days=days;healthFill()};globalThis.get=()=>state`, box);
  box.plain = () => JSON.parse(JSON.stringify(box.get()));
  return box;
}
const day = (date, more) => ({date, steps:null, weight:null, fat:null, ...more});

test('finished days fill empty records; today waits', () => {
  const w = world();
  w.fill([day('2026-12-24', {steps:7000}), day('2026-12-25', {steps:8000, weight:70.2, fat:21.4}), day('2026-12-26', {steps:900, weight:70})]);
  const s = w.plain();
  assert.deepEqual(s.exercise.map(x => [x.date, x.steps]), [['2026-12-24', 7000], ['2026-12-25', 8000]]);
  assert.deepEqual(s.body.map(x => [x.date, x.weight, x.fat]), [['2026-12-25', 70.2, 21.4]]);
  assert.equal(w.toasts.length, 1);
  w.fill([day('2026-12-24', {steps:7000})]);
  assert.equal(w.saves, 1, 'the same news does not save again');
});

test('numbers he typed stay; only blanks next to them are filled', () => {
  const w = world({exercise:[{id:'e', date:'2026-12-25', steps:6000, note:'산책'}, {id:'s', date:'2026-12-24', steps:0, strength:true}], body:[{id:'b', date:'2026-12-25', weight:71, fat:null}]});
  w.fill([day('2026-12-25', {steps:8000, weight:70.2, fat:21.4}), day('2026-12-24', {steps:5000})]);
  const s = w.plain();
  assert.deepEqual(s.exercise.map(x => [x.id, x.steps]), [['e', 6000], ['s', 5000]]);
  assert.equal(s.exercise[1].strength, true);
  assert.deepEqual([s.body.length, s.body[0].weight, s.body[0].fat], [1, 71, 21.4]);
});

test('a filled number is corrected later, but not after he changed or deleted it', () => {
  const w = world();
  w.fill([day('2026-12-23', {steps:3000}), day('2026-12-24', {steps:3000}), day('2026-12-25', {steps:3000, weight:70, fat:20})]);
  const s = w.get();
  s.exercise = s.exercise.filter(x => x.date !== '2026-12-23');
  s.exercise.find(x => x.date === '2026-12-24').steps = 4444;
  s.body = [];
  w.fill([day('2026-12-23', {steps:9000}), day('2026-12-24', {steps:9000}), day('2026-12-25', {steps:9000, weight:71, fat:22})]);
  const z = w.plain();
  assert.deepEqual(z.exercise.map(x => [x.date, x.steps]), [['2026-12-24', 4444], ['2026-12-25', 9000]]);
  assert.deepEqual(z.body, []);
});

test('two records on one day: his steps are found in either', () => {
  const w = world({exercise:[{id:'a', date:'2026-12-25', steps:0, strength:true}, {id:'b', date:'2026-12-25', steps:6000}]});
  w.fill([day('2026-12-25', {steps:8000})]);
  assert.deepEqual(w.plain().exercise.map(x => x.steps), [0, 6000]);
});

test('nothing is filled while syncing, typing, hidden or before the Cloud check', () => {
  const news = [day('2026-12-25', {steps:8000})];
  for (const spoil of [w => { w.cloudRuntime.sync = 'CHECK'; }, w => { w.cloudSyncBusy = true; }, w => { w.cloudSyncPending = true; }, w => { w.cloudApplyingRemote = true; },
    w => { w.document.activeElement = {tagName:'INPUT'}; }, w => { w.document.visibilityState = 'hidden'; }, w => { w.document.querySelector = () => ({}); }, w => { w.cloudUser = {id:'other'}; }]) {
    const w = world(); spoil(w); w.fill(news);
    assert.deepEqual([w.plain().exercise.length, w.saves], [0, undefined]);
  }
});

test('a failed save puts everything back; strange news is ignored', () => {
  const w = world(); w.saveOk = false; w.fill([day('2026-12-25', {steps:8000})]);
  assert.deepEqual([w.plain().exercise, w.plain().meta], [[], {}]);
  const q = world(); q.fill([day('nope', {steps:1}), day('2026-12-30', {steps:5}), day('2026-12-25', {steps:'x', weight:-3, fat:12}), null]);
  assert.deepEqual([q.plain().exercise, q.plain().body, q.saves], [[], [], undefined]);
});

test('old marks are cleared and other meta values stay', () => {
  const w = world({meta:{other:5, healthTaken:{'2026-01-01':{steps:1}}}});
  w.fill([day('2026-12-25', {steps:8000})]);
  assert.deepEqual(w.plain().meta, {keep:1, other:5, healthTaken:{'2026-12-25':{steps:8000}}});
});

test('coming back from the phone app asks again at once, but only while linking', async () => {
  const w = world(), asked = [], waits = [];
  const load = main.slice(main.indexOf('async function healthLoad('), main.indexOf('function healthSeen('));
  Object.assign(w, {loginGateUnlocked:true, cloudClient:{}, navigator:{onLine:true}, renderHealthLink() {}, setTimeout:f => waits.push(f),
    healthCall:async a => { asked.push(a); return {linked:true, today:'2026-12-26', days:[day('2026-12-25', {steps:8000})]}; }});
  vm.runInContext(load + ';globalThis.back=healthReturn;globalThis.linking=()=>{healthRt.owner="me";healthRt.lastAt=Date.now();healthRt.code="ABCDEFGH23"};globalThis.code=()=>healthRt.code', w);
  w.back(); assert.equal(waits.length, 0, 'nothing extra on an ordinary return');
  w.linking(); w.back(); await waits[0]();
  assert.deepEqual([asked, w.code(), w.plain().exercise.map(x => x.steps)], [['list'], '', [8000]]);
  w.back(); assert.equal(waits.length, 1, 'stops once linked');
});
