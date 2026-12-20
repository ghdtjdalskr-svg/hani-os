(() => {
  'use strict';
  // 분석 한 장: 이미 있는 운동·체중 기록을 읽어서 계산만 해요. 저장하지 않아요.
  // 기록이 모자라면 결론 대신 "얼마나 더 모이면 되는지"를 보여 줘요.
  const DAY = 86400000, WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const at = date => Date.parse(date + 'T00:00:00Z'), iso = time => new Date(time).toISOString().slice(0, 10);
  const isDay = date => /^\d{4}-\d{2}-\d{2}$/.test(date || '') && Number.isFinite(at(date)) && iso(at(date)) === date;
  const shift = (date, days) => iso(at(date) + days * DAY), weekday = date => new Date(at(date)).getUTCDay();
  const monday = date => shift(date, -((weekday(date) + 6) % 7));
  const avg = list => list.length ? list.reduce((sum, x) => sum + x, 0) / list.length : null;
  const signed = (value, text) => (value > 0 ? '+' : value < 0 ? '−' : '') + text(Math.abs(value));
  const steps = value => Math.round(value).toLocaleString('ko-KR') + '보', kg = (value, digits = 1) => value.toFixed(digits) + 'kg';
  const round100 = value => Math.round(value / 100) * 100;
  const korean = date => Number(date.slice(5, 7)) + '월 ' + Number(date.slice(8)) + '일';

  // 하루에 하나: 같은 날 기록이 둘이면 더 나중에 고친 것을 써요. 0이나 빈칸은 "안 적음"으로 봐요.
  function daily(rows, key, asOf) {
    const days = new Map(), stamp = r => Date.parse(r.updatedAt || r.createdAt || '') || 0;
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row || !isDay(row.date) || row.date > asOf || !(Number(row[key]) > 0)) continue;
      const old = days.get(row.date);
      if (!old || stamp(row) >= stamp(old)) days.set(row.date, row);
    }
    return [...days.values()].sort((a, b) => a.date.localeCompare(b.date)).map(r => ({date:r.date, value:Number(r[key])}));
  }
  const between = (list, from, to) => list.filter(x => x.date >= from && x.date <= to);

  // 마지막 기록 하나가 평소와 견줘 어땠는지 (같은 요일이 3번 이상 있으면 같은 요일끼리)
  function latestWalk(list) {
    const last = list.at(-1); if (!last) return null;
    const before = between(list, shift(last.date, -84), shift(last.date, -1)), same = before.filter(x => weekday(x.date) === weekday(last.date));
    const pool = same.length >= 3 ? same : before; if (pool.length < 3) return {date:last.date, value:last.value, need:3 - pool.length};
    const month = list.filter(x => x.date.slice(0, 7) === last.date.slice(0, 7));
    return {date:last.date, value:last.value, base:avg(pool.map(x => x.value)), name:pool === same ? '평소 ' + WEEKDAYS[weekday(last.date)] + '요일' : '평소', diff:last.value - avg(pool.map(x => x.value)), rank:month.filter(x => x.value > last.value).length + 1, of:month.length};
  }
  // 최근 7일과 그 앞 4주 (기록한 날 하루 평균끼리)
  function recentWalk(list, asOf) {
    const now = between(list, shift(asOf, -6), asOf), past = between(list, shift(asOf, -34), shift(asOf, -7));
    if (now.length < 3 || past.length < 7) return {need:Math.max(3 - now.length, 7 - past.length, 1)};
    const a = avg(now.map(x => x.value)), b = avg(past.map(x => x.value));
    return {now:a, past:b, rate:(a - b) / b * 100, days:now.length};
  }
  // 최근 12주 요일별 평균
  function weekdays(list, asOf) {
    const rows = between(list, shift(asOf, -83), asOf);
    const days = [1, 2, 3, 4, 5, 6, 0].map(day => { const xs = rows.filter(x => weekday(x.date) === day).map(x => x.value); return {day, name:WEEKDAYS[day], count:xs.length, value:avg(xs)}; });
    const need = days.reduce((sum, d) => sum + Math.max(0, 3 - d.count), 0);
    if (need) return {days, need};
    const sorted = [...days].sort((a, b) => b.value - a.value), best = sorted[0], worst = sorted.at(-1);
    return {days, best, worst, clear:(best.value - worst.value) / avg(days.map(d => d.value)) >= .2};
  }
  // 이번 달 예상: 지금까지 + 최근 4주 하루 속도 × 남은 날 (안 적은 날은 더하지 않아서 조금 적게 잡혀요)
  function monthEnd(list, asOf) {
    const month = asOf.slice(0, 7), [y, m] = month.split('-').map(Number), length = new Date(Date.UTC(y, m, 0)).getUTCDate(), left = length - Number(asOf.slice(8));
    const recent = between(list, shift(asOf, -27), asOf); if (recent.length < 10) return {need:10 - recent.length};
    const sum = xs => xs.reduce((total, x) => total + x.value, 0), soFar = sum(list.filter(x => x.date.startsWith(month))), end = soFar + sum(recent) / 28 * left;
    const prev = iso(Date.UTC(y, m - 2, 1)).slice(0, 7), before = sum(list.filter(x => x.date.startsWith(prev)));
    return {soFar, end, before, left, prev:Number(prev.slice(5))};
  }
  // 체중 흐름: 최근 6주 기록에 곧은 선을 맞춰 한 주에 얼마나 움직이는지
  function weightTrend(list, target, asOf) {
    const rows = between(list, shift(asOf, -41), asOf);
    const span = rows.length ? (at(rows.at(-1).date) - at(rows[0].date)) / DAY : 0;
    if (rows.length < 5 || span < 14) return {rows, need:Math.max(5 - rows.length, 0), days:Math.max(14 - span, 0)};
    const xs = rows.map(r => (at(r.date) - at(rows[0].date)) / DAY), ys = rows.map(r => r.value), mx = avg(xs), my = avg(ys);
    const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0), now = my + slope * (xs.at(-1) - mx);
    const out = {rows, week:slope * 7, now, last:rows.at(-1), target:target > 0 ? target : null, start:my - slope * mx};
    if (out.target !== null) {
      const gap = out.target - now, weeks = gap / out.week;
      out.gap = gap; out.reached = Math.abs(gap) < .05;
      if (!out.reached && Math.abs(out.week) >= .1 && weeks > 0 && weeks <= 52) out.eta = shift(rows.at(-1).date, Math.ceil(weeks * 7 - 1e-6));
    }
    return out;
  }
  // 한 주 평균 걸음과 그 다음 주까지의 체중 변화를 짝지어, 많이 걸은 주와 덜 걸은 주를 견줘요
  function link(walks, weights, asOf) {
    const weekly = list => { const weeks = new Map(); for (const x of between(list, shift(monday(asOf), -182), shift(monday(asOf), -1))) { const key = monday(x.date); weeks.set(key, [...(weeks.get(key) || []), x.value]); } return weeks; };
    const walk = weekly(walks), weight = weekly(weights), pairs = [];
    for (const [week, xs] of walk) { const before = weight.get(shift(week, -7)), after = weight.get(week); if (xs.length >= 3 && before && after) pairs.push({week, walk:avg(xs), change:avg(after) - avg(before)}); }
    if (pairs.length < 8) return {need:8 - pairs.length, pairs:pairs.length};
    pairs.sort((a, b) => a.walk - b.walk);
    const half = Math.floor(pairs.length / 2), low = pairs.slice(0, half), high = pairs.slice(-half), side = xs => ({walk:avg(xs.map(x => x.walk)), change:avg(xs.map(x => x.change)), weeks:xs.length});
    const a = side(high), b = side(low), spread = (a.walk - b.walk) / b.walk, gap = a.change - b.change;
    // 겹침이 크면(표준오차의 1.5배 안) 차이가 있다고 말하지 않아요.
    const varOf = xs => { const m = avg(xs.map(x => x.change)); return xs.reduce((s, x) => s + (x.change - m) ** 2, 0) / Math.max(1, xs.length - 1); };
    const error = Math.sqrt(varOf(high) / high.length + varOf(low) / low.length);
    return {high:a, low:b, gap, clear:spread >= .15 && Math.abs(gap) >= .1 && Math.abs(gap) > error * 1.5};
  }
  // 체중 변화가 지방인지 근육인지 (최근 12주, 둘 다 적은 첫 기록과 마지막 기록)
  function makeup(rows, asOf) {
    const full = (Array.isArray(rows) ? rows : []).filter(r => r && isDay(r.date) && r.date <= asOf && r.date >= shift(asOf, -83) && [r.weight, r.fat, r.muscle].every(v => Number(v) > 0)).sort((a, b) => a.date.localeCompare(b.date));
    const a = full[0], b = full.at(-1); if (full.length < 2 || (at(b.date) - at(a.date)) / DAY < 14) return {need:full.length < 2 ? 2 - full.length : 1};
    const fat = r => Number(r.weight) * Number(r.fat) / 100;
    return {from:a.date, to:b.date, weight:b.weight - a.weight, fat:fat(b) - fat(a), muscle:b.muscle - a.muscle};
  }
  function analyse({exercise, body, target = null, asOf}) {
    const walks = daily(exercise, 'steps', asOf), weights = daily(body, 'weight', asOf);
    return {walks:walks.length, weights:weights.length, latest:latestWalk(walks), recent:recentWalk(walks, asOf), week:weekdays(walks, asOf), month:monthEnd(walks, asOf), trend:weightTrend(weights, target, asOf), link:link(walks, weights, asOf), makeup:makeup(body, asOf), lastWeight:weights.at(-1) || null, prevWeight:weights.at(-2) || null};
  }

  // ---------- 말로 풀기 ----------
  const flat = week => Math.abs(week) < .1;
  function walkLine(r) {
    if (!r.walks) return '걸음을 적어 주시면 제가 흐름을 찾아 드릴게요';
    if (r.recent.need) return '조금만 더 모이면 평소와 견줘 드릴게요';
    const rate = Math.round(r.recent.rate);
    return Math.abs(rate) < 5 ? '요즘 일주일, 평소만큼 꾸준해요' : rate > 0 ? `요즘 일주일, 평소보다 ${rate}% 더 걸으셨어요` : `요즘 일주일은 평소보다 ${-rate}% 덜 걸으셨어요`;
  }
  function bodyLine(r) {
    const t = r.trend;
    if (!r.weights) return '체중을 적어 주시면 제가 흐름을 찾아 드릴게요';
    if (t.week === undefined) return '조금만 더 모이면 흐름을 보여 드릴게요';
    if (t.reached) return '목표 체중 근처에 도착했어요';
    if (t.eta) return `이 흐름이면 ${t.eta.slice(0, 4) === t.last.date.slice(0, 4) ? '' : t.eta.slice(0, 4) + '년 '}${korean(t.eta)}쯤 목표에 닿아요`;
    return flat(t.week) ? '최근 6주 체중은 거의 그대로예요' : `최근 6주, 일주일에 ${kg(Math.abs(t.week))}씩 ${t.week < 0 ? '줄고' : '늘고'} 있어요`;
  }
  const card = (cls, title, big, art, note) => `<article class="ins-card ${cls}"><h4>${title}</h4><p class="ins-big">${big}</p>${art || ''}<p class="ins-note">${note}</p></article>`;
  const waiting = (title, have, all, note) => `<article class="ins-card is-waiting"><h4>${title}</h4><p class="ins-big">모으는 중</p><div class="ins-fill" role="img" aria-label="${have} / ${all}"><i style="width:${Math.max(4, Math.min(100, have / all * 100)).toFixed(0)}%"></i></div><p class="ins-note">${note}</p></article>`;
  const pair = rows => { const top = Math.max(...rows.map(r => r.size), 1); return `<div class="ins-pair">${rows.map(r => `<div><span>${esc(r.name)}</span><i class="${r.on ? 'is-on' : ''}" style="width:${Math.max(3, r.size / top * 100).toFixed(1)}%"></i><b>${esc(r.text)}</b></div>`).join('')}</div>`; };
  function recentCard(r) {
    const x = r.recent; if (x.need) return waiting('최근 7일', Math.min(r.walks, 9), 10, `걸음 ${x.need}일만 더 적으면 비교해요`);
    const rate = Math.round(x.rate);
    return card('', '최근 7일', (rate > 0 ? '+' : rate < 0 ? '−' : '') + Math.abs(rate) + '%', pair([{name:'최근 7일', size:x.now, text:steps(round100(x.now)), on:true}, {name:'그 전 4주', size:x.past, text:steps(round100(x.past))}]), '적은 날 하루 평균');
  }
  function weekCard(r) {
    const w = r.week; if (w.need) return waiting('요일 습관', 21 - w.need, 21, '요일마다 3번씩 모이면 보여요');
    const top = Math.max(...w.days.map(d => d.value)), bars = `<div class="ins-week">${w.days.map(d => `<div class="${d === w.best ? 'is-best' : d === w.worst && w.clear ? 'is-worst' : ''}" title="${d.name}요일 평균 ${steps(d.value)}"><i style="height:${(d.value / top * 100).toFixed(0)}%"></i><span>${d.name}</span></div>`).join('')}</div>`;
    return card('', '요일 습관', w.clear ? `${w.best.name}요일에 가장 많이` : '요일 차이 없음', bars, w.clear ? `${w.worst.name}요일은 ${steps(round100(w.best.value - w.worst.value))} 적어요` : '어느 요일이나 고르게 걸어요');
  }
  function monthCard(r, asOf) {
    const m = r.month, title = Number(asOf.slice(5, 7)) + '월 예상'; if (m.need) return waiting(title, 10 - m.need, 10, `최근 4주에 ${m.need}일만 더 적으면 돼요`);
    const man = v => (v / 10000).toFixed(1) + '만보', rows = [{name:'지금까지', size:m.soFar, text:man(m.soFar), on:true}, {name:'월말 예상', size:m.end, text:man(m.end), on:true}];
    if (m.before) rows.push({name:m.prev + '월', size:m.before, text:man(m.before)});
    const rate = m.before ? Math.round((m.end - m.before) / m.before * 100) : null;
    return card('', title, '약 ' + man(m.end), pair(rows), rate === null ? `남은 ${m.left}일도 지금처럼 걸으면` : Math.abs(rate) < 3 ? `${m.prev}월과 비슷해요` : `${m.prev}월보다 ${Math.abs(rate)}% ${rate > 0 ? '많아요' : '적어요'}`);
  }
  function linkCard(r) {
    const l = r.link, title = '걸음과 체중'; if (l.need) return waiting(title, l.pairs, 8, `둘 다 적은 주가 ${l.need}주 더 모이면 이어 봐요`);
    const change = v => Math.abs(v) < .05 ? '그대로' : signed(v, x => kg(x));
    const art = `<div class="ins-vs"><div><span>많이 걸은 주<small>하루 ${steps(round100(l.high.walk))}</small></span><b>${change(l.high.change)}</b></div><div><span>덜 걸은 주<small>하루 ${steps(round100(l.low.walk))}</small></span><b>${change(l.low.change)}</b></div></div>`;
    return card('is-link', title, !l.clear ? '아직 뚜렷하지 않아요' : l.gap < 0 ? '더 걸은 주에 더 줄었어요' : '더 걸은 주에 더 늘었어요', art, l.clear ? `${l.high.weeks + l.low.weeks}주 비교 · 다른 이유도 있을 수 있어요` : '기록이 쌓이면 다시 견줘 볼게요');
  }
  function trendCard(r) {
    const t = r.trend; if (t.week === undefined) return waiting('체중 흐름', Math.min(5, t.rows.length), 6, t.need ? `체중 ${t.need}번만 더 재면 보여요` : `${Math.ceil(t.days)}일만 더 지나면 보여요`);
    const ys = t.rows.map(x => x.value), days = (at(t.rows.at(-1).date) - at(t.rows[0].date)) / DAY, lo = Math.min(...ys, t.now, t.start), hi = Math.max(...ys, t.now, t.start), X = d => 6 + d / days * 248, Y = v => 10 + (hi - v) / (hi - lo || 1) * 60;
    const dots = t.rows.map(x => `<circle cx="${X((at(x.date) - at(t.rows[0].date)) / DAY).toFixed(1)}" cy="${Y(x.value).toFixed(1)}" r="3"><title>${x.date} · ${kg(x.value)}</title></circle>`).join('');
    const art = `<svg class="ins-line" viewBox="0 0 260 80" role="img" aria-label="최근 6주 체중 ${kg(t.start)}에서 ${kg(t.now)}"><line x1="${X(0)}" y1="${Y(t.start).toFixed(1)}" x2="${X(days)}" y2="${Y(t.now).toFixed(1)}"/>${dots}</svg>`;
    const note = t.target === null ? '목표 체중을 정하면 도착 날짜도 보여요' : t.reached ? '목표 근처예요' : t.eta ? `목표 ${kg(t.target)}까지 ${kg(Math.abs(t.gap))}` : flat(t.week) ? `목표까지 ${kg(Math.abs(t.gap))}, 지금은 쉬어 가는 중` : `목표까지 ${kg(Math.abs(t.gap))} 남았어요`;
    return card('', '체중 흐름', flat(t.week) ? '거의 그대로' : '일주일에 ' + signed(t.week, v => kg(v)), art, note);
  }
  function makeupCard(r) {
    const m = r.makeup; if (m.need) return waiting('지방과 근육', 2 - Math.min(2, m.need), 2, '체지방률·근육량도 2주 간격으로 두 번 적으면 보여요');
    const show = v => Math.abs(v) < .05 ? '그대로' : signed(v, x => kg(x)), good = m.fat < -.05 && m.muscle > -.25;
    return card('', '지방과 근육', good ? '지방 위주로 빠졌어요' : m.fat < -.05 ? '근육도 같이 줄었어요' : '지방은 줄지 않았어요', `<div class="ins-vs"><div><span>체지방</span><b>${show(m.fat)}</b></div><div><span>골격근</span><b>${show(m.muscle)}</b></div></div>`, `${korean(m.from)} → ${korean(m.to)}`);
  }
  function walkReaction(r) {
    const x = r.latest; if (!x) return '';
    if (x.need) return `${korean(x.date)} ${steps(x.value)} · ${x.need}일 더 적으면 평소와 견줘요`;
    const diff = round100(x.diff);
    return `${korean(x.date)} ${steps(x.value)} · ${diff === 0 ? x.name + '만큼' : `${x.name}보다 ${steps(Math.abs(diff))} ${diff > 0 ? '많아요' : '적어요'}`}${x.rank <= 3 && x.of >= 5 ? ` · 이달 ${x.rank}등 🏅` : ''}`;
  }
  function weighReaction(r) {
    const a = r.lastWeight, b = r.prevWeight; if (!a) return '';
    if (!b) return `${korean(a.date)} ${kg(a.value)} · 다음에 재면 견줘 드려요`;
    const d = a.value - b.value, t = r.trend, swing = t.week !== undefined && !flat(t.week) && Math.abs(d) >= .05 && Math.sign(d) !== Math.sign(t.week);
    return `${korean(a.date)} ${kg(a.value)} · 지난번보다 ${Math.abs(d) < .05 ? '그대로' : signed(d, x => kg(x))}${swing ? ` · 6주 흐름은 여전히 ${t.week < 0 ? '내려가는' : '올라가는'} 중` : ''}`;
  }
  function sheet(tab, r, asOf) {
    const diet = tab === 'diet', cards = diet ? [trendCard(r), makeupCard(r), linkCard(r)] : [recentCard(r), weekCard(r), monthCard(r, asOf), linkCard(r)];
    return `<header class="ins-head"><img src="./content/ads/chibi-naeun-v1.webp" alt="" width="76" height="76"><div><small>나은의 분석 한 장</small><h3>${esc(diet ? bodyLine(r) : walkLine(r))}</h3></div></header><div class="ins-cards" style="--ins-n:${cards.length}">${cards.join('')}</div>`;
  }

  // ---------- 화면에 붙이기 (자리는 한 번만 만들고 내용만 바꿔요) ----------
  const $ = id => document.getElementById(id);
  function slot(id, tag, cls, label, place) { let el = $(id); if (!el) { el = document.createElement(tag); el.id = id; el.className = cls; if (label) el.setAttribute('aria-label', label); place(el); } return el; }
  function fill(el, html) { if (el.dataset.html === html) return; el.innerHTML = html; const again = el.dataset.html !== undefined; el.dataset.html = html; if (again && el.classList.contains('ins-react')) { el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new'); } }
  function target() {
    try { const goal = weightJourneyData(state.body, state.goalRegistry, state.profile?.heightCm)?.target; if (goal > 0) return goal; } catch { /* 목표가 없으면 아래 1차·2차 목표를 써요 */ }
    const now = daily(state.body, 'weight', today()).at(-1)?.value, list = [state.goals?.weight1, state.goals?.weight2].map(Number).filter(v => v > 0);
    return list.find(v => !now || v < now) || list.at(-1) || null;
  }
  function refresh() {
    if (typeof state !== 'object' || !state) return;
    const past = !!globalThis.haniYearPast?.(), asOf = today(), r = past ? null : analyse({exercise:state.exercise, body:state.body, target:target(), asOf});
    for (const [tab, save, react] of [['exercise', 'addExercise', walkReaction], ['diet', 'addBody', weighReaction]]) {
      const grid = document.querySelector(`#${tab} .grid`), button = $(save)?.closest('.form-actions'); if (!grid) continue;
      const panel = slot('insight-' + tab, 'section', 'card full insight-sheet', '분석 한 장', el => grid.prepend(el));
      panel.hidden = past; if (past) { if ($('insightReact-' + tab)) $('insightReact-' + tab).hidden = true; continue; }
      if (grid.firstElementChild !== panel) grid.prepend(panel);
      if (!panel.firstElementChild) panel.innerHTML = '<div class="ins-body"></div>';
      fill(panel.firstElementChild, sheet(tab, r, asOf));
      // 겹치는 예전 페이스메이커 카드는 지우지 않고 이 안으로 접어 넣어요(그 카드의 내용은 원래 하던 곳이 계속 바꿔요).
      const pace = tab === 'diet' && grid.querySelector('[data-diet-pace]');
      if (pace && !panel.contains(pace)) { const fold = document.createElement('details'); fold.className = 'ins-fold'; fold.innerHTML = '<summary>목표까지 자세히</summary>'; fold.append(pace); panel.append(fold); }
      if (!button) continue;
      const line = slot('insightReact-' + tab, 'p', 'ins-react', '', el => { el.setAttribute('role', 'status'); button.after(el); }), text = react(r);
      line.hidden = !text; fill(line, esc(text));
    }
  }
  window.HaniInsight = Object.freeze({refresh, analyse, walkLine, bodyLine, walkReaction, weighReaction, sheet});
  try { refresh(); } catch (error) { console.warn('insight', error); }
})();
