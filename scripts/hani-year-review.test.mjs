import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../hani-insight.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../hani-insight.css', import.meta.url), 'utf8');
const from = source.indexOf('/* 나의 별자리'), own = source.indexOf('/* HANI 송년의 밤');
assert.ok(from > 0 && own > from);
const window = {}, context = vm.createContext({window, console, document:{getElementById:() => null}, matchMedia:undefined, Date, Intl});
vm.runInContext(source.slice(from), context);
const {build, pages, season} = window.HaniYearReview, plain = v => JSON.parse(JSON.stringify(v));
const act = (view, id) => view.acts.find(a => a.id === id), fact = (a, name) => a.facts.find(([k]) => k === name)?.[1];
const T = '2026-12-25', at = d => d + 'T05:00:00Z';
const state = {
  exercise:[{date:'2026-03-01', steps:5000, updatedAt:at('2026-03-01')}, {date:'2026-03-01', steps:8000, updatedAt:at('2026-03-02')}, {date:'2026-05-02', steps:12000, strength:true}, {date:'2025-12-31', steps:90000}, {date:'2026-12-31', steps:90000}],
  body:[{date:'2026-01-05', weight:118}, {date:'2026-11-05', weight:112}],
  books:[{status:'read', title:'<b>책</b>', completedDate:'2026-02-01', rating:5}, {status:'read', title:'작년 책', completedDate:'2025-02-01', rating:5}, {status:'wish', title:'위시'}],
  movies:[{status:'watched', title:'영화', watchedDate:'2026-06-01', rating:4}],
  studyCheckins:[{date:'2026-12-20', minutes:30}, {date:'2026-12-21', minutes:45}],
  learningQuizzes:[{status:'completed', completedAt:'2026-12-31T16:00:00Z', total:10, correctCount:1}, {status:'completed', completedAt:'2026-10-01T16:00:00Z', total:10, correctCount:7}],
  certificates:[{name:'합격증', status:'pass', resultDate:'2026-07-01'}, {name:'불합격', status:'fail', resultDate:'2026-07-01'}],
  travelPlaces:[{name:'국수집', type:'식당', visitDate:'2026-08-01', rating:4.5}, {name:'국수집', type:'식당', visitDate:'2026-09-01', rating:4}, {name:'바닷가', type:'명소', visitDate:'2026-08-02', rating:5}],
  travelTrips:[{name:'섬', startDate:'2026-07-24', endDate:'2026-07-28'}],
  tasks:[{done:true, due:'2026-04-01'}, {done:false, due:'2026-04-02'}, {done:true, due:'2025-04-01'}]
};
const money = {ledgers:[{month:'2025-12', spent:9e6, items:[{}]}, {month:'2026-01', spent:1e6, items:[{category:'variable', subcategory:'외식', amount:300000, reimbursement:100000}, {category:'finance', subcategory:'저축', amount:9e6}]}, {month:'2026-02', spent:3e6, items:[{category:'variable', subcategory:'커피', amount:150000}]}],
  assets:[{period:'2026-11', total:3e7}, {period:'2026-01', total:2e7}, {period:'2025-12', total:1}]};

test('each stage counts only this year, up to today, and one record per day', () => {
  const v = build(state, '2026', T, money), health = act(v, 'health');
  assert.equal(health.big, '20,000'); assert.equal(health.bars[2], 8000); assert.equal(fact(health, '체중'), '118.0 → 112.0kg'); assert.equal(fact(health, '근력운동'), '1일');
  assert.equal(act(v, 'books').big, '1'); assert.equal(act(v, 'movies').big, '1'); assert.equal(act(v, 'tasks').big, '1');
  const study = act(v, 'study'); assert.equal(study.big, '3'); assert.equal(fact(study, '퀴즈'), '10문제 중 7개 정답'); assert.equal(fact(study, '체크인한 시간'), '1시간 15분'); assert.deepEqual(plain(study.list), [['합격증', '합격']]);
  assert.equal(fact(act(v, 'travel'), '길 위에서 보낸 날'), '5일');
});
test('food skips sights and lists a repeated place once', () => {
  const food = act(build(state, '2026', T), 'food');
  assert.equal(food.big, '2'); assert.equal(food.list.length, 1); assert.equal(fact(food, '가장 자주 간 곳'), '국수집 2번');
});
test('money leaves out last year and savings, and never calls the asset change a return', () => {
  const m = act(build(state, '2026', T, money), 'money');
  assert.equal(m.big, '400만원'); assert.equal(fact(m, '한 달 평균'), '200만원'); assert.equal(fact(m, '유동비 1위'), '외식 20만원'); assert.equal(fact(m, '투자 자산'), '1월 2,000만원 → 11월 3,000만원'); assert.match(m.foot, /수익률이 아니에요/);
});
test('a field without records stays off the stage; an empty year has no stage', () => {
  assert.deepEqual(plain(build({movies:state.movies}, '2026', T).acts.map(a => a.id)), ['movies']);
  assert.equal(build({}, '2026', T).acts.length, 0); assert.equal(build(null, '2026', T).acts.length, 0);
});
test('every stage carries an opinion and a wish, and typed text is escaped', () => {
  const v = build(state, '2026', T, money), list = pages(v), html = list.map(p => p.html).join('');
  assert.equal(list.length, v.acts.length + 3); for (const a of v.acts) assert.ok(a.say.length > 10 && a.next.length > 5, a.id);
  assert.ok(v.say && v.next); assert.ok(html.includes('&lt;b&gt;책')); assert.ok(!html.includes('<b>책')); assert.ok(!/undefined|NaN|Infinity/.test(html));
});
test('the home invitation runs 12/20 to 1/10 and in January still shows the finished year', () => {
  assert.deepEqual(['2026-12-19', '2026-12-20', '2026-12-31', '2027-01-01', '2027-01-10', '2027-01-11'].map(season), ['', '2026', '2026', '2026', '2026', '']);
});
test('reads only: no storage, no saving, no network; every picture exists', () => {
  assert.doesNotMatch(source.slice(own), /localStorage|sessionStorage|commit\(|fetch\(|supabase|\.push\(\s*state|state\.\w+\s*=[^=]/i);
  for (const m of pages(build(state, '2026', T, money)).map(p => p.html).join('').matchAll(/src="\.\/([^"]+)"/g)) assert.ok(fs.existsSync(new URL('../' + m[1], import.meta.url)), m[1]);
  assert.match(css, /#homeYearReview\{order:-29\}/);
  assert.doesNotMatch(css, /@font-face|assets\/fonts/, '글꼴을 CSS에서 부르면 배포 묶음 검사에 막혀요');
  assert.ok(fs.existsSync(new URL('../assets/fonts/blackhansans-v1.woff2', import.meta.url)));
});
test('the new-year greeting shows on 1/1-1/3 and the Seollal holiday only, and stores nothing', () => {
  const on = window.HaniYearReview.greeting;
  for (const day of ['2027-01-01', '2027-01-03', '2027-02-05', '2027-02-09']) assert.ok(on(day), day);
  for (const day of ['2026-12-31', '2027-01-04', '2027-02-04', '2027-02-10', '2028-01-01']) assert.equal(on(day), '', day);
  const block = source.slice(source.indexOf('const GREET ='), source.indexOf('function refresh() {', source.indexOf('const GREET =')));
  assert.doesNotMatch(block, /localStorage|sessionStorage|commit\(|save\(/);
  for (const size of ['wide', 'tall']) assert.ok(fs.existsSync(new URL('../content/seasons/holiday/newyear-2027-' + size + '-v1.webp', import.meta.url)), size);
});
