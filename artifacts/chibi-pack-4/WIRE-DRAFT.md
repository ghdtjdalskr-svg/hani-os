# 치비 4차(Chibi Pack 4) 화면 적용 구현 초안 (`2.9.353`)

- 작성: 세린 연구원 (Gemini) · 기준: `2.9.353` · 원칙: **표시만(Read-only)**, 저장소/Cloud/타이머/이벤트 리스너/버전/계산식/디자인 토큰(`hani-design-system.css`) 변경 0건
- 그림 자산 (기존 저장소 내 확인 완료):
  - `assets/street-journal/chibi-sheet-v4.webp` (`1024×1024`, 2×2 512px 셀): `0% 0%` D-1 히나 책·파이팅(`hina-fighting`), `100% 0%` D-2 나은 물병·체중계(`naeun-wellness`), `0% 100%` D-3 수아 클립보드(`sua-checklist`), `100% 100%` D-4 유나 영수증·경례(`yuna-receipt`)
  - `assets/street-journal/chibi-sheet-v5.webp` (`1024×1024`, 2×2 512px 셀): `0% 0%` D-5 다온 돋보기(`daon-inspect`), `100% 0%` D-6 하루 쇼핑백·가격표(`haru-wishlist`), `0% 100%` D-7 히나 검수 도장(`hina-stamp`), `100% 100%` 비어 있음

---

## 1. 자리별 분석

| 항목 | 대상 화면 / 위치 (`파일:줄`) | 지금 모습 | 결정 | 이유 및 빈 상태 판단 기준 |
|---|---|---|---|---|
| **D-1a** | 홈 「자격증 시험이 다가와요」 (`hani-main.js:6362`) | `<span class="hani-chibi-note ds-cert-chibi"><span class="hani-chibi-note-art hsj-p-hina-cheer"></span></span>`로 v2 임시 포즈 사용 중 | **교체** | v2 임시 포즈 `hsj-p-hina-cheer`를 v4 좌상단 `hsj-p-hina-fighting`으로 교체. 기존 `certs.length` 조건·카드 구조·0회 저장 그대로 유지. |
| **D-1b** | 자격증 화면 `#certificate` (`hani-main.js:6235`) | `renderCertificates()`에서 `$("certificateList")`가 비어 있으면 `<div class="empty">`만 표시, 치비 슬롯 없음 | **붙임** | `renderChibiNote("certificateChibiNote",$("certificateList"),"hina-fighting","히나 · 시험 일정부터 같이 챙겨요!",!rows.length);` — `rows.length === 0`일 때만 표시되고 시험이 1개 이상 있으면 자동 숨김. |
| **D-2a** | 다이어트 화면 `#diet` (`hani-main.js:4269`) | `renderBody()`에서 `$("bodyRows")`(표 `<tbody>`)가 비어 있을 때만 빈 행 문구 표시, 치비 슬롯 없음 | **붙임** | `$("bodyRows")`는 `<tbody>`라 앞에 `<div>` 삽입 시 유효하지 않은 HTML이 되므로 상단 요약 카드 안 `$("bodyJourney")`(`index.html:831`) 앞에 `renderChibiNote("dietChibiNote",$("bodyJourney"),"naeun-wellness","나은 · 오늘 물 한 잔 마시고 가볍게 시작해요!",!allRows.length);` 부착. 기간 필터로만 0건인 경우(`rows.length===0 && allRows.length>0`)와 구분하기 위해 전체 기록 `!allRows.length` 기준 사용. |
| **D-2b** | 운동 화면 `#exercise` (`hani-main.js:4314`) | `renderExercise()`에서 `$("exerciseRows")`는 `<tbody>`이고, `#exerciseStepJourney` 상단에는 나은 프로필 44px 원형만 있음(`.hani-chibi-note` 없음) | **붙임** | `#exerciseStepJourney`(`index.html:851`) 앞에 `renderChibiNote("exerciseChibiNote",$("exerciseStepJourney"),"naeun-wellness","나은 · 첫 운동 기록을 남기면 걸음 여행이 시작돼요!",!allRows.length);` 부착. 역시 전체 기록 `!allRows.length` 기준. |
| **D-3** | 할 일 화면 `#tasks` (`hani-main.js:5824`) | `renderTasks()`가 `#taskList`와 `<details data-task-derived>`를 그리며 치비 슬롯 없음 | **붙임** | `!rows.length&&!model.stored.length&&!model.learning.length`일 때만 `$("taskList")` 앞에 `tasksChibiNote`(`hsj-p-sua-checklist`) 표시. `hani-tasks-qa-212.test.mjs:80`의 `[data-task-check]` 이후 기존 저장 핸들러 바이트 동일성 검사를 훼손하지 않도록 `document.querySelectorAll("[data-task-check]")` **앞**에 배치. |
| **D-4a** | 통합 입력 화면 `#intake` (`hani-main.js:8493`, `hani-yuna-helpdesk.js:240-243,371`) | `hani-yuna-helpdesk.js`가 `#intake`에 `.yuna-helpdesk`를 부여하고 `hani-yuna-helpdesk.css:10`이 기존 `.grid`(`#intakePreviewList` 포함)를 `display:none!important`로 숨김. 대신 `.yuna-hero-visual`과 `.yuna-welcome`이 이미 유나 프로필 UI를 표시 중 | **건너뜀** | 실제 화면에서 `#intakePreviewList`는 CSS로 완전히 숨겨져 보이지 않으며, 활성 UI인 `.yuna-desk`는 이미 유나 전용 환영/프로필 영역이 자리잡고 있음. 숨겨진 DOM에 치비를 덧붙이지 않음. |
| **D-4b** | 자산 스크린샷 입력 `#investmentIntake` (`index.html:721`) | `<div class="asset-capture-intro"><div class="asset-capture-character" aria-hidden="true">📸</div>...` 이모지 박스 존재 | **교체** | 계획서의 `📸` 이모지 박스가 실제로 위치한 `index.html:721`의 `.asset-capture-character` 안 `📸`를 `<span class="hani-chibi-note-art hsj-p-yuna-receipt"></span>`로 교체(`hani-chibi-note` 클래스 병용). 기존 안내 문구·업로드 로직 무수정. |
| **D-5a** | 투자 요약 카드 `#investment` 상단 (`hani-main.js:3834`) | `renderPortfolio()`가 이미 `investmentChibiNote`(`jieun-think`)를 사용 중 (`#asset`의 `assetChibiNote`도 동일) | **건너뜀** | 이미 다른 치비(`jieun-think`)가 공식 월간 기록 미확인 안내 자리를 점유하고 있음. |
| **D-5b** | 실시간 포트폴리오 미평가 안내 `#portfolioLivePreview` (`hani-asset-market-view.js:394,429,432`) | `[data-p-coverage]`와 `[data-p-summary]`에 `미평가 N개`·`부분 평가`/`평가 미확인`만 텍스트로 표시, 치비 없음 | **붙임** | `hani-asset-market-view.js`는 독립 IIFE이며 `hani-text-diet-1a.test.mjs:111`의 격리 VM에 `renderChibiNote`가 없으므로 `root.innerHTML`(`394`번 줄)에 영구 슬롯 `<div id="portfolioCoverageChibiNote" class="hani-chibi-note" hidden>...</div>` 1개를 두고 `render()`(`429`, `432`번 줄)에서 `b.coverage!=='COMPLETE'`일 때만 표시(`hidden` 토글). `summaryHtml()`(`412-415`)과 `describe()`는 한 글자도 건드리지 않음. |
| **D-6** | 위시리스트 `#wishlist` (`hani-main.js:6230`) | `renderWishlist()`에 치비 슬롯 없음. `index.html:1465` 하단에 별도 대화 안내 카드(`💬`)만 존재 | **붙임** | `renderChibiNote("wishlistChibiNote",$("wishlistGrid"),"haru-wishlist","하루 · 갖고 싶은 걸 가볍게 담아 볼까요?",!all.length);` — 검색/필터 결과 0건이 아닌 전체 목록 `!all.length`일 때만 `$("wishlistGrid")` 앞에 표시. |
| **D-7** | 배포 확인 `#deployment` (`hani-main.js:8640`, `index.html:1661`) | `deployCenterRender()`가 `#deployInboxResult`(HINA Gate 배너)와 `#deployHinaServerState`를 갱신하며 치비 슬롯 없음 (`#deployAdvancedTools` 수동 영역의 `.hina-qa-avatar`만 존재) | **붙임** | `deployCenterRender()` 끝에서 `renderChibiNote("deployChibiNote",$("deployInboxResult"),"hina-stamp",qa?.state==="HINA_QA_PASS"?"히나 · HINA Gate 검증을 통과했어요.":"히나 · HINA Gate 확인이 필요해요.",!!qa,true);` 호출. `deployRuntime.qa`가 있을 때(PASS/BLOCKED)만 `#deployInboxResult` 바로 아래에 표시되고 대기 상태(`!qa`)에서는 숨김. |

---

## 2. 코드 변경 명세 (`기존 줄 원문 → 새 줄`)

> 모든 원문은 현재 저장소(`2.9.353`)에서 해당 파일 내 단 1회만 등장하는 단일 줄입니다.

### 2-1. `hani-main.js` — D-2a (`#diet` 나은)

**기존 줄 원문 (`hani-main.js:4269`)**:
```js
  $('bodyPeriod').value=period;$('bodyPeriod').onchange=()=>{state.ui.bodyPeriod=$('bodyPeriod').value;uiResetPage('body');save();renderBody()};renderBodyMetricStats();drawBody();dataHubRenderDashboard();
```

**새 줄**:
```js
  $('bodyPeriod').value=period;$('bodyPeriod').onchange=()=>{state.ui.bodyPeriod=$('bodyPeriod').value;uiResetPage('body');save();renderBody()};renderBodyMetricStats();drawBody();dataHubRenderDashboard();renderChibiNote("dietChibiNote",$("bodyJourney"),"naeun-wellness","나은 · 오늘 물 한 잔 마시고 가볍게 시작해요!",!allRows.length);
```

### 2-2. `hani-main.js` — D-2b (`#exercise` 나은)

**기존 줄 원문 (`hani-main.js:4314`)**:
```js
  document.querySelectorAll('[data-delete-exercise]').forEach(b=>b.onclick=async()=>{const record=state.exercise.find(r=>r.id===b.dataset.deleteExercise);if(!await confirmRecordDelete(record,'운동 기록'))return;state.exercise=state.exercise.filter(r=>r.id!==b.dataset.deleteExercise);commit('운동 기록을 삭제했습니다.')});if($('exercisePeriod'))$('exercisePeriod').onchange=()=>{state.ui.exercisePeriod=$('exercisePeriod').value;uiResetPage('exercise');save();renderExercise()};drawExercise();
```

**새 줄**:
```js
  document.querySelectorAll('[data-delete-exercise]').forEach(b=>b.onclick=async()=>{const record=state.exercise.find(r=>r.id===b.dataset.deleteExercise);if(!await confirmRecordDelete(record,'운동 기록'))return;state.exercise=state.exercise.filter(r=>r.id!==b.dataset.deleteExercise);commit('운동 기록을 삭제했습니다.')});if($('exercisePeriod'))$('exercisePeriod').onchange=()=>{state.ui.exercisePeriod=$('exercisePeriod').value;uiResetPage('exercise');save();renderExercise()};drawExercise();renderChibiNote("exerciseChibiNote",$("exerciseStepJourney"),"naeun-wellness","나은 · 첫 운동 기록을 남기면 걸음 여행이 시작돼요!",!allRows.length);
```

### 2-3. `hani-main.js` — D-3 (`#tasks` 수아)

**기존 줄 원문 (`hani-main.js:5824`)**:
```js
function renderTasks(){const model=taskReadModel(),rows=model.own.slice().sort((a,b)=>Number(a.done)-Number(b.done)||taskEffectiveDate(a).localeCompare(taskEffectiveDate(b)));$("taskCount").textContent=model.count+"개";$("taskCount").title="직접 등록한 미완료 + 오늘 실행할 자동 항목";$("taskList").innerHTML=rows.map(taskRowMarkup).join("")||'<div class="empty">직접 등록한 할 일이 없습니다.</div>';renderTaskDerived(model);document.querySelectorAll("[data-task-check]").forEach(x=>x.onchange=()=>{const t=state.tasks.find(t=>t.id===x.dataset.taskCheck);const wasDone=!!t?.done,anchor=x.getBoundingClientRect();if(t)t.done=x.checked;const ok=commit("할 일 상태를 변경했습니다.",false);if(ok&&t)window.HaniMotion?.completion('task:'+t.id,wasDone,!!t.done,anchor,'tasks')});document.querySelectorAll("[data-task-calendar-sync]").forEach(b=>b.onclick=()=>googleCalendarSyncOne(b.dataset.taskCalendarSync));document.querySelectorAll("[data-task-delete]").forEach(b=>b.onclick=async()=>{const t=state.tasks.find(t=>t.id===b.dataset.taskDelete);if(!await confirmRecordDelete(t,"할 일",taskCalendarMeta(t).eventId?"Google Calendar 일정은 자동 삭제되지 않습니다.":""))return;state.tasks=state.tasks.filter(t=>t.id!==b.dataset.taskDelete);commit("할 일을 삭제했습니다.")});renderTaskCalendarHub();renderHaniCareHome()}
```

**새 줄**:
```js
function renderTasks(){const model=taskReadModel(),rows=model.own.slice().sort((a,b)=>Number(a.done)-Number(b.done)||taskEffectiveDate(a).localeCompare(taskEffectiveDate(b)));$("taskCount").textContent=model.count+"개";$("taskCount").title="직접 등록한 미완료 + 오늘 실행할 자동 항목";$("taskList").innerHTML=rows.map(taskRowMarkup).join("")||'<div class="empty">직접 등록한 할 일이 없습니다.</div>';renderTaskDerived(model);renderChibiNote("tasksChibiNote",$("taskList"),"sua-checklist","수아 · 오늘 할 일부터 하나씩 적어 볼까요?",!rows.length&&!model.stored.length&&!model.learning.length);document.querySelectorAll("[data-task-check]").forEach(x=>x.onchange=()=>{const t=state.tasks.find(t=>t.id===x.dataset.taskCheck);const wasDone=!!t?.done,anchor=x.getBoundingClientRect();if(t)t.done=x.checked;const ok=commit("할 일 상태를 변경했습니다.",false);if(ok&&t)window.HaniMotion?.completion('task:'+t.id,wasDone,!!t.done,anchor,'tasks')});document.querySelectorAll("[data-task-calendar-sync]").forEach(b=>b.onclick=()=>googleCalendarSyncOne(b.dataset.taskCalendarSync));document.querySelectorAll("[data-task-delete]").forEach(b=>b.onclick=async()=>{const t=state.tasks.find(t=>t.id===b.dataset.taskDelete);if(!await confirmRecordDelete(t,"할 일",taskCalendarMeta(t).eventId?"Google Calendar 일정은 자동 삭제되지 않습니다.":""))return;state.tasks=state.tasks.filter(t=>t.id!==b.dataset.taskDelete);commit("할 일을 삭제했습니다.")});renderTaskCalendarHub();renderHaniCareHome()}
```

### 2-4. `hani-main.js` — D-6 (`#wishlist` 하루)

**기존 줄 원문 (`hani-main.js:6230`)**:
```js
  const pageData=uiPageSlice('wishlist',rows,uiPageSize(8,5));$('wishlistGrid').innerHTML=pageData.rows.length?pageData.rows.map(x=>`<article class="wishlist-item-card phase1-post-row" ${recordIdAttributes("data-wish-id",x.id)}><div class="phase1-post-main"><div class="wishlist-item-badges"><span class="wishlist-kind ${esc(x.kind)}">${esc(wishlistKindLabel(x.kind))}</span><span class="wishlist-status ${esc(x.status)}">${esc(wishlistStatusLabel(x.status))}</span><span class="wishlist-priority ${esc(x.priority)}">우선 ${esc(wishlistPriorityLabel(x.priority))}</span><span class="wishlist-ai ${x.sourceType==='agent'?'reviewed':'pending'}">${esc(wishlistAiReviewLabel(x))}</span></div><h4>${esc(x.name||'이름 없는 Wish')}</h4><div class="wishlist-item-meta">${esc(x.category||'기타')}${x.price!==null?` · 예상 ${won(x.price)}`:' · 가격 미정'}</div><p class="wishlist-preview">${esc(x.reason||x.note||'상세 메모가 없습니다.')}</p><details><summary>상세 보기</summary><div class="wishlist-review-state"><b>AI 검토</b><p>${esc(wishlistAiReviewLabel(x))}${x.sourceLabel?` · ${esc(x.sourceLabel)}`:''}</p></div>${x.reason?`<div class="wishlist-reason"><b>왜 갖고 싶은가</b><p>${esc(x.reason)}</p></div>`:''}${x.note?`<div class="wishlist-note">${esc(x.note)}</div>`:''}${x.status==='purchased'&&x.purchasedDate?`<div class="wishlist-complete">완료 ${esc(x.purchasedDate)}</div>`:''}</details></div><div class="wishlist-item-actions"><button class="btn sm" ${recordIdAttributes("data-wish-edit",x.id)}>수정</button><button class="btn sm danger" ${recordIdAttributes("data-wish-delete",x.id)}>삭제</button></div></article>`).join(''):'<div class="empty">아직 Wish가 없습니다. 직접 추가하거나 유나에게 대화를 붙여넣고 후보를 받아보세요.</div>';uiMountPagination($('wishlistGrid'),'wishlist',pageData,renderWishlist,'개');
```

**새 줄**:
```js
  const pageData=uiPageSlice('wishlist',rows,uiPageSize(8,5));$('wishlistGrid').innerHTML=pageData.rows.length?pageData.rows.map(x=>`<article class="wishlist-item-card phase1-post-row" ${recordIdAttributes("data-wish-id",x.id)}><div class="phase1-post-main"><div class="wishlist-item-badges"><span class="wishlist-kind ${esc(x.kind)}">${esc(wishlistKindLabel(x.kind))}</span><span class="wishlist-status ${esc(x.status)}">${esc(wishlistStatusLabel(x.status))}</span><span class="wishlist-priority ${esc(x.priority)}">우선 ${esc(wishlistPriorityLabel(x.priority))}</span><span class="wishlist-ai ${x.sourceType==='agent'?'reviewed':'pending'}">${esc(wishlistAiReviewLabel(x))}</span></div><h4>${esc(x.name||'이름 없는 Wish')}</h4><div class="wishlist-item-meta">${esc(x.category||'기타')}${x.price!==null?` · 예상 ${won(x.price)}`:' · 가격 미정'}</div><p class="wishlist-preview">${esc(x.reason||x.note||'상세 메모가 없습니다.')}</p><details><summary>상세 보기</summary><div class="wishlist-review-state"><b>AI 검토</b><p>${esc(wishlistAiReviewLabel(x))}${x.sourceLabel?` · ${esc(x.sourceLabel)}`:''}</p></div>${x.reason?`<div class="wishlist-reason"><b>왜 갖고 싶은가</b><p>${esc(x.reason)}</p></div>`:''}${x.note?`<div class="wishlist-note">${esc(x.note)}</div>`:''}${x.status==='purchased'&&x.purchasedDate?`<div class="wishlist-complete">완료 ${esc(x.purchasedDate)}</div>`:''}</details></div><div class="wishlist-item-actions"><button class="btn sm" ${recordIdAttributes("data-wish-edit",x.id)}>수정</button><button class="btn sm danger" ${recordIdAttributes("data-wish-delete",x.id)}>삭제</button></div></article>`).join(''):'<div class="empty">아직 Wish가 없습니다. 직접 추가하거나 유나에게 대화를 붙여넣고 후보를 받아보세요.</div>';uiMountPagination($('wishlistGrid'),'wishlist',pageData,renderWishlist,'개');renderChibiNote("wishlistChibiNote",$("wishlistGrid"),"haru-wishlist","하루 · 갖고 싶은 걸 가볍게 담아 볼까요?",!all.length);
```

### 2-5. `hani-main.js` — D-1b (`#certificate` 빈 상태 히나)

**기존 줄 원문 (`hani-main.js:6235`)**:
```js
function renderCertificates(){if(!$("certificateList"))return;const rows=certificateCareSorted();$("certificateCount").textContent=`${rows.length}개`;$("certificateList").innerHTML=rows.length?rows.map(c=>`<article class="certificate-card" ${recordIdAttributes("data-certificate",c.id)}><div class="certificate-card-head"><div><h4>${esc(c.name||"이름 없는 자격증")}</h4><div class="certificate-meta">${[c.issuer,c.grade,c.examDate?`시험 ${c.examDate}`:""].filter(Boolean).map(esc).join(" · ")}</div></div>${certificateDday(c)?`<span class="pill">${esc(certificateDday(c))}</span>`:""}<span class="certificate-status ${esc(c.status)}">${certificateStatusLabel(c.status)}</span></div>${(c.result||c.score||c.resultDate)?`<div class="certificate-result"><b>결과</b><br>${[c.resultDate?`발표 ${c.resultDate}`:"",c.score,c.result].filter(Boolean).map(esc).join(" · ")}</div>`:""}<div class="acts"><button class="btn sm certificate-edit" type="button">수정</button><button class="btn sm danger certificate-delete" type="button">삭제</button></div></article>`).join(""):'<div class="empty" style="grid-column:1/-1">등록한 자격증이 없습니다. 시험 일정부터 가볍게 추가해 보세요.</div>';$("certificateList").querySelectorAll(".certificate-edit").forEach(btn=>btn.onclick=()=>{const c=state.certificates.find(x=>x.id===btn.closest("[data-certificate]").dataset.certificate);if(!c)return;$("certificateEditId").value=c.id;$("certificateName").value=c.name;$("certificateIssuer").value=c.issuer;$("certificateGrade").value=c.grade;$("certificateExamDate").value=c.examDate;$("certificateStatus").value=c.status;$("certificateResultDate").value=c.resultDate;$("certificateScore").value=c.score;$("certificateResult").value=c.result;$("certificateSave").textContent="수정 저장";$("certificate").scrollIntoView({behavior:"smooth"})});$("certificateList").querySelectorAll(".certificate-delete").forEach(btn=>btn.onclick=async()=>{const id=btn.closest("[data-certificate]").dataset.certificate,c=state.certificates.find(x=>x.id===id);if(!c||!await confirmRecordDelete(c,'자격증 기록'))return;state.certificates=state.certificates.filter(x=>x.id!==id);commit("자격증 기록을 삭제했습니다.")})}
```

**새 줄**:
```js
function renderCertificates(){if(!$("certificateList"))return;const rows=certificateCareSorted();$("certificateCount").textContent=`${rows.length}개`;$("certificateList").innerHTML=rows.length?rows.map(c=>`<article class="certificate-card" ${recordIdAttributes("data-certificate",c.id)}><div class="certificate-card-head"><div><h4>${esc(c.name||"이름 없는 자격증")}</h4><div class="certificate-meta">${[c.issuer,c.grade,c.examDate?`시험 ${c.examDate}`:""].filter(Boolean).map(esc).join(" · ")}</div></div>${certificateDday(c)?`<span class="pill">${esc(certificateDday(c))}</span>`:""}<span class="certificate-status ${esc(c.status)}">${certificateStatusLabel(c.status)}</span></div>${(c.result||c.score||c.resultDate)?`<div class="certificate-result"><b>결과</b><br>${[c.resultDate?`발표 ${c.resultDate}`:"",c.score,c.result].filter(Boolean).map(esc).join(" · ")}</div>`:""}<div class="acts"><button class="btn sm certificate-edit" type="button">수정</button><button class="btn sm danger certificate-delete" type="button">삭제</button></div></article>`).join(""):'<div class="empty" style="grid-column:1/-1">등록한 자격증이 없습니다. 시험 일정부터 가볍게 추가해 보세요.</div>';$("certificateList").querySelectorAll(".certificate-edit").forEach(btn=>btn.onclick=()=>{const c=state.certificates.find(x=>x.id===btn.closest("[data-certificate]").dataset.certificate);if(!c)return;$("certificateEditId").value=c.id;$("certificateName").value=c.name;$("certificateIssuer").value=c.issuer;$("certificateGrade").value=c.grade;$("certificateExamDate").value=c.examDate;$("certificateStatus").value=c.status;$("certificateResultDate").value=c.resultDate;$("certificateScore").value=c.score;$("certificateResult").value=c.result;$("certificateSave").textContent="수정 저장";$("certificate").scrollIntoView({behavior:"smooth"})});$("certificateList").querySelectorAll(".certificate-delete").forEach(btn=>btn.onclick=async()=>{const id=btn.closest("[data-certificate]").dataset.certificate,c=state.certificates.find(x=>x.id===id);if(!c||!await confirmRecordDelete(c,'자격증 기록'))return;state.certificates=state.certificates.filter(x=>x.id!==id);commit("자격증 기록을 삭제했습니다.")});renderChibiNote("certificateChibiNote",$("certificateList"),"hina-fighting","히나 · 시험 일정부터 같이 챙겨요!",!rows.length)}
```

### 2-6. `hani-main.js` — D-1a (홈 자격증 D-Day 카드 히나 교체)

**기존 줄 원문 (`hani-main.js:6362`)**:
```js
    (certs.length?'<section class="card full" data-care-certificate><div class="sh"><div class="ds-cert-title"><span class="hani-chibi-note ds-cert-chibi" aria-hidden="true"><span class="hani-chibi-note-art hsj-p-hina-cheer"></span></span><h3>자격증 시험이 다가와요</h3></div><span class="pill">30일 이내</span></div><ul class="hani-care-list ds-cert-list">'+certs.map(c=>{const d=Math.max(0,Math.min(30,Number(certificateDays(c))||0)),pct=d===0?100:Math.max(6,Math.round((30-d)/30*100));return '<li class="ds-cert-row"><div class="ds-cert-ringbox"><svg class="ds-ring" viewBox="0 0 44 44" aria-hidden="true"><circle class="ds-ring__track" cx="22" cy="22" r="18"/><circle class="ds-ring__fill" cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="'+pct+' 100"/></svg><strong class="ds-dday-hero">'+esc(certificateDday(c))+'</strong></div><div class="ds-cert-meta"><span class="ds-cert-name">'+esc(c.name)+'</span><span class="ds-chip">'+esc(c.examDate)+'</span></div></li>'}).join('')+'</ul><button class="btn sm" type="button" data-hani-care-view="certificate">자격증 보기</button></section>':'');
```

**새 줄**:
```js
    (certs.length?'<section class="card full" data-care-certificate><div class="sh"><div class="ds-cert-title"><span class="hani-chibi-note ds-cert-chibi" aria-hidden="true"><span class="hani-chibi-note-art hsj-p-hina-fighting"></span></span><h3>자격증 시험이 다가와요</h3></div><span class="pill">30일 이내</span></div><ul class="hani-care-list ds-cert-list">'+certs.map(c=>{const d=Math.max(0,Math.min(30,Number(certificateDays(c))||0)),pct=d===0?100:Math.max(6,Math.round((30-d)/30*100));return '<li class="ds-cert-row"><div class="ds-cert-ringbox"><svg class="ds-ring" viewBox="0 0 44 44" aria-hidden="true"><circle class="ds-ring__track" cx="22" cy="22" r="18"/><circle class="ds-ring__fill" cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="'+pct+' 100"/></svg><strong class="ds-dday-hero">'+esc(certificateDday(c))+'</strong></div><div class="ds-cert-meta"><span class="ds-cert-name">'+esc(c.name)+'</span><span class="ds-chip">'+esc(c.examDate)+'</span></div></li>'}).join('')+'</ul><button class="btn sm" type="button" data-hani-care-view="certificate">자격증 보기</button></section>':'');
```

### 2-7. `hani-main.js` — D-7 (`#deployment` HINA Gate 히나 도장)

**기존 줄 원문 (`hani-main.js:8640`)**:
```js
  let step=0;if(stage||candidateReady||deployPackageCandidate)step=1;if(qaReady)step=2;if(approvalReady)step=3;if(merged)step=deploySiteStatus(merged).complete?5:4;deployProgress(step);deployRenderSiteSteps(merged);if($("deployFinalSummary"))$("deployFinalSummary").textContent=merged?deploySiteStatus(merged).summary:approvalReady?`v${stage.candidate_version||"?"} · 자동 검증 완료 · 대표 승인만 남았습니다.`:stage?`검증 또는 패키지 무결성 조건에서 문제가 발견되어 승인이 차단됐습니다.`:"현재 대표님이 승인할 배포 후보가 없습니다.";if($("deployExecRefreshBtn"))$("deployExecRefreshBtn").disabled=deployRuntime.busy;deployQueueRender();deployExecutiveRender();
```

**새 줄**:
```js
  let step=0;if(stage||candidateReady||deployPackageCandidate)step=1;if(qaReady)step=2;if(approvalReady)step=3;if(merged)step=deploySiteStatus(merged).complete?5:4;deployProgress(step);deployRenderSiteSteps(merged);if($("deployFinalSummary"))$("deployFinalSummary").textContent=merged?deploySiteStatus(merged).summary:approvalReady?`v${stage.candidate_version||"?"} · 자동 검증 완료 · 대표 승인만 남았습니다.`:stage?`검증 또는 패키지 무결성 조건에서 문제가 발견되어 승인이 차단됐습니다.`:"현재 대표님이 승인할 배포 후보가 없습니다.";if($("deployExecRefreshBtn"))$("deployExecRefreshBtn").disabled=deployRuntime.busy;deployQueueRender();deployExecutiveRender();renderChibiNote("deployChibiNote",$("deployInboxResult"),"hina-stamp",qa?.state==="HINA_QA_PASS"?"히나 · HINA Gate 검증을 통과했어요.":"히나 · HINA Gate 확인이 필요해요.",!!qa,true);
```

### 2-8. `index.html` — D-4 (`#investmentIntake` `📸` 이모지 박스 교체)

**기존 줄 원문 (`index.html:721`)**:
```html
          <div class="asset-capture-intro"><div class="asset-capture-character" aria-hidden="true">📸</div><p>업데이트할 기존 계좌를 먼저 선택한 뒤 스크린샷을 추가하세요. 선택한 계좌에만 원본 표시값을 반영하고, 저장 전 Preview에서 확인합니다.</p></div>
```

**새 줄**:
```html
          <div class="asset-capture-intro"><div class="asset-capture-character hani-chibi-note" id="assetCaptureChibiNote" aria-hidden="true"><span class="hani-chibi-note-art hsj-p-yuna-receipt"></span></div><p>업데이트할 기존 계좌를 먼저 선택한 뒤 스크린샷을 추가하세요. 선택한 계좌에만 원본 표시값을 반영하고, 저장 전 Preview에서 확인합니다.</p></div>
```

### 2-9. `hani-asset-market-view.js` — D-5 (`#portfolioLivePreview` 미평가 안내 다온)

**기존 줄 원문 (`hani-asset-market-view.js:394`)**:
```js
  root.innerHTML='<header><div><h3>내 포트폴리오</h3><small>LIVE · 읽기 전용 Preview · 월간 공식 기록 아님</small></div><div class="portfolio-controls"><label>계좌<select data-p-account></select></label><label>통화<select data-p-currency></select></label></div></header><nav aria-label="포트폴리오 보기"><button type="button" data-p-tab="overview">요약</button><button type="button" data-p-tab="holdings">보유종목</button><button type="button" data-p-tab="allocation">구성</button></nav><p data-p-coverage role="status"></p><div data-p-summary aria-live="polite"></div><div data-p-content></div><p class="portfolio-note">보유일과 가격 기준일은 다를 수 있습니다. 기록 현금(차액 기준)은 추정 총액 표시에만 사용하며, 비중·손익 계산에는 반영하지 않습니다. 통화 간 합산은 하지 않습니다.</p>';
```

**새 줄**:
```js
  root.innerHTML='<header><div><h3>내 포트폴리오</h3><small>LIVE · 읽기 전용 Preview · 월간 공식 기록 아님</small></div><div class="portfolio-controls"><label>계좌<select data-p-account></select></label><label>통화<select data-p-currency></select></label></div></header><nav aria-label="포트폴리오 보기"><button type="button" data-p-tab="overview">요약</button><button type="button" data-p-tab="holdings">보유종목</button><button type="button" data-p-tab="allocation">구성</button></nav><p data-p-coverage role="status"></p><div id="portfolioCoverageChibiNote" class="hani-chibi-note" hidden><span class="hani-chibi-note-art hsj-p-daon-inspect" aria-hidden="true"></span><span class="hani-chibi-note-text">다온 · 아직 가격이 연결되지 않은 종목이 있어요.</span></div><div data-p-summary aria-live="polite"></div><div data-p-content></div><p class="portfolio-note">보유일과 가격 기준일은 다를 수 있습니다. 기록 현금(차액 기준)은 추정 총액 표시에만 사용하며, 비중·손익 계산에는 반영하지 않습니다. 통화 간 합산은 하지 않습니다.</p>';
```

**기존 줄 원문 (`hani-asset-market-view.js:429`)**:
```js
    const b=model.buckets[currency];if(!b){root.querySelector('[data-p-coverage]').textContent='확정된 보유기록 없음';content.textContent='계좌에서 종목과 수량을 기록하면 분석을 시작합니다.';return;}
```

**새 줄**:
```js
    const chibi=root.querySelector('#portfolioCoverageChibiNote');const b=model.buckets[currency];if(!b){if(chibi)chibi.hidden=true;root.querySelector('[data-p-coverage]').textContent='확정된 보유기록 없음';content.textContent='계좌에서 종목과 수량을 기록하면 분석을 시작합니다.';return;}
```

**기존 줄 원문 (`hani-asset-market-view.js:432`)**:
```js
    root.querySelector('[data-p-coverage]').textContent=(currency==='UNKNOWN'?'통화 미확인':currency)+' · 가격 평가 '+b.priced_count+'/'+b.holding_count+'개 · '+({COMPLETE:'가격 연결 완료',PARTIAL:'부분 평가',NO_DATA:'평가 미확인'}[b.coverage])+' ('+b.coverage+') · '+(b.weight_mode==='PORTFOLIO'?'포트폴리오 비중':'종목 내 비중 (가격 연결분 기준)')+(b.cash_status==='NO_DATA'?(labels.cash==='미확인'?' · 현금 미확인':' · 현금은 기록 금액 표시'):'')+(unknown?' · 통화 미확인 투자기록 '+unknown+'개 — 통화 선택에서 조회':'')+' · '+({COMPLETE:'보유목록 전체 확인',PARTIAL:'보유목록 부분 업데이트',UNKNOWN:'보유목록 완전성 미확인'}[b.holdings_completeness]||'보유목록 완전성 미확인');
```

**새 줄**:
```js
    root.querySelector('[data-p-coverage]').textContent=(currency==='UNKNOWN'?'통화 미확인':currency)+' · 가격 평가 '+b.priced_count+'/'+b.holding_count+'개 · '+({COMPLETE:'가격 연결 완료',PARTIAL:'부분 평가',NO_DATA:'평가 미확인'}[b.coverage])+' ('+b.coverage+') · '+(b.weight_mode==='PORTFOLIO'?'포트폴리오 비중':'종목 내 비중 (가격 연결분 기준)')+(b.cash_status==='NO_DATA'?(labels.cash==='미확인'?' · 현금 미확인':' · 현금은 기록 금액 표시'):'')+(unknown?' · 통화 미확인 투자기록 '+unknown+'개 — 통화 선택에서 조회':'')+' · '+({COMPLETE:'보유목록 전체 확인',PARTIAL:'보유목록 부분 업데이트',UNKNOWN:'보유목록 완전성 미확인'}[b.holdings_completeness]||'보유목록 완전성 미확인');if(chibi)chibi.hidden=b.coverage==='COMPLETE';
```

---

## 3. CSS 추가분 전문 (`hani-street-journal.css`)

**붙일 위치 바로 앞 줄 원문 (`hani-street-journal.css:122`, 파일 끝 줄)**:
```css
.hani-birthday-person[hidden]{display:none!important}
```

**바로 뒤에 이어 붙일 `Chibi pack 4` 블록 전문**:
```css
/* Chibi pack 4: two transparent 512px 2x2 sheets (v4 D-1..D-4, v5 D-5..D-7). */
.hani-chibi-note .hsj-p-hina-fighting,.hani-chibi-note .hsj-p-naeun-wellness,.hani-chibi-note .hsj-p-sua-checklist,.hani-chibi-note .hsj-p-yuna-receipt{background-image:url("./assets/street-journal/chibi-sheet-v4.webp");background-size:200% 200%}
.hani-chibi-note .hsj-p-hina-fighting{background-position:0% 0%}
.hani-chibi-note .hsj-p-naeun-wellness{background-position:100% 0%}
.hani-chibi-note .hsj-p-sua-checklist{background-position:0% 100%}
.hani-chibi-note .hsj-p-yuna-receipt{background-position:100% 100%}
.hani-chibi-note .hsj-p-daon-inspect,.hani-chibi-note .hsj-p-haru-wishlist,.hani-chibi-note .hsj-p-hina-stamp{background-image:url("./assets/street-journal/chibi-sheet-v5.webp");background-size:200% 200%}
.hani-chibi-note .hsj-p-daon-inspect{background-position:0% 0%}
.hani-chibi-note .hsj-p-haru-wishlist{background-position:100% 0%}
.hani-chibi-note .hsj-p-hina-stamp{background-position:0% 100%}
#assetCaptureChibiNote{margin:0;flex:0 0 auto;justify-content:center}
```

---

## 4. 영향받는 기존 시험 목록과 대응

| 시험 파일 | 영향받는 줄 / 검증 내용 | 원인 | 대응 (시험 약화 금지) |
|---|---|---|---|
| `scripts/hani-text-diet-1a.test.mjs` | `:63` (`Target 1`: `assert.match(slot.innerHTML, /hsj-p-hina-cheer/);`) | D-1a에서 홈 자격증 카드의 임시 포즈 `hsj-p-hina-cheer`를 `hsj-p-hina-fighting`으로 교체함 | `:63`의 정규식을 `/hsj-p-hina-fighting/`으로 갱신해 새 포즈 클래스 검증 유지 (`Target 2`의 `summaryHtml` 단독 검증 및 `renderCtx` 조회는 무영향) |
| `scripts/hani-chibi-pack-3.test.mjs`<br>`scripts/hani-chibi-pack-3-layers.test.mjs` | `:62-69`, `:126-138` / `:14-56` (`hani-chibi-pack-3-source.cjs`, `chibi-pack-3-delta.json` SHA256 pin 및 `resolveRuntimeClosure` 파일 수 `173 -> 175`) | `hani-main.js`, `hani-street-journal.css`, `index.html` 바이트 변경 및 `chibi-sheet-v4.webp`, `chibi-sheet-v5.webp` 2개 파일 추가 | 기존 assertion을 약화·삭제하지 않고, 기존 패치 계층 관례(`hani-release-307-preload.cjs` / `hani-menu-badges-preload.cjs` / `hani-ui-polish-1-preload.cjs` 체인)대로 **최외곽 `chibi-pack-4` 역변환 preload + fixture**를 추가해 하위 계층이 `2.9.353` 원본 바이트를 그대로 복원해 검사하도록 연결 |
| `scripts/hani-chibi-pack-2.test.mjs`<br>`scripts/hani-chibi-pack-2-layers.test.mjs` | `hani-ui-polish-1-preload.cjs` 경유 `hani-chibi-pack-2-source.cjs` SHA256 pin 및 closure `172` | 위와 동일 (`hani-main.js`, `hani-street-journal.css` 변경) | 위와 동일 (`chibi-pack-4` 최외곽 preload 연결로 무결성 핀 보존) |
| `scripts/hani-chibi-pack-1.test.mjs`<br>`scripts/hani-chibi-pack-1-layers.test.mjs` | `hani-ui-polish-1-preload.cjs` 경유 `hani-chibi-pack-1-source.cjs` SHA256 pin | 위와 동일 | 위와 동일 (`chibi-pack-4` 최외곽 preload 연결로 무결성 핀 보존) |
| `scripts/hani-ui-polish-1.test.mjs`<br>`scripts/hani-qa-easy-cleanup.test.mjs` | 최외곽 preload 경유 SHA256 pin 및 `hani-qa-easy-cleanup.test.mjs:161-165` (`result.files.length <= 200`은 175로 통과) | `hani-main.js`, `index.html`, `hani-asset-market-view.js` 변경 | 최외곽 preload 연결 유지 (`QA-8` `summaryHtml` / `renderAssets` / `QA-13/16` 슬라이스는 변경 없음) |
| `scripts/hani-tasks-qa-212.test.mjs` | `:78-80` (`document.querySelectorAll("[data-task-check]")` ~ `renderTaskCalendarHub();renderHaniCareHome()}` 바이트 동일성) 및 `:76` (`renderTaskDerived` 자식 수 2개) | `renderTasks()` 수정 (D-3) | **통과 유지**: `renderChibiNote`를 `[data-task-check]` 바인딩 앞(`renderTaskDerived(model);` 직후)에 넣어 기존 저장 핸들러 바이트 100% 보존, `:76`은 `renderTaskDerived`만 단독 호출하므로 무영향 |
| `scripts/hani-proactive-care-ui.test.mjs` | `:31, 44-46` (`renderBody` 중복 방지 `dupDietCard === 1`, 저장 쓰기 0건) | `renderBody()` 수정 (D-2a) | **통과 유지**: `#dietChibiNote`는 영구 슬롯 1개만 생성하며 `[data-diet-pace]` 및 `localStorage` 쓰기에 영향 없음 |
| `scripts/hani-proactive-204-ui.test.mjs` | `:59` (`[data-care-certificate]` 1건), `:76` (`#certificateList`), `:85` (저장 쓰기 0건) | D-1a (`hsj-p-hina-fighting` 교체), D-1b (`renderCertificates`), D-4a (`#intake` 건너뜀) | **통과 유지**: `[data-care-certificate]` 개수·텍스트·`#certificateList` 기사 목록·`#intake` 데스크 동작 무변경 |

---

## 5. 새 시험 초안 (`scripts/hani-chibi-pack-4.test.mjs` 전문)

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {resolveRuntimeClosure} from './hani-runtime-closure.mjs';

const root = new URL('../', import.meta.url);
const read = f => fs.readFileSync(new URL(f, root), 'utf8');
const readBin = f => fs.readFileSync(new URL(f, root));
const main = read('hani-main.js');
const css = read('hani-street-journal.css');
const html = read('index.html');
const assetView = read('hani-asset-market-view.js');

function fn(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, 'missing function ' + name);
  for (let end = source.indexOf('\n', start); end >= 0; end = source.indexOf('\n', end + 1)) {
    const candidate = source.slice(start, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; } catch {}
  }
  throw Error('function end not found: ' + name);
}

function harness() {
  let created = 0, writes = 0;
  class Node {
    constructor(tag = 'div') {
      this.tag = tag; this.id = ''; this.className = ''; this.children = [];
      this.hidden = false; this.style = {}; this.dataset = {};
      this.value = ''; this.textContent = ''; this.attributes = {};
      this.classList = { toggle() {}, add() {}, remove() {} };
    }
    append(node) { this.insertBefore(node, null); }
    insertBefore(node, next) {
      if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1);
      node.parent = this;
      this.children.splice(next ? this.children.indexOf(next) : this.children.length, 0, node);
    }
    before(node) { this.parent.insertBefore(node, this); }
    after(node) { this.parent.insertBefore(node, this.parent.children[this.parent.children.indexOf(this) + 1] || null); }
    get firstElementChild() { return this.children[0]; }
    get lastElementChild() { return this.children.at(-1); }
    setAttribute(k, v) { this.attributes[k] = v; }
    set innerHTML(value) {
      this.html = value;
      for (const n of this.children) n.parent = null;
      this.children = [];
      if (value.startsWith('<span class="hani-chibi-note-art"')) {
        this.append(new Node('span'));
        this.append(new Node('span'));
      }
    }
    get innerHTML() { return this.html || ''; }
    querySelector(s) { return this.querySelectorAll(s)[0] || null; }
    querySelectorAll(s) {
      const match = n => s.startsWith('#') ? n.id === s.slice(1) : s.startsWith('.') ? n.className.split(' ').includes(s.slice(1)) : false;
      return this.children.flatMap(n => [...(match(n) ? [n] : []), ...n.querySelectorAll(s)]);
    }
  }
  const rootNode = new Node();
  const find = id => rootNode.querySelector('#' + id);
  const $ = id => {
    let node = find(id);
    if (!node && !id.endsWith('ChibiNote')) { node = new Node(); node.id = id; rootNode.append(node); }
    return node;
  };
  const fail = () => { writes++; throw Error('unexpected storage/network/commit/timer/listener'); };
  const state = {
    ui: {}, profile: { heightCm: 180 }, goals: { weight1: 75, weight2: 70 }, goalRegistry: [],
    body: [], exercise: [], tasks: [], learningProjects: [], learningQuizzes: [],
    wishlistItems: [], certificates: []
  };
  const deployRuntime = { health: null, candidate: null, stage: null, qa: null, queue: null, merged: null, pending: null, probe: null, busy: false };
  const c = {
    console, Date, Map, Set, Math, Number, String, Array, JSON, Object, $, state, deployRuntime,
    cloudUser: null, deployPackageCandidate: null, deployCandidateText: '',
    window: {},
    document: {
      createElement: t => { created++; return new Node(t); },
      querySelectorAll: () => [],
      querySelector: () => null,
      getElementById: id => $(id)
    },
    localStorage: new Proxy({}, { get: fail }),
    sessionStorage: new Proxy({}, { get: fail }),
    save: fail, commit: fail, fetch: fail, setTimeout: fail, setInterval: fail,
    n: v => Number(v) || 0, num: v => Number(v) || 0, esc: v => String(v ?? ''), won: v => v + '원',
    today: () => '2026-10-15', careKoreaPeriod: () => ({ day: '2026-10-15' }),
    careDateAt: d => Date.parse(d + 'T00:00:00Z'),
    recordIdAttributes: (a, id) => `${a}="${id}"`,
    uiPageSize: () => 8, uiPageSlice: (_k, rows) => ({ rows }), uiMountPagination() {},
    renderDietPace() {}, weightJourneyData: () => ({}), weightJourneyMarkup: () => '',
    bodyPeriodRows: rows => rows.filter(() => !c._emptyPeriod), lifePeriodLabel: () => '올해', lifePeriodBasis: () => '올해',
    BODY_METRICS: { weight: { label: '몸무게' } }, bodyMetric: (v, u) => v + (u || ''),
    renderBodyMetricStats() {}, drawBody() {}, dataHubRenderDashboard() {},
    stepJourney: () => ({}), stepJourneyMarkup: () => '', stepCalendarData: () => ({}), stepCalendarMarkup: () => '',
    exerciseChanged: new Set(), loadExerciseDate() {}, exercisePeriodRows: rows => rows.filter(() => !c._emptyPeriod), drawExercise() {},
    taskEffectiveDate: t => t.due || '', taskDisplayText: t => t.text || '', taskScheduleLabel: () => '',
    taskCalendarMeta: () => ({}), taskCalendarActionHtml: () => '', renderTaskCalendarHub() {}, renderHaniCareHome() {},
    wishlistKindLabel: k => k, wishlistStatusLabel: s => s, wishlistPriorityLabel: p => p, wishlistAiReviewLabel: () => '대기',
    certificateCareSorted: () => state.certificates, certificateDday: () => 'D-5', certificateStatusLabel: s => s,
    certificateDays: () => 5, careCampusGroups: () => [], campusAssignments: () => [],
    deployClass() {}, deployShortSha: s => s || '-', deployProgress() {}, deployRenderSiteSteps() {},
    deploySiteStatus: () => ({ complete: false, summary: '' }), deployQueueRender() {}, deployExecutiveRender() {},
    _emptyPeriod: false
  };
  vm.createContext(c);
  for (const anchor of ['deployment', 'deployLoginStatus', 'deployGithubStatus', 'deployBaselineStatus', 'deployCandidateStatus', 'deployHinaStatus', 'deployInboxResult', 'bodyJourney', 'exerciseStepJourney', 'taskList', 'wishlistGrid', 'certificateList']) $(anchor);
  vm.runInContext(main.slice(main.indexOf('function taskIsDerived('), main.indexOf('function renderTasks()')), c);
  for (const name of ['renderChibiNote', 'renderBody', 'renderExercise', 'renderTasks', 'renderWishlist', 'renderCertificates', 'deployCenterRender']) {
    vm.runInContext(fn(main, name), c);
  }
  return {
    c, rootNode, find,
    get created() { return created; },
    get writes() { return writes; },
    countById: id => rootNode.querySelectorAll('#' + id).length,
    visible: id => !!find(id) && !find(id).hidden,
    run(name, ...args) {
      const before = JSON.stringify(state);
      c[name](...args);
      assert.equal(JSON.stringify(state), before, 'state unchanged during ' + name);
      assert.equal(writes, 0, '0 writes during ' + name);
    }
  };
}

test('Chibi pack 4 CSS defines all 7 scene positions on v4/v5 2x2 sheets and valid WebP files exist in closure', async () => {
  assert.match(css, /\/\* Chibi pack 4:/);
  const v4 = [['hina-fighting', '0% 0%'], ['naeun-wellness', '100% 0%'], ['sua-checklist', '0% 100%'], ['yuna-receipt', '100% 100%']];
  const v5 = [['daon-inspect', '0% 0%'], ['haru-wishlist', '100% 0%'], ['hina-stamp', '0% 100%']];
  for (const [pose, xy] of [...v4, ...v5]) {
    assert.ok(css.includes(`.hani-chibi-note .hsj-p-${pose}{background-position:${xy}}`), `missing CSS position for ${pose}`);
  }
  assert.match(css, /\.hani-chibi-note \.hsj-p-hina-fighting[^\n]+chibi-sheet-v4\.webp"\);background-size:200% 200%/);
  assert.match(css, /\.hani-chibi-note \.hsj-p-daon-inspect[^\n]+chibi-sheet-v5\.webp"\);background-size:200% 200%/);

  for (const sheet of ['assets/street-journal/chibi-sheet-v4.webp', 'assets/street-journal/chibi-sheet-v5.webp']) {
    const b = readBin(sheet);
    assert.equal(b.toString('ascii', 0, 4), 'RIFF');
    assert.equal(b.toString('ascii', 8, 12), 'WEBP');
    assert.equal(b.readUIntLE(24, 3) + 1, 1024);
    assert.equal(b.readUIntLE(27, 3) + 1, 1024);
    assert.ok(b.includes(Buffer.from('ALPH')));
    assert.ok(b.length >= 120 * 1024 && b.length <= 240 * 1024);
  }
  const closure = await resolveRuntimeClosure({ exists: f => fs.existsSync(new URL(f, root)), read });
  assert.deepEqual(closure.missing, []);
  assert.ok(closure.files.includes('assets/street-journal/chibi-sheet-v4.webp'));
  assert.ok(closure.files.includes('assets/street-journal/chibi-sheet-v5.webp'));
});

test('D-1: home certificate card uses hsj-p-hina-fighting and #certificate shows single empty slot only when empty', () => {
  assert.doesNotMatch(main, /hsj-p-hina-cheer/);
  assert.match(main, /hsj-p-hina-fighting/);

  const h = harness();
  h.run('renderCertificates');
  const note = h.find('certificateChibiNote');
  assert.ok(note && h.visible(note.id));
  assert.match(note.firstElementChild.className, /hsj-p-hina-fighting/);
  const createdFirst = h.created;
  for (let i = 0; i < 4; i++) h.run('renderCertificates');
  assert.equal(h.created, createdFirst);
  assert.equal(h.countById('certificateChibiNote'), 1);

  h.c.state.certificates = [{ id: 'c1', name: 'JLPT N3', status: 'planned' }];
  h.run('renderCertificates');
  assert.equal(h.visible('certificateChibiNote'), false);

  h.c.state.certificates = [];
  h.run('renderCertificates');
  assert.ok(h.visible('certificateChibiNote'));
  assert.equal(h.countById('certificateChibiNote'), 1);
});

test('D-2: #diet and #exercise show naeun-wellness only when whole record list is empty (ignoring period filter)', () => {
  const h = harness();
  h.run('renderBody');
  h.run('renderExercise');
  assert.ok(h.visible('dietChibiNote'));
  assert.ok(h.visible('exerciseChibiNote'));
  assert.match(h.find('dietChibiNote').firstElementChild.className, /hsj-p-naeun-wellness/);
  assert.match(h.find('exerciseChibiNote').firstElementChild.className, /hsj-p-naeun-wellness/);

  h.c.state.body = [{ id: 'b1', date: '2026-10-01', weight: 74 }];
  h.c.state.exercise = [{ id: 'e1', date: '2026-10-01', steps: 8000 }];
  h.c._emptyPeriod = true; // 선택 기간만 비어 있어도 전체 기록이 있으면 숨겨야 함
  h.run('renderBody');
  h.run('renderExercise');
  assert.equal(h.visible('dietChibiNote'), false);
  assert.equal(h.visible('exerciseChibiNote'), false);

  h.c.state.body = [];
  h.c.state.exercise = [];
  h.run('renderBody');
  h.run('renderExercise');
  assert.ok(h.visible('dietChibiNote'));
  assert.ok(h.visible('exerciseChibiNote'));
  assert.equal(h.countById('dietChibiNote'), 1);
  assert.equal(h.countById('exerciseChibiNote'), 1);
});

test('D-3: #tasks shows sua-checklist only when own and derived/learning tasks are all empty', () => {
  const h = harness();
  h.run('renderTasks');
  assert.ok(h.visible('tasksChibiNote'));
  assert.match(h.find('tasksChibiNote').firstElementChild.className, /hsj-p-sua-checklist/);

  h.c.state.tasks = [{ id: 't1', text: '직접 할 일', done: false }];
  h.run('renderTasks');
  assert.equal(h.visible('tasksChibiNote'), false);

  h.c.state.tasks = [{ id: 't2', text: '대학 과제', sourceType: 'university', due: '2026-11-01', done: false }];
  h.run('renderTasks');
  assert.equal(h.visible('tasksChibiNote'), false);

  h.c.state.tasks = [];
  h.run('renderTasks');
  assert.ok(h.visible('tasksChibiNote'));
  assert.equal(h.countById('tasksChibiNote'), 1);
});

test('D-4: #investmentIntake replaces emoji box once with assetCaptureChibiNote hsj-p-yuna-receipt', () => {
  assert.equal((html.match(/id="assetCaptureChibiNote"/g) || []).length, 1);
  assert.match(html, /class="asset-capture-character hani-chibi-note" id="assetCaptureChibiNote"[^>]*><span class="hani-chibi-note-art hsj-p-yuna-receipt"><\/span><\/div>/);
  assert.doesNotMatch(html, /class="asset-capture-character"[^>]*>📸</);
});

test('D-5: #portfolioLivePreview shows single daon-inspect slot only when unpriced coverage is not COMPLETE with 0 writes', async () => {
  const start = assetView.indexOf('/* HANI PORTFOLIO READ-ONLY BUNDLE START */');
  const rendererStart = assetView.indexOf('/* Read-only Phase B;', start);
  const M = await import('../hani-market-data.js').then(m => m.default || m);
  const analyticsCtx = vm.createContext({ module: { exports: {} }, require: () => M });
  vm.runInContext(assetView.slice(start, rendererStart), analyticsCtx);
  const A = analyticsCtx.module.exports;

  const writes = [];
  const makeNode = () => ({ innerHTML: '', textContent: '', value: '', hidden: true, setAttribute() {} });
  const slots = {
    '[data-p-account]': makeNode(), '[data-p-currency]': makeNode(),
    '[data-p-coverage]': makeNode(), '[data-p-summary]': makeNode(),
    '[data-p-content]': makeNode(), '#portfolioCoverageChibiNote': makeNode()
  };
  let listeners = {};
  const rootEl = {
    innerHTML: '', clientWidth: 900,
    querySelector: k => slots[k] || null,
    querySelectorAll: () => [],
    addEventListener(type, fn) { listeners[type] = fn; }
  };
  const quotes = [];
  const source = {
    state: {
      accounts: [{ id: 'a', name: '계좌A' }],
      instruments: [{ id: 'kr1', ticker: '005930', market: 'KR' }],
      investmentBrokerSnapshots: [{
        id: 'snap1', mode: 'actual', recordType: 'actual', status: 'confirmed',
        period: '2026-09', snapshotDate: '2026-09-20', flowSummary: {},
        accounts: [{ accountId: 'a', enabled: true, holdingListMode: 'complete', holdings: [{ instrumentId: 'kr1', ticker: '005930', name: '삼성전자', currency: 'KRW', quantity: 3, evaluationAmount: 2000000 }] }]
      }]
    },
    brokerRecords: [{ snapshot: { id: 'snap1', mode: 'actual', status: 'confirmed', period: '2026-09', snapshotDate: '2026-09-20' }, summary: { accounts: [{ accountId: 'a', evaluation: 2000000, cashLike: 0, holdings: [{ instrumentId: 'kr1', ticker: '005930', currency: 'KRW', quantity: 3, evaluationAmount: 2000000 }] }] } }],
    stocks: [{ symbol: '005930', market: 'KOSPI', currency: 'KRW' }],
    quotes, cashObservations: [], now: Date.parse('2026-10-11T05:21:00Z')
  };
  let onMarket;
  const ctx = vm.createContext({
    document: { getElementById: id => id === 'portfolioLivePreview' ? rootEl : null, querySelector: () => null },
    window: { HaniPortfolioAnalytics: A, HaniPortfolioDisplay: A, HaniMarketData: M, HaniAssetMarket: { analyticsSource: () => source }, addEventListener(t, fn) { if (t === 'hani:market-updated') onMarket = fn; } },
    localStorage: { setItem: (...a) => writes.push(a), removeItem: (...a) => writes.push(a) },
    sessionStorage: { setItem: (...a) => writes.push(a) }
  });
  vm.runInContext(assetView.slice(rendererStart), ctx);
  assert.equal((rootEl.innerHTML.match(/id="portfolioCoverageChibiNote"/g) || []).length, 1);
  assert.match(rootEl.innerHTML, /hsj-p-daon-inspect/);
  assert.equal(slots['#portfolioCoverageChibiNote'].hidden, false, 'NO_DATA shows daon-inspect');

  quotes.push({ symbol: '005930', currency: 'KRW', lastPrice: 600000, timestamp: '2026-10-11T05:20:00Z' });
  onMarket();
  assert.equal(slots['#portfolioCoverageChibiNote'].hidden, true, 'COMPLETE hides daon-inspect');
  assert.deepEqual(writes, []);
});

test('D-6: #wishlist shows single haru-wishlist slot only when entire wishlistItems is empty', () => {
  const h = harness();
  h.run('renderWishlist');
  assert.ok(h.visible('wishlistChibiNote'));
  assert.match(h.find('wishlistChibiNote').firstElementChild.className, /hsj-p-haru-wishlist/);

  h.c.state.wishlistItems = [{ id: 'w1', name: '키보드', status: 'consider', kind: 'item', priority: 'medium' }];
  h.c.state.ui.wishlistSearch = '검색결과없음';
  h.run('renderWishlist');
  assert.equal(h.visible('wishlistChibiNote'), false);

  h.c.state.wishlistItems = [];
  h.run('renderWishlist');
  assert.ok(h.visible('wishlistChibiNote'));
  assert.equal(h.countById('wishlistChibiNote'), 1);
});

test('D-7: #deployment shows single hina-stamp slot next to #deployInboxResult only when deployRuntime.qa exists', () => {
  const h = harness();
  h.run('deployCenterRender');
  assert.equal(h.visible('deployChibiNote'), false);

  h.c.deployRuntime.qa = { state: 'HINA_QA_PASS' };
  h.run('deployCenterRender');
  assert.ok(h.visible('deployChibiNote'));
  assert.match(h.find('deployChibiNote').firstElementChild.className, /hsj-p-hina-stamp/);
  assert.match(h.find('deployChibiNote').lastElementChild.textContent, /통과/);

  h.c.deployRuntime.qa = { state: 'HINA_QA_BLOCKED' };
  h.run('deployCenterRender');
  assert.ok(h.visible('deployChibiNote'));
  assert.match(h.find('deployChibiNote').lastElementChild.textContent, /확인/);

  h.c.deployRuntime.qa = null;
  h.run('deployCenterRender');
  assert.equal(h.visible('deployChibiNote'), false);
  assert.equal(h.countById('deployChibiNote'), 1);
});
```

---

## 6. 회장님이 미리보기에서 볼 체크 포인트

1. **홈 · 자격증 카드 (`D-1`)**: 「자격증 시험이 다가와요」 카드 왼쪽 위 치비가 책·플래시카드를 든 **히나 파이팅** 새 그림으로 바뀌었는지, 자격증 탭(`#certificate`)에서 등록 건수가 0개일 때만 같은 히나 안내가 뜨고 1개라도 있으면 사라지는지 확인.
2. **건강 · 할 일 · 위시리스트 빈 상태 (`D-2`, `D-3`, `D-6`)**:
   - `#diet` / `#exercise`는 기록이 0건일 때만 나은 물병·체중계 치비가 보이고, 기간 필터(`올해`/`이번 달`)만 비었을 때는 숨겨지는지 확인.
   - `#tasks`는 직접 할 일과 자동·학습 할 일이 모두 비었을 때만 수아 클립보드 치비가 보이는지 확인.
   - `#wishlist`는 전체 Wish가 0개일 때만 하루 쇼핑백·가격표 치비가 보이고, 검색 결과가 없을 때는 숨겨지는지 확인.
3. **투자 · 스크린샷 입력 · 배포 센터 (`D-4`, `D-5`, `D-7`)**:
   - 자산 스크린샷 입력(`#investmentIntake`) 상단 `📸` 이모지가 유나 경례 치비로 자연스럽게 바뀌었는지(`#intake` 유나 인포데스크는 기존 화면 유지).
   - `#investment`의 실시간 포트폴리오에서 미평가 종목이 있을 때만 안내 문구 바로 아래 다온 돋보기 치비가 나타나고, 모든 종목 시세가 연결되면 사라지는지 확인.
   - `#deployment` 배포 센터에서 HINA Gate 검증 결과가 들어왔을 때만 결과 배너 아래 히나 도장 치비가 보이는지 확인(대기 상태에서는 비노출).
4. **공통 안정성**: 라이트/다크(`Midnight Black`/`Titanium Graphite`) 배경에서 7개 투명 PNG/WebP 경계가 어색하지 않은지, 56px 모바일 폭에서 글줄 밀림이 없는지 확인.
