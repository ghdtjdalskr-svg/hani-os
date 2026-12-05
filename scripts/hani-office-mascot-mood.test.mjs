// Office idea ② (12/5): department mascots have one mood per KST day; first tap says it, every tap plays its reaction. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const js = fs.readFileSync(new URL('../hani-office-live.js', import.meta.url), 'utf8');
const block = (() => { const i = js.indexOf('  const companionMoods=Object.freeze({'), j = js.indexOf('  function openBubble(', i); assert.ok(i > 0 && j > i); return js.slice(i, j); })();
const api = (() => { const c = {}; vm.createContext(c); vm.runInContext(block + '\nglobalThis.api={companionMoods,companionMood};', c); return c.api; })();
const ids = ['companion-frog', 'companion-penguin', 'companion-otter', 'companion-chick', 'companion-fox', 'companion-sikppang'];
const reacts = new Set(['hop', 'nod', 'wiggle', 'lean', 'tap', 'stand']);

test('six mascots, seven moods each, only existing reactions, short polite lines, nothing stored', () => {
  assert.deepEqual(Object.keys(api.companionMoods), ids);
  for (const id of ids) {
    const list = api.companionMoods[id];
    assert.equal(list.length, 7, id);
    assert.equal(new Set(list.map(m => m.mood)).size, 7, id + ' moods distinct');
    assert.ok(new Set(list.map(m => m.react)).size >= 3, id + ' mixes reactions');
    for (const m of list) {
      assert.ok(reacts.has(m.react), id + ' ' + m.react);
      assert.ok(m.line.length >= 8 && m.line.length <= 24, id + ' ' + m.line);
      assert.match(m.line, /회장님/);
      assert.ok(m.mood.length >= 2 && m.mood.length <= 5 && m.emoji);
    }
  }
  assert.doesNotMatch(block, /localStorage|sessionStorage|setTimeout|setInterval|Math\.random|fetch\(/);
});

test('one mood per KST day; a week shows all seven; the day turns at KST midnight', () => {
  const at = s => Date.parse(s);
  for (const id of ids) {
    const week = [];
    for (let d = 0; d < 7; d++) week.push(api.companionMood(id, at('2026-12-07T12:00:00+09:00') + d * 86400000).mood);
    assert.equal(new Set(week).size, 7, id);
    const a = api.companionMood(id, at('2026-12-05T00:00:30+09:00')), b = api.companionMood(id, at('2026-12-05T23:59:30+09:00')), c = api.companionMood(id, at('2026-12-04T23:59:30+09:00'));
    assert.equal(a.mood, b.mood); assert.equal(a.day, '2026-12-05'); assert.equal(c.day, '2026-12-04'); assert.notEqual(a.mood, c.mood);
  }
  assert.equal(api.companionMood('pet-cheese', Date.now()), null, 'office pets keep their old taps');
  assert.equal(api.companionMood('kid-suyeon', Date.now()), null, 'kids keep their old taps');
});

test('tap path: mood resets the round once per day, mood reaction on every tap, mood line first then the old lines', () => {
  assert.match(js, /mood=automatic\?null:companionMood\(person\.id,Date\.now\(\)\);if\(mood&&actor\.officeMoodDay!==mood\.day\)\{actor\.officeMoodDay=mood\.day;actor\.officeResidentTap=0\}/);
  assert.match(js, /actor\.officeReactions\.request\(mood\?mood\.react:person\.pet\?'hop':'tap',Date\.now\(\),true\)/);
  assert.match(js, /line:turn===0\?mood\.emoji\+' '\+mood\.mood\+' · '\+mood\.line:mood\?person\.lines\[turn-1\]:/);
  // Simulate the round: L old lines + 1 mood line.
  const L = 3, seq = [];
  for (let index = 0; index < 9; index++) { const turn = index % (L + 1); seq.push(turn === 0 ? 'M' : 'L' + (turn - 1)); }
  assert.deepEqual(seq, ['M', 'L0', 'L1', 'L2', 'M', 'L0', 'L1', 'L2', 'M']);
});
