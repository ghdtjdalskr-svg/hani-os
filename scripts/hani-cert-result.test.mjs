import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = main.indexOf(a), j = main.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return main.slice(i, j); };
const code = cut('const CERT_FORM=', 'function renderCertBoard()');
function setup(certificates) {
  const fields = {}, box = {fields, saves:0, state:{certificates}, esc:s => String(s).replace(/</g, '&lt;'), recordIdAttributes:(k, v) => `${k}="${v}"`, $:id => fields[id],
    certificateDays:(c, day) => Math.round((Date.parse(c.examDate) - Date.parse(day)) / 864e5), certificateStatusLabel:v => v, renderCertAsk() {}};
  for (const k of ['EditId', 'Name', 'Issuer', 'Grade', 'ExamDate', 'Status', 'ResultDate', 'Score', 'Result']) fields['certificate' + k] = {value:''};
  // 진짜 저장 버튼처럼: 입력칸 값으로 고치고 칸을 비워요.
  const save = fields.certificateSave = {disabled:false, textContent:'자격증 저장', click() { box.saves++; const v = k => fields['certificate' + k].value, old = certificates.find(c => c.id === v('EditId'));
    Object.assign(old, {name:v('Name'), issuer:v('Issuer'), grade:v('Grade'), examDate:v('ExamDate'), status:v('Status'), resultDate:v('ResultDate'), score:v('Score'), result:v('Result')});
    for (const k of ['EditId', 'Name', 'Issuer', 'Grade', 'ExamDate', 'ResultDate', 'Score', 'Result']) fields['certificate' + k].value = ''; fields.certificateStatus.value = 'planned'; save.textContent = '자격증 저장'; }};
  vm.createContext(box); vm.runInContext(code.replace(/function renderCertAsk\(\)[\s\S]*$/, ''), box); return box;
}
const cert = more => ({id:'a', name:'예시 시험', issuer:'예시 기관', grade:'2급', examDate:'2026-12-06', status:'planned', resultDate:'', score:'', result:'', ...more});

test('시험일이 지나고 결과가 비었을 때만 물어본다', () => {
  const {certAskKind:kind} = setup([]), day = '2026-12-31';
  assert.equal(kind(cert(), day), 'ask'); assert.equal(kind(cert({status:'taken'}), day), 'later');
  assert.equal(kind(cert({status:'taken', resultDate:'2026-12-31'}), day), 'ask');
  for (const no of [{examDate:day}, {examDate:'2027-02-20'}, {examDate:''}, {status:'pass'}, {status:'fail'}, {resultDate:'2027-01-05'}]) assert.equal(kind(cert(no), day), '');
});
test('한 번 누르면 원래 저장 버튼을 거쳐 상태만 바뀌고, 발표일은 지어내지 않는다', () => {
  const c = cert(), box = setup([c]); assert.equal(box.certAskPick('a', 'pass'), true);
  assert.deepEqual({...c}, cert({status:'pass'})); assert.equal(box.saves, 1); assert.equal(box.certAskPick('없음', 'pass'), false); assert.equal(box.saves, 1);
});
test('적던 내용이 있으면 그대로 돌려놓는다', () => {
  const c = cert(), box = setup([c]); box.fields.certificateName.value = '적던 시험'; box.fields.certificateScore.value = '90'; box.certAskPick('a', 'fail');
  assert.equal(c.status, 'fail'); assert.equal(c.name, '예시 시험'); assert.equal(box.fields.certificateName.value, '적던 시험'); assert.equal(box.fields.certificateScore.value, '90'); assert.equal(box.fields.certificateEditId.value, '');
});
test('저장 중이면 아무것도 바꾸지 않고, 새 저장 길도 없다', () => {
  const c = cert(), box = setup([c]); box.fields.certificateSave.disabled = true; box.fields.certificateName.value = '적던 시험';
  assert.equal(box.certAskPick('a', 'pass'), false); assert.equal(c.status, 'planned'); assert.equal(box.fields.certificateName.value, '적던 시험');
  assert.doesNotMatch(code, /commit\(|save\(|localStorage|\.status=[^=]/);
});
test('이름의 꺾쇠는 글자로만 보인다', () => assert.match(setup([]).certAskMarkup([cert({name:'<b>x'})], null), /&lt;b>x 결과 나왔어요\?/));
