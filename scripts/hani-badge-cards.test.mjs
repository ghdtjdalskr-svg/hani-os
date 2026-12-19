import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const url = f => new URL(`../${f}`, import.meta.url);
const src = fs.readFileSync(url('hani-life-badges.js'), 'utf8');

// Just enough DOM for the shelf.
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.parentElement = null; this.dataset = {}; this.style = {}; this.attrs = {}; this.hidden = false; this.textContent = ''; this.className = ''; this.on = {};
    this.classList = {toggle: (name, on) => { const set = new Set(this.className.split(' ').filter(Boolean)); on ? set.add(name) : set.delete(name); this.className = [...set].join(' '); }}; }
  append(...kids) { for (const kid of kids) { if (kid.parentElement) kid.parentElement.children = kid.parentElement.children.filter(x => x !== kid); kid.parentElement = this; this.children.push(kid); } }
  replaceChildren(...kids) { this.children = []; this.append(...kids); }
  setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(type, fn) { this.on[type] = fn; }
  all() { return this.children.flatMap(kid => [kid, ...kid.all()]); }
  has(name) { return this.className.split(' ').includes(name); }
}
const shelf = () => {
  const root = new El('section'), window = {};
  const ctx = vm.createContext({console, Date, window, document: {createElement: tag => new El(tag), querySelector: () => root}});
  ctx.globalThis = ctx; vm.runInContext(src, ctx);
  return {root, api: window.HaniLifeBadges, render: state => (window.HaniLifeBadges || ctx.HaniLifeBadges).render(state, Date.parse('2026-12-19T03:00:00Z'))};
};
const days = count => Array.from({length: count}, (_, i) => ({date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), steps: 12000}));
const cards = root => root.all().filter(el => el.has('lb-card'));

test('no records means no cards, every badge waits below', () => {
  const {root, render} = shelf(); const view = render({});
  assert.equal(cards(root).filter(card => !card.hidden).length, 0);
  const lock = root.all().find(el => el.has('lb-lock'));
  assert.equal(lock.all().filter(el => el.has('lb-badge')).length, view.max);
});

test('an earned title becomes one card with its progress', () => {
  const {root, render} = shelf(); render({exercise: days(42)});
  const open = cards(root).filter(card => !card.hidden);
  assert.deepEqual(open.map(card => card.dataset.family), ['walk']);
  const text = open[0].all().map(el => el.textContent).join(' ');
  assert.match(text, /지치지 않는 러너/); assert.match(text, /걷기 42일 · 다음까지 58일/);
  assert.equal(open[0].all().filter(el => el.has('lb-badge')).length, 3);
  assert.equal(open[0].all().find(el => el.tag === 'i').style.width, '17%');
});

test('rendering again neither duplicates nor loses badges, and undoing records puts them back', () => {
  const {root, render} = shelf(); const view = render({exercise: days(42)}); render({exercise: days(42)});
  const total = () => root.all().filter(el => el.has('lb-badge')).length;
  assert.equal(total(), view.max);
  render({}); assert.equal(total(), view.max);
  assert.equal(cards(root).filter(card => !card.hidden).length, 0);
});

test('every card picture ships and nothing is stored', () => {
  const paths = [...src.match(/const ART = Object\.freeze\(\{([^}]*)\}/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.equal(paths.length, 7);
  for (const p of paths) assert.ok(fs.existsSync(url(`content/${p}.webp`)), p);
  assert.doesNotMatch(src, /localStorage|sessionStorage|\bsave\(|setInterval|setTimeout/);
});

test('a harder title carries a higher grade', () => {
  const grade = count => { const {root, render} = shelf(); render({exercise: days(count)}); const card = cards(root).find(x => !x.hidden); return [card.dataset.grade, card.all().find(x => x.has('lb-grade')).textContent]; };
  assert.deepEqual(grade(1), ['moment', '★★ MOMENT']);
  assert.deepEqual(grade(42), ['rare', '★★★ RARE']);
  assert.deepEqual(grade(120), ['epic', '★★★★ EPIC']);
  assert.deepEqual(grade(365), ['legendary', '★★★★★ LEGENDARY']);
  const ranks = Object.fromEntries([...src.match(/const RANKS = Object\.freeze\(\{([^}]*)\}/)[1].matchAll(/(\w+):'(\w+)'/g)].map(m => [m[1], m[2].length]));
  const {render} = shelf(); for (const family of render({}).families) assert.equal(ranks[family.id], family.tiers.length, family.id);
});
test('only hard badges become milestone cards, dated by the record that reached them', () => {
  const {api} = shelf(), now = Date.parse('2026-12-19T03:00:00Z'), list = state => JSON.parse(JSON.stringify(api.milestones(state, now)));
  assert.deepEqual(list({exercise: days(42)}), []);
  const [walk, ...rest] = list({exercise: days(120)});
  assert.equal(rest.length, 0);
  assert.deepEqual([walk.id, walk.grade, walk.date, walk.category, walk.source], ['badge_walk_3', 'EPIC', '2026-04-10', 'HEALTH', 'badge']);
  assert.deepEqual(list({exercise: days(365)}).map(m => m.grade), ['EPIC', 'LEGENDARY']);
});

test('a missing date stays blank instead of being guessed', () => {
  const {api} = shelf(), books = Array.from({length: 30}, (_, i) => ({status: 'read', rating: 4, readDate: i ? '2026-11-01' : ''}));
  assert.deepEqual([...api.milestones({books})].map(m => m.date), ['']);
});

test('promoted badges are shown, never saved or edited', () => {
  const ms = fs.readFileSync(url('hani-milestones.js'), 'utf8');
  assert.match(ms, /const items = \(\) => merged\(\)\.items;/);
  assert.equal((ms.match(/collection\(\)/g) || []).length, 4);
  const sheet = ms.slice(ms.indexOf('function badgeSheet('), ms.indexOf('const root = ()'));
  assert.doesNotMatch(sheet, /data-ms-edit|data-ms-delete|persist\(/);
});