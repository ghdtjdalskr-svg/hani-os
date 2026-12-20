import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-insight.js', import.meta.url), 'utf8');
const box = {window:{}}; vm.createContext(box); vm.runInContext(source, box);
const I = box.window.HaniInsight, asOf = '2026-12-20';
const book = (completedDate, title = '책', extra = {}) => ({status:'read', title, completedDate, rating:4.5, ...extra});

test('딱 그날이 먼저고, 없으면 앞뒤 3일까지만 이맘때라고 말한다', () => {
  assert.equal(I.memory({books:[book('2025-12-18', '앞'), book('2025-12-20', '그날')], asOf}).big, '『그날』 다 읽었어요');
  assert.equal(I.memory({books:[book('2025-12-20')], asOf}).when, '1년 전 오늘'); assert.equal(I.memory({books:[book('2025-12-23')], asOf}).when, '1년 전 이맘때');
  assert.equal(I.memory({books:[book('2025-12-24')], asOf}), null);
});
test('1년 전이 비면 2년 전, 반년 전, 100일 전 순서로 넘어간다', () => {
  const all = ['2024-12-20', '2026-06-21', '2026-09-11'];
  assert.deepEqual(all.map((_, i) => I.memory({books:all.slice(i).map(d => book(d)), asOf}).when), ['2년 전 오늘', '반년 전 오늘', '100일 전 오늘']);
});
test('여행은 기간 안이면 그날로 보고, 앞으로의 일정이나 안 끝난 기록은 빼요', () => {
  assert.equal(I.memory({trips:[{name:'겨울 여행', startDate:'2025-12-15', endDate:'2025-12-22'}], asOf}).when, '1년 전 오늘');
  assert.equal(I.memory({books:[{status:'wish', title:'예정', completedDate:'2025-12-20'}, book('2025-13-40')], movies:[{status:'wish', title:'예정', watchedDate:'2025-12-20'}], certificates:[{status:'fail', name:'시험', resultDate:'2025-12-20'}], trips:[{name:'예정', startDate:'2027-01-01'}], asOf}), null);
});
test('일기는 제목과 내용을 꺼내지 않고, 다른 기록이 있으면 양보한다', () => {
  const diaries = [{date:'2025-12-20', title:'비밀 제목', content:'비밀 내용'}], alone = I.memory({diaries, asOf});
  assert.doesNotMatch(I.memorySheet(alone) + JSON.stringify(alone), /비밀/); assert.equal(I.memory({diaries, books:[book('2025-12-22')], asOf}).go, 'reading');
});
test('여러 개면 날마다 돌아가고, 같은 날에는 그대로다', () => {
  const books = [book('2025-12-20', '가'), book('2025-12-20', '나')]; assert.equal(I.memory({books, asOf}).big, I.memory({books, asOf}).big);
  const near = [book('2025-12-21', '가'), book('2025-12-22', '나')]; assert.notEqual(I.memory({books:near, asOf:'2026-12-19'}).big, I.memory({books:near, asOf}).big);
});
test('윤년 2월 29일, 기호가 든 이름, 빈 기록에도 안전하고 기록을 바꾸지 않는다', () => {
  assert.equal(I.memory({books:[book('2027-02-28')], asOf:'2028-02-29'}).when, '1년 전 오늘'); assert.equal(I.memory({asOf}), null); assert.equal(I.findsSheet([]), '');
  const input = {books:[book('2025-12-20', '<b>나쁜</b>')], places:[{name:'<i>집</i>', type:'맛집', visitDate:'2025-12-20'}], asOf}, before = JSON.stringify(input);
  assert.doesNotMatch(I.memorySheet(I.memory(input)), /<b>나쁜|<i>집|undefined|null|NaN/); assert.equal(JSON.stringify(input), before);
});
