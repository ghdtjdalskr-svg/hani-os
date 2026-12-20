(() => {
  'use strict';
  // 2027 신제품 테마 6종 · 생활 기록은 읽지도 쓰지도 않아요.
  // 새 저장 칸도 없어요. 기본 디자인 6종과 똑같이 applySignatureFinish 한 길로만 고르고 기억합니다.
  const LAUNCH = Date.parse('2027-01-01T00:00+09:00'), PROMO_END = Date.parse('2027-01-16T00:00+09:00');
  const ART = './' + 'content/skins/', ADS = './' + 'content/ads/';
  const SKINS = Object.freeze({
    stationery: {name: '하니 문방구', base: 'porcelain-cream', font: ['Jua', './assets/fonts/jua-v1.woff2'], bar: '#e0261a', line: '세상에서 제일 얇은 공책'},
    nightbuilding: {name: '하니 빌딩의 밤', base: 'midnight-black', font: ['Do Hyeon', './assets/fonts/dohyeon-v1.woff2'], bar: '#0d1230', line: '야근은 없어요. 불만 켜 뒀어요'},
    arcade: {name: '하니 아케이드', base: 'midnight-black', font: ['Galmuri11', './assets/fonts/galmuri11-v1.woff2'], bar: '#100b55', line: '동전은 안 받아요. 할 일만 받아요', dots: true},
    poster: {name: '첫 해 포스터', base: 'midnight-black', font: ['Black Han Sans', './assets/fonts/blackhansans-v1.woff2'], bar: '#04383c', line: '해가 안 져요. 화면이라서요'},
    glass: {name: '2000년대 유리', base: 'porcelain-cream', bar: '#7cc9f7', line: '닦을 필요 없는 유리예요'},
    bignumber: {name: '빅 넘버', base: 'pure-white', bar: '#0b2bff', line: '안경을 벗어도 보여요'}
  });
  const CHOICES = Object.freeze([['daynight', '낮밤 자동', '아침 7시 문방구, 저녁 6시 빌딩의 밤'], ...Object.entries(SKINS).map(([id, skin]) => [id, skin.name, skin.line])]);
  const root = document.documentElement, $ = id => document.getElementById(id), fonts = new Set();
  let chosen = '', before = '', dismissed = false, scene = 0;

  const known = id => Object.prototype.hasOwnProperty.call(SKINS, id);
  const phase = (now = Date.now()) => now < LAUNCH ? 'teaser' : now < PROMO_END ? 'launch' : 'after';
  const dday = (now = Date.now()) => Math.max(0, Math.round((LAUNCH + 324e5 - (Math.floor((now + 324e5) / 864e5) * 864e5)) / 864e5));
  const resolve = (id, hour = new Date().getHours()) => id === 'daynight' ? (hour >= 7 && hour < 18 ? 'stationery' : 'nightbuilding') : known(id) ? id : '';
  const isChoice = id => id === 'daynight' || known(id);

  function loadFont([name, file] = []) {
    if (!name || fonts.has(name) || typeof FontFace === 'undefined') return;
    fonts.add(name);
    new FontFace(name, `url(${file})`, {display: 'swap'}).load().then(face => document.fonts.add(face), () => fonts.delete(name));
  }
  // applySignatureFinish 가 부릅니다. 새 테마면 겉옷을 입히고 바탕이 될 디자인을, 아니면 겉옷을 벗기고 '' 를 돌려줘요.
  function dress(value) {
    const id = isChoice(value) && phase() !== 'teaser' ? resolve(value) : '';
    const undressed = chosen && !id;
    chosen = id ? value : '';
    if (!id) {
      delete root.dataset.skin;
      pixelate(false);
      if (undressed) renderShelf();
      if (isChoice(value)) return 'porcelain-cream';
      before = value;
      return '';
    }
    root.dataset.skin = id;
    loadFont(SKINS[id].font);
    return SKINS[id].base;
  }
  // 아케이드에서만 대시보드 치비를 도트로 바꿔 보여줘요. 벗으면 원래 그림으로 돌아옵니다.
  function pixelate(on) {
    for (const img of document.querySelectorAll('#homeDaily .daily-pane > img')) {
      if (!on) { if (img.dataset.dot) { img.src = img.dataset.dot; delete img.dataset.dot; } continue; }
      if (img.dataset.dot) continue;
      img.loading = 'eager';
      const src = img.getAttribute('src');
      img.decode().then(() => {
        if (!SKINS[root.dataset.skin]?.dots || img.dataset.dot || img.getAttribute('src') !== src) return;
        const canvas = document.createElement('canvas');
        canvas.height = img.closest('[data-pane=lead]') ? 76 : 54;
        canvas.width = Math.round(canvas.height * img.naturalWidth / img.naturalHeight);
        const pen = canvas.getContext('2d');
        pen.drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = pen.getImageData(0, 0, canvas.width, canvas.height), p = data.data;
        for (let k = 0; k < p.length; k += 4) { p[k + 3] = p[k + 3] > 120 ? 255 : 0; for (let j = 0; j < 3; j++) p[k + j] = Math.round(p[k + j] / 36) * 36; }
        pen.putImageData(data, 0, 0);
        img.dataset.dot = src;
        img.src = canvas.toDataURL();
      }).catch(() => {});
    }
  }
  // 「낮밤 자동」은 화면을 옮길 때 시간을 보고 갈아입어요. 저장은 하지 않아요.
  function paint() {
    if (!chosen) return;
    if (root.dataset.skin !== resolve(chosen)) applySignatureFinish(chosen);
    pixelate(!!SKINS[resolve(chosen)].dots);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', SKINS[resolve(chosen)].bar);
  }
  function wear(id) {
    if (!isChoice(id) || phase() === 'teaser') return false;
    applySignatureFinish(id, true);
    paint();
    renderShelf();
    return true;
  }
  function takeOff() {
    applySignatureFinish(before || 'porcelain-cream', true);
    renderShelf();
  }

  // ---- 제품 사진 (실제 화면을 찍은 것) ----
  const PIC = {stationery: 'day', nightbuilding: 'night'}, MORE = ['arcade', 'poster', 'glass', 'bignumber'];
  const shot = (id, locked) => `<span class="sk-device sk-${PIC[id] || id}${locked ? ' is-locked' : ''}"><img src="${ART}screen-${PIC[id] || id}-v1.webp" alt="${locked ? '' : SKINS[id].name + ' 실제 화면'}" loading="lazy"></span>`;
  const choiceButtons = () => CHOICES.map(([id, name]) => `<button type="button" data-wear="${id}">${name}</button>`).join('');
  function bindWear(host, after) {
    host.querySelectorAll('[data-wear]').forEach(button => { button.onclick = () => { if (wear(button.dataset.wear)) after?.(button.dataset.wear); }; });
  }

  // ---- 대시보드 출시 광고 ----
  function renderHero() {
    const home = $('home'), anchor = $('homeDaily');
    if (!home || !anchor) return;
    const now = phase(), hide = dismissed || now === 'after' || (now === 'launch' && !!chosen);
    let hero = $('skinHero');
    if (hide) { if (hero) hero.hidden = true; return; }
    if (!hero) {
      hero = document.createElement('section');
      hero.id = 'skinHero';
      hero.className = 'sk-hero';
      hero.setAttribute('aria-label', '2027 신제품 테마');
    }
    if (anchor.nextElementSibling !== hero) anchor.after(hero);
    hero.hidden = false;
    const key = now + dday();
    if (hero.dataset.key === key) return;
    hero.dataset.key = key;
    const locked = now === 'teaser';
    hero.innerHTML = `<div class="sk-copy"><small>HANI OS 2027 신제품</small><h3><span>낮에는 문방구.</span><span>밤에는 빌딩.</span></h3><p>${locked ? '새 테마 여섯 벌. 1월 1일 0시, 전 세계 한 명에게 동시 출시' : '새 테마 여섯 벌, 오늘 출시. 대기 줄은 없습니다'}</p><div class="sk-go"><button type="button" data-show>${locked ? '티저 보기' : '발표회 보기'}</button>${locked ? `<b>${dday() ? 'D-' + dday() : '오늘 밤'}</b>` : '<b>0원</b>'}</div></div>${shot('stationery', locked)}${shot('nightbuilding', locked)}<img class="sk-chibi" src="${ADS}chibi-hani-v1.webp" alt="" loading="lazy"><button type="button" class="sk-x" data-close aria-label="신제품 광고 닫기">×</button>`;
    hero.querySelector('[data-show]').onclick = openKeynote;
    hero.querySelector('[data-close]').onclick = () => { dismissed = true; hero.hidden = true; };
  }

  // ---- 신제품 발표회 ----
  const SCENES = locked => locked ? [
    ['open', 'hani', '회장님, 올해 신제품은<br>한 개가 아닙니다.', '하니 전무 · 무대에서 조금 떨리는 중'],
    ['both', '', '여섯 벌입니다.', '자세한 건 1월 1일에 공개합니다. 유나가 이미 다 말했지만요'],
    ['price', 'yuna', dday() ? `D-${dday()}` : '오늘 밤 0시', '사전 예약 1명 · 벌써 완판']
  ] : [
    ['open', 'hani', '회장님, 올해 신제품은<br>한 개가 아닙니다.', '하니 전무 · 무대에서 조금 떨리는 중'],
    ['day', '', '하니 문방구', '세상에서 제일 얇은 공책. 화면이라서요'],
    ['night', '', '하니 빌딩의 밤', '야근은 없습니다. 조명만 켜 뒀어요'],
    ['more', '', '그리고 네 벌 더', '아케이드 · 첫 해 포스터 · 2000년대 유리 · 빅 넘버'],
    ['price', 'jieun', '<s>299,000원</s> 0원', '지은 팀장이 결재했습니다. 표정은 안 좋았어요']
  ];
  function openKeynote() {
    let dialog = $('skinKeynote');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'skinKeynote';
      dialog.className = 'sk-keynote';
      dialog.setAttribute('aria-label', '2027 신제품 발표회');
      document.body.append(dialog);
    }
    scene = 0;
    drawScene(dialog);
    if (!dialog.open) dialog.showModal();
  }
  function drawScene(dialog) {
    const locked = phase() === 'teaser', scenes = SCENES(locked), [kind, who, title, line] = scenes[scene], last = scene === scenes.length - 1;
    const stage = kind === 'both' ? shot('stationery', true) + shot('nightbuilding', true) : kind === 'day' || kind === 'night' ? shot(kind === 'day' ? 'stationery' : 'nightbuilding') : kind === 'more' ? `<div class="sk-more">${MORE.map(id => shot(id)).join('')}</div>` : `<img class="sk-host" src="${ADS}chibi-${who}-v1.webp" alt="">`;
    dialog.dataset.scene = kind;
    dialog.innerHTML = `<button type="button" class="sk-x" data-close aria-label="발표회 닫기">×</button><div class="sk-stage">${stage}</div><div class="sk-say"><h2>${title}</h2><p>${line}</p>${last && !locked ? `<div class="sk-wear">${choiceButtons()}</div>` : `<button type="button" class="sk-next" data-next>${last ? '기다릴게요' : '다음'}</button>`}<span class="sk-dots" aria-hidden="true">${scenes.map((_, i) => `<i${i === scene ? ' class="on"' : ''}></i>`).join('')}</span></div>`;
    const close = () => dialog.close();
    dialog.querySelector('[data-close]').onclick = close;
    const next = dialog.querySelector('[data-next]');
    if (next) { next.onclick = () => { if (last) close(); else { scene += 1; drawScene(dialog); } }; next.focus?.(); }
    bindWear(dialog, () => { close(); renderHero(); });
  }

  // ---- 화면 설정의 신제품 진열대 ----
  function renderShelf() {
    const room = document.querySelector('#aura .aura-controls');
    if (!room) return;
    let shelf = $('skinShelf');
    if (!shelf) { shelf = document.createElement('section'); shelf.id = 'skinShelf'; shelf.className = 'sk-shelf'; shelf.setAttribute('aria-label', '2027 신제품 테마'); room.prepend(shelf); }
    const locked = phase() === 'teaser', key = [locked, dday(), chosen].join();
    if (shelf.dataset.key === key) return;
    shelf.dataset.key = key;
    shelf.innerHTML = `<header><h3>2027 신제품</h3><button type="button" data-show>${locked ? '티저 보기' : '발표회 보기'}</button></header><div class="sk-row">${CHOICES.map(([id, name, line]) => `<button type="button" class="sk-item" data-wear="${id}" aria-pressed="${chosen === id}"${locked ? ' disabled' : ''}><span class="sk-pic">${id === 'daynight' ? shot('stationery', locked) + shot('nightbuilding', locked) : shot(id, locked)}</span><b>${name}</b><small>${locked ? '1월 1일 출시' : chosen === id ? '지금 쓰는 중' : line}</small></button>`).join('')}</div>${chosen ? '<button type="button" class="sk-off" data-off>기본 디자인으로 돌아가기</button>' : ''}`;
    shelf.querySelector('[data-show]').onclick = openKeynote;
    bindWear(shelf);
    const off = shelf.querySelector('[data-off]');
    if (off) off.onclick = takeOff;
  }

  // ---- 탭 광고 자리: 출시 기간에는 세 탭에 하나꼴로 ----
  function ad(view, now = Date.now()) {
    if (phase(now) === 'after' || view === 'home') return null;
    let sum = Math.floor((now + 324e5) / 864e5);
    for (const letter of view) sum += letter.charCodeAt(0);
    if (sum % 3) return null;
    const locked = phase(now) === 'teaser';
    return {id: locked ? 'launch27-teaser' : 'launch27', go: 'aura', who: 'hani', html: `<small>HANI OS 2027 신제품</small><b>낮에는 문방구.<br>밤에는 빌딩.</b><strong>${locked ? `1월 1일 출시 · ${dday(now) ? 'D-' + dday(now) : '오늘 밤'}` : '지금 0원에 갈아입기'}</strong>`};
  }

  function refresh() {
    try { paint(); renderHero(); renderShelf(); } catch (e) { console.warn('skins', e); }
  }
  globalThis.HaniSkins = Object.freeze({phase, dday, resolve, isChoice, dress, wear, takeOff, refresh, ad, openKeynote, current: () => chosen});
})();
