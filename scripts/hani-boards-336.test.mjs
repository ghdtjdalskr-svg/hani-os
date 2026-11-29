import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

function extractSlice(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, `Start marker not found: ${startMarker}`);
  const end = source.indexOf(endMarker, start);
  assert.ok(end > start, `End marker not found: ${endMarker}`);
  return source.slice(start, end);
}

test('A: hani-development-history-v1.js has single <details> for 변경 내용', () => {
  const src = read('hani-development-history-v1.js');
  const rowLine = src.split(/\r?\n/).find(l => l.includes('const row=entry=>'));
  assert.ok(rowLine, 'row template line must exist');
  assert.equal((rowLine.match(/<details class="activity-trend-info">/g) || []).length, 1);
  assert.equal((rowLine.match(/<\/details>/g) || []).length, 1);
});

test('B: exercise mobile card order moves .card.sidec to top below 650px without touching diet', () => {
  const css = read('hani-design-system.css');
  const html = read('index.html');
  assert.match(css, /@media\(max-width:650px\)\{[\s\S]*?#app #diet>\.grid\{[\s\S]*?#app #diet>\.grid>\.body-quick-input\{order:-2;width:100%\}[\s\S]*?#app #exercise>\.grid\{display:flex;flex-direction:column\}[\s\S]*?#app #exercise>\.grid>\.card\.sidec\{order:-1;width:100%\}/);
  const exerciseBlock = extractSlice(html, '<section id="exercise" class="view">', '<!-- BEGIN PROCRASTINATION VIEW -->');
  assert.ok(exerciseBlock.includes('<div class="card sidec">'), 'exercise sidec card must exist');
});

test('C: tomorrow date helper handles month-end, leap year, year-end, and empty due behavior', () => {
  const html = read('index.html');
  const js = read('hani-main.js');
  for (const id of ['taskDueToday', 'taskDueTomorrow', 'taskDueNone']) {
    assert.match(html, new RegExp(`<button[^>]+id="${id}"[^>]+type="button"|<button[^>]+type="button"[^>]+id="${id}"`));
  }

  const offsetFn = extractSlice(js, 'function taskDueOffsetDay(', 'function applyTaskDueInput(');
  const dueHelpers =
    extractSlice(js, 'function taskUniversityScheduleMeta(', '// HANI OS · Google Calendar Sync') +
    '\n' +
    extractSlice(js, 'function taskCalendarEligible(', 'function taskCalendarSignature(');

  const ctx = vm.createContext({
    today: () => '2026-12-31',
    intakeDate: () => '',
    intakeText: s => String(s || ''),
    esc: s => String(s || ''),
    campusActiveSemester: () => null,
    state: { campusSemesters: [] }
  });
  vm.runInContext(offsetFn + '\n' + dueHelpers, ctx);

  assert.equal(ctx.taskDueOffsetDay(0, '2026-11-30'), '2026-11-30');
  assert.equal(ctx.taskDueOffsetDay(1, '2026-11-30'), '2026-12-01');
  assert.equal(ctx.taskDueOffsetDay(1, '2026-01-31'), '2026-02-01');
  assert.equal(ctx.taskDueOffsetDay(1, '2026-02-28'), '2026-03-01');
  assert.equal(ctx.taskDueOffsetDay(1, '2024-02-28'), '2024-02-29');
  assert.equal(ctx.taskDueOffsetDay(1, '2026-12-31'), '2027-01-01');

  const undated = { id: 't1', text: '기한 없는 일', due: '', done: false };
  assert.equal(ctx.taskEffectiveDate(undated), '9999');
  assert.equal(ctx.taskScheduleLabel(undated), '마감일 없음');
  assert.equal(ctx.taskCalendarEligible(undated), false);
});

test('D: diary mood buttons match 7 select values and sync across click, select change, reset, edit', () => {
  const html = read('index.html');
  const js = read('hani-main.js');
  const selectSlice = extractSlice(html, '<select id="diaryMood">', '</select>');
  const selectValues = [...selectSlice.matchAll(/value="([^"]+)"/g)].map(m => m[1]);
  const pickerSlice = extractSlice(html, '<div class="diary-mood-picker"', '</div><select id="diaryMood">');
  const buttonValues = [...pickerSlice.matchAll(/data-diary-mood="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(buttonValues, selectValues);
  assert.equal(selectValues.length, 7);

  const diaryLogic = extractSlice(js, 'const DIARY_MOODS=', 'async function deleteDiary(');
  const buttons = selectValues.map(v => {
    const attrs = { 'aria-pressed': 'false' };
    const classes = new Set();
    return {
      dataset: { diaryMood: v },
      setAttribute(k, val) { attrs[k] = String(val); },
      getAttribute(k) { return attrs[k]; },
      classList: { toggle(k, on) { if (on) classes.add(k); else classes.delete(k); }, has(k) { return classes.has(k); } }
    };
  });
  const elements = {
    diaryMoodPicker: { querySelectorAll: () => buttons },
    diaryMood: { value: 'happy' },
    diaryEditId: { value: '' },
    diaryDate: { value: '' },
    diaryTitle: { value: '' },
    diaryContent: { value: '' },
    saveDiary: { textContent: '' },
    diary: { scrollIntoView() {} }
  };
  let saveCalls = 0;
  const ctx = vm.createContext({
    $: id => elements[id] || null,
    esc: s => String(s ?? ''),
    recordIdAttributes: () => '',
    today: () => '2026-11-30',
    closeModal: () => {},
    save: () => { saveCalls += 1; },
    commit: () => { saveCalls += 1; return true; },
    state: { diaries: [{ id: 'd1', date: '2026-11-29', mood: 'calm', title: 't', content: 'c' }] }
  });
  vm.runInContext(diaryLogic, ctx);

  ctx.syncDiaryMoodPicker('sad');
  assert.equal(elements.diaryMood.value, 'sad');
  assert.equal(buttons.find(b => b.dataset.diaryMood === 'sad').getAttribute('aria-pressed'), 'true');
  assert.equal(buttons.filter(b => b.getAttribute('aria-pressed') === 'true').length, 1);

  ctx.editDiary('d1');
  assert.equal(elements.diaryMood.value, 'calm');
  assert.equal(buttons.find(b => b.dataset.diaryMood === 'calm').getAttribute('aria-pressed'), 'true');

  ctx.resetDiaryForm();
  assert.equal(elements.diaryMood.value, 'happy');
  assert.equal(buttons.find(b => b.dataset.diaryMood === 'happy').getAttribute('aria-pressed'), 'true');
  assert.equal(saveCalls, 0);
});

test('E: ledger detail edit button reuses data-ledger-edit without duplicate handlers or new save code', () => {
  const html = read('index.html');
  const js = read('hani-main.js');
  assert.match(html, /id="ledgerDetailEditBtn"[^>]*data-ledger-edit=""|data-ledger-edit=""[^>]*id="ledgerDetailEditBtn"/);
  assert.ok(html.includes('id="ledgerExitEdit"'));
  const renderLedgerSlice = extractSlice(js, 'function renderLedger(){', 'function drawLedgerTrend(');
  assert.ok(renderLedgerSlice.includes('ledgerDetailEditBtn'));
  assert.ok(renderLedgerSlice.includes('!editing&&items.length>0'));
  assert.equal(renderLedgerSlice.includes('addEventListener("click"'), false);
});

test('F: step journey uses entered km only, with correct stop boundaries, and saves nothing', () => {
  const html = read('index.html'), js = read('hani-main.js');
  assert.ok(html.includes('id="exerciseStepJourney"'));
  let saves = 0;
  const ctx = vm.createContext({ n: v => Number(v) || 0, esc: s => String(s ?? ''), save: () => { saves++; }, commit: () => { saves++; } });
  vm.runInContext(extractSlice(js, 'const STEP_JOURNEY_STOPS=', 'function renderExercise(){') + ';globalThis.STOPS=STEP_JOURNEY_STOPS', ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.STOPS)), [['수원', 34], ['천안', 84], ['대전', 140], ['대구', 238], ['부산', 325]]);
  const at = km => ctx.stepJourney([{ distance: km, steps: 1000 }]);
  const empty = ctx.stepJourney([]);
  assert.equal(empty.km, 0); assert.equal(empty.reached, 0); assert.match(empty.line, /시작돼요/);
  const stepsOnly = ctx.stepJourney([{ steps: 8500, distance: 0 }, { steps: 100 }]);
  assert.equal(stepsOnly.km, 0); assert.equal(stepsOnly.missing, 2);
  assert.match(ctx.stepJourneyMarkup(stepsOnly), /걸음 수만 있는 2일은 빠졌어요/);
  assert.equal(at(33.99).reached, 0); assert.equal(at(33.99).next, '수원');
  assert.doesNotMatch(at(33.99).line, /약 0km/);
  assert.equal(at(34).reached, 1); assert.equal(at(34).next, '천안'); assert.match(at(34).line, /수원까지 왔어요! 천안까지 약 50km/);
  assert.equal(at(324.9).reached, 4); assert.equal(at(324.9).next, '부산');
  assert.equal(at(325).reached, 5); assert.equal(at(325).next, null); assert.match(at(325).line, /부산까지 완주/);
  assert.equal(at(900).reached, 5);
  assert.equal(ctx.stepJourney([{ distance: 0.1 }, { distance: 0.2 }]).km, 0.3);
  assert.equal((ctx.stepJourneyMarkup(at(84)).match(/is-reached/g) || []).length, 2);
  assert.equal(saves, 0);
});
