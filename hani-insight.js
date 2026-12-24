(() => {
  'use strict';
  // 분석 한 장: 이미 있는 운동·체중·가계부·투자·공부·독서 기록을 읽어서 계산만 해요. 저장하지 않아요.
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

  // ---------- 가계부: 고른 달을 "평소"(앞선 최대 6개월의 가운데 값)와 견줘요. 큰 지출 한 달이 평소를 부풀리지 않게요 ----------
  const man = value => { const v = Math.round(Math.abs(value) / 10000); return v >= 10000 ? (v / 10000).toFixed(v % 10000 ? 2 : 0).replace(/0$/, '') + '억원' : v.toLocaleString('ko-KR') + '만원'; };
  const signedMan = value => Math.round(Math.abs(value) / 10000) === 0 ? '그대로' : signed(value, man);
  const monthNo = month => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)), monthName = month => Number(month.slice(5, 7)) + '월';
  const middle = list => { const s = [...list].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
  const real = items => items.filter(x => x.category !== 'finance').reduce((sum, x) => sum + x.amount - (x.reimbursement || 0), 0);
  const subs = items => { const map = new Map(); for (const x of items) if (x.category === 'variable') { const key = x.subcategory || '기타'; map.set(key, (map.get(key) || 0) + x.amount - (x.reimbursement || 0)); } return map; };
  function analyseLedger({months, month, asOf}) {
    const rows = (Array.isArray(months) ? months : []).filter(m => m.items.length && m.month <= month).sort((a, b) => a.month.localeCompare(b.month)), now = rows.at(-1);
    if (!now) return {count:0};
    // 아직 안 끝난 달이면, 앞선 달도 같은 날짜까지만 잘라서 견줘요.
    const open = now.end >= asOf, day = open ? (at(asOf) - at(now.start)) / DAY : Infinity;
    const cut = m => open ? m.items.filter(x => !isDay(x.date) || (at(x.date) - at(m.start)) / DAY <= day) : m.items;
    const past = rows.filter(m => monthNo(m.month) < monthNo(now.month) && monthNo(m.month) >= monthNo(now.month) - 6), out = {count:rows.length, month:now.month, open, left:open ? (at(now.end) - at(asOf)) / DAY : 0, spent:real(cut(now)), past:past.length};
    const done = rows.filter(m => m.end < asOf && monthNo(m.month) > monthNo(now.month) - 6);
    out.goal = {months:done.map(m => ({month:m.month, spent:real(m.items), target:m.target, ok:real(m.items) <= m.target})), need:Math.max(0, 3 - done.length)};
    out.days = spendDays(rows.filter(m => monthNo(m.month) > monthNo(now.month) - 3), asOf);
    if (past.length < 3) return {...out, need:3 - past.length};
    out.usual = middle(past.map(m => real(cut(m)))); out.diff = out.spent - out.usual; out.rate = out.usual > 0 ? out.diff / out.usual * 100 : null;
    const mine = subs(cut(now)), before = past.map(m => subs(cut(m))), names = new Set([...mine.keys(), ...before.flatMap(m => [...m.keys()])]);
    const moves = [...names].map(name => { const value = mine.get(name) || 0, usual = middle(before.map(m => m.get(name) || 0)); return {name, value, usual, diff:value - usual}; }).filter(x => Math.abs(x.diff) >= 10000 && Math.abs(x.diff) >= x.usual * .15);
    out.up = moves.filter(x => x.diff > 0).sort((a, b) => b.diff - a.diff).slice(0, 2); out.down = moves.filter(x => x.diff < 0).sort((a, b) => a.diff - b.diff).slice(0, out.up.length > 1 ? 1 : 2);
    return out;
  }
  // 요일별 유동비: 그 요일 하루 평균. 큰 지출 한 번을 빼도 1등일 때만 습관이라고 말해요.
  function spendDays(months, asOf) {
    const items = months.flatMap(m => m.items.filter(x => x.category === 'variable' && isDay(x.date) && x.date <= asOf && x.date >= m.start && x.date <= m.end));
    if (months.length < 2 || items.length < 40) return {need:Math.max(40 - items.length, 1), have:Math.min(items.length, 39)};
    const seen = Array(7).fill(0); for (const m of months) for (let d = m.start; d <= m.end && d <= asOf; d = shift(d, 1)) seen[weekday(d)]++;
    const days = [1, 2, 3, 4, 5, 6, 0].map(day => { const xs = items.filter(x => weekday(x.date) === day).map(x => x.amount - (x.reimbursement || 0)), sum = xs.reduce((a, x) => a + x, 0); return {day, name:WEEKDAYS[day], value:seen[day] ? sum / seen[day] : 0, trimmed:seen[day] ? (sum - Math.max(0, ...xs)) / seen[day] : 0}; });
    const sorted = [...days].sort((a, b) => b.value - a.value), best = sorted[0], worst = sorted.at(-1), mean = avg(days.map(d => d.value));
    return {days, best, worst, mean, clear:mean > 0 && best.value >= mean * 1.3 && best.trimmed > sorted[1].trimmed};
  }

  // ---------- 자산: 늘어난 만큼이 넣은 돈인지 시세인지 ----------
  function analyseAsset({months}) {
    const byMonth = new Map(); for (const m of Array.isArray(months) ? months : []) if (Number.isFinite(m.total)) byMonth.set(m.period, m);
    const rows = [...byMonth.values()].sort((a, b) => a.period.localeCompare(b.period)), last = rows.at(-1), prev = rows.at(-2);
    if (!last) return {count:0};
    const out = {count:rows.length, last, prev:prev || null}, held = last.holdings.filter(h => h.evaluation > 0).sort((a, b) => b.evaluation - a.evaluation);
    const sum = held.reduce((s, h) => s + h.evaluation, 0); if (held.length && sum > 0) out.focus = {name:held[0].name, share:held[0].evaluation / sum * 100, top3:held.slice(0, 3).reduce((s, h) => s + h.evaluation, 0) / sum * 100, count:held.length};
    if (!prev) return out;
    const from = rows.find(m => monthNo(m.period) >= monthNo(last.period) - 6), span = rows.filter(m => m.period > from.period), change = last.total - from.total, gap = monthNo(last.period) - monthNo(from.period);
    out.change = {from:from.period, months:gap, total:change};
    // 기간의 모든 달에 입출금 기록이 있으면 그걸 쓰고, 없으면 평가손익이 변한 만큼을 시세로 봐요.
    if (span.length === gap && span.every(m => m.flowKnown)) { const put = span.reduce((s, m) => s + m.flow, 0); Object.assign(out.change, {way:'flow', put, market:change - put}); }
    else if (Number.isFinite(from.pnl) && Number.isFinite(last.pnl)) { const market = last.pnl - from.pnl; Object.assign(out.change, {way:'pnl', put:change - market, market}); }
    const old = new Map(prev.holdings.map(h => [h.key, h])), moves = last.holdings.filter(h => Number.isFinite(h.pnl) && old.has(h.key) && Number.isFinite(old.get(h.key).pnl)).map(h => ({name:h.name, diff:h.pnl - old.get(h.key).pnl})).filter(x => Math.abs(x.diff) >= 5000).sort((a, b) => b.diff - a.diff);
    out.moves = {up:moves.filter(x => x.diff > 0)[0] || null, down:moves.filter(x => x.diff < 0).at(-1) || null, since:prev.period, sum:moves.reduce((s, x) => s + x.diff, 0)};
    if (rows.length >= 4 && gap >= 3) {
      const pace = change / gap, step = last.total < 1e8 ? 1e7 : 5e7, goal = (Math.floor(last.total / step) + 1) * step, wait = Math.ceil((goal - last.total) / pace - 1e-9);
      out.pace = {month:pace, goal, wait:pace > 0 && wait <= 36 ? wait : null};
    }
    return out;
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

  // ---------- 돈 카드 ----------
  const vs = rows => '<div class="ins-vs">' + rows.map(r => '<div><span>' + esc(r.name) + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span><b>' + esc(r.text) + '</b></div>').join('') + '</div>';
  function ledgerLine(r) {
    if (!r.count) return '가계부 확정본을 넣어 주시면 제가 읽어 드릴게요';
    if (r.need) return r.need + '달만 더 모이면 평소와 견줘 드릴게요';
    const head = monthName(r.month) + (r.open ? ' 지금까지는' : '은');
    return r.rate === null || Math.abs(r.rate) < 5 ? head + ' 평소만큼 쓰셨어요' : head + ' 평소보다 ' + man(r.diff) + (r.diff > 0 ? ' 더' : ' 덜') + ' 쓰셨어요';
  }
  function ledgerCards(r) {
    if (!r.count) return [waiting('평소와 비교', 0, 4, '결산 4달이 모이면 보여요')];
    const usual = r.need ? waiting('평소와 비교', 4 - r.need, 4, '결산 ' + r.need + '달이 더 모이면 보여요')
      : card('', '평소와 비교', Math.abs(r.rate ?? 0) < 5 ? '평소만큼' : signedMan(r.diff), pair([{name:monthName(r.month), size:Math.max(0, r.spent), text:man(r.spent), on:true}, {name:'평소', size:r.usual, text:man(r.usual)}]), r.open ? '앞선 ' + r.past + '달도 같은 날짜까지만 · ' + r.left + '일 남음' : '실질 지출 · 앞선 ' + r.past + '달의 가운데 값');
    const list = r.need ? [] : [...r.up, ...r.down];
    const moved = r.need ? waiting('평소와 달라진 곳', 4 - r.need, 4, '어디가 늘고 줄었는지 찾아 드릴게요')
      : !list.length ? card('', '평소와 달라진 곳', '크게 달라진 곳 없음', '', '유동비 소분류마다 평소와 비슷해요')
      : card('', '평소와 달라진 곳', r.up.length ? esc(r.up[0].name) + ' 쪽이 늘었어요' : esc(r.down[0].name) + ' 쪽이 줄었어요', vs(list.map(x => ({name:x.name, sub:'평소 ' + man(x.usual), text:signedMan(x.diff)}))), '유동비 · 앞선 ' + r.past + '달과 비교');
    const g = r.goal, ok = g.months.filter(m => m.ok).length;
    const goal = g.need ? waiting('목표 지킨 달', 3 - g.need, 3, '끝난 달이 ' + g.need + '달 더 모이면 보여요')
      : card('', '목표 지킨 달', g.months.length + '달 중 ' + ok + '번', '<div class="ins-marks">' + g.months.map(m => '<div class="' + (m.ok ? 'is-ok' : '') + '" title="' + m.month + ' 실질 ' + man(m.spent) + ' / 목표 ' + man(m.target) + '"><i>' + (m.ok ? '○' : '×') + '</i><span>' + monthName(m.month) + '</span></div>').join('') + '</div>', '실질 지출이 목표 안이면 ○');
    const d = r.days, top = d.need ? 1 : Math.max(...d.days.map(x => x.value), 1);
    const days = d.need ? waiting('쓰는 요일', d.have, 40, '유동비 기록 40건이 모이면 보여요')
      : card('', '쓰는 요일', d.clear ? d.best.name + '요일에 가장 많이' : '요일 차이 없음', '<div class="ins-week">' + d.days.map(x => '<div class="' + (d.clear && x === d.best ? 'is-best' : '') + '" title="' + x.name + '요일 하루 평균 ' + man(x.value) + '"><i style="height:' + Math.max(0, x.value / top * 100).toFixed(0) + '%"></i><span>' + x.name + '</span></div>').join('') + '</div>', d.clear ? '하루 ' + man(d.best.value) + ' · 평균은 ' + man(d.mean) : '최근 3달 유동비 하루 평균');
    return [usual, moved, goal, days];
  }
  function assetLine(r) {
    if (!r.count) return '월간 투자 기록을 남기면 제가 읽어 드릴게요';
    const c = r.change; if (!c) return '다음 달 기록부터 견줘 드릴게요';
    const when = c.months + '달 동안 ';
    if (Math.abs(c.total) < 10000) return when + '자산이 거의 그대로예요';
    if (c.market === undefined) return when + man(c.total) + (c.total > 0 ? ' 늘었어요' : ' 줄었어요');
    if (c.total > 0) return when + man(c.total) + ' 늘었어요, ' + (c.market > c.put ? '시세 덕이 더 커요' : '넣은 돈 덕이 더 커요');
    return when + man(c.total) + ' 줄었어요, ' + (c.market < c.put ? '시세 영향이 더 커요' : '뺀 돈이 더 커요');
  }
  function assetCards(r) {
    const c = r.change, m = r.moves, f = r.focus, p = r.pace;
    const why = !c ? waiting('늘어난 이유', r.count, 2, '월간 기록이 두 번 모이면 보여요')
      : c.market === undefined ? card('', '늘어난 이유', signedMan(c.total), '', '평가손익을 적으면 시세 몫을 나눠 드려요')
      : card('', c.total < 0 ? '줄어든 이유' : '늘어난 이유', signedMan(c.total), pair([{name:c.put < 0 ? '뺀 돈' : '넣은 돈', size:Math.abs(c.put), text:signedMan(c.put)}, {name:'시세', size:Math.abs(c.market), text:signedMan(c.market), on:true}]), c.way === 'flow' ? monthName(c.from) + '부터 · 입출금 기록 기준' : monthName(c.from) + '부터 · 어림 계산, 판 종목 손익은 넣은 돈에 섞여요');
    const list = m ? [m.up, m.down].filter(Boolean) : [];
    const moved = !m ? waiting('이번 달 움직인 종목', r.count, 2, '다음 달 기록부터 보여요')
      : !list.length ? card('', '이번 달 움직인 종목', '크게 움직인 종목 없음', '', monthName(m.since) + ' 기록과 비교')
      : card('', '이번 달 움직인 종목', '모두 합쳐 ' + signedMan(m.sum), vs(list.map(x => ({name:x.name, sub:x.diff > 0 ? '가장 많이 벌어 줬어요' : '가장 많이 빠졌어요', text:signedMan(x.diff)}))), monthName(m.since) + ' 기록보다 평가손익이 변한 만큼');
    const focus = !f ? waiting('얼마나 모여 있나', 0, 1, '종목을 적으면 보여요')
      : card('', '얼마나 모여 있나', '1등이 ' + f.share.toFixed(0) + '%', '<div class="ins-share" role="img" aria-label="1등 ' + f.share.toFixed(0) + '%, 상위 3개 ' + f.top3.toFixed(0) + '%"><i class="is-on" style="width:' + f.share.toFixed(1) + '%"></i><i style="width:' + Math.max(0, f.top3 - f.share).toFixed(1) + '%"></i></div><p class="ins-name">' + esc(f.name) + '</p>', f.count > 3 ? '상위 3개 합치면 ' + f.top3.toFixed(0) + '% · 모두 ' + f.count + '종목' : '모두 ' + f.count + '종목');
    const pace = !p ? waiting('다음 고지', Math.min(r.count, 3), 4, '월간 기록이 4번 모이면 보여요')
      : card('', '다음 고지', man(p.goal), pair([{name:'지금', size:r.last.total, text:man(r.last.total), on:true}, {name:'고지', size:p.goal, text:man(p.goal)}]), p.wait ? '한 달에 ' + man(p.month) + '씩 이어지면 약 ' + p.wait + '달 뒤' : '남은 거리 ' + man(p.goal - r.last.total));
    return [why, moved, focus, pace];
  }
  const moneySheet = (small, line, cards) => '<header class="ins-head"><img src="./content/ads/chibi-jieun-v1.webp" alt="" width="76" height="76"><div><small>' + small + '</small><h3>' + esc(line) + '</h3></div></header><div class="ins-cards" style="--ins-n:' + cards.length + '">' + cards.join('') + '</div>';
  const ledgerSheet = r => moneySheet('지은의 가계부 분석 한 장', ledgerLine(r), ledgerCards(r));
  const assetSheet = r => moneySheet('지은의 자산 분석 한 장', assetLine(r), assetCards(r));

  // ---------- 공부: 안 한 날은 0분으로 세요 (체크인은 한 날만 남으니까요) ----------
  const minutes = value => value >= 60 ? Math.floor(value / 60) + '시간' + (Math.round(value % 60) ? ' ' + Math.round(value % 60) + '분' : '') : Math.round(value) + '분';
  const total = (list, key) => list.reduce((sum, x) => sum + x[key], 0);
  function analyseStudy({checkins, quizzes = [], asOf}) {
    const rows = (Array.isArray(checkins) ? checkins : []).filter(x => x && isDay(x.date) && x.date <= asOf && Number(x.minutes) > 0).map(x => ({date:x.date, subject:String(x.subject || '').trim() || '기타 공부', min:Number(x.minutes)})).sort((a, b) => a.date.localeCompare(b.date));
    const out = {count:rows.length, quiz:quizTrend(quizzes, asOf)}; if (!rows.length) return out;
    const days = new Set(rows.map(x => x.date)), old = (at(asOf) - at(rows[0].date)) / DAY + 1; out.days = days.size;
    let d = days.has(asOf) ? asOf : shift(asOf, -1), streak = 0; while (days.has(d)) { streak++; d = shift(d, -1); } out.streak = streak;
    // 기록을 시작한 지 2주가 지나야 "평소"를 말해요. 평소는 앞선 최대 4주의 한 주 평균이에요.
    const weeks = Math.min(4, Math.floor((old - 7) / 7));
    if (weeks < 1) out.recent = {need:14 - old, have:old};
    else { const now = total(between(rows, shift(asOf, -6), asOf), 'min'), past = total(between(rows, shift(asOf, -6 - weeks * 7), shift(asOf, -7)), 'min') / weeks; out.recent = {now, past, weeks, diff:now - past}; }
    const span = Math.min(84, Math.floor(old / 7) * 7), used = between(rows, shift(asOf, 1 - span), asOf), used2 = new Set(used.map(x => x.date));
    if (span < 28 || used2.size < 10) out.week = {need:Math.max(10 - used2.size, 1), have:Math.min(used2.size, 9)};
    else {
      const list = [1, 2, 3, 4, 5, 6, 0].map(day => { const xs = used.filter(x => weekday(x.date) === day); return {day, name:WEEKDAYS[day], times:new Set(xs.map(x => x.date)).size, value:total(xs, 'min') / (span / 7)}; }), sorted = [...list].sort((a, b) => b.value - a.value), mean = avg(list.map(x => x.value));
      out.week = {days:list, best:sorted[0], weeks:span / 7, clear:sorted[0].value >= mean * 1.4 && sorted[0].times >= 3};
    }
    const month = between(rows, shift(asOf, -29), asOf), by = new Map(); for (const x of month) by.set(x.subject, (by.get(x.subject) || 0) + x.min);
    out.subjects = {total:total(month, 'min'), list:[...by].map(([name, min]) => ({name, min})).sort((a, b) => b.min - a.min)};
    return out;
  }
  // 퀴즈: 가장 최근에 푼 과목 안에서만 견줘요 (과목이 다르면 어려운 정도도 달라서요)
  function quizTrend(quizzes, asOf) {
    const rows = (Array.isArray(quizzes) ? quizzes : []).filter(q => q && isDay(q.date) && q.date <= asOf && q.total > 0 && q.correct >= 0 && q.correct <= q.total).sort((a, b) => a.date.localeCompare(b.date)), last = rows.at(-1);
    if (!last) return {need:4, have:0};
    const same = rows.filter(q => q.subject === last.subject); if (same.length < 4) return {need:4 - same.length, have:same.length, name:last.subject};
    const half = Math.min(5, Math.floor(same.length / 2)), rate = xs => total(xs, 'correct') / total(xs, 'total') * 100;
    const now = rate(same.slice(-half)), past = rate(same.slice(-half * 2, -half)); return {name:last.subject, date:last.date, now, past, diff:now - past, half};
  }

  // ---------- 독서 ----------
  function analyseReading({books, goal, asOf}) {
    const all = Array.isArray(books) ? books : [], read = all.filter(b => b && b.status === 'read' && isDay(b.completedDate) && b.completedDate <= asOf).map(b => ({date:b.completedDate, topic:String(b.topic || '').trim() || '기타', rating:Number(b.rating) > 0 ? Number(b.rating) : null})).sort((a, b) => a.date.localeCompare(b.date));
    const wish = all.filter(b => b && b.status !== 'read'), out = {count:read.length, wish:wish.length, last:read.at(-1)?.date || ''}, year = asOf.slice(0, 4), recent = between(read, shift(asOf, -179), asOf);
    const so = read.filter(b => b.date.startsWith(year)).length, left = (at(year + '-12-31') - at(asOf)) / DAY;
    if (recent.length < 3) out.pace = {need:3 - recent.length, have:recent.length};
    else {
      // 속도는 최근 반년 기준. 기록을 시작한 지 반년이 안 됐으면 시작한 날부터 재요.
      const days = Math.max(30, Math.min(180, (at(asOf) - at(read[0].date)) / DAY + 1)), perDay = recent.length / days;
      out.pace = {perDay, every:1 / perDay, soFar:so, end:Math.floor(so + perDay * left + 1e-9), left, goal, recent:recent.length, days:Math.round(days)};
    }
    const topics = new Map(); for (const b of read) { const t = topics.get(b.topic) || {name:b.topic, count:0, rated:[]}; t.count++; if (b.rating) t.rated.push(b.rating); topics.set(b.topic, t); }
    const list = [...topics.values()].map(t => ({name:t.name, count:t.count, rating:t.rated.length >= 2 ? avg(t.rated) : null})).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko'));
    const rated = list.filter(t => t.rating !== null).sort((a, b) => b.rating - a.rating);
    out.taste = read.length < 5 ? {need:5 - read.length, have:read.length} : {list, kind:rated.length >= 2 && rated[0].rating - rated.at(-1).rating >= .3 ? rated[0] : null};
    const waiting = wish.map(b => ({title:String(b.title || '').trim(), since:Number.isFinite(Date.parse(b.createdAt)) ? iso(Date.parse(b.createdAt) + 9 * 3600000) : ''})).filter(b => b.title && b.since && b.since <= asOf).sort((a, b) => a.since.localeCompare(b.since))[0];
    if (waiting) out.oldest = {title:waiting.title, days:(at(asOf) - at(waiting.since)) / DAY};
    return out;
  }

  // ---------- 공부·독서 카드 ----------
  function studyLine(r) {
    if (!r.count) return '체크인 한 번이면 제가 흐름을 찾아 드릴게요';
    if (r.streak >= 3) return r.streak + '일째 이어서 공부하고 있어요';
    const x = r.recent; if (x.need) return '조금만 더 모이면 평소와 견줘 드릴게요';
    if (!x.now) return '이번 주는 쉬어 가는 중이에요, 10분부터 어때요?';
    return Math.abs(x.diff) < 10 ? '요즘 일주일, 평소만큼 꾸준해요' : '요즘 일주일, 평소보다 ' + minutes(Math.abs(x.diff)) + (x.diff > 0 ? ' 더 공부하셨어요' : ' 덜 공부하셨어요');
  }
  function studyCards(r) {
    const x = r.recent, w = r.week, s = r.subjects, q = r.quiz;
    const recent = !x || x.need ? waiting('최근 7일', x ? x.have : 0, 14, '체크인을 시작하고 2주가 지나면 견줘요')
      : card('', '최근 7일', minutes(x.now), pair([{name:'최근 7일', size:x.now, text:minutes(x.now), on:true}, {name:'평소', size:x.past, text:minutes(x.past)}]), '앞선 ' + x.weeks + '주의 한 주 평균과 비교');
    const top = w?.days ? Math.max(...w.days.map(d => d.value), 1) : 1;
    const week = !w || w.need ? waiting('공부가 잘되는 요일', w ? w.have : 0, 10, '4주 동안 10일만 공부하면 보여요')
      : card('', '공부가 잘되는 요일', w.clear ? w.best.name + '요일에 가장 많이' : '요일 차이 없음', '<div class="ins-week">' + w.days.map(d => '<div class="' + (w.clear && d === w.best ? 'is-best' : '') + '" title="' + d.name + '요일 하루 평균 ' + minutes(d.value) + '"><i style="height:' + (d.value / top * 100).toFixed(0) + '%"></i><span>' + d.name + '</span></div>').join('') + '</div>', '최근 ' + w.weeks + '주 · ' + w.best.name + '요일 평균 ' + minutes(w.best.value));
    const subject = !s || !s.list.length ? waiting('무엇을 했나', 0, 1, '최근 한 달 체크인이 있으면 보여요')
      : card('', '무엇을 했나', s.list.length === 1 ? '한 과목에 집중' : '1등이 ' + Math.round(s.list[0].min / s.total * 100) + '%', vs(s.list.slice(0, 3).map(v => ({name:v.name, text:minutes(v.min)}))), '최근 30일 · 모두 ' + minutes(s.total));
    const quiz = q.need ? waiting('퀴즈 실력', q.have, 4, '같은 과목 퀴즈 ' + q.need + '번만 더 풀면 보여요')
      : card('', '퀴즈 실력', Math.abs(q.diff) < 3 ? '비슷하게 유지 중' : Math.round(Math.abs(q.diff)) + '점 ' + (q.diff > 0 ? '올랐어요' : '내려갔어요'), pair([{name:'최근 ' + q.half + '번', size:q.now, text:Math.round(q.now) + '점', on:true}, {name:'그 전', size:q.past, text:Math.round(q.past) + '점'}]), esc(q.name) + ' 퀴즈끼리 비교');
    return [recent, week, subject, quiz];
  }
  function readingLine(r, asOf) {
    const p = r.pace; if (!r.count) return '완독한 책을 남기면 제가 흐름을 찾아 드릴게요';
    if (p.need) return '최근 반년 완독이 ' + p.need + '권 더 모이면 속도를 알려 드릴게요';
    if (p.soFar >= p.goal) return '올해 목표 ' + p.goal + '권, 벌써 넘으셨어요';
    return p.left < 1 ? '올해는 ' + p.soFar + '권으로 마무리예요' : '이 속도면 올해 ' + p.end + '권쯤 읽어요' + (p.end >= p.goal ? ', 목표에 닿아요' : '');
  }
  function readingCards(r, asOf) {
    const p = r.pace, t = r.taste;
    const year = p.need ? waiting('올해 예상', p.have, 3, '최근 반년 완독이 ' + p.need + '권 더 필요해요')
      : card('', '올해 예상', '약 ' + p.end + '권', pair([{name:'지금까지', size:p.soFar, text:p.soFar + '권', on:true}, {name:'연말 예상', size:p.end, text:p.end + '권', on:true}, {name:'목표', size:p.goal, text:p.goal + '권'}]), '요즘 약 ' + Math.max(1, Math.round(p.every)) + '일에 한 권 · ' + p.left + '일 남음');
    const taste = t.need ? waiting('좋아하는 장르', t.have, 5, '완독 ' + t.need + '권만 더 모이면 보여요')
      : card('', '좋아하는 장르', t.kind ? '별점 1등은 ' + esc(t.kind.name) : '가장 많이 읽은 건 ' + esc(t.list[0].name), vs(t.list.slice(0, 3).map(x => ({name:x.name, sub:x.rating === null ? '' : '평균 ★' + x.rating.toFixed(1), text:x.count + '권'}))), '별점은 두 권 이상 매긴 장르만');
    const months = p.need || !r.wish ? null : r.wish * p.every / 30.4;
    const wait = !r.wish ? card('', '기다리는 책', '읽기 목록이 비었어요', '', '읽고 싶은 책을 담아 두면 세어 드려요')
      : card('', '기다리는 책', r.wish + '권', r.oldest && r.oldest.days >= 14 ? vs([{name:r.oldest.title, sub:'가장 오래 기다렸어요', text:r.oldest.days + '일째'}]) : '', months === null ? '속도가 나오면 몇 달치인지 알려 드려요' : months < 1 ? '지금 속도면 한 달 안에 다 읽어요' : '지금 속도면 약 ' + Math.round(months) + '달치예요');
    return [year, taste, wait];
  }
  const personSheet = (who, small, line, cards) => moneySheet(small, line, cards).replace('chibi-jieun-v1', 'chibi-' + who + '-v1');
  const studySheet = r => personSheet('yoonseul', '윤슬의 공부 분석 한 장', studyLine(r), studyCards(r));
  const readingSheet = (r, asOf) => personSheet('minji', '민지의 독서 분석 한 장', readingLine(r, asOf), readingCards(r, asOf));

  // ---------- 이번 주의 발견: 여섯 장에서 뚜렷한 것만 최대 3개 (한 기록에서 하나씩) ----------
  // 달라진 것(change)이 먼저예요. 늘 같은 습관(habit)은 주마다 돌아가며 빈자리만 채워요.
  function findings({walk, ledger, asset, study, reading, asOf}) {
    const list = [], add = (go, who, name, kind, score, big, note) => list.push({go, who, name, kind, score:Math.min(1, score), big, note});
    const x = walk?.recent, w = walk?.week, l = walk?.link, t = walk?.trend;
    if (x && !x.need && Math.abs(x.rate) >= 10) add('exercise', 'naeun', '운동', 'change', Math.abs(x.rate) / 50, '평소보다 ' + Math.round(Math.abs(x.rate)) + '% ' + (x.rate > 0 ? '더' : '덜') + ' 걸었어요', '최근 7일 하루 평균 ' + steps(round100(x.now)));
    if (w?.clear) add('exercise', 'naeun', '운동', 'habit', 0, w.best.name + '요일에 가장 많이 걸어요', w.worst.name + '요일보다 하루 ' + steps(round100(w.best.value - w.worst.value)) + ' 많아요');
    if (l?.clear && l.gap < 0) add('diet', 'naeun', '체중', 'habit', 0, '더 걸은 주에 체중이 더 줄었어요', (l.high.weeks + l.low.weeks) + '주 비교 · 다른 이유도 있을 수 있어요');
    // 다시 재지 않은 지 2주가 넘으면 "요즘"이라고 말하지 않아요.
    if (t?.week !== undefined && Math.abs(t.week) >= .2 && t.last.date >= shift(asOf, -13)) add('diet', 'naeun', '체중', 'change', Math.abs(t.week), '일주일에 ' + kg(Math.abs(t.week)) + '씩 ' + (t.week < 0 ? '줄고' : '늘고') + ' 있어요', t.eta ? '이 흐름이면 ' + korean(t.eta) + '쯤 목표' : '최근 6주 흐름');
    if (ledger?.fresh && !ledger.need && ledger.count) {
      const up = ledger.up[0], down = ledger.down[0], top = up && down ? (up.diff >= -down.diff ? up : down) : up || down, base = Math.max(ledger.usual, 1);
      if (top && Math.abs(top.diff) >= 30000) add('ledger', 'jieun', '가계부', 'change', Math.abs(top.diff) / base * 5, top.name + ', 평소보다 ' + man(top.diff) + (top.diff > 0 ? ' 더 썼어요' : ' 덜 썼어요'), monthName(ledger.month) + (ledger.open ? ' 지금까지' : ' 결산') + ' · 평소 ' + man(top.usual));
      if (ledger.days?.clear) add('ledger', 'jieun', '가계부', 'habit', 0, ledger.days.best.name + '요일에 돈을 가장 많이 써요', '최근 3달 · 하루 ' + man(ledger.days.best.value));
    }
    if (asset?.fresh && asset.prev) {
      const diff = asset.last.total - asset.prev.total, rate = asset.prev.total > 0 ? diff / asset.prev.total * 100 : 0, goal = asset.pace;
      if (Math.abs(rate) >= 3) add('asset', 'jieun', '자산', 'change', Math.abs(rate) / 15, '자산이 ' + Math.abs(rate).toFixed(1) + '% ' + (rate > 0 ? '늘었어요' : '줄었어요'), monthName(asset.prev.period) + ' 기록과 비교 · 넣은 돈 포함');
      if (goal?.wait && goal.wait <= 12) add('asset', 'jieun', '자산', 'habit', 0, '다음 고지까지 약 ' + goal.wait + '달', man(goal.goal) + ' · 지금 속도가 이어진다면');
    }
    const s = study?.recent, q = study?.quiz;
    if (study?.streak >= 3) add('study', 'yoonseul', '공부', 'change', .3 + study.streak / 20, study.streak + '일째 이어서 공부 중이에요', s && !s.need ? '최근 7일 ' + minutes(s.now) : '오늘도 10분이면 이어져요');
    else if (s && !s.need && s.now && Math.abs(s.diff) >= 30) add('study', 'yoonseul', '공부', 'change', Math.abs(s.diff) / 180, '평소보다 ' + minutes(Math.abs(s.diff)) + (s.diff > 0 ? ' 더 공부했어요' : ' 덜 공부했어요'), '최근 7일 ' + minutes(s.now));
    if (q && !q.need && q.date >= shift(asOf, -13) && Math.abs(q.diff) >= 8) add('study', 'yoonseul', '공부', 'change', Math.abs(q.diff) / 30, '퀴즈 점수가 ' + Math.round(Math.abs(q.diff)) + '점 ' + (q.diff > 0 ? '올랐어요' : '내려갔어요'), q.name + ' · 최근 ' + q.half + '번 평균 ' + Math.round(q.now) + '점');
    if (study?.week?.clear) add('study', 'yoonseul', '공부', 'habit', 0, study.week.best.name + '요일에 공부가 잘돼요', '최근 ' + study.week.weeks + '주 기록');
    const p = reading?.pace, o = reading?.oldest;
    if (p && !p.need && p.soFar > 0 && reading.last >= shift(asOf, -6)) add('reading', 'minji', '독서', 'change', .45, '이번 주에 올해 ' + p.soFar + '권째를 끝냈어요', '약 ' + Math.max(1, Math.round(p.every)) + '일에 한 권 읽는 중');
    if (reading?.taste?.kind) add('reading', 'minji', '독서', 'habit', 0, reading.taste.kind.name + '에 별점이 후해요', '평균 ★' + reading.taste.kind.rating.toFixed(1));
    if (o?.days >= 60) add('reading', 'minji', '독서', 'habit', 0, o.days + '일째 기다리는 책이 있어요', o.title);
    const turn = Math.floor(at(monday(asOf)) / DAY / 7), habits = list.filter(f => f.kind === 'habit'), rest = habits.map((_, i) => habits[(i + turn) % habits.length]);
    const out = [], seen = new Set();
    for (const f of [...list.filter(f => f.kind === 'change').sort((a, b) => b.score - a.score), ...rest]) { if (out.length === 3) break; if (!seen.has(f.go)) { seen.add(f.go); out.push(f); } }
    return out;
  }
  const findsSheet = list => !list.length ? '' : '<h3>이번 주의 발견</h3><div class="ins-finds">' + list.map(f => '<button type="button" data-ins-go="' + f.go + '"><img src="./content/ads/chibi-' + f.who + '-v1.webp" alt="" width="64" height="64" loading="lazy"><span><small>' + f.name + '</small><b>' + esc(f.big) + '</b><em>' + esc(f.note) + '</em></span></button>').join('') + '</div>';

  // ---------- 1년 전 오늘: 앞뒤 3일까지 찾고, 없으면 2·3년 전 → 반년 전 → 100일 전 순서로 넘어가요 ----------
  const yearsAgo = (date, n) => { const y = Number(date.slice(0, 4)) - n, d = y + date.slice(4); return isDay(d) ? d : y + '-02-28'; };
  function memory({books, movies, trips, places, certificates, diaries, exercise, asOf}) {
    const rows = [], list = xs => Array.isArray(xs) ? xs.filter(Boolean) : [], star = v => Number(v) > 0 ? '★' + Number(v).toFixed(1) : '';
    const add = (go, who, date, end, big, note, item, light) => { if (isDay(date) && date < asOf) rows.push({go, who, date, end:isDay(end) && end > date ? end : date, big, note, item, light}); };
    for (const x of list(trips)) if (x.name || x.destination) add('travel', 'sooyeon', x.startDate, x.endDate, (x.name || x.destination) + ', 여행 중이었어요', x.name && x.destination ? x.destination : '');
    for (const x of list(certificates)) if (x.status === 'pass' && x.name) add('certificate', 'hina', x.resultDate || x.examDate, '', x.name + ', 합격한 날이에요', '');
    for (const x of list(books)) if (x.status === 'read' && x.title) add('reading', 'minji', x.completedDate, '', '『' + x.title + '』 다 읽었어요', star(x.rating), x);
    for (const x of list(movies)) if (x.status === 'watched' && x.title) add('movie', 'haru', x.watchedDate, '', '「' + x.title + '」 봤어요', star(x.rating), x);
    for (const x of list(places)) if (x.name) add(/맛집|음식|식당|카페/.test(x.type || '') ? 'food' : 'travel', /맛집|음식|식당|카페/.test(x.type || '') ? 'yuna' : 'sooyeon', x.visitDate, '', x.name + ', 다녀왔어요', [x.location, star(x.rating)].filter(Boolean).join(' · '));
    // 일기는 내용도 제목도 꺼내지 않아요. 걸음과 일기는 다른 기록이 없을 때만 나와요.
    for (const x of list(diaries)) add('diary', 'hani', x.date, '', '일기를 남긴 날이에요', '눌러서 다시 읽기', null, true);
    for (const x of daily(exercise, 'steps', asOf)) if (x.value >= 10000) add('exercise', 'naeun', x.date, '', steps(x.value) + '를 걸은 날이에요', '', null, true);
    for (const [name, day] of [['1년 전', yearsAgo(asOf, 1)], ['2년 전', yearsAgo(asOf, 2)], ['3년 전', yearsAgo(asOf, 3)], ['반년 전', shift(asOf, -182)], ['100일 전', shift(asOf, -100)]]) {
      const near = rows.filter(x => x.date <= shift(day, 3) && x.end >= shift(day, -3)), exact = near.filter(x => x.date <= day && day <= x.end), pool = [exact.filter(x => !x.light), near.filter(x => !x.light), exact, near].find(xs => xs.length);
      // 여러 개면 날마다 돌아가며 하나씩 (같은 날에는 그대로)
      if (pool) { const x = pool[at(asOf) / DAY % pool.length], same = x.date <= day && day <= x.end; return {...x, when:name + (same ? ' 오늘' : ' 이맘때'), day:same ? day : x.date}; }
    }
    return null;
  }
  const memorySheet = m => '<button type="button" class="ins-memory" data-ins-go="' + m.go + '"><img src="./content/ads/chibi-' + m.who + '-v1.webp" alt="" width="64" height="64"><span><small>' + m.when + ' · ' + m.day.slice(0, 4) + '년 ' + korean(m.day) + '</small><b>' + esc(m.big) + '</b>' + (m.note ? '<em>' + esc(m.note) + '</em>' : '') + '</span></button>';

  // ---------- 회장님의 별점 재판 (12/23): 별점이 다른 두 기록 중 더 준 쪽 맞히기. 하루 최대 5건, 저장 없음 ----------
  const COURT_DAILY = 5;
  function courtCases({books, movies, places, spends, day}) {
    const list = xs => Array.isArray(xs) ? xs.filter(x => x && typeof x === 'object') : [], kinds = [];
    const add = (kind, icon, who, question, rows) => {
      // 같은 이름은 가장 최근 것 하나만. 점수가 두 가지 이상일 때만 사건이 돼요.
      const by = new Map(); for (const x of rows.filter(x => x.name && x.score > 0 && isDay(x.date) && x.date <= day).sort((a, b) => a.date.localeCompare(b.date))) by.set(x.name, x);
      const all = [...by.values()]; if (new Set(all.map(x => x.score)).size > 1) kinds.push({kind, icon, who, question, all});
    };
    const star = '어느 쪽에 별을 더 줬을까요?', text = v => String(v || '').trim();
    add('책', '📚', 'minji', star, list(books).filter(x => x.status === 'read').map(x => ({name:text(x.title), score:Number(x.rating) || 0, date:x.completedDate || x.readDate, item:x, field:'cover'})));
    add('영화·드라마', '🎬', 'minji', star, list(movies).filter(x => x.status === 'watched').map(x => ({name:text(x.title), score:Number(x.rating) || 0, date:x.watchedDate, item:x, field:'poster'})));
    add('맛집', '🍽️', 'yuna', star, list(places).filter(x => /맛집|음식|식당|카페/.test(x.type || '')).map(x => ({name:text(x.name), score:Number(x.rating) || 0, date:x.visitDate})));
    add('소비', '🧾', 'haru', '마지막 후기에서 더 만족한 쪽은?', list(spends).map(x => { const r = list(x.reviews).filter(v => isDay(v.date) && v.date <= day).sort((a, b) => a.date.localeCompare(b.date)), last = r.at(-1); return {name:text(x.name), score:last ? Number(last.score) || 0 : 0, date:last?.date, first:r.length > 1 && Number(r[0].score) !== Number(last.score) ? Number(r[0].score) : 0}; }));
    let seed = 2166136261; for (const c of day + '|court') seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
    const next = size => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % size; }, out = [], seen = new Set();
    for (let tries = 0; kinds.length && out.length < COURT_DAILY && tries < 60; tries++) {
      const k = kinds[(at(day) / DAY + tries) % kinds.length], a = k.all[next(k.all.length)], foes = k.all.filter(x => x.score !== a.score && !seen.has(k.kind + [a.name, x.name].sort().join('|')));
      if (!foes.length) continue;
      const b = foes[next(foes.length)]; seen.add(k.kind + [a.name, b.name].sort().join('|'));
      out.push({kind:k.kind, icon:k.icon, who:k.who, question:k.question, sides:[a, b], answer:a.score > b.score ? 0 : 1, gap:Math.abs(a.score - b.score)});
    }
    return out;
  }
  // 표지는 나중에 도착할 수 있어서 그릴 때마다 물어봐요
  const court = (day = today()) => typeof state !== 'object' || !state ? [] : courtCases({books:state.books, movies:state.movies, places:state.travelPlaces, spends:state.spendReviews, day}).map(c => ({...c, sides:c.sides.map(({item, field, ...x}) => ({...x, image:() => item && typeof mediaImage === 'function' ? mediaImage(item, field) || '' : ''}))}));

  // ---------- 화면에 붙이기 (자리는 한 번만 만들고 내용만 바꿔요) ----------
  const $ = id => document.getElementById(id);
  function slot(id, tag, cls, label, place) { let el = $(id); if (!el) { el = document.createElement(tag); el.id = id; el.className = cls; if (label) el.setAttribute('aria-label', label); place(el); } return el; }
  function fill(el, html) { if (el.dataset.html === html) return; el.innerHTML = html; const again = el.dataset.html !== undefined; el.dataset.html = html; if (again && el.classList.contains('ins-react')) { el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new'); } }
  function target() {
    try { const goal = weightJourneyData(state.body, state.goalRegistry, state.profile?.heightCm)?.target; if (goal > 0) return goal; } catch { /* 목표가 없으면 아래 1차·2차 목표를 써요 */ }
    const now = daily(state.body, 'weight', today()).at(-1)?.value, list = [state.goals?.weight1, state.goals?.weight2].map(Number).filter(v => v > 0);
    return list.find(v => !now || v < now) || list.at(-1) || null;
  }
  const ledgerMonths = () => ledgerSorted().map(m => { const p = m.periodStart && m.periodEnd ? m : ledgerSettlementPeriod(m.month); return {month:m.month, start:p.periodStart, end:p.periodEnd, target:ledgerCalc(m).targetT, items:m.items}; });
  const assetMonths = () => { const flows = state.investmentCashFlows || []; return officialBrokerSorted().map(s => { const c = brokerCalc(s); return {period:s.period, total:c.total, pnl:c.pnl, flow:c.flow.net, flowKnown:c.flow.net !== 0 || flows.some(x => (x.date || '').startsWith(s.period)), holdings:brokerAggregatedHoldings(s).map(h => ({key:h.key, name:h.name, evaluation:h.evaluation, pnl:h.pnl}))}; }); };
  const studyNow = asOf => { const names = new Map((state.learningProjects || []).map(p => [p.id, p.name])), quizzes = (state.learningQuizzes || []).filter(q => q?.status === 'completed' && Number.isFinite(Date.parse(q.completedAt))).map(q => { const all = Number(q.total) || (q.questions || []).length; return {date:iso(Date.parse(q.completedAt) + 9 * 3600000), subject:names.get(q.projectId) || '퀴즈', total:all, correct:q.correctCount != null ? Number(q.correctCount) : q.score != null ? all * Number(q.score) / 100 : NaN}; }); return analyseStudy({checkins:state.studyCheckins, quizzes, asOf}); };
  const readingNow = asOf => analyseReading({books:state.books, goal:Math.max(1, Math.round(Number(state.goals?.readingAnnual) || Number(state.goals?.reading) || 30)), asOf});
  function refreshMoney() {
    if (typeof state !== 'object' || !state) return;
    const board = document.querySelector('#ledgerMonthly>.ledger-market-board'), grid = document.querySelector('#assetOverviewPanel>.grid');
    if (board) {
      fill(slot('insight-ledger', 'section', 'card full insight-sheet', '분석 한 장', el => board.before(el)), ledgerSheet(analyseLedger({months:ledgerMonths(), month:ledgerCurrentMonthKey(), asOf:today()})));
    }
    if (grid) {
      fill(slot('insight-asset', 'section', 'card full insight-sheet', '분석 한 장', el => grid.prepend(el)), assetSheet(analyseAsset({months:assetMonths()})));
    }
  }
  function refreshLearning() {
    if (typeof state !== 'object' || !state) return;
    const past = !!globalThis.haniYearPast?.(), asOf = today(), check = $('studyCheckin'), grid = document.querySelector('#reading>.grid');
    if (check) {
      const panel = slot('insight-study', 'section', 'card insight-sheet', '분석 한 장', el => check.after(el)); panel.hidden = past;
      if (!past) fill(panel, studySheet(studyNow(asOf)));
    }
    if (grid) {
      const panel = slot('insight-reading', 'section', 'card full insight-sheet', '분석 한 장', el => grid.prepend(el)); panel.hidden = past;
      if (!past) fill(panel, readingSheet(readingNow(asOf), asOf));
    }
  }
  // 대시보드 · 하니 데일리 바로 아래. 뚜렷한 발견이 없으면 자리째 숨겨요.
  function refreshFinds(walk, asOf) {
    const after = $('homeDaily'); if (!after) return;
    const panel = slot('homeFinds', 'section', 'card insight-sheet home-finds', '이번 주의 발견', el => after.after(el)); if (!walk) { panel.hidden = true; return; }
    const ledgers = ledgerMonths(), ledger = analyseLedger({months:ledgers, month:asOf.slice(0, 7) > (ledgers.at(-1)?.month || '') ? asOf.slice(0, 7) : ledgers.reduce((a, m) => m.month > a ? m.month : a, ''), asOf}), asset = analyseAsset({months:assetMonths()});
    // 지난 결산·지난 투자 기록은 한 달 반까지만 "요즘 이야기"로 봐요.
    ledger.fresh = !!ledger.count && ledgers.some(m => m.month === ledger.month && m.end >= shift(asOf, -45)); asset.fresh = !!asset.count && monthNo(asOf) - monthNo(asset.last.period) <= 1;
    const list = findings({walk, ledger, asset, study:studyNow(asOf), reading:readingNow(asOf), asOf}), past = memory({books:state.books, movies:state.movies, trips:state.travelTrips, places:state.travelPlaces, certificates:state.certificates, diaries:state.diaries, exercise:state.exercise, asOf}); panel.hidden = !list.length && !past; if (panel.hidden) return;
    panel.onclick = event => { const go = event.target.closest('[data-ins-go]')?.dataset.insGo; if (go) showView(go); };
    fill(panel, findsSheet(list) + (past ? memorySheet(past) : ''));
    // 책 표지나 포스터가 있으면 치비 대신 그 그림을 보여 줘요.
    const cover = past?.item && mediaImage(past.item, past.go === 'reading' ? 'cover' : 'poster'), art = panel.querySelector('.ins-memory img'); if (cover && art.getAttribute('src') !== cover) { art.src = cover; art.className = 'is-cover'; }
  }
  function refresh() {
    refreshMoney();
    refreshLearning();
    if (typeof state !== 'object' || !state) return;
    const past = !!globalThis.haniYearPast?.(), asOf = today(), r = past ? null : analyse({exercise:state.exercise, body:state.body, target:target(), asOf});
    try { refreshFinds(r, asOf); } catch (error) { console.warn('finds', error); }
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
  window.HaniInsight = Object.freeze({refresh, refreshMoney, court, courtCases, memory, memorySheet, findings, findsSheet, analyseStudy, analyseReading, studySheet, readingSheet, analyseLedger, analyseAsset, ledgerSheet, assetSheet, analyse, walkLine, bodyLine, walkReaction, weighReaction, sheet});
  try { refresh(); } catch (error) { console.warn('insight', error); }
})();
/* 나의 별자리 — 마일스톤 탭 맨 위. 이미 적은 기록을 읽어 하루에 별 하나를 켜요. 저장 없음. */
(() => {
  'use strict';
  const DAY = 86400000, rows = v => Array.isArray(v) ? v : [];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v);
  const num = d => Date.parse(d + 'T00:00:00Z') / DAY, iso = n => new Date(n * DAY).toISOString().slice(0, 10);
  // 시각이 붙은 값은 한국 날짜로 바꿔요. 날짜를 모르면 세지 않아요.
  const dayOf = v => { const s = String(v || ''); if (isDay(s)) return s; const t = Date.parse(s); return Number.isFinite(t) ? new Date(t + 32400000).toISOString().slice(0, 10) : ''; };
  const hash = n => { let x = Math.imul(n ^ 0x9e3779b9, 0x45d9f3b); x ^= x >>> 15; x = Math.imul(x, 0x45d9f3b); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const KINDS = [
    ['move', '🏃', '운동·걸음', '일', s => rows(s.exercise).filter(r => Number(r?.steps) > 0 || r?.strength === true).map(r => r.date)],
    ['body', '⚖️', '체중', '번', s => rows(s.body).filter(r => Number(r?.weight) > 0).map(r => r.date)],
    ['morning', '☀️', '모닝루틴', '일', s => rows(s.morningRoutine).filter(r => rows(r?.items).some(i => i?.done)).map(r => r.date)],
    ['study', '✏️', '공부', '일', s => [...rows(s.studyCheckins).map(r => r?.date), ...rows(s.learningQuizzes).filter(q => q?.status === 'completed').map(q => q.completedAt)]],
    ['book', '📚', '다 읽은 책', '권', s => rows(s.books).filter(b => b?.status === 'read').map(b => b.completedDate || b.readDate)],
    ['movie', '🎬', '본 영화', '편', s => rows(s.movies).filter(m => m?.status === 'watched').map(m => m.watchedDate)],
    ['diary', '📔', '일기', '편', s => rows(s.diaries).filter(d => String(d?.content || '').trim()).map(d => d.date)]
  ];
  const PER_ITEM = new Set(['book', 'movie']);
  const SIGNS = {move:'달리기자리', body:'저울자리', morning:'아침해자리', study:'연필자리', book:'책갈피자리', movie:'필름자리', diary:'일기장자리'};
  // 책과 영화만 제목을 보여 줘요. 일기는 적었다는 것만 말하고 내용은 꺼내지 않아요.
  const TITLES = {book:s => rows(s.books).filter(b => b?.status === 'read').map(b => [b.completedDate || b.readDate, b.title]), movie:s => rows(s.movies).filter(m => m?.status === 'watched').map(m => [m.watchedDate, m.title])};
  function dayDetail(saved, day) {
    return KINDS.flatMap(([id, icon, label, , pick]) => {
      if (TITLES[id]) return TITLES[id](saved || {}).filter(([d]) => dayOf(d) === day).map(([, title]) => ({icon, text:String(title || '').trim() || label}));
      return pick(saved || {}).some(d => dayOf(d) === day) ? [{icon, text:label}] : [];
    });
  }

  function project(state, year, today, milestones) {
    const days = new Map(), months = Array.from({length:12}, () => ({stars:0, kinds:{}}));
    for (const [id, , , , pick] of KINDS) {
      const list = pick(state || {}).map(dayOf).filter(d => d.startsWith(year) && d <= today);
      for (const d of PER_ITEM.has(id) ? list : new Set(list)) { const m = months[+d.slice(5, 7) - 1]; m.kinds[id] = (m.kinds[id] || 0) + 1; }
      for (const d of new Set(list)) days.set(d, (days.get(d) || 0) + 1);
    }
    for (const d of days.keys()) months[+d.slice(5, 7) - 1].stars++;
    const gold = milestones.filter(m => isDay(m.date) && m.date.startsWith(year) && m.date <= today).sort((a, b) => a.date.localeCompare(b.date));
    const top = months.reduce((best, m, i) => m.stars > months[best].stars ? i : best, 0);
    // 달마다 가장 밝은 별 하나. 이 별들을 이으면 그해의 별자리가 돼요.
    const brightest = months.map((_, i) => { let best = ''; for (const d of [...days.keys()].sort()) if (+d.slice(5, 7) - 1 === i && (!best || days.get(d) > days.get(best))) best = d; return best; });
    const sorted = [...days.keys()].sort(); let streak = {n:0, from:'', to:''}, run = 0;
    sorted.forEach((d, i) => { run = i && num(d) - num(sorted[i - 1]) === 1 ? run + 1 : 1; if (run > streak.n) streak = {n:run, from:iso(num(d) - run + 1), to:d}; });
    const total = id => months.reduce((sum, m) => sum + (m.kinds[id] || 0), 0), lead = KINDS.map(k => k[0]).reduce((a, b) => total(b) > total(a) ? b : a);
    return {year, today, days, months, gold, stars:days.size, top, brightest, streak, sign:days.size >= 10 ? SIGNS[lead] : '', stops:[...new Set([...sorted, ...gold.map(g => g.date)])].sort()};
  }

  const starPath = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return d + 'z'; };

  // 한 줄 = 여러 달. PC는 1년을 한 줄로, 휴대폰은 6개월씩 두 줄로 그려요.
  function band(view, from, to, W, H, picked, opt) {
    const y = view.year, start = num(`${y}-${String(from + 1).padStart(2, '0')}-01`), end = to === 11 ? num(`${+y + 1}-01-01`) : num(`${y}-${String(to + 2).padStart(2, '0')}-01`);
    const pad = opt.pad, X = n => pad + (n - start + .5) / (end - start) * (W - pad * 2), mid = H * .56;
    const Y = n => { const t = (n - start) / (end - start), w = (n + 3) % 7; return mid - Math.sin(t * Math.PI * 1.7 + opt.phase) * opt.wave + (w - 3) * opt.gap + (hash(n) - .5) * opt.gap * 1.1; };
    let dust = '', stars = '', labels = '', gold = '';
    for (let n = start; n < end; n++) {
      const d = iso(n), c = view.days.get(d) || 0, x = X(n).toFixed(1), yy = Y(n).toFixed(1), on = +d.slice(5, 7) - 1 === picked;
      if (!c) { dust += `<circle cx="${x}" cy="${yy}" r="${opt.r * .5}" opacity="${d > view.today ? .13 : .26}"/>`; continue; }
      const r = opt.r * [0, .95, 1.3, 1.65, 2][Math.min(4, c)];
      stars += `<circle class="hg-s${Math.min(4, c)}${on ? ' is-on' : ''}" data-d="${d}" cx="${x}" cy="${yy}" r="${r.toFixed(1)}"${c > 2 ? ` style="animation-delay:${(hash(n * 7) * 5).toFixed(1)}s"` : ''}/>`;
    }
    for (let m = from; m <= to; m++) {
      const a = num(`${y}-${String(m + 1).padStart(2, '0')}-01`), b = m === 11 ? num(`${+y + 1}-01-01`) : num(`${y}-${String(m + 2).padStart(2, '0')}-01`), x = (X(a) + X(b - 1)) / 2, w = X(b) - X(a), future = iso(a) > view.today;
      labels += `<g class="hg-m${m === picked ? ' is-on' : ''}${future ? ' is-later' : ''}"${future ? '' : ` data-hg-month="${m}" role="button" tabindex="0" aria-label="${m + 1}월, 별 ${view.months[m].stars}개"`}><rect x="${(X(a) - w / 60).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${H}" rx="14"/><text x="${x.toFixed(1)}" y="${H - opt.font * .8}" font-size="${opt.font}">${m + 1}월</text></g>`;
    }
    const haze = Array.from({length:41}, (_, i) => { const n = start + (end - start - 1) * i / 40, t = (n - start) / (end - start); return (i ? 'L' : 'M') + X(n).toFixed(1) + ' ' + (mid - Math.sin(t * Math.PI * 1.7 + opt.phase) * opt.wave).toFixed(1); }).join('');
    const last = [...view.days.keys()].sort().pop(), ln = last ? num(last) : -1;
    if (ln >= start && ln < end) { const x = X(ln).toFixed(1), yy = Y(ln).toFixed(1); stars += `<g class="hg-now"><circle cx="${x}" cy="${yy}" r="${opt.r * 5}"/><circle cx="${x}" cy="${yy}" r="${opt.r * 2.3}"/></g>`; }
    // 기록이 없는 달에서는 선이 끊겨요.
    let link = '', prev = -9;
    for (let m = from; m <= to; m++) { const d = view.brightest[m]; if (!d) continue; const n = num(d); link += (prev === m - 1 ? 'L' : 'M') + X(n).toFixed(1) + ' ' + Y(n).toFixed(1); prev = m; }
    const nodes = view.brightest.slice(from, to + 1).filter(Boolean).map(d => `<circle cx="${X(num(d)).toFixed(1)}" cy="${Y(num(d)).toFixed(1)}" r="${(opt.r * 2.1).toFixed(1)}"/>`).join('');
    const chosen = opt.day && num(opt.day) >= start && num(opt.day) < end ? `<circle class="hg-ring" cx="${X(num(opt.day)).toFixed(1)}" cy="${Y(num(opt.day)).toFixed(1)}" r="${opt.r * 4.6}"/>` : '';
    const lanes = [];
    for (const g of view.gold) {
      const n = num(g.date); if (n < start || n >= end) continue;
      const x = X(n), yy = Y(n), name = g.title.length > opt.max ? g.title.slice(0, opt.max - 1) + '…' : g.title, len = [...name].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1 : .56), 0) * opt.font + 14;
      const left = Math.max(6, Math.min(W - len - 6, x - len / 2)); let lane = 0; while (lanes[lane] !== undefined && lanes[lane] > left - 6) lane++; lanes[lane] = left + len;
      const ly = opt.font * 1.5 + lane * opt.font * 2;
      gold += `<g class="hg-g"><path class="hg-line" d="M${x.toFixed(1)} ${(ly + opt.font * .65).toFixed(1)}V${(yy - opt.r * 5).toFixed(1)}"/><circle class="hg-halo" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${opt.r * 7}"/><path class="hg-star" data-d="${g.date}" d="${starPath(x, yy, opt.r * 4)}"/><rect class="hg-tag" x="${left.toFixed(1)}" y="${(ly - opt.font * 1.05).toFixed(1)}" width="${len.toFixed(1)}" height="${opt.font * 1.7}" rx="${opt.font * .85}"/><text x="${(left + len / 2).toFixed(1)}" y="${(ly + opt.font * .16).toFixed(1)}" font-size="${opt.font}">${esc(name)}</text></g>`;
    }
    return `<svg class="hg-band" viewBox="0 0 ${W} ${H}" role="group" aria-label="${from + 1}월부터 ${to + 1}월까지의 별"><path class="hg-haze" d="${haze}" stroke-width="${opt.gap * 7}"/><path class="hg-haze" d="${haze}" stroke-width="${opt.gap * 3.4}"/>${labels}<g class="hg-dust">${dust}</g>${link.includes('L') ? `<g class="hg-link"><path d="${link}"/>${nodes}</g>` : ''}<g class="hg-stars">${stars}</g>${gold}${chosen}</svg>`;
  }

  const WEEK = '일월화수목금토';
  function dayFoot(view, day, detail) {
    const at = view.stops.indexOf(day), gold = view.gold.filter(g => g.date === day).map(g => `<span class="is-gold">🌟 ${esc(g.title)}</span>`).join('');
    const step = (go, text, label) => `<button type="button" data-hg-step="${go}" aria-label="${label}"${view.stops[at + go] ? '' : ' disabled'}>${text}</button>`;
    return `<b>${+day.slice(5, 7)}월 ${+day.slice(8)}일 (${WEEK[new Date(day + 'T00:00:00Z').getUTCDay()]})</b><span class="hg-steps">${step(-1, '‹', '앞 별')}${step(1, '›', '다음 별')}<button type="button" data-hg-step="0">${+day.slice(5, 7)}월 전체</button></span><div class="hg-chips">${gold}${detail.map(x => `<span>${x.icon} ${esc(x.text)}</span>`).join('')}</div>`;
  }

  function markup(view, picked, narrow, extra) {
    const day = extra.day || '';
    const m = view.months[picked], chips = KINDS.filter(k => m.kinds[k[0]]).map(k => `<span>${k[1]} ${k[2]} <b>${m.kinds[k[0]]}</b>${k[3]}</span>`).join('');
    const goldHere = view.gold.filter(g => +g.date.slice(5, 7) - 1 === picked).map(g => `<span class="is-gold">🌟 ${esc(g.title)}</span>`).join('');
    const sky = narrow
      ? band(view, 0, 5, 340, 190, picked, {pad:12, wave:16, gap:9.5, r:1.9, font:11, max:13, phase:.3, day}) + band(view, 6, 11, 340, 190, picked, {pad:12, wave:16, gap:9.5, r:1.9, font:11, max:13, phase:2, day})
      : band(view, 0, 11, 1000, 300, picked, {pad:18, wave:46, gap:16, r:3, font:13, max:18, phase:.4, day});
    const stat = (e, n, t, go) => `<button type="button" data-hg-go="${go}"><i>${e}</i><b>${n}</b><small>${t}</small></button>`;
    return `<div class="hg-head"><div><small>${esc(view.year)}${view.sign ? ' · ' + view.sign : ''}</small><h3>나의 별자리</h3></div><p><b>${view.stars}</b>개의 별${view.streak.n > 2 ? `<span class="hg-streak">가장 길게 ${view.streak.n}일 연속</span>` : ''}</p><div class="hg-stats">${stat('🏆', extra.milestones, '마일스톤', '[data-ms-list]')}${stat('🏅', extra.badges, '배지', '[data-life-badges]')}${extra.stickers === null ? stat('📮', extra.stamps, '출석 도장', '#attendanceBoard') : stat('🎟️', extra.stickers, '스티커', '#achieveAlbum')}</div></div><div class="hg-sky">${sky}</div>
<div class="hg-foot"><div class="hg-pick"><img src="./content/worlds/milestones/hani-award-v1.webp" alt="" width="96" height="96" loading="lazy"><div>${day ? dayFoot(view, day, extra.detail || []) : `<b>${picked + 1}월${picked === view.top && view.stars > 1 ? '<em>가장 반짝인 달</em>' : ''}</b><div class="hg-chips">${goldHere}${chips || '<span>아직 별이 없어요</span>'}</div>${view.stars ? '<p class="hg-hint">별을 누르면 그날 기록이 나와요</p>' : ''}`}</div></div></div>`;
  }

  const records = () => typeof state !== 'undefined' && state && typeof state === 'object' ? state : null;
  let pickedMonth = null, pickedYear = '', pickedDay = '', shown = null;
  const host = () => typeof document === 'undefined' ? null : document.querySelector('#milestones [data-ms-archive]');
  // 숫자는 각 기능이 이미 세는 값을 그대로 받아 써요. 하나가 없어도 별은 그려요.
  function context(saved) {
    const safe = (fn, fallback) => { try { return fn() ?? fallback; } catch (error) { console.warn('growth', error); return fallback; } };
    const now = safe(() => globalThis.today(), dayOf(new Date().toISOString())), year = String(safe(() => globalThis.haniYear(), now.slice(0, 4))), M = window.HaniMilestones, B = window.HaniLifeBadges;
    const list = [...safe(() => M.merged().items.filter(m => !M.isPending(m)), []), ...safe(() => B.milestones(saved), [])];
    return {now, year, list, badges:safe(() => B.project(saved).total, 0),
      stickers:safe(() => globalThis.stepWorldOn(), false) ? safe(() => globalThis.achieveEarned(year).size, 0) : null,
      stamps:safe(() => globalThis.haniStampCount(year), 0)};
  }
  function refresh() {
    const box = host(), saved = records(); if (!box || !saved || !document.getElementById('milestones').classList.contains('active')) return null;
    let slot = document.getElementById('growthSky');
    if (!slot) { slot = document.createElement('section'); slot.id = 'growthSky'; slot.className = 'hg'; slot.setAttribute('aria-label', '나의 별자리'); box.prepend(slot); }
    const c = context(saved), view = project(saved, c.year, c.now, c.list); if (pickedYear !== c.year) { pickedYear = c.year; pickedMonth = null; pickedDay = ''; }
    if (pickedDay && !view.stops.includes(pickedDay)) pickedDay = '';
    shown = view;
    const html = markup(view, pickedMonth ?? view.top, matchMedia('(max-width:760px)').matches, {...c, milestones:view.gold.length, day:pickedDay, detail:pickedDay ? dayDetail(saved, pickedDay) : []});
    if (slot.dataset.html !== html) {
      const held = document.activeElement?.closest?.('#growthSky [data-hg-month],#growthSky [data-hg-step]'), data = held?.dataset;
      slot.innerHTML = html; slot.dataset.html = html;
      if (data?.hgMonth !== undefined) slot.querySelector('[data-hg-month="' + data.hgMonth + '"]')?.focus({preventScroll:true});
      else if (data) (slot.querySelector('[data-hg-step="' + data.hgStep + '"]:not(:disabled)') || slot.querySelector('[data-hg-step]:not(:disabled)') || slot.querySelector('[data-hg-month="' + pickedMonth + '"]'))?.focus({preventScroll:true});
    }
    slot.onclick = choose; slot.onkeydown = choose;
    return view;
  }
  function pickDay(day) { pickedDay = day; if (day) pickedMonth = +day.slice(5, 7) - 1; refresh(); }
  // 별은 작아서 손가락 근처(20px)의 가장 가까운 별을 골라요. 별이 없으면 그 자리의 달을 골라요.
  function hit(event) {
    const band = event.target.closest('.hg-band'); if (!band || !event.clientX) return false;
    const reach = b => Math.hypot(b.left + b.width / 2 - event.clientX, b.top + b.height / 2 - event.clientY);
    let best = null, near = 20;
    for (const star of band.querySelectorAll('[data-d]')) { const gap = reach(star.getBoundingClientRect()) - (star.classList.contains('hg-star') ? 6 : 0); if (gap < near) { near = gap; best = star.dataset.d; } }
    if (best) { pickDay(best === pickedDay ? '' : best); return true; }
    const month = [...band.querySelectorAll('[data-hg-month]')].find(m => { const b = m.querySelector('rect').getBoundingClientRect(); return event.clientX >= b.left && event.clientX < b.right; });
    if (!month) return false;
    pickedMonth = Number(month.dataset.hgMonth); pickDay(''); return true;
  }
  function choose(event) {
    if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
    const month = event.target.closest('[data-hg-month]'), go = event.type === 'click' ? event.target.closest('[data-hg-go]') : null;
    if (go) { const stamp = go.dataset.hgGo === '#attendanceBoard'; if (stamp) globalThis.showView?.('home'); document.querySelector((stamp ? '' : '#milestones ') + go.dataset.hgGo)?.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    const step = event.type === 'click' ? event.target.closest('[data-hg-step]') : null;
    if (step) { const move = Number(step.dataset.hgStep); pickDay(move ? shown?.stops[shown.stops.indexOf(pickedDay) + move] || pickedDay : ''); return; }
    if (event.type === 'click' && hit(event)) return;
    if (!month) return;
    if (event.type === 'keydown') event.preventDefault();
    pickedMonth = Number(month.dataset.hgMonth); pickDay('');
  }
  window.HaniGrowth = Object.freeze({project, markup, dayDetail, refresh});
  if (typeof matchMedia === 'function') matchMedia('(max-width:760px)').addEventListener?.('change', refresh);
})();
