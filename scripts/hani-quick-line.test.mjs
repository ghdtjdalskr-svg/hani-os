// 한 줄 기록: 적힌 것만 읽고, 이미 있는 기록은 덮어쓰지 않아요.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = main.indexOf(a), j = main.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return main.slice(i, j); };
const body = cut('const mailboxSkipped=new Set()', 'async function mailboxLoad(') + cut('const QUICK_KINDS=', 'let quickChosen=');
const box = vm.createContext({console, structuredClone, STUDY_CHECKIN_KINDS:[['교재'], ['문제'], ['오답'], ['실기']], n:v => Number(v) || 0, uid:() => 'u', today:() => '2026-12-26', won:v => v.toLocaleString() + '원', intakeNormText:s => String(s || '').trim().toLowerCase(), intakeDuplicateInfo:() => '', validateEntryDates:() => '', intakeBuildOne:(t, d) => d});
vm.runInContext('let state={};function intakeApplyRow(r){({exercise:state.exercise,body:state.body,travelPlace:state.travelPlaces})[r.target].push({id:uid(),...r.data})}\n' + body + '\nglobalThis.set=s=>{state=s};globalThis.get=()=>state;globalThis.api={quickLineRead,mailboxApply}', box);
const {api} = box, plain = v => JSON.parse(JSON.stringify(v ?? null));
const fresh = () => ({exercise:[], body:[], studyCheckins:[], travelPlaces:[], meta:{}});
const read = (s, k) => plain(api.quickLineRead(s, k));

test('사람이 적는 말투로 종류를 맞혀요', () => {
  box.set(fresh());
  for (const [line, kind] of [['8천보', '운동'], ['어제 12,000보 걸었어', '운동'], ['턱걸이 10개', '운동'], ['벤치프레스 60kg 5회', '운동'], ['3km 러닝', '운동'], ['112.4kg', '체중'], ['체중 112.4', '체중'], ['영어 30분', '공부'], ['컴활 1시간 반 공부했어', '공부'], ['골목국수 별점 4.5', '맛집'], ['망원 카페 다녀왔어', '맛집'], ['반도체 삼국지 다 읽었어', '책'], ['듄 파트2 봤어', '영화'], ['흑백요리사 3화까지 봤어', '드라마'], ['에어팟 30만원 사고 싶어', '위시'], ['내일 보고서 제출', '할 일'], ['우유 사기', '할 일'], ['회의 30분', '할 일'], ['보험 서류 30분까지 제출', '할 일']]) assert.equal(read(line).kind, kind, line);
});
test('숫자와 날짜는 적힌 그대로 읽어요', () => {
  box.set(fresh());
  assert.deepEqual([read('어제 12,000보 걸었어').row.data.steps, read('어제 12,000보 걸었어').row.data.date], [12000, '2026-12-25']);
  assert.deepEqual([read('턱걸이 10개').row.data.strength, read('턱걸이 10개').row.data.note, read('턱걸이 10개').row.data.steps], [true, '근력 · 턱걸이 10개', 0]);
  assert.deepEqual([read('112.4kg').row.data.weight, read('체중 112.4 체지방 28').row.data.fat], [112.4, 28]);
  assert.deepEqual([read('컴활 1시간 반 공부했어').row.data.subject, read('컴활 1시간 반 공부했어').row.data.minutes], ['컴활', 90]);
  assert.deepEqual([read('골목국수 별점 4.5').row.data.name, read('골목국수 별점 4.5').row.data.rating], ['골목국수', 4.5]);
  assert.deepEqual([read('반도체 삼국지 다 읽었어').row.data.title, read('반도체 삼국지 다 읽었어').row.data.status, read('반도체 삼국지 읽고 싶어').row.data.status], ['반도체 삼국지', 'read', 'wish']);
  assert.deepEqual([read('흑백요리사 3화까지 봤어').row.data.title, read('흑백요리사 3화까지 봤어').row.data.review], ['흑백요리사', '3화까지']);
  assert.deepEqual([read('에어팟 30만원 사고 싶어').row.data.name, read('에어팟 30만원 사고 싶어').row.data.price], ['에어팟', 300000]);
  assert.deepEqual([read('내일 보고서 제출').row.data.text, read('내일 보고서 제출').row.data.due], ['보고서 제출', '2026-12-27']);
  assert.equal(read('1월 3일까지 세금 신고').row.data.due, '2027-01-03');
  assert.equal(read('12월 31일 5000보').row.data.date, '2025-12-31');
  assert.equal(read('우유 사기').row.data.due, '');
});
test('못 읽은 줄은 담지 않고 까닭을 말해요', () => {
  box.set(fresh());
  for (const [line, why] of [['커피 4500', /가계부/], ['점심 12,000원', /가계부/], ['2월 30일 회의', /없는 날짜/], ['내일 8000보', /아직 안 온/], ['999999보', /너무 커요/]]) { const r = read(line); assert.match(r.why, why, line); assert.equal(r.row, undefined, line); }
  assert.equal(read('   '), null);
  assert.match(read('영어', '공부').why, /몇 분/);
  assert.equal(read('영어 30분', '할 일').row.data.text, '영어 30분');
});
test('있는 기록은 덮어쓰지 않고, 표시도 남기지 않아요', () => {
  box.set({...fresh(), exercise:[{id:'a', date:'2026-12-26', steps:7000, distance:0, strength:false, note:'내 메모'}], body:[{id:'b', date:'2026-12-26', weight:112}]});
  assert.match(read('9000보').same, /이미 있어요/);
  assert.match(read('111kg').same, /이미 있어요/);
  const r = api.quickLineRead('턱걸이 10개');assert.equal(r.same, '');api.mailboxApply(r.item, r.row);
  const row = plain(box.get().exercise[0]);
  assert.deepEqual([row.steps, row.note, row.strength, 'mailIds' in row, box.get().exercise.length], [7000, '내 메모', true, false, 1]);
  const s = api.quickLineRead('영어 30분');api.mailboxApply(s.item, s.row);
  assert.equal('mailIds' in box.get().studyCheckins[0], false);
  api.mailboxApply({...s.item, id:'f'.repeat(32)}, s.row);assert.deepEqual(plain(box.get().studyCheckins[1].mailIds), ['f'.repeat(32)]);
});
