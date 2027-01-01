// 드라마는 2화를 영화 1편으로 세기: 규칙, 회차 칸, 목표 계산
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const main = read('hani-main.js');
const part = (a, b) => { const i = main.indexOf(a), j = main.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return main.slice(i, j); };
const ctx = vm.createContext({});
vm.runInContext(part('const MOVIE_CONTENT_TYPES=', 'function renderMovieSeriesArchive(') + part('function movieEpisodeList(', 'function movieWorkCard(') +
  'this.api={movieWatchWeight,movieViewingUnits,movieEpisodeInput,movieEpisodeValue,movieSeriesMeta,movieReviewBody,movieEpisodeKey};', ctx);
const {movieWatchWeight, movieViewingUnits, movieEpisodeInput, movieEpisodeValue, movieSeriesMeta, movieReviewBody, movieEpisodeKey} = ctx.api;
const drama = (title, review = '', contentType = '드라마') => ({title, review, contentType});

test('드라마 2화가 1편이고, 한 화는 0.5편이다', () => {
  for (const [row, want] of [
    [drama('예시 시즌1 1~2화'), 1], [drama('예시 1-2화'), 1], [drama('예시 1,3화'), 1], [drama('예시 1~4화'), 2], [drama('예시 3화'), .5],
    [drama('예시', '시즌 1 · 1~2화\n재밌다'), 1], [drama('예시', '시즌 1 · 7화까지'), .5], [drama('예시', '7화까지', '시리즈'), .5], [drama('예시 S01E02'), .5],
    [drama('예시 시즌1 1~2화', '시즌 1 · 1~2화'), 1]
  ]) assert.equal(movieWatchWeight(row), want, JSON.stringify(row));
  assert.equal(movieViewingUnits([drama('예시 1화'), drama('예시 2화'), {title:'영화', contentType:'영화'}]), 2);
});

test('영화와 회차를 안 적은 드라마는 그대로 1편이다', () => {
  for (const row of [{title:'영화 2화', contentType:'영화'}, {title:'유형 없음'}, drama('예시'), drama('예시', '시즌 2'), drama('제5공화국'), drama('예시', '정말 좋았고 8화에서 울었다'), drama('예시', '어제 3시에 봄'), drama('예시 0화'), drama('예시 1~2화', '', '애니메이션')])
    assert.equal(movieWatchWeight(row), 1, JSON.stringify(row));
});

test('회차 칸은 7과 1~2를 받고, 고칠 때 그대로 돌아온다', () => {
  for (const [input, want] of [['', ''], ['0', ''], ['7', '7화까지'], ['07', '7화까지'], ['1~2', '1~2화'], ['1-2화', '1~2화'], ['1, 3', '1,3화'], ['2~1', null], ['가', null], ['1~', null]]) assert.equal(movieEpisodeInput(input), want, input);
  for (const typed of ['7', '1~2', '1,3']) {
    const row = drama('예시', '시즌 1 · ' + movieEpisodeInput(typed) + '\n재밌다');
    assert.equal(String(movieEpisodeValue(movieSeriesMeta(row))), typed);
    assert.equal(movieReviewBody(row.review), '재밌다');
  }
});

test('앱이 쓰는 목표 계산도 같은 규칙을 쓰고, 기록은 바꾸지 않는다', () => {
  const bundle = read('hani-goal-progress.js'), i = bundle.indexOf('const stamp = row'), j = bundle.indexOf('return {PERIOD_ENGINE_VERSION', i);
  assert.ok(i > 0 && j > i);
  const row = (id, title, contentType, watchedDate) => ({id, title, contentType, watchedDate, status:'watched'});
  const rows = [row('a', '영화', '영화', '2027-01-02'), row('b', '예시 1화', '드라마', '2027-01-03'), row('c', '예시 2~3화', '드라마', '2027-01-04'), row('d', '영화', '영화', '2026-12-31')], before = JSON.stringify(rows);
  const engine = vm.createContext({movieWatchWeight, freeze:Object.freeze, finite:Number.isFinite, validDate:d => /^\d{4}-\d{2}-\d{2}$/.test(d)});
  vm.runInContext(bundle.slice(i, j) + 'this.adapters=EXTRA_ADAPTERS;', engine);
  const out = engine.adapters.media_watched(rows, {period:{period_start:'2027-01-01'}, cutoff:'2027-01-31', reasons:[]});
  assert.equal(out.value, 2.5); assert.equal(out.sample_count, 3); assert.equal(JSON.stringify(rows), before);
});

test('같은 드라마는 제목에 회차를 적어도 한 작품으로 묶이고, 회차가 다르면 새 기록이다', () => {
  for (const title of ['예시 드라마 1~2화', '예시 드라마 시즌1 3화', '예시 드라마 4화까지']) assert.equal(movieSeriesMeta(drama(title)).base, '예시 드라마');
  assert.notEqual(movieEpisodeKey(drama('예시', '1~2화')), movieEpisodeKey(drama('예시', '3화')));
  assert.equal(movieEpisodeKey(drama('예시 1~2화')), movieEpisodeKey(drama('예시', '시즌 1 · 1~2화')));
  assert.equal(movieEpisodeKey(drama('예시')), '');
});
