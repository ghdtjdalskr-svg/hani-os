(() => {
  'use strict';
  // 2027 신제품 테마 「낮과 밤」 · 생활 기록은 읽지도 쓰지도 않아요.
  // 저장은 고른 테마 이름 한 칸(hani_os_skin_v1)뿐이고, 회장님이 버튼을 눌렀을 때만 씁니다.
  const KEY = 'hani_os_skin_v1';
  const LAUNCH = Date.parse('2027-01-01T00:00+09:00'), PROMO_END = Date.parse('2027-01-16T00:00+09:00');
  const ART = './' + 'content/skins/', ADS = './' + 'content/ads/';
  const SKINS = Object.freeze({
    stationery: {name: '하니 문방구', base: 'porcelain-cream', font: ['Jua', 'jua-v1.woff2'], bar: '#e0261a', line: '세상에서 제일 얇은 공책'},
    nightbuilding: {name: '하니 빌딩의 밤', base: 'midnight-black', font: ['Do Hyeon', 'dohyeon-v1.woff2'], bar: '#0d1230', line: '야근은 없어요. 불만 켜 뒀어요'}
  });
  const CHOICES = Object.freeze([['daynight', '낮밤 자동', '아침 7시 문방구, 저녁 6시 빌딩의 밤'], ['stationery', SKINS.stationery.name, SKINS.stationery.line], ['nightbuilding', SKINS.nightbuilding.name, SKINS.nightbuilding.line]]);
  const root = document.documentElement, $ = id => document.getElementById(id), fonts = new Set();
  let chosen = '', dismissed = false, adClosed = false, scene = 0;

  const known = id => Object.prototype.hasOwnProperty.call(SKINS, id);
  const phase = (now = Date.now()) => now < LAUNCH ? 'teaser' : now < PROMO_END ? 'launch' : 'after';
  const dday = (now = Date.now()) => Math.max(0, Math.round((LAUNCH + 324e5 - (Math.floor((now + 324e5) / 864e5) * 864e5)) / 864e5));
  const resolve = (id, hour = new Date().getHours()) => id === 'daynight' ? (hour >= 7 && hour < 18 ? 'stationery' : 'nightbuilding') : known(id) ? id : '';
  const isChoice = id => id === 'daynight' || known(id);

  function loadFont([name, file]) {
    if (fonts.has(name) || typeof FontFace === 'undefined') return;
    fonts.add(name);
    new FontFace(name, `url(${ART}${file})`, {display: 'swap'}).load().then(face => document.fonts.add(face), () => fonts.delete(name));
  }
  function paint() {
    const id = resolve(chosen), skin = SKINS[id];
    if (!skin) return;
    if (root.dataset.skin !== id) {
      root.dataset.skin = id;
      applySignatureFinish(skin.base);
      loadFont(skin.font);
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', skin.bar);
  }
  // 기본 디자인 6종 중 하나를 직접 고르면 신제품 테마는 벗어요.
  function release() {
    if (!chosen) return;
    chosen = '';
    delete root.dataset.skin;
    store();
    renderShelf();
  }
  function store() {
    try { localStorage.setItem(KEY, chosen); } catch (e) { console.warn('skin', e); }
  }
  function wear(id) {
    if (!isChoice(id) || phase() === 'teaser') return false;
    chosen = id;
    paint();
    store();
    renderShelf();
    return true;
  }
  function takeOff() {
    release();
    let finish = 'porcelain-cream';
    try { finish = localStorage.getItem('hani_os_signature_finish_v1') || finish; } catch (e) { /* 기본값 사용 */ }
    applySignatureFinish(finish);
  }

  // ---- 제품 사진 (실제 화면을 찍은 것) ----
  const shot = (kind, locked) => `<span class="sk-device sk-${kind}${locked ? ' is-locked' : ''}"><img src="${ART}screen-${kind}-v1.webp" alt="${locked ? '' : SKINS[kind === 'day' ? 'stationery' : 'nightbuilding'].name + ' 실제 화면'}" loading="lazy"></span>`;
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
    hero.innerHTML = `<div class="sk-copy"><small>HANI OS 2027 신제품</small><h3><span>낮에는 문방구.</span><span>밤에는 빌딩.</span></h3><p>${locked ? '1월 1일 0시, 전 세계 한 명에게 동시 출시' : '오늘 출시. 대기 줄은 없습니다.<br>고객이 한 명이에요'}</p><div class="sk-go"><button type="button" data-show>${locked ? '티저 보기' : '발표회 보기'}</button>${locked ? `<b>${dday() ? 'D-' + dday() : '오늘 밤'}</b>` : '<b>0원</b>'}</div></div>${shot('day', locked)}${shot('night', locked)}<img class="sk-chibi" src="${ADS}chibi-hani-v1.webp" alt="" loading="lazy"><button type="button" class="sk-x" data-close aria-label="신제품 광고 닫기">×</button>`;
    hero.querySelector('[data-show]').onclick = openKeynote;
    hero.querySelector('[data-close]').onclick = () => { dismissed = true; hero.hidden = true; };
  }

  // ---- 신제품 발표회 ----
  const SCENES = locked => locked ? [
    ['open', 'hani', '회장님, 올해 신제품은<br>한 개가 아닙니다.', '하니 전무 · 무대에서 조금 떨리는 중'],
    ['both', '', '두 개입니다.', '자세한 건 1월 1일에 공개합니다. 유나가 이미 다 말했지만요'],
    ['price', 'yuna', dday() ? `D-${dday()}` : '오늘 밤 0시', '사전 예약 1명 · 벌써 완판']
  ] : [
    ['open', 'hani', '회장님, 올해 신제품은<br>한 개가 아닙니다.', '하니 전무 · 무대에서 조금 떨리는 중'],
    ['day', '', '하니 문방구', '세상에서 제일 얇은 공책. 화면이라서요'],
    ['night', '', '하니 빌딩의 밤', '야근은 없습니다. 조명만 켜 뒀어요'],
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
    const stage = kind === 'both' ? shot('day', true) + shot('night', true) : kind === 'day' || kind === 'night' ? shot(kind) : `<img class="sk-host" src="${ADS}chibi-${who}-v1.webp" alt="">`;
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
    shelf.innerHTML = `<header><h3>2027 신제품</h3><button type="button" data-show>${locked ? '티저 보기' : '발표회 보기'}</button></header><div class="sk-row">${CHOICES.map(([id, name, line]) => `<button type="button" class="sk-item" data-wear="${id}" aria-pressed="${chosen === id}"${locked ? ' disabled' : ''}><span class="sk-pic">${id !== 'nightbuilding' ? shot('day', locked) : ''}${id !== 'stationery' ? shot('night', locked) : ''}</span><b>${name}</b><small>${locked ? '1월 1일 출시' : chosen === id ? '지금 쓰는 중' : line}</small></button>`).join('')}</div>${chosen ? '<button type="button" class="sk-off" data-off>원래 디자인으로 돌아가기</button>' : ''}`;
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
  try {
    const saved = localStorage.getItem(KEY) || '';
    if (isChoice(saved) && phase() !== 'teaser') chosen = saved;
  } catch (e) { /* 저장을 못 읽으면 원래 디자인 */ }
  globalThis.HaniSkins = Object.freeze({phase, dday, resolve, wear, takeOff, release, refresh, ad, openKeynote, current: () => chosen});
  refresh();
})();
