# TEXT DIET Phase 1A 설계 초안 (`STEP1A-DRAFT.md`)

- **작성자**: 세린 연구원 (Gemini CLI)
- **기준 코드**: `v2.9.349` (`PLAN.md` `v2.9.299` 이후 반영분 대조 완료)
- **대상**: 성민 회장님 예시 1~4 (표시 계층 전용, 저장·계산·데이터·버전·캐시 태그 변경 `0`)

---

## 1. 대상 4건 현행 코드 분석 (`파일:줄` · 현행 출력 · 2.9.309 이후 해결분)

### 이미 해결된 항목 (`2.9.299` PLAN 이후 ~ `2.9.349`)
- **AI Budget (`hani-ai-budget.js`, `index.html:1706`)**: `.budget-chips` / `.budget-chip`, `.budget-meter` 게이지, `.budget-window-chips` 리셋 카운트다운 칩, `<details class="budget-info-details">` (`ⓘ 사용 추정 안내`, `ⓘ 한도 안내`, `ⓘ 토큰 안내`, `ⓘ 표시 기준 · 연결 방법`)이 이미 반영되어 있다. Phase 1A에서 중복 수정하지 않는다.
- **뉴스룸 4컷 본문/각주 (`hani-newsroom-4cut.js:92-94`, `issuePanels()`)**: 이미지 파일명이 `^\d{3}$`인 회차는 이미지와 겹치는 `.newsroom-4cut-footnote`를 이미 숨기며, `issuePanels()`가 지표 `<table>`·핵심 사실 `<dl>`·4컷 줄거리 `<ol>`을 이미 분리 렌더링한다.
- **선례 컴포넌트 (`hani-main.js:4688-4697`, `hani-design-system.css:1543-1554`)**: `activityTrendHtml()`이 이미 `viewBox="0 0 44 44" r="18" pathLength="100"` 원형 SVG 링(`.activity-goal-ring`)과 `<details class="activity-trend-info">` (`ⓘ 기록 안내`) 패턴을 사용 중이다.

### 대상 1. 홈 「자격증 시험이 다가와요」 (`hani-main.js:6362`)
- **위치**: `renderHaniCareCards()` (`hani-main.js:6353-6365`), 자격증 분기 `6362`줄.
- **현행 출력 예**:
  - 헤더 `자격증 시험이 다가와요` + pill `30일 이내`
  - `<ul class="hani-care-list">` 안에 텍스트 줄 `<li><span>정보처리기사 · 2026-11-03</span><b>D-23</b></li>`
  - 하단 버튼 `<button class="btn sm" type="button" data-hani-care-view="certificate">자격증 보기</button>`
- **사용 가능 자산 확인**: `hani-street-journal.css:97-108`에 `./assets/street-journal/chibi-sheet-v2.webp` (2x2 투명 시트) 기반 `.hani-chibi-note` + `.hani-chibi-note-art.hsj-p-hina-cheer` (`background-position: 100% 0%`)가 이미 존재한다. JS에서 이미지 경로 문자열을 새로 넣지 않고 기존 클래스 조합만 재사용할 수 있다.
- **문제**: 시험 임박 카드가 단순 1줄 목록으로만 보여 D-Day 긴박감과 남은 기간(30일 기준)이 한눈에 들어오지 않는다.

### 대상 2. 투자 「실시간 평가 요약」 (`hani-asset-market-view.js:412-414`, `424-427`)
- **위치**: `summaryHtml(labels)` (`hani-asset-market-view.js:412-414`). `render()` (`425`, `427`)가 `[data-p-summary]`와 `#asset [data-portfolio-summary]`에 공용 주입한다. (`HaniPortfolioDisplay.describe()`는 `350-382`줄.)
- **현행 출력 예**:
  - `<div class="portfolio-summary portfolio-basis-summary">` 3카드:
    1) `가격 연결 투자상품` / `실시간 평가 ₩1,861,665 · 10/11 14:20 시세 (KST)` / `월별 확정 기록 ₩2,000,000 · 9/20 기록`
    2) `현금·기타` / `₩26,000 (9/20 기록)`
    3) `미평가 보유기록` / `0개 · 10/11 14:20 시세 (KST)`
  - 하단 3문단: `확정 기록 이후 시세 변동 −₩138,335`, `현재 투자 자산(추정) ₩1,887,665 · ...`, `증권사 총자산에서 평가액을 뺀 금액으로...`
- **문제**: 첫 카드 1칸 안에 문장형 라벨·날짜·시세 기준이 한꺼번에 들어가 있고, 하단 3문단까지 노출되어 핵심 평가금액 1개가 바로 읽히지 않는다.

### 대상 3. 가계부 「지난달과 달라진 고정비」 (`hani-main.js:4713-4718`)
- **위치**: `renderLedgerPractical()` (`hani-main.js:4713-4718`, 슬롯 `#ledgerPractical`). 계산 함수 `ledgerFixedChanges()` (`4702-4711`)와 `ledgerReimbursements()` (`4712`) 바로 아래.
- **현행 출력 예**:
  - `<details><summary>지난달과 달라진 고정비</summary>`
  - 설명 2문단(`지난달과 금액이 달라진...` + `18일~다음 달 17일 결산. 확정본으로 반영된 연속 두 완료 기간만 비교해요...`)
  - `<p>2026-08 → 2026-09</p>` 아래 각 변경 항목을 `<article><h4>통신비 · 150원 → 200원</h4><details><summary>원본 행 보기</summary><ul>...</ul></details></article>` 세로 나열
  - 같은 함수 내 `<details><summary>받을 돈 모아보기 (더치페이·환급)</summary>`도 설명 2문단 보유
- **문제**: 항목이 늘어나면 세로 `<article>` 목록으로 길어져 지난달·이번달·증감 비교가 한눈에 안 들어오며, 결산 기준 설명이 본문 상단 공간을 차지한다.

### 대상 4. 뉴스룸 「4컷 지난 호」 (`hani-newsroom-4cut.js:106-117`)
- **위치**: `render()` 내 `.newsroom-4cut-past` 렌더링 (`hani-newsroom-4cut.js:108-115`), 이미지 경로 헬퍼 `imageFile(past)` (`25`줄: `assets/newsroom-4cut/${issue.image}.webp`).
- **현행 출력 예**:
  - `<ul class="newsroom-4cut-past">` 안에 텍스트 버튼 `제4호 · 2026-10-12~10-16` 형식만 최대 8개(`list.slice(1, 9)`) 세로/기본 목록 나열.
- **문제**: 실제 4컷 WebP 자산(`assets/newsroom-4cut/001.webp`~`004.webp` 등)이 있음에도 지난 호 목록이 텍스트 버튼으로만 표시된다.

---

## 2. 파일별 최소 변경안 (`기존 줄 원문 → 새 줄`)

> 주의: `hani-main.js`는 혼합 줄바꿈(CRLF/LF) 파일이므로 패치 적용 시 **변경 대상 줄 외의 기존 줄과 줄바꿈은 절대 건드리지 않는다.** (인접한 줄은 각 원문 줄 끝 형식 유지)

### 2-1. `hani-main.js` `6362`줄 — 대상 1 (홈 자격증 30일 SVG 링 + 큰 `D-N` + 치비 스티커)

**기존 줄 원문 (`hani-main.js:6362`)**:
```js
    (certs.length?'<section class="card full" data-care-certificate><div class="sh"><h3>자격증 시험이 다가와요</h3><span class="pill">30일 이내</span></div><ul class="hani-care-list">'+certs.map(c=>'<li><span>'+esc(c.name)+' · '+esc(c.examDate)+'</span><b>'+esc(certificateDday(c))+'</b></li>').join('')+'</ul><button class="btn sm" type="button" data-hani-care-view="certificate">자격증 보기</button></section>':'');
```

**새 줄**:
```js
    (certs.length?'<section class="card full" data-care-certificate><div class="sh"><div class="ds-cert-title"><span class="hani-chibi-note ds-cert-chibi" aria-hidden="true"><span class="hani-chibi-note-art hsj-p-hina-cheer"></span></span><h3>자격증 시험이 다가와요</h3></div><span class="pill">30일 이내</span></div><ul class="hani-care-list ds-cert-list">'+certs.map(c=>{const d=Math.max(0,Math.min(30,Number(certificateDays(c))||0)),pct=d===0?100:Math.max(6,Math.round((30-d)/30*100));return '<li class="ds-cert-row"><div class="ds-cert-ringbox"><svg class="ds-ring" viewBox="0 0 44 44" aria-hidden="true"><circle class="ds-ring__track" cx="22" cy="22" r="18"/><circle class="ds-ring__fill" cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="'+pct+' 100"/></svg><strong class="ds-dday-hero">'+esc(certificateDday(c))+'</strong></div><div class="ds-cert-meta"><span class="ds-cert-name">'+esc(c.name)+'</span><span class="ds-chip">'+esc(c.examDate)+'</span></div></li>'}).join('')+'</ul><button class="btn sm" type="button" data-hani-care-view="certificate">자격증 보기</button></section>':'');
```
- **설계 포인트**:
  - `certificateDays(c)`는 바로 위 `6350`줄에 정의된 기존 순수 함수를 재사용한다.
  - `.hani-chibi-note` + `.hani-chibi-note-art.hsj-p-hina-cheer` 클래스 조합으로 `hani-street-journal.css:106-108`의 `./assets/street-journal/chibi-sheet-v2.webp`를 그대로 쓰므로 새 asset 경로나 `fetch`가 없다.
  - `[data-care-certificate]`, `[data-hani-care-view="certificate"]`, `D-N` / `D-Day` 문자열과 `data-care-campus` 순서는 그대로 유지된다.

---

### 2-2. `hani-asset-market-view.js` `412-414`줄 — 대상 2 (투자 실시간 평가 요약: 큰 금액 1개 + 칩 + `ⓘ` 접기)

**기존 줄 원문 (`hani-asset-market-view.js:412-414`)**:
```js
  function summaryHtml(labels){
    return '<div class="portfolio-summary portfolio-basis-summary"><div><small>가격 연결 투자상품</small><strong>'+e(labels.live)+'</strong><small>'+e(labels.recorded)+'</small></div><div><small>'+e(labels.cashLabel)+'</small><strong>'+e(labels.cash)+'</strong></div><div><small>미평가 보유기록</small><strong>'+e(labels.unpriced)+'</strong></div></div><p>'+e(labels.reconciliation)+'</p><p><b>'+e(labels.estimated)+'</b></p>'+(labels.cashNote?'<p class="portfolio-note">'+e(labels.cashNote)+'</p>':'');
  }
```

**새 줄**:
```js
  function summaryHtml(labels){
    const liveParts=String(labels.live||'').split(' · '),heroAmount=liveParts[0].replace(/^실시간 평가\s*/,'')||'—',quoteTime=(liveParts[1]||'').replace(/\s*\(KST\)\s*$/,''),unpricedCount=String(labels.unpriced||'0개').split(' · ')[0];
    return '<div class="portfolio-summary portfolio-basis-summary ds-kpi-grid"><div class="ds-kpi-hero"><span class="ds-kpi-label">실시간 평가</span><strong class="ds-kpi-value">'+e(heroAmount)+'</strong><div class="ds-chip-row">'+(quoteTime?'<span class="ds-chip">'+e(quoteTime)+'</span>':'')+'<span class="ds-chip">미평가 '+e(unpricedCount)+'</span></div></div><div><small>'+e(labels.cashLabel)+'</small><strong>'+e(labels.cash)+'</strong></div></div><details class="ds-info-fold"><summary>ⓘ 평가 기준 · 변동 상세</summary><div class="ds-info-body"><p>'+e(labels.live)+'</p><p>'+e(labels.recorded)+'</p><p>'+e(labels.reconciliation)+'</p><p><b>'+e(labels.estimated)+'</b></p>'+(labels.cashNote?'<p class="portfolio-note">'+e(labels.cashNote)+'</p>':'')+'</div></details>';
  }
```
- **설계 포인트**:
  - `HaniPortfolioDisplay.describe()` (`350-382`줄), 계좌/수량/시세 계산(`render()` 포함) 변경 `0`.
  - `summaryHtml` 내부에서 외부 헬퍼 `e()` 외 어떠한 전역 함수도 호출하지 않으므로 `hani-qa-easy-cleanup.test.mjs:109`의 격리 VM(`{e:esc}`)과 현금 라벨 정확 일치(`<small>'+cashLabel+'</small><strong>'+cash+'</strong>`)가 그대로 성립한다.
  - `labels.live`, `labels.recorded`, `labels.reconciliation`, `labels.estimated`, `labels.cashNote` 원문은 `<details class="ds-info-fold">` 안에 그대로 보존한다(열림/닫힘 상태는 저장하지 않음).

---

### 2-3. `hani-main.js` `4717`줄 — 대상 3 (가계부 「지난달과 달라진 고정비」 비교 표 + 배지 + `ⓘ` 접기)

**기존 줄 원문 (`hani-main.js:4717`)**:
```js
  slot.innerHTML=`<details><summary>지난달과 달라진 고정비</summary><p class="sub">지난달과 금액이 달라진 고정비를 보여드려요.</p><p class="sub">18일~다음 달 17일 결산. 확정본으로 반영된 연속 두 완료 기간만 비교해요. 같은 내용·결제수단·세부 분류 기준의 변경 후보예요.</p>${!comparison.ready?'<p>비교 보류 · 연속된 완료 결산 확정본 2개가 필요해요. 진행 중·미확정·불완전 기간은 제외해요.</p>':`<p>${esc(comparison.previous)} → ${esc(comparison.latest)}</p>${comparison.changes.map(x=>`<article><h4>${esc(x.name)} · ${x.before===null?'새 항목':`${esc(won(x.before))} →`} ${esc(won(x.total))}</h4><details><summary>원본 행 보기</summary><ul>${x.previousRows.map(r=>source(r,x.previousMonth)).join('')}${x.rows.map(r=>source(r,x.month)).join('')}</ul></details></article>`).join('')||'<p>이 두 기간에서 확인된 고정비 금액 변화가 없어요.</p>'}`}</details><details><summary>받을 돈 모아보기 (더치페이·환급)</summary><p class="sub">더치페이·환급 등 받을 예정인 돈을 모았으며, 수령 여부는 따로 확인해 주세요.</p><p class="sub">기록된 회수예정액을 모았어요. 수령 여부를 나타내는 기록은 없어요.</p>${refunds.map(group=>`<h4>${esc(group.month)} 결산월</h4><ul>${group.rows.map(row=>`<li><b>${esc(won(row.reimbursement))}</b> · ${esc(row.date)} · ${esc(row.content||row.detail)} · 메모: ${esc(row.note||'없음')}</li>`).join('')}</ul>`).join('')||'<p>회수예정액이 적힌 행이 없어요.</p>'}</details>`;
```

**새 줄**:
```js
  slot.innerHTML=`<details><summary>지난달과 달라진 고정비</summary><p class="sub">지난달과 금액이 달라진 고정비를 보여드려요.</p><details class="ds-info-fold"><summary>ⓘ 비교 기준</summary><p class="sub">18일~다음 달 17일 결산. 확정본으로 반영된 연속 두 완료 기간만 비교해요. 같은 내용·결제수단·세부 분류 기준의 변경 후보예요.</p></details>${!comparison.ready?'<p class="ds-empty-note">비교 보류 · 연속된 완료 결산 확정본 2개가 필요해요.</p>':`<div class="ds-chip-row"><span class="ds-chip">${esc(comparison.previous)} → ${esc(comparison.latest)}</span><span class="ds-chip">${comparison.changes.length}건 변경</span></div>${comparison.changes.length?`<div class="ds-table-wrap"><table class="ds-ledger-diff-table"><thead><tr><th scope="col">항목</th><th scope="col" class="num">지난달</th><th scope="col" class="num">이번달</th><th scope="col" class="num">차이</th></tr></thead><tbody>${comparison.changes.map(x=>{const d=x.before===null?null:x.total-x.before,badge=d===null?'<span class="ds-delta-chip is-new">새 항목</span>':`<span class="ds-delta-chip ${d>0?'is-up':d<0?'is-down':'is-flat'}">${d>0?'▲':d<0?'▼':'−'} ${esc(won(Math.abs(d)))}</span>`;return `<tr><td>${esc(x.name)}</td><td class="num">${x.before===null?'—':esc(won(x.before))}</td><td class="num">${esc(won(x.total))}</td><td class="num">${badge}</td></tr><tr class="ds-ledger-source-row"><td colspan="4"><details class="ds-ledger-source"><summary>원본 행 보기</summary><ul>${x.previousRows.map(r=>source(r,x.previousMonth)).join('')}${x.rows.map(r=>source(r,x.month)).join('')}</ul></details></td></tr>`;}).join('')}</tbody></table></div>`:'<p class="ds-empty-note">이 두 기간에서 확인된 고정비 금액 변화가 없어요.</p>'}`}</details><details><summary>받을 돈 모아보기 (더치페이·환급)</summary><p class="sub">더치페이·환급 등 받을 예정인 돈을 모았으며, 수령 여부는 따로 확인해 주세요.</p><details class="ds-info-fold"><summary>ⓘ 기록 기준</summary><p class="sub">기록된 회수예정액을 모았어요. 수령 여부를 나타내는 기록은 없어요.</p></details>${refunds.map(group=>`<h4>${esc(group.month)} 결산월</h4><ul>${group.rows.map(row=>`<li><b>${esc(won(row.reimbursement))}</b> · ${esc(row.date)} · ${esc(row.content||row.detail)} · 메모: ${esc(row.note||'없음')}</li>`).join('')}</ul>`).join('')||'<p>회수예정액이 적힌 행이 없어요.</p>'}</details>`;
```
- **설계 포인트**:
  - `ledgerFixedChanges()`와 `ledgerReimbursements()` 계산 로직은 변경 `0`.
  - `<summary>...</summary><p class="sub">...` 바로 인접 구조를 유지해 `hani-qa-easy-cleanup.test.mjs:128-129`의 정규식 계약을 그대로 지킨다.
  - 각 항목별 `<details><summary>원본 행 보기</summary>...</details>`를 4열 숫자 셀과 분리된 `<tr class="ds-ledger-source-row"><td colspan="4">`에 두어 390px 모바일에서도 4열 숫자가 깨지지 않는다.

---

### 2-4. `hani-newsroom-4cut.js` `108-115`줄 — 대상 4 (4컷 지난 호 가로 썸네일 카드 스트립)

**기존 줄 원문 (`hani-newsroom-4cut.js:108-115`)**:
```js
    for (const past of list.slice(1, 9)) {
      const li = document.createElement('li'), button = document.createElement('button');
      button.type = 'button'; button.textContent = `제${past.number}호 · ${past.week}`;
      button.setAttribute('aria-label', `제${past.number}호 · ${past.week} · ${past.title}`);
      button.setAttribute('aria-pressed', String(past.number === selected));
      button.onclick = () => { selected = past.number; render(); };
      li.append(button); archive.append(li);
    }
```

**새 줄**:
```js
    for (const past of list.slice(1, 9)) {
      const li = document.createElement('li'), button = document.createElement('button');
      const thumb = document.createElement('img'), issueNo = document.createElement('span'), weekLabel = document.createElement('small');
      button.type = 'button'; button.className = 'ds-4cut-past-card';
      thumb.className = 'newsroom-4cut-thumb'; thumb.src = imageFile(past); thumb.alt = '';
      thumb.width = 120; thumb.height = 160; thumb.loading = 'lazy'; thumb.decoding = 'async';
      issueNo.className = 'ds-4cut-past-no'; issueNo.textContent = `제${past.number}호`;
      weekLabel.className = 'ds-4cut-past-week'; weekLabel.textContent = past.week;
      button.append(thumb, issueNo, weekLabel);
      button.setAttribute('aria-label', `제${past.number}호 · ${past.week} · ${past.title}`);
      button.setAttribute('aria-pressed', String(past.number === selected));
      button.onclick = () => { selected = past.number; render(); };
      li.append(button); archive.append(li);
    }
```
- **설계 포인트**:
  - `hani-newsroom-4cut-230.test.mjs:135` 금칙어(`.innerHTML`, `.addEventListener`, `localStorage`, `sessionStorage`, `MutationObserver`)를 `0`건 유지하기 위해 `document.createElement` + `className` + `append`만 사용한다.
  - 정적 리터럴 대신 기존 `imageFile(past)`를 호출하므로 `collectReferences('hani-newsroom-4cut.js', source)` 결과(`['assets/data/newsroom-4cut/issues.json']`)가 변하지 않는다.
  - `button.onclick`, `aria-pressed`, `aria-label`, `.newsroom-4cut-archive` 지속 슬롯이 그대로 유지된다.

---

## 3. 공용 CSS 블록 및 배치 위치

### 배치 위치 및 캐스케이드 근거
- **추가 위치**: **`hani-design-system.css` 파일 맨 끝 (`4276`줄 다음)**
- **근거**:
  1. `index.html:86`에 이미 연결되어 있어 `index.html` 및 `?v=` 캐시 태그를 건드리지 않는다(`proactive-204` 캐시 불변 규칙 준수).
  2. `index.html` 로드 순서상 `hani-portfolio-preview.css`(`88`줄)와 `hani-street-journal.css`(`90`줄)가 `hani-design-system.css` 뒤에 오지만, 아래 모든 공용/대상 규칙을 **`#app .ds-*`** (명시도 `(1, 1+, 0)`)로 선언하면 `.portfolio-summary`·`.portfolio-basis-summary`(`(0, 1~2, 0)`) 및 `hani-style-01.css:32`의 전역 `table{min-width:760px}`(`(0, 0, 1)`)를 안정적으로 덮어쓴다.
  3. 6개 Finish(`porcelain-cream`, `pure-white`, `sakura-pink`, `alpine-blue`, `midnight-black`, `titanium-graphite`)의 `--surface-panel`, `--surface-raised`, `--border-subtle`, `--border-strong`, `--text-primary`, `--text-secondary`, `--control-accent`, `--control-soft` 토큰을 그대로 상속한다.

### 전체 CSS 블록 (`hani-design-system.css` 끝 추가용)

```css
/* ===== Text Diet Phase 1A: Shared Visual Primitives & 4 Targets ===== */
#app .ds-chip-row{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:6px;
  margin-top:8px;
  min-width:0;
}
#app .ds-chip{
  display:inline-flex;
  align-items:center;
  gap:4px;
  max-width:100%;
  padding:4px 9px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:999px;
  background:var(--surface-panel,var(--panel,#fff));
  color:var(--text-secondary,var(--muted,#5c6578));
  font-size:12px;
  font-weight:700;
  line-height:1.35;
  font-variant-numeric:tabular-nums;
  overflow-wrap:anywhere;
}
#app .ds-ring{
  width:44px;
  height:44px;
  flex:0 0 44px;
  transform:rotate(-90deg);
}
#app .ds-ring circle{
  fill:none;
  stroke-width:4;
}
#app .ds-ring__track{
  stroke:var(--border-subtle,var(--line,#e6e9f0));
}
#app .ds-ring__fill{
  stroke:var(--control-accent,var(--structure-accent,var(--primary,#7569e8)));
  stroke-linecap:round;
}
#app .ds-delta-chip{
  display:inline-flex;
  align-items:center;
  gap:3px;
  padding:3px 8px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:999px;
  font-size:12px;
  font-weight:800;
  line-height:1.35;
  white-space:nowrap;
  font-variant-numeric:tabular-nums;
}
#app .ds-delta-chip.is-new{
  background:var(--control-soft,rgba(117,105,232,.12));
  border-color:color-mix(in srgb,var(--control-accent,var(--primary,#7569e8)) 35%,transparent);
  color:var(--control-accent,var(--structure-accent,var(--primary,#7569e8)));
}
#app .ds-delta-chip.is-up{
  background:color-mix(in srgb,#c9364c 11%,var(--surface-raised,#fff));
  border-color:color-mix(in srgb,#c9364c 30%,transparent);
  color:#b42338;
}
#app .ds-delta-chip.is-down{
  background:color-mix(in srgb,#1f5ec7 11%,var(--surface-raised,#fff));
  border-color:color-mix(in srgb,#1f5ec7 30%,transparent);
  color:#1c4ea8;
}
#app .ds-delta-chip.is-flat{
  background:var(--surface-raised,var(--panel2,#f5f7fb));
  color:var(--text-secondary,var(--muted,#5c6578));
}
#app .ds-info-fold{
  margin-top:10px;
  color:var(--text-secondary,var(--muted,#5c6578));
  font-size:12px;
}
#app .ds-info-fold>summary{
  display:inline-flex;
  align-items:center;
  gap:5px;
  width:fit-content;
  min-height:36px;
  padding:4px 10px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:999px;
  background:var(--surface-raised,var(--panel2,#f5f7fb));
  color:var(--text-secondary,var(--muted,#5c6578));
  font-size:12px;
  font-weight:700;
  cursor:pointer;
  list-style:none;
}
#app .ds-info-fold>summary::-webkit-details-marker{display:none}
#app .ds-info-fold>summary:focus-visible{
  outline:2px solid var(--control-accent,var(--structure-accent,currentColor));
  outline-offset:2px;
}
#app .ds-info-fold .ds-info-body,
#app .ds-info-fold>p{
  margin:8px 0 0;
  padding:10px 12px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:12px;
  background:var(--surface-raised,var(--panel2,#f5f7fb));
  color:var(--text-secondary,var(--muted,#5c6578));
  font-size:12px;
  line-height:1.6;
  overflow-wrap:anywhere;
}
#app .ds-info-fold .ds-info-body p{margin:4px 0}
#app .ds-info-fold .ds-info-body p:first-child{margin-top:0}
#app .ds-info-fold .ds-info-body p:last-child{margin-bottom:0}

/* Target 1: Home Certificate 30-day Ring + Big D-N + Chibi Sticker */
#app [data-care-certificate] .ds-cert-title{
  display:flex;
  align-items:center;
  gap:8px;
  min-width:0;
}
#app [data-care-certificate] .ds-cert-chibi{
  margin:0;
  flex:0 0 auto;
}
#app [data-care-certificate] .ds-cert-chibi .hani-chibi-note-art{
  width:40px;
  height:40px;
  flex:0 0 40px;
}
#app [data-care-certificate] .ds-cert-list{
  gap:8px;
  margin-bottom:12px;
}
#app [data-care-certificate] .ds-cert-row{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:10px 14px;
  padding:10px 12px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:14px;
  background:var(--surface-raised,var(--panel2,#f5f7fb));
}
#app [data-care-certificate] .ds-cert-ringbox{
  display:flex;
  align-items:center;
  gap:10px;
  flex:0 0 auto;
}
#app [data-care-certificate] .ds-dday-hero{
  font-size:22px;
  font-weight:900;
  line-height:1.1;
  letter-spacing:-.02em;
  color:var(--text-primary,var(--text,#202638));
  font-variant-numeric:tabular-nums;
}
#app [data-care-certificate] .ds-cert-meta{
  display:flex;
  flex-direction:column;
  align-items:flex-end;
  gap:4px;
  min-width:0;
  flex:1 1 140px;
}
#app [data-care-certificate] .ds-cert-name{
  font-size:14px;
  font-weight:700;
  color:var(--text-primary,var(--text,#202638));
  overflow-wrap:anywhere;
}

/* Target 2: Investment Summary Hero KPI + Chips (overrides .portfolio-basis-summary) */
#app .portfolio-summary.ds-kpi-grid{
  display:grid;
  grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);
  gap:12px;
  min-width:0;
}
#app .portfolio-summary.ds-kpi-grid .ds-kpi-hero{
  min-width:0;
}
#app .portfolio-summary.ds-kpi-grid .ds-kpi-hero .ds-kpi-label{
  display:block;
  font-size:12px;
  font-weight:700;
  color:var(--text-secondary,var(--muted,#5c6578));
}
#app .portfolio-summary.ds-kpi-grid .ds-kpi-hero .ds-kpi-value{
  display:block;
  margin-top:8px;
  font-size:clamp(24px,3vw,32px);
  font-weight:900;
  line-height:1.2;
  letter-spacing:-.03em;
  color:var(--text-primary,var(--text,#202638));
  font-variant-numeric:tabular-nums;
  overflow-wrap:anywhere;
}

/* Target 3: Ledger Fixed Changes 4-Column Comparison Table */
#app .ledger-practical .ds-empty-note{
  margin:8px 0 0;
  font-size:13px;
  color:var(--text-secondary,var(--muted,#5c6578));
}
#app .ledger-practical .ds-table-wrap{
  margin-top:10px;
  max-width:100%;
  overflow-x:auto;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:14px;
  background:var(--surface-panel,var(--panel,#fff));
}
#app .ledger-practical .ds-ledger-diff-table{
  width:100%;
  min-width:0;
  border-collapse:collapse;
  table-layout:fixed;
  font-variant-numeric:tabular-nums;
}
#app .ledger-practical .ds-ledger-diff-table th,
#app .ledger-practical .ds-ledger-diff-table td{
  padding:9px 8px;
  border-bottom:1px solid var(--border-subtle,var(--line,#e6e9f0));
  font-size:13px;
  line-height:1.4;
  color:var(--text-primary,var(--text,#202638));
  overflow-wrap:anywhere;
}
#app .ledger-practical .ds-ledger-diff-table th{
  background:var(--surface-raised,var(--panel2,#f5f7fb));
  color:var(--text-secondary,var(--muted,#5c6578));
  font-size:11px;
  font-weight:800;
  white-space:nowrap;
}
#app .ledger-practical .ds-ledger-diff-table .num{
  text-align:right;
  white-space:nowrap;
}
#app .ledger-practical .ds-ledger-source-row td{
  padding:4px 8px 10px;
  background:var(--surface-raised,var(--panel2,#f5f7fb));
}
#app .ledger-practical .ds-ledger-source summary{
  padding:4px 0;
  font-size:12px;
  font-weight:700;
  color:var(--text-secondary,var(--muted,#5c6578));
}
#app .ledger-practical .ds-ledger-source ul{
  margin:6px 0 0;
  padding-left:18px;
  font-size:12px;
  line-height:1.55;
}

/* Target 4: Newsroom 4cut Past Thumbnail Horizontal Strip */
#app #newsroom .newsroom-4cut .newsroom-4cut-past{
  display:flex;
  flex-direction:row;
  gap:10px;
  list-style:none;
  margin:10px 0 0;
  padding:2px 2px 10px;
  max-width:100%;
  overflow-x:auto;
  overflow-y:hidden;
  scroll-snap-type:x mandatory;
  -webkit-overflow-scrolling:touch;
}
#app #newsroom .newsroom-4cut .newsroom-4cut-past li{
  flex:0 0 116px;
  padding:0;
  scroll-snap-align:start;
}
#app #newsroom .newsroom-4cut .newsroom-4cut-past .ds-4cut-past-card{
  display:grid;
  gap:6px;
  width:100%;
  min-height:0;
  padding:8px;
  text-align:left;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:12px;
  background:var(--surface-raised,var(--panel2,#f5f7fb));
  color:var(--text-primary,var(--text,#202638));
}
#app #newsroom .newsroom-4cut .newsroom-4cut-past .ds-4cut-past-card[aria-pressed="true"]{
  border:2px solid var(--control-accent,var(--structure-accent,var(--primary,#7569e8)));
  background:var(--surface-panel,var(--panel,#fff));
}
#app #newsroom .newsroom-4cut .newsroom-4cut-thumb{
  display:block;
  width:100%;
  aspect-ratio:3/4;
  height:auto;
  object-fit:cover;
  border-radius:8px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  background:var(--surface-panel,var(--panel,#fff));
}
#app #newsroom .newsroom-4cut .ds-4cut-past-no{
  font-size:12px;
  font-weight:800;
  line-height:1.3;
}
#app #newsroom .newsroom-4cut .ds-4cut-past-week{
  font-size:11px;
  line-height:1.3;
  color:var(--text-secondary,var(--muted,#5c6578));
  overflow-wrap:anywhere;
}

/* Dark Finishes (midnight-black & titanium-graphite) */
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app .ds-delta-chip.is-up{
  color:#ff8a98;
  border-color:rgba(255,138,152,.35);
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app .ds-delta-chip.is-down{
  color:#8ab8ff;
  border-color:rgba(138,184,255,.35);
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app :is(.ds-chip,.ds-info-fold>summary,.ds-info-fold .ds-info-body,.ds-info-fold>p,.ds-cert-row,.ds-ledger-diff-table th,.ds-ledger-diff-table td,.ds-ledger-source-row td,.ds-4cut-past-card){
  border-color:var(--border-subtle);
  color:var(--text-primary);
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app :is(.ds-chip,.ds-info-fold>summary,.ds-info-fold .ds-info-body,.ds-info-fold>p,.ds-cert-row,.ds-ledger-source-row td){
  background:var(--surface-raised);
  color:var(--text-secondary);
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app .ds-dday-hero,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app .ds-cert-name,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app .ds-kpi-hero .ds-kpi-value,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app .ds-ledger-diff-table td,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app .ds-4cut-past-no{
  color:var(--text-primary);
}

/* 390px Phone Viewport Zero Horizontal Overflow */
@media(max-width:640px){
  #app .portfolio-summary.ds-kpi-grid{
    grid-template-columns:minmax(0,1fr);
  }
  #app [data-care-certificate] .ds-cert-meta{
    align-items:flex-start;
  }
  #app .ledger-practical .ds-ledger-diff-table th,
  #app .ledger-practical .ds-ledger-diff-table td{
    padding:8px 5px;
    font-size:12px;
  }
  #app .ledger-practical .ds-delta-chip{
    font-size:11px;
    padding:2px 6px;
  }
  #app #newsroom .newsroom-4cut .newsroom-4cut-past li{
    flex-basis:98px;
  }
}
```

---

## 4. 기존 `scripts/` 테스트 영향 목록 및 완화 방법 (시험 약화 없음)

| 테스트 파일 | 영향 지점 (줄 번호) | 원인 | 완화 방법 (기존 검증 강도 유지) |
|---|---|---|---|
| `scripts/hani-invest-split-ui.test.mjs` | `46-52`, `61`줄 | Playwright의 `locator('#asset [data-portfolio-summary]').innerText()`는 Chromium 레이아웃 기준으로 동작해 닫힌 `<details class="ds-info-fold">` 안의 문자열(`/월별 확정 기록/`, `/확정 기록 이후 시세 변동/`, `/현재 투자 자산\(추정\)/`)을 읽지 못한다. | 단언문(`assert.match`)을 지우지 말고, `innerText()` 읽기 직전에 접기 토글을 클릭하거나 `summary.click()` 후(`#asset [data-portfolio-summary] .ds-info-fold summary` 및 `#portfolioLivePreview [data-p-summary] .ds-info-fold summary`) 동일한 5개 정규식·동등성(`assetBasis`) 단언을 그대로 실행한다. (펼침 전 큰 평가액·칩 확인 단언은 별도 추가 가능) |
| `scripts/hani-newsroom-4cut-230.test.mjs` | `37-42`, `115-116`줄 | 실제 브라우저(`264`줄 `allTextContents()`)는 자식 `<span>제10호</span><small>...</small>`의 텍스트를 합쳐 `^제(\d+)호`를 정상 반환하지만, Node 단위 테스트의 가짜 DOM 팩토리 `element()`(`38`줄)는 `textContent: ''` 정적 문자열만 갖고 있어 자식 요소(`button.append(...)`) 추가 시 `button.textContent`가 `''`로 남는다. | `116`줄의 `assert.deepEqual(buttons.map(b=>b.textContent.match(/^제(\d+)호/)[1]), ...)`를 건드리지 말고, `38`줄 `element()` 가짜 DOM이 실제 DOM 명세대로 동작하도록 `_text: ''`와 `get textContent(){ return this.children.length ? this.children.map(c => c.textContent).join('') : this._text; }`, `set textContent(v){ this._text = v; }`를 구현한다. |
| `scripts/hani-qa-easy-cleanup.test.mjs` | `107-116`줄 (영향 없음) / `126-130`줄 (영향 없음) | `109`줄은 `summaryHtml`을 `{e: esc}`만으로 실행하고 `<small>${cashLabel}</small><strong>₩26,000</strong>` 일치 검사, `128-129`줄은 `</summary><p class="sub">...` 인접 일치 검사를 수행. | 본 초안의 `summaryHtml`은 외부 의존성 없이 `e`만 쓰고 `<small>...</small><strong>...</strong>` 태그 인접을 유지했으며, `renderLedgerPractical`도 첫 줄 `<p class="sub">`를 `</summary>` 바로 뒤에 유지해 무수정 PASS. |
| `scripts/hani-invest-basis.test.cjs` | `72-77`줄 (영향 없음) | `summaryHtml` 결과 문자열(`innerHTML`) 내 정규식 일치(`/실시간 평가 ₩1,861,665/`, `/월별 확정 기록 ₩2,000,000.*9\/20 기록/`, `/−₩138,335/`, `/미평가 보유기록 1개/`)를 검사. | `describe()` 무변경 + 해당 문구 전체가 `.ds-info-fold` 내부 `innerHTML`에 그대로 존재하므로 무수정 PASS. |
| `scripts/hani-proactive-204.test.mjs` | `118-129`, `169-199`줄 (영향 없음) | `data-care-assignment < data-care-campus < data-care-certificate`, `/D-23/`, `/D-22/`, `index.html` 캐시 태그, 미수정 줄 EOL 보존, `id=` 중복 금지 검사. | 본 초안은 `certificateDays`/`certificateDday` 기존 스코프만 사용하며 `index.html`, `id`, `?v=`, 미수정 줄 EOL을 전혀 건드리지 않으므로 무수정 PASS. |
| `scripts/hani-app-216-practical.test.cjs` | `40-52`줄 (영향 없음) | `ledgerFixedChanges()`, `ledgerReimbursements()` 계산 함수 및 불변성만 검증. | 계산 함수 수정 `0`이므로 무수정 PASS. |

---

## 5. 신규 검증 스크립트 초안 (`scripts/hani-text-diet-1a.test.mjs`)

> 현재 단계에서는 기존 파일을 건드리지 않는 초안 문서이므로 아래 스크립트를 적용 패치 단계에서 `scripts/hani-text-diet-1a.test.mjs`로 생성한다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const pick = (src, a, b) => {
  const start = src.indexOf(a);
  const end = b ? src.indexOf(b, start) : src.length;
  assert.ok(start >= 0 && end > start, `anchor missing: ${a}`);
  return src.slice(start, end);
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const won = v => Number(v).toLocaleString('ko-KR') + '원';

test('Target 1: home certificate card renders 30-day SVG ring, big D-N, date chip and chibi sticker with 0 writes', () => {
  const main = read('hani-main.js');
  const slice = pick(main, 'function certificateDays(', 'function updateHomeNewsCount(');
  const writes = [];
  let slot = null;
  const parent = {
    querySelector: () => slot,
    insertBefore: el => { slot = el; }
  };
  const ctx = vm.createContext({
    state: {
      certificates: [
        {name: '정보처리기사', examDate: '2026-11-03'},
        {name: '오늘 시험', examDate: '2026-10-11'}
      ]
    },
    careCampusGroups: () => [],
    campusAssignments: () => [],
    careKoreaPeriod: () => ({day: '2026-10-11'}),
    careDateAt: d => Date.parse(d + 'T00:00:00Z'),
    esc,
    calculate: () => ({holdings: []}),
    window: {},
    document: {
      createElement: () => ({
        dataset: {},
        innerHTML: '',
        querySelector: () => null,
        querySelectorAll: () => []
      })
    },
    localStorage: {setItem: (...a) => writes.push(a), removeItem: (...a) => writes.push(a), clear: () => writes.push('clear')},
    sessionStorage: {setItem: (...a) => writes.push(a)},
    showView: () => {}
  });
  vm.runInContext(slice + ';renderHaniCareCards(parent);', Object.assign(ctx, {parent}));
  assert.ok(slot && !slot.hidden);
  assert.match(slot.innerHTML, /data-care-certificate/);
  assert.match(slot.innerHTML, /class="ds-ring"/);
  assert.match(slot.innerHTML, /pathLength="100"/);
  assert.match(slot.innerHTML, /class="ds-dday-hero">D-Day</);
  assert.match(slot.innerHTML, /class="ds-dday-hero">D-23</);
  assert.match(slot.innerHTML, /class="ds-chip">2026-11-03</);
  assert.match(slot.innerHTML, /hsj-p-hina-cheer/);
  assert.match(slot.innerHTML, /data-hani-care-view="certificate"/);
  assert.deepEqual(writes, []);
});

test('Target 2: investment summary renders hero KPI, chips and info fold without altering describe() or cash contract', async () => {
  const src = read('hani-asset-market-view.js');
  const start = src.indexOf('/* HANI PORTFOLIO READ-ONLY BUNDLE START */');
  const rendererStart = src.indexOf('/* Read-only Phase B;', start);
  const writes = [];
  const node = () => ({innerHTML: '', textContent: '', value: '', setAttribute(){}});
  const slots = Object.fromEntries(['[data-p-content]','[data-p-summary]','[data-p-account]','[data-p-currency]','[data-p-coverage]'].map(k => [k, node()]));
  const assetSlot = node();
  const rootEl = {innerHTML: '', clientWidth: 900, querySelector: k => slots[k], querySelectorAll: () => [], addEventListener(){}};
  const source = {
    state: {
      accounts: [{id: 'a', name: '계좌A'}],
      instruments: [{id: 'kr1', ticker: '005930', market: 'KR'}],
      investmentBrokerSnapshots: [{
        id: 'snap1', mode: 'actual', recordType: 'actual', status: 'confirmed',
        period: '2026-09', snapshotDate: '2026-09-20', flowSummary: {},
        accounts: [{
          accountId: 'a', enabled: true, holdingListMode: 'complete', estimatedAssets: 2026000,
          holdings: [{instrumentId: 'kr1', ticker: '005930', name: '삼성전자', currency: 'KRW', quantity: 3, evaluationAmount: 2000000}]
        }]
      }]
    },
    brokerRecords: [{
      snapshot: {id: 'snap1', mode: 'actual', recordType: 'actual', status: 'confirmed', period: '2026-09', snapshotDate: '2026-09-20'},
      summary: {accounts: [{accountId: 'a', evaluation: 2000000, cashLike: 26000, holdings: [{instrumentId: 'kr1', ticker: '005930', currency: 'KRW', quantity: 3, evaluation: 2000000}]}]}
    }],
    stocks: [{symbol: '005930', market: 'KOSPI', currency: 'KRW'}],
    quotes: [{symbol: '005930', currency: 'KRW', lastPrice: 620555, timestamp: '2026-10-11T05:20:00Z'}],
    cashObservations: [],
    now: Date.parse('2026-10-11T05:21:00Z')
  };
  const M = await import('../hani-market-data.js').then(m => m.default || m);
  const analyticsCtx = vm.createContext({module: {exports: {}}, require: () => M});
  vm.runInContext(src.slice(start, rendererStart), analyticsCtx);
  const A = analyticsCtx.module.exports;

  // Isolated summaryHtml contract (only {e} in scope, as in hani-qa-easy-cleanup)
  const isoCtx = vm.createContext({e: esc});
  vm.runInContext(pick(src, '  function summaryHtml(', '  function render('), isoCtx);
  const isoHtml = isoCtx.summaryHtml({cashLabel: '현금·기타', cash: '₩26,000', live: '₩700', recorded: '₩600', unpriced: '0개', reconciliation: '동일', estimated: '₩26,700'});
  assert.ok(isoHtml.includes('<small>현금·기타</small><strong>₩26,000</strong>'));

  // Full render check on [data-p-summary] and [data-portfolio-summary]
  const renderCtx = vm.createContext({
    document: {getElementById: id => id === 'portfolioLivePreview' ? rootEl : null, querySelector: s => s === '#asset [data-portfolio-summary]' ? assetSlot : null},
    window: {HaniPortfolioAnalytics: A, HaniPortfolioDisplay: A, HaniMarketData: M, HaniAssetMarket: {analyticsSource: () => source}, addEventListener(){}},
    localStorage: {setItem: (...a) => writes.push(a), removeItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(src.slice(rendererStart), renderCtx);
  for (const html of [slots['[data-p-summary]'].innerHTML, assetSlot.innerHTML]) {
    assert.match(html, /class="ds-kpi-hero"/);
    assert.match(html, /class="ds-kpi-value">₩1,861,665</);
    assert.match(html, /class="ds-chip">10\/11 14:20 시세</);
    assert.match(html, /class="ds-chip">미평가 0개</);
    assert.match(html, /<details class="ds-info-fold">/);
    assert.match(html, /월별 확정 기록 ₩2,000,000/);
    assert.match(html, /−₩138,335/);
  }
  assert.deepEqual(writes, []);
});

test('Target 3: ledger fixed changes renders 4-col table, delta chips, info fold and preserves row sources', () => {
  const main = read('hani-main.js');
  const slice = pick(main, 'function renderLedgerPractical(', 'function settlementCheckModel(');
  const slot = {innerHTML: ''};
  const writes = [];
  const row = (month, date, content, amount, detail = '월정액') => ({month, date, content, detail, payment: '카드A', amount, note: '메모'});
  const comparisonReady = {
    ready: true,
    previous: '2026-08',
    latest: '2026-09',
    changes: [
      {name: '통신비', before: 50000, total: 65000, previousMonth: '2026-08', month: '2026-09', previousRows: [row('2026-08', '2026-08-05', '통신비', 50000)], rows: [row('2026-09', '2026-09-05', '통신비', 65000)]},
      {name: '클라우드', before: null, total: 12000, previousMonth: '2026-08', month: '2026-09', previousRows: [], rows: [row('2026-09', '2026-09-10', '클라우드', 12000)]},
      {name: '인터넷', before: 30000, total: 22000, previousMonth: '2026-08', month: '2026-09', previousRows: [row('2026-08', '2026-08-02', '인터넷', 30000)], rows: [row('2026-09', '2026-09-02', '인터넷', 22000)]}
    ]
  };
  const ctx = vm.createContext({
    $: id => id === 'ledgerPractical' ? slot : null,
    state: {ledgerMonths: []},
    ledgerFixedChanges: () => comparisonReady,
    ledgerReimbursements: () => [],
    esc, won, Math,
    localStorage: {setItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(slice + ';renderLedgerPractical();', ctx);
  assert.match(slot.innerHTML, /지난달과 달라진 고정비<\/summary><p class="sub">지난달과 금액이 달라진 고정비/);
  assert.match(slot.innerHTML, /<details class="ds-info-fold"><summary>ⓘ 비교 기준<\/summary>/);
  assert.match(slot.innerHTML, /<table class="ds-ledger-diff-table">/);
  assert.match(slot.innerHTML, /<th>항목<\/th>|항목<\/th>/);
  assert.match(slot.innerHTML, /ds-delta-chip is-up">▲ 15,000원</);
  assert.match(slot.innerHTML, /ds-delta-chip is-new">새 항목</);
  assert.match(slot.innerHTML, /ds-delta-chip is-down">▼ 8,000원</);
  assert.match(slot.innerHTML, /원본 행 보기<\/summary><ul>/);
  assert.deepEqual(writes, []);
});

test('Target 4: newsroom 4cut past strip renders lazy WebP thumbnails and keeps button click & read-only rules', async () => {
  const src = read('hani-newsroom-4cut.js');
  assert.doesNotMatch(src, /localStorage|sessionStorage|\.addEventListener|MutationObserver|\.innerHTML|\.insert\(|\.upsert\(/);
  const nodes = new Map();
  const writes = [];
  function element() {
    return {
      hidden: true, children: [], attrs: {}, _text: '', open: false,
      get textContent() { return this.children.length ? this.children.map(c => c.textContent).join('') : this._text; },
      set textContent(v) { this._text = String(v); },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = items; },
      get childElementCount() { return this.children.length; },
      setAttribute(k, v) { this.attrs[k] = v; },
      showModal() { this.open = true; }
    };
  }
  const slot = {...element(), querySelector: s => (nodes.has(s) ? nodes.get(s) : nodes.set(s, element()).get(s))};
  const issues = {issues: [4, 3, 2, 1].map(n => ({number: n, publishDate: `2026-10-0${n}`, week: `2026-10-0${n}~10-0${n+2}`, image: `00${n}`, alt: `alt-${n}`, title: `제목 ${n}`, sources: [{label: '출처', url: 'https://example.com'}]}))};
  class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : ['2026-10-25T00:00:00+09:00'])); } }
  const ctx = vm.createContext({
    window: {}, Date: FixedDate, URL, console,
    document: {body: {dataset: {view: 'newsroom'}}, querySelector: () => slot, createElement: element},
    fetch: async () => ({ok: true, json: async () => issues}),
    localStorage: {setItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(src, ctx);
  await ctx.window.HaniNewsroom4cut.enter();
  const buttons = slot.querySelector('.newsroom-4cut-past').children.map(li => li.children[0]);
  assert.equal(buttons.length, 3);
  assert.equal(buttons[0].children[0].src, 'assets/newsroom-4cut/003.webp');
  assert.equal(buttons[0].children[0].loading, 'lazy');
  assert.match(buttons[0].textContent, /^제3호/);
  buttons[1].onclick();
  assert.equal(slot.querySelector('.newsroom-4cut-title').textContent, '제목 2');
  assert.deepEqual(writes, []);
});

test('CSS primitives, dark finishes, and protected keys remain intact', () => {
  const css = read('hani-design-system.css');
  for (const cls of ['.ds-chip', '.ds-ring', '.ds-delta-chip', '.ds-info-fold', '.ds-kpi-hero', '.ds-ledger-diff-table', '.ds-4cut-past-card']) {
    assert.ok(css.includes(cls), `missing CSS rule: ${cls}`);
  }
  assert.ok(css.includes('[data-finish="midnight-black"]') && css.includes('[data-finish="titanium-graphite"]'));
  assert.match(read('hani-main.js'), /hani_os_life_v23/);
});
```

---

## 6. 대표님/회장님 프리뷰 확인 체크포인트 (5줄)

1. **홈 자격증 카드**: 30일 이내 시험에 SVG 원형 링·큰 `D-N`·날짜 칩·치비 캐릭터가 겹침 없이 보이고, `자격증 보기`가 정상 이동하는지 확인.
2. **투자 실시간 평가 요약**: `#asset`과 `#investment` 모두에서 큰 평가금액 1개 + 시세시각/미평가 칩이 먼저 보이고, `ⓘ 평가 기준 · 변동 상세` 클릭 시 기존 확정액·변동·추정액이 모두 열리는지 확인.
3. **가계부 달라진 고정비**: `항목 | 지난달 | 이번달 | 차이` 4열 표와 `새 항목`·`▲`·`▼` 배지가 정렬되고, `ⓘ 비교 기준` 및 각 행 `원본 행 보기` 토글이 동작하는지 확인.
4. **뉴스룸 4컷 지난 호**: 가로 썸네일 스트립에 `001~004.webp` 썸네일이 뜨고, 다른 호 클릭 시 상단 본문·큰 보기가 즉시 바뀌며 최신 호 복귀가 되는지 확인.
5. **테마·모바일(390px) 및 무저장**: `midnight-black`·`titanium-graphite` 다크 피니시에서 글자 대비가 선명하고, 390px 폭에서 가로 스크롤이 페이지 전체로 새지 않으며 저장 상태가 0건인지 확인.
