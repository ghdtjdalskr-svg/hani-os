import './hani-test-current-files.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fixture} from './hani-building-206-engine.test.mjs';
import {resolveRuntimeClosure} from './hani-runtime-closure.mjs';

const readJson = file => JSON.parse(fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
const readText = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const at = (day, seconds) => new Date(Date.parse(day + 'T00:00:00+09:00') + seconds * 1000);

const NPC_IDS = ['npc-studio-yeonwoo', 'npc-librarian-seoah', 'npc-trainer-danbi', 'npc-lounge-boram'];
const SCHEDULE = {
  'npc-studio-yeonwoo': [12, 21],
  'npc-librarian-seoah': [13, 23],
  'npc-trainer-danbi': [14, 24],
  'npc-lounge-boram': [13, 22]
};

function loadV4Assets() {
  return {
    canon: readJson('data/hani-building/spatial-contract-v4.json'),
    art: readJson('data/hani-building/art-map-v4.json'),
    sprites: readJson('assets/sprites-v2/manifest.json'),
    spritesV3: readJson('assets/sprites-v3/manifest-v3.json'),
    places: readJson('data/hani-building/office-places-v3.json')
  };
}

function loadActionTable() {
  for (const file of [
    'assets/data/office-actions-323.json',
    'assets/data/office-actions-315.json',
    'assets/data/office-actions-221.json'
  ]) {
    const url = new URL('../' + file, import.meta.url);
    if (fs.existsSync(url)) return JSON.parse(fs.readFileSync(url, 'utf8'));
  }
  throw Error('action table not found');
}

function loadV4Scene() {
  const assets = loadV4Assets();
  const table = loadActionTable();
  const context = vm.createContext({
    HaniOfficeActions221: table,
    HaniOfficeActions216: null,
    HaniOfficeV2Assets: assets,
    document: {getElementById: () => null},
    window: {}
  });
  vm.runInContext(readText('hani-office-live.js'), context);
  return {scene: context.HaniBuildingScene, assets, table};
}

const pxDistance = (scene, a, b) => Math.hypot(
  (a[0] - b[0]) * scene.art.width / 100,
  (a[1] - b[1]) * scene.art.height / 100
);

test('5F 상주 NPC 4인은 표 1번 최종 시간대(12-21, 13-23, 14-24, 13-22)에만 creative 층에 출근한다', () => {
  const {scene} = loadV4Scene();
  const r = scene.residents;

  for (const id of NPC_IDS) {
    const person = r.people.find(p => p.id === id);
    assert.ok(person, `${id}가 residentPeople에 존재해야 함`);
    assert.equal(person.lines.length, 5, `${id} 대사는 5줄이어야 함`);
    for (const line of person.lines) assert.ok(line.length <= 30, `${id} 대사 길이 초과: ${line}`);
  }

  for (const day of ['2026-11-30', '2026-12-05']) {
    for (let sec = 0; sec < 86400; sec += 300) {
      const hour = sec / 3600;
      const now = at(day, sec);
      const staff = scene.snapshot(now, {chairmanPresent: true});
      const states = r.snapshot(now, staff);
      for (const id of NPC_IDS) {
        const [start, end] = SCHEDULE[id];
        const expectedOnDuty = hour >= start && hour < end;
        const found = states.find(s => s.id === id);
        if (expectedOnDuty) {
          assert.ok(found, `${day} ${hour}시 ${id} 근무 누락`);
          assert.equal(found.floor, 'creative');
        } else {
          assert.equal(found, undefined, `${day} ${hour}시 ${id} 퇴근 시간 노출`);
        }
      }
    }
    // 단비 24:00 경계 정밀 확인: 23:59:59 근무, 00:00:00 퇴근
    const lastSec = at(day, 86399);
    assert.ok(r.snapshot(lastSec, scene.snapshot(lastSec)).some(s => s.id === 'npc-trainer-danbi'));
    const midnight = at(day, 0);
    assert.equal(r.snapshot(midnight, scene.snapshot(midnight)).some(s => s.id === 'npc-trainer-danbi'), false);
  }
});

test('단체 장면(18:20 영화 · 18:45 운동) 시 서아·단비가 자리를 비키고 직원과 100px 이상 떨어져 겹치지 않는다', () => {
  const {scene} = loadV4Scene();
  const r = scene.residents;
  const weekday = '2026-11-30';

  // 18:00~18:45 group-evening-cinema, 18:30~19:30 group-naeun-fitness 전 구간 10초 단위 검사
  let sawCinemaGroup = false;
  let sawFitnessGroup = false;

  for (let sec = 18 * 3600; sec < 19 * 3600 + 1800; sec += 10) {
    const now = at(weekday, sec);
    const staff = scene.snapshot(now, {chairmanPresent: true});
    const creativeStaff = staff.floors.find(f => f.id === 'creative')?.people || [];
    const allStaff = staff.floors.flatMap(f => f.people || []);
    const residents = r.snapshot(now, staff);
    const npcs = residents.filter(p => NPC_IDS.includes(p.id));

    const cinemaActive = allStaff.some(p => p.placeId === 'group-evening-cinema');
    const fitnessActive = allStaff.some(p => p.placeId === 'group-naeun-fitness');

    if (cinemaActive) {
      sawCinemaGroup = true;
      const seoah = npcs.find(p => p.id === 'npc-librarian-seoah');
      assert.ok(seoah, `${sec}s 서아 표시 유지`);
      assert.ok(['corridor_creative_top', 'resident_library_shelf'].includes(seoah.anchor), `서아 비킴 실패: ${seoah.anchor}`);
      assert.equal(seoah.walking, false);
    }

    if (fitnessActive) {
      sawFitnessGroup = true;
      const danbi = npcs.find(p => p.id === 'npc-trainer-danbi');
      assert.ok(danbi, `${sec}s 단비 표시 유지`);
      assert.ok(['corridor_creative_bottom', 'junction_fitness'].includes(danbi.anchor), `단비 비킴 실패: ${danbi.anchor}`);
      assert.equal(danbi.walking, false);
    }

    for (const npc of npcs) {
      for (const s of creativeStaff) {
        const atPos = s.position || (s.seat && [s.seat.x, s.seat.y]);
        if (atPos) assert.ok(pxDistance(scene, npc.position, atPos) >= 100 - 1e-6, `${sec}s ${npc.id} vs ${s.id} 100px 침범`);
      }
      for (const other of residents.filter(q => q.id !== npc.id && q.floor === 'creative')) {
        assert.ok(pxDistance(scene, npc.position, other.position) >= 96 - 1e-6, `${sec}s ${npc.id} vs ${other.id} 96px 침범`);
      }
    }
  }

  assert.ok(sawCinemaGroup, '평일 18:00~18:45에 group-evening-cinema가 실제 실행되어야 함');
  assert.ok(sawFitnessGroup, '평일 18:30~19:30에 group-naeun-fitness가 실제 실행되어야 함');
});

test('5F 상주 NPC 4인은 모든 근무·주말 시각에서 화면 내 유효 경계(r.safe & 0..100%) 밖으로 나가지 않는다', () => {
  const {scene} = loadV4Scene();
  const r = scene.residents;

  for (const day of ['2026-11-30', '2026-12-05']) {
    for (let sec = 12 * 3600; sec < 24 * 3600; sec += 60) {
      const now = at(day, sec);
      const staff = scene.snapshot(now, {chairmanPresent: true});
      const states = r.snapshot(now, staff);
      const companions = r.companionSnapshot(now, staff, true, false, states);

      for (const npc of states.filter(s => NPC_IDS.includes(s.id))) {
        assert.equal(npc.floor, 'creative');
        assert.ok(npc.position[0] >= 0 && npc.position[0] <= 100, `${npc.id} x 범위 이탈: ${npc.position[0]}`);
        assert.ok(npc.position[1] >= 0 && npc.position[1] <= 100, `${npc.id} y 범위 이탈: ${npc.position[1]}`);
        assert.ok(r.safe('creative', npc.point, npc.position, false), `${day} ${sec}s ${npc.id} r.safe 실패 (${npc.anchor})`);
      }

      // 주말 creativePetState 방문 동물과 보람이 96px 이상 이격되는지 확인
      for (const p of [...states, ...companions].filter(q => q.pet && q.floor === 'creative')) {
        for (const npc of states.filter(s => NPC_IDS.includes(s.id))) {
          assert.ok(pxDistance(scene, npc.position, p.position) >= 96 - 1e-6);
        }
      }
    }
  }
});

test('실제 DOM 마운트에서 저장소(localStorage/sessionStorage/Supabase)를 전혀 쓰지 않고 5F 슬롯과 매니페스트·릴리즈 클로저를 유지한다', async () => {
  const writes = [];
  const deny = (...args) => {
    writes.push(args);
    throw Error('forbidden storage write');
  };
  const v4Assets = loadV4Assets();
  const table = loadActionTable();

  const f = fixture('15:00', false, () => true, table, {
    HaniOfficeV2Assets: v4Assets,
    setTimeout: () => 0,
    localStorage: {getItem: () => null, setItem: deny, removeItem: deny, clear: deny},
    sessionStorage: {getItem: () => null, setItem: deny, removeItem: deny, clear: deny}
  });
  const tick = f.timers.find(t => t.ms === 100).fn;

  // 15:00(4명 근무) creative 층 전환
  f.click('creative');
  tick();
  for (const id of NPC_IDS) {
    const actor = f.ids.get('haniOfficeActors').children.find(a => a.dataset.person === id);
    assert.ok(actor, `${id} DOM 슬롯 생성 확인`);
    assert.equal(actor.hidden, false, `15:00 ${id} 노출 확인`);
    const left = parseFloat(actor.style.left);
    const top = parseFloat(actor.style.top);
    assert.ok(left > 0 && left < 100 && top > 0 && top < 100);
  }

  // 23:30(단비 1명만 근무) 전환
  f.setDateTime('2026-11-30T23:30:00+09:00');
  tick();
  for (const id of NPC_IDS) {
    const actor = f.ids.get('haniOfficeActors').children.find(a => a.dataset.person === id);
    assert.equal(actor.hidden, id !== 'npc-trainer-danbi');
  }

  // 03:00(전원 비표시) 전환
  f.setDateTime('2026-11-30T03:00:00+09:00');
  tick();
  for (const id of NPC_IDS) {
    const actor = f.ids.get('haniOfficeActors').children.find(a => a.dataset.person === id);
    assert.equal(actor.hidden, true);
  }

  assert.deepEqual(writes, []);

  // manifest-v3.json 및 runtime closure에 4개 시트 파일 포함 여부 확인
  for (const id of NPC_IDS) {
    const entry = v4Assets.spritesV3.entries.find(e => e.id === id);
    assert.ok(entry, `manifest-v3.json에 ${id} 항목 필요`);
    assert.ok(fs.existsSync(new URL('../assets/sprites-v3/' + entry.file, import.meta.url)), `${entry.file} 파일 복사 필요`);
  }
  const closure = await resolveRuntimeClosure({
    exists: p => fs.existsSync(new URL('../' + p, import.meta.url)),
    read: p => fs.readFileSync(new URL('../' + p, import.meta.url))
  });
  assert.deepEqual(closure.missing, []);
});
