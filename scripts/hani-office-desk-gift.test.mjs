// S1 (12/6): a small gift on the 4F chairman desk, picked from the KST date and hour only. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = read('hani-office-live.js'), css = read('hani-office-live.css');
const start = js.indexOf('  // S1 (12/6): a small gift left on the 4F chairman desk'), end = js.indexOf('  // Each floor owns persistent decorative slots', start);
const block = js.slice(start, end);
const { DESK_GIFTS, deskGiftFor } = new Function(block.slice(0, block.indexOf('  const deskGiftRead=')) + 'return {DESK_GIFTS,deskGiftFor};')();
const at = iso => deskGiftFor(Date.parse(iso), DESK_GIFTS);

test('one block, read-only: no storage, save, fetch, timers of its own or innerHTML', () => {
  assert.ok(start > 0 && end > start);
  assert.equal(js.split('function deskGiftFor(').length - 1, 1);
  assert.doesNotMatch(block, /localStorage|sessionStorage|\bsave\(|fetch\(|setInterval|requestAnimationFrame|innerHTML|Observer/);
  assert.equal(block.split('setTimeout').length - 1, 0, 'closing uses the shared bubble timer');
  assert.match(block, /queueBubbleTimer\(/);
});

test('catalog: staff say 회장님, kids say 아빠, short lines without numbers, unique gifts, real ids', () => {
  assert.equal(DESK_GIFTS.kids.length, 12);
  assert.deepEqual([...new Set(DESK_GIFTS.kids.map(n => n.giver))].sort(), ['kid-suhyeon', 'kid-suyeon']);
  assert.ok(DESK_GIFTS.staff.length >= 20);
  const snack = js.slice(js.indexOf('const snackLines={'), js.indexOf('};', js.indexOf('const snackLines={')));
  const staffIds = [...snack.matchAll(/^\s+([a-z]+):\[/gm)].map(m => m[1]);
  for (const n of DESK_GIFTS.staff) assert.ok(staffIds.includes(n.giver) || n.giver === 'iseul' || n.giver === 'eunha', n.giver);
  assert.ok(!DESK_GIFTS.staff.some(n => n.giver === 'seongmin') && !DESK_GIFTS.kids.some(n => n.giver === 'seongmin'));
  for (const n of DESK_GIFTS.staff) assert.match(n.line, /회장님/, n.line);
  for (const n of DESK_GIFTS.kids) assert.match(n.line, /아빠/, n.line);
  for (const n of [...DESK_GIFTS.staff, ...DESK_GIFTS.kids]) {
    assert.ok(n.line.length >= 12 && n.line.length <= 34, n.line);
    assert.doesNotMatch(n.line, /\d/, n.line);
    assert.ok(n.gift.length >= 2 && n.gift.length <= 8, n.gift);
    assert.ok(n.emoji && n.name, n.giver);
  }
  const gifts = [...DESK_GIFTS.staff, ...DESK_GIFTS.kids].map(n => n.gift);
  assert.equal(new Set(gifts).size, gifts.length, 'gifts unique');
});

test('timing: weekday mornings staff, evenings on some days, weekends kids, nothing at night', () => {
  assert.equal(at('2026-12-07T07:59:00+09:00'), null);
  assert.equal(at('2026-12-07T13:00:00+09:00'), null);
  assert.equal(at('2026-12-07T21:00:00+09:00'), null);
  assert.equal(at('2026-12-07T03:00:00+09:00'), null);
  const a = at('2026-12-07T08:00:00+09:00'), b = at('2026-12-07T12:59:00+09:00');
  assert.ok(a && !a.giver.startsWith('kid-'), 'Monday morning is staff');
  assert.deepEqual(a, b, 'same slot, same note');
  assert.equal(a.key, '2026-12-07|am');
  // KST: 23:30 UTC on 12/6 is 08:30 Monday 12/7 in Korea.
  assert.deepEqual(deskGiftFor(Date.parse('2026-12-06T23:30:00Z'), DESK_GIFTS), a);
  let evenings = 0, weekendStaff = 0, mornings = 0, kidsEvenings = 0, givers = new Set();
  for (let d = 0; d < 364; d++) {
    const base = Date.parse('2027-01-01T00:00:00+09:00') + d * 86400000, dow = new Date(base + 32400000).getUTCDay(), weekend = dow === 0 || dow === 6;
    const am = deskGiftFor(base + 9 * 3600000, DESK_GIFTS), pm = deskGiftFor(base + 18 * 3600000, DESK_GIFTS);
    assert.ok(am, 'a morning gift every day');
    mornings++; givers.add(am.giver); if (pm) { evenings++; givers.add(pm.giver); if (!weekend && pm.giver.startsWith('kid-')) kidsEvenings++; }
    for (const g of [am, pm]) if (g && weekend && !g.giver.startsWith('kid-')) weekendStaff++;
  }
  assert.equal(mornings, 364);
  assert.ok(evenings > 364 * 0.45 && evenings < 364 * 0.75, 'evenings ' + evenings);
  assert.equal(weekendStaff, 0, 'weekends belong to the kids');
  assert.ok(kidsEvenings > 20, 'weekday evenings sometimes the kids: ' + kidsEvenings);
  assert.ok(givers.size >= 18, 'many different givers over a year: ' + givers.size);
});

test('wiring: one persistent button on the 4F desk, shared click path and bubble, refreshed with the barista, CSS present', () => {
  assert.equal(js.split("deskGift.className='hani-office-desk-gift'").length - 1, 1);
  assert.match(block, /hidden=!gift\|\|activeFloor!=='4f'\|\|map\.dataset\.art!=='floor'/);
  assert.match(js, /if\(event\.target\.closest\?\.\('\.hani-office-desk-gift'\)===deskGift\)\{if\(!dismissOnly\)openDeskGift\(\);return\}\r?\n\s+if\(event\.target\.closest\?\.\('\.hani-office-barista'\)===baristaButton\)/);
  assert.equal(js.split('updateDeskGift(').length - 1, 1 + 1 + 3, 'definition + open + three refresh points');
  assert.match(js, /updateBarista\(\);updateDeskGift\(\);\r?\n\s+updateAtmosphere/);
  assert.match(block, /deskGiftEmoji\.textContent=gift\.emoji/);
  for (const sel of ['.hani-office-desk-gift{position:absolute;', '.hani-office-desk-gift[hidden],.login-locked .hani-office-desk-gift{display:none}', '.hani-office-desk-gift[data-opened="true"]::before{display:none}', '@media (prefers-reduced-motion:reduce){.hani-office-desk-gift::before{animation:none']) assert.ok(css.includes(sel), sel);
});
