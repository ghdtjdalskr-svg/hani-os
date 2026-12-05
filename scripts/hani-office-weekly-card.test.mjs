// Office idea ④ (12/5): Friday~Sunday weekly highlight card in the floor caption. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const js = fs.readFileSync(new URL('../hani-office-live.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../hani-office-live.css', import.meta.url), 'utf8');
const block = (() => { const i = js.indexOf('  function weeklyHighlight(now){'), j = js.indexOf('  function updateBuilding(force=false,animate=true){', i); assert.ok(i > 0 && j > i); return js.slice(i, j); })();
const make = ({ best = null, releases = null, bestThrows = false } = {}) => {
  const asked = [];
  const c = {
    window: { HaniBoard: { weeklyBest: t => { asked.push(t); if (bestThrows) throw new Error('x'); return best ? [best] : []; } } },
    tapLines: { episode: now => { const d = new Date(now.getTime() + 32400000), w = d.getUTCDay(); return w === 0 || w === 6 ? null : { title: 'T' + d.toISOString().slice(0, 10) }; } },
    askReleases: () => releases
  };
  vm.createContext(c); vm.runInContext(block + '\nglobalThis.f=weeklyHighlight;', c); return { f: c.f, asked };
};
const at = s => new Date(Date.parse(s));

test('shown Friday, Saturday and Sunday (KST) only; the week is Monday~Friday of the same week', () => {
  const { f } = make();
  for (const s of ['2026-11-30T12:00:00+09:00', '2026-12-01T12:00:00+09:00', '2026-12-03T23:59:00+09:00', '2026-12-07T00:01:00+09:00']) assert.equal(f(at(s)), null, s);
  for (const s of ['2026-12-04T00:01:00+09:00', '2026-12-05T12:00:00+09:00', '2026-12-06T23:59:00+09:00']) {
    const w = f(at(s));
    assert.equal(w.head, '📰 이번 주 사무실 하이라이트 · 11/30~12/4', s);
    assert.equal(w.rows[0], '🎬 이번 주 연속극 「T2026-12-04」 완결');
    assert.equal(w.rows.at(-1), '🔜 다음 주 연속극 「T2026-12-07」');
  }
  assert.equal(f(at('2027-01-01T12:00:00+09:00')).head, '📰 이번 주 사무실 하이라이트 · 12/28~1/1', 'year turn');
});

test('lounge and release rows appear only with data; releases counted Monday..today, newest named', () => {
  const releases = [{ date: '2026-12-05', title: '내일 것' }, { date: '2026-12-04', title: ' 11월 퀸 ' }, { date: '2026-12-01', title: 'b' }, { date: '2026-11-30', title: 'c' }, { date: '2026-11-29', title: 'old' }, null];
  const { f, asked } = make({ best: { title: ' 인기 글 ' }, releases: releases.slice(1) });
  const w = f(at('2026-12-04T15:00:00+09:00'));
  assert.deepEqual([...w.rows], ['🎬 이번 주 연속극 「T2026-12-04」 완결', '📝 라운지 인기글 · 인기 글', '🚀 이번 주 배포 3번 · 최근 11월 퀸', '🔜 다음 주 연속극 「T2026-12-07」']);
  assert.equal(asked[0], Date.parse('2026-12-04T15:00:00+09:00'));
  assert.equal(make({ releases }).f(at('2026-12-04T15:00:00+09:00')).rows[1], '🚀 이번 주 배포 3번 · 최근 11월 퀸', 'future-dated entries skipped');
});

test('a broken lounge or a missing catalog never breaks the card', () => {
  const w = make({ bestThrows: true, releases: null }).f(at('2026-12-05T10:00:00+09:00'));
  assert.equal(w.rows.length, 2);
  assert.doesNotMatch(block, /localStorage|sessionStorage|setTimeout|setInterval|Math\.random|fetch\(|innerHTML/);
});

test('one persistent slot after the drama line, rebuilt only when its text changes, release catalog read once', () => {
  assert.match(js, /caption\.append\(dramaCaption\);const weeklyCard=document\.createElement\('section'\)[^;]*;weeklyCard\.className='hani-building-weekly';weeklyCard\.hidden=true;/);
  assert.equal(js.split("document.createElement('section'),weeklyHead").length - 1, 1);
  assert.match(js, /\{const weekly=weeklyHighlight\(now\),key=[^;]*;if\(weeklyCard\.dataset\.key!==key\)\{/);
  assert.match(js, /function askReleases\(\)\{if\(!museumReleasesAsked&&window\.HaniReleaseCatalog\?\.load\)\{museumReleasesAsked=true;/);
  assert.match(js, /if\(i===0\)\{\r?\n\s*askReleases\(\);/);
  assert.match(css, /\.hani-building-weekly\[hidden\]\{display:none\}/);
});
