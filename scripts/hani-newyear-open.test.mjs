import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const main = read('hani-main.js'), css = read('hani-design-system.css'), insightCss = read('hani-insight.css');

function setup() {
  const code = main.match(/let haniDaySeen=today\(\);\r?\nfunction haniDayTurn\(\)\{[^\r\n]*\}\r?\nsetInterval\(haniDayTurn,30000\);/);
  assert.ok(code, 'midnight block');
  const s = { day: '2026-12-31', typing: false, dialog: null, drawn: 0 };
  const box = vm.createContext({
    today: () => s.day, renderAll: () => { s.drawn++; }, setInterval: () => 0,
    document: { get activeElement() { return { matches: () => s.typing }; }, querySelector: () => s.dialog }
  });
  vm.runInContext(code[0], box);
  return { s, turn: () => vm.runInContext('haniDayTurn()', box) };
}

test('home redraws once when the day changes', () => {
  const { s, turn } = setup();
  turn(); assert.equal(s.drawn, 0);
  s.day = '2027-01-01'; turn(); turn();
  assert.equal(s.drawn, 1);
});

test('typing or an open dialog delays the redraw', () => {
  const { s, turn } = setup();
  s.day = '2027-01-01'; s.typing = true; turn(); assert.equal(s.drawn, 0);
  s.typing = false; s.dialog = {}; turn(); assert.equal(s.drawn, 0);
  s.dialog = null; turn(); assert.equal(s.drawn, 1);
});

test('new-year home cards sit near the top', () => {
  const order = (text, sel) => Number(text.match(new RegExp(sel + '\\{order:(-?\\d+);'))?.[1]);
  const campaign = order(css, '#app #homeCampaign'), level = order(css, '#app #homeLevelUp'), finds = order(insightCss, '#app #home>#homeFinds');
  assert.ok(campaign < finds && finds < level && level < 0, [campaign, finds, level].join());
});
