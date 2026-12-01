// Notion home card: server function with fake auth and a fake Notion. No real key, ID or network.
// Do not load the hani-ui-polish-1 preload here: it would replace the new sources.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';

const root = new URL('../', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8');
const source = read('supabase/functions/hani-notion-status/index.ts');
const ENV = {
  SUPABASE_URL: 'https://synthetic.invalid', SUPABASE_ANON_KEY: 'public-fixture', HANI_OWNER_USER_ID: 'owner-fixture',
  NOTION_API_KEY: 'fake-key-fixture', NOTION_DEV_BOARD_SOURCE_ID: 'dev-source', NOTION_RELEASE_LOG_SOURCE_ID: 'release-source',
};
const text = v => ({ type: 'rich_text', rich_text: v ? [{ plain_text: v }] : [] });
const title = v => ({ type: 'title', title: [{ plain_text: v }] });
const select = v => ({ type: 'select', select: v ? { name: v } : null });
const date = v => ({ type: 'date', date: v ? { start: v } : null });
const url = 'https://www.notion.so/fixture';
const card = (name, status, todo, day, owner = 'Claude', extra = {}) => ({ url, last_edited_time: '2026-11-30T09:00:00Z', properties: { 제목: title(name), 상태: select(status), 담당: select(owner), '대표님 할 일': text(todo), 갱신일: date(day) }, ...extra });
const release = (version, content, day) => ({ url, last_edited_time: '2030-01-01T00:00:00Z', properties: { 버전: text(version), 내용: title(content), 반영일: date(day) } });
const page = (results, extra = {}) => ({ results, has_more: false, next_cursor: null, request_status: { type: 'complete' }, ...extra });

function server({ env = ENV, user = { id: 'owner-fixture' }, notion } = {}) {
  const calls = []; let handler, clientArgs;
  const context = vm.createContext({
    URL, Response, Headers, TextEncoder, AbortController, setTimeout, clearTimeout, Date, console,
    createClient: (...args) => { clientArgs = args; return { auth: { getUser: async () => user ? { data: { user }, error: null } : { data: {}, error: { message: 'no' } } } }; },
    Deno: { env: { get: k => env[k] }, serve: h => { handler = h; } },
    fetch: async (target, init) => {
      const body = JSON.parse(init.body); calls.push({ url: new URL(target), init, body });
      const answer = notion ? await notion({ url: new URL(target), body, init, count: calls.length }) : page([]);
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
const dev = c => c.url.pathname.includes('dev-source');

test('only the signed-in owner gets through, and nobody else reaches Notion', async () => {
  for (const [options, request, status, code] of [
    [{}, { auth: '' }, 401, 'AUTH_REQUIRED'],
    [{ user: null }, {}, 401, 'AUTH_REQUIRED'],
    [{ user: { id: 'someone-else' } }, {}, 403, 'OWNER_ACCESS_DENIED'],
    [{ env: { ...ENV, HANI_OWNER_USER_ID: '' } }, {}, 503, 'OWNER_ACCESS_NOT_CONFIGURED'],
    [{ env: { ...ENV, NOTION_API_KEY: '' } }, {}, 503, 'NOTION_NOT_CONFIGURED'],
    [{}, { method: 'GET' }, 405, 'METHOD_NOT_ALLOWED'],
  ]) {
    const s = server(options), r = await s.send(request);
    assert.deepEqual([r.status, r.data.code, s.calls.length], [status, code, 0]);
  }
  assert.match(read('supabase/config.toml'), /\[functions\.hani-notion-status\]\r?\nverify_jwt = true/);
});

test('the request accepts one fixed action and at most 1KB', async () => {
  for (const [body, status] of [
    ['{"action":"search"}', 400], ['{"action":"status","databaseId":"x"}', 400], ['[]', 400], ['not json', 400], ['', 400],
    [JSON.stringify({ action: 'status', pad: 'x'.repeat(1500) }), 413], [JSON.stringify({ pad: '가'.repeat(400) }), 413],
  ]) {
    const s = server(), r = await s.send({ body });
    assert.deepEqual([r.status, s.calls.length], [status, 0], body.slice(0, 40));
  }
});

test('only the two fixed sources are queried, read-only, with the planned filters', async () => {
  const s = server(), r = await s.send();
  assert.equal(r.status, 200); assert.equal(s.calls.length, 2);
  assert.deepEqual(s.calls.map(c => c.url.origin + c.url.pathname).sort(), ['https://api.notion.com/v1/data_sources/dev-source/query', 'https://api.notion.com/v1/data_sources/release-source/query']);
  for (const c of s.calls) {
    assert.equal(c.init.method, 'POST'); assert.equal(c.init.redirect, 'error');
    assert.equal(c.init.headers['Notion-Version'], '2026-03-11'); assert.equal(c.body.result_type, 'page'); assert.ok(!('start_cursor' in c.body));
  }
  const board = s.calls.find(dev), log = s.calls.find(c => !dev(c));
  assert.deepEqual(board.url.searchParams.getAll('filter_properties'), ['제목', '상태', '담당', '대표님 할 일', '갱신일']);
  assert.deepEqual(log.url.searchParams.getAll('filter_properties'), ['내용', '버전', '반영일']);
  assert.equal(board.body.filter.or.length, 2); assert.equal(board.body.filter.or[0].and.length, 3);
  assert.deepEqual(log.body.filter, { property: '반영일', date: { is_not_empty: true } }); assert.equal(log.body.page_size, 30);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('cards go to one column only; blank to-dos and finished cards are left out', async () => {
  const rows = [
    card('둘 다', '진행 중', '확인해 주세요', '2026-11-30'), card('빈 상태', '', '답해 주세요', '2026-11-29'),
    card('공백만', '진행 중', '   ', '2026-11-28', 'Gemini'), card('완료', '완료', '지난 일', '2026-11-30'), card('보류', '보류', '나중', '2026-11-30'),
    card('도연 일', '진행 중', '', '2026-11-27', 'Codex'), card('예정', '작업 예정', '', '2026-11-30'),
  ];
  const s = server({ notion: c => dev(c) ? page(rows) : page([]) }), { data } = await s.send();
  assert.deepEqual(data.counts, { action: 2, inProgress: 2, truncated: false });
  assert.deepEqual(data.actionItems.map(i => [i.text, i.badge, i.date]), [['확인해 주세요', '진행 중', '2026-11-30'], ['답해 주세요', '확인 필요', '2026-11-29']]);
  assert.deepEqual(data.inProgressItems.map(i => [i.text, i.badge]), [['공백만', '세린'], ['도연 일', '도연']]);
});

test('three items at most, real totals, long text cut, unsafe links dropped', async () => {
  const links = ['javascript:alert(1)', 'http://www.notion.so/a', 'https://evil.example/a', 'https://u:p@www.notion.so/a', 'https://app.notion.com/p/ok'];
  const rows = links.map((u, i) => card('제목', '승인 대기', `${i} ${'가'.repeat(200)}`, `2026-11-${20 + i}`, 'Claude', { url: u }));
  const s = server({ notion: c => dev(c) ? page(rows) : page([]) }), { data } = await s.send();
  assert.equal(data.counts.action, 5); assert.equal(data.actionItems.length, 3); assert.ok(data.actionItems.every(i => i.text.length <= 120));
  assert.deepEqual(data.actionItems.map(i => i.url), ['https://app.notion.com/p/ok', '', '']);
  for (const item of data.actionItems) assert.deepEqual(Object.keys(item).sort(), ['badge', 'date', 'text', 'url']);
});

test('paging: cursor, page cap, missing cursor and incomplete answers', async () => {
  const one = [card('a', '진행 중', '', '2026-11-30')];
  let s = server({ notion: c => dev(c) ? (c.body.start_cursor === 'next' ? page(one) : page(one, { has_more: true, next_cursor: 'next' })) : page([]) });
  assert.deepEqual((await s.send()).data.counts, { action: 0, inProgress: 2, truncated: false });
  s = server({ notion: c => dev(c) ? page(one, { has_more: true, next_cursor: 'more' }) : page([], { has_more: true, next_cursor: 'more' }) });
  assert.deepEqual((await s.send()).data.counts, { action: 0, inProgress: 10, truncated: true });
  assert.equal(s.calls.filter(dev).length, 10); assert.equal(s.calls.filter(c => !dev(c)).length, 1);
  for (const extra of [{ has_more: true }, { request_status: { type: 'incomplete' } }]) {
    s = server({ notion: c => dev(c) ? page(one, extra) : page([]) });
    assert.equal((await s.send()).data.counts.truncated, true);
  }
});

test('releases: newest date, then version number; last edit never replaces a missing date', async () => {
  const rows = [release('2.9.99', '가', '2026-11-30'), release('2.9.500', '날짜 없음', ''), release('2.9.100', '나', '2026-11-30'), release('2.9.200', '다', '2026-11-29')];
  const s = server({ notion: c => dev(c) ? page([]) : page(rows) }), { data } = await s.send();
  assert.deepEqual(data.releases.map(r => [r.badge, r.date]), [['2.9.100', '2026-11-30'], ['2.9.99', '2026-11-30'], ['2.9.200', '2026-11-29']]);
});

test('Notion errors become short codes, are not retried, and leak nothing', async () => {
  for (const [status, headers, want, code, wait] of [
    [404, {}, 502, 'NOTION_NOT_SHARED'], [401, {}, 502, 'NOTION_PERMISSION_ERROR'], [403, {}, 502, 'NOTION_PERMISSION_ERROR'], [400, {}, 502, 'NOTION_REQUEST_FAILED'], [500, {}, 502, 'NOTION_REQUEST_FAILED'],
    [429, { 'Retry-After': '25' }, 429, 'NOTION_RATE_LIMIT', 25], [529, {}, 429, 'NOTION_RATE_LIMIT', 10], [429, { 'Retry-After': '9999' }, 429, 'NOTION_RATE_LIMIT', 120],
  ]) {
    const s = server({ notion: () => new Response('private upstream detail', { status, headers }) }), r = await s.send();
    assert.deepEqual([r.status, r.data.code, r.data.retryAfterSec, s.calls.length], [want, code, wait, 2]);
    assert.doesNotMatch(r.raw, /private upstream|fake-key|dev-source|release-source/);
    if (wait) assert.equal(r.headers.get('retry-after'), String(wait));
  }
  let r = await server({ notion: () => new Response('<html>', { status: 200 }) }).send();
  assert.deepEqual([r.status, r.data.code], [502, 'NOTION_BAD_RESPONSE']);
  r = await server({ notion: () => { throw new TypeError('socket detail'); } }).send();
  assert.deepEqual([r.status, r.data.code], [503, 'NOTION_UNAVAILABLE']); assert.doesNotMatch(r.raw, /socket/);
});

test('a slow Notion stops at the server limit', { timeout: 15000 }, async () => {
  const s = server({ notion: ({ init }) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))) });
  const began = Date.now(), r = await s.send();
  assert.deepEqual([r.status, r.data.code], [504, 'NOTION_TIMEOUT']); assert.ok(Date.now() - began < 11000);
});

test('no service_role, database, browser storage, HTML strings or page-wide listeners', async () => {
  const code = source.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, ''); // comments say "no service_role"; check the code itself
  assert.doesNotMatch(code, /service_role|\.from\(|\.rpc\(|console\./i);
  const s = server(); await s.send(); assert.equal(s.args()[1], 'public-fixture');
  const main = read('hani-main.js').replace(/\r\n/g, '\n');
  const from = main.indexOf('// Home "오늘의 회장님" Read-Only Notion Card'), to = main.indexOf('  homeNotionEl.addEventListener(\n    \'toggle\'', from);
  assert.ok(from > 0 && to > from);
  const client = main.slice(from, to + 400);
  assert.doesNotMatch(client, /localStorage|sessionStorage|indexedDB|innerHTML|insertAdjacentHTML|setInterval|\bcommit\(|\bsave\(|(?:document|window)\.addEventListener|NOTION_API_KEY/);
  for (const name of ['lockLoginGate', 'showLoginRecoveryGate', 'clearLoginGateSession']) {
    const at = main.indexOf(`function ${name}(`); assert.match(main.slice(at, at + 400), /homeNotionInvalidate\(\)/, name);
  }
  assert.equal((read('index.html').match(/id="homeNotionCard"/g) || []).length, 1);
});
