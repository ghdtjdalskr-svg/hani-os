// S4 (12/6): the 2F lounge daily poll. One question per KST day from the date only; the chairman's pick is memory-only. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = read('hani-office-live.js'), css = read('hani-office-live.css');
const start = js.indexOf('  // S4 (12/6): the 2F lounge daily poll'), end = js.indexOf('  // Each floor owns persistent decorative slots', start);
const block = js.slice(start, end);
const { DAILY_POLLS, dailyPollFor, dailyPollTally } = new Function(block.slice(0, block.indexOf('  let pollPick=null;')) + 'return {DAILY_POLLS,dailyPollFor,dailyPollTally};')();
const STAFF = ['hani', 'yuna', 'mir', 'seoyun', 'dohyun', 'serin', 'yuri', 'arin', 'gaeun', 'jieun', 'haru', 'naeun', 'hina', 'minji', 'sooyeon', 'sua', 'taeo', 'hyejin', 'ieum', 'daon', 'yoonseul', 'iseul', 'eunha'];

test('one block, read-only: no storage, save, fetch, timers or innerHTML; pick lives in memory only', () => {
  assert.ok(start > 0 && end > start);
  assert.equal(js.split('function dailyPollFor(').length - 1, 1);
  assert.doesNotMatch(block, /localStorage|sessionStorage|indexedDB|document\.cookie|\bsave\(|fetch\(|setTimeout|setInterval|requestAnimationFrame|innerHTML|Observer|createElementNS/);
  assert.equal(js.split('pollPick=').length - 1, 2, 'declared once, set only by voteDailyPoll');
  assert.match(block, /function voteDailyPoll\(side\)\{const \{day,poll\}=dailyPollFor\(Date\.now\(\),DAILY_POLLS\);pollPick=\{day,id:poll\.id,side\};renderDailyPoll\(\)\}/);
});

test('catalog: 28 light questions, six different staff with a reason each, everyone votes often', () => {
  assert.equal(DAILY_POLLS.length, 28);
  assert.equal(new Set(DAILY_POLLS.map(p => p.id)).size, 28);
  const count = new Map(STAFF.map(id => [id, 0])), splits = new Set();
  for (const p of DAILY_POLLS) {
    assert.match(p.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, p.id);
    const qn = [...p.q].length; assert.ok(qn >= 8 && qn <= 22 && p.q.endsWith('?'), p.q);
    assert.notEqual(p.a.label, p.b.label, p.id);
    const voters = [...p.a.votes, ...p.b.votes].map(v => v.id);
    assert.equal(voters.length, 6, p.id); assert.equal(new Set(voters).size, 6, p.id + ' six different staff');
    assert.ok([2, 3, 4].includes(p.a.votes.length), p.id + ' split'); splits.add(p.a.votes.length);
    for (const o of [p.a, p.b]) {
      const ln = [...o.label].length; assert.ok(ln >= 2 && ln <= 8, o.label);
      assert.ok(o.emoji && [...o.emoji].length <= 4, o.emoji);
      const cn = [...o.cheer].length; assert.ok(cn >= 8 && cn <= 30, o.cheer); assert.doesNotMatch(o.cheer, /\d/, o.cheer);
      for (const v of o.votes) {
        assert.ok(STAFF.includes(v.id), v.id); count.set(v.id, count.get(v.id) + 1);
        const n = [...v.line].length; assert.ok(n >= 8 && n <= 26, v.line); assert.doesNotMatch(v.line, /\d/, v.line);
      }
    }
    assert.doesNotMatch(JSON.stringify(p), /seongmin/);
  }
  for (const [id, n] of count) assert.ok(n >= 4, id + ' votes ' + n);
  assert.equal(splits.size, 3, 'mixes 3:3, 4:2 and 2:4');
  for (const id of STAFF) assert.ok(fs.existsSync(new URL('../assets/profiles/thumb/hani-profile-' + id + '-128.webp', import.meta.url)), id);
});

test('timing: same poll all KST day, a new one at KST midnight, four weeks show every poll once', () => {
  const at = iso => dailyPollFor(Date.parse(iso), DAILY_POLLS);
  const mon = at('2026-12-07T00:00:00+09:00');
  assert.deepEqual(at('2026-12-07T23:59:59+09:00'), mon);
  assert.equal(mon.day, '2026-12-07');
  assert.notEqual(at('2026-12-06T23:59:59+09:00').poll.id, mon.poll.id);
  assert.deepEqual(dailyPollFor(Date.parse('2026-12-06T15:00:00Z'), DAILY_POLLS), mon, 'KST midnight boundary');
  const ids = Array.from({ length: 28 }, (_, d) => dailyPollFor(Date.parse('2027-01-01T12:00:00+09:00') + d * 86400000, DAILY_POLLS).poll.id);
  assert.equal(new Set(ids).size, 28);
  for (let d = 1; d < 28; d++) assert.notEqual(ids[d], ids[d - 1]);
});

test('tally: chairman adds exactly one vote to the side he picks', () => {
  const p = DAILY_POLLS[0], a = p.a.votes.length, b = p.b.votes.length;
  assert.deepEqual(dailyPollTally(p, null), { a, b, percentA: Math.round(a / 6 * 100) });
  assert.deepEqual(dailyPollTally(p, 'a'), { a: a + 1, b, percentA: Math.round((a + 1) / 7 * 100) });
  assert.deepEqual(dailyPollTally(p, 'b'), { a, b: b + 1, percentA: Math.round(a / 7 * 100) });
});

test('wiring: one 2F board and one card, shared click path, Escape and floor change close, CSS present', () => {
  assert.equal(js.split("pollBoard.className='hani-office-poll'").length - 1, 1);
  assert.equal(js.split("pollCard.className='hani-office-poll-card'").length - 1, 1);
  assert.match(block, /const hidden=activeFloor!=='2f'\|\|map\.dataset\.art!=='floor';/);
  assert.match(block, /if\(hidden\)closeDailyPoll\(false\)/);
  assert.match(js, /if\(pollCard\.contains\(event\.target\)\)\{if\(!dismissOnly\)\{const pick=event\.target\.closest\?\.\('\[data-poll-side\]'\);if\(pick&&pollChoices\.contains\(pick\)\)voteDailyPoll\(pick\.dataset\.pollSide\);else if\(event\.target===pollCard\|\|event\.target\.closest\?\.\('\.hani-office-poll-close'\)===pollClose\)closeDailyPoll\(\)\}return\}/);
  assert.match(js, /if\(event\.target\.closest\?\.\('\.hani-office-poll'\)===pollBoard\)\{if\(!dismissOnly\)openDailyPoll\(\);return\}/);
  assert.match(js, /else if\(event\.key==='Escape'\)\{(?:closeTreasure\(\);)?closeDailyPoll\(\);closePhotobooth\(\);closeBubble\(true,true\)\}/);
  assert.equal(js.split('updateDailyPoll(').length - 1, 1 + 3, 'definition + three refresh points');
  assert.match(block, /pollVoters=\[0,1,2,3,4,5\]\.map/);
  for (const sel of ['.hani-office-poll{position:absolute;', '.hani-office-poll-card{position:fixed;inset:0;', '.hani-office-poll-card[hidden]{display:none}', '.hani-office-poll-choices{display:grid;grid-template-columns:1fr 1fr;', '.hani-office-poll-choice[aria-pressed="true"]{']) assert.ok(css.includes(sel) || css.includes(sel.replace('{display:none}', '')), sel);
});
