# TEXT DIET Phase 1C 설계 초안 (`STEP1C-DRAFT.md`)

- **작성자**: 세린 연구원 (Gemini)
- **기준 코드**: `v2.9.352` (`artifacts/text-diet/PLAN.md` §3 우선순위 5~10번 기준 대조)
- **범위·제약**: **표시 HTML/CSS 전용 초안 문서** (기존 파일 수정 `0`, 저장·계산·데이터·버전·`?v=` 변경 `0`, 신규 JS 파일·타이머·이벤트 리스너·렌더러 레이어 `0`)
- **적용 대상**: `PLAN.md` §3 순위 **5~10번** (`#home` Data Hub 바, `#procrastination`, `#taskCalendarHub` · `#settings`, `#aiBudget`, `#diet` 여정·페이스 · `#exercise` 기준, `#dev` 히스토리 · `#newsroom` 안내)

---

## 1. 순위 5~10번 현행 코드 분석 (`파일:줄` · 현행 출력 · 해결/스킵 사유)

### 순위 5. 홈 — 상단 Data Hub 안내 4줄 축소
- **위치**: `index.html:352`, `hani-main.js:7644-7652` · `7684-7687` (`dataHubRenderDashboard()`), `hani-design-system.css:1280` · `1473` · `2995`
- **이미 해결된 부분 (`v2.9.352`)**:
  - `index.html:352`에서 4개 안내 문단(`#dataHubPeriod`, `#dataHubPeriodHelp`, `#dataHubLatestRecord`, `#lifeMarketBasis`)은 이미 `<details class="home-source-detail"><summary>기준 보기</summary>...</details>` 안으로 접혀 있다.
- **현행 출력 예**:
  - `조회 월` 라벨 + `<input id="dataHubMonth" type="month">` + `<span id="dataHubStatus">원본 확인을 기다려요</span>` (검증 후 `"✓ 원본 확인 완료"` 또는 미검증 안내) + `확인·갱신` 버튼 + `<details class="home-source-detail"><summary>기준 보기</summary>...4줄...</details>`
- **남은 개선 / 스킵**:
  - **개선**: `#dataHubStatus`에 칩 시각 통일(`.ds-chip` 겸용 또는 전용 칩 스타일)을 적용하고, `.home-source-detail`을 `ds-info-fold` 스타일과 `<summary>ⓘ 기준 보기</summary>`로 통일해 첫 화면 1줄(데스크톱) / 2줄 이내(390px)로 정돈한다.
  - **스킵 (`hani-main.js:7644-7687`)**: `#dataHubStatus` 미검증 문구(`"로그인·원본 확인이 필요해요 · 확인 전에는 숫자를 보여주지 않아요"`) 및 4개 상세 문구의 JS 갱신 로직은 원본 검증 안전 고지이므로 건드리지 않는다.

### 순위 6. 미룬 일 보드 (`#procrastination`)
- **위치**: `index.html:864-871` (`869`줄 `.pb-note`), `hani-procrastination-board.js:483-526` (`render()`), `hani-procrastination-board.css:100-136` · `139-236`
- **이미 해결된 부분 / 스킵 항목**:
  - **캐릭터 썸네일 중복 추가 스킵**: `hani-procrastination-board.js:485`의 `<span class="pb-portrait">`와 `hani-procrastination-board.css:100-120`이 이미 담당 직원 10명의 단계별(`0`~`4`, `unknown`) 치비 스프라이트(`./assets/procrastination/pb-chibi-sheet-v1.webp`, `pb-chibi-sheet-v2.webp`, `pb-naeun-items-v1.webp`)를 표시 중이므로 별도 `sidebarAgentImages` 썸네일을 덧붙이지 않는다.
- **현행 출력 예**:
  - 카드 상단 `.pb-copy`(직원·역할·제목) + `.pb-scene`(말풍선·치비·중재 스트립) + `.pb-footer`(`.pb-level`: `"2단계 · 삐짐 😤"`, `.pb-age`, `.pb-basis`, 버튼 2개)
  - 보드 하단 `index.html:869`: `<p class="pb-note">KST 날짜 기준 · 마지막 기록 이후의 경과일을 보여줘요... (2문장)</p>`가 접힘 없이 노출됨.
- **남은 개선**:
  - `index.html:869` `.pb-note`를 `<details class="ds-info-fold pb-note-fold"><summary>ⓘ 삐짐 단계 · 기준 안내</summary><p class="pb-note">...</p></details>`로 접는다 (`<!-- BEGIN PROCRASTINATION VIEW -->`~`<!-- END PROCRASTINATION VIEW -->` 내부 유지, 원문 전체 보존).
  - `hani-procrastination-board.js:485`의 영구 카드 슬롯(`.pb-footer` 안 `<p class="pb-level"></p>` 바로 뒤)에 `<div class="pb-gauge" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>`를 배치한다. **이미 `502`줄에서 설정되는 `card.dataset.level` (`'0'`~`'4'` / `'unknown'`)만 CSS로 읽어 5칸 게이지를 점등**하므로, 계산 함수 변경도 없고 가짜 DOM 목업(`hani-procrastination-cases.mjs:77`)의 `.style`/`.classList` 미지원 제약도 안전하게 피한다.

### 순위 7. 할 일(`#taskCalendarHub`) · 설정/Cloud 안내 접기(`#settings`)
- **위치**:
  - Calendar Sync: `index.html:872`, `hani-main.js:5774-5784` (`renderTaskCalendarHub()`), `hani-design-system.css:1830-1834`
  - Settings: `index.html:1212-1394`, `hani-main.js:1545-1575` (`renderGoalRegistry()`), `4593-4605` (`renderMediaPreview()`), `7761-7834` (`renderCloudPanel()`), `hani-design-system.css:1599-1646`
- **이미 해결된 부분 / 안전상 스킵 항목**:
  - `index.html:1212` `#settingsStorageInfo` 및 `1216` Google Drive Vault `<details class="settings-info"><summary>ⓘ 보관 방법·안전 안내</summary>`는 이미 접혀 있다.
  - **스킵(경고·상태 상시 노출)**:
    - `index.html:1212` `#loadRecoveryPanel`, `1214` `.storage-warning`
    - `index.html:1315` `#cloudDifferencePanel` 내 덮어쓰기 경고 `<p class="sub">건수가 같아도 내용이 다를 수 있습니다...`
    - `index.html:1347` `#group-advanced` `.settings-danger-copy`, `1349-1353` `.cloud-phase-note`, `1382` `.cloud-key-warning`, `1393` `#cloudOwnerVerificationResult`
    - `hani-main.js:5774-5784` `#taskCalendarMessage` (연결/오류 메시지를 숨기지 않기 위해 유지)
- **현행 출력 예 & 남은 개선**:
  1. `#taskCalendarHub` (`index.html:872`): 정적 규칙 문장(`<div class="sub">실제 마감일이 있는 미완료 할 일만 HANI → Google Calendar 단방향으로 동기화합니다.</div>`)을 `<details class="ds-info-fold"><summary>ⓘ 동기화 대상 기준</summary><div class="sub">...</div></details>`로 접고, `.task-calendar-kpis` 3항목(`동기화 대상`, `동기화 완료`, `재동기화 필요`)을 칩 형태로 스타일링한다.
  2. `#cloudRestoreGuide` (`index.html:1282`, `hani-main.js:7800` 갱신): Cloud 복원/덮어쓰기 주의 경고는 숨기지 않는다는 규칙에 따라 **상시 보이는 1줄 요약 경고**(`<p class="ds-cloud-guard">⚠️ 복원 전 이 기기 원본을 안전 백업하며 자동 덮어쓰기를 하지 않습니다.</p>`)를 바로 위에 두고, 동적으로 바뀌는 상세 문구 `<p class="sub" id="cloudRestoreGuide"></p>`는 `<details class="ds-info-fold"><summary>ⓘ 동기화·복원 상세 안내</summary>...</details>`로 접는다.
  3. `cloudSyncPolicy` 설명 (`index.html:1289`), `Toss Market Data` 설명 (`index.html:1320`), `#mediaSeparationStats` 옆 추정치 안내 (`index.html:1320`, `#mediaSeparationStats` 자체는 `class="sub ds-chip"`으로 강조), `#group-records` 보관함 설명 (`index.html:1394`)을 각각 `ⓘ` `<details class="ds-info-fold">`로 접는다.
  4. `renderGoalRegistry()` (`hani-main.js:1550`): 선두 설명 `분기·연간 목표를 적용일부터 기록합니다...`를 접되, **같은 함수 `1566`줄이 `host.querySelectorAll('details p')`로 목표 이력 행마다 `삭제 Preview` 버튼을 달므로 `<p>` 대신 `<div class="ds-info-body">`를 사용해 기존 삭제 버튼 매핑 충돌을 원천 방지한다.**

### 순위 8. AI 주간 예산 (`#aiBudget`) — **전체 스킵 (이미 해결됨)**
- **위치**: `hani-ai-budget.js:35-39` · `50-66` · `107-135`, `hani-ai-budget.css:1-98`, `index.html:1696-1707`
- **이미 해결된 근거 (`v2.9.309`~`v2.9.352`)**:
  - `.budget-chips` 상태/경과/지연 칩(`hani-ai-budget.js:110-116`)
  - `.budget-meter[role="meter"]` 사용률 진행 바 (`56`, `126`줄)
  - `.budget-window-chips` + `.budget-chip-reset` 리셋 카운트다운 칩 (`35-39`, `123`, `126`줄)
  - `<details class="budget-info-details">` 접기 4종 (`58`줄 `ⓘ 사용 추정 안내`, `65`줄 `ⓘ 한도 안내` / `ⓘ 수집 상태 안내`, `131`줄 `ⓘ 토큰 안내`, `index.html:1706` `ⓘ 표시 기준 · 연결 방법`)
  - 브랜드 로고 이미지(`./assets/ai-budget/${logo}.png`, `132`줄)까지 모두 반영되어 있으므로 **1C에서 중복 수정하지 않는다.**

### 순위 9. 다이어트 여정·페이스 & 운동 기준 접기
- **위치**: `hani-main.js:4137` (`dietPaceMarkup()`), `4168-4172` (`weightJourneyMarkup()`), `4311` (`renderExercise()`), `4324-4326` (`stepJourneyMarkup()`), `index.html:831` · `851`
- **현행 출력 예**:
  - `weightJourneyMarkup()` (`4171`줄): `<h4>체중 여정</h4>` 아래 `<dl class="journey-values">` 4칸 + `<label>목표까지 N%<progress max="100" value="..."></progress></label>` + 하단 안내문 `<p>...</p>`가 모두 노출됨.
  - `dietPaceMarkup()` (`4137`줄): `.stats` 5칸 + 판정 `<p>${verdict}</p>` + 7일 경과 안내 + 계산 방식 주의문 `<p class="sub">${first.date}~${last.date} 기록 사이 변화량을...</p>`가 모두 노출됨.
  - `#exercise` (`index.html:851`, `hani-main.js:4311` · `4325`): `#exercisePeriodBasis`와 `.step-journey-basis`가 카드 하단에 그대로 노출됨.
- **남은 개선**:
  - `weightJourneyMarkup()` (`4171`줄): `<h4>`, `<dl class="journey-values">`, `<progress aria-label="체중 목표 도달률">`을 그대로 유지한 채 (1) `시작 대비 변화` `<dd>`에 `.ds-delta-chip` (`is-up`/`is-down`/`is-flat`) 강조 추가, (2) `<label class="ds-journey-meter">`로 시작→현재→목표 여정 바를 강조, (3) 하단 설명 `<p>`를 `<details class="ds-info-fold"><summary>ⓘ 여정 기준</summary><p>...</p></details>`로 접는다.
  - `dietPaceMarkup()` (`4137`줄): 판정과 7일 경과 알림은 유지하고 마지막 추정 주의문만 `<details class="ds-info-fold"><summary>ⓘ 페이스 계산 기준</summary>...</details>`로 접는다.
  - `index.html:851` (`#exercise`): `<div class="period-basis exercise-basis" id="exercisePeriodBasis"></div>`를 `<details class="ds-info-fold"><summary>ⓘ 집계 기준</summary>...</details>`로 감싸 `hani-main.js:4311`의 `$('exercisePeriodBasis').textContent` 계약을 무수정 보존하고, `hani-main.js:4325` `.step-journey-basis`도 `<details class="ds-info-fold"><summary>ⓘ 거리 계산 기준</summary>...</details>`로 접는다.

### 순위 10. 개발센터 중복 `<details>` 수정 & 뉴스룸 안내 접기
- **위치**: `hani-development-history-v1.js:48`, `index.html:517-576`, `hani-style-08.css:5`, `hani-main.js:3721-3725`
- **이미 해결됨 / 제거됨 (스킵 항목)**:
  1. **`hani-development-history-v1.js:48` 이중 `<details>`**: 현재 원문은 `<details class="activity-trend-info"><summary>ⓘ 변경 내용</summary><p>${esc(entry.summary)}</p></details>` 단일 `<details>`로 이미 정규화되어 있다. -> **스킵**.
  2. **`.newsroom-v03-note`**: 주간 F/U 리뉴얼(`v2.9.352`) 과정에서 `index.html`·`hani-main.js`에서 이미 제거되었다. -> **스킵**.
  3. **`.investment-news-cost-note` (`#investmentNewsUsage`, `index.html:576`)**: `hani-style-08.css:5`의 `#haniWeeklyArchiveNavV02970,#investmentNewsUsage{display:none!important}`로 이미 화면에서 숨겨져 있다(`hani-main.js:3722-3725`의 `textContent` 갱신만 유지). -> **스킵**.
- **남은 개선 (현행 뉴스룸 상단 안내)**:
  - `index.html:548` `.company-followup-head` 안의 상단 설명 `<p>보유 종목과 분리해 기업·산업의 의미 있는 변화만 주 1회 업데이트합니다. 채널별 핵심 이슈는 최대 2~3개만 남깁니다.</p>`를 `<details class="ds-info-fold"><summary>ⓘ F/U 운영 기준</summary><p>...</p></details>`로 접어 `#newsroom` 첫 진입 시 상단 높이를 줄인다 (`company-followup-rule` 5개 칩은 유지).

---

## 2. 파일별 최소 변경안 (`기존 줄 원문 → 새 줄`)

> 주의: `index.html`과 `hani-main.js`는 혼합 줄바꿈(CRLF/LF) 파일이므로 패치 적용 시 **변경 대상 줄 외의 기존 줄과 줄 끝 문자(`\r\n` / `\n`)를 절대 건드리지 않는다.** (모든 ID, `data-*`, 버튼 동작, `localStorage`/`Cloud` 무수정 유지)

### 2-1. `index.html` `352`줄 — 순위 5 (홈 상단 Data Hub 칩 + `ⓘ 기준 보기` 접기)

**기존 줄 원문 (`index.html:352`)**:
```html
<div class="sub home-source-controls"><label for="dataHubMonth">조회 월</label><input id="dataHubMonth" type="month" aria-describedby="dataHubPeriodHelp"><span id="dataHubStatus" role="status" aria-live="polite">원본 확인을 기다려요</span><button class="btn sm" id="dataHubRefresh" type="button">확인·갱신</button><details class="home-source-detail"><summary>기준 보기</summary><p id="dataHubPeriod">조회 월 · 아래 6개 카드 기준</p><p class="sub" id="dataHubPeriodHelp">원본 검증 전에는 기록을 표시하지 않습니다.</p><p class="sub" id="dataHubLatestRecord">최근 기록 안내도 원본 검증 후 표시합니다.</p><p class="sub" id="lifeMarketBasis">최신 기록 흐름 · 지표별 기록 기간이 다를 수 있습니다. 이번 달 카드와 별도 집계입니다.</p></details></div>
```

**새 줄**:
```html
<div class="sub home-source-controls"><label for="dataHubMonth">조회 월</label><input id="dataHubMonth" type="month" aria-describedby="dataHubPeriodHelp"><span class="ds-chip" id="dataHubStatus" role="status" aria-live="polite">원본 확인을 기다려요</span><button class="btn sm" id="dataHubRefresh" type="button">확인·갱신</button><details class="home-source-detail ds-info-fold"><summary>ⓘ 기준 보기</summary><div class="ds-info-body"><p id="dataHubPeriod">조회 월 · 아래 6개 카드 기준</p><p class="sub" id="dataHubPeriodHelp">원본 검증 전에는 기록을 표시하지 않습니다.</p><p class="sub" id="dataHubLatestRecord">최근 기록 안내도 원본 검증 후 표시합니다.</p><p class="sub" id="lifeMarketBasis">최신 기록 흐름 · 지표별 기록 기간이 다를 수 있습니다. 이번 달 카드와 별도 집계입니다.</p></div></details></div>
```

---

### 2-2. `index.html` `869`줄 & `hani-procrastination-board.js` `485`줄 — 순위 6 (미룬 일 보드 `.pb-note` 접기 + 0~4단계 삐짐 게이지)

**기존 줄 원문 (`index.html:869`)**:
```html
      <p class="pb-note">KST 날짜 기준 · 마지막 기록 이후의 경과일을 보여줘요. 카드마다 적힌 주 1회·2주 1회·월 1회 기준에 맞춰 삐짐 단계가 달라져요. 퀴즈는 미완료 문제의 예정일 기준이며 오늘 풀면 0단계예요.<br>기록이 없거나 날짜가 불확실하면 기간을 추측하지 않아요. 건강 기록은 양보다 지속 가능성이 먼저예요.</p>
```

**새 줄**:
```html
      <details class="ds-info-fold pb-note-fold"><summary>ⓘ 삐짐 단계 · 기준 안내</summary><p class="pb-note">KST 날짜 기준 · 마지막 기록 이후의 경과일을 보여줘요. 카드마다 적힌 주 1회·2주 1회·월 1회 기준에 맞춰 삐짐 단계가 달라져요. 퀴즈는 미완료 문제의 예정일 기준이며 오늘 풀면 0단계예요.<br>기록이 없거나 날짜가 불확실하면 기간을 추측하지 않아요. 건강 기록은 양보다 지속 가능성이 먼저예요.</p></details>
```

**기존 줄 원문 (`hani-procrastination-board.js:485`)**:
```js
      return `<article class="pb-card" data-pb-card="${spec.id}"><div class="pb-copy"><p class="pb-owner">${staff.name} <span>${staff.role}</span></p><h3>${spec.title}</h3></div><div class="pb-scene"><div class="pb-bubble-wrap"><span class="pb-nametag">${staff.name}</span><p class="pb-speech"></p></div><span class="pb-portrait" role="img" aria-label="${staff.name}"></span><div class="pb-mediation" hidden><span class="pb-mediation-tag">하니 전무</span><p class="pb-mediation-text"></p></div></div><div class="pb-footer"><p class="pb-level"></p><p class="pb-age"></p><p class="pb-basis"></p><div class="pb-actions"><button type="button" class="btn pb-reply-btn" data-pb-reply="${spec.id}">미안해, 지금 할게! 🐸</button><button type="button" class="btn" data-pb-go="${spec.route}">${spec.id === 'quiz' ? '문제 풀러 가기' : '기록하러 가기'} <span aria-hidden="true">↗</span></button></div></div></article>`;
```

**새 줄**:
```js
      return `<article class="pb-card" data-pb-card="${spec.id}"><div class="pb-copy"><p class="pb-owner">${staff.name} <span>${staff.role}</span></p><h3>${spec.title}</h3></div><div class="pb-scene"><div class="pb-bubble-wrap"><span class="pb-nametag">${staff.name}</span><p class="pb-speech"></p></div><span class="pb-portrait" role="img" aria-label="${staff.name}"></span><div class="pb-mediation" hidden><span class="pb-mediation-tag">하니 전무</span><p class="pb-mediation-text"></p></div></div><div class="pb-footer"><p class="pb-level"></p><div class="pb-gauge" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div><p class="pb-age"></p><p class="pb-basis"></p><div class="pb-actions"><button type="button" class="btn pb-reply-btn" data-pb-reply="${spec.id}">미안해, 지금 할게! 🐸</button><button type="button" class="btn" data-pb-go="${spec.route}">${spec.id === 'quiz' ? '문제 풀러 가기' : '기록하러 가기'} <span aria-hidden="true">↗</span></button></div></div></article>`;
```
- **설계 포인트**: 기존 `card.dataset.level`(`502`줄)을 CSS가 직접 읽어 `0`~`4`단계 게이지 칸 수와 색상을 표시하므로 `hani-procrastination-board.js`의 `500-526`줄과 테스트 목업(`hani-procrastination-cases.mjs`)에 부작용이 없다.

---

### 2-3. `index.html` `872`, `1282`, `1289`, `1320`, `1394`줄 & `hani-main.js` `1550`줄 — 순위 7 (`#taskCalendarHub` · `#settings` 안내 접기)

**기존 줄 원문 (`index.html:872`)**:
```html
    <section id="tasks" class="view"><div class="grid"><div class="card full task-calendar-hub" id="taskCalendarHub"><div class="sh"><div><h3>Google Calendar Sync</h3><div class="sub">실제 마감일이 있는 미완료 할 일만 HANI → Google Calendar 단방향으로 동기화합니다.</div></div><span class="pill" id="taskCalendarState">연결 확인</span></div><div class="task-calendar-hub-body"><div class="task-calendar-status"><div class="task-calendar-mark">📅</div><div><b id="taskCalendarTitle">Google Calendar 연결을 확인해 주세요.</b><p id="taskCalendarMessage">권장 시작일·수강기간·마감일 미확인 항목은 자동 전송하지 않습니다.</p></div></div><div class="task-calendar-actions"><button class="btn" id="taskCalendarConnect">Google Calendar 연결</button><button class="btn" id="taskCalendarDisconnect" hidden>연결 해제</button><button class="btn primary" id="taskCalendarSyncAll" disabled>마감 일정 동기화</button></div></div><div class="task-calendar-kpis"><span>동기화 대상 <b id="taskCalendarEligibleCount">0</b></span><span>동기화 완료 <b id="taskCalendarSyncedCount">0</b></span><span>재동기화 필요 <b id="taskCalendarChangedCount">0</b></span></div></div><div class="card full"><div class="sh"><h3>할 일 추가</h3></div><div class="task-input"><input id="taskText" placeholder="할 일을 입력하세요"><input id="taskDue" type="date"><button class="btn primary" id="addTask">추가</button></div><div class="task-due-quick" role="group" aria-label="마감일 빠른 선택"><button class="btn sm" id="taskDueToday" type="button">오늘</button><button class="btn sm" id="taskDueTomorrow" type="button">내일</button><button class="btn sm" id="taskDueNone" type="button">기한 없음</button></div></div><div class="card full"><div class="sh"><div><h3>할 일 목록</h3><p class="task-count-help">직접 등록한 미완료 + 오늘 실행할 자동 항목</p></div><span class="pill" id="taskCount">0개</span></div><div class="list" id="taskList"></div></div></div></section>
```

**새 줄**:
```html
    <section id="tasks" class="view"><div class="grid"><div class="card full task-calendar-hub" id="taskCalendarHub"><div class="sh"><div><h3>Google Calendar Sync</h3><details class="ds-info-fold"><summary>ⓘ 동기화 대상 기준</summary><div class="sub">실제 마감일이 있는 미완료 할 일만 HANI → Google Calendar 단방향으로 동기화합니다.</div></details></div><span class="pill" id="taskCalendarState">연결 확인</span></div><div class="task-calendar-hub-body"><div class="task-calendar-status"><div class="task-calendar-mark">📅</div><div><b id="taskCalendarTitle">Google Calendar 연결을 확인해 주세요.</b><p id="taskCalendarMessage">권장 시작일·수강기간·마감일 미확인 항목은 자동 전송하지 않습니다.</p></div></div><div class="task-calendar-actions"><button class="btn" id="taskCalendarConnect">Google Calendar 연결</button><button class="btn" id="taskCalendarDisconnect" hidden>연결 해제</button><button class="btn primary" id="taskCalendarSyncAll" disabled>마감 일정 동기화</button></div></div><div class="task-calendar-kpis"><span>동기화 대상 <b id="taskCalendarEligibleCount">0</b></span><span>동기화 완료 <b id="taskCalendarSyncedCount">0</b></span><span>재동기화 필요 <b id="taskCalendarChangedCount">0</b></span></div></div><div class="card full"><div class="sh"><h3>할 일 추가</h3></div><div class="task-input"><input id="taskText" placeholder="할 일을 입력하세요"><input id="taskDue" type="date"><button class="btn primary" id="addTask">추가</button></div><div class="task-due-quick" role="group" aria-label="마감일 빠른 선택"><button class="btn sm" id="taskDueToday" type="button">오늘</button><button class="btn sm" id="taskDueTomorrow" type="button">내일</button><button class="btn sm" id="taskDueNone" type="button">기한 없음</button></div></div><div class="card full"><div class="sh"><div><h3>할 일 목록</h3><p class="task-count-help">직접 등록한 미완료 + 오늘 실행할 자동 항목</p></div><span class="pill" id="taskCount">0개</span></div><div class="list" id="taskList"></div></div></div></section>
```

**기존 줄 원문 (`index.html:1282`)**:
```html
  <p class="sub" id="cloudRestoreGuide"></p>
```

**새 줄**:
```html
  <p class="sub ds-cloud-guard">⚠️ 복원 전 이 기기 원본을 안전 백업하며 자동 덮어쓰기를 하지 않습니다.</p><details class="ds-info-fold"><summary>ⓘ 동기화·복원 상세 안내</summary><p class="sub" id="cloudRestoreGuide"></p></details>
```

**기존 줄 원문 (`index.html:1289`)**:
```html
    <p class="sub">Cloud 우선은 양쪽 기록이 달라지면 이 기기의 원본을 안전 보관하고 Cloud를 가져옵니다. 이 기기에서만 새로 만든 기록은 정상 업로드합니다.</p>
```

**새 줄**:
```html
    <details class="ds-info-fold"><summary>ⓘ 동기화 정책 안내</summary><p class="sub">Cloud 우선은 양쪽 기록이 달라지면 이 기기의 원본을 안전 보관하고 Cloud를 가져옵니다. 이 기기에서만 새로 만든 기록은 정상 업로드합니다.</p></details>
```

**기존 줄 원문 (`index.html:1320`)**:
```html
<div id="settingsCloudTransfer" data-cloud-transfer class="note"></div><div class="card full"><div class="sh"><h3>데이터 연동 · Toss Market Data</h3></div><p id="marketSettingsStatus" role="status">연결 안 됨 · 서버 연결 전입니다.</p><p class="sub">종목정보·현재가·차트 조회 전용입니다. 계좌 기록과 보유정보는 변경하지 않습니다. 가격 화면을 열 때 연결 상태를 확인합니다.</p></div></div></div></details><details id="group-storage" class="settings-group"><summary>③ 저장 공간·이미지</summary><div class="settings-group-body"><div class="card full"><div class="sh"><h3>표지·포스터 분리 미리보기</h3><span class="pill">미리보기 · 수동 실행</span></div><p id="settingsMediaStatus" class="sub" role="status">확인 전</p><details id="settingsMediaAdvanced"><summary>고급 · 사진 분리·다시 내장</summary><p class="sub" id="mediaSeparationStats" aria-live="polite">미리보기 계산 대기</p><p class="sub">현재 내장 이미지를 기준으로 계산한 예상치입니다. 미리보기는 원본 기록과 이미지를 변경하지 않습니다.</p>
```

**새 줄**:
```html
<div id="settingsCloudTransfer" data-cloud-transfer class="note"></div><div class="card full"><div class="sh"><h3>데이터 연동 · Toss Market Data</h3></div><p id="marketSettingsStatus" role="status">연결 안 됨 · 서버 연결 전입니다.</p><details class="ds-info-fold"><summary>ⓘ 연동 범위 안내</summary><p class="sub">종목정보·현재가·차트 조회 전용입니다. 계좌 기록과 보유정보는 변경하지 않습니다. 가격 화면을 열 때 연결 상태를 확인합니다.</p></details></div></div></div></details><details id="group-storage" class="settings-group"><summary>③ 저장 공간·이미지</summary><div class="settings-group-body"><div class="card full"><div class="sh"><h3>표지·포스터 분리 미리보기</h3><span class="pill">미리보기 · 수동 실행</span></div><p id="settingsMediaStatus" class="sub" role="status">확인 전</p><details id="settingsMediaAdvanced"><summary>고급 · 사진 분리·다시 내장</summary><p class="sub ds-chip" id="mediaSeparationStats" aria-live="polite">미리보기 계산 대기</p><details class="ds-info-fold"><summary>ⓘ 계산 기준</summary><p class="sub">현재 내장 이미지를 기준으로 계산한 예상치입니다. 미리보기는 원본 기록과 이미지를 변경하지 않습니다.</p></details>
```

**기존 줄 원문 (`index.html:1394`)**:
```html
  </details></div><div class="card settings-reset-card"><div class="feature"><div class="emoji">🧹</div><b>초기화</b><p class="sub">초기화 직전 자동 백업을 만든 뒤 기본 계좌만 남깁니다.</p><button class="btn danger" id="resetBtn">전체 초기화</button></div></div></div></details></div><details id="group-display" class="settings-group"><summary>⑤ 화면·연결 설정</summary><div class="settings-group-body"><div class="card full aura-settings-link"><h3>화면 꾸미기는 테마 스튜디오에서</h3><button class="btn" data-view="aura" type="button">테마 스튜디오 열기 →</button></div><div class="card half"><div class="sh"><h3>Google Calendar 설정</h3></div><div class="field"><label>Google Calendar Embed URL</label><textarea id="calendarUrl" placeholder="https://calendar.google.com/calendar/embed?... 입력"></textarea></div><div class="sub">캘린더 공개·공유 권한이 있어야 표시됩니다.</div><div class="form-actions"><button class="btn" id="calendarClear">URL 지우기</button><button class="btn primary" id="calendarSave">설정 저장</button></div></div></div></details><details id="group-records" class="settings-group"><summary>⑥ 기록·목표</summary><div class="settings-group-body"><div class="card full" id="dataHubLibraryPanel"><div class="sh"><h3>Data Hub · 기록 보관함</h3></div><p class="sub">확정 월간 기록과 검증된 지표를 조회합니다. 조회와 내보내기는 원본을 저장하거나 변경하지 않습니다.</p><div id="dataHubLibraryContent"></div></div><div class="card full" id="goalRegistryPanel"><div class="sh"><h3>목표 관리</h3></div><div id="goalRegistryContent"></div></div><div class="card full" id="goalProgressPanel"><div class="sh"><h3>분야별 목표 · 기간 진행</h3></div><div id="goalProgressContent" aria-live="polite">원본 검증 대기</div></div></div></details></div></div>
```

**새 줄**:
```html
  </details></div><div class="card settings-reset-card"><div class="feature"><div class="emoji">🧹</div><b>초기화</b><p class="sub">초기화 직전 자동 백업을 만든 뒤 기본 계좌만 남깁니다.</p><button class="btn danger" id="resetBtn">전체 초기화</button></div></div></div></details></div><details id="group-display" class="settings-group"><summary>⑤ 화면·연결 설정</summary><div class="settings-group-body"><div class="card full aura-settings-link"><h3>화면 꾸미기는 테마 스튜디오에서</h3><button class="btn" data-view="aura" type="button">테마 스튜디오 열기 →</button></div><div class="card half"><div class="sh"><h3>Google Calendar 설정</h3></div><div class="field"><label>Google Calendar Embed URL</label><textarea id="calendarUrl" placeholder="https://calendar.google.com/calendar/embed?... 입력"></textarea></div><div class="sub">캘린더 공개·공유 권한이 있어야 표시됩니다.</div><div class="form-actions"><button class="btn" id="calendarClear">URL 지우기</button><button class="btn primary" id="calendarSave">설정 저장</button></div></div></div></details><details id="group-records" class="settings-group"><summary>⑥ 기록·목표</summary><div class="settings-group-body"><div class="card full" id="dataHubLibraryPanel"><div class="sh"><h3>Data Hub · 기록 보관함</h3></div><details class="ds-info-fold"><summary>ⓘ 조회 기준</summary><p class="sub">확정 월간 기록과 검증된 지표를 조회합니다. 조회와 내보내기는 원본을 저장하거나 변경하지 않습니다.</p></details><div id="dataHubLibraryContent"></div></div><div class="card full" id="goalRegistryPanel"><div class="sh"><h3>목표 관리</h3></div><div id="goalRegistryContent"></div></div><div class="card full" id="goalProgressPanel"><div class="sh"><h3>분야별 목표 · 기간 진행</h3></div><div id="goalProgressContent" aria-live="polite">원본 검증 대기</div></div></div></details></div></div>
```

**기존 줄 원문 (`hani-main.js:1550`)**:
```js
  host.innerHTML='<p class="sub">분기·연간 목표를 적용일부터 기록합니다. 기존 목표 설정이나 과거 기록은 바꾸지 않습니다.</p><form id="goalRegistryForm"><div class="form-grid"><label class="field">지표<select name="metric_id">'+GOAL_METRICS.map(d=>`<option value="${d[0]}">${d[1]} · ${goalRegistryUnit(d[2])}</option>`).join('')+'</select></label><label class="field">기간<select name="goal_type"><option value="quarter">분기</option><option value="annual">연간</option></select></label><label class="field">연도<input name="year" type="number" min="2000" max="2100" value="'+today().slice(0,4)+'"></label><label class="field">분기<select name="quarter">'+[1,2,3,4].map(q=>`<option value="${q}" ${q===Math.ceil(Number(today().slice(5,7))/3)?'selected':''}>${q}분기</option>`).join('')+'</select></label><label class="field">목표값<input name="value" type="number" min="0" step="any" required></label><label class="field">적용일<input name="effective_from" type="date" value="'+today()+'" min="'+today()+'" required></label></div><button class="btn" type="submit">변경 Preview</button></form><div id="goalRegistryPreview" aria-live="polite"></div><details><summary>목표 변경 이력 · '+registry.length+'건</summary>'+registry.slice().reverse().map(g=>`<p>${esc(GOAL_METRICS.find(d=>d[0]===g.metric_id)?.[1]||g.metric_id)} · ${esc(g.year)} ${g.goal_type==='quarter'?esc(g.quarter)+'분기':'연간'} · ${esc(g.value)} ${esc(goalRegistryUnit(g.unit))} · ${esc(g.effective_from)}~${esc(g.effective_to)} · revision ${esc(g.revision)} · ${esc(g.status)}</p>`).join('')+'</details>';
```

**새 줄**:
```js
  host.innerHTML='<details class="ds-info-fold"><summary>ⓘ 기록 기준</summary><div class="ds-info-body">분기·연간 목표를 적용일부터 기록합니다. 기존 목표 설정이나 과거 기록은 바꾸지 않습니다.</div></details><form id="goalRegistryForm"><div class="form-grid"><label class="field">지표<select name="metric_id">'+GOAL_METRICS.map(d=>`<option value="${d[0]}">${d[1]} · ${goalRegistryUnit(d[2])}</option>`).join('')+'</select></label><label class="field">기간<select name="goal_type"><option value="quarter">분기</option><option value="annual">연간</option></select></label><label class="field">연도<input name="year" type="number" min="2000" max="2100" value="'+today().slice(0,4)+'"></label><label class="field">분기<select name="quarter">'+[1,2,3,4].map(q=>`<option value="${q}" ${q===Math.ceil(Number(today().slice(5,7))/3)?'selected':''}>${q}분기</option>`).join('')+'</select></label><label class="field">목표값<input name="value" type="number" min="0" step="any" required></label><label class="field">적용일<input name="effective_from" type="date" value="'+today()+'" min="'+today()+'" required></label></div><button class="btn" type="submit">변경 Preview</button></form><div id="goalRegistryPreview" aria-live="polite"></div><details><summary>목표 변경 이력 · '+registry.length+'건</summary>'+registry.slice().reverse().map(g=>`<p>${esc(GOAL_METRICS.find(d=>d[0]===g.metric_id)?.[1]||g.metric_id)} · ${esc(g.year)} ${g.goal_type==='quarter'?esc(g.quarter)+'분기':'연간'} · ${esc(g.value)} ${esc(goalRegistryUnit(g.unit))} · ${esc(g.effective_from)}~${esc(g.effective_to)} · revision ${esc(g.revision)} · ${esc(g.status)}</p>`).join('')+'</details>';
```
- **설계 포인트**: `hani-main.js:1566`의 `host.querySelectorAll('details p')`가 목표 이력 행에만 매칭되도록 접힘 본문에 `<p>` 대신 `<div class="ds-info-body">`를 사용한다.

---

### 2-4. `hani-main.js` `4137`, `4171`, `4325`줄 & `index.html` `851`줄 — 순위 9 (다이어트 여정·페이스 & 운동 기준 접기)

**기존 줄 원문 (`hani-main.js:4137`)**:
```js
  return `<div class="stats">${fields.map(([label,value])=>`<div class="stat"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div></div>`).join('')}</div><p>${esc(verdict)}</p>${staleDays>7?`<p class="sub">마지막 체중 기록이 ${esc(last.date)}이에요. 이번 주 체중을 남겨 주시면 페이스가 더 정확해져요.</p>`:''}<p class="sub">${esc(first.date)}~${esc(last.date)} 기록 사이 변화량을 주당 평균으로 계산해요(7일 이상 간격일 때만). 기록 기반 추정이며 건강상 권장 감량 속도를 뜻하지 않아요.</p>`;
```

**새 줄**:
```js
  return `<div class="stats">${fields.map(([label,value])=>`<div class="stat"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div></div>`).join('')}</div><p class="ds-pace-verdict">${esc(verdict)}</p>${staleDays>7?`<p class="sub">마지막 체중 기록이 ${esc(last.date)}이에요. 이번 주 체중을 남겨 주시면 페이스가 더 정확해져요.</p>`:''}<details class="ds-info-fold"><summary>ⓘ 페이스 계산 기준</summary><p class="sub">${esc(first.date)}~${esc(last.date)} 기록 사이 변화량을 주당 평균으로 계산해요(7일 이상 간격일 때만). 기록 기반 추정이며 건강상 권장 감량 속도를 뜻하지 않아요.</p></details>`;
```

**기존 줄 원문 (`hani-main.js:4171`)**:
```js
  return '<h4>체중 여정'+(model.reached?' <span class="journey-achievement">🏅 승인 목표 달성</span>':'')+'</h4><dl class="journey-values"><div class="journey-weight"><dt>시작 · '+esc(model.startDate)+'</dt><dd>'+kg(model.start)+'</dd></div><div class="journey-weight"><dt>현재 · '+esc(model.date)+'</dt><dd>'+kg(model.current)+'</dd></div><div class="journey-target"><dt>승인 목표</dt><dd>'+(model.target===null?'미설정':kg(model.target))+'</dd></div><div class="journey-change"><dt>시작 대비 변화</dt><dd>'+(model.delta>0?'+':'')+kg(model.delta)+'</dd></div></dl>'+(model.percent===null?'<p>'+(model.target===null?'현재 기간에 적용되는 승인 목표가 없거나 BMI 계산에 필요한 키가 없어요.':'목표 적용 후 기록이나 목표 방향을 확인할 근거가 부족해 값만 보여 드려요.')+'</p>':'<label>목표까지 '+model.percent.toFixed(1)+'%<progress max="100" value="'+model.percent+'" aria-label="체중 목표 도달률">'+model.percent.toFixed(1)+'%</progress></label><p>'+(model.away?'시작보다 목표에서 멀어져 있어요. 도달률은 0%로 표시해요.':model.reached?'기록으로 확인한 목표 도착을 기념해요.':'시작 기록에서 승인 목표까지의 변화를 보여 드려요.')+'</p>');
```

**새 줄**:
```js
  return '<h4>체중 여정'+(model.reached?' <span class="journey-achievement">🏅 승인 목표 달성</span>':'')+'</h4><dl class="journey-values"><div class="journey-weight"><dt>시작 · '+esc(model.startDate)+'</dt><dd>'+kg(model.start)+'</dd></div><div class="journey-weight"><dt>현재 · '+esc(model.date)+'</dt><dd>'+kg(model.current)+'</dd></div><div class="journey-target"><dt>승인 목표</dt><dd>'+(model.target===null?'미설정':kg(model.target))+'</dd></div><div class="journey-change"><dt>시작 대비 변화</dt><dd><span class="ds-delta-chip '+(model.delta>0?'is-up':model.delta<0?'is-down':'is-flat')+'">'+(model.delta>0?'+':'')+kg(model.delta)+'</span></dd></div></dl>'+(model.percent===null?'<details class="ds-info-fold"><summary>ⓘ 여정 기준</summary><p>'+(model.target===null?'현재 기간에 적용되는 승인 목표가 없거나 BMI 계산에 필요한 키가 없어요.':'목표 적용 후 기록이나 목표 방향을 확인할 근거가 부족해 값만 보여 드려요.')+'</p></details>':'<label class="ds-journey-meter"><span>목표까지 <b>'+model.percent.toFixed(1)+'%</b></span><progress max="100" value="'+model.percent+'" aria-label="체중 목표 도달률">'+model.percent.toFixed(1)+'%</progress></label><details class="ds-info-fold"><summary>ⓘ 여정 기준</summary><p>'+(model.away?'시작보다 목표에서 멀어져 있어요. 도달률은 0%로 표시해요.':model.reached?'기록으로 확인한 목표 도착을 기념해요.':'시작 기록에서 승인 목표까지의 변화를 보여 드려요.')+'</p></details>');
```

**기존 줄 원문 (`index.html:851`)**:
```html
        <div class="card full"><div class="sh"><div><h3>운동 요약</h3><div class="sub" id="exerciseSummaryPeriod">올해 기준</div></div><div class="exercise-period-control"><label>집계 기준</label><select id="exercisePeriod"><option value="year">올해</option><option value="month">이번 달</option><option value="all">전체</option></select></div></div><div class="stats" id="exerciseStats"></div><section id="exerciseStepJourney" class="step-journey" aria-label="나은의 걸음 여행"></section><section id="exerciseStepCalendar" class="step-calendar" aria-label="걸음 달력"></section><div class="period-basis exercise-basis" id="exercisePeriodBasis"></div></div>
```

**새 줄**:
```html
        <div class="card full"><div class="sh"><div><h3>운동 요약</h3><div class="sub" id="exerciseSummaryPeriod">올해 기준</div></div><div class="exercise-period-control"><label>집계 기준</label><select id="exercisePeriod"><option value="year">올해</option><option value="month">이번 달</option><option value="all">전체</option></select></div></div><div class="stats" id="exerciseStats"></div><section id="exerciseStepJourney" class="step-journey" aria-label="나은의 걸음 여행"></section><section id="exerciseStepCalendar" class="step-calendar" aria-label="걸음 달력"></section><details class="ds-info-fold"><summary>ⓘ 집계 기준</summary><div class="period-basis exercise-basis" id="exercisePeriodBasis"></div></details></div>
```

**기존 줄 원문 (`hani-main.js:4325`)**:
```js
  return `<div class="step-journey-head"><img src="./assets/profiles/thumb/hani-profile-naeun-256.webp" alt="" width="44" height="44" loading="lazy"><div><h4>나은의 걸음 여행 · 올해 ${j.kmText}km</h4><p>${esc(j.line)}</p></div></div><ol class="step-journey-stops">${STEP_JOURNEY_STOPS.map(([name,d],i)=>`<li class="${i<j.reached?'is-reached':''}">${i<j.reached?'✅ ':''}${name}<small>약 ${d}km</small></li>`).join('')}</ol><p class="step-journey-basis">서울에서 각 도시까지 시청 간 직선거리예요. 걸은 거리(km)를 적은 날만 더해요.${j.missing?` 걸음 수만 있는 ${j.missing}일은 빠졌어요.`:''}</p>`;
```

**새 줄**:
```js
  return `<div class="step-journey-head"><img src="./assets/profiles/thumb/hani-profile-naeun-256.webp" alt="" width="44" height="44" loading="lazy"><div><h4>나은의 걸음 여행 · 올해 ${j.kmText}km</h4><p>${esc(j.line)}</p></div></div><ol class="step-journey-stops">${STEP_JOURNEY_STOPS.map(([name,d],i)=>`<li class="${i<j.reached?'is-reached':''}">${i<j.reached?'✅ ':''}${name}<small>약 ${d}km</small></li>`).join('')}</ol><details class="ds-info-fold"><summary>ⓘ 거리 계산 기준</summary><p class="step-journey-basis">서울에서 각 도시까지 시청 간 직선거리예요. 걸은 거리(km)를 적은 날만 더해요.${j.missing?` 걸음 수만 있는 ${j.missing}일은 빠졌어요.`:''}</p></details>`;
```

---

### 2-5. `index.html` `548`줄 — 순위 10 (뉴스룸 상단 F/U 안내 접기)

> 참고: `hani-development-history-v1.js:48`, `.newsroom-v03-note`, `#investmentNewsUsage`(`index.html:576`)는 섹션 1 분석대로 이미 해결/제거/숨김 완료되어 수정하지 않는다.

**기존 줄 원문 (`index.html:548`)**:
```html
              <div><span class="eyebrow purple">WEEKLY COMPANY &amp; INDUSTRY F/U</span><h3 id="companyFollowupTitle">이번 주, 계속 볼 다섯 가지</h3><p>보유 종목과 분리해 기업·산업의 의미 있는 변화만 주 1회 업데이트합니다. 채널별 핵심 이슈는 최대 2~3개만 남깁니다.</p></div>
```

**새 줄**:
```html
              <div><span class="eyebrow purple">WEEKLY COMPANY &amp; INDUSTRY F/U</span><h3 id="companyFollowupTitle">이번 주, 계속 볼 다섯 가지</h3><details class="ds-info-fold"><summary>ⓘ F/U 운영 기준</summary><p>보유 종목과 분리해 기업·산업의 의미 있는 변화만 주 1회 업데이트합니다. 채널별 핵심 이슈는 최대 2~3개만 남깁니다.</p></details></div>
```

---

## 3. CSS 추가분 및 정확한 삽입 위치 (`hani-design-system.css`)

- **삽입 위치**: `hani-design-system.css` **3871줄(`}` — Phase 1A 블록 끝) 바로 아래**, **3873줄(`/* light finish fix 1 */`) 바로 위**.
- **호환성**: 다크 피니시(`midnight-black`, `titanium-graphite`), `[data-theme="dark"]`, 390px 모바일 폭(가로 스크롤 `0`)을 지원하며 전역 `min-height:40px !important` 규칙은 건드리지 않는다.

```css
/* ===== Text Diet Phase 1C: Ranks 5, 6, 7, 9, 10 ===== */
/* Rank 5: Home Data Hub bar chip + fold */
#app #home .home-source-controls{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:6px 8px;
  min-width:0;
}
#app #home .home-source-controls .ds-info-fold{
  margin-top:0;
}
#app #home .home-source-controls .ds-info-fold .ds-info-body{
  margin-top:6px;
}

/* Rank 6: Procrastination board 5-segment gauge + note fold */
#procrastination .pb-gauge{
  display:grid;
  grid-template-columns:repeat(5,minmax(0,1fr));
  gap:4px;
  margin:4px 0 8px;
}
#procrastination .pb-gauge span{
  height:7px;
  border-radius:999px;
  border:1px solid color-mix(in srgb,var(--pb-border) 28%,transparent);
  background:color-mix(in srgb,var(--pb-border) 12%,transparent);
}
#procrastination [data-level="0"] .pb-gauge span:nth-child(1){
  background:#2faa77;
  border-color:#2faa77;
}
#procrastination [data-level="1"] .pb-gauge span:nth-child(-n+2){
  background:#d69e2e;
  border-color:#d69e2e;
}
#procrastination [data-level="2"] .pb-gauge span:nth-child(-n+3){
  background:#dd6b20;
  border-color:#dd6b20;
}
#procrastination [data-level="3"] .pb-gauge span:nth-child(-n+4){
  background:#c94a5a;
  border-color:#c94a5a;
}
#procrastination [data-level="4"] .pb-gauge span{
  background:#727a8c;
  border-color:#727a8c;
}
#procrastination [data-level="unknown"] .pb-gauge span{
  border-style:dashed;
  background:transparent;
}
#procrastination .pb-note-fold{
  margin-top:14px;
}
#procrastination .pb-note-fold .pb-note{
  margin:8px 0 0;
}

/* Rank 7: Calendar Sync chips & Settings safety/folds */
#app #taskCalendarHub .task-calendar-kpis{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  margin-top:10px;
}
#app #taskCalendarHub .task-calendar-kpis>span{
  display:inline-flex;
  align-items:center;
  gap:5px;
  padding:4px 10px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:999px;
  background:var(--surface-panel,var(--panel,#fff));
  font-size:12px;
  font-weight:700;
  font-variant-numeric:tabular-nums;
}
#app #settingsData .ds-cloud-guard{
  margin:10px 0 0;
  padding:8px 11px;
  border-left:3px solid var(--control-accent,var(--structure-accent,#7569e8));
  border-radius:8px;
  background:var(--surface-raised,var(--panel2,#f5f7fb));
  color:var(--text-primary,var(--text,#202638));
  font-size:12px;
  font-weight:700;
  line-height:1.5;
  overflow-wrap:anywhere;
}
#app #settingsData #mediaSeparationStats.ds-chip{
  display:inline-flex;
  margin-top:6px;
}

/* Rank 9: Weight journey 4-column summary + milestone progress + Exercise folds */
#app #diet .weight-journey .journey-values{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:8px;
  margin:10px 0;
}
#app #diet .weight-journey .journey-values>div{
  min-width:0;
  padding:10px 12px;
  border:1px solid var(--border-subtle,var(--line,#e6e9f0));
  border-radius:12px;
  background:var(--surface-raised,var(--panel2,#f5f7fb));
}
#app #diet .weight-journey .journey-values dt{
  font-size:11.5px;
  color:var(--text-secondary,var(--muted,#5c6578));
  margin-bottom:4px;
  overflow-wrap:anywhere;
}
#app #diet .weight-journey .journey-values dd{
  margin:0;
  font-size:16px;
  font-weight:800;
  color:var(--text-primary,var(--text,#202638));
  font-variant-numeric:tabular-nums;
  overflow-wrap:anywhere;
}
#app #diet .weight-journey .ds-journey-meter{
  display:grid;
  gap:6px;
  margin:8px 0 4px;
  font-size:13px;
  font-weight:700;
  color:var(--text-primary,var(--text,#202638));
}
#app #diet .weight-journey .ds-journey-meter progress{
  width:100%;
  height:10px;
  accent-color:var(--control-accent,var(--structure-accent,var(--health,#2faa77)));
}
#app #diet .ds-pace-verdict{
  margin:10px 0 4px;
  font-weight:700;
  color:var(--text-primary,var(--text,#202638));
}
#app #exercise .step-journey .ds-info-fold,
#app #exercise #exercisePeriodBasis{
  margin-top:8px;
}

/* Rank 10: Newsroom F/U fold spacing */
#app #newsroom .company-followup-head .ds-info-fold{
  margin-top:8px;
}

/* Dark Finishes (midnight-black & titanium-graphite) */
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app #taskCalendarHub .task-calendar-kpis>span,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app #settingsData .ds-cloud-guard,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app #diet .weight-journey .journey-values>div{
  background:var(--surface-raised);
  border-color:var(--border-subtle);
  color:var(--text-primary);
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app #diet .weight-journey .journey-values dd,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app #diet .weight-journey .ds-journey-meter,
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app #diet .ds-pace-verdict{
  color:var(--text-primary);
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #app #diet .weight-journey .journey-values dt{
  color:var(--text-secondary);
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #procrastination [data-level="0"] .pb-gauge span:nth-child(1){
  background:#57c288;
  border-color:#57c288;
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #procrastination [data-level="1"] .pb-gauge span:nth-child(-n+2){
  background:#e5ad5d;
  border-color:#e5ad5d;
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #procrastination [data-level="2"] .pb-gauge span:nth-child(-n+3){
  background:#ed8d70;
  border-color:#ed8d70;
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #procrastination [data-level="3"] .pb-gauge span:nth-child(-n+4){
  background:#eb7ca0;
  border-color:#eb7ca0;
}
:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"]) #procrastination [data-level="4"] .pb-gauge span{
  background:#9aa5b8;
  border-color:#9aa5b8;
}

/* 390px Mobile Viewport Zero Horizontal Overflow */
@media(max-width:640px){
  #app #home .home-source-controls{
    align-items:flex-start;
  }
  #app #home .home-source-controls #dataHubStatus{
    max-width:100%;
    white-space:normal;
  }
  #app #diet .weight-journey .journey-values{
    grid-template-columns:repeat(2,minmax(0,1fr));
  }
}
```

---

## 4. 기존 `scripts/` 테스트 영향 목록 및 완화 방법 (시험 약화 없음)

| 테스트 파일 | 영향 지점 (줄 번호) | 원인 / 판정 | 완화 방법 (기존 검증 강도 유지) |
|---|---|---|---|
| `scripts/hani-procrastination-cases.mjs` | `74-100`줄 (`runRenderCases`) — **영향 없음** | `node()` 가짜 요소가 `.style`·`.classList`를 구현하지 않아 JS에서 스타일 조작 시 `TypeError`가 날 수 있으나, 본 초안은 기존 `card.dataset.level`만 CSS로 읽어 추가 DOM 조작을 하지 않는다. | 기존 테스트를 수정하지 않고 **무수정 PASS** 가능. |
| `scripts/hani-procrastination-board.test.mjs`, `scripts/hani-procrastination-inverse.mjs`, `scripts/hani-pb-chibitoon-source.mjs`, `scripts/hani-life-bundle-source.mjs` | `39-46`줄 (`restoreLifeLayer` SHA-256 핀) — **주의 필요** | `index.html`의 `<!-- BEGIN PROCRASTINATION VIEW -->`~`<!-- END PROCRASTINATION VIEW -->` 구간·바깥(`352`, `548`, `851`, `872`, `1282`, `1289`, `1320`, `1394`)과 `hani-procrastination-board.js`가 변경되면 과거 레이어 fixture(`scripts/fixtures/life-bundle-layers.json` 등)의 `afterSha256` 해시 검증이 불일치한다. | 단언문을 제거하지 말고 Candidate/열차 단계에서 기존 레이어 역변환 fixture 체인을 최신 main/후보 SHA에 맞춰 갱신한다(`STEP1A`와 동일). |
| `scripts/hani-proactive-204.test.mjs` | `169-199`줄 — **영향 없음** | `hani-main.js`·`index.html` 미수정 줄 EOL 보존, `?v=`·표시 버전 불변, 신규 중복 `id` 금지, `localStorage`/`from().insert\|update\|delete\|upsert` 추가 금지를 검증한다. | 미수정 줄 EOL, 버전, `?v=`, `id` 유일성, 무저장 원칙을 100% 지키므로 **무수정 PASS**. |
| `scripts/hani-nav-groups.test.mjs` | `55, 58-80`줄 — **영향 없음** | `index.html` 중복 `id` 0건, 태그 스택 부모 계보(`#policy`, `#cloudBridgeCard`, `#loadRecoveryPanel`, `#cloudChoicePanel`), CSS 내 `HANI AURA` 문자열 불포함 검사. | 추가한 `<details>`/`<div>` 짝을 정확히 닫고 신규 `id`를 만들지 않았으므로 **무수정 PASS**. |
| `scripts/hani-goal-period.test.mjs` | `180-186`줄 (`renderStoragePanel`) — **영향 없음** | `renderDataHubLibrary()`·`renderGoalRegistry()` 호출을 확인하며, `renderGoalRegistry()` 내 `<details class="ds-info-fold">` 본문에 `<div class="ds-info-body">`를 사용해 `hani-main.js:1566` `querySelectorAll('details p')`와 충돌하지 않는다. | **무수정 PASS**. |
| `scripts/hani-cloud-first.test.mjs` | `53, 65-124`줄 — **영향 없음** | `renderCloudPanel`을 stub 처리하고 `cloudSyncCycle` 로직만 검증한다. | **무수정 PASS**. |
| `scripts/hani-newsroom-followup-smoke.mjs` | `70-82`줄 — **영향 없음** (Playwright `innerText()` 주의) | `.company-followup-channels label`, `.company-followup-panel`, `.followup-issue`, `.company-followup-cycle b`만 확인해 영향 없음. | 단, 향후 Playwright E2E에서 닫힌 `<details class="ds-info-fold">` 안 문구(`#dataHubPeriod`, `.pb-note`, `#cloudRestoreGuide`, `#exercisePeriodBasis`, `weightJourneyMarkup`, `dietPaceMarkup`)를 `.innerText()`로 읽어야 하는 검사는 단언을 지우지 말고 먼저 `.ds-info-fold > summary`를 클릭해 펼친 뒤 동일한 `.innerText()` 단언을 실행해야 한다. |
| `scripts/hani-ui-polish-1.test.mjs` | `29-41`줄 (`font-size` 금지) | `UI Polish 1` 이후 영역에 `font-size` 선언을 금지하나 `hani-menu-badges-preload.cjs` 레이어 체인 위에서 실행되며 이미 Phase 1A(`3479`줄~)가 동일 위치 뒤에 있다. | Candidate 단계에서 preload/inverse 체인 정합을 확인한다. |
| `scripts/hani-ai-budget.test.mjs`, `scripts/hani-design-system-qa.mjs` | 전체 — **영향 없음** | 순위 8은 스킵하며 `homeQuizMetrics()` 계산은 무변경. | **무수정 PASS**. |

---

## 5. 신규 검증 스크립트 초안 (`scripts/hani-text-diet-1c.test.mjs`)

> 현재 단계는 설계 초안이므로 기존 `scripts/`는 수정하지 않고, 적용 패치 단계에서 아래 파일을 `scripts/hani-text-diet-1c.test.mjs`로 생성해 실행한다.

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

test('Rank 5: home Data Hub controls expose chip status + ⓘ fold and preserve verification DOM ids', () => {
  const html = read('index.html');
  assert.match(html, /class="sub home-source-controls">[\s\S]*?<span class="ds-chip" id="dataHubStatus"/);
  assert.match(html, /<details class="home-source-detail ds-info-fold"><summary>ⓘ 기준 보기<\/summary>/);
  for (const id of ['dataHubMonth', 'dataHubStatus', 'dataHubRefresh', 'dataHubPeriod', 'dataHubPeriodHelp', 'dataHubLatestRecord', 'lifeMarketBasis']) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  }
});

test('Rank 6: procrastination folds .pb-note and renders 5-segment .pb-gauge via existing dataset.level with 0 writes', () => {
  const html = read('index.html');
  assert.match(html, /<details class="ds-info-fold pb-note-fold"><summary>ⓘ 삐짐 단계 · 기준 안내<\/summary><p class="pb-note">/);

  const src = read('hani-procrastination-board.js');
  const writes = [];
  const cards = new Map();
  const count = {textContent: ''};
  const mkNode = () => ({textContent: '', dataset: {}, onclick: null, attributes: {}, setAttribute(k, v) { this.attributes[k] = v; }});
  const rootEl = {
    children: [],
    querySelector(sel) { return cards.get(sel.match(/data-pb-card="([^"]+)"/)[1]); }
  };
  let renderedHtml = '';
  Object.defineProperty(rootEl, 'innerHTML', {
    get() { return renderedHtml; },
    set(v) {
      renderedHtml = v;
      rootEl.children = [];
      for (const m of v.matchAll(/<article class="pb-card" data-pb-card="([^"]+)">/g)) {
        const sub = new Map();
        const card = {
          dataset: {},
          querySelector(sel) { if (!sub.has(sel)) sub.set(sel, mkNode()); return sub.get(sel); }
        };
        cards.set(m[1], card);
        rootEl.children.push(card);
      }
    }
  });
  class FixedDate extends Date {
    constructor(...a) { super(...(a.length ? a : ['2026-11-08T03:00:00Z'])); }
    static now() { return Date.parse('2026-11-08T03:00:00Z'); }
  }
  const deny = (...a) => { writes.push(a); throw new Error('forbidden write'); };
  const storage = {getItem: deny, setItem: deny, removeItem: deny, clear: deny};
  const ctx = vm.createContext({
    window: {}, Date: FixedDate,
    document: {body: {dataset: {view: 'home'}}, getElementById: id => id === 'procrastinationBoard' ? rootEl : id === 'procrastinationCount' ? count : null},
    showView: () => {},
    localStorage: storage, sessionStorage: storage, fetch: deny, setTimeout: deny, setInterval: deny
  });
  vm.runInContext(src, ctx);
  ctx.window.HaniProcrastination.render({
    body: [{date: '2026-11-06', weight: 70}],
    exercise: [{date: '2026-11-08', steps: 3000}]
  });
  assert.match(renderedHtml, /<p class="pb-level"><\/p><div class="pb-gauge" aria-hidden="true">(?:<span><\/span>){5}<\/div>/);
  assert.equal(cards.get('weight').dataset.level, '1');
  assert.equal(cards.get('steps').dataset.level, '0');
  assert.equal(cards.get('diary').dataset.level, 'unknown');
  assert.deepEqual(writes, []);
});

test('Rank 7: taskCalendarHub & settings fold prose while keeping safety warnings visible and goal delete buttons intact', () => {
  const html = read('index.html');
  assert.match(html, /id="taskCalendarHub"[\s\S]*?<details class="ds-info-fold"><summary>ⓘ 동기화 대상 기준<\/summary>/);
  assert.match(html, /id="taskCalendarState"/);
  assert.match(html, /id="taskCalendarMessage"/);
  assert.match(html, /class="sub ds-cloud-guard">⚠️ 복원 전 이 기기 원본을 안전 백업하며/);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 동기화·복원 상세 안내<\/summary><p class="sub" id="cloudRestoreGuide"><\/p><\/details>/);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 동기화 정책 안내<\/summary>/);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 연동 범위 안내<\/summary>/);
  assert.match(html, /id="mediaSeparationStats"[^>]*aria-live="polite"/);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 계산 기준<\/summary>/);
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 조회 기준<\/summary>/);
  // Overwrite / safety warnings stay outside closed folds
  assert.match(html, /<section id="cloudDifferencePanel"[\s\S]*?<p class="sub">건수가 같아도 내용이 다를 수 있습니다\./);
  assert.match(html, /<p class="settings-danger-copy">주의 · 원본 적용·복원·초기화는 기존 확인 절차를 거칩니다\.<\/p>/);

  const main = read('hani-main.js');
  const slice = pick(main, 'function renderGoalRegistry(', 'function updateGoalRegistryFields(');
  const detailsParagraphs = [{}, {}];
  const formEl = {elements: {value: {step: ''}, year: {value: '2026'}, quarter: {value: '4'}, goal_type: {value: 'quarter'}, effective_from: {}}, append() {}, onchange: null};
  const host = {
    innerHTML: '',
    querySelectorAll(sel) { return sel === 'details p' ? detailsParagraphs : []; }
  };
  const writes = [];
  const ctx = vm.createContext({
    $: id => id === 'goalRegistryContent' ? host : id === 'goalRegistryForm' ? formEl : id === 'goalRegistryPreview' ? {textContent: ''} : null,
    state: {goalRegistry: [{metric_id: 'body_weight_kg', year: 2026, goal_type: 'quarter', quarter: 4, value: 80, unit: 'kg', effective_from: '2026-10-01', effective_to: '2026-12-31', revision: 1, status: 'active'}]},
    GOAL_METRICS: [['body_weight_kg', '체중', 'kg', 'point_target']],
    goalRegistryUnit: u => u,
    today: () => '2026-10-15',
    renderQuarterKickoff: () => {},
    window: {},
    document: {createElement: () => ({type: '', className: '', textContent: '', setAttribute() {}, onclick: null})},
    esc,
    localStorage: {setItem: (...a) => writes.push(a)},
    sessionStorage: {setItem: (...a) => writes.push(a)}
  });
  vm.runInContext(slice + ';renderGoalRegistry();', ctx);
  assert.match(host.innerHTML, /<details class="ds-info-fold"><summary>ⓘ 기록 기준<\/summary><div class="ds-info-body">/);
  assert.doesNotMatch(host.innerHTML, /<details class="ds-info-fold"><summary>ⓘ 기록 기준<\/summary><p/);
  assert.deepEqual(writes, []);
});

test('Rank 8: AI budget already includes meter bars, reset countdown chips, and info folds', () => {
  const budgetJs = read('hani-ai-budget.js');
  for (const token of ['budget-chips', 'budget-meter', 'budget-chip-reset', 'budget-info-details']) {
    assert.ok(budgetJs.includes(token), `expected already-resolved token: ${token}`);
  }
});

test('Rank 9: weightJourneyMarkup, dietPaceMarkup, stepJourneyMarkup, and exercisePeriodBasis use folds/chips cleanly', () => {
  const html = read('index.html');
  assert.match(html, /<details class="ds-info-fold"><summary>ⓘ 집계 기준<\/summary><div class="period-basis exercise-basis" id="exercisePeriodBasis"><\/div><\/details>/);

  const main = read('hani-main.js');
  const dietSlice = pick(main, 'function dietPaceMarkup(', 'function healthRecordDay(');
  const wjSlice = pick(main, 'function weightJourneyMarkup(', 'function stepCalendarData(');
  const sjSlice = pick(main, 'function stepJourneyMarkup(', 'function stepCalendarMarkup(');
  const ctx = vm.createContext({
    state: {
      goalRegistry: [{metric_id: 'body_weight_kg', goal_type: 'quarter', year: 2026, quarter: 4, value: 80, effective_from: '2026-10-01', effective_to: '2026-12-31', created_at: '2026-10-01T00:00:00Z', revision: 1, status: 'active'}],
      body: [{date: '2026-10-01', weight: 90}, {date: '2026-10-15', weight: 86}],
      profile: {heightCm: 180}
    },
    careKoreaPeriod: () => ({day: '2026-10-15', at: Date.parse('2026-10-15T00:00:00Z'), end: Date.parse('2026-12-31T00:00:00Z'), year: 2026}),
    careApprovedGoals: reg => reg,
    STEP_JOURNEY_STOPS: [['수원', 34], ['천안', 84], ['대전', 140], ['대구', 238], ['부산', 325]],
    esc
  });
  vm.runInContext(dietSlice + '\n' + wjSlice + '\n' + sjSlice, ctx);
  const paceHtml = ctx.dietPaceMarkup();
  assert.match(paceHtml, /class="ds-pace-verdict"/);
  assert.match(paceHtml, /<details class="ds-info-fold"><summary>ⓘ 페이스 계산 기준<\/summary>/);

  const journeyHtml = ctx.weightJourneyMarkup({start: 90, current: 86, startDate: '2026-10-01', date: '2026-10-15', target: 80, delta: -4, percent: 40, reached: false, away: false});
  assert.match(journeyHtml, /class="ds-delta-chip is-down">-4\.00kg<\/span>/);
  assert.match(journeyHtml, /<progress max="100" value="40" aria-label="체중 목표 도달률">/);
  assert.match(journeyHtml, /<details class="ds-info-fold"><summary>ⓘ 여정 기준<\/summary>/);

  const stepHtml = ctx.stepJourneyMarkup({kmText: '12.5', line: '좋아요', reached: 0, missing: 1});
  assert.match(stepHtml, /<details class="ds-info-fold"><summary>ⓘ 거리 계산 기준<\/summary><p class="step-journey-basis">/);
});

test('Rank 10: dev history keeps single <details> and newsroom F/U description folds cleanly', () => {
  const devJs = read('hani-development-history-v1.js');
  const rowLine = devJs.split('\n').find(l => l.includes('const row=entry=>'));
  assert.equal((rowLine.match(/<details\b/g) || []).length, 1);

  const html = read('index.html');
  assert.match(html, /id="companyFollowupTitle"[\s\S]*?<details class="ds-info-fold"><summary>ⓘ F\/U 운영 기준<\/summary>/);
  assert.ok(html.includes('id="investmentNewsUsage"'));
});

test('CSS rules, dark finishes, and protected invariants remain intact', () => {
  const css = read('hani-design-system.css');
  const marker1c = css.indexOf('/* ===== Text Diet Phase 1C:');
  const lightFix = css.indexOf('/* light finish fix 1 */');
  assert.ok(marker1c > 0 && lightFix > marker1c, 'Phase 1C CSS must sit before light finish fix 1');
  const block1c = css.slice(marker1c, lightFix);
  for (const sel of ['.pb-gauge', '.ds-cloud-guard', '.ds-journey-meter', '.ds-pace-verdict']) {
    assert.ok(block1c.includes(sel), `missing 1C CSS rule: ${sel}`);
  }
  assert.ok(block1c.includes('[data-finish="midnight-black"]') && block1c.includes('[data-finish="titanium-graphite"]'));
  assert.doesNotMatch(block1c, /min-height\s*:\s*40px\s*!important/);

  const html = read('index.html');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate ids in index.html');

  const main = read('hani-main.js');
  assert.match(main, /hani_os_life_v23/);
  assert.match(main, /2\.9\.15-safe-baseline-bootstrap/);
});
```

---

## 6. 성민 회장님 프리뷰 확인 체크포인트 (6줄)

1. **홈 상단 Data Hub 바**: `#home` 진입 시 조회 월·상태 칩(`#dataHubStatus`)·`확인·갱신`·`ⓘ 기준 보기`만 콤팩트하게 보이고, `ⓘ 기준 보기`를 열면 4개 안내 문구가 정상 표시되는지 확인.
2. **미룬 일 보드 (`#procrastination`)**: 하단 `.pb-note`가 `ⓘ 삐짐 단계 · 기준 안내`로 접혀 있으며, 각 카드에 `0~4단계` 색상 게이지 바(`.pb-gauge`)가 캐릭터 표정(`data-level`)과 어긋남 없이 맞는지 확인.
3. **할 일 Sync & 설정 (`#tasks`, `#settings`)**: Calendar Sync와 설정 내 정책/Toss/이미지 기준/기록 보관함/목표 기준 문구가 `ⓘ`로 접히면서도, Cloud 덮어쓰기·복원 1줄 안전 경고(`.ds-cloud-guard`)와 `#cloudDifferencePanel` 경고가 항상 보이는지 확인.
4. **AI 주간 예산 (`#aiBudget`)**: 이미 반영된 진행 바(`.budget-meter`), 리셋 카운트다운 칩, `ⓘ` 접기가 중복 없이 그대로 정상 동작하는지 확인.
5. **다이어트 & 운동 (`#diet`, `#exercise`)**: 체중 여정이 4칸 요약(`시작`·`현재`·`승인 목표`·`변화 칩`)과 목표 도달률 바 + `ⓘ 여정 기준`으로 정돈되고, 페이스/걸음거리/집계 기준이 각각 `ⓘ` 접기로 열리는지 확인.
6. **개발센터·뉴스룸·다크·모바일(390px)**: 개발센터 단일 `<details>` 유지와 뉴스룸 `ⓘ F/U 운영 기준` 접기를 확인하고, `midnight-black`·`titanium-graphite` 및 390px 폭에서 글자 대비·버튼 터치(44px)·가로 넘침 `0` · 저장 기록 변화 `0`인지 확인.
