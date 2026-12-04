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

test('Target 1: home certificate card renders 30-day SVG ring, big D-N, date chip and chibi sticker with 0 writes', () => {
  const main = read('hani-main.js');
  const slice = pick(main, 'function certificateDays(', 'function updateHomeNewsCount(');
  const writes = [];
  let slot = null;
  const parent = {
    querySelector: () => slot,
    insertBefore: el => { slot = el; }
  };
  const ctx = vm.createContext({
    state: {
      certificates: [
        {name: '정보처리기사', examDate: '2026-11-03'},
        {name: '오늘 시험', examDate: '2026-10-11'}
      ]
    },
    renderChibiNote: () => {},
    careCampusGroups: () => [],
    campusAssignments: () => [],
    careKoreaPeriod: () => ({day: '2026-10-11'}),
    careDateAt: d => Date.parse(d + 'T00:00:00Z'),
    esc,
    calculate: () => ({holdings: []}),
    window: {},
    document: {
      createElement: () => ({
        dataset: {},
        innerHTML: '',
        querySelector: () => null,
        querySelectorAll: () => []
      })
    },
    localStorage: {setItem: (...a) => writes.push(a), removeItem: (...a) => writes.push(a), clear: () => writes.push('clear')},
    sessionStorage: {setItem: (...a) => writes.push(a)},
    showView: () => {}
  });
  vm.runInContext(slice + ';renderHaniCareCards(parent);', Object.assign(ctx, {parent}));
  assert.ok(slot && !slot.hidden);
  assert.match(slot.innerHTML, /data-care-certificate/);
  assert.match(slot.innerHTML, /class="ds-ring"/);
  assert.match(slot.innerHTML, /pathLength="100"/);
  assert.match(slot.innerHTML, /class="ds-dday-hero">D-Day</);
  assert.match(slot.innerHTML, /class="ds-dday-hero">D-23</);
  assert.match(slot.innerHTML, /class="ds-chip">2026-11-03</);
  assert.match(slot.innerHTML, /hsj-p-hina-fighting/);
  assert.match(slot.innerHTML, /data-hani-care-view="certificate"/);
  assert.deepEqual(writes, []);
});

test('Target 2: investment summary renders hero KPI, chips and info fold without altering describe() or cash contract', async () => {
  const src = read('hani-asset-market-view.js');
  const start = src.indexOf('/* HANI PORTFOLIO READ-ONLY BUNDLE START */');
  const rendererStart = src.indexOf('/* Read-only Phase B;', start);
  const writes = [];
  const node = () => ({innerHTML: '', textContent: '', value: '', setAttribute(){}});
  const slots = Object.fromEntries(['[data-p-content]','[data-p-summary]','[data-p-account]','[data-p-currency]','[data-p-coverage]'].map(k => [k, node()]));
  const assetSlot = node();
  const rootEl = {innerHTML: '', clientWidth: 900, querySelector: k => slots[k], querySelectorAll: () => [], addEventListener(){}};
  const source = {
    state: {
      accounts: [{id: 'a', name: '계좌A'}],
      instruments: [{id: 'kr1', ticker: '005930', market: 'KR'}],
      investmentBrokerSnapshots: [{
        id: 'snap1', mode: 'actual', recordType: 'actual', status: 'confirmed',
        period: '2026-09', snapshotDate: '2026-09-20', flowSummary: {},
        accounts: [{
          accountId: 'a', enabled: true, holdingListMode: 'complete', estimatedAssets: 2026000,
          holdings: [{instrumentId: 'kr1', ticker: '005930', name: '삼성전자', currency: 'KRW', quantity: 3, evaluationAmount: 2000000}]
        }]
      }]
    },
    brokerRecords: [{
      snapshot: {id: 'snap1', mode: 'actual', recordType: 'actual', status: 'confirmed', period: '2026-09', snapshotDate: '2026-09-20'},
      summary: {accounts: [{accountId: 'a', evaluation: 2000000, cashLike: 26000, holdings: [{instrumentId: 'kr1', ticker: '005930', currency: 'KRW', quantity: 3, evaluation: 2000000}]}]}
    }],
    stocks: [{symbol: '005930', market: 'KOSPI', currency: 'KRW'}],
    quotes: [{symbol: '005930', currency: 'KRW', lastPrice: 620555, timestamp: '2026-10-11T05:20:00Z'}],
    cashObservations: [],
    now: Date.parse('2026-10-11T05:21:00Z')
  };
  const M = await import('../hani-market-data.js').then(m => m.default || m);
  const analyticsCtx = vm.createContext({module: {exports: {}}, require: () => M});
  vm.runInContext(src.slice(start, rendererStart), analyticsCtx);
  const A = analyticsCtx.module.exports;

  // Isolated summaryHtml contract (only {e} in scope, as in hani-qa-easy-cleanup)
  const isoCtx = vm.createContext({e: esc});
  vm.runInContext(pick(src, '  function summaryHtml(', '  function render('), isoCtx);
  const isoHtml = isoCtx.summaryHtml({cashLabel: '현금·기타', cash: '₩26,000', live: '₩700', recorded: '₩600', unpriced: '0개', reconciliation: '동일', estimated: '₩26,700'});
  assert.ok(isoHtml.includes('<small>현금·기타</small><strong>₩26,000</strong>'));

  // Full render check on [data-p-summary] and [data-portfolio-summary]
  const renderCtx = vm.createContext({
    document: {getElementById: id => id === 'portfolioLivePreview' ? rootEl : null, querySelector: s => s === '#asset [data-portfolio-summary]' ? assetSlot : null},
    window: {HaniPortfolioAnalytics: A, HaniPortfolioDisplay: A, HaniMarketData: M, HaniAssetMarket: {analyticsSource: () => source}, addEventListener(){}},
    localStorage: {setItem: (...a) => writes.push(a), removeItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(src.slice(rendererStart), renderCtx);
  for (const html of [slots['[data-p-summary]'].innerHTML, assetSlot.innerHTML]) {
    assert.match(html, /class="ds-kpi-hero"/);
    assert.match(html, /class="ds-kpi-value">₩1,861,665</);
    assert.match(html, /class="ds-chip">10\/11 14:20 시세</);
    assert.match(html, /class="ds-chip">미평가 0개</);
    assert.match(html, /<details class="ds-info-fold">/);
    assert.match(html, /월별 확정 기록 ₩2,000,000/);
    assert.match(html, /−₩138,335/);
  }
  assert.deepEqual(writes, []);
});

test('Target 3: ledger fixed changes renders 4-col table, delta chips, info fold and preserves row sources', () => {
  const main = read('hani-main.js');
  const slice = pick(main, 'function renderLedgerPractical(', 'function settlementCheckModel(');
  const slot = {innerHTML: ''};
  const writes = [];
  const row = (month, date, content, amount, detail = '월정액') => ({month, date, content, detail, payment: '카드A', amount, note: '메모'});
  const comparisonReady = {
    ready: true,
    previous: '2026-08',
    latest: '2026-09',
    changes: [
      {name: '통신비', before: 50000, total: 65000, previousMonth: '2026-08', month: '2026-09', previousRows: [row('2026-08', '2026-08-05', '통신비', 50000)], rows: [row('2026-09', '2026-09-05', '통신비', 65000)]},
      {name: '클라우드', before: null, total: 12000, previousMonth: '2026-08', month: '2026-09', previousRows: [], rows: [row('2026-09', '2026-09-10', '클라우드', 12000)]},
      {name: '인터넷', before: 30000, total: 22000, previousMonth: '2026-08', month: '2026-09', previousRows: [row('2026-08', '2026-08-02', '인터넷', 30000)], rows: [row('2026-09', '2026-09-02', '인터넷', 22000)]}
    ]
  };
  const ctx = vm.createContext({
    $: id => id === 'ledgerPractical' ? slot : null,
    state: {ledgerMonths: []},
    ledgerFixedChanges: () => comparisonReady,
    ledgerReimbursements: () => [],
    esc, won, Math,
    localStorage: {setItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(slice + ';renderLedgerPractical();', ctx);
  assert.match(slot.innerHTML, /지난달과 달라진 고정비<\/summary><p class="sub">지난달과 금액이 달라진 고정비/);
  assert.match(slot.innerHTML, /<details class="ds-info-fold"><summary>ⓘ 비교 기준<\/summary>/);
  assert.match(slot.innerHTML, /<table class="ds-ledger-diff-table">/);
  assert.match(slot.innerHTML, /<th>항목<\/th>|항목<\/th>/);
  assert.match(slot.innerHTML, /ds-delta-chip is-up">▲ 15,000원</);
  assert.match(slot.innerHTML, /ds-delta-chip is-new">새 항목</);
  assert.match(slot.innerHTML, /ds-delta-chip is-down">▼ 8,000원</);
  assert.match(slot.innerHTML, /원본 행 보기<\/summary><ul>/);
  assert.deepEqual(writes, []);
});

test('Target 4: newsroom 4cut past strip renders lazy WebP thumbnails and keeps button click & read-only rules', async () => {
  const src = read('hani-newsroom-4cut.js');
  assert.doesNotMatch(src, /localStorage|sessionStorage|\.addEventListener|MutationObserver|\.innerHTML|\.insert\(|\.upsert\(/);
  const nodes = new Map();
  const writes = [];
  function element() {
    return {
      hidden: true, children: [], attrs: {}, textContent: '', open: false,
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = items; },
      get childElementCount() { return this.children.length; },
      setAttribute(k, v) { this.attrs[k] = v; },
      showModal() { this.open = true; }
    };
  }
  const slot = {...element(), querySelector: s => (nodes.has(s) ? nodes.get(s) : nodes.set(s, element()).get(s))};
  const issues = {issues: [4, 3, 2, 1].map(n => ({number: n, publishDate: `2026-10-0${n}`, week: `2026-10-0${n}~10-0${n+2}`, image: `00${n}`, alt: `alt-${n}`, title: `제목 ${n}`, sources: [{label: '출처', url: 'https://example.com'}]}))};
  class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : ['2026-10-25T00:00:00+09:00'])); } }
  const ctx = vm.createContext({
    window: {}, Date: FixedDate, URL, console,
    document: {body: {dataset: {view: 'newsroom'}}, querySelector: () => slot, createElement: element},
    fetch: async () => ({ok: true, json: async () => issues}),
    localStorage: {setItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(src, ctx);
  await ctx.window.HaniNewsroom4cut.enter();
  const buttons = slot.querySelector('.newsroom-4cut-past').children.map(li => li.children[0]);
  assert.equal(buttons.length, 3);
  assert.equal(buttons[0].children[0].src, 'assets/newsroom-4cut/003.webp');
  assert.equal(buttons[0].children[0].loading, 'lazy');
  assert.match(buttons[0].textContent, /^제3호/);
  buttons[1].onclick();
  assert.equal(slot.querySelector('.newsroom-4cut-title').textContent, '제목 2');
  assert.deepEqual(writes, []);
});

test('CSS primitives, dark finishes, and protected keys remain intact', () => {
  const css = read('hani-design-system.css');
  for (const cls of ['.ds-chip', '.ds-ring', '.ds-delta-chip', '.ds-info-fold', '.ds-kpi-hero', '.ds-ledger-diff-table', '.ds-4cut-past-card']) {
    assert.ok(css.includes(cls), `missing CSS rule: ${cls}`);
  }
  assert.ok(css.includes('[data-finish="midnight-black"]') && css.includes('[data-finish="titanium-graphite"]'));
  assert.match(read('hani-main.js'), /hani_os_life_v23/);
});
