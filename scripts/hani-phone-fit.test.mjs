import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ui = fs.readFileSync(new URL('../hani-ui-v02992.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../hani-skins.css', import.meta.url), 'utf8');
const from = ui.indexOf('    if (position && !desktop && !drag) {'), to = ui.indexOf('    const box = clampBox(proposed.left', from);
assert.ok(from > 0 && to > from);
const box = (left, top, width, height) => ({getBoundingClientRect: () => ({left, top, width, height, right: left + width, bottom: top + height})});
const run = (top, {left = 398, desktop = false, position = {x: 1}, drag = null, pills = []} = {}) => {
  const proposed = {left, top}, bar = box(24, 19, 432, 48), dock = box(0, 635, 480, 65);
  Function('position', 'desktop', 'drag', 'proposed', 'size', 'viewport', 'root', 'visible', 'controls', 'document', ui.slice(from, to))(
    position, desktop, drag, proposed, 62, {top: 0, left: 0, width: 480, height: 700}, {contains: () => false}, () => true, [dock],
    {querySelector: () => bar, querySelectorAll: () => pills});
  return proposed.top;
};

test('a moved helper steps off the top bar, the small tabs and the bottom bar on phones', () => {
  assert.equal(run(24), 75);
  assert.equal(run(24, {pills: [box(380, 73, 90, 40)]}), 121);
  assert.equal(run(24, {pills: [box(18, 73, 60, 40)]}), 75);
  assert.equal(run(610), 565);
});
test('free spots, PC, the default slot and a drag in progress stay as they were', () => {
  assert.equal(run(300), 300);
  for (const now of [{desktop: true}, {position: null}, {drag: {}}]) assert.equal(run(24, now), 24);
});
test('the step aside is display only: the saved spot is written when a drag ends, nowhere else', () => {
  assert.doesNotMatch(ui.slice(from, to), /writePosition|localStorage/);
  assert.match(ui, /if \(ended\.moved\) \{ writePosition\(position\); schedulePlace\(\); \}/);
});
test('the poster sunset reaches the card bottom on phones and leaves the page background below', () => {
  assert.match(css, /#ffc295 130px 381px,transparent 381px\)/);
});