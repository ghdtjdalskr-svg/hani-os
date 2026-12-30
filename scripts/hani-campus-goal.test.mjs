// 대학교 학점 목표 · 등굣길 · 성적 버튼: 계산 규칙과 「새 저장 경로 없음」을 지켜요. 숫자와 과목은 모두 예시예요.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), main = fs.readFileSync(path.join(root, 'hani-main.js'), 'utf8');
const block = main.slice(main.indexOf('// 대학교 목표 카드'), main.indexOf('// ===== v2.9.0 Travel MVP')), care = main.match(/^function careWeekStart\(.*$/m)[0];
let goals = {2027:{gpa1:4, gpa2:4}};
const c = vm.createContext({n:v => Number(v) || 0, esc:String, campusDday:() => 'D-9', HaniYearGoals:{targetYear:d => Number(d.slice(0, 4)) + (d.slice(5) >= '12-28' ? 1 : 0), goals:(s, y) => goals[y] || {}}});
vm.runInContext(care + '\n' + block + ';globalThis.api={campusNeed,campusScale,campusTermKey,campusRoad,campusWeekNo,campusGoalData,campusGoalMarkup,campusGoalLine,CAMPUS_STEPS}', c);
const {campusNeed, campusScale, campusTermKey, campusRoad, campusWeekNo, campusGoalData, campusGoalMarkup, campusGoalLine, CAMPUS_STEPS} = c.api, plain = v => JSON.parse(JSON.stringify(v));
const C = (credits, gradePoint = null, grade = '', curriculum = []) => ({id:'c' + credits + gradePoint, name:'예시', credits, gradePoint, grade, curriculum});

test('남은 과목 평균은 학점을 곱해서 셈하고, 통과(P) 과목은 빼요', () => {
  assert.deepEqual(plain(campusNeed([C(3, 4.5), C(3, 3.5), C(3), C(1, null, 'P')], 4, 4.5)), {kind:'need', left:1, need:4});
  assert.equal(campusNeed([C(3, 3), C(3), C(3)], 4, 4.5).need, 4.5);
  assert.deepEqual(plain(campusNeed([C(3, 3), C(3)], 4, 4.5)), {kind:'over', left:1, best:3.75});
  assert.equal(campusNeed([C(2, 3), C(3), C(3)], 4, 4.5).need, 4.34, '모자라지 않게 올림');
  assert.equal(campusNeed([C(3, 4)], 4, 4.5).kind, 'done'); assert.equal(campusNeed([C(3, 3.5)], 4, 4.5).kind, 'miss');
  assert.equal(campusNeed([C(1), C(30, 4.5)], 4, 4.5).kind, 'safe'); assert.equal(campusNeed([], 4, 4.5).kind, 'none'); assert.equal(campusNeed([C(3)], 0, 4.5).kind, 'none');
});
test('성적표가 4.3 만점이면 그 기준을 따라가요', () => {
  assert.equal(campusScale({}), 4.5); assert.equal(campusScale({campusSemesters:[{courses:[C(3, 4.5, 'A+')]}]}), 4.5); assert.equal(campusScale({campusSemesters:[{courses:[C(3, 4.3, 'A+')]}]}), 4.3);
});
test('학기 이름에서 해와 학기를 읽어요', () => {
  assert.deepEqual(plain(['2027-1', '2027년 2학기', '여름 계절'].map(campusTermKey)), [{year:2027, half:1}, {year:2027, half:2}, null]);
});
test('등굣길은 모든 과목을 들은 주까지 걷고, 학기가 끝나면 시계탑에 서요', () => {
  const w = (...d) => d.map((done, i) => ({week:String(i + 1), done})), sem = {startDate:'2027-03-02', endDate:'2027-06-20', courses:[C(3, null, '', w(true, true, false)), C(2, null, '', w(true, false))]};
  const r = campusRoad(sem, '2027-03-17'); assert.deepEqual([r.now, r.at, r.weeks[1].done, r.weeks[1].all, r.ended], [3, 1, 1, 2, false]);
  assert.equal(campusRoad(sem, '2027-07-01').at, 15); assert.equal(campusRoad(sem, '2027-02-20').before, true); assert.equal(campusWeekNo({}, '2027-03-17'), 0);
});
test('지난 학기에는 다음 학기 목표를 보여 주고, 없는 숫자는 지어내지 않아요', () => {
  const old = {id:'a', term:'2026-2', status:'active', courses:[C(3, 3.5, 'B+')]}, d = campusGoalData({campusSemesters:[old]}, old, '2026-12-30');
  assert.deepEqual([d.goal, d.next?.label, campusGoalLine(d)], [0, '2027년 1학기', '2027년 1학기 목표는 4.0이에요']);
  goals = {}; const blank = {id:'b', term:'2027-1', courses:[]}, html = campusGoalMarkup(campusGoalData({campusSemesters:[blank]}, blank, '2027-03-02'));
  assert.match(html, /data-cg="goal"/); assert.doesNotMatch(html, /NaN|undefined|null/);
});
test('걸음 자리는 15개이고 왼쪽에서 오른쪽으로 가요', () => {
  assert.equal(CAMPUS_STEPS.length, 15); for (let i = 1; i < 15; i++) assert.ok(CAMPUS_STEPS[i][0] > CAMPUS_STEPS[i - 1][0]);
  for (const f of ['road-v1.webp', 'hina-campus-v1.webp']) assert.ok(fs.existsSync(path.join(root, 'content/worlds/campus', f)), f);
});
test('읽기만 해요: 저장은 기존 저장 버튼과 수강 완료 기능이 맡아요', () => {
  assert.doesNotMatch(block, /commit\(|save\(|localStorage|supabase|fetch\(/); assert.match(block, /\.campus-grade-save"\)\.click\(\)/); assert.match(block, /careCampusComplete\(/);
});
