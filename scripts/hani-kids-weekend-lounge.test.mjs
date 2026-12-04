// 12/4 회장님: on weekends 수연·수현 still follow the chairman, but sometimes each one goes off on their own
// to play in the 5F kids·pet lounge. Source-level guards plus a deterministic schedule check (display only).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const src = fs.readFileSync(path.join(root, 'hani-office-live.js'), 'utf8');
const slice = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const seed = v => { let n = 2166136261; for (const ch of v) n = Math.imul(n ^ ch.charCodeAt(0), 16777619); return n >>> 0; };
const trips = (day, id) => { const am = 37800 + seed(day + '|kids-weekend-am|' + id) % 5400; return seed(day + '|kids-weekend-pm|' + id) % 3 ? [am, 50400 + seed(day + '|kids-weekend-pm-at|' + id) % 7200] : [am]; };

test('weekend kids get their own lounge trips on separate play spots, display only', () => {
  assert.match(src, /const kidWeekendTrips=\(day,id\)=>\{const am=37800\+residentSeed\(day\+'\|kids-weekend-am\|'\+id\)%5400;return residentSeed\(day\+'\|kids-weekend-pm\|'\+id\)%3\?\[am,50400\+residentSeed\(day\+'\|kids-weekend-pm-at\|'\+id\)%7200\]:\[am\]\};/);
  const fn = slice('  function creativePetState(', '  const companionHeld=new Map();');
  assert.match(fn, /target=person\.id==='kid-suhyeon'\?'lounge_kids_play_b':'lounge_kids_play_a';stay=1200;/);
  assert.match(fn, /target='lounge_kids_play_a';start=67200\+residentSeed\(day\+'\|kids-lounge'\)%6000;stay=900;\}/);
  assert.doesNotMatch(fn, /localStorage|sessionStorage|setTimeout|setInterval|addEventListener/);
  assert.match(src, /if\(person\.kid&&\(weekend\|\|person\.id===visitor\)\)\{const lounge=creativePetState\(person,now,reduced,people\.concat\(states\),'4f'\);/);
  // Kids still follow on weekends whenever they are not on a lounge trip.
  assert.match(src, /person\.kid\?weekend\|\|person\.id===visitor:false;/);
});

test('every weekend day: one morning trip each, an afternoon trip on some days, all inside 10:30-16:30', () => {
  let afternoons = 0, total = 0;
  for (let d = 0; d < 56; d++) {
    const day = new Date(Date.UTC(2026, 11, 5 + d)).toISOString().slice(0, 10);
    for (const id of ['kid-suyeon', 'kid-suhyeon']) {
      const t = trips(day, id); total++;
      assert.ok(t[0] >= 37800 && t[0] + 1800 <= 45000, day + ' ' + id + ' morning trip ends by 12:30');
      if (t.length > 1) { afternoons++; assert.ok(t[1] >= 50400 && t[1] + 1800 <= 59400, day + ' ' + id + ' afternoon trip ends by 16:30'); }
    }
  }
  assert.ok(afternoons > total / 3 && afternoons < total, 'afternoon trips happen on some days, not every day');
});
