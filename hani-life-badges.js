/* S10 갓생 칭호 배지 (12/5): read-only projection of records the app already keeps.
   No persistence, timers, observers or fetches. One persistent shelf; taps only change which badge the detail shows. */
(() => {
  'use strict';
  // Copy: 세린 연구원님 (artifacts/life-badges/badges.json). Thresholds: 서윤.
  const CATALOG = Object.freeze({families:Object.freeze([Object.freeze({id:"walk",owner:"naeun",label:"걷기",unit:"일",cheer:"회장님, 가벼운 산책부터 같이 시작해 봐요!",tiers:Object.freeze([Object.freeze({need:1,emoji:"👟",title:"기분 좋은 첫걸음",line:"회장님, 멋진 출발을 진심으로 축하해요!"}),Object.freeze({need:10,emoji:"🌿",title:"꾸준한 산책러",line:"회장님, 벌써 발걸음이 습관이 되셨어요!"}),Object.freeze({need:30,emoji:"🏃",title:"지치지 않는 러너",line:"회장님, 매일 쌓인 꾸준함이 정말 대단해요!"}),Object.freeze({need:100,emoji:"🔥",title:"성실한 걸음 장인",line:"회장님, 이 성실함은 아무도 못 따라와요!"}),Object.freeze({need:365,emoji:"👑",title:"전설의 산책 제왕",line:"회장님, 묵묵히 걸어온 시간이 빛나고 있어요!"})])}),Object.freeze({id:"books",owner:"minji",label:"독서",unit:"권",cheer:"회장님, 오늘은 어떤 책과 만나 보실래요?",tiers:Object.freeze([Object.freeze({need:1,emoji:"📖",title:"책장 넘긴 날",line:"회장님, 첫 페이지의 설렘이 느껴져요!"}),Object.freeze({need:5,emoji:"🔖",title:"이야기 수집가",line:"회장님, 책 속 세계가 점점 넓어지네요!"}),Object.freeze({need:10,emoji:"📚",title:"열정적인 독서가",line:"회장님, 쌓여 가는 문장들이 정말 멋져요!"}),Object.freeze({need:30,emoji:"🦉",title:"지혜의 밤부엉이",line:"회장님, 반짝이는 영감이 가득 채워졌어요!"}),Object.freeze({need:50,emoji:"🏰",title:"걸어 다니는 서재",line:"회장님, 머릿속에 근사한 도서관이 생겼어요!"})])}),Object.freeze({id:"critic",owner:"minji",label:"평론",unit:"권",cheer:"회장님, 가슴 뛰는 인생 책을 기다릴게요!",tiers:Object.freeze([Object.freeze({need:1,emoji:"🧐",title:"인생 책 발견자",line:"회장님, 보석 같은 명작을 찾아내셨네요!"}),Object.freeze({need:5,emoji:"📝",title:"날카로운 감식안",line:"회장님, 명작을 고르는 안목이 남다르세요!"}),Object.freeze({need:15,emoji:"💎",title:"명작 보석 감별사",line:"회장님, 별빛처럼 찬란한 서가가 완성됐어요!"})])}),Object.freeze({id:"movies",owner:"minji",label:"시청",unit:"편",cheer:"회장님, 끌리는 작품부터 감상해 볼까요?",tiers:Object.freeze([Object.freeze({need:1,emoji:"🎫",title:"첫 상영회 입장",line:"회장님, 감동적인 첫 감상 어떠셨나요?"}),Object.freeze({need:10,emoji:"🍿",title:"팝콘 정주행러",line:"회장님, 여운이 길게 남는 시간이에요!"}),Object.freeze({need:30,emoji:"🎬",title:"시네마 마니아",line:"회장님, 취향이 담긴 필모그래피가 멋져요!"}),Object.freeze({need:100,emoji:"🌟",title:"전설의 명예 관객",line:"회장님, 스크린 속 수많은 이야기가 빛나요!"})])}),Object.freeze({id:"quiz",owner:"hina",label:"공부",unit:"개",cheer:"회장님, 새 문제지 준비해 뒀어용!",tiers:Object.freeze([Object.freeze({need:1,emoji:"🌱",title:"오늘의 모범생",line:"회장님, 첫 문제 완주를 축하해용!"}),Object.freeze({need:10,emoji:"💡",title:"반짝이는 우등생",line:"회장님, 머리가 반짝반짝 빛나고 있어용!"}),Object.freeze({need:30,emoji:"🎓",title:"척척박사 장학생",line:"회장님, 지식이 차곡차곡 쌓이고 있어용!"}),Object.freeze({need:100,emoji:"🚀",title:"우주 최강 퀴즈왕",line:"회장님, 이제 못 푸는 문제가 없어용!"})])}),Object.freeze({id:"campus",owner:"hina",label:"대학",unit:"학기",cheer:"회장님, 평점 좋은 학기마다 배지 드려용!",tiers:Object.freeze([Object.freeze({need:1,emoji:"🌸",title:"화려한 대학생활의 서막",line:"회장님, 첫 학기부터 반짝반짝 빛나용!"}),Object.freeze({need:2,emoji:"📜",title:"두 학기 연속 우등생",line:"회장님, 우등 행진이 계속되고 있어용!"}),Object.freeze({need:4,emoji:"🏛️",title:"캠퍼스의 빛나는 별",line:"회장님, 캠퍼스가 회장님 얘기뿐이에용!"}),Object.freeze({need:8,emoji:"👑",title:"전설의 우등 졸업생",line:"회장님, 학사모가 정말 잘 어울려용!"})])}),Object.freeze({id:"tasks",owner:"gaeun",label:"할 일",unit:"개",cheer:"회장님, 작은 할 일부터 함께 정리해 볼까요?",tiers:Object.freeze([Object.freeze({need:10,emoji:"✅",title:"차근차근 해결사",line:"회장님, 차분한 실행력이 돋보입니다."}),Object.freeze({need:50,emoji:"📋",title:"믿음직한 실행가",line:"회장님, 계획대로 척척 완수하셨습니다."}),Object.freeze({need:100,emoji:"⚡",title:"막힘없는 추진력",line:"회장님, 놀라운 집중력과 성과입니다."}),Object.freeze({need:300,emoji:"🎯",title:"목표 완수의 신",line:"회장님, 빈틈없는 완벽한 업적이십니다."})])})]),clean:Object.freeze({owner:"gaeun",emoji:"✨",title:"밀린 일 제로",on:"회장님, 밀린 일 없이 개운한 하루입니다.",off:"회장님, 밀린 일정부터 가볍게 비워 볼까요?"})});
  const ART = Object.freeze({walk:'worlds/exercise/naeun-hike-v1', books:'worlds/reading/minji-read-v2', critic:'ads/chibi-minji-v1', movies:'worlds/movie/haru-usher-v1', quiz:'ads/chibi-hina-v1', campus:'ads/chibi-yoonseul-v1', tasks:'ads/chibi-yuna-v1'});
  const RANKS = Object.freeze({walk:'MRREL', books:'MRREL', critic:'MRE', movies:'MREL', quiz:'MREL', campus:'RREL', tasks:'MREL'});
  const GRADE = Object.freeze({M:['moment', 'MOMENT', 2], R:['rare', 'RARE', 3], E:['epic', 'EPIC', 4], L:['legendary', 'LEGENDARY', 5]});
  const gradeOf = (id, index) => GRADE[RANKS[id]?.[index]] || GRADE.M;
  const NAMES = Object.freeze({naeun:'나은', minji:'민지', hina:'히나', gaeun:'가은'});
  const rows = value => Array.isArray(value) ? value : [];
  const kstDay = now => new Date(Number(now) + 32400000).toISOString().slice(0, 10);

  // 대학교 탭과 같은 학기 평점(성적 적힌 과목만, 학점 가중)이 4.0 이상인 학기.
  function honorSemester(sem) {
    const graded = rows(sem && sem.courses).filter(c => c && c.gradePoint !== null && c.gradePoint !== '' && Number.isFinite(Number(c.gradePoint)) && Number(c.credits) > 0);
    const credits = graded.reduce((sum, c) => sum + Number(c.credits), 0);
    return credits > 0 && graded.reduce((sum, c) => sum + Number(c.gradePoint) * Number(c.credits), 0) / credits >= 4;
  }

  // Counts from existing records only. Steps are summed per day, so a day split into several rows still counts once.
  function counts(input, now = Date.now()) {
    const state = input && typeof input === 'object' ? input : {};
    const steps = new Map();
    for (const row of rows(state.exercise)) {
      if (!row || typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) continue;
      const value = Number(row.steps);
      if (!Number.isFinite(value) || value <= 0) continue;
      steps.set(row.date, (steps.get(row.date) || 0) + value);
    }
    const read = rows(state.books).filter(book => book && book.status === 'read');
    const tasks = rows(state.tasks).filter(task => task && typeof task === 'object');
    const today = kstDay(now);
    const overdue = tasks.filter(task => task.done !== true && typeof task.due === 'string' && /^\d{4}-\d{2}-\d{2}/.test(task.due) && task.due.slice(0, 10) < today).length;
    return {
      walk: [...steps.values()].filter(value => value >= 10000).length,
      books: read.length,
      critic: read.filter(book => Number(book.rating) >= 4.5).length,
      movies: rows(state.movies).filter(movie => movie && movie.status === 'watched').length,
      quiz: rows(state.learningQuizzes).filter(quiz => quiz && quiz.status === 'completed').length,
      tasks: tasks.filter(task => task.done === true).length,
      campus: rows(state.campusSemesters).filter(honorSemester).length,
      overdue,
      clean: tasks.length > 0 && overdue === 0
    };
  }

  function project(input, now = Date.now()) {
    const c = counts(input, now);
    const families = CATALOG.families.map(family => {
      const count = c[family.id], earned = family.tiers.filter(tier => count >= tier.need).length;
      const next = family.tiers[earned] || null;
      return {id:family.id, owner:family.owner, label:family.label, unit:family.unit, cheer:family.cheer, tiers:family.tiers,
        count, earned, top:earned ? family.tiers[earned - 1] : null, next, left:next ? next.need - count : 0};
    });
    const max = families.reduce((sum, family) => sum + family.tiers.length, 0) + 1;
    const total = families.reduce((sum, family) => sum + family.earned, 0) + (c.clean ? 1 : 0);
    return {families, clean:{...CATALOG.clean, earned:c.clean, overdue:c.overdue}, total, max};
  }

  // What one badge says when tapped.
  function detail(view, key) {
    if (key === 'clean') {
      const clean = view.clean;
      return {owner:clean.owner, emoji:clean.emoji, title:clean.title, earned:clean.earned, line:clean.earned ? clean.on : clean.off,
        note:clean.earned ? '오늘 마감 지난 할 일 0개' : '마감 지난 할 일 ' + clean.overdue + '개'};
    }
    const [id, index] = String(key).split(':'), family = view.families.find(item => item.id === id), tier = family?.tiers[Number(index)];
    if (!tier) return null;
    const earned = family.count >= tier.need;
    let note;
    if (earned) note = family.next ? `지금 ${family.count}${family.unit} · 다음 「${family.next.title}」까지 ${family.left}${family.unit} 남았어요` : `지금 ${family.count}${family.unit} · ${family.label} 최고 칭호예요!`;
    else note = `지금 ${family.count}${family.unit} · 「${tier.title}」까지 ${tier.need - family.count}${family.unit} 남았어요`;
    return {owner:family.owner, emoji:tier.emoji, title:tier.title, earned, line:earned ? tier.line : family.earned ? `회장님, 「${tier.title}」 배지가 기다리고 있어요!` : family.cheer, note};
  }

  // Hard badges (EPIC, LEGENDARY) also stand in the milestone collection as derived, never saved, records.
  const PROMOTE = Object.freeze({walk:['HEALTH', 'exercise'], books:['LIFE', 'reading'], critic:['LIFE', 'reading'], movies:['LIFE', 'movie'], quiz:['STUDY', 'study'], campus:['STUDY', 'university'], tasks:['PROJECT', 'tasks']});
  const dayOf = value => { const s = String(value || ''); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; const at = Date.parse(s); return Number.isFinite(at) ? kstDay(at) : ''; };
  function dates(input, id) {
    const s = input && typeof input === 'object' ? input : {}, read = rows(s.books).filter(b => b && b.status === 'read');
    if (id === 'walk') { const m = new Map(); for (const r of rows(s.exercise)) if (r && Number(r.steps) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(r.date)) m.set(r.date, (m.get(r.date) || 0) + Number(r.steps)); return [...m].filter(x => x[1] >= 10000).map(x => x[0]); }
    if (id === 'books') return read.map(b => dayOf(b.readDate || b.completedDate));
    if (id === 'critic') return read.filter(b => Number(b.rating) >= 4.5).map(b => dayOf(b.readDate || b.completedDate));
    if (id === 'movies') return rows(s.movies).filter(m => m && m.status === 'watched').map(m => dayOf(m.watchedDate));
    if (id === 'quiz') return rows(s.learningQuizzes).filter(q => q && q.status === 'completed').map(q => dayOf(q.completedAt));
    return [];
  }
  // The day the title was reached; blank when any counted record has no date, because guessing is worse.
  const reachedOn = (list, need) => list.length >= need && list.every(Boolean) ? list.slice().sort()[need - 1] : '';
  function milestones(input, now = Date.now()) {
    return project(input, now).families.flatMap(family => {
      const list = dates(input, family.id), [category, view] = PROMOTE[family.id] || ['OTHER', 'milestones'];
      return family.tiers.map((tier, index) => ({tier, index, key:gradeOf(family.id, index)[1]})).filter(x => family.count >= x.tier.need && (x.key === 'EPIC' || x.key === 'LEGENDARY')).map(({tier, index, key}) => {
        const date = reachedOn(list, tier.need);
        return {id:'badge_' + family.id + '_' + index, date, createdAt:date, title:tier.title, category, importance:key === 'LEGENDARY' ? 'HISTORIC' : 'MAJOR', grade:key, summary:tier.line, source:'badge',
          badge:{family:family.id, emoji:tier.emoji, art:ART[family.id], owner:family.owner, view, label:family.label, need:tier.need + family.unit, now:family.count + family.unit, next:family.tiers[index + 1]?.title || ''}};
      });
    });
  }

  let built = null, lastView = null, selected = null;
  function build(root) {
    const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text) el.textContent = text; return el; };
    const head = make('div', 'lb-head'), score = make('span', 'lb-score'); head.append(make('h3', '', '🏅 갓생 칭호 배지'), score);
    const cards = make('div', 'lb-cards'), lock = make('div', 'lb-lock'), lockChips = make('div', 'lb-chips'); lock.append(make('b', '', '다음에 딸 배지'), lockChips);
    const buttons = new Map(), faces = new Map();
    const makeButton = (key, emoji) => { const button = make('button', 'lb-badge', emoji); button.type = 'button'; button.dataset.badge = key; buttons.set(key, button); return button; };
    for (const family of CATALOG.families) {
      const card = make('article', 'lb-card'), art = make('img', 'lb-art'), big = make('span', 'lb-big'), title = make('strong'), meta = make('small'), bar = make('span', 'lb-bar'), fill = make('i'), chips = make('div', 'lb-chips'), grade = make('span', 'lb-grade');
      card.dataset.family = family.id; art.alt = ''; art.loading = 'lazy'; art.decoding = 'async'; art.src = './' + 'content/' + (ART[family.id] || 'ads/chibi-hani-v1') + '.webp';
      bar.append(fill); card.append(art, grade, big, title, meta, bar, chips); cards.append(card);
      family.tiers.forEach((tier, index) => makeButton(family.id + ':' + index, tier.emoji));
      faces.set(family.id, {card, grade, big, title, meta, fill, chips});
    }
    makeButton('clean', CATALOG.clean.emoji);
    const panel = make('div', 'lb-detail'), face = make('img', 'lb-face'), body = make('div', 'lb-detail-body'), who = make('b'), line = make('p'), note = make('small');
    panel.hidden = true; panel.setAttribute('role', 'status');
    face.alt = ''; face.width = 44; face.height = 44; face.loading = 'lazy'; face.decoding = 'async';
    body.append(who, line, note); panel.append(face, body);
    root.replaceChildren(head, cards, lock, panel);
    if (root.parentElement && !root.parentElement.querySelector('.ms-own-title')) root.after(make('h3', 'ms-own-title', '🃏 인생 마일스톤'));
    root.addEventListener('click', event => {
      const button = event.target.closest?.('.lb-badge') || event.target.closest?.('.lb-card')?.querySelector('.lb-badge:last-child');
      if (!button || !root.contains(button) || !lastView) return;
      selected = selected === button.dataset.badge ? null : button.dataset.badge;
      if (selected) button.closest('.lb-cards,.lb-lock')?.after(built.panel);
      paintDetail();
    });
    return {root, score, buttons, faces, cards, lock, lockChips, panel, face, who, line, note};
  }

  function paintDetail() {
    const info = selected && lastView ? detail(lastView, selected) : null;
    for (const [key, button] of built.buttons) button.setAttribute('aria-pressed', String(key === selected));
    built.panel.hidden = !info;
    if (!info) return;
    built.panel.classList.toggle('is-locked', !info.earned);
    const src = `./assets/profiles/thumb/hani-profile-${info.owner}-128.webp`;
    if (built.face.getAttribute('src') !== src) built.face.src = src;
    built.who.textContent = `${info.emoji} ${info.title} · ${NAMES[info.owner] || ''}${selected === 'clean' ? '' : ' · ' + gradeOf(...selected.split(':'))[1]}${info.earned ? '' : ' · 아직 잠겨 있어요'}`;
    built.line.textContent = info.line;
    built.note.textContent = info.note;
  }

  function render(input, now = Date.now()) {
    const root = document.querySelector('[data-life-badges]');
    if (!root || !CATALOG) return null;
    if (!built || built.root !== root) { built = build(root); selected = null; }
    const view = project(input, now); lastView = view;
    built.score.textContent = `${view.total} / ${view.max}`;
    // A button moves only when its badge changes sides, so focus and taps stay put on ordinary renders.
    const place = (button, home, on, label) => { if (button.parentElement !== home) home.append(button); button.classList.toggle('is-on', on); button.setAttribute('aria-label', label); };
    for (const family of view.families) {
      const f = built.faces.get(family.id), base = family.earned ? family.top.need : 0;
      f.card.hidden = !family.earned;
      if (family.earned) {
        f.big.textContent = family.top.emoji; f.title.textContent = family.top.title;
        f.meta.textContent = `${family.label} ${family.count}${family.unit} · ${family.next ? `다음까지 ${family.left}${family.unit}` : '최고 칭호'}`;
        f.fill.style.width = (family.next ? Math.max(6, Math.round((family.count - base) / (family.next.need - base) * 100)) : 100) + '%';
        const [key, label, stars] = gradeOf(family.id, family.earned - 1);
        f.card.dataset.grade = key; f.grade.textContent = '★'.repeat(stars) + ' ' + label; f.grade.setAttribute('aria-label', label + ' ' + stars + '성');
      }
      family.tiers.forEach((tier, index) => {
        const on = family.count >= tier.need;
        place(built.buttons.get(family.id + ':' + index), on ? f.chips : built.lockChips, on, `${tier.title} · ${on ? '획득' : tier.need + family.unit + ' 필요'}`);
      });
    }
    place(built.buttons.get('clean'), built.lockChips, view.clean.earned, `${view.clean.title} · ${view.clean.earned ? '오늘 켜짐' : '오늘 꺼짐'}`);
    built.cards.hidden = !view.families.some(family => family.earned);
    root.hidden = false;
    paintDetail();
    return view;
  }

  window.HaniLifeBadges = Object.freeze({counts, project, detail, milestones, render});
})();
