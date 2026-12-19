(() => {
  'use strict';
  // 맛집 지도 (미리보기): 새로 담은 곳은 화면 메모리에만 있고, 여행 탭의 식당·카페는 읽기만 해요.
  const KINDS = Object.freeze([
    {id:'soup', label:'국밥·찌개', emoji:'🍲', mood:'full', tone:'#ffd9b8', re:/국밥|찌개|탕|설렁|해장|전골/},
    {id:'meat', label:'고기', emoji:'🥩', mood:'full', tone:'#ffc9c4', re:/고기|갈비|삼겹|한우|곱창|족발|치킨|스테이크|구이/},
    {id:'japan', label:'일식', emoji:'🍣', mood:'light', tone:'#cfe4ff', re:/초밥|스시|일식|라멘|우동|돈카츠|돈까스|소바|오마카세|텐동/},
    {id:'china', label:'중식', emoji:'🥟', mood:'full', tone:'#ffe39a', re:/중식|중국|짜장|짬뽕|마라|딤섬|만두|훠궈/},
    {id:'west', label:'양식', emoji:'🍝', mood:'full', tone:'#ffd2a6', re:/파스타|피자|양식|버거|리조또|브런치|이탈리/},
    {id:'snack', label:'분식', emoji:'🌶️', mood:'light', tone:'#ffc7b0', re:/분식|떡볶이|김밥|튀김|순대/},
    {id:'noodle', label:'면 요리', emoji:'🍜', mood:'light', tone:'#d3efd0', re:/국수|칼국수|냉면|쌀국수|막국수|면옥/},
    {id:'cake', label:'디저트', emoji:'🍰', mood:'sweet', tone:'#ffd3e6', re:/디저트|케이크|빵|베이커리|도넛|빙수|젤라또|와플|마카롱/},
    {id:'cafe', label:'카페', emoji:'☕', mood:'sweet', tone:'#ead9c6', re:/카페|커피|찻집|로스터/},
    {id:'bar', label:'술 한잔', emoji:'🍺', mood:'night', tone:'#ffe6a0', re:/술집|맥주|이자카야|와인|포차|호프/},
    {id:'korean', label:'한식', emoji:'🍚', mood:'full', tone:'#dcefc2', re:/한식|백반|비빔밥|정식|쌈밥|보리밥|식당|밥집/},
    {id:'etc', label:'맛집', emoji:'🍽️', mood:'full', tone:'#e0dcf7', re:/$^/}
  ]);
  const MOODS = Object.freeze([['all', '아무거나', '🎲'], ['full', '든든하게', '🍚'], ['light', '가볍게', '🍜'], ['sweet', '달달하게', '🍰'], ['night', '한잔', '🍺']]);
  const AREAS = /^(서울|부산|대구|인천|광주|대전|울산|제주|성수|강남|홍대|연남|망원|합정|이태원|한남|여의도|잠실|종로|을지로|익선동|신촌|건대|명동|판교|해운대|전주|강릉|속초|여수|경주)$|^[가-힣]{1,5}(동|역|구|읍|면|거리)$/;
  const kindOf = value => KINDS.find(k => k.re.test(String(value || ''))) || KINDS[KINDS.length - 1];
  const kindById = id => KINDS.find(k => k.id === id) || KINDS[KINDS.length - 1];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);

  // "성수 파스타집, 친구 추천" → 동네 · 이름 · 종류 · 메모. 모르는 칸은 비워 둬요.
  function parse(line) {
    const [head = '', ...rest] = String(line || '').split(/[,·\n]/).map(x => x.trim());
    const words = head.split(/\s+/).filter(Boolean), at = words.length > 1 ? words.findIndex(w => AREAS.test(w)) : -1;
    const area = at >= 0 ? words.splice(at, 1)[0] : '', name = words.join(' ');
    return name ? {name, area, kind:kindOf(line).id, note:rest.filter(Boolean).join(', ')} : null;
  }
  function fromTravel() {
    const list = typeof travelPlaceRows === 'function' ? travelPlaceRows() : [];
    return list.filter(x => x.place?.name && ['식당', '카페'].includes(travelArchiveGroup(x.place.type))).map(({place, trip}) => {
      const guess = kindOf(place.name + ' ' + (place.highlight || ''));
      return {id:'travel-' + place.id, name:place.name, area:place.location || trip?.destination || '', kind:guess.id === 'etc' && travelArchiveGroup(place.type) === '카페' ? 'cafe' : guess.id, note:place.highlight || place.review || '', rating:Number(place.rating) || 0, visited:true, date:place.visitDate || '', travel:true};
    });
  }
  const pool = (list, {area = '', mood = 'all'} = {}) => list.filter(x => (!area || x.area === area) && (mood === 'all' || kindById(x.kind).mood === mood));

  const mine = [], ui = {tab:'wish', area:'', mood:'all', pick:null, rolling:false, note:''};
  let timer = null, seq = 0;
  const all = () => [...mine, ...fromTravel()];
  const mapUrl = x => 'https://map.naver.com/p/search/' + encodeURIComponent([x.area, x.name].filter(Boolean).join(' '));
  const stars = x => '<span class="food-stars" role="group" aria-label="' + esc(x.name) + ' 별점">' + [1, 2, 3, 4, 5].map(n => x.travel ? '<i class="' + (n <= Math.round(x.rating) ? 'on' : '') + '">★</i>' : '<button type="button" data-food-star="' + n + '" data-id="' + esc(x.id) + '" class="' + (n <= x.rating ? 'on' : '') + '" aria-label="' + n + '점">★</button>').join('') + '</span>';
  function card(x) {
    const k = kindById(x.kind), best = x.visited && x.rating >= 4.5;
    return '<li class="food-card' + (best ? ' is-best' : '') + '" style="--tone:' + k.tone + '"><div class="food-art" aria-hidden="true"><span>' + k.emoji + '</span></div>' + (best ? '<b class="food-best">또 갈 집</b>' : '') +
      '<div class="food-body"><small>' + esc([x.area, k.label].filter(Boolean).join(' · ')) + '</small><h4>' + esc(x.name) + '</h4>' + (x.note ? '<p>' + esc(x.note) + '</p>' : '') +
      (x.visited ? stars(x) : '') + '<div class="food-acts">' + (x.visited ? '' : '<button type="button" class="food-go" data-food-done="' + esc(x.id) + '">다녀왔어요</button>') + '<a href="' + esc(mapUrl(x)) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(x.name) + ' 네이버 지도에서 찾기">지도</a></div></div></li>';
  }
  function picker(list) {
    const x = ui.pick && list.find(y => y.id === ui.pick), k = x && kindById(x.kind), none = !pool(list, ui).length;
    return '<section class="food-pick" aria-label="오늘 뭐 먹지"><div class="food-pick-copy"><h3>오늘 뭐 먹지?</h3><div class="food-moods">' + MOODS.map(([id, name, emoji]) => '<button type="button" data-food-mood="' + id + '" aria-pressed="' + (ui.mood === id) + '">' + emoji + ' ' + name + '</button>').join('') + '</div>' +
      '<button type="button" class="food-roll" data-food-roll' + (none || ui.rolling ? ' disabled' : '') + '>' + (ui.rolling ? '고르는 중…' : ui.pick ? '다시 뽑기' : '나은아, 골라줘!') + '</button></div>' +
      '<div class="food-plate' + (ui.rolling ? ' is-rolling' : '') + '" aria-live="polite"><span class="food-dish" data-food-dish aria-hidden="true">' + (k ? k.emoji : '🍽️') + '</span><div class="food-say"><b>' + esc(ui.rolling ? '두구두구…' : x ? x.name : none ? '이 조건엔 아직 없어요' : '무엇이 나올까요?') + '</b><span>' + esc(x && !ui.rolling ? [x.area, x.note].filter(Boolean).join(' · ') || k.label : '') + '</span></div>' +
      '<img src="./' + 'content/' + 'ads/chibi-naeun-v1.webp" alt="" decoding="async"></div></section>';
  }
  function markup() {
    const list = all(), wish = list.filter(x => !x.visited), done = list.filter(x => x.visited), tab = ui.tab === 'done' ? done : wish;
    const areas = [...new Set(tab.map(x => x.area).filter(Boolean))].slice(0, 12), rows = tab.filter(x => !ui.area || x.area === ui.area);
    return '<div class="food-top">' + picker(list) +
      '<form class="food-add" data-food-form><h3>한 줄로 담기</h3><input type="text" name="line" maxlength="120" autocomplete="off" aria-label="맛집 한 줄" placeholder="성수 파스타집, 친구 추천"><button type="submit">담기</button><p role="status">' + esc(ui.note || '가게 이름만 적어도 돼요') + '</p></form></div>' +
      '<div class="food-bar"><div class="food-tabs" role="group" aria-label="목록"><button type="button" data-food-tab="wish" aria-pressed="' + (ui.tab !== 'done') + '">가고 싶은 곳 <em>' + wish.length + '</em></button><button type="button" data-food-tab="done" aria-pressed="' + (ui.tab === 'done') + '">다녀온 곳 <em>' + done.length + '</em></button></div>' +
      (areas.length > 1 ? '<div class="food-areas" role="group" aria-label="동네"><button type="button" data-food-area="" aria-pressed="' + !ui.area + '">전체</button>' + areas.map(a => '<button type="button" data-food-area="' + esc(a) + '" aria-pressed="' + (ui.area === a) + '">' + esc(a) + '</button>').join('') + '</div>' : '') + '</div>' +
      '<ul class="food-grid">' + (rows.map(card).join('') || '<li class="food-empty">' + (ui.tab === 'done' ? '다녀온 맛집이 여기 모여요' : '가 보고 싶은 곳을 한 줄로 담아 보세요') + '</li>') + '</ul>';
  }
  const host = () => document.getElementById('foodMain');
  function draw() { const h = host(); if (h) h.innerHTML = markup(); }
  function roll() {
    const list = pool(all(), ui); if (!list.length || ui.rolling) return;
    const others = list.filter(x => x.id !== ui.pick), from = others.length ? others : list, hit = from[Math.floor(Math.random() * from.length)];
    const end = () => { timer = null; ui.rolling = false; ui.pick = hit.id; draw(); host()?.querySelector('[data-food-roll]')?.focus({preventScroll:true}); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
    ui.rolling = true; draw(); let i = 0;
    const step = () => { const dish = host()?.querySelector('[data-food-dish]'); if (dish) dish.textContent = KINDS[i % (KINDS.length - 1)].emoji; timer = ++i < 14 ? setTimeout(step, 60 + i * 9) : setTimeout(end, 160); };
    step();
  }
  function click(event) {
    const b = event.target.closest('button'); if (!b || b.type === 'submit') return; const d = b.dataset;
    if (d.foodRoll !== undefined) return roll();
    if (d.foodMood) { ui.mood = d.foodMood; ui.pick = null; }
    else if (d.foodTab) { ui.tab = d.foodTab; ui.area = ''; }
    else if (d.foodArea !== undefined) ui.area = d.foodArea;
    else if (d.foodDone) { const x = mine.find(y => y.id === d.foodDone); if (x) { x.visited = true; mine.splice(mine.indexOf(x), 1); mine.unshift(x); ui.tab = 'done'; ui.area = ''; ui.note = '「' + x.name + '」 별점을 눌러 주세요'; } }
    else if (d.foodStar) { const x = mine.find(y => y.id === d.id); if (x) x.rating = Number(d.foodStar) === x.rating ? 0 : Number(d.foodStar); }
    else return;
    if (!ui.rolling) draw();
  }
  function add(line) {
    const x = parse(line); if (!x) { ui.note = '가게 이름을 적어 주세요'; return draw(); }
    mine.unshift({id:'new-' + ++seq, rating:0, visited:false, ...x}); ui.tab = 'wish'; ui.area = '';
    ui.note = kindById(x.kind).emoji + ' ' + [x.area, x.name].filter(Boolean).join(' · ') + ' 담았어요'; draw(); host()?.querySelector('[name=line]')?.focus({preventScroll:true});
  }
  function enter() {
    const h = host(); if (!h) return;
    if (!h.dataset.bound) { h.dataset.bound = '1'; h.addEventListener('click', click); h.addEventListener('submit', event => { event.preventDefault(); add(event.target.line.value); }); }
    if (!timer) { ui.rolling = false; draw(); }
  }
  window.HaniFood = Object.freeze({enter, parse, pool, add, KINDS});
})();
