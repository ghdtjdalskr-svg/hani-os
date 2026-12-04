import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const pick = (src, a, b) => {
  const start = src.indexOf(a);
  const end = b ? src.indexOf(b, start) : src.length;
  assert.ok(start >= 0 && end > start, `anchor missing: ${a}`);
  return src.slice(start, end);
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const won = v => Number(v).toLocaleString('ko-KR') + '원';

test('Rank 5: home Data Hub controls expose chip status + ⓘ fold and preserve verification DOM ids', () => {
  const html = read('index.html');
  assert.match(html, /class="sub home-source-controls">[\s\S]*?<span class="ds-chip" id="dataHubStatus"/);
  assert.match(html, /<details class="home-source-detail ds-info-fold"><summary>ⓘ 기준 보기<\/summary>/);
  for (const id of ['dataHubMonth', 'dataHubStatus', 'dataHubRefresh', 'dataHubPeriod', 'dataHubPeriodHelp', 'dataHubLatestRecord', 'lifeMarketBasis']) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  }
});

test('Rank 6: procrastination folds .pb-note and renders 5-segment .pb-gauge via existing dataset.level with 0 writes', () => {
  const html = read('index.html');
  assert.match(html, /<details class="ds-info-fold pb-note-fold"><summary>ⓘ 삐짐 단계 · 기준 안내<\/summary><p class="pb-note">/);

  const src = read('hani-procrastination-board.js');
  const writes = [];
  const cards = new Map();
  const count = {textContent: ''};
  const mkNode = () => ({textContent: '', dataset: {}, onclick: null, attributes: {}, setAttribute(k, v) { this.attributes[k] = v; }});
  const rootEl = {
    children: [],
    querySelector(sel) { return cards.get(sel.match(/data-pb-card="([^"]+)"/)[1]); }
  };
  let renderedHtml = '';
  Object.defineProperty(rootEl, 'innerHTML', {
    get() { return renderedHtml; },
    set(v) {
      renderedHtml = v;
      rootEl.children = [];
      for (const m of v.matchAll(/<article class="pb-card" data-pb-card="([^"]+)">/g)) {
        const sub = new Map();
        const card = {
          dataset: {},
          querySelector(sel) { if (!sub.has(sel)) sub.set(sel, mkNode()); return sub.get(sel); }
        };
        cards.set(m[1], card);
        rootEl.children.push(card);
      }
    }
  });
  class FixedDate extends Date {
    constructor(...a) { super(...(a.length ? a : ['2026-11-08T03:00:00Z'])); }
    static now() { return Date.parse('2026-11-08T03:00:00Z'); }
  }
  const deny = (...a) => { writes.push(a); throw new Error('forbidden write'); };
  const storage = {getItem: deny, setItem: deny, removeItem: deny, clear: deny};
  const ctx = vm.createContext({
    window: {}, Date: FixedDate,
    document: {body: {dataset: {view: 'home'}}, getElementById: id => id === 'procrastinationBoard' ? rootEl : id === 'procrastinationCount' ? count : null},
    showView: () => {},
    localStorage: storage, sessionStorage: storage, fetch: deny, setTimeout: deny, setInterval: deny
  });
  vm.runInContext(src, ctx);
  ctx.window.HaniProcrastination.render({
    body: [{date: '2026-11-06', weight: 70}],
    exercise: [{date: '2026-11-08', steps: 3000}]
  });
  assert.match(renderedHtml, /<p class="pb-level"><\/p><div class="pb-gauge" aria-hidden="true">(?:<span><\/span>){5}<\/div>/);
  assert.match(String(cards.get('weight').dataset.level), /^(?:[0-4]|unknown)$/);
  assert.equal(cards.get('steps').dataset.level, '0');
  assert.equal(cards.get('diary').dataset.level, 'unknown');
  assert.deepEqual(writes, []);
});

test('Rank 7: taskCalendarHub & settings fold prose while keeping safety warnings visible and goal delete buttons intact', () => {
  const html = read('index.html');
  assert.match(html, /id="taskCalendarHub"[\s\S]*?<details class="ds-info-fold"><summary>ⓘ 동기화 대상 기준<\/summary>/);
  assert.match(html, /id="taskCalendarState"/);
  assert.match(html, /id="taskCalendarMessage"/);
  // Cloud restore guide and sync policy copy stay visible (data safety first), not folded.
  assert.match(html, /\n  <p class="sub" id="cloudRestoreGuide"><\/p>\r?\n/);
  assert.match(html, /\n    <p class="sub">Cloud 우선은 양쪽 기록이 달라지면 이 기기의 원본을 안전 보관하고 Cloud를 가져옵니다\./);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 연동 범위 안내<\/summary>/);
  assert.match(html, /id="mediaSeparationStats"[^>]*aria-live="polite"/);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 계산 기준<\/summary>/);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 조회 기준<\/summary>/);
  // Overwrite / safety warnings stay outside closed folds
  assert.match(html, /<section id="cloudDifferencePanel"[\s\S]*?<p class="sub">건수가 같아도 내용이 다를 수 있습니다\./);
  assert.match(html, /<p class="settings-danger-copy">주의 · 원본 적용·복원·초기화는 기존 확인 절차를 거칩니다\.<\/p>/);

  const main = read('hani-main.js');
  const slice = pick(main, 'function renderGoalRegistry(', 'function toast(');
  const appended = [];
  const detailsParagraphs = [{append: b => appended.push(b)}];
  const formEl = {elements: {value: {step: ''}, year: {value: '2026'}, quarter: {value: '4'}, goal_type: {value: 'quarter'}, effective_from: {}}, append() {}, onchange: null};
  const host = {
    innerHTML: '',
    querySelectorAll(sel) { return sel === 'details p' ? detailsParagraphs : []; }
  };
  const writes = [];
  const ctx = vm.createContext({
    $: id => id === 'goalRegistryContent' ? host : id === 'goalRegistryForm' ? formEl : id === 'goalRegistryPreview' ? {textContent: ''} : null,
    state: {goalRegistry: [{metric_id: 'body_weight_kg', year: 2026, goal_type: 'quarter', quarter: 4, value: 80, unit: 'kg', effective_from: '2026-10-01', effective_to: '2026-12-31', revision: 1, status: 'active'}]},
    GOAL_METRICS: [['body_weight_kg', '체중', 'kg', 'point_target']],
    goalRegistryUnit: u => u,
    today: () => '2026-10-15',
    renderQuarterKickoff: () => {},
    window: {},
    document: {createElement: () => ({type: '', className: '', textContent: '', setAttribute() {}, onclick: null})},
    esc,
    localStorage: {setItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(slice + ';renderGoalRegistry();', ctx);
  assert.match(host.innerHTML, /<details class="ds-info-fold"><summary>ⓘ 기록 기준<\/summary><div class="ds-info-body">/);
  assert.doesNotMatch(host.innerHTML, /<details class="ds-info-fold"><summary>ⓘ 기록 기준<\/summary><p/);
  assert.equal(appended.length, 1, 'the one history row still gets exactly one delete-preview button');
  assert.deepEqual(writes, []);
});

test('Rank 8: AI budget already includes meter bars, reset countdown chips, and info folds', () => {
  const budgetJs = read('hani-ai-budget.js');
  for (const token of ['budget-chips', 'budget-meter', 'budget-chip-reset', 'budget-info-details']) {
    assert.ok(budgetJs.includes(token), `expected already-resolved token: ${token}`);
  }
});

test('Rank 9: weightJourneyMarkup, dietPaceMarkup, stepJourneyMarkup, and exercisePeriodBasis use folds/chips cleanly', () => {
  const html = read('index.html');
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 집계 기준<\/summary><div class="period-basis exercise-basis" id="exercisePeriodBasis"><\/div><\/details>/);

  const main = read('hani-main.js');
  const dietSlice = pick(main, 'function dietPaceMarkup(', 'function healthRecordDay(');
  const wjSlice = pick(main, 'function weightJourneyMarkup(', 'function stepCalendarData(');
  const sjSlice = pick(main, 'function stepJourneyMarkup(', 'function drawExercise(');
  const ctx = vm.createContext({
    state: {
      goalRegistry: [{metric_id: 'body_weight_kg', goal_type: 'quarter', year: 2026, quarter: 4, value: 80, effective_from: '2026-10-01', effective_to: '2026-12-31', created_at: '2026-10-01T00:00:00Z', revision: 1, status: 'active'}],
      body: [{date: '2026-10-01', weight: 90}, {date: '2026-10-15', weight: 86}],
      profile: {heightCm: 180}
    },
    careKoreaPeriod: () => ({day: '2026-10-15', at: Date.parse('2026-10-15T00:00:00Z'), end: Date.parse('2026-12-31T00:00:00Z'), year: 2026}),
    careApprovedGoals: reg => reg,
    STEP_JOURNEY_STOPS: [['수원', 34], ['천안', 84], ['대전', 140], ['대구', 238], ['부산', 325]],
    esc
  });
  vm.runInContext(dietSlice + '\n' + wjSlice + '\n' + sjSlice, ctx);
  const paceHtml = ctx.dietPaceMarkup();
  assert.match(paceHtml, /class="ds-pace-verdict"/);
  assert.match(paceHtml, /<details class="ds-info-fold"><summary>ⓘ 페이스 계산 기준<\/summary>/);

  const journeyHtml = ctx.weightJourneyMarkup({start: 90, current: 86, startDate: '2026-10-01', date: '2026-10-15', target: 80, delta: -4, percent: 40, reached: false, away: false});
  assert.match(journeyHtml, /class="ds-delta-chip is-down">-4\.00kg<\/span>/);
  assert.match(journeyHtml, /<progress max="100" value="40" aria-label="체중 목표 도달률">/);
  assert.match(journeyHtml, /<details class="ds-info-fold"><summary>ⓘ 여정 기준<\/summary>/);

  const stepHtml = ctx.stepJourneyMarkup({kmText: '12.5', line: '좋아요', reached: 0, missing: 1});
  assert.match(stepHtml, /<details class="ds-info-fold"><summary>ⓘ 거리 계산 기준<\/summary><p class="step-journey-basis">/);
});

test('Rank 10: dev history keeps single <details> and newsroom F/U description folds cleanly', () => {
  const devJs = read('hani-development-history-v1.js');
  const rowLine = devJs.split('\n').find(l => l.includes('const row=entry=>'));
  assert.equal((rowLine.match(/<details\b/g) || []).length, 1);

  const html = read('index.html');
  assert.match(html, /id="companyFollowupTitle"[\s\S]*?<details class="ds-info-fold"><summary>ⓘ F\/U 운영 기준<\/summary>/);
  assert.ok(html.includes('id="investmentNewsUsage"'));
});

test('CSS rules, dark finishes, and protected invariants remain intact', () => {
  const css = read('hani-design-system.css');
  const marker1c = css.indexOf('/* ===== Text Diet Phase 1C:');
  const lightFix = css.indexOf('/* light finish fix 1 */');
  assert.ok(marker1c > 0 && lightFix > marker1c, 'Phase 1C CSS must sit before light finish fix 1');
  const block1c = css.slice(marker1c, lightFix);
  for (const sel of ['.pb-gauge', '.ds-journey-meter', '.ds-pace-verdict']) {
    assert.ok(block1c.includes(sel), `missing 1C CSS rule: ${sel}`);
  }
  assert.ok(block1c.includes('[data-finish="midnight-black"]') && block1c.includes('[data-finish="titanium-graphite"]'));
  assert.doesNotMatch(block1c, /min-height\s*:\s*40px\s*!important/);

  const html = read('index.html');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate ids in index.html');

  const main = read('hani-main.js');
  assert.match(main, /hani_os_life_v23/);
  assert.match(main, /2\.9\.15-safe-baseline-bootstrap/);
});
