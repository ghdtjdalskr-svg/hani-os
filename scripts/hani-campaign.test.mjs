import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function load() {
  const window = {};
  const context = vm.createContext({window, globalThis: window, document: {getElementById: () => null, querySelector: () => null}, console});
  vm.runInContext(read('hani-campaign.js'), context);
  return window.HaniCampaign;
}
const C = load();
const items = done => ['물', '스트레칭', '스쿼트'].map((name, i) => ({name, done: i < done, at: ''}));
const day = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

test('broadcast days and kept weeks give health XP without saving anything', () => {
  // 2027-01-04 is a Monday. Three broadcast days in week 2 → mission kept.
  const morning = [4, 5, 6].map(d => ({date: day(2027, 1, d), items: items(3)})).concat([{date: day(2027, 1, 12), items: items(1)}]);
  const h = C.analyseHealth({morning, exercise: [], entries: [], asOf: '2027-01-13', year: '2027'});
  assert.equal(h.broadcastDays, 4);
  assert.equal(h.kept, 1);
  assert.equal(h.xp, 4 + 3);
  assert.equal(h.thisWeek.days, 1);
  assert.equal(h.today, '');
  assert.equal(h.returning, false);
});

test('exercise records count a week automatically (strength 2 days or 10k steps 3 days)', () => {
  const exercise = [{date: '2027-01-05', strength: true}, {date: '2027-01-07', strength: true}];
  const h = C.analyseHealth({morning: [], exercise, entries: [], asOf: '2027-01-08', year: '2027'});
  assert.equal(h.thisWeek.auto.ok, true);
  assert.match(h.thisWeek.auto.text, /근력운동 2일/);
  assert.equal(h.kept, 1);
  const walk = C.analyseHealth({morning: [], exercise: [5, 6].map(d => ({date: day(2027, 1, d), steps: 12000})), entries: [], asOf: '2027-01-08', year: '2027'});
  assert.equal(walk.kept, 0, 'two 10k days are not enough');
});

test('a quiet stretch turns into a return day, and rest weeks never cost points', () => {
  const morning = [4, 5, 6].map(d => ({date: day(2027, 1, d), items: items(3)}));
  const h = C.analyseHealth({morning, exercise: [], entries: [], asOf: '2027-01-27', year: '2027'});
  assert.equal(h.returning, true);
  assert.deepEqual([...h.gapWeeks], ['2027-01-11', '2027-01-18']);
  const rested = C.analyseHealth({morning, exercise: [], entries: [{id: 'r', kind: 'rest', week: '2027-01-11'}, {id: 'r2', kind: 'rest', week: '2027-01-18', removedAt: '2027-01-27T00:00:00Z'}], asOf: '2027-01-27', year: '2027'});
  assert.deepEqual([...rested.gapWeeks], ['2027-01-18'], 'removed rest rows stay stored but do not count');
  assert.equal(rested.xp, h.xp);
  const back = C.analyseHealth({morning: morning.concat([{date: '2027-01-27', items: items(1)}]), exercise: [], entries: [], asOf: '2027-01-27', year: '2027'});
  assert.equal(back.returning, false);
  assert.equal(back.today, 'quick');
  assert.equal(back.reopen, 1);
});

test('health XP is capped at 100 and other years are ignored', () => {
  const morning = [];
  for (let d = 0; d < 300; d++) morning.push({date: new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10), items: items(3)});
  morning.push({date: '2026-12-30', items: items(3)});
  const h = C.analyseHealth({morning, entries: [], asOf: '2027-12-01', year: '2027'});
  assert.equal(h.xp, 100);
  assert.ok(!h.weeks.some(w => w.week < '2026-12-28'));
});

test('explore steps add up to 25 XP; not buying earns the same as buying', () => {
  const base = {kind: 'explore', quarter: '2027-Q1', topic: '가방 다이어트', createdAt: '2027-01-02T00:00:00Z'};
  const keep = {...base, id: 'a', want: 'a', rule: 'b', compare: 'c', decision: 'keep', decidedOn: '2027-01-10', check: '어깨 덜 아파요'};
  const buy = {...base, id: 'b', want: 'a', rule: 'b', compare: 'c', decision: 'buy', decidedOn: '2027-01-10', check: 'ok', createdAt: '2027-01-03T00:00:00Z'};
  const e = C.analyseExplore({entries: [keep, buy], asOf: '2027-02-01', year: '2027'});
  assert.equal(e.list[0].xp, 25);
  assert.equal(e.list[1].xp, 25);
  assert.equal(e.noBuy, 1);
  assert.equal(e.current, null, 'finished explorations are not current');
  assert.equal(e.xp, 50);
});

test('the 2-week check opens on the local decision day + 14 and only counts after a decision', () => {
  const row = {id: 'a', kind: 'explore', quarter: '2027-Q1', topic: 't', want: 'w', decision: 'hold', decidedOn: '2027-01-10', decidedAt: '2027-01-09T23:30:00Z', check: ''};
  assert.equal(C.analyseExplore({entries: [row], asOf: '2027-01-23'}).current.ready, false);
  const ready = C.analyseExplore({entries: [row], asOf: '2027-01-24'}).current;
  assert.equal(ready.ready, true);
  assert.equal(ready.due, '2027-01-24');
  const early = C.analyseExplore({entries: [{...row, decision: '', check: 'sneaky'}], asOf: '2027-02-01'}).current;
  assert.equal(early.xp, 3, 'a check note without a decision gives no points');
});

test('markup escapes user text and never shows removed explorations', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const e = C.analyseExplore({entries: [{id: 'a', kind: 'explore', quarter: '2027-Q1', topic: evil, want: evil, createdAt: '1'}, {id: 'b', kind: 'explore', quarter: '2027-Q1', topic: '숨김', removedAt: 'x', createdAt: '2'}], asOf: '2027-01-05'});
  const html = C.exploreMarkup(e, [{id: 'w', name: evil, status: 'consider'}]);
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;img src=x'));
  assert.ok(!html.includes('숨김'));
  const h = C.analyseHealth({morning: [], entries: [], asOf: '2027-01-05', year: '2027'});
  const home = C.homeMarkup(h, e, null);
  assert.ok(home.includes('data-cp-air="full"') && home.includes('data-cp-air="quick"'));
  assert.ok(!home.includes('<img src=x'));
});

test('storage is registered the approved way: one new list, saved only through commit()', () => {
  const main = read('hani-main.js'), js = read('hani-campaign.js');
  assert.match(main, /\n  lists\.push\("campaignEntries"\);\r?\n/);
  assert.match(main, /\n  arrays\.push\("campaignEntries"\);\r?\n/);
  assert.ok(main.includes('try{window.HaniCampaign?.refresh()}catch(e){console.warn("campaign",e)}'));
  assert.ok(!/localStorage|sessionStorage|supabase|fetch\(/i.test(js), 'campaign file never touches storage or network directly');
  const writes = js.match(/state\.(\w+)\s*=/g) || [];
  assert.deepEqual([...new Set(writes.map(w => w.replace(/\s*=$/, '')))], ['state.campaignEntries']);
  assert.ok(js.includes('morningWrite('), 'broadcasts go through the existing morning routine writer');
  assert.ok(!js.includes('addEventListener'));
});

test('index loads the campaign after insight, and the card only shows from 2027 or ?world=1', () => {
  const html = read('index.html');
  const a = html.indexOf('hani-insight.js?v='), b = html.indexOf('hani-campaign.js?v=');
  assert.ok(a > 0 && b > a);
  assert.ok(read('hani-campaign.js').includes('stepWorldOn'));
});
