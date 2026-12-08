// S5 (12/8): the kids' treasure hunt. One hiding spot per KST day from the date only; found state is memory-only. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = read('hani-office-live.js'), css = read('hani-office-live.css');
const start = js.indexOf("  // S5 (12/8): the kids' treasure hunt"), end = js.indexOf('  // Each floor owns persistent decorative slots', start);
const block = js.slice(start, end);
const { TREASURE_SPOTS, treasureFor } = new Function(block.slice(0, block.indexOf('  let treasureFound=null;')) + 'return {TREASURE_SPOTS,treasureFor};')();
const KIDS = ['kid-suyeon', 'kid-suhyeon'];
const IDS = ['lobby-lounge', 'store-shelf', 'notice-board', 'lounge-2f', 'lounge-4f', 'globe-4f', 'library-5f', 'kids-tent-5f', 'gym-5f'];
const FLOORS = { '1f': '1층', '2f': '2층', '4f': '4층', creative: '5층' };

test('one block, read-only: no storage, save, fetch, timers or innerHTML; found state lives in memory only', () => {
  assert.ok(start > 0 && end > start);
  assert.equal(js.split('function treasureFor(').length - 1, 1);
  assert.doesNotMatch(block, /localStorage|sessionStorage|indexedDB|document\.cookie|\bsave\(|fetch\(|setTimeout|setInterval|requestAnimationFrame|innerHTML|Observer|createElementNS/);
  assert.equal(js.split('treasureFound=').length - 1, 2, 'declared once, set only by findTreasure');
  assert.match(block, /function findTreasure\(\)\{if\(treasureSpot\.hidden\)return;const t=treasureFor\(Date\.now\(\),TREASURE_SPOTS\);treasureFound=\{day:t\.day,id:t\.spot\.id\};updateTreasure\(\);openTreasure\(\)\}/);
});

test('catalog: nine fixed spots on 1F/2F/4F/5F, inside the art, each kid has a hint and a found line', () => {
  assert.deepEqual(TREASURE_SPOTS.map(s => s.id), IDS);
  for (const s of TREASURE_SPOTS) {
    assert.ok(Object.hasOwn(FLOORS, s.floor), s.id);
    assert.equal(s.label, FLOORS[s.floor], s.id);
    assert.ok(s.place.startsWith(s.label), s.id + ' place names its floor');
    assert.ok(s.x >= 40 && s.x <= 1632 && s.y >= 40 && s.y <= 901, s.id + ' sparkle stays inside the art');
    assert.ok(s.emoji && [...s.emoji].length <= 4, s.emoji);
    const n = [...s.item].length; assert.ok(n >= 3 && n <= 16, s.item);
    for (const kid of KIDS) {
      for (const kind of ['hint', 'found']) {
        const line = s[kind][kid], len = [...line].length;
        assert.ok(len >= 12 && len <= 34, kid + ' ' + kind + ' ' + line);
        assert.doesNotMatch(line, /\d(?!층)/, line);
      }
      assert.ok(s.hint[kid].includes(s.label), s.id + ' ' + kid + ' hint names the floor');
      if (kid === 'kid-suhyeon') { assert.ok(s.hint[kid].startsWith('…') && s.found[kid].startsWith('…'), s.id + ' quiet brother'); }
      else assert.match(s.hint[kid], /^아빠/, s.id + ' cheerful sister calls dad');
    }
    assert.doesNotMatch(JSON.stringify(s), /seongmin|회장님/);
  }
  const pairs = TREASURE_SPOTS.map(s => s.floor + '|' + s.x + ',' + s.y);
  assert.equal(new Set(pairs).size, 9);
});

test('timing: weekends 9-21 and weekday evenings 18-21 KST; same spot all day, every spot once in nine days, teller alternates', () => {
  const at = iso => treasureFor(Date.parse(iso), TREASURE_SPOTS);
  assert.equal(at('2026-12-12T08:59:59+09:00').active, false, 'Sat before 9');
  assert.equal(at('2026-12-12T09:00:00+09:00').active, true, 'Sat 9');
  assert.equal(at('2026-12-13T20:59:59+09:00').active, true, 'Sun before 21');
  assert.equal(at('2026-12-13T21:00:00+09:00').active, false, 'Sun 21');
  assert.equal(at('2026-12-14T17:59:59+09:00').active, false, 'Mon before 18');
  assert.equal(at('2026-12-14T18:00:00+09:00').active, true, 'Mon 18');
  assert.equal(at('2026-12-14T12:00:00+09:00').active, false, 'Mon noon');
  assert.equal(at('2026-12-12T00:30:00Z').active, true, 'KST hour, not UTC');
  const sat = at('2026-12-12T09:00:00+09:00');
  assert.equal(sat.day, '2026-12-12');
  assert.equal(at('2026-12-12T20:59:00+09:00').spot.id, sat.spot.id);
  assert.equal(treasureFor(Date.parse('2026-12-11T15:00:00Z'), TREASURE_SPOTS).day, '2026-12-12', 'KST midnight boundary');
  const days = Array.from({ length: 9 }, (_, d) => treasureFor(Date.parse('2027-01-01T19:00:00+09:00') + d * 86400000, TREASURE_SPOTS));
  assert.equal(new Set(days.map(t => t.spot.id)).size, 9);
  for (let d = 1; d < 9; d++) { assert.notEqual(days[d].spot.id, days[d - 1].spot.id); assert.notEqual(days[d].teller, days[d - 1].teller); }
  for (const t of days) assert.ok(KIDS.includes(t.teller));
});

test('wiring: one caption button, one sparkle, one card, shared click path, Escape and refresh points, CSS present', () => {
  assert.equal(js.split("treasureButton.className='btn hani-office-treasure'").length - 1, 1);
  assert.equal(js.split("treasureSpot.className='hani-office-treasure-spot'").length - 1, 1);
  assert.equal(js.split("treasureCard.className='hani-office-treasure-card'").length - 1, 1);
  assert.match(js, /caption\.append\(ctlToggle\);caption\.append\(treasureButton\);/);
  assert.match(block, /const spotHidden=locked\|\|!t\.active\|\|found\|\|activeFloor!==t\.spot\.floor\|\|map\.dataset\.art!=='floor';/);
  assert.match(block, /if\(buttonHidden\)closeTreasure\(false\);/);
  assert.match(block, /function goTreasure\(\)\{const t=treasureFor\(Date\.now\(\),TREASURE_SPOTS\);closeTreasure\(false\);if\(activeFloor!==t\.spot\.floor\)selectFloor\(t\.spot\.floor,true\);else updateTreasure\(\)\}/);
  assert.match(js, /if\(!dismissOnly&&treasureButton\.contains\(event\.target\)\)\{openTreasure\(\);return\}/);
  assert.match(js, /if\(treasureCard\.contains\(event\.target\)\)\{if\(!dismissOnly\)\{if\(event\.target\.closest\?\.\('\.hani-office-treasure-go'\)===treasureGo\)goTreasure\(\);else if\(event\.target===treasureCard\|\|event\.target\.closest\?\.\('\.hani-office-treasure-close'\)===treasureClose\)closeTreasure\(\)\}return\}/);
  assert.match(js, /if\(event\.target\.closest\?\.\('\.hani-office-treasure-spot'\)===treasureSpot\)\{if\(!dismissOnly\)findTreasure\(\);return\}/);
  assert.match(js, /else if\(event\.key==='Escape'\)\{closeTreasure\(\);closeDailyPoll\(\);closePhotobooth\(\);closeBubble\(true,true\)\}/);
  assert.equal(js.split('updateTreasure(').length - 1, 1 + 3 + 3, 'definition + three refresh points + open/go/find');
  assert.match(block, /treasureKids=\[0,1\]\.map/);
  for (const sel of ['.hani-office-treasure-spot{position:absolute;z-index:5;', '.hani-office-treasure-card{position:fixed;inset:0;', '.hani-office-treasure-card[hidden]', '.login-locked .hani-office-treasure,', '@media (prefers-reduced-motion:reduce){.hani-office-treasure-spark{animation:none}}']) assert.ok(css.includes(sel), sel);
});
