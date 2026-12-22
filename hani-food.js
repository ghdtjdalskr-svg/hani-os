(() => {
  'use strict';
  // 맛집 기록장: 여행 탭과 같은 장소 기록(state.travelPlaces)을 같이 써요. 사진만 이름표(photos) 칸이 하나 더 있어요.
  const KINDS = Object.freeze([
    {id:'soup', label:'국밥·찌개', emoji:'🍲', tone:'#ffd9b8', re:/국밥|찌개|탕|설렁|해장|전골/},
    {id:'meat', label:'고기', emoji:'🥩', tone:'#ffc9c4', re:/고기|돼지|닭|오리|갈비|삼겹|한우|곱창|족발|치킨|스테이크|구이/},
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
  // 유나에게 한 말에서 다녀온 맛집만 골라요. 가고 싶은 곳이나 그냥 먹은 음식이면 null.
  const WISH = /가\s*보고\s*싶|가\s*볼|가야지|나중에|예약|가고\s*싶/, AGAIN = /또\s*(?:가고\s*싶|가\s*볼|가야)\S*/g, wishes = text => WISH.test(String(text || "").replace(AGAIN, "")), VISIT = /다녀왔\S*|갔다\s*왔\S*|갔다\s*옴|들렀\S*|방문했\S*|먹고\s*왔\S*|먹었\S*|갔었?어\S*/;
  const PLACE = /맛집|식당|카페|[가-힣]집(?=\s|에서|에|을|,|$)/;
  const isFood = text => PLACE.test(String(text || '')) || kindOf(text).id !== 'etc';
  const STAR = /별\s*(하나|둘|셋|넷|다섯|[1-5])(?:\s*개|(?=\s|[.,!]|$))/;
  const starsIn = text => { const m = String(text || '').match(STAR); return m ? ({하나:1, 둘:2, 셋:3, 넷:4, 다섯:5})[m[1]] || Number(m[1]) : 0; };
  function talk(text) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    if (wishes(s) || !VISIT.test(s)) return null;
    const plain = s.replace(/["“”'‘’]/g, '').replace(/(?:별점|평점)\s*\S*\s*[\d.]+\s*점?|\d+\s*점\s*만점에\s*[\d.]+\s*점?/g, ' ').replace(STAR, ' ');
    const at = plain.match(VISIT); let head = plain.slice(0, at.index), tail = plain.slice(at.index + at[0].length), ate = '';
    head = head.replace(/20\d{2}[.\/-]\d{1,2}[.\/-]\d{1,2}|\d{1,2}월\s*\d{1,2}일(?:에)?|(?:^|\s)(?:오늘|어제|그제|나|우리|점심에|저녁에|아침에|친구랑|가족이랑|혼자)(?=\s)/g, ' ').replace(/\s+/g, ' ').trim();
    const spot = head.match(/^(.+?)에서\s+(.+)$/); if (spot) { head = spot[1]; ate = spot[2].replace(/[을를]$/, ''); }
    else if (/먹었/.test(at[0])) { if (!PLACE.test(head)) return null; }
    head = head.replace(/(?:에서|에|을|를)$/, '').trim();
    if (!isFood(head) && !isFood(s)) return null;
    const x = parse(head.replace(/[,·]/g, ' ')); if (!x || /^(?:(?:여기|거기|저기|이)?\s*(?:맛집|식당|카페)?|밥|점심|저녁)$|(?:할머니|할아버지|친구|부모님|엄마|아빠|이모|삼촌|고모|형|누나|동생|우리|본가|처가)\s*집$/.test(x.name)) return null;
    const note = [ate, tail.replace(/^[\s.,!~ㅋㅎ]+|[\s.,!~ㅋㅎ]+$/g, '').replace(/\s+/g, ' ')].filter(Boolean).join(', ').slice(0, 80);
    return {...x, note, kind:kindOf(head + ' ' + note).id};
  }
  // 유나의 접수 초안을 장소 기록 모양으로 바꿔요. 날짜가 여행 기간이면 그 여행에 이어요.
  function fromDesk(draft) {
    const d = draft.data, e = draft.entities || {}, memo = /^\S+ (?:방문|저장)$/.test(d.reason || '') ? '' : d.reason || '', date = d.expectedDate || '', trip = tripOn(trips(), date);
    return {...toPlace({name:d.destination, area:e.location || '', note:memo, kind:e.type === '카페' ? 'cafe' : kindOf(d.destination).id}, date, Number(d.rating) || 0, trip), tripName:trip ? tripName(trip) : ''};
  }
  function fromTravel() {
    const list = typeof travelPlaceRows === 'function' ? travelPlaceRows() : [];
    return list.filter(x => x.place?.name && ['식당', '카페'].includes(travelArchiveGroup(x.place.type))).map(({place, trip, legacy}) => {
      const guess = kindOf(place.name + ' ' + (place.highlight || ''));
      return {id:place.id, legacy, name:place.name, area:place.location || trip?.destination || '', kind:guess.id === 'etc' && travelArchiveGroup(place.type) === '카페' ? 'cafe' : guess.id, note:place.highlight || place.review || '', menu:place.highlight || '', review:place.review || '', photos:legacy ? [] : place.photos || [], rating:Number(place.rating) || 0, date:place.visitDate || '', trip:trip ? {id:trip.id, name:tripName(trip)} : null};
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
      return {...v[0], rating:rated ? rated.rating : 0, note:v.find(x => x.note)?.note || '', menu:v.find(x => x.menu)?.menu || '', review:v.find(x => x.review)?.review || '', photos:v.flatMap(x => (x.photos || []).map(p => ({id:p.id, place:x.id, date:x.date}))), visits:v.length, log:v.map(x => ({id:x.id, date:x.date, rating:x.rating, legacy:!!x.legacy, trip:x.trip || null})), trip:v.find(x => x.trip)?.trip || null};
    });
  }
  const isBest = x => x.rating >= 4.5;
  const order = (list, sort) => list.slice().sort((a, b) => (sort === 'star' ? b.rating - a.rating || b.visits - a.visits : 0) || String(b.date).localeCompare(String(a.date)));
  function summary(list) {
    const areas = new Map(); for (const x of list) if (x.area) areas.set(x.area, (areas.get(x.area) || 0) + 1);
    const top = [...areas].sort((a, b) => b[1] - a[1])[0];
    return {count:list.length, best:list.filter(isBest).length, area:top && top[1] > 1 ? top[0] : ''};
  }

  const ui = {area:'', onlyTrip:false, link:true, sort:'new', pick:null, rolling:false, note:'', star:0, more:false, files:[], preparing:false};
  const FIELDS = ['line', 'date', 'menu', 'area', 'review'];
  let timer = null;
  const all = () => collect(fromTravel());
  const places = () => state.travelPlaces || [];
  // 새 기록은 여행 탭의 장소 등록과 같은 모양으로 만들어요. 모르는 칸은 비워 둬요.
  // 더 적기: 메뉴 → 대표 메뉴(highlight), 위치 → location, 소감 → 내 후기(review). 여행 탭에 이미 있는 칸이에요.
  const half = value => Math.round(Math.min(5, Math.max(0, Number(value) || 0)) * 2) / 2;
  const toPlace = (x, date, rating, trip, more = {}) => {
    const menu = String(more.menu || '').trim(), where = String(more.area || '').trim(), said = String(more.review || '').trim();
    const review = [menu && x.note, said].filter(Boolean).join(' · ');
    return {type:['cafe', 'cake'].includes(x.kind) ? '카페' : '식당', name:x.name, location:where || x.area, highlight:menu || x.note, visitDate:date, rating:half(rating), tripId:trip ? trip.id : '', ...(review ? {review} : {})};
  };
  // 별을 누를 때마다 5 → 4.5 → 0 순서로 바뀌어요. 다른 별을 누르면 그 별 점수부터.
  const nextStar = (now, n) => now === n ? n - 0.5 : now === n - 0.5 ? 0 : n;
  // 저장에 실패하면 화면과 기록을 바로 전 상태로 되돌려요.
  function write(next, message) {
    const before = state.travelPlaces; state.travelPlaces = next;
    if (commit(message, false)) return true;
    state.travelPlaces = before; renderAll(); return false;
  }
  const kst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const mapUrl = x => 'https://map.naver.com/p/search/' + encodeURIComponent([x.area, x.name].filter(Boolean).join(' '));
  const fill = (n, value) => n <= value ? 'on' : n - 0.5 === value ? 'half' : '';
  const rate = value => { const v = half(value); return v ? '<span class="food-stars" role="img" aria-label="별점 ' + v + '점">' + [1, 2, 3, 4, 5].map(n => '<i class="' + fill(n, v) + '">★</i>').join('') + '<em>' + v + '</em></span>' : ''; };
  const starPick = () => [1, 2, 3, 4, 5].map(n => '<button type="button" data-food-star="' + n + '" class="' + fill(n, ui.star) + '" aria-label="' + n + '점">★</button>').join('') + '<em data-food-score>' + (ui.star ? ui.star + '점' : '') + '</em>';
  const ART = './' + 'content/' + 'worlds/food/';
  const cell = k => { const i = KINDS.indexOf(k); return '--x:' + i % 4 * 100 / 3 + '%;--y:' + Math.floor(i / 4) * 50 + '%'; };
  const pic = k => '<span class="food-ico" aria-hidden="true" style="' + cell(k) + '">' + k.emoji + '</span>';
  const pose = list => ui.rolling || ui.pick ? 'explore' : !list.length ? 'empty' : ui.fresh ? 'photo' : 'bite';
  // 사진: 파일은 로그인한 계정만 여는 Cloud 보관함에, 기록에는 이름표(photos)만 남겨요.
  // 파일 이름에 맛집 번호가 들어 있어서, 이름표를 잃어도 어느 집 사진인지 찾을 수 있어요.
  const MAX_PHOTOS = 4, SIGN_SECONDS = 3600;
  const vault = () => typeof cloudClient !== 'undefined' && cloudClient && typeof cloudUser !== 'undefined' && cloudUser?.id ? {store:cloudClient.storage.from('hani-food-photos'), owner:cloudUser.id} : null;
  const photoPath = (owner, place, id, small) => [owner, place, id + (small ? '-s' : '')].join('/');
  const bothPaths = (owner, place, id) => [photoPath(owner, place, id, true), photoPath(owner, place, id, false)];
  const signed = new Map(), waiting = new Map(), sending = new Set(); let session = 0, lost = [];
  // 로그아웃하면 고르던 사진과 열린 사진을 비워서, 다음 계정에게 보이지 않게 해요.
  function forget() {
    session++; for (const x of [...ui.files, ...[...waiting.values()].flat()]) URL.revokeObjectURL(x.url);
    ui.files = []; ui.note = ''; ui.preparing = false; waiting.clear(); signed.clear(); lost = []; checked = '';
    document.getElementById('foodViewer')?.close(); if (host()?.querySelector('form')) draw();
  }
  // 휴대폰에서 줄여요. 다시 그리는 과정에서 사진 속 위치 정보(GPS)도 빠져요.
  async function shrink(bitmap, side, limit) {
    const r = Math.min(1, side / Math.max(bitmap.width, bitmap.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bitmap.width * r)); c.height = Math.max(1, Math.round(bitmap.height * r));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bitmap, 0, 0, c.width, c.height);
    const make = (type, q) => new Promise(done => c.toBlob(done, type, q));
    for (const q of [0.8, 0.65, 0.5, 0.35]) {
      let blob = await make('image/webp', q); if (blob?.type !== 'image/webp') blob = await make('image/jpeg', q);
      if (blob && blob.size <= limit) return blob;
    }
    throw Error('size');
  }
  async function prepare(file) {
    const bitmap = await createImageBitmap(file, {imageOrientation:'from-image'});
    try { const small = await shrink(bitmap, 480, 80000), big = await shrink(bitmap, 1280, 400000); return {id:crypto.randomUUID(), small, big, url:URL.createObjectURL(small)}; }
    finally { bitmap.close(); }
  }
  const say = text => { ui.note = text; refresh(); };
  // 사진 고르기. placeId가 없으면 지금 적는 새 기록에 붙을 사진이에요.
  async function choose(files, placeId = '') {
    if (ui.preparing || !files.length) return; const mine = session;
    const count = () => placeId ? (places().find(p => p.id === placeId)?.photos || []).length + (waiting.get(placeId) || []).length : ui.files.length;
    const chosen = files.slice(0, Math.max(0, MAX_PHOTOS - count())), over = files.length - chosen.length; let bad = 0;
    if (chosen.length) { ui.preparing = true; say('사진을 작게 줄이는 중이에요…'); }
    for (const file of chosen) try {
      const x = await prepare(file); if (mine !== session) { URL.revokeObjectURL(x.url); return; } if (placeId) waiting.set(placeId, [...(waiting.get(placeId) || []), x]); else ui.files.push(x);
    } catch (_) { bad++; }
    if (mine !== session) return; ui.preparing = false;
    const tip = [bad ? '담지 못한 사진이 ' + bad + '장 있어요' : '', over ? '한 번 방문에 ' + MAX_PHOTOS + '장까지 담아요' : ''].filter(Boolean).join(' · ');
    say(tip || (placeId ? '' : '사진 ' + ui.files.length + '장을 골랐어요'));
    if (placeId) await send(placeId, tip);
  }
  // 두 크기를 모두 올린 다음에만 기록에 이름표를 붙여요. 실패하면 글은 그대로, 사진만 다시 올릴 수 있어요.
  async function send(placeId, tip = '') {
    const v = vault(), queue = waiting.get(placeId); if (!queue?.length || sending.has(placeId)) return;
    if (!v) return say('로그인하면 사진을 올릴 수 있어요');
    sending.add(placeId); say('사진을 올리는 중이에요…'); let done = 0, failed = false;
    try {
      while (queue.length) {
        const x = queue[0];
        for (const small of [true, false]) {
          const blob = small ? x.small : x.big, {error} = await v.store.upload(photoPath(v.owner, placeId, x.id, small), blob, {contentType:blob.type, cacheControl:'31536000', upsert:false});
          if (error && String(error.statusCode || error.status) !== '409') throw error; // 409 = 아까 이미 올라간 파일
        }
        if (vault()?.owner !== v.owner || waiting.get(placeId) !== queue) return;
        if (!places().some(p => p.id === placeId)) { await v.store.remove(bothPaths(v.owner, placeId, x.id)); waiting.delete(placeId); return; }
        const now = new Date().toISOString();
        if (!write(places().map(p => p.id === placeId ? {...p, photos:[...(p.photos || []), {id:x.id, at:now}], updatedAt:now} : p), '사진을 남겼습니다.')) throw Error('save');
        queue.shift(); URL.revokeObjectURL(x.url); done++;
      }
      waiting.delete(placeId);
    } catch (_) { failed = true; }
    finally { sending.delete(placeId); }
    if (waiting.get(placeId) && !failed) return;
    say([tip, failed ? '사진을 못 올렸어요. 글은 저장됐어요. 화면을 닫기 전에 카드에서 다시 올려 주세요' : '📷 사진 ' + done + '장을 남겼어요'].filter(Boolean).join(' · '));
  }
  async function links(paths) {
    const v = vault(), now = Date.now(), need = [...new Set(paths)].filter(p => !(signed.get(p)?.until > now)); if (!v || !need.length) return;
    try {
      const {data, error} = await v.store.createSignedUrls(need, SIGN_SECONDS); if (error) return;
      for (const x of data || []) if (x.signedUrl && !x.error) signed.set(x.path, {url:x.signedUrl, until:now + (SIGN_SECONDS - 120) * 1000});
    } catch (_) {}
  }
  // 카드에는 작은 사진만. 큰 사진은 눌렀을 때만 받아서 Cloud 사용량을 아껴요.
  async function paint() {
    const owner = vault()?.owner, imgs = owner ? [...host().querySelectorAll('img[data-food-thumb]')] : []; if (!imgs.length) return;
    const path = img => owner + '/' + img.dataset.foodThumb + '-s';
    await links(imgs.map(path));
    for (const img of imgs) { const x = signed.get(path(img)); if (x && img.isConnected) { img.onload = () => img.classList.add('is-on'); img.src = x.url; } }
  }
  // 예전 버전 화면이 기록을 저장하면 이름표가 빠질 수 있어요. 파일 이름의 맛집 번호로 찾아서 다시 붙여요.
  let checked = '';
  async function check() {
    const v = vault(); if (!v || checked === v.owner) return; checked = v.owner; const mine = session, found = [];
    try {
      const {data} = await v.store.list(v.owner, {limit:1000}), bare = new Set(places().filter(p => !p.photos?.length).map(p => p.id));
      for (const {name:place} of (data || []).filter(x => bare.has(x.name))) {
        const names = new Map(((await v.store.list(v.owner + '/' + place, {limit:50})).data || []).map(x => [x.name, x.created_at || '']));
        for (const [id, at] of names) if (/^[0-9a-f-]{36}$/.test(id) && names.has(id + '-s')) found.push({place, id, at});
      }
    } catch (_) { return; }
    if (mine === session && found.length) { lost = found.filter(x => !waiting.has(x.place)); refresh(); }
  }
  function bringBack() {
    const now = new Date().toISOString(), back = lost.filter(x => places().some(p => p.id === x.place && !p.photos?.length));
    const next = places().map(p => { const mine = back.filter(x => x.place === p.id); return mine.length ? {...p, photos:mine.map(({id, at}) => ({id, at})), updatedAt:now} : p; });
    if (back.length && !write(next, '사진을 되찾았습니다.')) return;
    lost = []; say('📷 사진 ' + back.length + '장을 되찾았어요');
  }
  let view = null;
  function viewer() {
    let d = document.getElementById('foodViewer');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'foodViewer'; d.setAttribute('aria-label', '맛집 사진'); host().after(d);
      d.onclick = event => {
        const act = event.target.closest('button')?.dataset.foodPhoto; if (event.target === d || act === 'close') return d.close();
        if (act === 'prev' || act === 'next') { view.i = (view.i + (act === 'next' ? 1 : view.list.length - 1)) % view.list.length; show(); }
        if (act === 'erase') { const x = view.list[view.i]; d.close(); erase(x); }
      };
      d.onclose = () => { d.innerHTML = ''; view = null; };
    }
    return d;
  }
  async function show() {
    const d = viewer(), now = view, x = now.list[now.i], many = now.list.length > 1, owner = vault()?.owner;
    d.innerHTML = '<div class="food-view"><div class="food-view-pic"><p role="status">사진을 여는 중이에요…</p></div><div class="food-view-bar"><b>' + esc(now.name) + '</b><span>' + esc([x.date?.replaceAll('-', '.'), many ? now.i + 1 + ' / ' + now.list.length : ''].filter(Boolean).join(' · ')) + '</span></div><div class="food-view-act">' + (many ? '<button type="button" data-food-photo="prev">이전</button><button type="button" data-food-photo="next">다음</button>' : '') + '<button type="button" data-food-photo="erase">지우기</button><button type="button" data-food-photo="close">닫기</button></div></div>';
    if (!d.open) d.showModal();
    const path = owner && photoPath(owner, x.place, x.id, false); if (path) await links([path]);
    if (view !== now || now.list[now.i] !== x) return;
    const box = d.querySelector('.food-view-pic'), fail = () => { box.innerHTML = '<p role="status">' + (owner ? '사진을 열지 못했어요. 잠시 뒤 다시 눌러 주세요' : '로그인하면 사진을 볼 수 있어요') + '</p>'; }, link = path && signed.get(path); if (!link) return fail();
    const img = new Image(); img.alt = now.name + ' 사진'; img.onload = () => { if (view === now && now.list[now.i] === x) box.replaceChildren(img); }; img.onerror = () => { signed.delete(path); if (view === now && now.list[now.i] === x) fail(); }; img.src = link.url;
  }
  // 기록의 이름표를 먼저 지우고, 저장된 뒤에만 파일을 지워요.
  async function erase(x) {
    const p = places().find(y => y.id === x.place), v = vault(); if (!p) return; if (!v) return say('로그인하면 사진을 지울 수 있어요');
    if (!await confirmRecordDelete(p, '맛집 사진 1장', '지금 보던 사진 1장만 지워요. 되돌릴 수 없어요. 맛집 기록은 그대로 남아요.')) return;
    if (vault()?.owner !== v.owner) return;
    const next = places().map(y => { if (y.id !== x.place) return y; const {photos = [], ...rest} = y, left = photos.filter(z => z.id !== x.id); return {...rest, ...(left.length ? {photos:left} : {}), updatedAt:new Date().toISOString()}; });
    if (!write(next, '사진을 지웠습니다.')) return;
    await sweep(v, x.place, [x]); say('사진 1장을 지웠어요');
  }
  // 파일 지우기가 실패해도 비공개로 남을 뿐이라 기록에는 영향이 없어요.
  async function sweep(v, place, list) { if (v && list?.length) try { await v.store.remove(list.flatMap(x => bothPaths(v.owner, place, x.id))); } catch (_) {} }
  const fileInput = (id, label) => '<input type="file" accept="image/*" multiple data-food-files="' + esc(id) + '" aria-label="' + esc(label) + '">';
  function photoTools(x) {
    const mine = x.log.filter(v => !v.legacy).map(v => v.id); if (!mine.length || !vault()) return ''; // 여러 번 간 집은 못 올린 방문부터, 아니면 가장 최근 방문에 담아요.
    const id = mine.find(v => waiting.has(v)) || mine[0], left = waiting.get(id)?.length || 0, own = x.photos.filter(p => p.place === id).length;
    if (sending.has(id)) return '<span class="food-snap is-busy">📷 올리는 중…</span>';
    if (left) return '<button type="button" class="food-snap" data-food-retry="' + esc(id) + '">📷 ' + left + '장 다시 올리기</button>';
    return own < MAX_PHOTOS ? '<label class="food-snap">📷 사진 추가' + fileInput(id, x.name + ' 사진 더하기') + '</label>' : '';
  }
  function shot(x, k) {
    const p = x.photos[0]; if (!p) return '<div class="food-art" aria-hidden="true">' + pic(k) + '</div>';
    return '<button type="button" class="food-art food-shot" data-food-view="' + esc(keyOf(x)) + '" aria-label="' + esc(x.name) + ' 사진 ' + x.photos.length + '장 보기">' + pic(k) + '<img data-food-thumb="' + esc(p.place + '/' + p.id) + '" alt="" loading="lazy" decoding="async">' + (x.photos.length > 1 ? '<b>📷 ' + x.photos.length + '</b>' : '') + '</button>';
  }
  const formPhotos = () => !vault() ? '<p class="food-pics-off">📷 사진은 로그인하면 담을 수 있어요</p>' : '<div class="food-pics">' + ui.files.map((x, i) => '<button type="button" data-food-unpick="' + i + '" aria-label="고른 사진 ' + (i + 1) + ' 빼기"><img src="' + x.url + '" alt=""><i aria-hidden="true">×</i></button>').join('') + (ui.files.length < MAX_PHOTOS ? '<label class="food-snap">📷 ' + (ui.files.length ? '더 담기' : '사진 담기') + fileInput('', '사진 담기') + '</label>' : '') + '</div>';
  function card(x) {
    const k = kindById(x.kind), best = isBest(x);
    const trip = x.trip ? '<button type="button" class="food-trip" data-food-trip="' + esc(x.trip.id) + '" aria-label="' + esc(x.trip.name) + ' 여행 기록 보기">✈️ ' + esc(x.trip.name) + '</button>' : '';
    const log = '<details class="food-log"><summary>고치기' + (x.visits > 1 ? ' · 기록 ' + x.visits : '') + '</summary>' + x.log.map(v => '<div><span>' + esc(v.date ? v.date.replaceAll('-', '.') : '날짜 없음') + (v.rating ? ' ★' + v.rating : '') + '</span>' + (v.legacy ? '<button type="button" data-food-trip="' + esc(v.trip?.id) + '">여행에서 고치기</button>' : '<button type="button" data-food-edit="' + esc(v.id) + '">고치기</button><button type="button" data-food-del="' + esc(v.id) + '">지우기</button>') + '</div>').join('') + '</details>';
    return '<li class="food-card' + (best ? ' is-best' : '') + '" style="--tone:' + k.tone + '">' + shot(x, k) + (best ? '<b class="food-best">또 갈 집</b>' : '') + (x.visits > 1 ? '<b class="food-visits">' + x.visits + '번 방문</b>' : '') +
      '<div class="food-body"><small>' + esc([x.area, k.label].filter(Boolean).join(' · ')) + '</small><h4>' + esc(x.name) + '</h4>' + (x.menu ? '<p class="food-menu">🍴 ' + esc(x.menu) + '</p>' : '') + (x.review ? '<p class="food-review">' + esc(x.review) + '</p>' : !x.menu && x.note ? '<p>' + esc(x.note) + '</p>' : '') + rate(x.rating) + trip +
      '<div class="food-foot"><time>' + esc(x.date ? x.date.replaceAll('-', '.') : '') + '</time><a href="' + esc(mapUrl(x)) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(x.name) + ' 네이버 지도에서 찾기">지도</a></div>' + photoTools(x) + log + '</div></li>';
  }
  function hero(list) {
    const s = summary(list), best = order(list, 'star').find(isBest), x = ui.pick ? list.find(y => keyOf(y) === ui.pick) : list.find(y => keyOf(y) === ui.fresh) || best, k = x && kindById(x.kind), can = list.filter(isBest).length > 1;
    const top = order(list, 'star').filter(y => y.rating > 0).slice(0, 3);
    return '<section class="food-pick" aria-label="맛집 기록 요약"><div class="food-pick-copy"><h3>' + (s.count ? '맛집 ' + s.count + '곳 정복' : '첫 맛집을 남겨요') + '</h3><div class="food-sum">' + (s.best ? '<span>⭐ 또 갈 집 ' + s.best + '</span>' : '') + (s.area ? '<span>📍 ' + esc(s.area) + ' 단골</span>' : '') + '</div>' + (top.length > 1 ? '<ol class="food-rank">' + top.map((y, i) => '<li><b>' + (i + 1) + '</b>' + pic(kindById(y.kind)) + ' ' + esc(y.name) + '</li>').join('') + '</ol>' : '') +
      (can ? '<button type="button" class="food-roll" data-food-roll' + (ui.rolling ? ' disabled' : '') + '>' + (ui.rolling ? '고르는 중…' : '또 갈 집 뽑기') + '</button>' : '') + '</div>' +
      '<div class="food-plate' + (ui.rolling ? ' is-rolling' : '') + '" aria-live="polite"><span class="food-dish" data-food-dish>' + pic(k || kindById('etc')) + '</span><div class="food-say"><b>' + esc(ui.rolling ? '두구두구…' : x ? x.name : '유나가 기다려요') + '</b><span>' + esc(ui.rolling || !x ? '' : ui.pick ? '오늘은 여기 어때요?' : ui.fresh ? '방금 남긴 집' : '지금까지 최고의 집') + '</span></div>' +
      '<img src="' + ART + 'yuna-' + pose(list) + '-v1.webp" alt="" decoding="async"></div></section>';
  }
  const linkChip = date => { const t = tripOn(trips(), date); return t ? '<button type="button" data-food-link aria-pressed="' + ui.link + '">✈️ ' + esc(tripName(t)) + (ui.link ? '에 함께 남기기' : '과 잇지 않기') + '</button>' : ''; };
  function markup() {
    const list = all(), areas = [...new Set(list.map(x => x.area).filter(Boolean))].slice(0, 12), rows = order(list.filter(x => (!ui.area || x.area === ui.area) && (!ui.onlyTrip || x.trip)), ui.sort);
    const years = new Map(); for (const x of rows) { const y = ui.sort === 'star' ? '' : x.date.slice(0, 4) || '날짜 없음'; if (!years.has(y)) years.set(y, []); years.get(y).push(x); }
    return (lost.length ? '<button type="button" class="food-lost" data-food-back>📷 보관함에 남아 있는 사진 ' + lost.length + '장을 카드에 다시 붙일까요?</button>' : '') + '<div class="food-top">' + hero(list) +
      '<form class="food-add" data-food-form><h3>다녀온 집 남기기</h3><input type="text" name="line" maxlength="120" autocomplete="off" aria-label="다녀온 맛집 한 줄" placeholder="성수 파스타집, 봉골레 최고">' +
      '<div class="food-row"><span class="food-stars" role="group" aria-label="별점, 한 번 더 누르면 반 개">' + starPick() + '</span><input type="date" name="date" aria-label="다녀온 날" value="' + kst() + '" max="' + kst() + '"></div>' +
      formPhotos() +
      '<details class="food-more"' + (ui.more ? ' open' : '') + '><summary>메뉴 · 위치 · 소감 더 적기</summary><label>먹은 메뉴<input type="text" name="menu" maxlength="80" autocomplete="off" placeholder="봉골레, 감자튀김"></label><label>위치<input type="text" name="area" maxlength="60" autocomplete="off" placeholder="서울 성수동 · 역 앞 골목"></label><label>소감<textarea name="review" maxlength="500" rows="3" placeholder="맛, 분위기, 같이 간 사람, 다음에 시킬 메뉴"></textarea></label></details>' +
      '<div class="food-link" data-food-linkslot>' + linkChip(kst()) + '</div><button type="submit">남기기</button><p role="status">' + esc(ui.note || '가게 이름만 적어도 돼요') + '</p></form></div>' +
      (list.length ? '<div class="food-bar"><div class="food-areas" role="group" aria-label="골라 보기"><button type="button" data-food-area="" aria-pressed="' + (!ui.area && !ui.onlyTrip) + '">전체</button>' + (list.some(x => x.trip) ? '<button type="button" data-food-only aria-pressed="' + ui.onlyTrip + '">✈️ 여행에서</button>' : '') + areas.map(a => '<button type="button" data-food-area="' + esc(a) + '" aria-pressed="' + (ui.area === a) + '">' + esc(a) + '</button>').join('') + '</div><div class="food-areas" role="group" aria-label="정렬"><button type="button" data-food-sort="new" aria-pressed="' + (ui.sort === 'new') + '">최근 순</button><button type="button" data-food-sort="star" aria-pressed="' + (ui.sort === 'star') + '">별점 순</button></div></div>' : '') +
      '<ul class="food-grid">' + ([...years].map(([y, v]) => (y ? '<li class="food-year">' + esc(y) + '</li>' : '') + v.map(card).join('')).join('') || '<li class="food-empty">다녀온 맛집이 여기 모여요</li>') + '</ul>';
  }
  const host = () => document.getElementById('foodMain');
  function draw() { const h = host(); if (h) { h.innerHTML = markup(); paint(); } }
  // 다른 곳에서 기록이 바뀌어 다시 그릴 때, 적던 글과 날짜는 지키기.
  function refresh() {
    const h = host(), form = h?.querySelector('form'); if (!form || ui.rolling || !h.closest('.view')?.classList.contains('active')) return;
    const kept = FIELDS.map(k => form[k].value), focus = FIELDS.find(k => document.activeElement === form[k]); ui.more = form.querySelector('.food-more').open; draw();
    const next = h.querySelector('form'); FIELDS.forEach((k, i) => { next[k].value = kept[i]; }); h.querySelector('[data-food-linkslot]').innerHTML = linkChip(kept[1]); if (focus) next[focus].focus({preventScroll:true});
  }
  // 지우기도 여행 탭과 같은 순서: 확인 → 전체 백업 → 삭제 → 실패하면 되돌리기.
  async function remove(id) {
    const p = places().find(x => x.id === id); if (!p || !await confirmRecordDelete(p, '맛집 기록', (p.photos?.length ? '지우기 전에 기록을 백업해요.' : '삭제 전 전체 백업을 생성합니다.') + (p.photos?.length ? ' 사진 ' + p.photos.length + '장도 같이 지워지고, 사진은 되돌릴 수 없어요.' : ''))) return;
    const backup = exportData({suffix:'before_delete_travel_place', silent:true}); if (backup !== true && !await backup) return;
    if (write(places().filter(x => x.id !== id), '맛집 기록을 삭제했습니다.')) { ui.pick = null; ui.fresh = null; ui.note = '「' + p.name + '」 기록을 지웠어요'; waiting.delete(id); draw(); await sweep(vault(), id, p.photos); }
  }
  function roll() {
    const list = all().filter(isBest); if (list.length < 2 || ui.rolling) return;
    const from = list.filter(x => keyOf(x) !== ui.pick), hit = from[Math.floor(Math.random() * from.length)];
    const end = () => { timer = null; ui.rolling = false; ui.pick = keyOf(hit); draw(); host()?.querySelector('[data-food-roll]')?.focus({preventScroll:true}); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
    ui.rolling = true; draw(); let i = 0;
    const step = () => { const dish = host()?.querySelector('[data-food-dish]'); if (dish) dish.innerHTML = pic(KINDS[i % (KINDS.length - 1)]); timer = ++i < 14 ? setTimeout(step, 60 + i * 9) : setTimeout(end, 160); };
    step();
  }
  function click(event) {
    const b = event.target.closest('button'); if (!b || b.type === 'submit') return; const d = b.dataset;
    if (d.foodStar) { // 적던 글이 지워지지 않게 별만 바꿔요.
      ui.star = nextStar(ui.star, Number(d.foodStar)); ui.more = !!b.form?.querySelector('.food-more')?.open;
      b.parentElement.querySelectorAll('button').forEach(x => { const n = Number(x.dataset.foodStar); x.className = fill(n, ui.star); });
      const score = b.parentElement.querySelector('[data-food-score]'); if (score) score.textContent = ui.star ? ui.star + '점' : '';
      return;
    }
    if (d.foodLink !== undefined) { ui.link = !ui.link; b.parentElement.innerHTML = linkChip(b.form.date.value); return; }
    if (ui.rolling) return;
    if (d.foodUnpick !== undefined) { const [x] = ui.files.splice(Number(d.foodUnpick), 1); if (x) URL.revokeObjectURL(x.url); return say(ui.files.length ? '사진 ' + ui.files.length + '장을 골랐어요' : ''); }
    if (d.foodBack !== undefined) return bringBack();
    if (d.foodRetry) { send(d.foodRetry); return; }
    if (d.foodView) { const x = all().find(y => keyOf(y) === d.foodView); if (x?.photos.length) { view = {list:x.photos, i:0, name:x.name}; show(); } return; }
    if (d.foodEdit) { const p = places().find(x => x.id === d.foodEdit); if (p) openTravelPlaceModal(p); return; }
    if (d.foodDel) { remove(d.foodDel); return; }
    if (d.foodTrip) { showView('travel'); openTravelTripDetail(d.foodTrip); return; }
    if (d.foodRoll !== undefined) return roll();
    if (d.foodArea !== undefined) { ui.area = d.foodArea; ui.onlyTrip = false; } else if (d.foodOnly !== undefined) { ui.onlyTrip = !ui.onlyTrip; ui.area = ''; } else if (d.foodSort) ui.sort = d.foodSort; else return;
    draw();
  }
  function add(line, date = kst(), more = {}) {
    const x = parse(line), status = host()?.querySelector('[role=status]');
    if (!x) { if (status) status.textContent = '가게 이름을 적어 주세요'; return; }
    const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '', t = ui.link ? tripOn(trips(), day) : null, row = toPlace(x, day, ui.star, t, more), made = normalizeTravelPlace(row);
    if (!write([...places(), made], '맛집을 남겼습니다.')) return;
    const shots = ui.files; ui.files = []; if (shots.length) waiting.set(made.id, shots);
    const again = all().find(y => keyOf(y) === keyOf({name:row.name, area:row.location}))?.visits || 1;
    ui.area = ''; ui.onlyTrip = false; ui.link = true; ui.star = 0; ui.pick = null; ui.more = false; x.area = row.location; ui.fresh = keyOf(x); ui.note = kindById(x.kind).emoji + ' ' + x.name + (again > 1 ? ' ' + again + '번째 방문이에요!' : ' 남겼어요') + (t ? ' · ✈️ ' + tripName(t) : ''); draw(); host()?.querySelector('[name=line]')?.focus({preventScroll:true});
    if (shots.length) send(made.id, ui.note);
  }
  function enter() {
    const h = host(); if (!h) return;
    if (!h.dataset.art) { h.dataset.art = '1'; const sheet = new Image(); sheet.onload = () => { h.style.setProperty('--food-sheet', 'url("' + sheet.src + '")'); h.classList.add('has-art'); }; sheet.src = ART + 'foods-v1.webp'; }
    if (!h.dataset.bound) { h.dataset.bound = '1'; h.addEventListener('click', click); h.addEventListener('submit', event => { event.preventDefault(); const f = event.target; if (!ui.rolling && !ui.preparing) add(f.line.value, f.date.value, {menu:f.menu.value, area:f.area.value, review:f.review.value}); }); }
    if (!h.dataset.dated) { h.dataset.dated = '1'; h.addEventListener('change', event => { if (event.target.dataset.foodFiles !== undefined) { choose([...event.target.files], event.target.dataset.foodFiles); return; } if (event.target.name !== 'date') return; ui.link = true; h.querySelector('[data-food-linkslot]').innerHTML = linkChip(event.target.value); }); }
    if (!timer) { ui.rolling = false; draw(); } check();
  }
  window.HaniFood = Object.freeze({enter, refresh, forget, parse, talk, isFood, starsIn, wish:wishes, fromDesk, toPlace, nextStar, half, collect, tripOn, summary, order, add, KINDS});
})();
