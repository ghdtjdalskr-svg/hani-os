// S2 (12/6): Lv4+ affinity staff get a starred bubble, greet the walking chairman first and may whisper once a KST day. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = read('hani-office-live.js'), css = read('hani-office-live.css');
const start = js.indexOf('  // S2 (12/6): staff at affinity Lv4+'), end = js.indexOf('  function tapActor(actor,event){', start);
const block = js.slice(start, end);
const { VIP_WHISPERS, vipWhisperFor } = new Function(block.slice(0, block.indexOf('  const vipWhispered=')) + 'return {VIP_WHISPERS,vipWhisperFor};')();
const secretIds = [...js.slice(js.indexOf('const secrets=Object.freeze({'), js.indexOf('});', js.indexOf('const secrets=Object.freeze({'))).matchAll(/^\s+'?([a-z-]+)'?:\[/gm)].map(m => m[1]);

test('one block, read-only: no storage, save, fetch, timers or innerHTML', () => {
  assert.ok(start > 0 && end > start);
  assert.equal(js.split('function vipWhisperFor(').length - 1, 1);
  assert.doesNotMatch(block, /localStorage|sessionStorage|\bsave\(|fetch\(|setTimeout|setInterval|requestAnimationFrame|innerHTML|Observer/);
});

test('catalog: every affinity staff member has four whispers, each about a different real colleague', () => {
  const staff = secretIds.filter(id => !id.startsWith('pet-'));
  assert.ok(staff.length >= 20);
  assert.deepEqual(Object.keys(VIP_WHISPERS).sort(), [...staff].sort());
  const all = [];
  for (const [id, list] of Object.entries(VIP_WHISPERS)) {
    assert.equal(list.length, 4, id);
    for (const line of list) {
      assert.ok(line.length >= 12 && line.length <= 36, line);
      assert.doesNotMatch(line, /\d|회장님한테만|수현/, line);
      all.push(line);
    }
  }
  assert.equal(new Set(all).size, all.length, 'no repeated whisper');
  const raw = JSON.parse(read('artifacts/vip-whisper/lines.json'));
  for (const [id, rows] of Object.entries(raw)) {
    assert.equal(new Set(rows.map(r => r.about)).size, 4, id + ' talks about four people');
    for (const r of rows) assert.ok(r.about !== id && staff.includes(r.about), id + ' -> ' + r.about);
  }
});

test('timing: at most one whisper decision per person per KST day, roughly two days in three', () => {
  const seen = new Set();
  const a = vipWhisperFor('hani', Date.parse('2026-12-07T09:00:00+09:00'), seen);
  assert.equal(vipWhisperFor('hani', Date.parse('2026-12-07T22:00:00+09:00'), seen), null, 'second tap same day');
  assert.equal(seen.size, 1);
  // KST rollover: 15:30 UTC is 00:30 the next Korean day; the old day key is dropped.
  vipWhisperFor('hani', Date.parse('2026-12-07T15:30:00Z'), seen);
  assert.deepEqual([...seen], ['2026-12-08|hani']);
  assert.ok(a === null || VIP_WHISPERS.hani.includes(a));
  let hits = 0, picks = new Set();
  for (let d = 0; d < 365; d++) {
    const t = Date.parse('2027-01-01T10:00:00+09:00') + d * 86400000, s = new Set();
    for (const id of Object.keys(VIP_WHISPERS)) { const w = vipWhisperFor(id, t, s); if (w) { hits++; picks.add(w); } }
  }
  const total = 365 * Object.keys(VIP_WHISPERS).length;
  assert.ok(hits > total * 0.55 && hits < total * 0.78, 'hits ' + hits + '/' + total);
  assert.equal(picks.size, Object.values(VIP_WHISPERS).flat().length, 'every line shows up over a year');
});

test('wiring: whisper only on a counted Lv4+ tap, star bubble from affinity, VIP greet first, CSS present', () => {
  assert.match(block, /result\.added&&!result\.up&&result\.level>=4\?vipWhisperFor\(id,Date\.now\(\),vipWhispered\):null/);
  assert.match(js, /line:vipLine\(actor\.dataset\.person,result\),affinity:result/);
  assert.match(js, /카페 운영 중'\)\+' · '\+vipLine\(id,result\)\);/, 'baristas whisper through the same helper');
  assert.match(js, /affinityRow\.hidden=!known;affinityFloat\.hidden=!result\?\.added;actorBubble\.dataset\.vip=String\(known&&info\.level>=4\);\r?\n\s+if\(!known\)return;/);
  assert.match(js, /affinityFloat\.hidden=true;actorBubble\.dataset\.vip='false';bubbleSerial\+\+/);
  assert.match(js, /const vip=affinity\.get\(id\)\.level>=4;/);
  assert.match(js, /ctlDist\(actor\.officePosition,ctl\.pos\)>\(vip\?220:130\)/);
  assert.match(js, /near\.sort\(\(a,b\)=>b\.vip-a\.vip\);for\(const g of near\.slice\(0,2\)\)/);
  assert.match(js, /emote:g\.vip\?'💖':'👋'/);
  for (const sel of ['.hani-office-character-bubble[data-vip="true"]{border-color:#f0c24f;', '.hani-office-character-bubble[data-vip="true"]::before{content:"⭐";']) assert.ok(css.includes(sel), sel);
});
