(() => {
  'use strict';
  // 맛집 지도 (미리보기): 새로 담은 곳은 화면 메모리에만 있고, 여행 탭의 식당·카페는 읽기만 해요.
  const KINDS = Object.freeze([
    {id:'soup', label:'국밥·찌개', emoji:'🍲', tone:'#ffd9b8', re:/국밥|찌개|탕|설렁|해장|전골/},
    {id:'meat', label:'고기', emoji:'🥩', tone:'#ffc9c4', re:/고기|갈비|삼겹|한우|곱창|족발|치킨|스테이크|구이/},
    {id:'japan', label:'일식', emoji:'🍣', tone:'#cfe4ff', re:/초밥|스시|일식|라멘|우동|돈카츠|돈까스|소바|오마카세|텐동/},
    {id:'china', label:'중식', emoji:'🥟', tone:'#ffe39a', re:/중식|중국|짜장|짬뽕|마라|딤섬|만두|훠궈/},
    {id:'west', label:'양식', emoji:'🍝', tone:'#ffd2a6', re:/파스타|피자|양식|버거|리조또|브런치|이탈리/},
    {id:'snack', label:'분식', emoji:'🌶️', tone:'#ffc7b0', re:/분식|떡볶이|김밥|튀김|순대/},
    {id:'noodle', label:'면 요리', emoji:'🍜', tone:'#d3efd0', re:/국수|칼국수|냉면|쌀국수|막국수|면옥/},
    {id:'cake', label:'디저트', emoji:'🍰', tone:'#ffd3e6', re:/디저트|케이크|빵|베이커리|도넛|빙수|젤라또|와플|마카롱/},
    {id:'cafe', label:'카페', emoji:'☕', tone:'#ead9c6', re:/카페|커피|찻집|로스터/},
    {id:'bar', label:'술 한잔', emoji:'🍺', tone:'#ffe6a0', re:/술집|맥주|이자카야|와인|포차|호프/},
    {id:'korean', label:'한식', emoji:'🍚', tone:'#dcefc2', re:/한식|백반|비빔밥|정식|쌈밥|보리밥|식당|밥집/},
    {id:'etc', label:'맛집', emoji:'🍽️', tone:'#e0dcf7', re:/$^/}
  ]);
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
  const tripName = t => t.name || t.destination || '여행';
  // 그날이 여행 기간 안이면 그 여행을 찾아요. 이을지는 화면에서 끌 수 있어요.
  const tripOn = (trips, date) => date ? (trips || []).find(t => t && t.startDate && t.startDate <= date && date <= (t.endDate || t.startDate)) || null : null;
  const trips = () => typeof state === 'object' && state ? state.travelTrips || [] : [];
  function fromTravel() {
    const list = typeof travelPlaceRows === 'function' ? travelPlaceRows() : [];
    return list.filter(x => x.place?.name && ['식당', '카페'].includes(travelArchiveGroup(x.place.type))).map(({place, trip}) => {
      const guess = kindOf(place.name + ' ' + (place.highlight || ''));
      return {id:'travel-' + place.id, name:place.name, area:place.location || trip?.destination || '', kind:guess.id === 'etc' && travelArchiveGroup(place.type) === '카페' ? 'cafe' : guess.id, note:place.highlight || place.review || '', rating:Number(place.rating) || 0, date:place.visitDate || '', trip:trip ? {id:trip.id, name:tripName(trip)} : null};
    });
  }
  // 같은 집에 또 가면 카드 한 장에 방문 횟수로 쌓여요.
  const keyOf = x => [x.area, x.name].join('|').replace(/\s+/g, '').toLowerCase();
  function collect(list) {
    const map = new Map();
    for (const x of list) { const k = keyOf(x); if (!map.has(k)) map.set(k, []); map.get(k).push(x); }
    return [...map.values()].map(v => {
      v.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const rated = v.find(x => x.rating > 0);
      return {...v[0], rating:rated ? rated.rating : 0, note:v.find(x => x.note)?.note || '', visits:v.length, trip:v.find(x => x.trip)?.trip || null};
    });
  }
  const isBest = x => x.rating >= 4.5;
  const order = (list, sort) => list.slice().sort((a, b) => (sort === 'star' ? b.rating - a.rating || b.visits - a.visits : 0) || String(b.date).localeCompare(String(a.date)));
  function summary(list) {
    const areas = new Map(); for (const x of list) if (x.area) areas.set(x.area, (areas.get(x.area) || 0) + 1);
    const top = [...areas].sort((a, b) => b[1] - a[1])[0];
    return {count:list.length, best:list.filter(isBest).length, area:top && top[1] > 1 ? top[0] : ''};
  }

  const mine = [], ui = {area:'', onlyTrip:false, link:true, sort:'new', pick:null, rolling:false, note:'', star:0};
  let timer = null, seq = 0;
  const all = () => collect([...mine, ...fromTravel()]);
  const kst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const mapUrl = x => 'https://map.naver.com/p/search/' + encodeURIComponent([x.area, x.name].filter(Boolean).join(' '));
  const rate = value => value ? '<span class="food-stars" role="img" aria-label="별점 ' + value + '점">' + [1, 2, 3, 4, 5].map(n => '<i class="' + (n <= Math.round(value) ? 'on' : '') + '">★</i>').join('') + '</span>' : '';
  function card(x) {
    const k = kindById(x.kind), best = isBest(x);
    const trip = x.trip ? '<button type="button" class="food-trip" data-food-trip="' + esc(x.trip.id) + '" aria-label="' + esc(x.trip.name) + ' 여행 기록 보기">✈️ ' + esc(x.trip.name) + '</button>' : '';
    return '<li class="food-card' + (best ? ' is-best' : '') + '" style="--tone:' + k.tone + '"><div class="food-art" aria-hidden="true"><span>' + k.emoji + '</span></div>' + (best ? '<b class="food-best">또 갈 집</b>' : '') + (x.visits > 1 ? '<b class="food-visits">' + x.visits + '번 방문</b>' : '') +
      '<div class="food-body"><small>' + esc([x.area, k.label].filter(Boolean).join(' · ')) + '</small><h4>' + esc(x.name) + '</h4>' + (x.note ? '<p>' + esc(x.note) + '</p>' : '') + rate(x.rating) + trip +
      '<div class="food-foot"><time>' + esc(x.date ? x.date.replaceAll('-', '.') : '') + '</time><a href="' + esc(mapUrl(x)) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(x.name) + ' 네이버 지도에서 찾기">지도</a></div></div></li>';
  }
  function hero(list) {
    const s = summary(list), best = order(list, 'star').find(isBest), x = ui.pick ? list.find(y => keyOf(y) === ui.pick) : best, k = x && kindById(x.kind), can = list.filter(isBest).length > 1;
    const top = order(list, 'star').filter(y => y.rating > 0).slice(0, 3);
    return '<section class="food-pick" aria-label="맛집 기록 요약"><div class="food-pick-copy"><h3>' + (s.count ? '맛집 ' + s.count + '곳 정복' : '첫 맛집을 남겨요') + '</h3><div class="food-sum">' + (s.best ? '<span>⭐ 또 갈 집 ' + s.best + '</span>' : '') + (s.area ? '<span>📍 ' + esc(s.area) + ' 단골</span>' : '') + '</div>' + (top.length > 1 ? '<ol class="food-rank">' + top.map((y, i) => '<li><b>' + (i + 1) + '</b>' + kindById(y.kind).emoji + ' ' + esc(y.name) + '</li>').join('') + '</ol>' : '') +
      (can ? '<button type="button" class="food-roll" data-food-roll' + (ui.rolling ? ' disabled' : '') + '>' + (ui.rolling ? '고르는 중…' : '또 갈 집 뽑기') + '</button>' : '') + '</div>' +
      '<div class="food-plate' + (ui.rolling ? ' is-rolling' : '') + '" aria-live="polite"><span class="food-dish" data-food-dish aria-hidden="true">' + (k ? k.emoji : '🍽️') + '</span><div class="food-say"><b>' + esc(ui.rolling ? '두구두구…' : x ? x.name : '나은이가 기다려요') + '</b><span>' + esc(ui.rolling || !x ? '' : ui.pick ? '오늘은 여기 어때요?' : '지금까지 최고의 집') + '</span></div>' +
      '<img src="./' + 'content/' + 'ads/chibi-naeun-v1.webp" alt="" decoding="async"></div></section>';
  }
  const linkChip = date => { const t = tripOn(trips(), date); return t ? '<button type="button" data-food-link aria-pressed="' + ui.link + '">✈️ ' + esc(tripName(t)) + (ui.link ? '에 함께 남기기' : '과 잇지 않기') + '</button>' : ''; };
  function markup() {
    const list = all(), areas = [...new Set(list.map(x => x.area).filter(Boolean))].slice(0, 12), rows = order(list.filter(x => (!ui.area || x.area === ui.area) && (!ui.onlyTrip || x.trip)), ui.sort);
    const years = new Map(); for (const x of rows) { const y = ui.sort === 'star' ? '' : x.date.slice(0, 4) || '날짜 없음'; if (!years.has(y)) years.set(y, []); years.get(y).push(x); }
    return '<div class="food-top">' + hero(list) +
      '<form class="food-add" data-food-form><h3>다녀온 집 남기기</h3><input type="text" name="line" maxlength="120" autocomplete="off" aria-label="다녀온 맛집 한 줄" placeholder="성수 파스타집, 봉골레 최고">' +
      '<div class="food-row"><span class="food-stars" role="group" aria-label="별점">' + [1, 2, 3, 4, 5].map(n => '<button type="button" data-food-star="' + n + '" class="' + (n <= ui.star ? 'on' : '') + '" aria-label="' + n + '점">★</button>').join('') + '</span><input type="date" name="date" aria-label="다녀온 날" value="' + kst() + '" max="' + kst() + '"></div>' +
      '<div class="food-link" data-food-linkslot>' + linkChip(kst()) + '</div><button type="submit">남기기</button><p role="status">' + esc(ui.note || '가게 이름만 적어도 돼요') + '</p></form></div>' +
      (list.length ? '<div class="food-bar"><div class="food-areas" role="group" aria-label="골라 보기"><button type="button" data-food-area="" aria-pressed="' + (!ui.area && !ui.onlyTrip) + '">전체</button>' + (list.some(x => x.trip) ? '<button type="button" data-food-only aria-pressed="' + ui.onlyTrip + '">✈️ 여행에서</button>' : '') + areas.map(a => '<button type="button" data-food-area="' + esc(a) + '" aria-pressed="' + (ui.area === a) + '">' + esc(a) + '</button>').join('') + '</div><div class="food-areas" role="group" aria-label="정렬"><button type="button" data-food-sort="new" aria-pressed="' + (ui.sort === 'new') + '">최근 순</button><button type="button" data-food-sort="star" aria-pressed="' + (ui.sort === 'star') + '">별점 순</button></div></div>' : '') +
      '<ul class="food-grid">' + ([...years].map(([y, v]) => (y ? '<li class="food-year">' + esc(y) + '</li>' : '') + v.map(card).join('')).join('') || '<li class="food-empty">다녀온 맛집이 여기 모여요</li>') + '</ul>';
  }
  const host = () => document.getElementById('foodMain');
  function draw() { const h = host(); if (h) h.innerHTML = markup(); }
  function roll() {
    const list = all().filter(isBest); if (list.length < 2 || ui.rolling) return;
    const from = list.filter(x => keyOf(x) !== ui.pick), hit = from[Math.floor(Math.random() * from.length)];
    const end = () => { timer = null; ui.rolling = false; ui.pick = keyOf(hit); draw(); host()?.querySelector('[data-food-roll]')?.focus({preventScroll:true}); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
    ui.rolling = true; draw(); let i = 0;
    const step = () => { const dish = host()?.querySelector('[data-food-dish]'); if (dish) dish.textContent = KINDS[i % (KINDS.length - 1)].emoji; timer = ++i < 14 ? setTimeout(step, 60 + i * 9) : setTimeout(end, 160); };
    step();
  }
  function click(event) {
    const b = event.target.closest('button'); if (!b || b.type === 'submit') return; const d = b.dataset;
    if (d.foodStar) { // 적던 글이 지워지지 않게 별만 바꿔요.
      ui.star = Number(d.foodStar) === ui.star ? 0 : Number(d.foodStar);
      return b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', Number(x.dataset.foodStar) <= ui.star));
    }
    if (d.foodLink !== undefined) { ui.link = !ui.link; b.parentElement.innerHTML = linkChip(b.form.date.value); return; }
    if (ui.rolling) return;
    if (d.foodTrip) { showView('travel'); openTravelTripDetail(d.foodTrip); return; }
    if (d.foodRoll !== undefined) return roll();
    if (d.foodArea !== undefined) { ui.area = d.foodArea; ui.onlyTrip = false; } else if (d.foodOnly !== undefined) { ui.onlyTrip = !ui.onlyTrip; ui.area = ''; } else if (d.foodSort) ui.sort = d.foodSort; else return;
    draw();
  }
  function add(line, date = kst()) {
    const x = parse(line), status = host()?.querySelector('[role=status]');
    if (!x) { if (status) status.textContent = '가게 이름을 적어 주세요'; return; }
    const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '', t = ui.link ? tripOn(trips(), day) : null;
    mine.unshift({id:'new-' + ++seq, ...x, rating:ui.star, date:day, trip:t ? {id:t.id, name:tripName(t)} : null});
    const again = all().find(y => keyOf(y) === keyOf(x))?.visits || 1;
    ui.area = ''; ui.onlyTrip = false; ui.link = true; ui.star = 0; ui.pick = null; ui.note = kindById(x.kind).emoji + ' ' + x.name + (again > 1 ? ' ' + again + '번째 방문이에요!' : ' 남겼어요') + (t ? ' · ✈️ ' + tripName(t) : ''); draw(); host()?.querySelector('[name=line]')?.focus({preventScroll:true});
  }
  function enter() {
    const h = host(); if (!h) return;
    if (!h.dataset.bound) { h.dataset.bound = '1'; h.addEventListener('click', click); h.addEventListener('submit', event => { event.preventDefault(); if (!ui.rolling) add(event.target.line.value, event.target.date.value); }); }
    if (!h.dataset.dated) { h.dataset.dated = '1'; h.addEventListener('change', event => { if (event.target.name !== 'date') return; ui.link = true; h.querySelector('[data-food-linkslot]').innerHTML = linkChip(event.target.value); }); }
    if (!timer) { ui.rolling = false; draw(); }
  }
  window.HaniFood = Object.freeze({enter, parse, collect, tripOn, summary, order, add, KINDS});
})();
