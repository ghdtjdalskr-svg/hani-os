// Office motion for 2.9.343: scenes, places, seats, NPC walking and the children's actions. Runs the real planner in memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const json = file => JSON.parse(read(file));
const source = read('hani-office-live.js');
const acts = json('assets/data/office-acts-v1.json');
const canon = json('data/hani-building/spatial-contract-v4.json');
const context = vm.createContext({
  HaniOfficeActions221: json('assets/data/office-actions-323.json'), HaniOfficeActions216: null,
  document: { getElementById: () => null }, window: {},
  HaniOfficeV2Assets: {
    canon, art: json('data/hani-building/art-map-v4.json'), sprites: json('assets/sprites-v2/manifest.json'),
    spritesV3: json('assets/sprites-v3/manifest-v3.json'), places: json('data/hani-building/office-places-v3.json'),
  },
});
vm.runInContext(source, context);
const scene = context.HaniBuildingScene;
const inScene = value => vm.runInContext('(' + JSON.stringify(value) + ')', context);
const at = (day, seconds) => new Date(Date.parse(day + 'T00:00:00+09:00') + seconds * 1000);
const px = (a, b) => Math.hypot((a[0] - b[0]) * 16.72, (a[1] - b[1]) * 9.41);
const anchors = new Map(canon.anchors.map(a => [a.id, a]));
const actor = (id, kind = 'all', extra = {}) => ({ id, kind, at: [600 + id.length * 12, 500], walking: false, state: 'desk', busy: false, ...extra });
const run = (show, { floor, hour, people, minutes = 5, start = Date.parse('2026-12-02T05:00:00Z'), blocked = false }) => {
  const keys = [], last = { at: start, gap: 0 };
  let specials = 0, special = null;
  for (let now = start; now < start + minutes * 60000; now += 500) {
    const view = show.update(now, inScene({ floor, hour, month: 12, blocked, actors: people }));
    if (view.acts.length) { last.gap = Math.max(last.gap, now - last.at); last.at = now; }
    for (const a of view.acts) { const key = a.key.split('|').slice(0, 2).join('|'); if (!keys.includes(key)) keys.push(key); }
    if (view.special && view.special.key !== special) { special = view.special.key; specials++; }
  }
  return { keys, specials, gap: last.gap };
};

test('every reviewed scene is accepted, and the fixed rules hold', () => {
  const kept = scene.show.validate(inScene(acts));
  assert.equal(kept.solo.length, acts.solo.length);
  assert.equal(kept.pair.length, acts.pair.length);
  assert.equal(kept.special.length, acts.special.length);
  const rows = [...acts.solo, ...acts.pair, ...acts.special];
  assert.ok(rows.length >= 1200);
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  for (const r of rows) {
    assert.ok([...r.name].length <= 14, r.id);
    assert.ok(![...(r.who || []), ...(r.a || []), ...(r.b || [])].includes('seongmin'), r.id + ' uses the chairman');
  }
  const eating = /[☕🍵🥤🍰🍪🍩🍫🍬🍭🍎🍓🍜🍙😋🤤💦😪😴🥱💤😓😅]/u;
  for (const r of acts.solo) if (r.who.includes('mir')) for (const s of r.steps) assert.doesNotMatch(s.emote, eating, r.id);
  for (const r of acts.pair) for (const s of r.steps) {
    if (r.a.includes('mir') && s.a) assert.doesNotMatch(s.a, eating, r.id);
    if (r.b.includes('mir') && s.b) assert.doesNotMatch(s.b, eating, r.id);
  }
});

test('one bad row is dropped without losing the others', () => {
  const broken = { ...acts, solo: [...acts.solo.slice(0, 3), { id: 'bad' }, { ...acts.solo[4], steps: [{ emote: '<b>', move: 'nod' }, { emote: '😊', move: 'nod' }] }, acts.solo[0]] };
  assert.equal(scene.show.validate(inScene(broken)).solo.length, 3);
  assert.equal(scene.show.validate(inScene({ ...acts, schemaVersion: 'other' })), null);
  assert.equal(scene.show.validate(null), null);
});

test('five minutes on a desk floor stay lively without repeats', () => {
  const table = scene.show.validate(inScene(acts));
  const people = ['seoyun', 'dohyun', 'serin', 'yuri', 'arin', 'hani'].map(id => actor(id));
  for (const hour of [10, 15, 20]) {
    const result = run(scene.show.create(table), { floor: '3f', hour, people });
    assert.ok(result.keys.length >= 18, hour + ':00 showed ' + result.keys.length);
    const rows = result.keys.map(k => k.split('|')[0]);
    assert.ok(new Set(rows).size >= rows.length - 1, 'repeated scenes at ' + hour);
    assert.ok(result.gap <= 20000, 'nothing happened for ' + result.gap + 'ms');
  }
});

test('a new floor works by its people, not by a floor number', () => {
  const table = scene.show.validate(inScene(acts));
  const people = ['ieum', 'yoonseul', 'haru', 'minji'].map(id => actor(id, 'all', { state: 'place' }));
  const result = run(scene.show.create(table), { floor: 'museum', hour: 15, people });
  assert.ok(result.keys.length >= 8, 'only ' + result.keys.length + ' scenes');
});

test('scenes stop while something else is playing and slow down at dawn', () => {
  const table = scene.show.validate(inScene(acts)), people = ['seoyun', 'dohyun', 'mir', 'yuna'].map(id => actor(id));
  const blocked = run(scene.show.create(table), { floor: '3f', hour: 15, people, blocked: true });
  assert.equal(blocked.keys.length + blocked.specials, 0);
  const dawn = run(scene.show.create(table), { floor: '3f', hour: 4, people });
  assert.ok(dawn.keys.length <= 8, dawn.keys.length + ' scenes at dawn');
  assert.equal(dawn.specials, 0);
});

test('an empty floor still has passing props', () => {
  const empty = run(scene.show.create(scene.show.validate(inScene(acts))), { floor: '5f', hour: 20, people: [] });
  assert.ok(empty.specials >= 6, empty.specials + ' props');
});

test('nobody shares a seat, seats are used sitting, and the drawing limit holds', () => {
  const places = new Map();
  for (const day of ['2026-12-02', '2026-12-05']) for (let s = 32400; s < 86400; s += 60) {
    for (const floor of scene.snapshot(at(day, s), { chairmanPresent: true }).floors) {
      assert.equal(floor.overflow, 0, day + ' ' + s + ' hides someone on ' + floor.id);
      const used = new Set();
      for (const p of floor.people) {
        if (p.walking || p.state !== 'AT_PLACE') continue;
        const id = p.seat.anchor;
        if (anchors.get(id)?.type === 'seat') {
          assert.ok(!used.has(id), day + ' ' + s + ' two people share ' + id);
          used.add(id);
          if (p.id !== 'mir') assert.equal(p.pose, 'sitting', p.id + ' stands on ' + id);
        }
        if (p.placeId) places.set(p.placeId, (places.get(p.placeId) || 0) + 1);
        if (p.id === 'seongmin') assert.doesNotMatch(p.placeId || '', /-creative$|^(stretch|sunset)-roof$/, 'the chairman takes up a new place');
      }
    }
  }
  for (const id of ['studio-creative', 'library-creative', 'cinema-creative', 'treadmill-creative', 'lounge-creative', 'stretch-roof', 'sunset-roof']) assert.ok(places.get(id), id + ' is never visited');
});

test('people change floors only by elevator or stairs', () => {
  const day = '2026-12-02', plan = scene.scheduler.plan(day);
  for (const event of scene.scheduler.blockPlan(day, 0, plan, { chairmanPresent: true })) for (const person of event.people || []) for (const leg of [...(person.out || []), ...(person.back || [])]) {
    const a = anchors.get(leg.from), b = anchors.get(leg.to);
    if (a && b && a.floor !== b.floor) assert.ok(['elevator', 'stairs'].includes(a.type) && a.type === b.type, leg.from + ' > ' + leg.to);
  }
});

test('everyone can leave the desk, and every group scene still happens', () => {
  // A route that passes too close to a colleague's desk is refused, which once kept seven people at their desks all day.
  const left = new Set(), staff = new Set(), groups = new Set();
  for (const day of ['2026-11-30', '2026-12-01', '2026-12-02']) for (let s = 32400; s < 86400; s += 60) {
    for (const floor of scene.snapshot(at(day, s), { chairmanPresent: true }).floors) for (const p of floor.people) {
      if (p.id === 'seongmin' || p.id === 'mir') continue; // Mir stays at the station by design.
      staff.add(p.id);
      if (p.home && floor.id !== p.home) left.add(p.id);
      if (/^group-/.test(p.placeId || '') && p.state === 'AT_PLACE') groups.add(p.placeId);
    }
  }
  assert.deepEqual([...staff].filter(id => !left.has(id)), [], 'never left their floor');
  assert.deepEqual([...groups].sort(), ['group-evening-cinema', 'group-lounge-teatime', 'group-naeun-fitness', 'group-terrace-lunch']);
});

test('an NPC gives way by walking, never by jumping', () => {
  const last = new Map();
  let steps = 0, moved = 0;
  for (const [from, to] of [[14 * 3600 + 20 * 60, 14 * 3600 + 22 * 60], [18 * 3600 + 19 * 60, 18 * 3600 + 21 * 60]]) {
    last.clear();
    for (let t = from * 10; t < to * 10; t++) {
      const now = at('2026-12-02', t / 10), staff = scene.snapshot(now, { chairmanPresent: false });
      for (const p of scene.residents.snapshot(now, staff)) {
        if (p.pet || p.handover) continue;
        const before = last.get(p.id);
        if (before?.floor === p.floor && before.t === t - 1) { const d = px(before.position, p.position); steps++; if (d > .5) moved++; assert.ok(d <= 20, p.id + ' jumped ' + Math.round(d) + 'px'); }
        last.set(p.id, { floor: p.floor, t, position: [...p.position] });
      }
    }
  }
  assert.ok(steps > 10000 && moved > 50, steps + ' steps, ' + moved + ' moved');
});

test('NPCs still walk when one page tick asks twice with slightly different clocks', () => {
  // The page refreshes the whole floor and then draws the NPCs again with the time saved a moment earlier.
  for (const [from, to] of [[14 * 3600 + 20 * 60 + 50, 14 * 3600 + 21 * 60 + 20], [18 * 3600 + 19 * 60 + 50, 18 * 3600 + 20 * 60 + 20]]) {
    const last = new Map(), most = new Map();
    for (let t = from * 10; t < to * 10; t++) {
      for (const offset of [7, 0]) {
        const now = new Date(at('2026-12-02', t / 10).getTime() + offset), staff = scene.snapshot(now, { chairmanPresent: true });
        for (const p of scene.residents.snapshot(now, staff)) {
          if (p.pet || p.handover) continue;
          const before = last.get(p.id);
          if (before?.floor === p.floor) { const d = px(before.position, p.position); most.set(p.id, Math.max(most.get(p.id) || 0, d)); assert.ok(d <= 20, p.id + ' jumped ' + Math.round(d) + 'px'); }
          last.set(p.id, { floor: p.floor, position: [...p.position] });
        }
      }
    }
    assert.ok(most.get('npc-librarian-seoah') > 5, 'the librarian did not move');
  }
});

test('the children have varied actions and stay on safe spots', () => {
  const kinds = { 'kid-suhyeon': new Set(), 'kid-suyeon': new Set() };
  for (let t = 36000 * 2; t < 39000 * 2; t++) {
    const now = at('2026-12-05', t / 2), staff = scene.snapshot(now, { chairmanPresent: true });
    for (const p of scene.residents.companionSnapshot(now, staff, true, false, [])) if (p.kid) {
      kinds[p.id].add(p.activity?.kind);
      assert.ok(scene.residents.companionSafe(p.floor, p.position, true), p.id + ' on an unsafe spot');
    }
  }
  assert.ok(kinds['kid-suhyeon'].size >= 6, [...kinds['kid-suhyeon']].join());
  assert.ok(kinds['kid-suyeon'].size >= 7, [...kinds['kid-suyeon']].join());
});

test('the children walk to their next pose, even when the clock steps back', () => {
  // Runs the page's own display step for one child.
  const start = source.indexOf('      let targetPos=state.position,effectiveWalking'), end = source.indexOf('      // Resident pets: a far target', start);
  const stamp = source.split('\n').find(line => line.includes('if(person.companion)actor.officeCompanionAt='));
  assert.ok(start > 0 && end > start && stamp);
  const step = new Function('state', 'actor', 'person', 'nowMs', 'building', 'activeFloor', 'reduced', 'wasVisible',
    source.slice(start, end) + stamp + ';return {position:targetPos,walking:effectiveWalking,pose:effectivePose,facing:effectiveFacing};');
  const person = { id: 'kid-suyeon', companion: true, kid: true }, t0 = 1_000_000;
  const from = [51, 40], target = [51, 80]; // Two open spots in the 4F corridor.
  for (const v of [from, target]) assert.ok(scene.residents.companionSafe('4f', v, true));
  for (const ticks of [[100, 100], [100, -3, 103]]) {
    const actor = { officePosition: from, officeCompanionAt: t0, dataset: { walking: 'false', facing: 'left' } };
    let now = t0, biggest = 0, shown = null;
    for (let i = 0; i < 400 && (!shown || shown.walking); i++) {
      now += ticks[i % ticks.length];
      shown = step({ floor: '4f', position: target, walking: false, facing: 'left', pose: 'sitting', artPose: 'wave' }, actor, person, now, { residents: scene.residents }, '4f', false, true);
      biggest = Math.max(biggest, px(actor.officePosition, shown.position));
      if (shown.walking) assert.match(shown.pose, /^walk-/);
      actor.officePosition = shown.position;
      actor.dataset.walking = String(shown.walking);
      actor.dataset.facing = shown.facing;
    }
    assert.ok(biggest > 5 && biggest <= 26, 'one step was ' + Math.round(biggest) + 'px');
    assert.ok(px(actor.officePosition, target) < 1, 'the child did not arrive');
    assert.equal(shown.pose, 'wave');
  }
});

test('the scene director only displays things', () => {
  const start = source.indexOf('const showMoves='), end = source.indexOf('return {update};', start), part = source.slice(start, end);
  assert.ok(start > 0 && end > start);
  assert.doesNotMatch(part, /localStorage|sessionStorage|indexedDB|fetch\(|setInterval|setTimeout|requestAnimationFrame|supabase/i);
  assert.doesNotMatch(source, /['"]hani_os_life_v23['"]\s*,/);
});