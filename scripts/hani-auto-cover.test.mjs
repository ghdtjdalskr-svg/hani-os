import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8'), main = read('hani-main.js'), css = read('hani-insight.css');
const from = main.indexOf('function autoCover('), source = main.slice(from, main.indexOf('function mediaImage(', from));
const box = {esc:s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c])}; vm.createContext(box); vm.runInContext(source, box);

test('같은 제목은 늘 같은 표지이고, 제목이 없으면 예전 아이콘으로 돌아간다', () => {
  assert.equal(box.autoCover('달빛 우체국', 'work'), box.autoCover(' 달빛 우체국 ', 'work'));
  for (const empty of ['', '  ', null, undefined]) assert.equal(box.autoCover(empty, 'book'), '');
  assert.match(box.autoCover('<b>"제목"', 'film'), /<b>&lt;b&gt;&quot;제목&quot;<\/b>/);
});
test('표지마다 색과 무늬가 골고루 나오고, 나올 수 있는 값은 모두 꾸밈이 있다', () => {
  const tones = new Set(), arts = new Set();
  for (let i = 0; i < 200; i++) { const m = box.autoCover('예시 제목 ' + i, 'book').match(/data-tone="(\d)" data-art="(\d)"/); tones.add(m[1]); arts.add(m[2]); }
  assert.equal(tones.size, 6); assert.equal(arts.size, 4);
  for (const n of [1, 2, 3, 4, 5]) assert.ok(css.includes(`.auto-cover[data-tone="${n}"]`)); for (const n of [1, 2, 3]) assert.ok(css.includes(`.auto-cover[data-art="${n}"]:before`));
});
test('직접 넣은 그림이 먼저이고, 자동 표지는 빈자리에만 쓰며 저장하지 않는다', () => {
  assert.equal([...main.matchAll(/`:globalThis\.autoCover\?\.\(/g)].length, 3); assert.doesNotMatch(source, /commit\(|save\(|state\b/);
});
