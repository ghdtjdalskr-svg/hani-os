import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../hani-food.js', import.meta.url), 'utf8');
const window = {};
vm.runInNewContext(src, {window, document: {getElementById: () => null}, console});
const api = window.HaniFood, plain = x => JSON.parse(JSON.stringify(x)), parse = s => plain(api.parse(s));
const row = (name, area, rating, date, note = '') => ({name, area, rating, date, note, kind: 'etc'});

test('one line becomes area, name, kind and note; unknown parts stay blank', () => {
  assert.deepEqual(parse('성수 파스타집, 봉골레 최고'), {name: '파스타집', area: '성수', kind: 'west', note: '봉골레 최고'});
  assert.deepEqual(parse('하늘이네'), {name: '하늘이네', area: '', kind: 'etc', note: ''});
  assert.deepEqual(parse('망원동 달빛국수'), {name: '달빛국수', area: '망원동', kind: 'noodle', note: ''});
  assert.equal(parse('강남').name, '강남');
  assert.equal(parse('  , 메모만'), null);
});

test('going again adds a visit to the same card and keeps the latest rating', () => {
  const [card, ...rest] = plain(api.collect([row('하늘초밥', '판교', 3, '2026-03-01', '처음'), row('하늘 초밥', '판교', 5, '2026-11-02'), row('하늘초밥', '성수', 4, '2026-01-01')]));
  assert.deepEqual([card.visits, card.rating, card.date, card.note], [2, 5, '2026-11-02', '처음']);
  assert.equal(rest.length, 1, 'same name in another area is another place');
});

test('an unrated later visit does not erase an earlier rating', () => {
  assert.equal(api.collect([row('가', '성수', 4, '2026-01-01'), row('가', '성수', 0, '2026-02-01')])[0].rating, 4);
});

test('order and summary', () => {
  const list = [row('가', '성수', 4, '2026-01-01'), row('나', '성수', 5, '2025-01-01'), row('다', '', 0, '')].map(x => ({...x, visits: 1}));
  assert.deepEqual(plain(api.order(list, 'new')).map(x => x.name), ['가', '나', '다']);
  assert.deepEqual(plain(api.order(list, 'star')).map(x => x.name), ['나', '가', '다']);
  assert.deepEqual(plain(api.summary(list)), {count: 3, best: 1, area: '성수'});
});

test('a visit joins the trip it happened on, and no other', () => {
  const trips = [{id: 'a', name: '제주 여행', startDate: '2026-10-02', endDate: '2026-10-05'}, {id: 'b', startDate: '2026-11-01', endDate: ''}, {id: 'c'}];
  assert.equal(api.tripOn(trips, '2026-10-05').id, 'a');
  assert.equal(api.tripOn(trips, '2026-11-01').id, 'b');
  assert.equal(api.tripOn(trips, '2026-10-06'), null);
  assert.equal(api.tripOn(trips, ''), null);
  assert.equal(api.collect([{...row('가', '제주', 0, '2026-12-01')}, {...row('가', '제주', 4, '2026-10-03'), trip: {id: 'a', name: '제주 여행'}}])[0].trip.id, 'a');
});

test('a new visit uses only the fields the travel tab already has', () => {
  assert.deepEqual(plain(api.toPlace(api.parse('연남 구름케이크, 딸기'), '2026-10-04', 5, {id: 'a'})), {type: '카페', name: '구름케이크', location: '연남', highlight: '딸기', visitDate: '2026-10-04', rating: 5, tripId: 'a'});
  assert.equal(api.toPlace(api.parse('하늘초밥'), '', 0, null).tripId, '');
  assert.equal(api.toPlace(api.parse('하늘초밥'), '', 0, null).type, '식당');
});

test('saving goes only through commit and only touches travelPlaces', () => {
  assert.doesNotMatch(src, /localStorage|fetch\(|supabase/i);
  assert.deepEqual([...new Set([...src.matchAll(/state\.(\w+)\s*=[^=]/g)].map(m => m[1]))], ['travelPlaces']);
  assert.equal((src.match(/commit\(/g) || []).length, 1);
  assert.match(src, /state\.travelPlaces = before; renderAll\(\); return false;/, 'a failed save is undone');
  assert.match(src, /confirmRecordDelete[\s\S]*exportData[\s\S]*filter\(x => x\.id !== id\)/, 'confirm, then backup, then delete');
});
