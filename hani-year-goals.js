/* 올해 목표 — 목표를 한곳에서 정하고 진행을 봐요. 책·영화·투자·분기 지출은 기존 목표 이력(goalRegistry)에, 나머지 숫자는 state.yearGoals에만 저장해요. 진행은 기존 기록을 읽어서 계산만 해요. */
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const list = v => (Array.isArray(v) ? v : []).filter(Boolean), isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || ''), pad = v => String(v).padStart(2, '0');
  const comma = v => Number(v).toLocaleString('ko-KR', {maximumFractionDigits:2}), man = v => comma(Math.round(v / 1e4)) + '만';
  // [이름, 화면 이름, 단위, 저장 배수, 기존 목표 이력 이름]
  const FIELDS = [['books', '📚 책', '권', 1, 'books_completed_count'], ['movies', '🎬 영화·드라마', '편', 1, 'media_watched_count'], ['invest', '📈 투자총액', '만 원', 1e4, 'investment_total_krw'], ['muscle', '💪 골격근량', 'kg', 1], ['fatMass', '🔥 체지방량', 'kg', 1], ['gpa1', '🎓 1학기 평점', '점', 1], ['gpa2', '🎓 2학기 평점', '점', 1], ['certs', '🏅 자격증', '개', 1], ['trips', '✈️ 여행', '번', 1]];
  const WHOLE = new Set(['books', 'movies', 'certs', 'trips']), SPEND = 'spending_jispi_krw', CAP = 'cap:';

  // 12월 28일부터는 다음 해 목표를 봐요.
  const targetYear = day => Number(day.slice(0, 4)) + (day.slice(5) >= '12-28' ? 1 : 0);
  function goals(source, year) {
    const out = {caps:{}}, active = list(source.goalRegistry).filter(g => g.status === 'active' && Number(g.year) === year);
    for (const [key, , , , metric] of FIELDS) if (metric) { const g = active.find(x => x.metric_id === metric && x.goal_type === 'annual'); if (g) out[key] = Number(g.value); }
    for (const q of [1, 2, 3, 4]) { const g = active.find(x => x.metric_id === SPEND && x.goal_type === 'quarter' && Number(x.quarter) === q); if (g) out['t' + q] = Number(g.value); }
    for (const row of list(source.yearGoals)) if (Number(row.year) === year && Number.isFinite(Number(row.value))) { if (String(row.key).startsWith(CAP)) out.caps[row.key.slice(CAP.length)] = Number(row.value); else out[row.key] = Number(row.value); }
    return out;
  }
  const count = g => Object.keys(g).filter(k => k !== 'caps').length + Object.keys(g.caps).length;

  /* ---- 진행 계산 (읽기만) ---- */
  const gpaOf = sem => { const rows = list(sem?.courses).filter(c => Number.isFinite(c.gradePoint) && Number(c.credits) > 0), credits = rows.reduce((s, c) => s + Number(c.credits), 0); return credits ? rows.reduce((s, c) => s + c.gradePoint * Number(c.credits), 0) / credits : null; };
  function semester(source, year, half) { return list(source.campusSemesters).find(s => { const m = String(s.term || '').match(/(20\d{2})\D*([12])\s*(?:학기)?\s*$/); return m && Number(m[1]) === year && Number(m[2]) === half; }) || null; }
  // 공부에 적어 둔 시험일. 자격증 탭에 같은 날 시험이 있으면 그쪽만 세요.
  const studyExams = (source, year) => { const own = new Set(list(source.certificates).map(c => c.examDate)); return list(source.learningProjects).filter(p => ['active', 'paused'].includes(p.status)).map(p => ({name:p.name || '시험', examDate:p.examDate || p.targetDate || ''})).filter(p => isDay(p.examDate) && p.examDate.startsWith(year + '-') && !own.has(p.examDate)); };
  function progress(source, year, day, extra = {}) {
    const inYear = d => isDay(d) && d.startsWith(year + '-') && d <= day, g = goals(source, year);
    const body = key => list(source.body).filter(r => isDay(r.date) && r.date <= day && Number(r[key]) > 0).sort((a, b) => a.date.localeCompare(b.date));
    const now = key => { const rows = body(key), last = rows.at(-1), first = rows.find(r => r.date.startsWith(year + '-')) || last; return last ? {now:Number(last[key]), from:Number(first[key]), date:last.date} : null; };
    const trips = list(source.travelTrips).filter(t => isDay(t.startDate) && t.startDate.startsWith(year + '-')), over = t => (isDay(t.endDate) ? t.endDate : t.startDate) <= day;
    const certs = [...list(source.certificates).filter(c => String((c.status === 'pass' && c.resultDate) || c.examDate || '').startsWith(year + '-')), ...studyExams(source, year)];
    return {goals:g, year, day, books:list(source.books).filter(b => b.status === 'read' && inYear(b.completedDate || b.readDate)).length, movies:list(source.movies).filter(m => m.status === 'watched' && inYear(m.watchedDate)).reduce((sum, m) => sum + (globalThis.movieWatchWeight?.(m) ?? 1), 0),
      invest:extra.invest ?? null, muscle:now('muscle'), fatMass:now('fatMass'), gpa:[1, 2].map(h => gpaOf(semester(source, year, h))), closed:[1, 2].map(h => { const end = semester(source, year, h)?.endDate; return isDay(end) && end <= day; }),
      certs:certs.map(c => ({name:c.name, date:c.examDate || '', pass:c.status === 'pass'})).sort((a, b) => a.date.localeCompare(b.date)), trips:{done:trips.filter(over), next:trips.filter(t => !over(t))},
      spending:list(extra.spending).filter(m => String(m.month).startsWith(year + '-')).sort((a, b) => a.month.localeCompare(b.month))};
  }
  function road(source, year) {
    const out = Array.from({length:12}, () => []), put = (d, kind, text) => { if (isDay(d) && d.startsWith(year + '-')) out[Number(d.slice(5, 7)) - 1].push({kind, day:Number(d.slice(8)), text}); };
    for (const c of [...list(source.certificates), ...studyExams(source, year)]) put(c.examDate, 'cert', c.name);
    for (const s of list(source.campusSemesters)) { const half = String(s.term || '').match(/([12])\s*(?:학기)?\s*$/)?.[1]; if (half) { put(s.startDate, 'school', half + '학기 시작'); put(s.endDate, 'school', half + '학기 끝'); } }
    for (const t of list(source.travelTrips)) put(t.startDate, 'trip', t.destination || t.title || '여행');
    return out.map(m => m.sort((a, b) => a.day - b.day));
  }

  /* ---- 저장할 모양 만들기 ---- */
  // 이미 시작한 목표를 바꾸면 전 목표를 이력으로 남기고, 아직 시작 전이거나 오늘 정한 목표는 그 자리에서 고쳐요.
  function putRegistry(registry, input, year, day, now, id) {
    const q = input.quarter, start = year + '-' + pad(q ? q * 3 - 2 : 1) + '-01', end = new Date(Date.UTC(year, q ? q * 3 : 12, 0)).toISOString().slice(0, 10); if (day > end) return registry;
    const date = day > start ? day : start, old = registry.find(g => g.metric_id === input.metric_id && g.goal_type === (q ? 'quarter' : 'annual') && g.year === year && (!q || g.quarter === q) && g.status === 'active');
    if (old ? Number(old.value) === input.value : input.value === null) return registry;
    const fresh = old && old.effective_from >= date, base = fresh ? registry.filter(g => g !== old) : registry;
    if (input.value === null) return fresh ? base : registry.map(g => g === old ? {...g, status:'superseded', effective_to:new Date(Date.parse(date + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10)} : g);
    return goalRegistryBuildDraft(base, {metric_id:input.metric_id, goal_type:q ? 'quarter' : 'annual', quarter:q, year, value:input.value, effective_from:date}, now, id()).next;
  }
  function plan(source, year, day, values, now, id) {
    let registry = Array.isArray(source.goalRegistry) ? source.goalRegistry : []; const own = {};
    for (const [key, , , , metric] of FIELDS) if (key in values) { if (metric) registry = putRegistry(registry, {metric_id:metric, value:values[key]}, year, day, now, id); else own[key] = values[key]; }
    for (const q of [1, 2, 3, 4]) { if ('t' + q in values) registry = putRegistry(registry, {metric_id:SPEND, quarter:q, value:values['t' + q]}, year, day, now, id); if ('c' + q in values) own['c' + q] = values['c' + q]; }
    const caps = values.caps && Object.fromEntries(Object.entries(values.caps).map(([k, v]) => [CAP + k, v])), before = list(source.yearGoals), rows = [];
    for (const row of before) {
      if (Number(row.year) !== year) { rows.push(row); continue; }
      const cap = String(row.key).startsWith(CAP), next = cap ? (caps ? caps[row.key] ?? null : row.value) : row.key in own ? own[row.key] : row.value;
      if (next !== null) rows.push(Number(row.value) === next ? row : {...row, value:next, updatedAt:now});
      if (cap) { if (caps) delete caps[row.key]; } else delete own[row.key];
    }
    for (const [key, value] of Object.entries({...own, ...caps})) if (value !== null && value !== undefined) rows.push({id:id(), year, key, value, createdAt:now, updatedAt:now});
    return {registry, rows};
  }
  // 가계부 확정본을 넣을 때 그 달이 속한 분기의 목표를 써요. 정한 목표가 없으면 빈 값이라 예전 방식 그대로예요.
  function ledgerTargets(month, source = state) {
    const m = String(month || '').match(/^(\d{4})-(\d{2})$/); if (!m) return {};
    const g = goals(source, Number(m[1])), q = Math.ceil(Number(m[2]) / 3); return {...(g['t' + q] > 0 ? {targetT:g['t' + q]} : {}), ...(g['c' + q] > 0 ? {targetC:g['c' + q]} : {})};
  }
  const money = (text, unit) => Math.round(Number(text.replaceAll(',', '')) * (unit ? 1e4 : 1));
  // 붙여넣은 글을 한 줄씩 읽어요. 못 읽은 줄은 그대로 알려 줘요.
  function parse(text) {
    const values = {}, caps = {}, missed = [];
    for (const raw of String(text || '').split(/\r?\n/)) {
      const line = raw.replace(/^[\s\-*·•]+/, '').trim(); if (!line) continue;
      const amounts = [...line.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(만)/g)].map(m => money(m[1], m[2])), quarter = line.match(/([1-4])\s*분기/)?.[1], half = line.match(/([12])\s*학기/)?.[1], first = line.match(/\d[\d,]*(?:\.\d+)?/)?.[0], plain = first ? Number(first.replaceAll(',', '')) : null;
      if (quarter && amounts.length) { values['t' + quarter] = amounts[0]; if (amounts[1]) values['c' + quarter] = amounts[1]; continue; }
      const point = half && line.replace(/[12]\s*학기/, '').match(/\d(?:\.\d+)?/)?.[0]; if (point) { values['gpa' + half] = Number(point); continue; }
      const key = /^(책|독서|완독)/.test(line) ? 'books' : /^(영화|드라마|시청)/.test(line) ? 'movies' : /^(골격근|근육)/.test(line) ? 'muscle' : /^체지방/.test(line) ? 'fatMass' : /^자격증/.test(line) ? 'certs' : /^여행/.test(line) ? 'trips' : /^투자/.test(line) ? 'invest' : '';
      if (key === 'invest' ? amounts.length : key && plain > 0) { values[key] = key === 'invest' ? amounts[0] : plain; continue; }
      const cap = !key && line.match(/^(.+?)\s*[:：]?\s*(\d[\d,.]*)(?:\s*~\s*(\d[\d,.]*))?\s*(만)?\s*원?$/); if (cap) caps[cap[1].trim().slice(0, 20)] = money(cap[3] || cap[2], cap[4]); else missed.push(line);
    }
    return {values, caps, missed};
  }

  /* ---- 화면 ---- */
  const ui = {edit:false, quarter:0, note:''}, host = () => document.getElementById('yearGoalsMain');
  const face = who => '<img src="./assets/profiles/thumb/hani-profile-' + who + '-128.webp" alt="" width="42" height="42" loading="lazy">';
  const bar = pct => '<div class="yg-bar" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, Math.round(pct))) + '%"></i></div>', dots = rows => '<div class="yg-dots">' + rows.map(([text, on]) => '<span class="' + (on ? 'is-on' : '') + '">' + esc(text) + (on ? ' ✓' : '') + '</span>').join('') + '</div>';
  function latestInvest(year) { const last = officialBrokerSorted().filter(s => String(s.period).startsWith(year + '-') || String(s.period) < year + '-01').at(-1), total = last ? brokerCalc(last).total : null; return Number.isFinite(total) ? total : null; }
  function spending() { return list(state.ledgerMonths).filter(m => list(m.items).length).map(m => { const c = ledgerCalc(m), subs = {}; for (const i of m.items) if (i.category !== 'finance') { const k = i.subcategory || i.detail; subs[k] = (subs[k] || 0) + i.amount - (Number(i.reimbursement) || 0); } return {month:m.month, t:c.jispiT, c:c.jispiC, subs}; }); }
  function cards(p) {
    const g = p.goals, out = [], ratio = rows => rows.length ? rows.filter(r => r[1]).length / rows.length * 100 : 0, add = (who, name, go, color, big, body, done = false, pct = 0) => out.push({who, name, go, color, big, body, done, pct:done ? 100 : Math.max(0, Math.min(99, Math.round(pct) || 0))});
    const tally = (key, who, name, go, color, unit) => g[key] > 0 && add(who, name, go, color, comma(g[key]) + unit, bar(p[key] / g[key] * 100) + '<small>' + p[key] + unit + (p[key] > g[key] ? ' · 보너스 +' + (p[key] - g[key]) : p[key] >= g[key] ? ' · 다 채웠어요' : ' · ' + comma(g[key] - p[key]) + unit + ' 남음') + '</small>', p[key] >= g[key], p[key] / g[key] * 100);
    tally('books', 'minji', '📚 책', 'reading', '#a5795b', '권'); tally('movies', 'haru', '🎬 영화·드라마', 'movie', '#b0596b', '편');
    if (g.muscle > 0 || g.fatMass > 0) {
      const m = p.muscle, f = p.fatMass, okM = !!m && m.now >= g.muscle, okF = !!f && f.now <= g.fatMass, rows = [];
      if (g.muscle > 0) rows.push(['근육 ' + (m ? m.now.toFixed(1) + ' / ' : '') + comma(g.muscle), okM]); if (g.fatMass > 0) rows.push(['지방 ' + (f ? f.now.toFixed(1) + ' → ' : '') + comma(g.fatMass), okF]);
      add('naeun', '💪 체성분', 'diet', '#43734c', g.muscle > 0 ? '근육 ' + comma(g.muscle) + 'kg' : '지방 ' + comma(g.fatMass) + 'kg', dots(rows), (!(g.muscle > 0) || okM) && (!(g.fatMass > 0) || okF), [[m, g.muscle, okM], [f, g.fatMass, okF]].filter(r => r[1] > 0).reduce((sum, [x, goal, ok], i, all) => sum + (ok ? 100 : x && x.from !== goal ? Math.max(0, (x.now - x.from) / (goal - x.from) * 100) : 0) / all.length, 0));
    }
    if (g.invest > 0) add('jieun', '📈 투자총액', 'investment', '#4c7f78', man(g.invest) + ' 원', bar((p.invest || 0) / g.invest * 100) + '<small>' + (p.invest === null ? '월간 투자 기록을 기다려요' : p.invest >= g.invest ? man(p.invest) + ' 원 · 다 모았어요' : '지금 ' + man(p.invest) + ' 원') + '</small>', p.invest !== null && p.invest >= g.invest, (p.invest || 0) / g.invest * 100);
    if (g.gpa1 > 0 || g.gpa2 > 0) { const want = [g.gpa1, g.gpa2], rows = [0, 1].filter(i => want[i] > 0).map(i => [(i + 1) + '학기 ' + (p.gpa[i] === null ? want[i].toFixed(1) : p.gpa[i].toFixed(2)), p.closed[i] && p.gpa[i] !== null && p.gpa[i] >= want[i] - 1e-9]); add('hina', '🎓 대학교', 'university', '#6266a8', '평점 ' + Math.max(...want.filter(v => v > 0)).toFixed(1), dots(rows), rows.every(r => r[1]), ratio(rows)); }
    const passed = p.certs.filter(c => c.pass).length;
    if (g.certs > 0 || p.certs.length) { const next = p.certs.find(c => !c.pass), rows = p.certs.slice(0, 3).map(c => [c.name, c.pass]); while (rows.length < Math.min(3, g.certs || 0)) rows.push(['?', false]); add('yoonseul-v2', '🏅 자격증', 'certificate', '#9a6b22', next ? next.name : g.certs > 0 ? comma(g.certs) + '개' : passed + '개 합격', dots(rows), passed > 0 && passed >= (g.certs || p.certs.length), passed / (g.certs || p.certs.length) * 100); }
    if (g.trips > 0) { const n = p.trips.done.length, rows = Array.from({length:Math.min(4, g.trips)}, (_, i) => { const t = [...p.trips.done, ...p.trips.next][i]; return [t ? t.destination || t.title || '여행' : i + 1 + '번째', i < n]; }); add('sooyeon', '✈️ 여행', 'travel', '#3f7a9f', comma(g.trips) + '번 떠나기', dots(rows), n >= g.trips, n / g.trips * 100); }
    const q = quarterNow(p.year, p.day), limit = [1, 2, 3, 4].map(n => g['t' + n] || 0), kept = n => { const rows = p.spending.filter(m => Math.ceil(Number(m.month.slice(5)) / 3) === n); return rows.length === 3 && rows.every(m => m.t <= limit[n - 1]); };
    if (limit.some(v => v)) { const rows = [1, 2, 3, 4].filter(n => limit[n - 1]).map(n => [n + '분기', kept(n)]); add('jieun', '💳 가계부', 'ledger', '#3d6f68', limit[q - 1] ? '한 달 ' + man(limit[q - 1]) : '분기 목표', dots(rows), rows.every(r => r[1]), ratio(rows)); }
    return out;
  }
  const quarterNow = (year, day) => Number(day.slice(0, 4)) < year ? 1 : Number(day.slice(0, 4)) > year ? 4 : Math.ceil(Number(day.slice(5, 7)) / 3);
  function moneyCard(p, year, day) {
    const g = p.goals, plans = [1, 2, 3, 4].map(q => ({q, t:g['t' + q] || 0, c:g['c' + q] || 0})), caps = Object.entries(g.caps); if (!plans.some(x => x.t || x.c) && !caps.length) return '';
    const here = quarterNow(year, day), on = ui.quarter || here, top = Math.max(...plans.map(x => x.t || x.c), 1), low = Math.min(...plans.filter(x => x.t || x.c).map(x => x.t || x.c), top), size = v => v ? Math.round(104 + 46 * (top === low ? 1 : (v - low) / (top - low))) : 104, pick = plans[on - 1], last = p.spending.at(-1);
    const months = [2, 1, 0].map(k => { const m = on * 3 - k, row = p.spending.find(x => x.month === year + '-' + pad(m)), over = row && ((pick.t && row.t > pick.t) || (!pick.t && pick.c && row.c > pick.c)); return '<span class="' + (!row ? '' : over ? 'is-over' : 'is-on') + '">' + m + '월 ' + (row ? man(pick.t ? row.t : row.c) + (over ? '' : ' ✓') : '–') + '</span>'; }).join('');
    return '<section class="card yg-money"><h3>⛵ 지은의 소비 목표</h3><div class="yg-money-in"><img src="./content/worlds/ledger/jieun-captain-v1.webp" alt="" loading="lazy"><div><div class="yg-steps" role="group" aria-label="분기별 한 달 소비 목표">' + plans.map(x => '<button type="button" data-yg-q="' + x.q + '" aria-pressed="' + (x.q === on) + '" style="height:' + size(x.t || x.c) + 'px"><small>' + x.q + '분기' + (x.q === here ? ' · 지금' : '') + '</small><b>' + (x.t ? man(x.t) : x.c ? man(x.c) : '–') + '</b><small>' + (x.t && x.c ? 'C ' + man(x.c) : '한 달') + '</small></button>').join('') + '</div><div class="yg-dots yg-months">' + months + '</div>' +
      (caps.length ? '<div class="yg-caps">' + caps.map(([name, cap]) => { const used = last?.subs?.[name]; return '<span class="' + (used > cap ? 'is-over' : '') + '">' + esc(name) + ' <b>' + (used === undefined ? man(cap) : man(used) + ' / ' + man(cap)) + '</b></span>'; }).join('') + '</div>' : '') + '</div></div></section>';
  }
  function board(p, year, day) {
    const all = cards(p), done = all.filter(c => c.done).length, map = road(state, year), events = map.some(m => m.length), money = moneyCard(p, year, day);
    if (!count(p.goals)) return '<section class="card yg-empty"><img src="./content/worlds/milestones/hani-award-v1.webp" alt=""><h3>' + year + '년, 뭐부터 해 볼까요?</h3><p>하나만 정해도 괜찮아요</p><button type="button" class="yg-go" data-yg-edit>목표 정하기</button></section>';
    return '<section class="card yg-head"><div><small>' + year + ' 올해 목표</small><h3>' + (all.length ? done + ' <i>/ ' + all.length + '개 이뤘어요</i>' : '소비 목표를 지켜요') + '</h3></div><button type="button" class="yg-go" data-yg-edit>목표 고치기</button></section>' + (ui.note ? '<p class="yg-note" role="status">' + esc(ui.note) + '</p>' : '') +
      (all.length ? '<div class="yg-grid">' + all.map(c => '<button type="button" class="card yg-card' + (c.done ? ' is-done' : '') + '" data-yg-view="' + c.go + '" style="--yg:' + c.color + '"><span class="yg-who">' + face(c.who) + '<small>' + c.name + '</small>' + (c.done ? '<em>달성</em>' : '') + '</span><b class="yg-big">' + esc(c.big) + '</b>' + c.body + '</button>').join('') + '</div>' : '') + money +
      '<section class="card yg-year"><h3>🗓️ 한눈에 보는 1년</h3>' + (events ? '<div class="yg-road">' + map.map((m, i) => '<div class="' + (day.startsWith(year + '-' + pad(i + 1)) ? 'is-now' : '') + '"><small>' + (i + 1) + '월</small>' + m.slice(0, 4).map(e => '<span class="is-' + e.kind + '"><i>' + e.day + '일</i> ' + esc(e.text) + '</span>').join('') + '</div>').join('') + '</div>' : '<p>자격증 시험일, 학기, 여행을 등록하면 여기에 모여요</p>') + '</section>';
  }
  const toField = (value, unit) => value === undefined ? '' : String(Number((value / unit).toFixed(2))), capLines = caps => Object.entries(caps).map(([k, v]) => k + ' ' + (v ? comma(v / 1e4) + '만' : '0원')).join('\n');
  const field = (key, label, unit, value, off) => '<label><span>' + label + '</span><span class="yg-in"><input name="' + key + '" type="number" inputmode="decimal" min="0" step="' + (WHOLE.has(key) ? 1 : 'any') + '" value="' + value + '"' + (off ? ' disabled' : '') + '><em>' + unit + '</em></span></label>';
  function form(p, year, day) {
    const g = p.goals, ended = q => day > year + '-' + pad(q * 3) + '-31';
    return '<form class="card yg-form"><h3>' + year + ' 목표 정하기</h3><details class="yg-paste"' + (count(g) ? '' : ' open') + '><summary>글로 한 번에 넣기</summary><textarea name="paste" rows="5" placeholder="책 10권&#10;여행 1번&#10;1분기 200만 / 100만&#10;외식 20만" aria-label="목표를 한 줄에 하나씩"></textarea><button type="button" data-yg-fill>아래 칸에 채우기</button></details><p class="yg-msg" role="status"></p>' +
      '<fieldset><legend>한 해 목표</legend><div class="yg-fields">' + FIELDS.map(([key, label, unit, k]) => field(key, label, unit, toField(g[key], k))).join('') + '</div></fieldset>' +
      '<fieldset><legend>한 달 소비 목표</legend><div class="yg-fields">' + [1, 2, 3, 4].map(q => field('t' + q, q + '분기 JISPI-T', '만 원', toField(g['t' + q], 1e4), ended(q)) + field('c' + q, q + '분기 JISPI-C', '만 원', toField(g['c' + q], 1e4), ended(q))).join('') + '</div></fieldset>' +
      '<fieldset><legend>항목별 한 달 한도</legend><textarea name="caps" rows="5" placeholder="외식 20만" aria-label="항목별 한도, 한 줄에 하나씩">' + esc(capLines(g.caps)) + '</textarea></fieldset><div class="yg-end"><button type="submit" class="yg-go">저장</button><button type="button" data-yg-close>닫기</button></div></form>';
  }
  function read(f) {
    const values = {}, get = (key, unit) => { const input = f.elements[key]; if (!input || input.disabled) return; if (input.validity?.badInput) throw Error('숫자만 적어 주세요.'); const raw = input.value.trim(); if (!raw) { values[key] = null; return; } const v = Number(raw); if (!(v > 0)) throw Error('목표는 0보다 크게 적어 주세요.'); if (WHOLE.has(key) && !Number.isInteger(v)) throw Error('책·영화·자격증·여행은 딱 떨어지는 수로 적어 주세요.'); if (/^gpa/.test(key) && v > 4.5) throw Error('평점은 4.5까지 적을 수 있어요.'); values[key] = Number((v * unit).toFixed(2)); };
    for (const [key, , , unit] of FIELDS) get(key, unit); for (const q of [1, 2, 3, 4]) { get('t' + q, 1e4); get('c' + q, 1e4); }
    const caps = {}; for (const line of f.elements.caps.value.split(/\r?\n/)) { if (!line.trim()) continue; const got = parse(line).caps, name = Object.keys(got)[0]; if (!name) throw Error('「' + line.trim() + '」를 「이름 10만」처럼 적어 주세요.'); caps[name] = got[name]; } values.caps = caps; return values;
  }
  const nowProgress = (year, day) => progress(state, year, day, {invest:latestInvest(year), spending:spending()});
  function draw() {
    const h = host(); if (!h) return; const day = today(), year = targetYear(day);
    const p = nowProgress(year, day), html = ui.edit ? form(p, year, day) : board(p, year, day); if (h.dataset.html !== html) { h.innerHTML = html; h.dataset.html = html; }
  }
  function fill(f) {
    const got = parse(f.elements.paste.value), n = Object.keys(got.values).length + Object.keys(got.caps).length, unit = key => FIELDS.find(x => x[0] === key)?.[3] || 1e4;
    for (const [key, value] of Object.entries(got.values)) { const input = f.elements[key]; if (input && !input.disabled) input.value = toField(value, unit(/^[tc]\d$/.test(key) ? '' : key)); }
    if (Object.keys(got.caps).length) f.elements.caps.value = capLines({...parse(f.elements.caps.value).caps, ...got.caps});
    f.querySelector('.yg-msg').textContent = (n ? n + '개를 채웠어요. 확인하고 저장해 주세요.' : '읽은 목표가 없어요.') + (got.missed.length ? ' 못 읽은 줄: ' + got.missed.join(', ') : '');
  }
  function save(f) {
    const say = text => { f.querySelector('.yg-msg').textContent = text; f.querySelector('.yg-msg').scrollIntoView({block:'center'}); };
    try {
      const day = today(), next = plan(state, targetYear(day), day, read(f), new Date().toISOString(), uid), had = {registry:state.goalRegistry, rows:state.yearGoals};
      state.goalRegistry = next.registry; state.yearGoals = next.rows; ui.edit = false; ui.note = '저장했어요'; ui.quarter = 0;
      if (commit('올해 목표를 저장했어요.')) { draw(); window.scrollTo({top:0}); return; }
      ui.edit = true; ui.note = ''; for (const [key, value] of [['goalRegistry', had.registry], ['yearGoals', had.rows]]) if (value === undefined) delete state[key]; else state[key] = value;
      say('저장하지 못했어요. 전 목표는 그대로예요.');
    } catch (error) { say(error.message); }
  }
  function click(event) {
    const b = event.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.ygView) showView(d.ygView); else if (d.ygQ) { ui.quarter = Number(d.ygQ); draw(); host().querySelector('[data-yg-q="' + d.ygQ + '"]')?.focus({preventScroll:true}); }
    else if ('ygEdit' in d) { ui.edit = true; ui.note = ''; draw(); window.scrollTo({top:0}); } else if ('ygClose' in d) { ui.edit = false; draw(); window.scrollTo({top:0}); } else if ('ygFill' in d) fill(b.form);
  }
  function submit(event) { event.preventDefault(); save(event.target); }
  function bind(h) { h.onclick = click; h.onsubmit = submit; }
  function enter() { const h = host(); if (!h) return; bind(h); ui.edit = false; ui.note = ''; ui.quarter = 0; draw(); }
  /* ---- 홈 「오늘」 카드 안의 목표 한 줄 (읽기만) ---- */
  function homeLine(all, year) {
    return '<span class="yh-t"><b>' + year + ' 올해 목표</b><small>' + all.filter(c => c.done).length + ' / ' + all.length + ' 달성</small></span><span class="yh-row">' + all.map(c => { const at = c.name.indexOf(' '), name = c.name.slice(at + 1), short = name.split('·')[0]; return '<span class="yh-one' + (c.done ? ' is-done' : '') + '" style="--yg:' + c.color + ';--p:' + c.pct + '%"><i aria-hidden="true">' + c.name.slice(0, at) + '</i><small>' + esc(short) + '<em> ' + (c.done ? '달성' : c.pct + '%') + '</em></small></span>'; }).join('') + '</span>';
  }
  function homeOpen() { showView('yearGoals'); }
  function home() {
    const anchor = document.getElementById('homeTodayDday'); if (!anchor) return; let slot = document.getElementById('homeYearGoals');
    const day = today(), year = targetYear(day), all = count(goals(state, year)) ? cards(nowProgress(year, day)) : [];
    if (!all.length) { if (slot) slot.hidden = true; return; }
    if (!slot) { slot = document.createElement('button'); slot.type = 'button'; slot.id = 'homeYearGoals'; anchor.insertAdjacentElement('afterend', slot); }
    slot.onclick = homeOpen; slot.hidden = false; const html = homeLine(all, year); if (slot.dataset.html !== html) { slot.innerHTML = html; slot.dataset.html = html; }
  }
  // 고치는 중에는 다른 저장이나 동기화가 화면을 다시 그리지 않아요.
  function refresh() { home(); const h = host(); if (h && !ui.edit && h.closest('.view')?.classList.contains('active')) draw(); }
  window.HaniYearGoals = Object.freeze({targetYear, goals, progress, road, plan, parse, ledgerTargets, enter, refresh});
  try { home(); if (document.body?.dataset.view === 'yearGoals') enter(); } catch (error) { console.warn('year-goals', error); }
})();
