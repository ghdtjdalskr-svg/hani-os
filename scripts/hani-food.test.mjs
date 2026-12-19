import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../hani-food.js', import.meta.url), 'utf8');
const window = {};
vm.runInNewContext(src, {window, document: {getElementById: () => null}, console});
const api = window.HaniFood, parse = s => JSON.parse(JSON.stringify(api.parse(s)));

test('one line becomes area, name, kind and note; unknown parts stay blank', () => {
  assert.deepEqual(parse('성수 파스타집, 친구 추천'), {name: '파스타집', area: '성수', kind: 'west', note: '친구 추천'});
  assert.deepEqual(parse('하늘이네'), {name: '하늘이네', area: '', kind: 'etc', note: ''});
  assert.deepEqual(parse('망원동 달빛국수'), {name: '달빛국수', area: '망원동', kind: 'noodle', note: ''});
  assert.equal(parse('강남').name, '강남');
  assert.equal(parse('  , 메모만'), null);
});

test('the picker only offers places that match area and mood', () => {
  const list = [{id: 1, area: '성수', kind: 'cake'}, {id: 2, area: '성수', kind: 'meat'}, {id: 3, area: '강릉', kind: 'cafe'}];
  assert.deepEqual([...api.pool(list, {mood: 'sweet'})].map(x => x.id), [1, 3]);
  assert.deepEqual([...api.pool(list, {mood: 'sweet', area: '성수'})].map(x => x.id), [1]);
});

test('the preview stores nothing', () => {
  assert.doesNotMatch(src, /localStorage|commit\(|saveState|state\.\w+\s*=[^=]|fetch\(/);
});
