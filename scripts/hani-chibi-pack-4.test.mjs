import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {resolveRuntimeClosure} from './hani-runtime-closure.mjs';

const root = new URL('../', import.meta.url);
const read = f => fs.readFileSync(new URL(f, root), 'utf8');
const readBin = f => fs.readFileSync(new URL(f, root));
const main = read('hani-main.js');
const css = read('hani-street-journal.css');
const html = read('index.html');
const assetView = read('hani-asset-market-view.js');

function fn(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, 'missing function ' + name);
  for (let end = source.indexOf('\n', start); end >= 0; end = source.indexOf('\n', end + 1)) {
    const candidate = source.slice(start, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; } catch {}
  }
  throw Error('function end not found: ' + name);
}

function harness() {
  let created = 0, writes = 0;
  class Node {
    constructor(tag = 'div') {
      this.tag = tag; this.id = ''; this.className = ''; this.children = [];
      this.hidden = false; this.style = {}; this.dataset = {};
      this.value = ''; this.textContent = ''; this.attributes = {};
      this.classList = { toggle() {}, add() {}, remove() {} };
    }
    append(node) { this.insertBefore(node, null); }
    appendChild(node) { this.append(node); return node; }
    get parentNode() { return this.parent || null; }
    insertBefore(node, next) {
      if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1);
      node.parent = this;
      this.children.splice(next ? this.children.indexOf(next) : this.children.length, 0, node);
    }
    before(node) { this.parent.insertBefore(node, this); }
    after(node) { this.parent.insertBefore(node, this.parent.children[this.parent.children.indexOf(this) + 1] || null); }
    get firstElementChild() { return this.children[0]; }
    get lastElementChild() { return this.children.at(-1); }
    setAttribute(k, v) { this.attributes[k] = v; }
    set innerHTML(value) {
      this.html = value;
      for (const n of this.children) n.parent = null;
      this.children = [];
      if (value.startsWith('<span class="hani-chibi-note-art"')) {
        this.append(new Node('span'));
        this.append(new Node('span'));
      }
    }
    get innerHTML() { return this.html || ''; }
    querySelector(s) { return this.querySelectorAll(s)[0] || null; }
    querySelectorAll(s) {
      const match = n => s.startsWith('#') ? n.id === s.slice(1) : s.startsWith('.') ? n.className.split(' ').includes(s.slice(1)) : /^[a-z]+$/.test(s) ? n.tag === s : false;
      return this.children.flatMap(n => [...(match(n) ? [n] : []), ...n.querySelectorAll(s)]);
    }
  }
  const rootNode = new Node();
  const find = id => rootNode.querySelector('#' + id);
  const $ = id => {
    let node = find(id);
    if (!node && !id.endsWith('ChibiNote')) { node = new Node(); node.id = id; rootNode.append(node); }
    return node;
  };
  const fail = () => { writes++; throw Error('unexpected storage/network/commit/timer/listener'); };
  const state = {
    ui: {}, profile: { heightCm: 180 }, goals: { weight1: 75, weight2: 70 }, goalRegistry: [],
    body: [], exercise: [], tasks: [], learningProjects: [], learningQuizzes: [],
    wishlistItems: [], certificates: []
  };
  const deployRuntime = { health: null, candidate: null, stage: null, qa: null, queue: null, merged: null, pending: null, probe: null, busy: false };
  const c = {
    console, Date, Map, Set, Math, Number, String, Array, JSON, Object, $, state, deployRuntime,
    cloudUser: null, deployPackageCandidate: null, deployCandidateText: '',
    window: {},
    document: {
      createElement: t => { created++; return new Node(t); },
      querySelectorAll: () => [],
      querySelector: () => null,
      getElementById: id => $(id)
    },
    localStorage: new Proxy({}, { get: fail }),
    sessionStorage: new Proxy({}, { get: fail }),
    save: fail, commit: fail, fetch: fail, setTimeout: fail, setInterval: fail,
    n: v => Number(v) || 0, num: v => Number(v) || 0, esc: v => String(v ?? ''), won: v => v + '원',
    today: () => '2026-10-15', careKoreaPeriod: () => ({ day: '2026-10-15' }),
    careDateAt: d => Date.parse(d + 'T00:00:00Z'),
    recordIdAttributes: (a, id) => `${a}="${id}"`,
    uiPageSize: () => 8, uiPageSlice: (_k, rows) => ({ rows }), uiMountPagination() {},
    renderDietPace() {}, weightJourneyData: () => ({}), weightJourneyMarkup: () => '',
    bodyPeriodRows: rows => rows.filter(() => !c._emptyPeriod), lifePeriodLabel: () => '올해', lifePeriodBasis: () => '올해',
    BODY_METRICS: { weight: { label: '몸무게' } }, bodyMetric: (v, u) => v + (u || ''),
    renderBodyMetricStats() {}, drawBody() {}, dataHubRenderDashboard() {},
    stepJourney: () => ({}), stepJourneyMarkup: () => '', stepCalendarData: () => ({}), stepCalendarMarkup: () => '',
    exerciseChanged: new Set(), loadExerciseDate() {}, exercisePeriodRows: rows => rows.filter(() => !c._emptyPeriod), drawExercise() {},
    taskEffectiveDate: t => t.due || '', taskDisplayText: t => t.text || '', taskScheduleLabel: () => '',
    taskCalendarMeta: () => ({}), taskCalendarActionHtml: () => '', renderTaskCalendarHub() {}, renderHaniCareHome() {},
    wishlistKindLabel: k => k, wishlistStatusLabel: s => s, wishlistPriorityLabel: p => p, wishlistAiReviewLabel: () => '대기',
    certificateCareSorted: () => state.certificates, certificateDday: () => 'D-5', certificateStatusLabel: s => s,
    certificateDays: () => 5, careCampusGroups: () => [], campusAssignments: () => [],
    deployClass() {}, deployShortSha: s => s || '-', deployProgress() {}, deployRenderSiteSteps() {},
    deploySiteStatus: () => ({ complete: false, summary: '' }), deployQueueRender() {}, deployExecutiveRender() {},
    _emptyPeriod: false
  };
  vm.createContext(c);
  for (const anchor of ['deployment', 'deployLoginStatus', 'deployGithubStatus', 'deployBaselineStatus', 'deployCandidateStatus', 'deployHinaStatus', 'deployInboxResult', 'bodyJourney', 'exerciseStepJourney', 'taskList', 'wishlistGrid', 'certificateList']) $(anchor);
  for (const status of ['deployLoginStatus', 'deployGithubStatus', 'deployBaselineStatus', 'deployCandidateStatus', 'deployHinaStatus']) find(status).append(new Node('b'));
  vm.runInContext(main.slice(main.indexOf('function taskIsDerived('), main.indexOf('function renderTasks()')), c);
  for (const name of ['renderChibiNote', 'renderBody', 'renderExercise', 'renderTasks', 'renderWishlist', 'renderCertificates', 'deployCenterRender']) {
    vm.runInContext(fn(main, name), c);
  }
  return {
    c, rootNode, find,
    get created() { return created; },
    get writes() { return writes; },
    countById: id => rootNode.querySelectorAll('#' + id).length,
    visible: id => !!find(id) && !find(id).hidden,
    run(name, ...args) {
      const before = JSON.stringify(state);
      c[name](...args);
      assert.equal(JSON.stringify(state), before, 'state unchanged during ' + name);
      assert.equal(writes, 0, '0 writes during ' + name);
    }
  };
}

test('Chibi pack 4 CSS defines all 7 scene positions on v4/v5 2x2 sheets and valid WebP files exist in closure', async () => {
  assert.match(css, /\/\* Chibi pack 4:/);
  const v4 = [['hina-fighting', '0% 0%'], ['naeun-wellness', '100% 0%'], ['sua-checklist', '0% 100%'], ['yuna-receipt', '100% 100%']];
  const v5 = [['daon-inspect', '0% 0%'], ['haru-wishlist', '100% 0%'], ['hina-stamp', '0% 100%']];
  for (const [pose, xy] of [...v4, ...v5]) {
    assert.ok(css.includes(`.hani-chibi-note .hsj-p-${pose}{background-position:${xy}}`), `missing CSS position for ${pose}`);
  }
  assert.match(css, /\.hani-chibi-note \.hsj-p-hina-fighting[^\n]+chibi-sheet-v4\.webp"\);background-size:200% 200%/);
  assert.match(css, /\.hani-chibi-note \.hsj-p-daon-inspect[^\n]+chibi-sheet-v5\.webp"\);background-size:200% 200%/);

  for (const sheet of ['assets/street-journal/chibi-sheet-v4.webp', 'assets/street-journal/chibi-sheet-v5.webp']) {
    const b = readBin(sheet);
    assert.equal(b.toString('ascii', 0, 4), 'RIFF');
    assert.equal(b.toString('ascii', 8, 12), 'WEBP');
    assert.equal(b.readUIntLE(24, 3) + 1, 1024);
    assert.equal(b.readUIntLE(27, 3) + 1, 1024);
    assert.ok(b.includes(Buffer.from('ALPH')));
    assert.ok(b.length >= 120 * 1024 && b.length <= 240 * 1024);
  }
  const closure = await resolveRuntimeClosure({ exists: f => fs.existsSync(new URL(f, root)), read });
  assert.deepEqual(closure.missing, []);
  assert.ok(closure.files.includes('assets/street-journal/chibi-sheet-v4.webp'));
  assert.ok(closure.files.includes('assets/street-journal/chibi-sheet-v5.webp'));
});

test('D-1: home certificate card uses hsj-p-hina-fighting and #certificate shows single empty slot only when empty', () => {
  assert.doesNotMatch(main, /hsj-p-hina-cheer/);
  assert.match(main, /hsj-p-hina-fighting/);

  const h = harness();
  h.run('renderCertificates');
  const note = h.find('certificateChibiNote');
  assert.ok(note && h.visible(note.id));
  assert.match(note.firstElementChild.className, /hsj-p-hina-fighting/);
  const createdFirst = h.created;
  for (let i = 0; i < 4; i++) h.run('renderCertificates');
  assert.equal(h.created, createdFirst);
  assert.equal(h.countById('certificateChibiNote'), 1);

  h.c.state.certificates = [{ id: 'c1', name: 'JLPT N3', status: 'planned' }];
  h.run('renderCertificates');
  assert.equal(h.visible('certificateChibiNote'), false);

  h.c.state.certificates = [];
  h.run('renderCertificates');
  assert.ok(h.visible('certificateChibiNote'));
  assert.equal(h.countById('certificateChibiNote'), 1);
});

test('D-2: #diet and #exercise show naeun-wellness only when whole record list is empty (ignoring period filter)', () => {
  const h = harness();
  h.run('renderBody');
  h.run('renderExercise');
  assert.ok(h.visible('dietChibiNote'));
  assert.ok(h.visible('exerciseChibiNote'));
  assert.match(h.find('dietChibiNote').firstElementChild.className, /hsj-p-naeun-wellness/);
  assert.match(h.find('exerciseChibiNote').firstElementChild.className, /hsj-p-naeun-wellness/);

  h.c.state.body = [{ id: 'b1', date: '2026-10-01', weight: 74 }];
  h.c.state.exercise = [{ id: 'e1', date: '2026-10-01', steps: 8000 }];
  h.c._emptyPeriod = true; // 선택 기간만 비어 있어도 전체 기록이 있으면 숨겨야 함
  h.run('renderBody');
  h.run('renderExercise');
  assert.equal(h.visible('dietChibiNote'), false);
  assert.equal(h.visible('exerciseChibiNote'), false);

  h.c.state.body = [];
  h.c.state.exercise = [];
  h.run('renderBody');
  h.run('renderExercise');
  assert.ok(h.visible('dietChibiNote'));
  assert.ok(h.visible('exerciseChibiNote'));
  assert.equal(h.countById('dietChibiNote'), 1);
  assert.equal(h.countById('exerciseChibiNote'), 1);
});

test('D-3: #tasks shows sua-checklist only when own and derived/learning tasks are all empty', () => {
  const h = harness();
  h.run('renderTasks');
  assert.ok(h.visible('tasksChibiNote'));
  assert.match(h.find('tasksChibiNote').firstElementChild.className, /hsj-p-sua-checklist/);

  h.c.state.tasks = [{ id: 't1', text: '직접 할 일', done: false }];
  h.run('renderTasks');
  assert.equal(h.visible('tasksChibiNote'), false);

  h.c.state.tasks = [{ id: 't2', text: '대학 과제', sourceType: 'university', due: '2026-11-01', done: false }];
  h.run('renderTasks');
  assert.equal(h.visible('tasksChibiNote'), false);

  h.c.state.tasks = [];
  h.run('renderTasks');
  assert.ok(h.visible('tasksChibiNote'));
  assert.equal(h.countById('tasksChibiNote'), 1);
});

test('D-4: #investmentIntake replaces emoji box once with assetCaptureChibiNote hsj-p-yuna-receipt', () => {
  assert.equal((html.match(/id="assetCaptureChibiNote"/g) || []).length, 1);
  assert.match(html, /class="asset-capture-character hani-chibi-note" id="assetCaptureChibiNote"[^>]*><span class="hani-chibi-note-art hsj-p-yuna-receipt"><\/span><\/div>/);
  assert.doesNotMatch(html, /class="asset-capture-character"[^>]*>📸</);
});

test('D-5: #portfolioLivePreview shows single daon-inspect slot only when unpriced coverage is not COMPLETE with 0 writes', async () => {
  const start = assetView.indexOf('/* HANI PORTFOLIO READ-ONLY BUNDLE START */');
  const rendererStart = assetView.indexOf('/* Read-only Phase B;', start);
  const M = await import('../hani-market-data.js').then(m => m.default || m);
  const analyticsCtx = vm.createContext({ module: { exports: {} }, require: () => M });
  vm.runInContext(assetView.slice(start, rendererStart), analyticsCtx);
  const A = analyticsCtx.module.exports;

  const writes = [];
  const makeNode = () => ({ innerHTML: '', textContent: '', value: '', hidden: true, setAttribute() {} });
  const slots = {
    '[data-p-account]': makeNode(), '[data-p-currency]': makeNode(),
    '[data-p-coverage]': makeNode(), '[data-p-summary]': makeNode(),
    '[data-p-content]': makeNode(), '#portfolioCoverageChibiNote': makeNode()
  };
  let listeners = {};
  const rootEl = {
    innerHTML: '', clientWidth: 900,
    querySelector: k => slots[k] || null,
    querySelectorAll: () => [],
    addEventListener(type, fn) { listeners[type] = fn; }
  };
  const quotes = [];
  const source = {
    state: {
      accounts: [{ id: 'a', name: '계좌A' }],
      instruments: [{ id: 'kr1', ticker: '005930', market: 'KR' }],
      investmentBrokerSnapshots: [{
        id: 'snap1', mode: 'actual', recordType: 'actual', status: 'confirmed',
        period: '2026-09', snapshotDate: '2026-09-20', flowSummary: {},
        accounts: [{ accountId: 'a', enabled: true, holdingListMode: 'complete', holdings: [{ instrumentId: 'kr1', ticker: '005930', name: '삼성전자', currency: 'KRW', quantity: 3, evaluationAmount: 2000000 }] }]
      }]
    },
    brokerRecords: [{ snapshot: { id: 'snap1', mode: 'actual', status: 'confirmed', period: '2026-09', snapshotDate: '2026-09-20' }, summary: { accounts: [{ accountId: 'a', evaluation: 2000000, cashLike: 0, holdings: [{ instrumentId: 'kr1', ticker: '005930', currency: 'KRW', quantity: 3, evaluationAmount: 2000000 }] }] } }],
    stocks: [{ symbol: '005930', market: 'KOSPI', currency: 'KRW' }],
    quotes, cashObservations: [], now: Date.parse('2026-10-11T05:21:00Z')
  };
  let onMarket;
  const ctx = vm.createContext({
    document: { getElementById: id => id === 'portfolioLivePreview' ? rootEl : null, querySelector: () => null },
    window: { HaniPortfolioAnalytics: A, HaniPortfolioDisplay: A, HaniMarketData: M, HaniAssetMarket: { analyticsSource: () => source }, addEventListener(t, fn) { if (t === 'hani:market-updated') onMarket = fn; } },
    localStorage: { setItem: (...a) => writes.push(a), removeItem: (...a) => writes.push(a) },
    sessionStorage: { setItem: (...a) => writes.push(a) }
  });
  vm.runInContext(assetView.slice(rendererStart), ctx);
  assert.equal((rootEl.innerHTML.match(/id="portfolioCoverageChibiNote"/g) || []).length, 1);
  assert.match(rootEl.innerHTML, /hsj-p-daon-inspect/);
  assert.equal(slots['#portfolioCoverageChibiNote'].hidden, false, 'NO_DATA shows daon-inspect');

  quotes.push({ symbol: '005930', currency: 'KRW', lastPrice: 600000, timestamp: '2026-10-11T05:20:00Z' });
  onMarket();
  assert.equal(slots['#portfolioCoverageChibiNote'].hidden, true, 'COMPLETE hides daon-inspect');
  assert.deepEqual(writes, []);
});

test('D-6: #wishlist shows single haru-wishlist slot only when entire wishlistItems is empty', () => {
  const h = harness();
  h.run('renderWishlist');
  assert.ok(h.visible('wishlistChibiNote'));
  assert.match(h.find('wishlistChibiNote').firstElementChild.className, /hsj-p-haru-wishlist/);

  h.c.state.wishlistItems = [{ id: 'w1', name: '키보드', status: 'consider', kind: 'item', priority: 'medium' }];
  h.c.state.ui.wishlistSearch = '검색결과없음';
  h.run('renderWishlist');
  assert.equal(h.visible('wishlistChibiNote'), false);

  h.c.state.wishlistItems = [];
  h.run('renderWishlist');
  assert.ok(h.visible('wishlistChibiNote'));
  assert.equal(h.countById('wishlistChibiNote'), 1);
});

test('D-7: #deployment shows single hina-stamp slot next to #deployInboxResult only when deployRuntime.qa exists', () => {
  const h = harness();
  h.run('deployCenterRender');
  assert.equal(h.visible('deployChibiNote'), false);

  h.c.deployRuntime.qa = { state: 'HINA_QA_PASS' };
  h.run('deployCenterRender');
  assert.ok(h.visible('deployChibiNote'));
  assert.match(h.find('deployChibiNote').firstElementChild.className, /hsj-p-hina-stamp/);
  assert.match(h.find('deployChibiNote').lastElementChild.textContent, /통과/);

  h.c.deployRuntime.qa = { state: 'HINA_QA_BLOCKED' };
  h.run('deployCenterRender');
  assert.ok(h.visible('deployChibiNote'));
  assert.match(h.find('deployChibiNote').lastElementChild.textContent, /확인/);

  h.c.deployRuntime.qa = null;
  h.run('deployCenterRender');
  assert.equal(h.visible('deployChibiNote'), false);
  assert.equal(h.countById('deployChibiNote'), 1);
});
