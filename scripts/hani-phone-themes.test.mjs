import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8').replace(/\r/g, '');
const base = read('hani-design-system.css'), skins = read('hani-skins.css');
const banner = ':root #app .view:not(#home)>.ds-main-character-banner';

test('phone banners grow with their text instead of cutting the title', () => {
  const phone = base.slice(base.indexOf('/* 깔끔한 스튜디오 */'), base.indexOf('/* 깔끔한 스튜디오 끝 */')).split('@media (max-width:700px){')[1];
  assert.ok(phone.includes(`${banner}{min-height:84px!important;height:auto!important;`));
  assert.ok(phone.includes(`${banner} .ds-main-character-banner__copy{position:relative!important;inset:auto!important;`));
});

test('the speech bubble stays out of the thin banners', () => {
  assert.ok(base.includes(`${banner} .ds-main-character-banner__agent,#app main.main>#aiBanner{display:none!important}`));
});

test('new-year themes leave no empty strip on phones and keep the remote button readable', () => {
  assert.ok(skins.includes('@media (max-width:700px){:root[data-skin] #app .season-frame-band{display:none!important}}'));
  assert.match(skins, /\.hani-remote-mobile-trigger \*\{color:var\(--structure-on-accent\)!important\}/);
});

test('the phone cleanup blocks are closed and balanced', () => {
  for (const [css, name] of [[base, '휴대폰 잘림 · 글씨 정리'], [skins, '휴대폰 잘림 정리']]) {
    const part = css.slice(css.indexOf(`/* ${name} */`), css.indexOf(`/* ${name} 끝 */`));
    assert.ok(part.length > 200);
    assert.equal(part.split('{').length, part.split('}').length);
  }
});
