import {readFileSync, existsSync} from 'node:fs';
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

test('half stars: tap again for a half, third tap clears; ratings stay in 0.5 steps', () => {
  assert.deepEqual([api.nextStar(0, 4), api.nextStar(4, 4), api.nextStar(3.5, 4), api.nextStar(3.5, 5), api.nextStar(5, 2)], [4, 3.5, 0, 5, 2]);
  assert.deepEqual([4.5, 4.3, 7, -1, 'x'].map(api.half), [4.5, 4.5, 5, 0, 0]);
  assert.equal(api.toPlace(api.parse('하늘초밥'), '', 4.5, null).rating, 4.5);
});

test('more: menu, place and review go into the travel tab fields that already exist', () => {
  const x = plain(api.toPlace(api.parse('성수 파스타집, 친구 추천'), '2026-12-22', 4.5, null, {menu: ' 봉골레 ', area: '서울 성수동', review: '면이 쫄깃했다'}));
  assert.deepEqual([x.highlight, x.location, x.review, x.rating], ['봉골레', '서울 성수동', '친구 추천 · 면이 쫄깃했다', 4.5]);
  assert.deepEqual(Object.keys(x).sort(), ['highlight', 'location', 'name', 'rating', 'review', 'tripId', 'type', 'visitDate'], 'no new storage field');
  assert.equal('review' in plain(api.toPlace(api.parse('하늘초밥'), '', 0, null, {})), false, 'empty review adds nothing');
  const card = plain(api.collect([{...row('가', '성수', 4, '2026-01-01'), menu: '', review: '두 번째'}, {...row('가', '성수', 0, '2026-02-01'), menu: '라멘', review: ''}]))[0];
  assert.deepEqual([card.menu, card.review], ['라멘', '두 번째']);
  const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
  assert.match(main, /function normalizeTravelReview[^\n]*rating:Math\.round\(rating\*2\)\/2,review:String\(x\.review/, 'saving keeps halves and review');
  assert.match(main, /function normalizeTravelPlace[^\n]*highlight:String\(x\.highlight/);
});

test('saving goes only through commit and only touches travelPlaces', () => {
  assert.doesNotMatch(src, /localStorage|fetch\(|supabase/i);
  assert.deepEqual([...new Set([...src.matchAll(/state\.(\w+)\s*=[^=]/g)].map(m => m[1]))], ['travelPlaces']);
  assert.equal((src.match(/commit\(/g) || []).length, 1);
  assert.match(src, /state\.travelPlaces = before; renderAll\(\); return false;/, 'a failed save is undone');
  assert.match(src, /confirmRecordDelete[\s\S]*exportData[\s\S]*filter\(x => x\.id !== id\)/, 'confirm, then backup, then delete');
});

test('Yuna takes visited only: wishes, plain meals and other places are left alone', () => {
  const talk = s => plain(api.talk(s));
  assert.deepEqual(talk('어제 성수 파스타집 다녀왔어 별 다섯 봉골레 최고'), {name: '파스타집', area: '성수', kind: 'west', note: '봉골레 최고'});
  assert.deepEqual(talk('망원 달빛국수에서 비빔국수 먹었어'), {name: '달빛국수', area: '망원', kind: 'noodle', note: '비빔국수'});
  assert.equal(talk('판교 하늘초밥 갔다왔어 또 가고 싶다').name, '하늘초밥');
  for (const s of ['성수 파스타 맛집 가보고 싶어', '점심에 김밥 먹었어', '집에서 라면 먹었어', '병원 다녀왔어', '부산 다녀왔어', '할머니집에 다녀왔어', '여기 맛집 다녀왔어']) assert.equal(talk(s), null, s);
  assert.deepEqual(['별 다섯', '별 4개', '별로였어'].map(api.starsIn), [5, 4, 0]);
});

test('the desk keeps its preview and shared save path for food visits', () => {
  const desk = fs.readFileSync(new URL('../hani-yuna-helpdesk.js', import.meta.url), 'utf8'), main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8');
  const row = plain(api.fromDesk({data: {destination: '구름케이크', reason: '카페 방문', expectedDate: '2026-10-04', rating: 4}, entities: {location: '연남', type: '카페'}}));
  assert.deepEqual([row.name, row.location, row.type, row.highlight, row.visitDate, row.rating, row.tripId], ['구름케이크', '연남', '카페', '', '2026-10-04', 4, '']);
  assert.match(desk, /foodVisit\(model\.draft\)\?\{target:"travelPlace"[\s\S]*intakeDuplicateInfo[\s\S]*intakeApplyRow\(row\)/);
  assert.match(main, /r\.target==="travelPlace"\)state\.travelPlaces\.push\(normalizeTravelPlace/);
  assert.match(main, /if\(target==="travelPlace"\)\{const hit=\(state\.travelPlaces/, 'the same visit is not saved twice');
});

test('art sheet: cell order matches KINDS, emoji stays as fallback, yuna pose files exist on main', () => {
  const code = readFileSync(new URL('../hani-food.js', import.meta.url), 'utf8');
  const ids = [...code.matchAll(/\{id:'(\w+)', label:/g)].map(m => m[1]);
  assert.deepEqual(ids, ['soup', 'meat', 'japan', 'china', 'west', 'snack', 'noodle', 'cake', 'cafe', 'bar', 'korean', 'etc']);
  assert.match(code, /class="food-ico"[^\n]*k\.emoji/);
  for (const f of ['foods', 'yuna-bite', 'yuna-empty', 'yuna-explore', 'yuna-photo']) assert.ok(existsSync(new URL('../content/worlds/food/' + f + '-v1.webp', import.meta.url)), f);
});

test('photo labels survive loading and travel-tab edits; records without photos keep their old shape', () => {
  const main = fs.readFileSync(new URL('../hani-main.js', import.meta.url), 'utf8'), line = n => main.split(/\r?\n/).find(l => l.startsWith('function ' + n + '('));
  const make = vm.runInNewContext(line('normalizeTravelReview') + '\n' + line('normalizeTravelPlace') + '\nnormalizeTravelPlace', {uid: () => 'new'});
  const id = '0f8fad5b-d9cb-469f-a165-70867728950e', one = plain(make({id: 'p', name: '가', photos: [{id, at: 'T'}, {id: '../x'}, null]}));
  assert.deepEqual(one.photos, [{id, at: 'T'}], 'bad labels never become a file path');
  assert.deepEqual(plain(make(one)), one);
  assert.equal('photos' in make({id: 'p', name: '가'}), false);
  assert.deepEqual(Object.assign({...one}, plain(make({id: 'p', name: '고침'}))).photos, one.photos, 'editing in the travel tab keeps photos');
});

test('photos of every visit gather on one card and know their own record', () => {
  const card = plain(api.collect([{...row('가', '성수', 4, '2026-01-01'), id: 'a', photos: [{id: '1'}]}, {...row('가', '성수', 0, '2026-02-01'), id: 'b', photos: [{id: '2'}]}]))[0];
  assert.deepEqual(card.photos, [{id: '2', place: 'b', date: '2026-02-01'}, {id: '1', place: 'a', date: '2026-01-01'}]);
});

test('photo files: private owner folder, never overwritten, label removed before the file', () => {
  const sql = fs.readFileSync(new URL('../docs/sql/2026-12-22-hani-food-photos.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '');
  assert.match(sql, /'hani-food-photos', 'hani-food-photos', false, 409600/);
  assert.equal((sql.match(/\(select auth\.uid\(\)\) = '[0-9a-f-]{36}'::uuid/g) || []).length, 3, 'one owner only');
  assert.equal((sql.match(/is_anonymous'\), 'false'\) = 'false'/g) || []).length, 3);
  assert.doesNotMatch(sql, /for update|for all|to anon|to public|alter table|drop table|delete from/i);
  assert.match(src, /upsert:false/); assert.doesNotMatch(src, /upsert:true|getPublicUrl/);
  assert.match(src, /if \(!write\(next, '사진을 지웠습니다\.'\)\) return;\n\s+await sweep/);
});