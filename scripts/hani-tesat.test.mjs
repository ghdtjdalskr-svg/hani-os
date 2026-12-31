import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
const study = fs.readFileSync(new URL('../hani-study-v02984.js', import.meta.url), 'utf8');
const cut = (source, from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return source.slice(i, j); };

const rounds = vm.createContext({ today: () => '2026-12-26', esc: String });
vm.runInContext(cut(main, 'const TESAT_ROUNDS=', 'function tesatCertClick(') + ';globalThis.R=TESAT_ROUNDS', rounds);

test('2027년 회차는 접수, 시험, 발표 순서가 맞고 토요일이에요', () => {
  assert.equal(rounds.R.length, 8);
  rounds.R.forEach(([no, exam, open, close, result], i) => {
    assert.equal(no, 111 + i);
    assert.ok(open < close && close < exam && exam < result, `${no}회`);
    assert.equal(new Date(exam + 'T12:00:00Z').getUTCDay(), 6, `${no}회 요일`);
  });
});

test('접수가 끝난 회차는 빠지고, 남은 회차가 없으면 줄도 없어요', () => {
  assert.deepEqual([...rounds.tesatRoundsOpen('2026-12-26')].map(r => r[0]), [111, 112, 113, 114]);
  assert.equal(rounds.tesatRoundsOpen('2027-02-08')[0][0], 111);
  assert.equal(rounds.tesatRoundsOpen('2027-02-09')[0][0], 112);
  assert.equal(rounds.tesatRoundsMarkup('x', '2028-01-01'), '');
  assert.match(rounds.tesatRoundsMarkup('x', '2026-12-26'), /2\/20<\/b><small>접수 중 ~2\/8[\s\S]*3\/27<\/b><small>접수 2\/23부터/);
});

const engine = vm.createContext({});
vm.runInContext(cut(study, 'function projectFocusAreas(', 'function normalizeProject(') + cut(study, 'function isBasicEconomyProject(', 'function newsMaterialMinimum('), engine);

test('문제 배합은 실제 시험의 30 · 30 · 20 비율을 따라요', () => {
  assert.deepEqual({ ...engine.tesatContract(20).area_target }, { 경제이론: 8, 시사경제: 7, 상황판단: 5 });
  for (const size of [5, 10, 15, 20]) {
    const target = Object.values(engine.tesatContract(size).area_target);
    assert.equal(target.reduce((a, b) => a + b, 0), size);
    assert.ok(target.every(n => n > 0));
  }
});

test('TESAT만 새 배합을 쓰고, 다른 프로젝트는 그대로예요', () => {
  const tesat = { name: 'TESAT', category: 'economy', focusAreas: ['경제이론', '시사경제', '상황판단'] };
  assert.equal(engine.isTesatProject(tesat), true);
  assert.equal(engine.isTesatProject({ name: '테샛 2급', category: 'economy' }), true);
  assert.equal(engine.isTesatProject({ name: '경제 기초', category: 'economy' }), false);
  assert.equal(engine.isTesatProject({ name: 'JLPT N3', category: 'jlpt' }), false);
  assert.equal(engine.usesBasicNewsBalance(tesat), false);
  assert.equal(engine.hasNewsFocus(tesat), true);
});

test('공부에 적은 시험일은 홈에 접수 마감까지 알려 주고, 자격증에 등록하면 겹치지 않는다', () => {
  const box = {today:() => '2026-12-31', state:{learningProjects:[{name:'TESAT', status:'active', examDate:'2027-02-20'}, {name:'쉬는 공부', status:'archived', examDate:'2027-03-01'}, {name:'지난 시험', status:'active', examDate:'2026-12-06'}, {name:'날짜 없음', status:'active'}, null]}};
  vm.createContext(box); vm.runInContext(cut(main, 'const TESAT_ROUNDS=', 'const CERT_STEPS=['), box);
  const plain = day => JSON.parse(JSON.stringify(box.studyExamDays(day)));
  assert.deepEqual(plain('2026-12-31'), [{d:'2027-02-20', name:'TESAT'}, {d:'2027-02-08', name:'TESAT 접수 마감'}]);
  assert.deepEqual(plain('2027-02-09'), [{d:'2027-02-20', name:'TESAT'}]); assert.deepEqual(plain('2027-02-21'), []);
  box.state.certificates = [{examDate:'2027-02-20'}]; assert.deepEqual(plain('2026-12-31'), []);
  assert.match(main, /studyExamDays\?\.\(day\)\|\|\[\]\),"자격증"\)/);
});
