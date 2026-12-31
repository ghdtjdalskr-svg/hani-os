import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), own = read('hani-year-goals.js'), main = read('hani-main.js'), html = read('index.html');
const cut = (a, b) => main.slice(main.indexOf(a), main.indexOf(b)), window = {}, context = vm.createContext({window, console, structuredClone, Intl, Date, document:{getElementById:() => null, body:null}});
vm.runInContext(cut('const GOAL_METRICS=[', 'const goalRegistryUnit') + cut('function goalRegistryBuildDraft(', 'function goalBudgetReference(') + own, context);
const Y = window.HaniYearGoals, plain = v => JSON.parse(JSON.stringify(v)); let n = 0; const id = () => 'id' + ++n, NOW = '2026-12-29T03:00:00.000Z';
const save = (source, values, day = '2026-12-29', now = NOW) => plain(Y.plan(source, 2027, day, values, now, id)), after = r => ({goalRegistry:r.registry, yearGoals:r.rows});

test('from 12/28 the tab looks at the next year', () => {
  assert.deepEqual(['2026-12-27', '2026-12-28', '2027-01-01', '2027-12-27'].map(Y.targetYear), [2026, 2027, 2027, 2027]);
});
test('known goals go to the goal history, the rest to yearGoals, and both read back the same', () => {
  const r = save({}, {books:10, invest:5e6, muscle:35, t1:2e6, c1:1e6, caps:{외식:2e5}});
  assert.deepEqual(r.registry.map(g => [g.metric_id, g.goal_type, g.quarter ?? 0, g.value, g.effective_from, g.effective_to, g.status]), [['books_completed_count', 'annual', 0, 10, '2027-01-01', '2027-12-31', 'active'], ['investment_total_krw', 'annual', 0, 5e6, '2027-01-01', '2027-12-31', 'active'], ['spending_jispi_krw', 'quarter', 1, 2e6, '2027-01-01', '2027-03-31', 'active']]);
  assert.deepEqual(r.rows.map(x => [x.year, x.key, x.value]), [[2027, 'muscle', 35], [2027, 'c1', 1e6], [2027, 'cap:외식', 2e5]]);
  assert.deepEqual(plain(Y.goals(after(r), 2027)), {caps:{외식:2e5}, books:10, invest:5e6, t1:2e6, muscle:35, c1:1e6});
});
test('a goal can be corrected before it starts, and a running goal keeps its history', () => {
  const first = save({}, {books:10}), again = save(after(first), {books:15});
  assert.deepEqual(again.registry.map(g => [g.value, g.status]), [[15, 'active']]);
  const later = save(after(again), {books:20}, '2027-05-01', '2027-05-01T03:00:00.000Z');
  assert.deepEqual(later.registry.map(g => [g.value, g.status, g.effective_from, g.effective_to]), [[15, 'superseded', '2027-01-01', '2027-04-30'], [20, 'active', '2027-05-01', '2027-12-31']]);
  assert.deepEqual(save(after(later), {books:21}, '2027-05-01', '2027-05-01T04:00:00.000Z').registry.map(g => [g.value, g.status]), [[15, 'superseded'], [21, 'active']]);
  assert.deepEqual(save(after(later), {books:null}, '2027-06-01', '2027-06-01T03:00:00.000Z').registry.map(g => g.status), ['superseded', 'superseded']);
  assert.deepEqual(save(after(later), {books:20}, '2027-06-01').registry, later.registry, 'the same number changes nothing');
});
test('other years, other metrics and ended quarters are never touched', () => {
  const other = {goal_id:'a', revision:1, metric_id:'body_weight_kg', goal_type:'quarter', year:2027, quarter:1, value:80, status:'active', effective_from:'2027-01-01', effective_to:'2027-03-31'}, old = {id:'o', year:2026, key:'muscle', value:30};
  const before = {goalRegistry:[other], yearGoals:[old]}, copy = plain(before), r = save(before, {muscle:35, t1:2e6, caps:{}}, '2027-05-01', '2027-05-01T03:00:00.000Z');
  assert.deepEqual(r.registry, [other]); assert.deepEqual(r.rows[0], old); assert.equal(r.rows.length, 2); assert.deepEqual(before, copy);
  const gone = save({goalRegistry:[other], yearGoals:r.rows}, {muscle:null, caps:{}}); assert.deepEqual(gone.rows, [old]);
});
test('the ledger month takes its own quarter, and nothing changes without a goal', () => {
  const s = after(save({}, {t1:2e6, c1:1e6, t2:15e5}));
  assert.deepEqual(['2027-01', '2027-03', '2027-04', '2027-07', '2026-12', ''].map(m => plain(Y.ledgerTargets(m, s))), [{targetT:2e6, targetC:1e6}, {targetT:2e6, targetC:1e6}, {targetT:15e5}, {}, {}, {}]);
  assert.equal(main.split('{...ledgerLatestTargets(),...globalThis.HaniYearGoals?.ledgerTargets(parsed.month)}').length, 3);
});
test('pasted lines are read, and unread lines are reported', () => {
  assert.deepEqual(plain(Y.parse('책 10권\n- 영화·드라마 20편\n투자총액 500만 원\n골격근량 35kg\n체지방량 18.5kg\n1학기 3.5\n2학기 평점 4.0\n1분기 200만 / 100만\n2분기: 1,500,000만\n외식 15~20만\n택시 90,000원\n간식 0원\n열심히 살기')),
    {values:{books:10, movies:20, invest:5e6, muscle:35, fatMass:18.5, gpa1:3.5, gpa2:4, t1:2e6, c1:1e6, t2:15e9}, caps:{외식:2e5, 택시:9e4, 간식:0}, missed:['열심히 살기']});
});
test('progress counts only this year up to today, and a planned trip is not a finished trip', () => {
  const s = {books:[{status:'read', completedDate:'2027-02-01'}, {status:'read', completedDate:'2026-12-31'}, {status:'reading', completedDate:'2027-02-01'}, {status:'read', completedDate:'2027-09-01'}], movies:[{status:'watched', watchedDate:'2027-01-05'}],
    body:[{date:'2027-01-02', muscle:35, fatMass:25}, {date:'2027-04-01', muscle:36, fatMass:23}, {date:'2027-04-02', weight:80}], travelTrips:[{startDate:'2027-07-01', endDate:'2027-07-03', destination:'가'}, {startDate:'2027-02-01', endDate:'2027-02-03', destination:'나'}],
    campusSemesters:[{term:'2027년 1학기', startDate:'2027-03-02', endDate:'2027-06-20', courses:[{credits:3, gradePoint:4.5}, {credits:1, gradePoint:2.5}, {credits:3}]}], certificates:[{name:'시험', status:'pass', examDate:'2027-02-20'}]};
  const p = plain(Y.progress(s, 2027, '2027-04-14', {invest:3}));
  assert.deepEqual([p.books, p.movies, p.muscle.now, p.fatMass.now, p.fatMass.from, p.gpa, p.trips.done.length, p.trips.next.length, p.certs[0].pass, p.invest], [1, 1, 36, 23, 25, [4, null], 1, 1, true, 3]);
  assert.deepEqual([p.closed, plain(Y.progress(s, 2027, '2027-06-20').closed)], [[false, false], [true, false]], 'a semester counts after it ends');
  const road = plain(Y.road(s, 2027)); assert.deepEqual([road[1].map(e => e.text), road[2].map(e => e.text), road[6].map(e => e.text)], [['나', '시험'], ['1학기 시작'], ['가']]);
});
test('it saves only through commit, and only the two goal lists', () => {
  assert.doesNotMatch(own, /localStorage|sessionStorage|fetch\(/); assert.equal((own.match(/commit\(/g) || []).length, 1);
  assert.deepEqual([...new Set([...own.matchAll(/state\.(\w+)\s*=[^=]/g)].map(m => m[1]))].sort(), ['goalRegistry', 'yearGoals']);
  assert.match(main, /\n  lists\.push\("yearGoals"\);\r?\n/); assert.match(main, /\n  arrays\.push\("yearGoals"\);\r?\n/);
});
test('the tab has one menu entry, one section and a place in the phone dock', () => {
  assert.equal(html.split('data-view="yearGoals"').length, 2); assert.equal(html.split('id="yearGoals"').length, 2); assert.equal(html.split('id="yearGoalsMain"').length, 2);
  assert.match(main, /\["home","오늘"\],\["yearGoals","올해 목표"\]/); assert.match(main, /if\(id==="yearGoals"\)window\.HaniYearGoals\?\.enter\(\);/);
});
test('the home line shows each goal once, opens the tab, never saves, and hides without a goal', () => {
  const made = [], slots = {homeTodayDday:{insertAdjacentElement:(_, e) => { made.push(e); slots[e.id] = e; }}}, went = [], w2 = {};
  const c2 = vm.createContext({window:w2, console, structuredClone, Intl, Date, today:() => '2027-04-14', showView:v => went.push(v), commit:() => assert.fail('no save'), ledgerCalc:() => ({}), brokerCalc:x => ({total:x.total}), officialBrokerSorted:() => [{period:'2027-03', total:25e5}],
    document:{body:null, getElementById:k => slots[k] || null, createElement:() => ({dataset:{}, hidden:false, innerHTML:''})}});
  c2.state = {}; vm.runInContext(cut('const GOAL_METRICS=[', 'const goalRegistryUnit') + cut('function goalRegistryBuildDraft(', 'function goalBudgetReference(') + own, c2); assert.equal(made.length, 0, 'no goal, no line');
  const set = after(save({}, {books:2, invest:5e6, muscle:36, fatMass:18, trips:3}));
  c2.state = {...set, books:[{status:'read', completedDate:'2027-02-01'}, {status:'read', completedDate:'2027-02-02'}], travelTrips:[{startDate:'2027-02-01', endDate:'2027-02-03'}], body:[{date:'2027-01-02', muscle:34, fatMass:22}, {date:'2027-04-01', muscle:35, fatMass:20}]};
  const kept = plain(c2.state); w2.HaniYearGoals.refresh(); w2.HaniYearGoals.refresh();
  assert.equal(made.length, 1); assert.deepEqual([...made[0].innerHTML.matchAll(/<small>([^<]+)<em> ([^<]+)</g)].map(m => [m[1], m[2]]), [['책', '달성'], ['체성분', '50%'], ['투자총액', '50%'], ['여행', '33%']]);
  assert.match(made[0].innerHTML, /1 \/ 4 달성/); made[0].onclick(); assert.deepEqual(went, ['yearGoals']); assert.deepEqual(plain(c2.state), kept);
  c2.state = {}; w2.HaniYearGoals.refresh(); assert.equal(made[0].hidden, true);
});
test('an exam written in the study tab counts once and joins the year map', () => {
  assert.equal([...own.matchAll(/studyExams\(source, year\)/g)].length, 2, 'both the card and the map use it');
  const pick = vm.runInNewContext("const list = v => Array.isArray(v) ? v.filter(Boolean) : [], isDay = d => /^\\d{4}-\\d{2}-\\d{2}$/.test(d);" + own.slice(own.indexOf('const studyExams ='), own.indexOf('function progress(')) + ';studyExams');
  const study = {learningProjects:[{name:'시험 가', status:'active', examDate:'2027-02-20'}, {name:'끝난 공부', status:'completed', examDate:'2027-03-01'}, {name:'작년', status:'active', examDate:'2026-12-06'}]};
  assert.deepEqual(plain(pick(study, 2027)), [{name:'시험 가', examDate:'2027-02-20'}]); assert.deepEqual(plain(pick({...study, certificates:[{name:'시험 가', examDate:'2027-02-20'}]}, 2027)), []);
});
