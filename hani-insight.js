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
  // 이번 달 만보: 날마다 1만 보(2) · 6천 보(1) · 그 아래(0) · 안 적음(null). 지난달은 같은 날짜까지만 견줘요
  function manbo(list, asOf) {
    const month = asOf.slice(0, 7), [y, m] = month.split('-').map(Number), today = Number(asOf.slice(8)), length = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const by = new Map(list.map(x => [x.date, x.value])), prev = iso(Date.UTC(y, m - 2, 1)).slice(0, 7);
    const days = Array.from({length}, (_, i) => { const date = month + '-' + String(i + 1).padStart(2, '0'), value = by.get(date) ?? null; return {n:i + 1, date, value, level:value === null ? null : value >= 10000 ? 2 : value >= 6000 ? 1 : 0, later:i + 1 > today}; });
    const past = list.filter(x => x.date.startsWith(prev) && Number(x.date.slice(8)) <= today);
    return {days, ten:days.filter(d => d.level === 2).length, six:days.filter(d => d.level >= 1).length, first:weekday(month + '-01'), prev:past.length ? past.filter(x => x.value >= 10000).length : null};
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
    return {walks:walks.length, weights:weights.length, latest:latestWalk(walks), recent:recentWalk(walks, asOf), week:weekdays(walks, asOf), month:monthEnd(walks, asOf), manbo:manbo(walks, asOf), trend:weightTrend(weights, target, asOf), link:link(walks, weights, asOf), makeup:makeup(body, asOf), lastWeight:weights.at(-1) || null, prevWeight:weights.at(-2) || null};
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
    const t = r.trend, m = r.makeup;
    // 몸 구성이 두 번 이상 있으면 체중보다 근육과 지방을 먼저 말해요.
    if (m && !m.need && m.fat < -.05 && m.muscle > -.5) return m.muscle >= .25 ? `근육은 늘고 지방은 ${kg(-m.fat)} 줄었어요` : `근육을 지키면서 지방이 ${kg(-m.fat)} 줄었어요`;
    if (m && !m.need && m.muscle <= -.5) return `근육이 ${kg(-m.muscle)} 줄었어요. 근력운동을 챙길 때예요`;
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
  function manboCard(r, asOf) {
    const m = r.manbo, gap = m.prev === null ? null : m.ten - m.prev;
    const cells = m.days.map((d, i) => `<i class="${d.later ? 'is-later' : d.level === null ? 'is-none' : 'is-l' + d.level}"${i ? '' : ` style="--first:${m.first + 1}"`} title="${korean(d.date)}${d.value === null ? '' : ' ' + steps(d.value)}">${d.level === 2 ? '★' : d.n}</i>`).join('');
    const note = gap === null ? '걸은 날마다 도장이 찍혀요' : gap === 0 ? '지난달 이맘때와 같아요' : `지난달 이맘때보다 ${Math.abs(gap)}일 ${gap > 0 ? '많아요' : '적어요'}`;
    return `<article class="ins-card ins-manbo"><div><h4>${Number(asOf.slice(5, 7))}월 만보</h4><p class="ins-big">${m.ten}일</p><p class="ins-note">${note}</p></div><div class="ins-stamps" role="img" aria-label="만보 ${m.ten}일, 6천 보 이상 ${m.six}일">${cells}</div><p class="ins-key"><span><i class="is-l2">★</i>만보 <b>${m.ten}일</b></span><span><i class="is-l1"></i>6천 보 이상 <b>${m.six}일</b></span></p></article>`;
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
    const note = t.target === null ? '목표 체중을 정하면 도착 날짜도 보여요' : t.reached ? '목표 근처예요' : t.eta ? `목표까지 ${kg(Math.abs(t.gap))} · ${t.eta.slice(0, 4) === t.last.date.slice(0, 4) ? '' : t.eta.slice(0, 4) + '년 '}${korean(t.eta)}쯤` : flat(t.week) ? `목표까지 ${kg(Math.abs(t.gap))}, 지금은 쉬어 가는 중` : `목표까지 ${kg(Math.abs(t.gap))} 남았어요`;
    return card('', '체중 흐름', flat(t.week) ? '거의 그대로' : '일주일에 ' + signed(t.week, v => kg(v)), art, note);
  }
  function makeupCard(r) {
    const m = r.makeup; if (m.need) return waiting('지방과 근육', 2 - Math.min(2, m.need), 2, '체지방률·근육량도 2주 간격으로 두 번 적으면 보여요');
    const show = v => Math.abs(v) < .05 ? '그대로' : signed(v, x => kg(x)), good = m.fat < -.05 && m.muscle > -.5;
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
    const diet = tab === 'diet', cards = diet ? [makeupCard(r), trendCard(r), linkCard(r)] : [recentCard(r), weekCard(r), monthCard(r, asOf), linkCard(r)], stamps = diet ? '' : manboCard(r, asOf);
    return `<header class="ins-head"><img src="./content/ads/chibi-naeun-v1.webp" alt="" width="76" height="76"><div><small>나은의 분석 한 장</small><h3>${esc(diet ? bodyLine(r) : walkLine(r))}</h3></div></header><div class="ins-cards" style="--ins-n:${cards.length}">${cards.join('')}</div>${stamps}`;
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
  // ---------- 시험 준비판: 공부에 적어 둔 시험일까지 남은 날, 접수, 영역별 정답률 ----------
  const AREAS = [['경제이론', 30], ['시사경제', 30], ['상황판단', 20]];
  function analyseExam({projects, quizzes, certificates, rounds, asOf}) {
    const list = value => Array.isArray(value) ? value.filter(Boolean) : [];
    const project = list(projects).filter(p => p.status === 'active' && isDay(p.examDate || p.targetDate) && (p.examDate || p.targetDate) >= asOf).sort((a, b) => (a.examDate || a.targetDate).localeCompare(b.examDate || b.targetDate))[0];
    if (!project) return null;
    const date = project.examDate || project.targetDate, tesat = /TESAT|테샛/i.test(project.name || ''), round = tesat && list(rounds).find(r => r[1] === date);
    const own = list(quizzes).filter(q => q.projectId === project.id && list(q.questions).length), done = own.filter(q => q.status === 'completed' && Number.isFinite(Date.parse(q.completedAt))).sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
    // 정답률은 가장 최근에 푼 다섯 세트로만 봐요. 한 영역에 다섯 문제는 풀어야 점수를 말해요.
    const solved = done.slice(0, 5).flatMap(q => q.questions.map((x, i) => ({topic:String(x?.topic || ''), ok:Number.isInteger(q.answers?.[i]) && q.answers[i] === x?.answerIndex})));
    const rate = rows => ({count:rows.length, rate:rows.length >= 5 ? rows.filter(x => x.ok).length / rows.length * 100 : null});
    const areas = tesat ? AREAS.map(([name, size]) => ({name, size, ...rate(solved.filter(x => x.topic.trim().startsWith(name)))})) : [{name:'전체', size:0, ...rate(solved)}];
    const known = areas.filter(a => a.rate !== null).sort((a, b) => a.rate - b.rate), weak = tesat && known.length === AREAS.length && known.at(-1).rate - known[0].rate >= 10 ? known[0] : null;
    const days = (at(date) - at(asOf)) / DAY;
    return {id:project.id, name:project.name || '시험', date, days, areas, weak, done:done.length, waiting:own.length - own.filter(q => q.status === 'completed').length, more:Math.floor(days / 7) * 2,
      applied:list(certificates).some(c => c.examDate === date), round:round ? {no:round[0], close:round[3], result:round[4], left:(at(round[3]) - at(asOf)) / DAY, open:round[2] <= asOf, opens:round[2]} : null};
  }
  const examDay = date => Number(date.slice(5, 7)) + '/' + Number(date.slice(8));
  function examLine(r) {
    if (!r.days) return '오늘이 시험이에요, 잘 다녀오세요!';
    const left = '시험까지 ' + r.days + '일, ';
    if (r.round && !r.applied && r.round.left >= 0 && r.round.left <= 7) return r.round.left ? '접수 마감이 ' + r.round.left + '일 남았어요' : '오늘이 접수 마감이에요!';
    if (!r.done) return left + (r.waiting ? '첫 세트부터 풀어 볼까요?' : '천천히 시작해요');
    return left + (r.weak ? r.weak.name + '부터 챙겨요' : r.areas.every(a => a.rate !== null) ? '고르게 잘 가고 있어요' : '이대로 한 세트씩이요');
  }
  function examSheet(r) {
    const x = r.round, go = (what, text) => '<button type="button" class="ins-do" data-exam-go="' + what + '">' + text + '</button>', cards = [];
    if (x) cards.push(r.applied ? card('', '접수', '접수했어요 ✓', '', '성적 발표 ' + examDay(x.result)) : x.left < 0 ? card('is-waiting', '접수', '접수가 끝났어요', go('apply', '접수했어요'), examDay(x.close) + '에 마감')
      : card('', '접수', x.open ? '마감 ' + (x.left ? 'D-' + x.left : 'D-DAY') : examDay(x.opens) + '부터', go('apply', '접수했어요'), examDay(x.close) + '까지'));
    const top = r.areas.filter(a => a.rate !== null).sort((a, b) => b.rate - a.rate)[0];
    cards.push(card(top ? '' : 'is-waiting', x || r.areas.length > 1 ? '영역별 정답률' : '정답률', r.weak ? r.weak.name + ' ' + Math.round(r.weak.rate) + '%' : top ? (r.areas.length > 1 ? top.name + ' ' : '') + Math.round(top.rate) + '%' : '첫 세트를 풀면 보여요',
      '<div class="ins-areas">' + r.areas.map(a => '<div' + (a === r.weak ? ' class="is-weak"' : '') + '><span>' + a.name + '</span><div class="ins-fill"><i style="width:' + (a.rate === null ? 0 : a.rate.toFixed(0)) + '%"></i></div><b>' + (a.rate === null ? '–' : Math.round(a.rate) + '%') + '</b></div>').join('') + '</div>', r.areas.length > 1 ? '실제 시험은 ' + r.areas.map(a => a.size).join(' · ') + '문제' : '최근 5세트'));
    cards.push(card(r.waiting ? '' : 'is-waiting', '풀 문제', r.waiting ? r.waiting + '세트 기다려요' : '다 풀었어요', r.waiting ? go('quiz', '풀러 가기') : '', '지금까지 ' + r.done + '세트' + (r.more ? ' · 주 2세트면 ' + r.more + '세트 더' : '')));
    return personSheet('yoonseul', esc(r.name) + ' ' + examDay(r.date) + ' 시험', examLine(r), cards);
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
  // 접수했어요: 자격증 탭 입력칸만 채워 줘요. 저장은 회장님이 직접 눌러요.
  function examClick(event) {
    const go = event.target.closest('[data-exam-go]')?.dataset.examGo; if (!go) return;
    if (go === 'quiz') { const study = window.HANI_STUDY_V02984_TEST; study?.openPendingQuiz(study.pendingLearningQuizzes().find(q => q.projectId === this.dataset.project)?.id); return; }
    showView('certificate'); document.querySelector('#tesatCertRounds [data-tesat-round="' + this.dataset.round + '"]')?.click(); $('certificateSave')?.scrollIntoView({block:'center'}); $('certificateSave')?.focus({preventScroll:true});
  }
  function refreshLearning() {
    if (typeof state !== 'object' || !state) return;
    const past = !!globalThis.haniYearPast?.(), asOf = today(), check = $('studyCheckin'), grid = document.querySelector('#reading>.grid');
    if (check) {
      const exam = past ? null : analyseExam({projects:state.learningProjects, quizzes:state.learningQuizzes, certificates:state.certificates, rounds:typeof TESAT_ROUNDS === 'undefined' ? [] : TESAT_ROUNDS, asOf});
      if (exam || $('insight-exam')) { const board = slot('insight-exam', 'section', 'card insight-sheet', '시험 준비판', el => { el.onclick = examClick; check.before(el); }); board.hidden = !exam; if (exam) { board.dataset.round = exam.round?.no || ''; board.dataset.project = exam.id; fill(board, examSheet(exam)); } }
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
    try { window.HaniYearReview?.refresh(); } catch (error) { console.warn('year-review', error); }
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
  window.HaniInsight = Object.freeze({refresh, refreshMoney, court, courtCases, memory, memorySheet, findings, findsSheet, analyseExam, examSheet, analyseStudy, analyseReading, studySheet, readingSheet, analyseLedger, analyseAsset, ledgerSheet, assetSheet, analyse, walkLine, bodyLine, walkReaction, weighReaction, sheet});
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

/* HANI 송년의 밤 — 한 해 기록을 담당자들이 한 장씩 발표하는 연말결산. 이미 적은 기록을 읽기만 하고 저장하지 않아요. */
(() => {
  'use strict';
  const rows = v => Array.isArray(v) ? v.filter(Boolean) : [], num = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v), fmt = v => Math.round(v).toLocaleString('ko-KR');
  const dayOf = v => { const s = String(v || ''); if (isDay(s)) return s; const t = Date.parse(s); return Number.isFinite(t) ? new Date(t + 32400000).toISOString().slice(0, 10) : ''; };
  const korean = d => +d.slice(5, 7) + '월 ' + +d.slice(8) + '일', sum = list => list.reduce((a, x) => a + x, 0);
  const won = v => { const m = Math.round(Math.abs(v) / 10000), s = v < 0 ? '−' : ''; if (m < 10000) return s + fmt(m) + '만원'; const rest = m % 10000; return s + Math.floor(m / 10000) + '억' + (rest ? ' ' + fmt(rest) + '만원' : '원'); };
  const FOOD = /맛집|음식|식당|카페/, stars = v => num(v) > 0 ? '★' + num(v).toFixed(1) : '';
  const COPY = {
    naeun:{many:["회장님, 올해 운동화가 제일 고생했네요! 밑창 한번 봐 주세요 👟","회장님, 이만큼 챙기신 게 숫자로 다 보여요. 저까지 힘이 나요!"], some:["회장님, 움직인 날의 리듬이 참 좋았어요. 뜸했던 달만 조금 덜 비면 더 든든하겠어요.","회장님, 바쁜 중에도 몸을 살핀 흔적이 보여요. 쉬어 간 날도 저는 좋아요."], few:["회장님, 여기 적힌 건 조금이에요. 안 움직이셨다는 뜻은 아니니까 괜찮아요 🌿","회장님, 적어 주신 날들만 모았어요. 짧아도 시작은 시작이에요!"], next:["걸음 숫자만 톡 남겨 주세요. 긴 메모는 없어도 충분해요!","다녀온 날 버튼 한 번이면 돼요. 나머지는 제가 셀게요."]},
    jieun:{many:["회장님, 장부가 탄탄합니다. 제가 잔소리할 틈이 거의 없었어요 📒","회장님, 영수증들이 제자리를 잘 찾아갔네요. 이런 해는 드뭅니다."], some:["회장님, 큰 흐름은 잘 잡으셨어요. 사라진 영수증 몇 장의 행방만 궁금합니다.","회장님, 장부에 남은 달이 제법 됩니다. 듬성듬성한 빈칸만 줄면 장부가 편안해지겠어요."], few:["회장님, 장부가 꽤 가볍습니다. 머릿속 계산기가 바쁘셨나 봐요 ☕","회장님, 있는 숫자만 정직하게 보여 드렸어요. 빈칸은 추측하지 않았습니다."], next:["한 달에 한 번, 결산만 거르지 말아 주세요. 커피값까지는 안 묻겠습니다.","큰 지출만 바로 적어 두세요. 작은 건 제가 눈감아 드릴게요."]},
    minji:{many:["회장님, 책장이 꽤 묵직해졌어요! 이야기 부자가 따로 없으시네요 📖","회장님, 이만큼 넘기시다니요. 제 책갈피가 다 부러워해요!"], some:["회장님, 고르신 책들의 결이 참 좋았어요. 책갈피가 조금만 더 바빴으면 했어요.","회장님, 취향이 또렷한 서재예요. 빈자리가 있어서 더 기대돼요."], few:["회장님, 서재가 아직 조용해요. 읽다 접어 둔 책이 어딘가 있을 것 같은데요? 🔖","회장님, 몇 권이어도 끝까지 읽은 책이잖아요. 저는 그게 제일 좋아요."], next:["다 읽은 책은 제목만 쓱 꽂아 두세요. 감상문은 없어도 멋져요!","표지에 끌리면 제목부터 저장해 두세요. 고르는 재미가 반이에요."]},
    haru:{many:["회장님, 올해 상영관이 쉬질 않았네요! 팝콘 리필권 드려야겠어요 🍿","회장님, 이 정도면 단골이 아니라 지정석이에요. 이름표 붙여 둘게요!"], some:["회장님, 작품 고르는 눈은 역시예요! 엔딩 크레딧을 조금만 더 자주 보고 싶어요.","회장님, 재밌는 것만 쏙쏙 보셨네요. 뜸했던 달엔 뭐 하셨어요?"], few:["회장님, 티켓함이 한적하네요. 소파에서 몰아 본 작품, 혹시 적는 걸 깜빡하셨어요? 🎬","회장님, 짧은 목록이지만 고르고 고른 작품들이네요!"], next:["끝나면 별점만 콕 찍어 주세요. 긴 후기는 건너뛰어도 돼요!","보고 싶은 건 제목만 담아 두세요. 퇴근하고 고르는 시간이 확 줄어요."]},
    yoonseul:{many:["회장님, 채점하는 제 손이 다 뿌듯했습니다. 깐깐한 저도 박수예요 📝","회장님, 이 정도 꾸준함이면 제가 배워야겠어요. 진심입니다."], some:["회장님, 집중하신 날의 흔적은 아주 정확했어요. 중간에 끊긴 구간만 이어 붙이면 됩니다.","회장님, 감을 놓지 않으신 점이 좋았어요. 복습이 조금 더 쌓이면 든든하겠어요."], few:["회장님, 노트가 아직 얇아요. 적힌 만큼만 채점했으니 억울해하지 않으셔도 돼요 📏","회장님, 기록은 짧지만 시작한 날짜가 남았어요. 이어 적으면 됩니다."], next:["책 펴기 전에 체크인 버튼부터 눌러 보세요. 열 분도 공부입니다.","가벼운 퀴즈 하나로 시작해 보세요. 틀린 문제는 제가 챙길게요."]},
    yuna:{many:["회장님, 맛집 기록이 엄청나요! 이대로 사내 맛집 지도 만들어도 되겠어요! 🍜","회장님, 수첩이 빼곡해서 입이 떡 벌어졌어요! 단골집이 이렇게 많으셨어요?!"], some:["회장님, 알짜만 딱 골라 적으셨네요! 조금만 더 쌓이면 제 점심 고민이 끝나요!","회장님, 보물 같은 집들이 벌써 보여요! 혼자만 아시는 곳도 있으시죠?"], few:["회장님, 맛집 수첩에 빈칸이 많아요! 맛있게 드시느라 깜빡하신 거죠? 🥟","회장님, 첫 장은 채웠어요! 이 집들은 제가 꼭 외워 둘게요!"], next:["가게 이름만 적어 주시면 나머지는… 제가요?! 네, 제가 할게요!","맛있게 드신 날 사진 한 장만 남겨 주세요! 보기만 해도 배불러요!"]},
    sooyeon:{many:["회장님, 올해는 제가 끌고 나갈 일이 없었네요. 스스로 짐 싸는 분은 처음이에요! 🎒","회장님, 현장 가 보면 안다고 했죠? 올해가 증거예요."], some:["회장님, 나간 날마다 이야깃거리가 생겼네요. 한 번만 더 나갔으면 딱 좋았어요!","회장님, 코스 좋았어요. 고민은 짧게, 출발은 빠르게. 이것만 고치면 완벽해요."], few:["회장님, 한 번을 가도 간 건 간 거예요. 다음 짐은 제가 쌀게요! 🧳","회장님, 여행 칸이 심심하네요. 머릿속 계획은 이미 여러 번 다녀오셨죠?"], next:["가고 싶은 곳 이름만 던져 주세요. 그럼 가자, 그건 제가 할게요!","당일치기 한 번부터예요. 일단 신발부터 신으세요!"]},
    gaeun:{many:["회장님, 체크 표시가 쉴 틈이 없었네요. 제가 재촉할 일이 거의 없었습니다 📋","회장님, 목록이 이렇게 깔끔하게 지워지면 비서실은 할 말이 없습니다."], some:["회장님, 끝낸 일이 제법 쌓였습니다. 자잘한 것 몇 개만 덜 미루시면 됩니다.","회장님, 하나씩 차분히 지워 오셨습니다. 일정 사이 쉬는 칸도 챙겨 주세요."], few:["회장님, 목록이 단출하네요. 머릿속에서 처리하신 일은 제가 셀 수가 없습니다.","회장님, 끝낸 일만 모아 봤습니다. 이 정도면 충분한 출발입니다 📅"], next:["떠오른 일은 한 줄만 던져 두세요. 날짜는 제가 다시 여쭐게요.","꼭 지킬 약속만 적으셔도 됩니다. 길게 정리하실 필요는 없어요."]},
    hani:{many:["회장님, 이 많은 칸을 하루하루 켜신 거예요. 올해 운영, 제 기준으로는 합격입니다! 🎉","회장님, 바쁜 날에도 불을 끄지 않으셨네요. 팀 전원이 박수 보냅니다."], some:["회장님, 켜진 날들이 군데군데 별처럼 보여요. 꺼진 날은 쉬신 날로 적어 둘게요.","회장님, 중심은 잘 지키셨어요. 빈칸은 실패가 아니라 여백이에요."], few:["회장님, 적는 대신 살아내는 데 집중하신 해였나 봐요. 켜진 날만으로도 충분해요.","회장님, 불이 켜진 날이 여기서부터 시작이에요. 천천히 가요 🌟"], next:["회장님, 올해도 저희와 함께해 주셔서 고맙습니다. 새해에도 건강하고, 많이 웃으세요 🌅","회장님, 한 해 정말 수고 많으셨어요. 내년 송년의 밤에도 이 자리에서 뵐게요!"]}
  };
  const CAST = {
    hani:['하니', 'milestones/hani-award-v1'], naeun:['나은', 'exercise/naeun-hike-v1'], jieun:['지은', 'ledger/jieun-captain-v1'], minji:['민지', 'reading/minji-read-v1'], haru:['하루', 'movie/haru-usher-v1'],
    yoonseul:['윤슬', 'study/yoonseul-climb-v1'], yuna:['유나', 'food/yuna-explore-v1'], sooyeon:['수연', 'travel/sooyeon-travel-v1'], gaeun:['가은', 'tasks/gaeun-clipboard-v1']
  };
  const art = who => CAST[who][1] ? './content/worlds/' + CAST[who][1] + '.webp' : './assets/profiles/hani-profile-' + who + '.webp';

  // ---------- 계산: 그해 1월 1일부터 오늘까지. 기록이 없는 분야는 무대에 올리지 않아요 ----------
  function build(saved, year, today, money = {}) {
    const s = saved || {}, inYear = d => isDay(d) && d.startsWith(year) && d <= today, months = () => Array(12).fill(0), mi = d => +d.slice(5, 7) - 1;
    // 하루에 여러 번 적었으면 더 나중에 고친 것 하나만 세요.
    const daily = (list, ok) => { const map = new Map(), stamp = r => Date.parse(r.updatedAt || r.createdAt || '') || 0; for (const r of rows(list)) if (inYear(r.date) && ok(r)) { const old = map.get(r.date); if (!old || stamp(r) >= stamp(old)) map.set(r.date, r); } return [...map.values()].sort((a, b) => a.date.localeCompare(b.date)); };
    const by = (list, date, value = () => 1) => { const m = months(); for (const x of list) m[mi(date(x))] += value(x); return m; };
    const peak = m => m.indexOf(Math.max(...m)) + 1 + '월', best = (list, n) => [...list].filter(x => num(x.rating) > 0).sort((a, b) => num(b.rating) - num(a.rating)).slice(0, n);
    const level = (v, many, some) => v >= many ? 'many' : v >= some ? 'some' : 'few', acts = [];

    const walks = daily(s.exercise, r => num(r.steps) > 0), strong = new Set(rows(s.exercise).filter(r => inYear(r.date) && r.strength === true).map(r => r.date)), weights = daily(s.body, r => num(r.weight) > 0);
    if (walks.length || strong.size || weights.length) {
      const total = sum(walks.map(r => num(r.steps))), top = walks.reduce((a, r) => !a || num(r.steps) > num(a.steps) ? r : a, null), a = weights[0], z = weights.at(-1);
      acts.push({id:'health', who:'naeun', title:'두 발로 쓴 한 해', award:'두 발로 뛴 상', level:level(Math.max(walks.length, strong.size), 120, 30),
        big:total ? fmt(total) : strong.size ? String(strong.size) : String(weights.length), unit:total ? '보' : strong.size ? '일 운동' : '번 체중 기록', bars:total ? by(walks, r => r.date, r => num(r.steps)) : null, barName:'달마다 걸음',
        facts:[total && ['한 걸음 70cm로 치면', '약 ' + fmt(total * .0007) + 'km'], top && ['가장 많이 걸은 날', korean(top.date) + ' ' + fmt(num(top.steps)) + '보'], strong.size && ['근력운동', strong.size + '일'], a && a !== z && ['체중', num(a.weight).toFixed(1) + ' → ' + num(z.weight).toFixed(1) + 'kg']]});
    }
    const ledgers = rows(money.ledgers).filter(m => String(m.month).startsWith(year) && rows(m.items).length).sort((a, b) => a.month.localeCompare(b.month)), assets = rows(money.assets).filter(m => String(m.period).startsWith(year) && Number.isFinite(m.total)).sort((a, b) => a.period.localeCompare(b.period));
    if (ledgers.length || assets.length) {
      const m = months(), subs = new Map(); for (const x of ledgers) { m[+x.month.slice(5) - 1] = Math.max(0, x.spent); for (const i of rows(x.items)) if (i.category === 'variable') { const k = i.subcategory || '기타'; subs.set(k, (subs.get(k) || 0) + num(i.amount) - num(i.reimbursement)); } }
      const top = [...subs].sort((a, b) => b[1] - a[1])[0], from = assets[0], to = assets.at(-1), spent = sum(ledgers.map(x => x.spent));
      acts.push({id:'money', who:'jieun', title:'숫자로 남은 살림', award:'살림 장부상', level:level(Math.max(ledgers.length, assets.length), 8, 3),
        big:ledgers.length ? won(spent) : won(to.total), unit:ledgers.length ? '생활비 · ' + ledgers.length + '달' : '최근 투자 자산', bars:ledgers.length ? m : null, barName:'달마다 생활비',
        facts:[ledgers.length > 1 && ['한 달 평균', won(spent / ledgers.length)], ledgers.length > 1 && ['가장 많이 쓴 달', peak(m)], top && top[1] > 0 && ['유동비 1위', top[0] + ' ' + won(top[1])], from && from !== to && ['투자 자산', +from.period.slice(5) + '월 ' + won(from.total) + ' → ' + +to.period.slice(5) + '월 ' + won(to.total)]],
        foot:from && from !== to ? '자산 변화에는 새로 넣은 돈도 들어 있어요. 수익률이 아니에요.' : ''});
    }
    const books = rows(s.books).filter(b => b.status === 'read').map(b => ({...b, day:dayOf(b.completedDate || b.readDate)})).filter(b => inYear(b.day)), movies = rows(s.movies).filter(m => m.status === 'watched').map(m => ({...m, day:dayOf(m.watchedDate)})).filter(m => inYear(m.day));
    const works = (list, base) => { const m = by(list, x => x.day), good = best(list, 3); return {...base, big:String(list.length), list:good.map(x => [x.title, stars(x.rating)]), listName:'별점이 가장 높았던 작품', bars:good.length ? null : m, barName:'달마다', facts:[['가장 많았던 달', peak(m) + ' · ' + Math.max(...m) + base.each], good.length && ['평균 별점', '★' + (sum(list.filter(x => num(x.rating) > 0).map(x => num(x.rating))) / list.filter(x => num(x.rating) > 0).length).toFixed(1)]]}; };
    if (books.length) acts.push(works(books, {id:'books', who:'minji', title:'다 읽고 덮은 책', award:'마지막 장까지 상', level:level(books.length, 20, 6), unit:'권 완독', each:'권'}));
    if (movies.length) acts.push(works(movies, {id:'movies', who:'haru', title:'불 꺼진 극장에서', award:'명예 관객상', level:level(movies.length, 25, 8), unit:'편 감상', each:'편'}));

    const checks = rows(s.studyCheckins).filter(r => inYear(r.date) && num(r.minutes) > 0), quizzes = rows(s.learningQuizzes).filter(q => q.status === 'completed').map(q => ({...q, day:dayOf(q.completedAt)})).filter(q => inYear(q.day)), scored = quizzes.filter(q => num(q.total) > 0 && q.correctCount !== null && q.correctCount !== '' && num(q.correctCount) <= num(q.total));
    const passes = rows(s.certificates).filter(c => c.status === 'pass' && c.name && inYear(dayOf(c.resultDate || c.examDate))), days = new Set([...checks.map(r => r.date), ...quizzes.map(q => q.day)]);
    if (days.size || passes.length) {
      const asked = sum(scored.map(q => num(q.total))), right = sum(scored.map(q => num(q.correctCount))), minutes = sum(checks.map(r => num(r.minutes)));
      acts.push({id:'study', who:'yoonseul', title:'연필이 짧아진 만큼', award:'연필 닳은 상', level:level(Math.max(days.size, passes.length * 30), 60, 10), big:String(days.size || passes.length), unit:days.size ? '일 공부' : '개 합격', bars:days.size ? by([...days], d => d) : null, barName:'달마다 공부한 날',
        list:passes.map(c => [c.name, '합격']), listName:'올해의 합격', facts:[asked && ['퀴즈', fmt(asked) + '문제 중 ' + fmt(right) + '개 정답'], minutes && ['체크인한 시간', minutes < 60 ? minutes + '분' : Math.floor(minutes / 60) + '시간' + (minutes % 60 ? ' ' + minutes % 60 + '분' : '')]]});
    }
    const places = rows(s.travelPlaces).filter(p => p.name && inYear(dayOf(p.visitDate))), food = places.filter(p => FOOD.test(p.type || '')), trips = rows(s.travelTrips).filter(t => (t.name || t.destination) && inYear(dayOf(t.startDate))).sort((a, b) => a.startDate.localeCompare(b.startDate));
    if (food.length) { const again = new Map(); for (const p of food) again.set(p.name, (again.get(p.name) || 0) + 1); const most = [...again].sort((a, b) => b[1] - a[1])[0];
      acts.push({id:'food', who:'yuna', title:'또 가고 싶은 집', award:'맛있는 발견상', level:level(food.length, 15, 4), big:String(food.length), unit:'번 방문', list:best(food, food.length).filter((p, i, all) => all.findIndex(x => x.name === p.name) === i).slice(0, 3).map(p => [p.name, stars(p.rating)]), listName:'별점이 가장 높았던 곳', facts:[['찾아간 곳', again.size + '곳'], most[1] > 1 && ['가장 자주 간 곳', most[0] + ' ' + most[1] + '번']]}); }
    if (trips.length) { const nights = t => isDay(t.endDate) && t.endDate >= t.startDate ? (Date.parse(t.endDate) - Date.parse(t.startDate)) / 86400000 + 1 : 1;
      acts.push({id:'travel', who:'sooyeon', title:'짐을 쌌던 날들', award:'그럼 가자 상', level:level(trips.length, 4, 2), big:String(trips.length), unit:'번 여행', list:trips.slice(0, 4).map(t => [t.name || t.destination, +t.startDate.slice(5, 7) + '월']), listName:'올해의 여행', facts:[['길 위에서 보낸 날', sum(trips.map(nights)) + '일']]}); }
    const tasks = rows(s.tasks).filter(t => t.done === true && inYear(dayOf(t.due || t.date || t.createdAt)));
    if (tasks.length) { const m = by(tasks, t => dayOf(t.due || t.date || t.createdAt)); acts.push({id:'tasks', who:'gaeun', title:'하나씩 지운 목록', award:'마감 사수상', level:level(tasks.length, 40, 10), big:String(tasks.length), unit:'개 완료', bars:m, barName:'달마다 끝낸 일', facts:[['가장 바빴던 달', peak(m)]]}); }
    for (const a of acts) { a.facts = a.facts.filter(Boolean); a.say = pick(a.who, a.level, year); a.next = pick(a.who, 'next', year); }
    const sky = window.HaniGrowth?.project(s, year, today, []) || null, marked = sky?.stars || 0;
    return {year, today, acts, sky, marked, closed:today.slice(0, 4) > year, say:pick('hani', level(marked, 180, 50), year), next:pick('hani', 'next', year)};
  }
  function pick(who, key, year) { const list = COPY[who]?.[key] || []; return list.length ? list[(+year + who.length) % list.length] : ''; }

  // ---------- 무대 그리기 ----------
  const figure = (who, extra = '') => '<img class="yr-art' + (CAST[who][1] ? '' : ' is-photo') + '" src="' + art(who) + '" alt="' + CAST[who][0] + '" ' + extra + '>';
  const bars = (list, name) => { const max = Math.max(1, ...list); return '<div class="yr-bars" role="img" aria-label="' + esc(name) + ': ' + list.map((v, i) => i + 1 + '월 ' + fmt(v)).join(', ') + '"><small>' + esc(name) + '</small><div>' + list.map((v, i) => '<i class="' + (v && i === list.indexOf(max) ? 'is-top' : v ? '' : 'is-none') + '" style="--h:' + (v / max).toFixed(3) + '"><b></b><span>' + (i + 1) + '</span></i>').join('') + '</div></div>'; };
  const table = (list, name) => '<div class="yr-list"><small>' + esc(name) + '</small><ol>' + list.map(([a, b]) => '<li><span>' + esc(a) + '</span><b>' + esc(b) + '</b></li>').join('') + '</ol></div>';
  const bubble = (who, say, next) => '<blockquote class="yr-say"><small>' + CAST[who][0] + '의 의견</small><p>' + esc(say) + '</p>' + (next ? '<footer><b>내년엔</b> ' + esc(next) + '</footer>' : '') + '</blockquote>';
  function calendar(v) {
    const last = m => new Date(Date.UTC(+v.year, m + 1, 0)).getUTCDate(); let out = '';
    for (let m = 0; m < 12; m++) { out += '<span>' + (m + 1) + '</span>'; for (let d = 1; d <= 31; d++) { const day = v.year + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); out += d > last(m) ? '<i class="is-off"></i>' : '<i data-n="' + (day > v.today ? 'x' : Math.min(4, v.sky.days.get(day) || 0)) + '"></i>'; } }
    return '<div class="yr-cal" role="img" aria-label="' + v.year + '년에 기록을 남긴 날 ' + v.marked + '일">' + out + '</div>';
  }
  const ORDER = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];
  function pages(v) {
    const list = [{id:'cover', html:'<div class="yr-cover"><p class="yr-kicker">HANI GROUP</p><h2>송년의 밤</h2><p class="yr-lead">' + v.year + '년, 회장님이 남긴 기록을<br>담당자 ' + v.acts.length + '명이 한 명씩 발표해요.</p><div class="yr-crew">' + v.acts.map(a => figure(a.who, 'loading="eager"')).join('') + '</div></div>'}];
    if (v.marked) list.push({id:'days', html:'<div class="yr-head"><p class="yr-kicker">개회사 · 하니</p><h2>기록이 켜진 날</h2><p class="yr-big">' + v.marked + '<em>일</em></p></div><div class="yr-data">' + calendar(v) + '<dl><div><dt>가장 환했던 달</dt><dd>' + (v.sky.top + 1) + '월 · ' + v.sky.months[v.sky.top].stars + '일</dd></div>' + (v.sky.streak.n > 1 ? '<div><dt>가장 길게 이어진 기록</dt><dd>' + v.sky.streak.n + '일 연속</dd></div>' : '') + '</dl></div><div class="yr-stage">' + bubble('hani', v.say) + figure('hani') + '</div>'});
    v.acts.forEach((a, i) => list.push({id:a.id, html:'<div class="yr-head"><p class="yr-kicker">' + ORDER[i] + ' 번째 무대 · ' + CAST[a.who][0] + '</p><h2>' + a.title + '</h2><p class="yr-big' + (a.big.length > 6 ? ' is-long' : '') + '">' + a.big + '<em>' + a.unit + '</em></p></div><div class="yr-data">' + (a.bars ? bars(a.bars, a.barName) : '') + (a.list?.length ? table(a.list, a.listName) : '') + (a.facts.length ? '<dl>' + a.facts.map(([k, t]) => '<div><dt>' + k + '</dt><dd>' + esc(t) + '</dd></div>').join('') + '</dl>' : '') + (a.foot ? '<p class="yr-foot">' + a.foot + '</p>' : '') + '</div><div class="yr-stage">' + bubble(a.who, a.say, a.next) + figure(a.who) + '<span class="yr-award">' + a.award + '</span></div>'}));
    list.push({id:'end', html:'<div class="yr-head"><p class="yr-kicker">폐회사 · 하니</p><h2>' + v.year + '년의 수상자는<br>모두 회장님이에요</h2></div><div class="yr-data"><ul class="yr-prizes">' + v.acts.map(a => '<li>' + figure(a.who) + '<span><b>' + a.award + '</b><small>' + CAST[a.who][0] + ' 드림</small></span></li>').join('') + '</ul></div><div class="yr-stage">' + bubble('hani', v.next) + figure('hani') + '</div>'});
    return list;
  }

  let box = null, deck = [], at = 0, start = null, back = null;
  const live = fn => { try { return fn(); } catch (error) { console.warn('year-review', error); return null; } };
  function read(year) {
    const now = live(() => today()) || dayOf(new Date().toISOString());
    return build(live(() => state), year, now, {ledgers:live(() => ledgerSorted().map(m => ({month:m.month, items:m.items, spent:ledgerCalc(m).jispiT}))), assets:live(() => officialBrokerSorted().map(x => ({period:x.period, total:brokerCalc(x).total})))});
  }
  function show(next) {
    at = Math.max(0, Math.min(deck.length - 1, next)); const page = deck[at];
    box.dataset.act = page.id; box.querySelector('.yr-page').innerHTML = page.html; box.querySelector('.yr-page').scrollTop = 0;
    box.querySelector('.yr-dots').innerHTML = deck.map((_, i) => '<i' + (i <= at ? ' class="is-on"' : '') + '></i>').join('');
    box.querySelector('.yr-count').textContent = at + 1 + ' / ' + deck.length;
    box.querySelector('[data-yr="prev"]').disabled = at === 0; box.querySelector('[data-yr="next"]').textContent = at === 0 ? '막을 올려요' : at === deck.length - 1 ? '처음부터 다시' : '다음 무대';
  }
  function open(year) {
    const view = read(String(year)); if (!view.acts.length) { if (typeof toast === 'function') toast(year + '년에 보여 드릴 기록이 아직 없어요'); return false; }
    if (!box) {
      box = document.createElement('dialog'); box.className = 'yr'; box.setAttribute('aria-label', 'HANI 송년의 밤');
      box.innerHTML = '<header><div class="yr-dots" aria-hidden="true"></div><button type="button" data-yr="close" aria-label="닫기">×</button></header><div class="yr-page" aria-live="polite"></div><nav><button type="button" data-yr="prev">이전</button><span class="yr-count"></span><button type="button" data-yr="next"></button></nav>';
      document.body.append(box);
      box.addEventListener('click', event => { const act = event.target.closest('[data-yr]')?.dataset.yr; if (act === 'close') box.close(); else if (act === 'prev') show(at - 1); else if (act === 'next') show(at === deck.length - 1 ? 0 : at + 1); });
      box.addEventListener('keydown', event => { if (event.key === 'ArrowRight') show(at + 1); else if (event.key === 'ArrowLeft') show(at - 1); });
      box.addEventListener('pointerdown', event => { start = event.pointerType === 'mouse' ? null : [event.clientX, event.clientY]; });
      box.addEventListener('pointerup', event => { if (!start) return; const x = event.clientX - start[0], y = event.clientY - start[1]; start = null; if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 2) show(at + (x < 0 ? 1 : -1)); });
      box.addEventListener('pointercancel', () => { start = null; });
      box.addEventListener('close', () => { box.querySelector('.yr-page').innerHTML = ''; back?.focus?.({preventScroll:true}); });
    }
    back = document.activeElement; deck = pages(view); show(0); if (!box.open) box.showModal(); return true;
  }
  // 12월 20일부터 다음 해 1월 10일까지 홈에 초대장이 떠요. 그 밖에는 컨퍼런스 룸의 연간 보고에서 열어요.
  function season(day) { const md = day.slice(5); return md >= '12-20' ? day.slice(0, 4) : md <= '01-10' ? String(+day.slice(0, 4) - 1) : ''; }
  const invite = (year, home) => '<div><small>HANI GROUP</small><h3>송년의 밤</h3><p>' + (home ? year + '년 연말결산이 준비됐어요. 담당자들이 무대 뒤에서 기다리고 있어요.' : '한 해 기록을 담당자들이 한 장씩 발표해요.') + '</p><button type="button" data-yr-open>입장하기</button></div><span aria-hidden="true">' + ['naeun', 'hani', 'haru'].map(w => '<img src="' + art(w) + '" alt="" loading="lazy">').join('') + '</span>';
  // 테마(hani-skins.js)와 같은 방식: 이미 있는 글꼴을 초대장이 처음 보일 때 한 번만 불러요. 실패하면 기본 글꼴로 보여요.
  let fontAsked = false;
  function loadFont() {
    if (fontAsked || typeof FontFace === 'undefined') return;
    fontAsked = true;
    if ([...document.fonts].some(f => f.family.replace(/["']/g, '') === 'Black Han Sans')) return;
    new FontFace('Black Han Sans', 'url(./assets/fonts/blackhansans-v1.woff2)', {display:'swap'}).load().then(face => document.fonts.add(face), () => { fontAsked = false; });
  }
  function card(id, place, year, home) {
    let el = document.getElementById(id); if (!year) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('section'); el.id = id; el.className = 'yr-invite'; loadFont(); el.setAttribute('aria-label', 'HANI 송년의 밤 초대장'); if (!place(el)) return; el.addEventListener('click', event => { if (event.target.closest('[data-yr-open]')) open(home ? season(today()) : live(() => conferenceCallYear) || today().slice(0, 4)); }); }
    const html = invite(year, home); if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } el.hidden = false;
  }
  // 새해 첫 사흘과 설 연휴에는 직원들이 한복을 입고 홈 맨 위에서 인사해요. ×는 앱을 다시 열 때까지만 숨기고 아무것도 저장하지 않아요.
  const GREET = [['2027-01-01', '2027-01-03'], ['2027-02-05', '2027-02-09']], GREET_ART = './content/seasons/holiday/newyear-2027-'; let greetShut = '';
  const greeting = day => GREET.find(([from, to]) => day >= from && day <= to)?.[0] || '';
  function shutGreeting() { greetShut = greeting(today()); greet(); }
  function greet() {
    const on = greeting(today()), home = document.getElementById('home'); let el = document.getElementById('homeGreeting');
    if (!on || on === greetShut || !home) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('section'); el.id = 'homeGreeting'; el.setAttribute('aria-label', '새해 인사'); loadFont();
      el.innerHTML = '<picture><source media="(max-width:760px)" srcset="' + GREET_ART + 'tall-v1.webp" width="1000" height="1000"><img src="' + GREET_ART + 'wide-v1.webp" width="1800" height="707" alt="한옥 마당에서 한복을 입고 인사하는 회장님과 직원들, 수현·수연, 식빵"></picture><div><p>회장님,</p><h3>새해 복 많이 <br>받으세요!</h3><small>HANI 식구 모두 드림</small></div><button type="button" aria-label="새해 인사 닫기">×</button>';
      el.querySelector('button').onclick = shutGreeting; home.append(el);
    }
    el.hidden = false;
  }
  function refresh() {
    greet(); window.HaniGoalPick?.homeLine();
    if (!live(() => state)) return; const day = today(), year = season(day), after = document.getElementById('homeToday'), annual = document.getElementById('monthlyReportAnnualPanel');
    if (after) card('homeYearReview', el => { after.after(el); return true; }, year && live(() => read(year).acts.length) ? year : '', true);
    if (annual) card('annualYearReview', el => { annual.prepend(el); return true; }, day.slice(0, 4), false);
  }
  window.HaniYearReview = Object.freeze({build, pages, season, greeting, open, refresh});
  try { refresh(); } catch (error) { console.warn('year-review', error); }
})();

/* 새해 목표 추천 — 올해 기록으로 목표 후보를 세 개씩 보여 줘요. 저장은 목표 관리의 승인 버튼(bindGoalRegistryPreview)이 해요. */
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const DAY = 86400000, at = d => Date.parse(d + 'T00:00:00Z'), isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && Number.isFinite(at(d));
  const list = v => (Array.isArray(v) ? v : []).filter(Boolean), round = (v, step) => Number((Math.round(v / step) * step).toFixed(2)), comma = v => v.toLocaleString('ko-KR', {maximumFractionDigits:1});
  const UNIT = {books_completed_count:v => comma(v) + '권', media_watched_count:v => comma(v) + '편', steps_daily_average:v => comma(v) + '보', body_weight_kg:v => comma(v) + 'kg', body_fat_percent:v => comma(v) + '%', spending_jispi_krw:v => comma(Math.round(v / 1e4)) + '만원', quiz_accuracy_percent:v => comma(v) + '%'};
  const WHO = [['steps_daily_average', '하루 걸음', 'naeun'], ['body_weight_kg', '체중', 'naeun'], ['body_fat_percent', '체지방률', 'naeun'], ['books_completed_count', '완독', 'minji'], ['media_watched_count', '시청', 'haru'], ['quiz_accuracy_percent', '퀴즈 정답률', 'hina'], ['spending_jispi_krw', '월 지출 예산', 'jieun']];
  const NAMES = ['편하게', '추천', '도전'];

  // 12월 28일부터는 다음 해, 3월 말까지는 올해 목표를 물어봐요.
  function targetYear(day) { const md = day.slice(5); return md >= '12-28' ? Number(day.slice(0, 4)) + 1 : md <= '03-31' ? Number(day.slice(0, 4)) : 0; }
  // 같은 날 기록이 둘이면 나중에 고친 것 하나만 써요.
  function daily(rows, key, from, to) {
    const days = new Map(), stamp = r => Date.parse(r.updatedAt || r.createdAt || '') || 0;
    for (const r of list(rows)) if (isDay(r.date) && r.date >= from && r.date <= to && Number(r[key]) > 0 && (!days.has(r.date) || stamp(r) >= stamp(days.get(r.date)))) days.set(r.date, r);
    return [...days.values()].sort((a, b) => a.date.localeCompare(b.date)).map(r => Number(r[key]));
  }
  // 한 해를 다 적었으면 +10%, +25%. 중간부터 적었으면 실제 개수와 1년으로 늘린 개수 사이에서 골라요.
  function count(dates, from, to, unit) {
    if (dates.length < 5) return null;
    const first = [...dates].sort()[0], span = (at(to) - at(first)) / DAY + 1, n = dates.length;
    if (span < 60) return null;
    const full = (at(first) - at(from)) / DAY < 45, year = Math.round(n / span * 365);
    return full ? {base:'올해 ' + n + unit, values:[n, Math.max(n + 1, Math.round(n * 1.1)), Math.max(n + 2, Math.round(n * 1.25))]}
      : {base:Number(first.slice(5, 7)) + '월부터 ' + n + unit, values:[n, Math.round((n + year) / 2), year]};
  }
  function body(source, from, to) {
    const now = daily(source.body, 'weight', from, to).at(-1); if (!now) return null;
    const cm = Number(source.profile?.heightCm), floor = cm > 0 ? 22 * (cm / 100) ** 2 : 0;
    if (!floor || now <= floor * 1.05) return {base:'지금 ' + comma(now) + 'kg', values:[round(now, .5)], notes:['지금처럼']};
    const values = [.97, .95, .92].map(r => Math.max(round(now * r, .5), Math.ceil(floor * 2) / 2)), notes = [];
    // 회장님이 이미 정해 둔 1차·2차 목표가 닿을 만한 거리면 그 숫자를 먼저 써요.
    [source.goals?.weight1, source.goals?.weight2].map(Number).forEach((own, i) => {
      if (!(own < now && own >= now * .9 && own >= floor)) return;
      const k = values.map((v, j) => [Math.abs(v - own), j]).filter(([, j]) => !notes[j]).sort((a, b) => a[0] - b[0])[0][1]; values[k] = own; notes[k] = (i + 1) + '차 목표';
    });
    const order = values.map((v, i) => [v, notes[i]]).sort((a, b) => b[0] - a[0]);
    return {base:'지금 ' + comma(now) + 'kg', values:order.map(x => x[0]), notes:order.map(x => x[1])};
  }
  function build(source, day, spending) {
    const year = targetYear(day); if (!year) return null;
    const from = (year - 1) + '-01-01', to = day < year + '-01-01' ? day : (year - 1) + '-12-31', inside = d => isDay(d) && d >= from && d <= to;
    const walk = daily(source.exercise, 'steps', from, to), fat = daily(source.body, 'fat', from, to).at(-1);
    const quiz = list(source.learningQuizzes).filter(q => q.status === 'completed' && Number(q.total) > 0 && Number.isFinite(Date.parse(q.completedAt)) && inside(new Date(Date.parse(q.completedAt) + 9 * 36e5).toISOString().slice(0, 10)));
    const asked = quiz.reduce((s, q) => s + Number(q.total), 0), rate = asked ? quiz.reduce((s, q) => s + (Number(q.correctCount) || 0), 0) / asked * 100 : 0;
    const spent = list(spending).filter(m => m.month >= from.slice(0, 7) && m.month <= to.slice(0, 7) && (m.month < day.slice(0, 7) || day.slice(8) >= '18') && m.spent > 0).map(m => m.spent), pay = spent.reduce((s, v) => s + v, 0) / (spent.length || 1);
    const mean = walk.reduce((s, v) => s + v, 0) / (walk.length || 1), step = Math.max(1000, Math.ceil(mean / 500) * 500);
    const found = {
      steps_daily_average:walk.length < 14 ? null : {base:'올해 평균 ' + comma(Math.round(mean)) + '보', values:mean >= 12000 ? [step] : [step, step + 500, step + 1500]},
      body_weight_kg:body(source, from, to),
      body_fat_percent:!fat ? null : {base:'지금 ' + comma(fat) + '%', values:fat < 20 ? [round(fat, .5)] : [1, 2, 3].map(v => round(fat - v, .5))},
      books_completed_count:count(list(source.books).filter(b => b.status === 'read').map(b => b.readDate || b.completedDate).filter(inside), from, to, '권'),
      media_watched_count:count(list(source.movies).filter(m => m.status === 'watched').map(m => m.watchedDate).filter(inside), from, to, '편'),
      quiz_accuracy_percent:asked < 30 ? null : {base:'올해 ' + comma(rate) + '%', values:[0, 3, 6].map(v => Math.min(95, Math.round(rate) + v))},
      spending_jispi_krw:spent.length < 3 ? null : {base:'월평균 ' + UNIT.spending_jispi_krw(pay), values:[1, .95, .9].map(r => round(pay * r, 1e4))}
    };
    const set = new Map(list(source.goalRegistry).filter(g => g.status === 'active' && g.goal_type === 'annual' && g.year === year).map(g => [g.metric_id, Number(g.value)]));
    return {year, start:day > year + '-01-01' ? day : year + '-01-01', items:WHO.map(([id, name, who]) => {
      const f = found[id], seen = new Set(), options = !f ? [] : f.values.map((value, i) => ({value, name:f.notes?.[i] || (f.values.length === 1 ? '지금처럼' : NAMES[i])})).filter(o => o.value > 0 && !seen.has(o.value) && seen.add(o.value));
      return {id, name, who, base:f?.base || '', options, best:(options.find(o => o.name.endsWith('차 목표')) || options[Math.min(1, options.length - 1)])?.value ?? null, set:set.get(id) ?? null};
    })};
  }

  let picked = new Map(), pickedYear = 0, shut = false;
  const live = () => { try { return build(state, today(), list(state.ledgerMonths).map(row => ({month:row.month, spent:Number(ledgerCalc(row).jispiT) || 0}))); } catch (error) { console.warn('goal-pick', error); return null; } };
  const choice = item => picked.has(item.id) ? picked.get(item.id) : item.best;
  const chosen = view => view.items.filter(i => i.set === null && choice(i) !== null && i.options.length);
  function markup(view) {
    const open = view.items.filter(i => i.set === null && i.options.length), done = view.items.filter(i => i.set !== null), later = view.items.filter(i => i.set === null && !i.options.length), n = chosen(view).length;
    return '<header><div><small>올해 기록으로 골라 봤어요</small><h3>' + view.year + ' 목표 정하기</h3></div></header>' +
      open.map(i => '<div class="gp-row"><img src="./assets/profiles/hani-profile-' + i.who + '.webp" alt="" loading="lazy"><div class="gp-name"><b>' + esc(i.name) + '</b><span>' + esc(i.base) + '</span></div><div class="gp-pick" role="group" aria-label="' + esc(i.name) + ' 목표">' +
        i.options.map(o => '<button type="button" data-gp="' + i.id + '" data-value="' + o.value + '" aria-pressed="' + (choice(i) === o.value) + '"><small>' + esc(o.name) + '</small><b>' + esc(UNIT[i.id](o.value)) + '</b></button>').join('') +
        '<button type="button" class="gp-skip" data-gp="' + i.id + '" data-value="" aria-pressed="' + (choice(i) === null) + '">안 정함</button></div></div>').join('') +
      (done.length ? '<p class="gp-done">✅ 정한 목표 · ' + done.map(i => esc(i.name) + ' <b>' + esc(UNIT[i.id](i.set)) + '</b>').join(' · ') + '</p>' : '') +
      (later.length ? '<p class="gp-later">기록이 더 쌓이면 추천할게요 · ' + later.map(i => esc(i.name)).join(', ') + '</p>' : '') +
      (open.length ? '<button type="button" class="gp-go" data-gp-go' + (n ? '' : ' disabled') + '>' + (n ? n + '개 확인하기' : '하나 이상 골라 주세요') + '</button>' : '');
  }
  function review(view) {
    const box = document.getElementById('goalRegistryPreview'), items = chosen(view), registry = state.goalRegistry === undefined ? [] : state.goalRegistry; if (!box || !items.length) return;
    try {
      let next = registry; const now = new Date().toISOString();
      for (const i of items) next = goalRegistryBuildDraft(next, {metric_id:i.id, goal_type:'annual', year:view.year, value:choice(i), effective_from:view.start}, now, uid()).next;
      goalRegistryDraft = {before:JSON.stringify(registry), next};
      box.innerHTML = '<div class="note gp-check"><b>' + view.year + ' 목표 ' + items.length + '개, 이대로 저장할까요?</b><ul>' + items.map(i => '<li>' + esc(i.name) + ' <b>' + esc(UNIT[i.id](choice(i))) + '</b></li>').join('') + '</ul><p>' + view.start + '부터 적용해요. 지금까지의 기록은 바뀌지 않아요.</p>' + goalRegistryActions('승인하고 저장') + '</div>';
      bindGoalRegistryPreview();
    } catch (error) { goalRegistryDraft = null; box.textContent = error.message; }
    box.scrollIntoView({block:'center'});
  }
  function pickClick(event) {
    const view = live(), b = event.target.closest('button'); if (!view || !b) return;
    if (b.dataset.gp) { picked.set(b.dataset.gp, b.dataset.value === '' ? null : Number(b.dataset.value)); goalRegistryDraft = null; document.getElementById('goalRegistryPreview').textContent = ''; const {gp, value} = b.dataset; mount(); document.querySelector('#goalPick [data-gp="' + gp + '"][data-value="' + value + '"]')?.focus({preventScroll:true}); }
    else if (b.hasAttribute('data-gp-go')) review(view);
  }
  function mount() {
    const host = document.getElementById('goalRegistryContent'), view = host && document.getElementById('goalRegistryForm') ? live() : null; let el = document.getElementById('goalPick');
    if (!view || !view.items.some(i => i.options.length || i.set !== null)) { if (el) el.hidden = true; return; }
    if (pickedYear !== view.year) { picked = new Map(); pickedYear = view.year; }
    if (!el) { el = document.createElement('section'); el.id = 'goalPick'; el.setAttribute('aria-label', '새해 목표 추천'); el.onclick = pickClick; host.prepend(el); }
    el.innerHTML = markup(view); el.hidden = false; homeLine();
  }
  function openPick() {
    showView('settings'); renderGoalRegistry(); mount(); const el = document.getElementById('goalPick');
    for (let p = el?.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
    el?.scrollIntoView({block:'start'});
  }
  function homeClick(event) { if (event.target.closest('[data-gp-open]')) openPick(); else if (event.target.closest('[data-gp-shut]')) { shut = true; homeLine(); } }
  // 홈에는 1월 말까지, 새해 목표를 하나도 안 정했을 때만 한 줄로 알려요.
  function homeLine() {
    const home = document.getElementById('home'), day = today(), view = !shut && home && !(day.slice(5) > '01-31' && day.slice(5) < '12-28') ? live() : null; let el = document.getElementById('homeGoalPick');
    if (!view || view.items.some(i => i.set !== null) || !view.items.some(i => i.options.length)) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('section'); el.id = 'homeGoalPick'; el.setAttribute('aria-label', '새해 목표 안내'); el.onclick = homeClick; home.append(el); }
    const html = '<img src="./assets/profiles/hani-profile-naeun.webp" alt="" loading="lazy"><b>' + view.year + ' 목표, 올해 기록으로 골라 봤어요</b><button type="button" data-gp-open>정하러 가기</button><button type="button" data-gp-shut aria-label="목표 안내 닫기">×</button>';
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } el.hidden = false;
  }
  window.HaniGoalPick = Object.freeze({build, targetYear, mount, homeLine, open:openPick});
  try { mount(); homeLine(); } catch (error) { console.warn('goal-pick', error); }
})();
