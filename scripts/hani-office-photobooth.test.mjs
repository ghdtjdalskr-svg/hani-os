// S3 (12/6): the 5F studio photobooth shows today's four cuts, picked from the KST date only. Reads the current files.
import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = read('hani-office-live.js'), css = read('hani-office-live.css');
const start = js.indexOf('  // S3 (12/6): the 5F studio photobooth'), end = js.indexOf('  // Each floor owns persistent decorative slots', start);
const block = js.slice(start, end);
const { PHOTO_CUTS, PHOTO_NAMES, PHOTO_IMAGES, PHOTO_SPRITES, photoboothFor, photoFrameFor } = new Function(block.slice(0, block.indexOf("  const booth=document.createElement('button')")) + 'return {PHOTO_CUTS,PHOTO_NAMES,PHOTO_IMAGES,PHOTO_SPRITES,photoboothFor,photoFrameFor};')();
const at = iso => photoboothFor(Date.parse(iso), PHOTO_CUTS);

test('one block, read-only: no storage, save, fetch, timers or innerHTML', () => {
  assert.ok(start > 0 && end > start);
  assert.equal(js.split('function photoboothFor(').length - 1, 1);
  assert.doesNotMatch(block, /localStorage|sessionStorage|\bsave\(|fetch\(|setTimeout|setInterval|requestAnimationFrame|innerHTML|Observer|createElementNS/);
});

test('catalog: real people with names and photos, short captions, distinct poses', () => {
  const avatars = JSON.parse('[' + js.match(/const BUBBLE_AVATAR_IDS=Object\.freeze\(\[([^\]]+)\]\)/)[1].replace(/'/g, '"') + ']');
  const ids = Object.keys(PHOTO_CUTS);
  assert.deepEqual([...ids].sort(), [...avatars, 'iseul', 'eunha', 'kid-suyeon', 'kid-suhyeon', 'pet-cat', 'pet-dog', 'pet-rabbit', 'pet-bori'].sort());
  assert.ok(!ids.includes('seongmin'));
  for (const id of ids) {
    const list = PHOTO_CUTS[id];
    assert.equal(list.length, id.startsWith('kid-') ? 6 : 3, id);
    assert.equal(new Set(list.map(c => c.pose)).size, list.length, id + ' poses');
    assert.ok(PHOTO_NAMES[id], id + ' name');
    const img = Object.hasOwn(PHOTO_IMAGES, id) ? PHOTO_IMAGES[id] : id;
    if (img) assert.ok(fs.existsSync(new URL('../assets/profiles/thumb/hani-profile-' + img + '-128.webp', import.meta.url)), img);
    else assert.ok(id.startsWith('kid-'), id);
    for (const c of list) { const n = [...c.line].length; assert.ok(n >= 6 && n <= 20, c.line); assert.doesNotMatch(c.line, /\d/, c.line); assert.ok(c.pose, id); }
  }
  assert.equal(PHOTO_NAMES['kid-suyeon'], '수연이');
  assert.equal(PHOTO_NAMES.taeo, '채원');
});

test('timing: same card all KST day, weekends are family shots, a year shows everyone', () => {
  const mon = at('2026-12-07T08:00:00+09:00');
  assert.deepEqual(at('2026-12-07T23:59:00+09:00'), mon, 'same all day');
  assert.deepEqual(photoboothFor(Date.parse('2026-12-06T15:30:00Z'), PHOTO_CUTS), mon, 'KST midnight boundary');
  assert.equal(mon.day, '2026-12-07');
  assert.equal(mon.month, 12); assert.equal(mon.date, 7); assert.equal(mon.weekend, false);
  const seen = new Set(), lines = new Set();
  let weekdayKids = 0, weekdays = 0;
  for (let d = 0; d < 365; d++) {
    const shot = photoboothFor(Date.parse('2027-01-01T12:00:00+09:00') + d * 86400000, PHOTO_CUTS), ids = shot.cuts.map(c => c.id);
    assert.equal(ids.length, 4); assert.equal(new Set(ids).size, 4, shot.day + ' four different people');
    for (const c of shot.cuts) { seen.add(c.id); lines.add(c.id + '|' + c.line); assert.ok(PHOTO_CUTS[c.id].some(x => x.line === c.line && x.pose === c.pose)); }
    if (shot.weekend) { assert.deepEqual(ids.slice(0, 2), ['kid-suyeon', 'kid-suhyeon']); assert.ok(ids[3].startsWith('pet-')); assert.ok(!ids[2].startsWith('kid-') && !ids[2].startsWith('pet-')); }
    else { weekdays++; assert.ok(ids.slice(0, 3).every(id => !id.startsWith('kid-') && !id.startsWith('pet-'))); if (ids[3].startsWith('kid-')) weekdayKids++; }
  }
  assert.equal(seen.size, Object.keys(PHOTO_CUTS).length, 'everyone gets a photo over a year');
  assert.ok(lines.size >= Object.values(PHOTO_CUTS).flat().length * 0.9, 'most captions show up: ' + lines.size);
  assert.ok(weekdayKids > weekdays * 0.15 && weekdayKids < weekdays * 0.35, 'kids sometimes on weekdays: ' + weekdayKids);
});

test('365 chibi cuts: every person gets a photo pose from a sprite already in the package', () => {
  const v3 = JSON.parse(read('assets/sprites-v3/manifest-v3.json')).entries, byId = new Map(v3.map(e => [e.id, e]));
  // Kids use the shared companion sheet (same frame names as companionAtlas); baristas use their resident sheet.
  const kidFrames = ['left', 'right'].flatMap(d => ['standing', 'sitting', 'walk-a', 'walk-b', 'wave', 'seat-b', 'startled', 'cling'].map(p => ({ name: p + '-' + d, rect: [0, 0, 96, 144] })));
  const residentFrames = ['standing', 'sitting', 'walk-a', 'walk-b'].map(name => ({ name, rect: [0, 0, 96, 144] }));
  const entryFor = id => id.startsWith('kid-') ? { cell: [96, 144], atlas: [384, 576], frames: kidFrames } : PHOTO_SPRITES[id] ? { cell: [96, 144], atlas: [384, 144], frames: residentFrames } : byId.get(id);
  assert.deepEqual(PHOTO_SPRITES, { iseul: 'npc-barista-iseul', eunha: 'npc-barista-eunha' });
  for (const sid of Object.values(PHOTO_SPRITES)) assert.ok(fs.existsSync(new URL('../assets/sprites-v3/' + sid + '.webp', import.meta.url)), sid);
  for (const [id, list] of Object.entries(PHOTO_CUTS)) {
    const entry = entryFor(id), seen = new Set();
    assert.ok(entry, id + ' sprite');
    for (const [slot, c] of list.entries()) {
      const name = photoFrameFor(id, c.line, slot, entry).name; seen.add(name.replace(/-(left|right)$/, ''));
      assert.doesNotMatch(name, /^(sitting|walk-b|exercise-b|seat-b)$/, id + ' ' + name);
      if (id.startsWith('kid-') || id.startsWith('pet-')) assert.ok(name.endsWith(slot % 2 ? '-left' : '-right'), id + ' faces the strip: ' + name);
    }
    if (!PHOTO_SPRITES[id]) assert.ok(seen.size >= Math.min(3, list.length), id + ' poses vary: ' + [...seen]);
  }
  assert.equal(photoFrameFor('hani', PHOTO_CUTS.hani[0].line, 0, byId.get('hani')).name, 'wave');
  assert.equal(photoFrameFor('hani', 'unknown', 0, null), null, 'no sprite → profile photo fallback');
});

test('365 wiring: chibi reuses loaded sprite entries, profile photo stays as the fallback, film strip CSS', () => {
  assert.match(block, /sid=PHOTO_SPRITES\[c\.id\]\|\|c\.id,entry=hdEntries\.get\(sid\)\|\|spriteEntries\.get\(sid\),frame=photoFrameFor\(c\.id,c\.line,i,entry\)/);
  assert.match(block, /HaniBuildingScene\.spriteSource\(sid,entry\)/);
  assert.match(block, /else\{s\.photo\.style\.backgroundImage=img\?/);
  assert.doesNotMatch(block, /new Image|\.decode\(/);
  for (const sel of ['.hani-office-photobooth-chibi{position:absolute;', '.hani-office-photobooth-grid::before,.hani-office-photobooth-grid::after{', '.hani-office-photobooth-cut{display:grid;grid-template-columns:88px 1fr;', '.hani-office-photobooth-chibi[hidden]{display:none}']) assert.ok(css.includes(sel), sel);
});

test('wiring: one 5F sign and one card, shared click path, Escape and floor change close, CSS present', () => {
  assert.equal(js.split("booth.className='hani-office-photobooth'").length - 1, 1);
  assert.equal(js.split("boothCard.className='hani-office-photobooth-card'").length - 1, 1);
  assert.match(block, /const hidden=activeFloor!=='creative'\|\|map\.dataset\.art!=='floor';/);
  assert.match(block, /if\(hidden\)closePhotobooth\(false\)/);
  assert.match(js, /if\(boothCard\.contains\(event\.target\)\)\{if\(!dismissOnly&&\(event\.target===boothCard\|\|event\.target\.closest\?\.\('\.hani-office-photobooth-close'\)===boothClose\)\)closePhotobooth\(\);return\}/);
  assert.match(js, /if\(event\.target\.closest\?\.\('\.hani-office-photobooth'\)===booth\)\{if\(!dismissOnly\)openPhotobooth\(\);return\}\r?\n\s+if\(event\.target\.closest\?\.\('\.hani-office-desk-gift'\)===deskGift\)/);
  assert.match(js, /else if\(event\.key==='Escape'\)\{(?:closeTreasure\(\);)?(?:closeDailyPoll\(\);)?closePhotobooth\(\);closeBubble\(true,true\)\}/);
  assert.equal(js.split('updatePhotobooth(').length - 1, 1 + 3, 'definition + three refresh points');
  assert.match(block, /boothCuts=\[0,1,2,3\]\.map/);
  for (const sel of ['.hani-office-photobooth{position:absolute;', '.hani-office-photobooth-card{position:fixed;inset:0;', '.hani-office-photobooth-card[hidden]{display:none}', '.hani-office-photobooth-grid{position:relative;display:grid;grid-template-columns:1fr;']) assert.ok(css.includes(sel) || css.includes(sel.replace('{display:none}', '')), sel);
});
