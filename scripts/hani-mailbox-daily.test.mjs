import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const body = main.slice(main.indexOf('const mailboxSkipped=new Set()'), main.indexOf('async function mailboxLoad(')) + main.slice(main.indexOf('function mailboxTake(it)') < 0 ? 0 : main.indexOf('function mailboxTake(it)'), main.indexOf('function mailboxClick(ev)'));
let ok = true, count = 0;
const box = vm.createContext({console, structuredClone, STUDY_CHECKIN_KINDS:[['교재'], ['문제'], ['오답'], ['실기']], n:v => Number(v) || 0, uid:() => 'u' + ++count, intakeNormText:s => String(s || '').trim().toLowerCase(), intakeDuplicateInfo:() => '', validateEntryDates:() => '', freshState:() => ({meta:{}}), renderMailbox(){}, renderAll(){}, toast(){}, alert(){}, commit:() => ok, intakeBuildOne:(t, d) => d});
vm.runInContext('let state={};function intakeApplyRow(r){({exercise:state.exercise,body:state.body,travelPlace:state.travelPlaces,book:state.books})[r.target].push({id:uid(),...r.data})}\n' + body + '\nglobalThis.set=s=>{state=s;mailboxSkipped.clear()};globalThis.get=()=>state;globalThis.api={mailboxRow,mailboxClash,mailboxTaken,mailboxTakeMany,mailboxIsDup}', box);
const {api} = box, plain = v => JSON.parse(JSON.stringify(v));
let mails = 0;
const mail = (kind, name, memo = '', more = {}) => ({id:(++mails).toString(16).padStart(32, '0'), kind, name, memo, date:'2026-12-25', createdAt:'2026-12-26', ...more});
const fresh = () => ({exercise:[], body:[], studyCheckins:[], travelPlaces:[], books:[], meta:{}});
const data = (...a) => plain(api.mailboxRow(mail(...a)).data ?? null);

test('steps are read from the ways people say them', () => {
  box.set(fresh());
  for (const [text, steps] of [['8,000보', 8000], ['8천 보', 8000], ['1만 2천 보', 12000], ['만 보', 10000], ['12000 걸음', 12000], ['7500보 걷기', 7500], ['1만보', 10000]]) assert.equal(data('운동', text).steps, steps, text);
  assert.equal(data('운동', '보쌈 먹고 산책').steps, 0);
  assert.deepEqual([data('운동', '산책 3.2km').distance, data('운동', '스쿼트').strength], [3.2, true]);
});
test('weight, food and study read only what is written', () => {
  assert.deepEqual(data('체중', '112.3kg', '체지방 28.1'), {date:'2026-12-25', weight:112.3, fat:28.1, muscle:null});
  const food = data('맛집', '골목 국수', '별 4.5 · 위치: 망원동 · 메뉴: 비빔국수 · 줄이 길어요');
  assert.deepEqual([food.rating, food.location, food.highlight, food.review, food.type], [4.5, '망원동', '비빔국수', '줄이 길어요', '식당']);
  assert.equal(data('맛집', '언덕 카페').rating, 0);
  assert.deepEqual(data('공부', '일본어 단어', '1시간 30분 오답'), {date:'2026-12-25', subject:'일본어 단어', kind:'오답', minutes:90});
});
test('unreadable mail is refused with a reason instead of guessed', () => {
  for (const m of [mail('체중', '많이 나감'), mail('공부', '회계'), mail('운동', '900000보'), mail('맛집', '국수', '별 9'), mail('체중', '112kg', '', {date:'', createdAt:''})]) { const r = api.mailboxRow(m); assert.ok(r.why && !r.data, m.name); }
  assert.equal(api.mailboxRow(mail('체중', '112kg', '', {date:''})).data.date, '2026-12-26');
});
test('a record of the same day is never overwritten; only empty boxes are filled', () => {
  const s = fresh(); s.exercise.push({id:'a', date:'2026-12-25', steps:5000, distance:0, strength:false, note:''}); s.body.push({id:'b', date:'2026-12-25', weight:111}); box.set(s);
  api.mailboxTakeMany([mail('운동', '8천 보 3km 근력운동'), mail('체중', '112kg')]);
  const now = box.get(); assert.equal(now.exercise.length, 1); assert.deepEqual([now.exercise[0].steps, now.exercise[0].distance, now.exercise[0].strength], [5000, 3, true]); assert.deepEqual(plain(now.body), [{id:'b', date:'2026-12-25', weight:111}]);
  assert.match(api.mailboxClash(api.mailboxRow(mail('운동', '9천 보'))), /이미 있어요 · 5,000보/);
});
test('a taken mail stays taken after the record is edited, and is not saved twice', () => {
  box.set(fresh()); const w = mail('체중', '112kg'), s = mail('공부', '회계 30분'); api.mailboxTakeMany([w, s, w, s]);
  const now = box.get(); assert.equal(now.body.length, 1); assert.equal(now.studyCheckins.length, 1); now.body[0].weight = 110; assert.ok(api.mailboxIsDup(w)); assert.ok(api.mailboxIsDup(s));
});
test('if saving fails nothing is kept', () => {
  box.set(fresh()); ok = false; api.mailboxTakeMany([mail('체중', '112kg'), mail('맛집', '골목 국수')]); ok = true;
  assert.deepEqual(plain([box.get().body, box.get().travelPlaces]), [[], []]);
});
