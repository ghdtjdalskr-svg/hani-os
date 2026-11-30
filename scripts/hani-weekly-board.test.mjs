// Weekly board: server function with fake auth and a fake Notion. Every name is made up. No real key, ID or network.
// Do not load the hani-ui-polish-1 preload here: it would replace the new sources.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import { resolveRuntimeClosure } from './hani-runtime-closure.mjs';

const root = new URL('../', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8');
const source = read('supabase/functions/hani-weekly-status/index.ts');
const ENV = {
  SUPABASE_URL: 'https://synthetic.invalid', SUPABASE_ANON_KEY: 'public-fixture', HANI_OWNER_USER_ID: 'owner-fixture',
  NOTION_WEEKLY_API_KEY: 'fake-weekly-key', NOTION_WEEKLY_REPORT_SOURCE_ID: 'report-source', NOTION_WEEKLY_CUSTOMER_SOURCE_ID: 'customer-source',
  NOTION_API_KEY: 'home-card-key',
};
const text = v => ({ type: 'rich_text', rich_text: v ? [{ plain_text: v }] : [] });
const title = v => ({ type: 'title', title: v ? [{ plain_text: v }] : [] });
const select = v => ({ type: 'select', select: v ? { name: v } : null });
const date = (start, end = null) => ({ type: 'date', date: start ? { start, end } : null });
const check = v => ({ type: 'checkbox', checkbox: v });
const number = v => ({ type: 'number', number: v });
const url = 'https://www.notion.so/fixture';
// 비밀금액/비밀메모: fields that were never requested, sent anyway by the fake Notion
const extra = { 미수: number(987654321), 메모: text('비밀메모'), 완료: number(7654321), '신규 리드': number(7654322), 기준일: date('2031-01-01') };
const report = (name, start, o = {}) => ({ id: 'page-id-secret', url: o.url ?? url, properties: { 보고서: title(name), 기간: date(start, o.end), '한 줄 요약': text(o.summary ?? '요약'), '다음 주 핵심': text(o.next ?? '핵심'), 상태: select('status' in o ? o.status : '보고 완료'), ...extra } });
const customer = (name, group, status, order, o = {}) => ({ id: 'page-id-secret', url, properties: { 고객: title(name), 구분: select(group), 상태: select(status), '진행 상황': text(o.progress ?? '진행'), '다음 행동': text(o.next ?? '다음'), 순서: number(order), '뺀 날': date(o.removed), 해결: check(!!o.done), '내 담당 아님': check(!!o.notMine), ...extra } });
const page = (results, more = {}) => ({ results, has_more: false, next_cursor: null, request_status: { type: 'complete' }, ...more });
const isReport = c => c.url.pathname.includes('report-source');

function server({ env = ENV, user = { id: 'owner-fixture' }, notion } = {}) {
  const calls = []; let handler, clientArgs;
  const context = vm.createContext({
    URL, Response, Headers, TextEncoder, AbortController, setTimeout, clearTimeout, Date, console,
    createClient: (...args) => { clientArgs = args; return { auth: { getUser: async () => user ? { data: { user }, error: null } : { data: {}, error: { message: 'no' } } } }; },
    Deno: { env: { get: k => env[k] }, serve: h => { handler = h; } },
    fetch: async (target, init) => {
      const call = { url: new URL(target), init, body: JSON.parse(init.body) }; calls.push(call);
      const answer = notion ? await notion(call) : page([]);
      return answer instanceof Response ? answer : new Response(JSON.stringify(answer), { status: 200 });
    },
  });
  vm.runInContext(stripTypeScriptTypes(source.replace(/^import .*;\r?\n/gm, '')), context);
  const send = async ({ method = 'POST', body = JSON.stringify({ action: 'status' }), auth = 'Bearer fixture' } = {}) => {
    const response = await handler(new Request('https://synthetic.invalid/fn', { method, headers: auth ? { authorization: auth } : {}, body: method === 'POST' ? body : undefined }));
    const raw = await response.text(); let data = null; try { data = JSON.parse(raw); } catch { /* preflight */ }
    return { status: response.status, headers: response.headers, raw, data };
  };
  return { send, calls, args: () => clientArgs };
}

test('only the signed-in owner gets through, and nobody else reaches Notion', async () => {
  for (const [options, request, status, code] of [
    [{}, { auth: '' }, 401, 'AUTH_REQUIRED'], [{ user: null }, {}, 401, 'AUTH_REQUIRED'],
    [{ user: { id: 'someone-else' } }, {}, 403, 'OWNER_ACCESS_DENIED'],
    [{ env: { ...ENV, HANI_OWNER_USER_ID: '' } }, {}, 503, 'OWNER_ACCESS_NOT_CONFIGURED'],
    [{}, { method: 'GET' }, 405, 'METHOD_NOT_ALLOWED'],
  ]) {
    const s = server(options), r = await s.send(request);
    assert.deepEqual([r.status, r.data.code, s.calls.length], [status, code, 0]);
  }
  assert.match(read('supabase/config.toml'), /\[functions\.hani-weekly-status\]\r?\nverify_jwt = true/);
});

test('it never falls back to the home card key', async () => {
  for (const name of ['NOTION_WEEKLY_API_KEY', 'NOTION_WEEKLY_REPORT_SOURCE_ID', 'NOTION_WEEKLY_CUSTOMER_SOURCE_ID']) {
    const s = server({ env: { ...ENV, [name]: '' } }), r = await s.send();
    assert.deepEqual([r.status, r.data.code, s.calls.length], [503, 'NOTION_NOT_CONFIGURED', 0], name);
  }
  const s = server(); await s.send();
  for (const c of s.calls) assert.equal(c.init.headers.Authorization, 'Bearer fake-weekly-key');
  assert.doesNotMatch(source, /"NOTION_API_KEY"|NOTION_DEV_BOARD|NOTION_RELEASE_LOG/);
});

test('the request accepts one fixed action and at most 1KB', async () => {
  for (const [body, status] of [['{"action":"search"}', 400], ['{"action":"status","id":"x"}', 400], ['[]', 400], ['no', 400], ['', 400], [JSON.stringify({ action: 'status', pad: 'x'.repeat(1500) }), 413]]) {
    const s = server(), r = await s.send({ body });
    assert.deepEqual([r.status, s.calls.length], [status, 0], body.slice(0, 40));
  }
});

test('only two fixed sources and the planned fields are requested', async () => {
  const s = server(), r = await s.send(); assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.deepEqual(s.calls.map(c => c.url.origin + c.url.pathname).sort(), ['https://api.notion.com/v1/data_sources/customer-source/query', 'https://api.notion.com/v1/data_sources/report-source/query']);
  for (const c of s.calls) assert.deepEqual([c.init.method, c.init.redirect, c.body.result_type], ['POST', 'error', 'page']);
  const r1 = s.calls.find(isReport), c1 = s.calls.find(c => !isReport(c));
  assert.deepEqual(r1.url.searchParams.getAll('filter_properties'), ['보고서', '기간', '한 줄 요약', '다음 주 핵심', '상태']);
  assert.deepEqual(c1.url.searchParams.getAll('filter_properties'), ['고객', '구분', '상태', '진행 상황', '다음 행동', '순서', '뺀 날', '해결', '내 담당 아님']);
  assert.deepEqual(r1.body.filter, { property: '기간', date: { is_not_empty: true } }); assert.equal(r1.body.page_size, 13);
  assert.deepEqual(c1.body.filter, { property: '뺀 날', date: { is_empty: true } });
  assert.deepEqual(c1.body.sorts, [{ property: '구분', direction: 'ascending' }, { property: '순서', direction: 'ascending' }]);
});

test('the app gets only the planned fields, even if Notion sends more', async () => {
  const s = server({ notion: c => isReport(c) ? page([report('새 보고', '2026-12-07', { end: '2026-12-11' }), report('지난 보고', '2026-11-30')]) : page([customer('가나상사', '🔴 급한 건', '🟠 처리 필요', 1)]) });
  const { data, raw } = await s.send();
  assert.deepEqual(Object.keys(data).sort(), ['checkedAt', 'customers', 'customersTruncated', 'morePastReports', 'ok', 'pastReports', 'report', 'todoTotal', 'todos']);
  assert.deepEqual(Object.keys(data.report).sort(), ['end', 'nextFocus', 'start', 'status', 'summary']);
  assert.deepEqual(Object.keys(data.pastReports[0]).sort(), ['end', 'start', 'title', 'url']);
  assert.deepEqual(Object.keys(data.customers[0]).sort(), ['customer', 'group', 'nextAction', 'progress', 'status']);
  assert.deepEqual(Object.keys(data.todos[0]).sort(), ['customer', 'nextAction', 'status']);
  assert.doesNotMatch(raw, /987654321|765432|비밀메모|2031-01-01|page-id-secret|fake-weekly-key|-source/);
});

test('removed rows stay out, order is fixed, and blanks are never guessed', async () => {
  const unknown = customer('확인불가', '🔴 급한 건', '🟠 처리 필요', 1); delete unknown.properties['뺀 날'];
  const rows = [
    customer('회색', '⚪ 고객 외 업무', '🔵 진행 중', 1), customer('빈칸', '', '', null, { next: '   ', progress: '' }), customer('둘째', '🔴 급한 건', '🔍 확인 필요', 2),
    customer('빠짐', '🔴 급한 건', '🟠 처리 필요', 1, { removed: '2026-11-30' }), unknown, customer('첫째', '🔴 급한 건', '🟠 처리 필요', 1), customer('순서없음', '🔴 급한 건', '🔵 진행 중', null), customer('새구분', '처음 보는 구분', '🔵 진행 중', 1),
  ];
  const { data } = await server({ notion: c => isReport(c) ? page([]) : page(rows) }).send();
  assert.deepEqual(data.customers.map(r => r.customer), ['첫째', '둘째', '순서없음', '회색', '새구분', '빈칸']);
  assert.deepEqual(data.customers.at(-1), { customer: '빈칸', group: '미확인', status: '미확인', progress: '미확인', nextAction: '미확인' });
  assert.equal(data.customers.at(-2).group, '미확인'); assert.equal(data.report, null);
});

test('to-dos: urgent or 처리 필요, unchecked, five at most, the list keeps checked rows', async () => {
  const rows = [
    customer('급1', '🔴 급한 건', '🔍 확인 필요', 1, { next: '' }), customer('급해결', '🔴 급한 건', '🟠 처리 필요', 2, { done: true }), customer('급남', '🔴 급한 건', '🟠 처리 필요', 3, { notMine: true }),
    customer('진행', '🟡 진행 중', '🔵 진행 중', 1), ...[2, 3, 4, 5, 6].map(n => customer('처리' + n, '🟡 진행 중', '🟠 처리 필요', n)),
  ];
  const noCheck = customer('체크없음', '🔴 급한 건', '🟠 처리 필요', 9); delete noCheck.properties['해결'];
  const { data } = await server({ notion: c => isReport(c) ? page([]) : page([...rows, noCheck]) }).send();
  assert.deepEqual(data.todos.map(t => t.customer), ['급1', '처리2', '처리3', '처리4', '처리5']);
  assert.equal(data.todos[0].nextAction, '미확인'); assert.equal(data.todoTotal, 6); assert.equal(data.customers.length, 10);
});

test('reports: newest first, undated ones left out, older ones are flagged separately', async () => {
  const rows = [report('옛날', '2026-11-16'), report('날짜없음', ''), report('최신', '2026-12-07', { end: '2026-12-11', status: '' }), report('중간', '2026-11-30', { url: 'javascript:alert(1)' })];
  const { data } = await server({ notion: c => isReport(c) ? page(rows, { has_more: true, next_cursor: 'more' }) : page([]) }).send();
  assert.deepEqual([data.report.start, data.report.end, data.report.status], ['2026-12-07', '2026-12-11', '미확인']);
  assert.deepEqual(data.pastReports.map(r => [r.title, r.url]), [['중간', ''], ['옛날', url]]);
  assert.deepEqual([data.morePastReports, data.customersTruncated], [true, false]);
});

test('customers stop at two pages and say so', async () => {
  const s = server({ notion: c => isReport(c) ? page([]) : page([customer('가', '🔴 급한 건', '🟠 처리 필요', 1)], { has_more: true, next_cursor: 'more' }) });
  const { data } = await s.send();
  assert.deepEqual([s.calls.filter(c => !isReport(c)).length, data.customers.length, data.customersTruncated, data.morePastReports], [2, 2, true, false]);
  for (const more of [{ has_more: true }, { request_status: { type: 'incomplete' } }])
    assert.equal((await server({ notion: c => isReport(c) ? page([]) : page([], more) }).send()).data.customersTruncated, true);
});

test('errors become short codes, a bad answer is never an empty list, and nothing leaks', async () => {
  for (const [status, headers, want, code, wait] of [[404, {}, 502, 'NOTION_NOT_SHARED'], [401, {}, 502, 'NOTION_PERMISSION_ERROR'], [403, {}, 502, 'NOTION_PERMISSION_ERROR'], [500, {}, 502, 'NOTION_REQUEST_FAILED'], [429, { 'Retry-After': '25' }, 429, 'NOTION_RATE_LIMIT', 25], [529, {}, 429, 'NOTION_RATE_LIMIT', 10]]) {
    const s = server({ notion: () => new Response('private upstream detail', { status, headers }) }), r = await s.send();
    assert.deepEqual([r.status, r.data.code, r.data.retryAfterSec, s.calls.length], [want, code, wait, 2]);
    assert.doesNotMatch(r.raw, /private upstream|fake-weekly-key|-source/);
  }
  for (const body of ['<html>', '{}', '{"results":null}']) {
    const r = await server({ notion: () => new Response(body, { status: 200 }) }).send();
    assert.deepEqual([r.status, r.data.code, 'customers' in r.data], [502, 'NOTION_BAD_RESPONSE', false], body);
  }
});

test('a slow answer or a stuck body stops at the server limit', { timeout: 25000 }, async () => {
  const aborted = init => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
  const stuckBody = ({ init }) => { const r = new Response('{}'); r.json = () => aborted(init); return r; };
  for (const notion of [({ init }) => aborted(init), stuckBody]) {
    const began = Date.now(), r = await server({ notion }).send();
    assert.deepEqual([r.status, r.data.code], [504, 'NOTION_TIMEOUT']); assert.ok(Date.now() - began < 11000);
  }
});

test('no database, logs, storage or HTML strings, and the hooks call real functions', async () => {
  const code = source.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
  assert.doesNotMatch(code, /service_role|\.from\(|\.rpc\(|console\./i);
  const s = server(); await s.send(); assert.equal(s.args()[1], 'public-fixture');
  const main = read('hani-main.js').replace(/\r\n/g, '\n');
  const from = main.indexOf('// 주간 업무현황: 회사 자료.'), to = main.indexOf('// Google OAuth app return', from), client = main.slice(from, to);
  assert.ok(from > 0 && to > from);
  assert.doesNotMatch(client, /localStorage|sessionStorage|indexedDB|innerHTML|insertAdjacentHTML|setInterval|\bstate\.|\bcommit\(|\bsave\(|toast\(|console\.|NOTION_WEEKLY|beforeprint/);
  assert.equal((client.match(/setTimeout\(/g) || []).length, 2); // the single refresh timer + the request limit
  assert.doesNotMatch(main, /window\.HaniWeeklyBoard/);
  for (const name of ['lockLoginGate', 'showLoginRecoveryGate', 'clearLoginGateSession']) { const at = main.indexOf(`function ${name}(`); assert.match(main.slice(at, at + 500), /weeklyBoardInvalidate\(\)/, name); }
  const show = main.slice(main.indexOf('function showView('), main.indexOf('const QUICK_JUMP_ITEMS'));
  assert.ok(show.indexOf('weeklyBoardLeave()') > 0 && show.indexOf('weeklyBoardLeave()') < show.indexOf('document.body.dataset.view=id'));
  assert.ok(show.indexOf('weeklyBoardEnter()') > show.indexOf('document.body.dataset.view=id'));
  for (const name of ['NAVIGATION_VIEWS', 'MENU_SEEN_VIEWS']) assert.doesNotMatch(main.match(new RegExp(`const ${name}=new Set\\([^)]*\\)`))[0], /weeklyBoard/);
  const remote = read('hani-context-remote-v1.js').match(/weeklyBoard:\{.*/)[0]; assert.doesNotMatch(remote, /alert/);
  const html = read('index.html'); assert.equal((html.match(/id="weeklyBoard"/g) || []).length, 1); assert.equal((html.match(/data-view="weeklyBoard"/g) || []).length, 1);
});

test('the board adds nothing to the release file list, and its two photos exist', async () => {
  const at = p => new URL(p, root), closure = await resolveRuntimeClosure({ read: p => fs.readFileSync(at(p)), exists: p => fs.existsSync(at(p)) });
  assert.deepEqual(closure.missing, []); assert.ok(closure.files.length <= 200, String(closure.files.length));
  assert.equal(closure.files.filter(p => /thumb\/hani-profile-(sua|taeo)/.test(typeof p === 'string' ? p : p.path)).length, 0);
  for (const name of ['sua-id-256', 'taeo-256']) assert.ok(fs.existsSync(at(`assets/profiles/thumb/hani-profile-${name}.webp`)));
});
