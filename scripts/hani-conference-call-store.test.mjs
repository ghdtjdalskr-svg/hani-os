// Conference call notes: storage only. Runs the real functions from hani-main.js with made-up data.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
const between = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return source.slice(i, j); };
const core = between('// 컨퍼런스 콜: 담당자와 논의한 글.', 'const CONFERENCE_CALL_PEOPLE=');
const months = between('function earningsMonths(', 'function earningsAggregate(');

function setup({ notes, ok = true, throws = false } = {}) {
  const ctx = vm.createContext({ document: { querySelectorAll: () => [] }, cloudUser: { id: 'owner-a' }, loginGateUnlocked: true, cloudSyncBusy: false, cloudApplyingRemote: false, verified: true, calls: 0, ok, throws, written: null });
  vm.runInContext(`var state={books:[{id:'b1',title:'예시 책'}],meta:{}};function goalPeriodReadContext(){return verified?{}:null}
    function save(){calls++;if(throws)throw Error('boom');if(!ok)return {ok:false};written=JSON.stringify(state);return {ok:true}}
    ${months}\n${core}\nvar MAX=CONFERENCE_CALL_MAX;`, ctx);
  if (notes !== undefined) ctx.state.conferenceCallNotes = vm.runInContext(`(${JSON.stringify(notes)})`, ctx);
  return ctx;
}
const plain = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const ticket = (c, staff = 'hina', kind = 'quarterly', period = '2026-Q4') => c.conferenceCallTicket(kind, period, staff);
const row = (text, extra = {}) => ({ kind: 'quarterly', period: '2026-Q4', staff: 'hina', text, savedAt: '2026-12-28T01:00:00.000Z', ...extra });

test('reading, drafting and opening a preview never create the field or save', () => {
  const c = setup();
  c.conferenceCallNote('quarterly', '2026-Q4', 'hina'); c.conferenceCallNotesIn('annual', '2026'); c.conferenceCallDraft('quarterly', '2026-Q4', 'hina').text = '쓰던 글'; ticket(c); c.conferenceCallInvalidate();
  assert.equal(Object.hasOwn(c.state, 'conferenceCallNotes'), false); assert.equal(c.calls, 0);
  for (const name of ['const freshState=()=>({', 'function normalizeState(', 'function validateStoredRecords(', 'function cloudHasMeaningfulLocalData(']) {
    const start = source.indexOf(name), end = source.indexOf('\n}', start); assert.ok(start > 0 && end > start, name);
    assert.ok(!source.slice(start, end).includes('conferenceCallNotes'), name);
  }
});

test('first save keeps the text exactly and changes nothing else', () => {
  const c = setup(), text = '  첫 줄\n<script>alert(1)</script> 🎤 ';
  const books = plain(c.state.books), r = c.conferenceCallSave(ticket(c), text);
  assert.equal(r.code, 'SAVED'); assert.equal(c.calls, 1); assert.ok(!/Cloud에 저장/.test(r.message));
  const [saved, ...others] = plain(c.state.conferenceCallNotes);
  assert.deepEqual(others, []); assert.deepEqual(Object.keys(saved), ['kind', 'period', 'staff', 'text', 'savedAt']);
  assert.equal(saved.text, text); assert.deepEqual(plain(c.state.books), books);
  assert.deepEqual(Object.keys(plain(c.state)).sort(), ['books', 'conferenceCallNotes', 'meta']);
});

test('a new text keeps one previous text, and going back twice returns to the start', () => {
  const c = setup();
  for (const text of ['하나', '둘', '셋']) assert.equal(c.conferenceCallSave(ticket(c), text).code, 'SAVED');
  const start = plain(c.state.conferenceCallNotes);
  assert.equal(start.length, 1); assert.equal(start[0].text, '셋'); assert.equal(start[0].previous.text, '둘'); assert.equal(start[0].previous.previous, undefined);
  assert.equal(c.conferenceCallRestore(ticket(c)).code, 'SAVED'); assert.equal(c.state.conferenceCallNotes[0].text, '둘');
  assert.equal(c.conferenceCallRestore(ticket(c)).code, 'SAVED'); assert.deepEqual(plain(c.state.conferenceCallNotes), start);
});

test('saving the same text again does not push out the previous text', () => {
  const c = setup(); c.conferenceCallSave(ticket(c), '하나'); c.conferenceCallSave(ticket(c), '둘');
  const before = plain(c.state.conferenceCallNotes), calls = c.calls;
  assert.equal(c.conferenceCallSave(ticket(c), '둘').ok, false);
  assert.equal(c.calls, calls); assert.deepEqual(plain(c.state.conferenceCallNotes), before);
});

test('empty and too long texts are refused, and 1,500 characters fit (emoji count as one)', () => {
  const c = setup();
  for (const text of ['', ' \n\t', null, undefined, 5]) assert.equal(c.conferenceCallSave(ticket(c), text).code, 'EMPTY');
  assert.equal(c.conferenceCallSave(ticket(c), '가'.repeat(c.MAX + 1)).code, 'TOO_LONG');
  assert.equal(c.calls, 0); assert.equal(Object.hasOwn(c.state, 'conferenceCallNotes'), false);
  assert.equal(c.conferenceCallSave(ticket(c), '🎤'.repeat(c.MAX)).code, 'SAVED');
});

test('a failed save puts everything back, even when the field did not exist', () => {
  for (const options of [{ ok: false }, { throws: true }]) {
    const first = setup(options);
    assert.equal(first.conferenceCallSave(ticket(first), '글').code, 'SAVE_FAILED');
    assert.equal(Object.hasOwn(first.state, 'conferenceCallNotes'), false);
    const c = setup({ ...options, notes: [row('원래 글', { previous: { text: '이전', savedAt: '2026-12-27T01:00:00.000Z' } })] });
    const reference = c.state.conferenceCallNotes, before = plain(reference);
    assert.equal(c.conferenceCallSave(ticket(c), '새 글').code, 'SAVE_FAILED');
    assert.equal(c.conferenceCallRestore(ticket(c)).code, 'SAVE_FAILED');
    assert.equal(c.state.conferenceCallNotes, reference); assert.deepEqual(plain(c.state.conferenceCallNotes), before);
  }
});

test('odd rows are never shown, changed or removed, and a non-array is left alone', () => {
  const odd = [null, 'text', { kind: 'future', anything: [1] }, row(''), row('긴 글'.repeat(800)), row('날짜 없음', { savedAt: 'x' }), { ...row('다른 사람'), staff: 'taeo' }, { ...row('없는 기간'), period: '2026-Q5' }];
  const c = setup({ notes: odd });
  assert.deepEqual(plain(c.conferenceCallNotesIn('quarterly', '2026-Q4')), []);
  assert.equal(c.conferenceCallSave(ticket(c), '새 글').code, 'SAVED');
  assert.deepEqual(plain(c.state.conferenceCallNotes).slice(0, odd.length), odd); assert.equal(c.state.conferenceCallNotes.length, odd.length + 1);
  for (const broken of [{ a: 1 }, 'x', null]) {
    const b = setup({ notes: broken });
    assert.equal(b.conferenceCallNote('quarterly', '2026-Q4', 'hina'), null);
    assert.equal(b.conferenceCallSave(ticket(b), '글').code, 'BAD_STORE'); assert.equal(b.calls, 0); assert.deepEqual(plain(b.state.conferenceCallNotes), broken);
  }
});

test('unknown fields on a saved row survive, and a broken previous text is not restored', () => {
  const c = setup({ notes: [row('글', { later: { keep: true }, previous: { text: 7 } })] });
  assert.equal(c.conferenceCallNote('quarterly', '2026-Q4', 'hina').previous, undefined);
  assert.equal(c.conferenceCallRestore(ticket(c)).ok, false); assert.equal(c.calls, 0);
  assert.equal(c.conferenceCallSave(ticket(c), '새 글').code, 'SAVED'); assert.deepEqual(plain(c.state.conferenceCallNotes[0].later), { keep: true });
});

test('people, periods, and quarterly and annual texts stay separate', () => {
  const c = setup();
  c.conferenceCallSave(ticket(c, 'hina'), '분기 히나'); c.conferenceCallSave(ticket(c, 'haru'), '분기 하루');
  c.conferenceCallSave(ticket(c, 'hina', 'annual', '2026'), '연간 히나'); c.conferenceCallSave(ticket(c, 'hina', 'quarterly', '2027-Q1'), '다음 분기');
  assert.deepEqual(plain(c.conferenceCallNotesIn('quarterly', '2026-Q4')).map(x => [x.staff, x.text]), [['hina', '분기 히나'], ['haru', '분기 하루']]);
  assert.deepEqual(plain(c.conferenceCallNotesIn('annual', '2026')).map(x => x.text), ['연간 히나']);
  for (const [kind, period, staff] of [['monthly', '2026-12', 'hina'], ['annual', '2026-Q4', 'hina'], ['quarterly', '2026', 'hina'], ['quarterly', '2026-Q4', 'hani'], ['quarterly', '2026-Q4', '__proto__']])
    assert.equal(c.conferenceCallSave(c.conferenceCallTicket(kind, period, staff), '글').code, 'NOT_READY');
  assert.equal(c.calls, 4);
});

test('an old preview cannot save after the text, account, lock or sync state changed', () => {
  const c = setup({ notes: [row('원래')] }), old = ticket(c);
  assert.equal(c.conferenceCallSave(ticket(c), '먼저 저장').code, 'SAVED');
  assert.equal(c.conferenceCallSave(old, '늦은 글').code, 'CHANGED'); assert.equal(c.conferenceCallRestore(old).code, 'CHANGED');
  const blocked = (change, undo, code = 'NOT_READY') => { const t = ticket(c); change(); assert.equal(c.conferenceCallSave(t, '막혀야 하는 글').code, code); assert.equal(c.conferenceCallRestore(t).code, code); undo(); };
  blocked(() => { c.cloudUser = { id: 'owner-b' }; }, () => { c.cloudUser = { id: 'owner-a' }; });
  blocked(() => { c.cloudUser = null; }, () => { c.cloudUser = { id: 'owner-a' }; });
  blocked(() => { c.loginGateUnlocked = false; }, () => { c.loginGateUnlocked = true; });
  blocked(() => { c.cloudSyncBusy = true; }, () => { c.cloudSyncBusy = false; }, 'BUSY');
  blocked(() => { c.cloudApplyingRemote = true; }, () => { c.cloudApplyingRemote = false; }, 'BUSY');
  blocked(() => c.conferenceCallInvalidate(), () => {});
  assert.equal(c.calls, 1); assert.equal(c.state.conferenceCallNotes[0].text, '먼저 저장');
});

test('the next person can be saved while the source is being checked again', () => {
  const c = setup(); assert.equal(c.conferenceCallSave(ticket(c, 'hina'), '하나').code, 'SAVED');
  c.verified = false; // what a real save does until Cloud catches up
  assert.equal(c.conferenceCallSave(ticket(c, 'haru'), '둘').code, 'SAVED'); assert.ok(!core.includes('goalPeriodReadContext'));
});

test('unsaved texts are kept per account and cleared on lock, sign-out and account change', () => {
  const c = setup(); c.conferenceCallDraft('quarterly', '2026-Q4', 'hina').text = 'A의 글';
  c.cloudUser = { id: 'owner-b' }; assert.equal(c.conferenceCallDraft('quarterly', '2026-Q4', 'hina').text, '');
  c.cloudUser = { id: 'owner-a' }; assert.equal(c.conferenceCallDraft('quarterly', '2026-Q4', 'hina').text, 'A의 글');
  c.conferenceCallInvalidate(); assert.equal(c.conferenceCallDraft('quarterly', '2026-Q4', 'hina').text, '');
  for (const name of ['function clearLoginGateSession(', 'function lockLoginGate(', 'function showLoginRecoveryGate(']) {
    const start = source.indexOf(name); assert.ok(source.slice(start, start + 420).includes('conferenceCallInvalidate()'), name);
  }
  assert.ok(source.includes('(conferenceCallOwner&&conferenceCallOwner!==session?.user?.id)))conferenceCallInvalidate();'));
});

test('the storage code has one save call and no delete, network, timer or direct storage use', () => {
  assert.equal(core.match(/\bsave\(\)/g).length, 1);
  assert.equal(core.match(/delete target\.conferenceCallNotes/g).length, 1); // only undoes a failed first save
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|cloudClient|setTimeout|setInterval|innerHTML|weeklyBoard|\.splice\(/.test(core));
  const start = source.indexOf('async function earningsAsk('), ask = source.slice(start, source.indexOf('// 컨퍼런스 콜: 담당자와', start));
  assert.ok(start > 0 && !ask.includes('conferenceCall'));
});
