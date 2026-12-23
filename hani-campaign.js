(() => {
  'use strict';
  // 2027 캠페인 (회장님 승인 12/21): 나은 《성민의 모닝루틴》 방송 + 하루 「취향 탐험대」.
  // 방송은 기존 모닝루틴 기록(state.morningRoutine)에 남기고, 쉼표·탐험은 state.campaignEntries에만 저장해요.
  // 저장은 commit()으로만 하고, 실패하면 원래대로 되돌려요. 점수(XP)와 이어온 주는 기록을 보고 계산만 해요.
  // 지운 것처럼 보이는 기록도 removedAt만 붙이고 남겨 둬요.
  const DAY = 86400000, MAX_XP = 100, CHECK_DAYS = 14, RETURN_GAP = 7;
  const REASONS = ['아팠어요', '바빴어요', '여행'];
  const DECISIONS = [['buy', '구매'], ['keep', '지금 것 계속 쓰기'], ['replace', '대체'], ['hold', '보류'], ['drop', '제외']];
  const NO_BUY = new Set(['keep', 'hold', 'drop']);
  const STEPS = [
    ['want', '원하는 변화', 3, '예: 출근길 가방이 무거워서 어깨가 아파요'],
    ['rule', '기준 정하기', 5, '예: 노트북 들어가기 · 1kg 이하 · 예산 상한'],
    ['compare', '대안 비교', 7, '예: 지금 가방 비우기 / 후보 2개 / 파우치 추가']
  ];
  const DECISION_XP = 5, CHECK_XP = 5;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const at = date => Date.parse(date + 'T00:00:00Z'), iso = time => new Date(time).toISOString().slice(0, 10);
  const isDay = date => /^\d{4}-\d{2}-\d{2}$/.test(date || '') && Number.isFinite(at(date)) && iso(at(date)) === date;
  const shift = (date, days) => iso(at(date) + days * DAY), weekday = date => new Date(at(date)).getUTCDay();
  const monday = date => shift(date, -((weekday(date) + 6) % 7));
  const quarterOf = date => date.slice(0, 4) + '-Q' + (Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1);
  const quarterLabel = q => (String(q).split('-Q')[1] || '?') + '분기';
  const md = date => Number(date.slice(5, 7)) + '월 ' + Number(date.slice(8, 10)) + '일';
  const clip = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const num = value => { const x = Number(value); return Number.isFinite(x) ? x : 0; };
  const live = rows => (Array.isArray(rows) ? rows : []).filter(r => r && typeof r === 'object' && !Array.isArray(r) && !r.removedAt);
  const nowIso = () => new Date().toISOString();

  // ---------- 계산 (저장 없음) ----------
  function broadcastMap(morning, asOf) {
    const out = new Map();
    for (const r of Array.isArray(morning) ? morning : []) {
      if (!r || !isDay(r.date) || r.date > asOf || !Array.isArray(r.items) || !r.items.length) continue;
      const done = r.items.filter(x => x && x.done).length;
      if (!done) continue;
      out.set(r.date, done === r.items.length ? 'full' : 'quick');
    }
    return out;
  }
  function exerciseWeek(exercise, start, asOf, year) {
    const end = shift(start, 6), strong = new Set(), walk = new Map();
    for (const r of Array.isArray(exercise) ? exercise : []) {
      // 새해 첫 주는 월요일이 지난해에 걸려요. 지난해 운동은 올해 점수에 넣지 않아요.
      if (!r || !isDay(r.date) || r.date < start || r.date > end || r.date > asOf || !r.date.startsWith(year)) continue;
      if (r.strength) strong.add(r.date);
      walk.set(r.date, (walk.get(r.date) || 0) + num(r.steps));
    }
    const walkDays = [...walk.values()].filter(v => v >= 10000).length;
    if (strong.size >= 2) return {ok: true, text: `근력운동 ${strong.size}일`};
    if (walkDays >= 3) return {ok: true, text: `1만 보 ${walkDays}일`};
    return {ok: false, text: ''};
  }
  function analyseHealth({morning = [], exercise = [], entries = [], asOf, year} = {}) {
    if (!isDay(asOf)) return null;
    year = String(year || asOf.slice(0, 4));
    const all = broadcastMap(morning, asOf), days = new Map([...all].filter(([d]) => d.startsWith(year)));
    const rests = new Map(live(entries).filter(r => r.kind === 'rest' && isDay(r.week)).map(r => [r.week, r]));
    const first = monday(year + '-01-01'), nowWeek = monday(asOf), weeks = [];
    for (let w = first; w <= nowWeek; w = shift(w, 7)) {
      let count = 0;
      for (let k = 0; k < 7; k++) { const d = shift(w, k); if (d.startsWith(year) && days.has(d)) count++; }
      const auto = exerciseWeek(exercise, w, asOf, year), rest = rests.has(w);
      weeks.push({week: w, days: count, auto, rest, kept: count >= 3 || auto.ok, current: w === nowWeek});
    }
    const kept = weeks.filter(w => w.kept).length;
    const xp = Math.min(MAX_XP, days.size + kept * 3);
    const sorted = [...all.keys()].sort(), last = sorted[sorted.length - 1] || '';
    let reopen = 0;
    for (let i = 1; i < sorted.length; i++) if (sorted[i].startsWith(year) && (at(sorted[i]) - at(sorted[i - 1])) / DAY >= RETURN_GAP) reopen++;
    const gap = last ? Math.round((at(asOf) - at(last)) / DAY) : 0;
    const returning = !!last && gap >= RETURN_GAP && !all.has(asOf);
    const gapWeeks = returning ? weeks.filter(w => !w.current && w.week > monday(last) && !w.days && !w.rest && !w.kept).map(w => w.week).slice(-8) : [];
    const thisWeek = weeks[weeks.length - 1] || {days: 0, auto: {ok: false}, rest: false, kept: false};
    return {year, xp, kept, broadcastDays: days.size, today: all.get(asOf) || '', thisWeek, weeks, last, gap, returning, gapWeeks, reopen,
      month: Number(asOf.slice(5, 7)), weekNo: Math.floor((at(nowWeek) - at(first)) / (7 * DAY)) + 1};
  }
  function exploreXp(r, asOf) {
    let xp = 0;
    for (const [key, , pts] of STEPS) if (clip(r[key], 200)) xp += pts;
    if (r.decision) xp += DECISION_XP;
    if (r.decision && clip(r.check, 200)) xp += CHECK_XP;
    const on = isDay(r.decidedOn) ? r.decidedOn : r.decidedAt && isDay(String(r.decidedAt).slice(0, 10)) ? String(r.decidedAt).slice(0, 10) : '';
    const due = on ? shift(on, CHECK_DAYS) : '';
    const step = STEPS.filter(([key]) => clip(r[key], 200)).length + (r.decision ? 1 : 0) + (r.decision && clip(r.check, 200) ? 1 : 0);
    return {xp, due, ready: !!due && asOf >= due, step, done: step === 5};
  }
  function analyseExplore({entries = [], asOf, year} = {}) {
    if (!isDay(asOf)) return null;
    year = String(year || asOf.slice(0, 4));
    const list = live(entries).filter(r => r.kind === 'explore' && String(r.quarter || '').startsWith(year) && clip(r.topic, 80))
      .map(r => ({...r, ...exploreXp(r, asOf)})).sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const q = quarterOf(asOf), current = [...list].reverse().find(r => !r.done) || null;
    const xp = Math.min(MAX_XP, list.reduce((s, r) => s + r.xp, 0));
    return {year, quarter: q, xp, list, current, noBuy: list.filter(r => NO_BUY.has(r.decision)).length};
  }

  // ---------- 화면 ----------
  const ui = {reason: '', dismissed: '', editing: '', pick: '', wish: ''};
  const face = (who, size) => `<img src="./assets/profiles/thumb/hani-profile-${who}-128.webp" alt="" width="${size}" height="${size}" loading="lazy">`;
  function bar(xp) { return `<div class="cp-bar" aria-hidden="true"><i style="width:${Math.min(100, xp)}%"></i></div>`; }
  function broadcastBox(h, last) {
    if (h.today) {
      const undo = last && !last.undoneAt ? `<button type="button" class="cp-link" data-cp-undo>잘못 눌렀어요 (정정)</button>` : '';
      return `<div class="cp-done" role="status"><b>${h.today === 'quick' ? '1분 방송 완료! 짧아도 생방송이에요 🎤' : `오늘 방송 완료! 이번 주 ${h.thisWeek.days}일 채웠어요 🎤`}</b><p>「회장님, 내일 아침에도 같이 해요.」 — 나은</p>${undo}</div>`;
    }
    return `<p class="cp-hint">누르면 → 오늘 모닝루틴에 바로 체크돼요</p><div class="cp-btns"><button type="button" class="cp-main" data-cp-air="full">오늘 방송 완료 🎤</button><button type="button" class="cp-sub" data-cp-air="quick">1분 방송!</button></div>`;
  }
  function restBox(h) {
    if (!h.gapWeeks.length || ui.dismissed === h.last) return '';
    const n = h.gapWeeks.length;
    return `<div class="cp-rest"><b>쉬었던 ${n}주, 쉼표로 둘까요?</b><p>지금 지정해도 돼요. 쉼표 주는 주간 미션 계산에서 빠지고, 벌점은 없어요. 사유는 안 적어도 돼요.</p><div class="cp-chips" role="group" aria-label="사유 (선택)">${REASONS.map(r => `<button type="button" class="cp-chip" data-cp-reason="${esc(r)}" aria-pressed="${ui.reason === r}">${esc(r)}</button>`).join('')}</div><div class="cp-btns"><button type="button" class="cp-main" data-cp-rest-gap>쉼표로 지정</button><button type="button" class="cp-sub" data-cp-dismiss>그냥 둘게요</button></div></div>`;
  }
  function weeksFold(h) {
    const past = h.weeks.filter(w => !w.current).slice(-6).reverse();
    if (!past.length) return '';
    const rows = past.map(w => {
      const state = w.kept ? '✅ 이어감' : w.rest ? '🌿 쉼표' : '· 쉬었어요';
      const btn = w.kept ? '' : `<button type="button" class="cp-chip" data-cp-rest-week="${w.week}" aria-pressed="${w.rest}">${w.rest ? '쉼표 해제' : '쉼표로'}</button>`;
      return `<li><span>${md(w.week)} 주</span><em>${state}${w.days ? ` · 방송 ${w.days}일` : ''}</em>${btn}</li>`;
    }).join('');
    return `<details class="cp-fold"><summary>🗓️ 지난 주 돌아보기 · 쉼표</summary><ul>${rows}</ul></details>`;
  }
  function homeMarkup(h, e, lastLog) {
    const head = `<div class="cp-top"><span class="cp-k">LEVEL UP, HANI OS!</span><span>${Number(h.year)}년 ${h.month}월 · ${h.weekNo}주차</span></div>`;
    const naeun = h.returning
      ? `<div class="cp-air cp-return">${face('naeun', 56)}<b class="cp-big">회장님, 다시 오프닝이에요 🌱</b><p>${Math.max(1, Math.floor(h.gap / 7))}주 동안 방송이 쉬었네요. 괜찮아요, 오늘 1분 방송부터 다시 시작해요.</p><small>업적 「🌱 다시 오프닝」 받을 준비 완료</small>${broadcastBox(h, lastLog)}</div>${restBox(h)}`
      : `<div class="cp-air"><div class="cp-who">${face('naeun', 52)}<div><small>나은 · 건강·생활</small><b>《성민의 모닝루틴》 오늘 방송</b></div></div><p>모닝루틴을 다 하면 정규 방송, 바쁘면 하나만 해도 1분 방송이에요.</p>${broadcastBox(h, lastLog)}</div>`;
    const week = h.thisWeek, auto = week.auto && week.auto.ok
      ? `<p class="cp-note">운동 기록에서 이번 주 <b>${esc(week.auto.text)}</b>을 찾았어요 → 「운동한 주」 자동 인정. 다시 입력하지 않아도 돼요.</p>`
      : week.rest ? `<p class="cp-note">이번 주는 쉼표예요 🌿 미션 계산에서 빠져요.</p>`
      : h.returning ? `<p class="cp-note">쉬는 동안 깎인 점수는 없어요. 「연속 기록」 대신 올해 이어온 주로 세요.</p>` : '';
    const health = `<section class="cp-card"><div class="cp-row"><b>💪 건강·생활</b><em>${h.xp} / ${MAX_XP} XP</em></div>${bar(h.xp)}<p>올해 이어온 주 <b>${h.kept}주</b> · 모닝루틴 이번 주 <b>${week.days}일</b>/3일${h.reopen ? ` · 🌱 다시 오프닝 ${h.reopen}번` : ''}</p>${auto}${weeksFold(h)}</section>`;
    const c = e.current, haruLine = c ? `${quarterLabel(c.quarter)} 「${esc(c.topic)}」 · ${c.step}/5단계` : `${quarterLabel(e.quarter)} 탐험 주제를 정해요 →`;
    const haru = `<button type="button" class="cp-card cp-haru" data-cp-go="wishlist">${face('haru', 44)}<span class="cp-haru-t"><span class="cp-row"><b>🛍️ 취향 탐험대</b><em>${e.xp} / ${MAX_XP} XP</em></span><small>${haruLine}</small></span></button>`;
    return `${head}<h3 class="cp-title">회장님, 오늘은<br>이것 하나면 돼요</h3>${naeun}${health}${haru}<p class="cp-foot">다른 캠페인은 2~3월에 차례로 열려요</p>`;
  }
  function stepRow(r, key, title, pts, hint) {
    const text = clip(r[key], 200), editing = ui.editing === r.id + ':' + key;
    if (text && !editing) return `<li class="cp-step is-done"><span><b>✓ ${title}</b><small>${esc(text)}</small></span><em>+${pts}</em><button type="button" class="cp-link" data-cp-edit="${key}">고치기</button></li>`;
    return `<li class="cp-step"><label><b>${text ? '✏️' : '○'} ${title}</b><input type="text" maxlength="200" data-cp-field="${key}" value="${esc(text)}" placeholder="${esc(hint)}"></label><em>+${pts}</em><button type="button" class="cp-save" data-cp-save="${key}">저장</button></li>`;
  }
  function decisionRow(r) {
    const editing = ui.editing === r.id + ':decision';
    if (r.decision && !editing) {
      const label = (DECISIONS.find(d => d[0] === r.decision) || [, ''])[1];
      return `<li class="cp-step cp-decide is-done"><span><b>✓ 결정 · ${esc(label)}</b>${r.reason ? `<small>이유: ${esc(r.reason)}</small>` : ''}</span><em>+${DECISION_XP}</em><button type="button" class="cp-link" data-cp-edit="decision">고치기</button></li>`;
    }
    const pick = ui.pick || r.decision || '';
    return `<li class="cp-step cp-decide"><div class="cp-decide-in"><b>결정</b><div class="cp-chips" role="group" aria-label="결정">${DECISIONS.map(([k, t]) => `<button type="button" class="cp-chip" data-cp-pick="${k}" aria-pressed="${pick === k}">${t}</button>`).join('')}</div><label><small>이유 (한 줄, 선택)</small><input type="text" maxlength="120" data-cp-field="reason" value="${esc(r.reason || '')}" placeholder="예: 안 쓰는 물건을 빼니까 충분히 가벼워졌어요"></label></div><em>+${DECISION_XP}</em><button type="button" class="cp-save" data-cp-save="decision">결정 저장</button></li>`;
  }
  function checkRow(r) {
    const text = clip(r.check, 200);
    if (!r.decision) return `<li class="cp-step cp-later"><span><b>선택 후 확인 · 2주 뒤</b><small>결정하고 2주 뒤에 열려요</small></span><em>+${CHECK_XP}</em></li>`;
    if (text && ui.editing !== r.id + ':check') return `<li class="cp-step is-done"><span><b>✓ 2주 뒤 확인</b><small>${esc(text)}</small></span><em>+${CHECK_XP}</em><button type="button" class="cp-link" data-cp-edit="check">고치기</button></li>`;
    if (!r.ready) return `<li class="cp-step cp-later"><span><b>선택 후 확인 · 2주 뒤</b><small>${md(r.due)}부터 한 줄 남길 수 있어요</small></span><em>+${CHECK_XP}</em></li>`;
    return stepRow(r, 'check', '2주 뒤 확인', CHECK_XP, '예: 어깨가 덜 아파요');
  }
  function wishOptions(wishes) {
    const rows = (Array.isArray(wishes) ? wishes : []).filter(w => w && w.id && clip(w.name, 60) && w.status !== 'purchased').slice(0, 40);
    if (!rows.length) return '';
    return `<label><small>위시리스트와 연결 (선택)</small><select data-cp-field="wish"><option value="">연결 안 함</option>${rows.map(w => `<option value="${esc(w.id)}"${ui.wish === w.id ? ' selected' : ''}>${esc(clip(w.name, 60))}</option>`).join('')}</select></label>`;
  }
  function exploreMarkup(e, wishes) {
    const c = e.current;
    const head = `<div class="cp-who">${face('haru', 52)}<div><small>하루 · 취향 탐험대 · ${quarterLabel(c ? c.quarter : e.quarter)}</small><h3>${c ? `🧭 ${esc(c.topic)}` : '🧭 이번 분기 탐험'}</h3></div><em class="cp-xp">${e.xp} / ${MAX_XP} XP</em></div><p class="cp-lead">사도, 안 사도 같은 점수예요. 「지금 것 계속 쓰기」도 훌륭한 결정이에요.</p>`;
    let body;
    if (!c) {
      body = `<div class="cp-start"><label><small>탐험 주제</small><input type="text" maxlength="80" data-cp-field="topic" placeholder="예: 가방 다이어트"></label>${wishOptions(wishes)}<button type="button" class="cp-save" data-cp-start>탐험 시작</button></div>`;
    } else {
      const wish = c.wishId ? (Array.isArray(wishes) ? wishes : []).find(w => w && w.id === c.wishId) : null;
      body = `${wish ? `<p class="cp-note">연결된 위시: <b>${esc(clip(wish.name, 60))}</b> (위시리스트 항목은 그대로 보관해요)</p>` : ''}<ol class="cp-steps">${STEPS.map(([k, t, p, hint]) => stepRow(c, k, t, p, hint)).join('')}${decisionRow(c)}${checkRow(c)}</ol><button type="button" class="cp-link cp-stop" data-cp-stop>이 탐험 그만두기</button>`;
    }
    const badge = e.noBuy ? `<div class="cp-badge"><b>🏅 업적 「굳이 안 사도 돼」${e.noBuy > 1 ? ` ×${e.noBuy}` : ''}</b><p>「회장님, 지금 것이 제일 낫다는 결론도 좋은 결정이에요.」 — 하루</p></div>` : '';
    const past = e.list.filter(r => r !== c && r.id !== (c && c.id)).reverse().slice(0, 6);
    const history = past.length ? `<details class="cp-fold"><summary>📒 올해 탐험 기록 ${past.length}개</summary><ul>${past.map(r => `<li><span>${quarterLabel(r.quarter)} 「${esc(r.topic)}」</span><em>${esc((DECISIONS.find(d => d[0] === r.decision) || [, '진행 중'])[1])} · ${r.xp} XP</em></li>`).join('')}</ul></details>` : '';
    return `${head}${body}${badge}${history}<p class="cp-foot">할인 발견·결제에는 XP 없음 · 고친 내용은 이력으로 남아요</p>`;
  }

  // ---------- 저장 (승인된 두 곳만) ----------
  const ready = () => typeof state === 'object' && state && typeof commit === 'function';
  function writeEntries(mutate, message) {
    if (!ready()) return false;
    const before = state.campaignEntries, rows = Array.isArray(before) ? before.slice() : [];
    if (mutate(rows) === false) return false;
    state.campaignEntries = rows;
    if (commit(message)) return true;
    state.campaignEntries = before;
    try { renderAll(); } catch (error) { console.warn('campaign', error); }
    return false;
  }
  function stamp() { return new Date().toTimeString().slice(0, 5); }
  function air(mode) {
    if (!ready() || typeof morningWrite !== 'function') return;
    morningWrite(r => {
      if (r.items.some(x => x && x.done)) return false;
      const before = r.items.map(x => !!(x && x.done)), t = stamp();
      if (mode === 'full') r.items.forEach(x => { if (x) { x.done = true; x.at = t; } });
      else if (r.items[0]) { r.items[0].done = true; r.items[0].at = t; }
      else return false;
      r.broadcasts = [...(Array.isArray(r.broadcasts) ? r.broadcasts : []).map(b => ({...b})), {at: nowIso(), mode, before}];
    }, mode === 'full' ? '오늘 방송 완료! 🎤' : '1분 방송 완료! 🎤');
  }
  function undoAir() {
    if (!ready() || typeof morningWrite !== 'function') return;
    morningWrite(r => {
      const logs = (Array.isArray(r.broadcasts) ? r.broadcasts : []).map(b => ({...b})), last = logs[logs.length - 1];
      if (!last || last.undoneAt || !Array.isArray(last.before)) return false;
      r.items.forEach((x, i) => { if (x && i < last.before.length && !last.before[i]) { x.done = false; x.at = ''; } });
      last.undoneAt = nowIso(); r.broadcasts = logs;
    }, '방송 기록을 정정했어요');
  }
  function setRest(weeks, on, reason) {
    const list = weeks.filter(isDay);
    if (!list.length) return;
    writeEntries(rows => {
      let changed = false;
      for (const week of list) {
        const i = rows.findIndex(r => r && r.kind === 'rest' && r.week === week && !r.removedAt);
        if (on && i < 0) { rows.push({id: uid(), kind: 'rest', week, reason: REASONS.includes(reason) ? reason : '', createdAt: nowIso()}); changed = true; }
        if (!on && i >= 0) { rows[i] = {...rows[i], removedAt: nowIso()}; changed = true; }
      }
      return changed;
    }, on ? '쉼표로 지정했어요 🌿' : '쉼표를 풀었어요');
  }
  function patchExplore(id, change, message) {
    return writeEntries(rows => {
      const i = rows.findIndex(r => r && r.id === id && r.kind === 'explore' && !r.removedAt);
      if (i < 0) return false;
      const old = rows[i], next = {...old, history: Array.isArray(old.history) ? old.history.map(h => ({...h})) : []};
      let changed = false;
      for (const [key, value] of Object.entries(change)) {
        if ((old[key] ?? '') === value) continue;
        if (old[key]) next.history.push({at: nowIso(), field: key, from: old[key]});
        next[key] = value; changed = true;
      }
      if (!changed) return false;
      next.updatedAt = nowIso(); rows[i] = next;
    }, message);
  }

  // ---------- 연결 ----------
  const on = () => { try { return !!globalThis.stepWorldOn?.(); } catch (error) { return false; } };
  const asOfNow = () => typeof today === 'function' ? today() : iso(Date.now());
  const yearNow = () => String(globalThis.haniYear?.() || asOfNow().slice(0, 4));
  function data() {
    const asOf = asOfNow(), year = yearNow(), s = typeof state === 'object' && state ? state : {};
    const entries = Array.isArray(s.campaignEntries) ? s.campaignEntries : [];
    const health = analyseHealth({morning: s.morningRoutine, exercise: s.exercise, entries, asOf, year});
    const explore = analyseExplore({entries, asOf, year});
    const row = (Array.isArray(s.morningRoutine) ? s.morningRoutine : []).find(r => r && r.date === asOf);
    const logs = row && Array.isArray(row.broadcasts) ? row.broadcasts : [];
    return {asOf, health, explore, lastLog: logs[logs.length - 1] || null, wishes: s.wishlistItems};
  }
  function fill(el, html) { if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } }
  function homeSlot() {
    const anchor = document.getElementById('homeToday');
    if (!anchor) return null;
    let el = document.getElementById('homeCampaign');
    if (!el) { el = document.createElement('section'); el.id = 'homeCampaign'; el.className = 'home-campaign'; el.setAttribute('aria-label', '2027 캠페인'); }
    const lu = document.getElementById('homeLevelUp');
    if (lu && lu.parentNode) { if (el.nextElementSibling !== lu) lu.before(el); } else if (anchor.nextElementSibling !== el) anchor.after(el);
    return el;
  }
  function exploreSlot() {
    const shell = document.querySelector('#wishlist .wishlist-shell');
    if (!shell) return null;
    let el = document.getElementById('campaignExplore');
    if (!el) { el = document.createElement('section'); el.id = 'campaignExplore'; el.className = 'card full campaign-explore'; el.setAttribute('aria-label', '하루 취향 탐험대'); shell.prepend(el); }
    return el;
  }
  function refresh() {
    const show = on(), d = show ? data() : null;
    const home = document.getElementById('homeCampaign') || (show ? homeSlot() : null);
    const wish = document.getElementById('campaignExplore') || (show ? exploreSlot() : null);
    if (!show || !d || !d.health || !d.explore) { if (home) home.hidden = true; if (wish) wish.hidden = true; return; }
    homeSlot(); bindSlot(home);
    fill(home, homeMarkup(d.health, d.explore, d.lastLog)); home.hidden = false;
    if (wish) { bindSlot(wish); fill(wish, exploreMarkup(d.explore, d.wishes)); wish.hidden = false; }
  }
  function bindSlot(el) { el.onclick = click; }
  function value(root, key) { const el = root.querySelector(`[data-cp-field="${key}"]`); return el ? String(el.value || '') : ''; }
  function click(event) {
    const b = event.target.closest('button');
    if (!b || !this.contains(b)) return;
    const d = data(), c = d.explore && d.explore.current, ds = b.dataset;
    if (ds.cpGo) { try { showView(ds.cpGo); } catch (error) { console.warn('campaign', error); } return; }
    if (ds.cpAir) return air(ds.cpAir);
    if (b.hasAttribute('data-cp-undo')) return undoAir();
    if (ds.cpReason !== undefined) { ui.reason = ui.reason === ds.cpReason ? '' : ds.cpReason; return refresh(); }
    if (b.hasAttribute('data-cp-dismiss')) { ui.dismissed = d.health ? d.health.last : ''; return refresh(); }
    if (b.hasAttribute('data-cp-rest-gap')) { const reason = ui.reason; ui.reason = ''; return setRest(d.health ? d.health.gapWeeks : [], true, reason); }
    if (ds.cpRestWeek) { const w = d.health && d.health.weeks.find(x => x.week === ds.cpRestWeek); if (w && !w.current && !w.kept) setRest([w.week], !w.rest, ''); return; }
    if (b.hasAttribute('data-cp-start')) {
      const topic = clip(value(this, 'topic'), 80), wishId = value(this, 'wish');
      if (!topic) { const input = this.querySelector('[data-cp-field="topic"]'); if (input) input.focus(); return; }
      ui.wish = '';
      return writeEntries(rows => { rows.push({id: uid(), kind: 'explore', quarter: d.explore.quarter, topic, wishId: wishId || '', createdAt: nowIso()}); }, `취향 탐험 시작 · ${topic} 🧭`);
    }
    if (!c) return;
    if (ds.cpEdit) { ui.editing = c.id + ':' + ds.cpEdit; ui.pick = ''; return refresh(); }
    if (ds.cpPick) { ui.pick = ds.cpPick; return refresh(); }
    if (ds.cpSave === 'decision') {
      const pick = ui.pick || c.decision;
      if (!DECISIONS.some(x => x[0] === pick)) return;
      const change = {decision: pick, reason: clip(value(this, 'reason'), 120)};
      if (!c.decidedAt) { change.decidedAt = nowIso(); change.decidedOn = d.asOf; }
      ui.editing = ''; ui.pick = '';
      return patchExplore(c.id, change, '결정을 남겼어요 🛍️');
    }
    if (ds.cpSave) {
      const key = ds.cpSave;
      if (!STEPS.some(s => s[0] === key) && key !== 'check') return;
      if (key === 'check' && !c.ready) return;
      const text = clip(value(this, key), 200);
      if (!text) return;
      ui.editing = '';
      return patchExplore(c.id, {[key]: text}, '탐험 기록을 남겼어요 🧭');
    }
    if (b.hasAttribute('data-cp-stop')) {
      if (!confirm(`「${c.topic}」 탐험을 그만둘까요?\n기록은 지우지 않고 보관해요.`)) return;
      return writeEntries(rows => { const i = rows.findIndex(r => r && r.id === c.id); if (i < 0) return false; rows[i] = {...rows[i], removedAt: nowIso()}; }, '탐험을 보관했어요');
    }
  }

  window.HaniCampaign = Object.freeze({refresh, analyseHealth, analyseExplore, homeMarkup, exploreMarkup});
  try { refresh(); } catch (error) { console.warn('campaign', error); }
})();
