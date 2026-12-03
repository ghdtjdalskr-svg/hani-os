// content split 1-c1: Gemini reports read content/reports/index.json + *.md first,
// fall back to the embedded catalog on 404/older-version/bad-format/no-loader,
// fall back to embedded body on .md 404, and never write to storage.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const main = read('hani-main.js');
const loaderCode = read('hani-content-loader.js');
const html = read('index.html');
const START = '/* HANI_GEMINI_REPORTS_BUNDLE_START */';
const END = '/* HANI_GEMINI_REPORTS_BUNDLE_END */';
const bundleSlice = main.slice(main.indexOf(START), main.indexOf(END) + END.length);
const embedded = JSON.parse(bundleSlice.match(/globalThis\.HaniGeminiReportCatalog=Object\.freeze\(([^\r\n]+)\);/)[1]);
const INDEX_URL = './content/reports/index.json';
const CONTENT_BASE = './content/reports/';
const diskIndexPath = path.join(root, 'content/reports/index.json');
const stripBodies = catalog => ({
  ...catalog,
  reports: catalog.reports.map(({ body: _body, ...meta }) => meta),
});
const contentFeed = fs.existsSync(diskIndexPath) ? JSON.parse(read('content/reports/index.json')) : stripBodies(embedded);

const loaderAt = html.indexOf('hani-content-loader.js');
const mainAt = html.indexOf('src="./hani-main.js');
assert.ok(loaderAt > 0 && loaderAt < mainAt, 'loader script tag comes before hani-main.js');
assert.doesNotMatch(
  html.slice(html.lastIndexOf('<script', loaderAt), html.indexOf('</script>', loaderAt)),
  /\b(?:defer|async)\b/,
  'loader loads synchronously'
);

function node(tag, text = '') {
  return {
    tag,
    textContent: text,
    children: [],
    dataset: {},
    value: '',
    hidden: false,
    classList: { contains: () => false },
    events: {},
    setAttribute(key, value) { this[key] = value; },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    addEventListener(type, handler) { this.events[type] = handler; },
    closest(selector) { return selector === 'button' ? this : null; },
  };
}

const nodeText = item => (item.textContent || '') + (item.children ? item.children.map(nodeText).join(' ') : '');

function fixture(responses, { withLoader = true, catalog = embedded } = {}) {
  const calls = [];
  let storageWrites = 0;
  const nodes = Object.fromEntries(
    ['geminiReports', 'geminiReportStatus', 'geminiReportList', 'geminiReportSearch',
      'geminiReportFilter', 'geminiReportCount', 'geminiReportDetail']
      .map(id => [id, node('div')])
  );
  nodes.geminiReportFilter.value = 'all';

  const fetch = async (url, options) => {
    calls.push({ url, options });
    const entry = responses[url];
    if (!entry) return { ok: false, status: 404, json: async () => ({}), text: async () => '' };
    if (entry === 'offline') throw new Error('offline');
    if (entry === 'bad-json') return { ok: true, status: 200, json: async () => { throw new SyntaxError('bad json'); }, text: async () => '{bad' };
    if (typeof entry === 'string') return { ok: true, status: 200, text: async () => entry, json: async () => { throw new SyntaxError('not json'); } };
    return { ok: true, status: 200, json: async () => structuredClone(entry), text: async () => JSON.stringify(entry) };
  };

  const countWrite = () => { storageWrites += 1; throw new Error('storage write forbidden'); };
  const storage = { getItem: () => null, setItem: countWrite, removeItem: countWrite, clear: countWrite };
  const ctx = vm.createContext({
    document: {
      getElementById: id => nodes[id] || null,
      createElement: node,
      createTextNode: text => node('text', text),
    },
    fetch,
    AbortController,
    setTimeout,
    clearTimeout,
    console: { warn() {} },
    localStorage: storage,
    sessionStorage: storage,
  });
  ctx.globalThis = ctx;
  if (withLoader) vm.runInContext(loaderCode, ctx);
  vm.runInContext(bundleSlice, ctx);
  if (catalog !== embedded) ctx.HaniGeminiReportCatalog = structuredClone(catalog);
  return {
    ctx,
    calls,
    nodes,
    storageWrites: () => storageWrites,
    detailText: () => nodeText(nodes.geminiReportDetail),
  };
}

const sortedEmbedded = embedded.reports.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
const latestEmbedded = sortedEmbedded[0];
const latestSnippet = latestEmbedded.body.split('\n').find(line => line.trim() && !line.startsWith('#')).trim().slice(0, 18);

// 1. content 정상: index.json + 최신 .md fetch, 메모리 캐시 재사용, refresh 시 재요청, 저장 0회
{
  const extraReport = {
    title: '콘텐츠 분리 1-c1 신규 보고서',
    release_version: 'v2.9.999',
    review_status: 'approved',
    file: '2099-12-31-v2.9.999-content-test.md',
    id: '2099-12-31-v2.9.999-content-test',
    date: '2099-12-31',
    previous_report_id: latestEmbedded.id,
  };
  const nextContent = {
    catalog_version: embedded.catalog_version + 1,
    reports: [...stripBodies(contentFeed).reports, extraReport],
  };
  const responses = {
    [INDEX_URL]: nextContent,
    [CONTENT_BASE + extraReport.file]: '# HANI OS v2.9.999 개발노트\n\n## 이번 업데이트 한줄 요약\n콘텐츠 분리 신규 본문 확인용 문장입니다.\n',
    [CONTENT_BASE + latestEmbedded.file]: latestEmbedded.body,
  };
  const f = fixture(responses);
  await f.ctx.HaniGeminiReports.render();
  assert.deepEqual(f.calls.map(c => c.url), [INDEX_URL, CONTENT_BASE + extraReport.file]);
  assert.equal(f.calls[0].options.cache, 'no-store');
  assert.equal(f.calls[0].options.credentials, 'omit');
  assert.equal(f.calls[1].options.cache, 'no-store');
  assert.equal(f.calls[1].options.credentials, 'omit');
  assert.equal(f.nodes.geminiReportList.children.length, nextContent.reports.length);
  assert.equal(f.nodes.geminiReportStatus.hidden, true);
  assert.ok(f.detailText().includes('콘텐츠 분리 신규 본문 확인용 문장입니다.'));
  assert.equal(f.storageWrites(), 0);

  // 같은 보고서 재클릭 시 메모리 캐시 사용 (추가 fetch 0회)
  const firstItem = f.nodes.geminiReportList.children[0];
  await f.nodes.geminiReports.events.click({ target: firstItem });
  assert.equal(f.calls.length, 2);
  // 목록 새로고침 시 index + .md 재요청
  await f.ctx.HaniGeminiReports.render(true);
  assert.equal(f.calls.length, 4);
  assert.equal(f.storageWrites(), 0);
}

// 2. content 목록 404 (및 네트워크 오류) -> 앱 안 카탈로그 표시, 에러 배너 없음, 저장 0회
for (const badIndex of ['missing', 'offline']) {
  const f = fixture(badIndex === 'missing' ? {} : { [INDEX_URL]: 'offline' });
  await f.ctx.HaniGeminiReports.render();
  assert.deepEqual(f.calls.map(c => c.url), [INDEX_URL], badIndex);
  assert.equal(f.nodes.geminiReportList.children.length, embedded.reports.length, badIndex);
  assert.equal(f.nodes.geminiReportStatus.hidden, true, badIndex);
  assert.ok(f.detailText().includes(latestSnippet), badIndex);
  assert.equal(f.storageWrites(), 0, badIndex);
}

// 3. content 목록의 판번호가 더 낮음 -> 앱 안 카탈로그 사용, 저장 0회
{
  const older = {
    catalog_version: embedded.catalog_version - 1,
    reports: stripBodies(contentFeed).reports.slice(0, 1),
  };
  const f = fixture({ [INDEX_URL]: older });
  await f.ctx.HaniGeminiReports.render();
  assert.deepEqual(f.calls.map(c => c.url), [INDEX_URL]);
  assert.equal(f.nodes.geminiReportList.children.length, embedded.reports.length);
  assert.equal(f.nodes.geminiReportStatus.hidden, true);
  assert.ok(f.detailText().includes(latestSnippet));
  assert.equal(f.storageWrites(), 0);
}

// 4. 목록 형식 오류 -> 앱 안 카탈로그 사용, 에러 배너 없음, 저장 0회
{
  const badShapes = [
    'bad-json',
    { catalog_version: 0, reports: [] },
    { catalog_version: embedded.catalog_version, reports: 'not-array' },
    { catalog_version: embedded.catalog_version, reports: [{ ...stripBodies(contentFeed).reports[0], release_version: 'invalid' }] },
    { catalog_version: embedded.catalog_version, reports: [{ ...stripBodies(contentFeed).reports[0], file: '2026-10-04-..md' }] },
  ];
  for (const bad of badShapes) {
    const f = fixture({ [INDEX_URL]: bad });
    await f.ctx.HaniGeminiReports.render();
    assert.deepEqual(f.calls.map(c => c.url), [INDEX_URL]);
    assert.equal(f.nodes.geminiReportList.children.length, embedded.reports.length);
    assert.equal(f.nodes.geminiReportStatus.hidden, true);
    assert.ok(f.detailText().includes(latestSnippet));
    assert.equal(f.storageWrites(), 0);
  }
}

// 5. 본문 404 -> 앱 안 같은 id의 body로 대체, 저장 0회 (앱 안에도 없으면 기존 읽기 실패 안내)
{
  const sameVersionIndex = {
    catalog_version: embedded.catalog_version,
    reports: stripBodies(embedded).reports,
  };
  const f = fixture({ [INDEX_URL]: sameVersionIndex });
  await f.ctx.HaniGeminiReports.render();
  assert.deepEqual(f.calls.map(c => c.url), [INDEX_URL, CONTENT_BASE + latestEmbedded.file]);
  assert.equal(f.nodes.geminiReportList.children.length, embedded.reports.length);
  assert.equal(f.nodes.geminiReportStatus.hidden, true);
  assert.ok(f.detailText().includes(latestSnippet));
  assert.equal(f.storageWrites(), 0);

  const orphan = {
    title: '본문 없는 신규 보고서',
    release_version: 'v2.9.998',
    review_status: 'approved',
    file: '2099-12-30-v2.9.998-orphan.md',
    id: '2099-12-30-v2.9.998-orphan',
    date: '2099-12-30',
    previous_report_id: latestEmbedded.id,
  };
  const fOrphan = fixture({
    [INDEX_URL]: { catalog_version: embedded.catalog_version + 1, reports: [...stripBodies(embedded).reports, orphan] },
  });
  await fOrphan.ctx.HaniGeminiReports.render();
  assert.equal(fOrphan.nodes.geminiReportList.children.length, embedded.reports.length + 1);
  assert.ok(fOrphan.detailText().includes('보고서를 읽지 못했습니다.'));
  assert.equal(fOrphan.nodes.geminiReportStatus.textContent, '보고서 읽기 실패');
  assert.equal(fOrphan.storageWrites(), 0);
}

// 6. 로더 없음 -> fetch 호출 없이 앱 안 카탈로그 정상 동작, 저장 0회
{
  const f = fixture({}, { withLoader: false });
  await f.ctx.HaniGeminiReports.render();
  assert.equal(f.calls.length, 0);
  assert.equal(f.nodes.geminiReportList.children.length, embedded.reports.length);
  assert.equal(f.nodes.geminiReportStatus.hidden, true);
  assert.ok(f.detailText().includes(latestSnippet));
  assert.equal(f.storageWrites(), 0);
}

// 정적 계약: content/ 리터럴 fetch 없음, 마커 내 저장소/타이머 추가 없음
// Report bodies mention these words in prose; check the renderer code only.
const codeSlice = bundleSlice.replace(/globalThis\.HaniGeminiReportCatalog=Object\.freeze\([^\r\n]+\);/, '');
assert.doesNotMatch(codeSlice, /fetch\(\s*['"][^'"]*content\//, 'content path never literal-fetched');
assert.doesNotMatch(codeSlice, /\b(?:localStorage|sessionStorage|setTimeout|setInterval)\b/, 'no storage or timer added');

console.log('PASS content 1-c1: content first, 404/version/schema fallback, body fallback, no-loader, zero storage writes');
