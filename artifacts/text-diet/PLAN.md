# HANI OS 글자 줄이기 & 시각화 전수 감사·개편 계획서 (Text Diet Plan)

> 작성일: 2026-11-17 (기준 코드: `HANI_DISPLAY_VERSION = "2.9.299"`, `VERSION = "2.9.15-safe-baseline-bootstrap"`)  
> 대상: HANI OS 전체 화면·메뉴·주요 위젯 (읽기 전용 UI 분석 문서 — 운영 코드/데이터/저장소 무변경)

---

## 0. 핵심 원칙과 회장님 요청 4대 예시 매핑

### 핵심 원칙
1. **글자 다이어트 (핵심 1줄 + 숫자)**: 서술형 문장과 중복 안내를 덜어내고 `큰 숫자 + 상태 칩 + 한 줄 핵심`만 먼저 보여줍니다.
2. **긴 기준·면책 문구는 `ⓘ` 접기**: 계산 근거, 예외 규칙, 날짜 범위 설명은 숨기지 않고 기본 접힘(`ⓘ` / `<details>`)으로 통일해 필요할 때만 펼쳐 봅니다.
3. **말 대신 그림·도형**: 원형 진행 링, 막대/온도계 게이지, 비교표, 증감 화살표 칩, 썸네일 스트립, 기존 치비·프로필 그림을 우선 재사용합니다.
4. **데이터·계산·저장소 변경 `0건`**: 모든 개편은 **표시 레이어(HTML/CSS/읽기 전용 렌더러)**만 다룹니다. `localStorage` 키(`hani_os_life_v23` 등) 신규 추가·변경·삭제 없음, Cloud/Supabase 쓰기·계산식 변경 없음.
5. **다크 피니시 & 390px 폰 우선**: `midnight-black`, `titanium-graphite` 및 라이트 피니시 대비를 유지하고, 390px 화면에서 표/칩/스티커가 가로로 넘치지 않게 설계합니다.
6. **확인 구분**: 코드에서 직접 확인한 함수·선택자·문구만 사실로 적고, 일부 세부 DOM/동작이 생략된 영역은 **(추측)**으로 명시합니다.

### 회장님 4대 예시 → 실제 코드 1:1 매핑

| # | 예시 화면 | 실제 소유 파일·함수 | 현재 코드에서 확인된 문구/구조 | 개편 방향 요약 |
|---|---|---|---|---|
| **1** | 홈 · **자격증 시험이 다가와요** | `hani-main.js` · `renderHaniCareCards()` (`[data-care-certificate]`, `.hani-care-list`) | `<h3>자격증 시험이 다가와요</h3><span class="pill">30일 이내</span>` + `<li><span>JLPT N3 · 2026-12-06</span><b>D-19</b></li>` + `자격증 보기` 버튼 | **30일 카운트다운 SVG 원형 링** + 큰 `D-19` 숫자 배지 + 시험일 칩 + **히나 치비 스티커** (`chibi-sheet-v2` 재사용 후 3차에 시험 응원 전용 치비 교체 가능) |
| **2** | 투자 요약 · **실시간 평가 / 미평가 안내** | `hani-asset-market-view.js` · `HaniPortfolioDisplay.describe()` & `#portfolioLivePreview` `summaryHtml()` / `render()` | `'실시간 평가 ₩2,355,210 · 11/16 15:09 ~ 11/16 19:59 시세 (KST) · 가격 연결분 기준'`, `'미평가 보유기록 3개 · 확정 기록 이후 시세 변동 미확인'`, `'현재 투자 자산(추정) 미확인 · 평가 또는 현금 미확인'`, `[data-p-coverage]` 장문 줄 | **큰 숫자 1개(`₩2,355,210`)** + 소형 상태 칩 2~3개(`11/16 15:09~19:59`, `미평가 3`, `추정치`) + **`ⓘ` 설명 접기** 안에 미평가/확정기록/추정 기준 수납 |
| **3** | 가계부 · **지난달과 달라진 고정비** | `hani-main.js` · `renderLedgerPractical()` (`#ledgerPractical`) | `<details><summary>지난달과 달라진 고정비</summary>` 아래 설명 2문단(`<p class="sub">`) + `<article><h4>DB손02809 · 새 항목 33,700원</h4><details><summary>원본 행 보기</summary>...</details></article>` 세로 나열 | 상단 2문단 기준 설명 → **`ⓘ` 접기**로 축소, 항목 목록 → **4열 비교표(`항목 | 지난달 | 이번달 | 차이`)** (`▲`/`▼` 화살표·`새 항목` 배지 + 행별 소형 `원본` 토글) |
| **4** | 뉴스룸 · **이번 주 시장 4컷 지난 호** | `hani-newsroom-4cut.js` · `render()` (`.newsroom-4cut-archive > ol.newsroom-4cut-past`) | `<button type="button">제${past.number}호 · ${past.week}</button>` 글자 버튼 세로/인라인 목록 (`imageFile(past)`로 `assets/newsroom-4cut/${past.image}.webp` 경로 이미 보유) | 기존 `assets/newsroom-4cut/${issue.image}.webp` 를 그대로 활용한 **가로 스크롤 썸네일 카드 스트립** (미니 4컷 썸네일 + `제N호` 배지 + 짧은 날짜 범위) |

---

## 1. 전체 화면·메뉴·모달 전수 표

> 모든 항목의 `데이터·계산 변경`은 **없음(표시 전용 · 기존 계산/상태/스토리지 키 불변)** 입니다.

### A. 대시보드 · 성민 오피스

| 화면 | 위치 (파일 · 함수/클래스/선택자) | 현재 글자 (관측 근거) | 제안 모양 | 필요 그림 | 난이도 | 데이터·계산 변경 |
|---|---|---|---|---|---|---|
| **홈 — 상단 기준·상태 바** | `hani-main.js` `dataHubRenderDashboard()`, `index.html` `#home` (`#dataHubPeriod`, `#dataHubStatus`, `#dataHubPeriodHelp`, `#dataHubLatestRecord`, `#lifeMarketBasis`) | 상태/기간/안내 `<p>` 문장 최대 4~5줄이 Life Market 카드 위에 세로로 적층됨 (모바일 일부 숨김 처리) | **상태 칩 1줄(`기준월` + `검증 상태`)** + **ⓘ 설명 접기** 1개로 기간 설명·별도 집계 안내 수납 | 아이콘·CSS만 (`ⓘ`·칩) | 쉬움 | 없음 |
| **홈 — Life Market 6대 지표 & 보조 위젯** | `hani-main.js` `renderLifeMarket()`, `renderLifeMarketSide()`, `hani-ui-v02992.js` `secondary-widget-v02992` (`#lifeMarketGrid`, `#homeMixDonut`, `#homeTrendChange`) | 카드 내 종목명+영문 키커+숫자+변동 설명, `homeMixDonut`이 텍스트 2박스 그리드로 대체되어 숫자+문구 위주 | 카드마다 **큰 숫자 + 증감 화살표 칩(`▲`/`▼`/`–`) + 스파크라인** 만 노출, 도넛 위젯에 실제 SVG 링/비율 바 복원 | 아이콘·CSS만 (SVG 링/막대) | 보통 | 없음 |
| **홈 — 월말 케어·자격증·과제·수업 카드** *(예시 1)* | `hani-main.js` `renderHaniCareCards()`, `renderHaniCareHome()`, `renderSettlementCheck()` (`[data-care-certificate]`, `[data-care-assignment]`, `[data-care-campus]`, `.hani-care-checklist`, `#settlementQuickCheck`) | `"자격증 시험이 다가와요 · 30일 이내 · JLPT N3 · 2026-12-06 · D-19"`, 과제 14일 문구, 월말 정산 3줄 설명, 수업 체크 긴 문장 | 자격증: **SVG D-day 진행 링 + 큰 `D-19` + 치비 스티커** / 월말 정산·점검: **3칸 원형 스텝 바(①-②-③) + 상태 점** / 수업 확인: 과목 배지 + 원탭 체크 칩 | **기존 그림 재사용** (`chibi-sheet-v2` 히나, `chibi-sheet-v1` 지은) + 3차 **새 치비(도연)** | 쉬움~보통 | 없음 |
| **홈 — 생일·대화·최근 활동·테마 티저** | `hani-main.js` `renderHomeBirthday()`, `renderHomeDialogue()`, `renderHome()`, `syncThemeCollections()` (`#homeBirthdayChibiNote`, `.home-dialogue-shell`, `#recentActivity`, `#themeCollectionHome`) | 생일 배너는 치비+얼굴 칩 존재; 대화는 문장+대댓글 2~3줄; 최근 활동은 도트+2줄 텍스트 | 대화 카드 말풍선 폭 정돈(1줄 인용+리액션 아바타 칩), 최근 활동 영역 아이콘 배지(`📈`/`⚖️`/`📚`) 추가, 테마 티저 `D-N` 칩 유지 | **기존 그림 재사용** (`chibi-sheet-v3` 케이크, 직원 썸네일) | 쉬움 | 없음 |
| **인포데스크 (유나 접수 데스크)** | `index.html` `#intake`, `hani-main.js` `intakeInit()`, `intakeRenderPreview()`, `intakeRenderPurchaseReviewDraft()`, `hani-yuna-helpdesk.js` | 상단 히어로 설명+유나 데스크 말풍선+4단계 뱃지 + 우측 `성민 오피스 처리 원칙` 4박스 장문 + Preview 내 `JSON <pre>` 노출 | 우측 4단계 원칙은 **번호+핵심 3단어 4단 스텝퍼 + `ⓘ` 접기**로 60% 압축; Preview 각 행은 JSON `<pre>`를 기본 접힘(`상세 데이터 ▾`)으로 숨기고 **대상 아이콘+제목+중복/차단 칩**만 노출 | **기존 그림 재사용** (유나 프로필 + 영역별 담당 얼굴) | 보통 | 없음 |
| **HANI GROUP (안건 검토·회의실)** | `index.html` `#agentReview`, `hani-main.js` `renderAgentCaseDetail()`, `agentActionGuideHtml()`, `agentProcurementHtml()`, `hani-office-live.js` | 안건 목록/상세에 타임라인, `HANI OS Context` 줄글, `adaptive policy` 줄글, 가드레일 박스, 장문 인용 말풍선·점수 칩이 길게 세로 나열 | 상단 타임라인 **아이콘 스텝 바** 고정, 가드레일·Context·적용 규정은 **상위 1줄 요약 칩 + `ⓘ` 상세 접기**; 구매 비교 Scorecard는 **막대 게이지 점수표**로 정렬 | **기존 그림 재사용** (Living Office 배경·v3 스프라이트·직원 아바타) | 보통 | 없음 |
| **컨퍼런스 룸 (월간/분기/연간 보고)** | `index.html` `#monthlyReport`, `hani-main.js` `monthlyReportBuildCurrent()`, `earningsRender()`, `annualReportRender()`, `hani-goal-progress.js` `renderReportProgress()`, `renderCommonMonthlyReport()` | 월간: KPI 카드+도메인별 큰 숫자+말풍선+근거 `<details>`로 양호하나 empty 카드에 텍스트가 많음; 분기: 10개 씬에 장문 speech·테이블·Q&A 폼 적층; 연간: 빈 예시 stage 장문 다수 + 업로드 제한 3줄 | 빈 보고 카드 → **치비 스티커 + 1줄 요약**; 분기 10씬은 **슬라이드 도트/탭 네비게이션**(한 번에 1씬 또는 콤팩트 썸네일 스트립) 추가, `발표 기준`은 `ⓘ` 아이콘으로 통일; 연간 업로드 제한 문구 칩 3개(`10MiB`, `60p`, `100MiB`)로 대체 | **기존 그림 재사용** (`chibi-sheet-v3` `jieun-binder`, `hani-profile-*`, `hani-team-office.webp`) | 보통 | 없음 |

### B. 회사 소개 · 사내 미디어

| 화면 | 위치 (파일 · 함수/클래스/선택자) | 현재 글자 (관측 근거) | 제안 모양 | 필요 그림 | 난이도 | 데이터·계산 변경 |
|---|---|---|---|---|---|---|
| **회사 소개 — 개요/조직도/AI 팀** | `index.html` `#organization`, `hani-organization-hub.js` `renderOverview()`, `hani-main.js` `renderTeam()`, `renderTeamProfile()` | 개요 히어로·연혁 월별 타임라인(5건 초과 접힘 처리 양호) + 숫자 배지; AI 팀 프로필은 `담당역할/성향/대화스타일/강점` 4박스 불릿 리스트 + 하단 긴 `note` | 개요 숫자 배지 아이콘화; 직원 상세 4박스 불릿을 **키워드 칩 + 대표 1줄 인용**으로 압축하고 상세 성향/메모는 접기 | **기존 그림 재사용** (`hani-team-office.webp`, `hani-org-*-v1.webp`, 프로필) | 쉬움 | 없음 |
| **M9 + MIR Character Archive** | `index.html` `#characterArchive`, `hani-character-archive.js` `page()`, `detail()`, `visual()` | 퍼스널 컬러 스와치·궤도 SVG(`orbit`)·매력 모자이크 등 시각화가 이미 잘 구축됨. 다만 하단 `CHARACTER RULES` 9개+메모/케미/원문이 장문 노출 | 이미 `album-more`가 접혀 있으나, 하단 `ca-boundary-grid` `<details open>`을 **기본 닫힘**으로 바꿔 세로 스크롤 대폭 축소 + 번호 배지 카드 | **기존 그림 재사용** (`character-archive/*.webp`, 스와치·궤도 SVG) | 쉬움 | 없음 |
| **HANI 일보** | `index.html` `#ilbo`, `hani-ilbo.js` `markup()`, `tile()`, `interview()` | 신문 레이아웃(주간 숫자 그리드 스파크라인/진행바, 인터뷰 Q&A 접힘, 사내 소식 아이콘 카드)으로 시각화 우수. 단 `뉴스/마켓 한 줄` 본문이 좁은 폭에서 길게 보임 | `사내 소식`·`마켓 한 줄` 본문 2줄 말줄임 + 클릭 확장, 발행 안내 1줄 칩화 | **기존 그림 재사용** (`assets/hani-ilbo/masthead-v1.webp`, `comic.image`, 아바타) | 쉬움 | 없음 |
| **HANI 라운지 (사내 게시판)** | `index.html` `#board`, `hani-board.js`, `index.html:1086-1164` | 카테고리 탭+프로모 배너+검색+게시글 목록. 하단 설정/안내 문구 2줄·주간 활동·글쓰기 카드가 아래로 길게 이어짐 | 게시판 설정 안내 문구를 **모드 칩(`자동`/`검토`) + `ⓘ` 접기**로 축소, 목록 행은 **카테고리 컬러 바 + 추천/조회 아이콘 카운터**만 표시 | **기존 그림 재사용** (직원 썸네일, `hani-team-office.webp`) | 쉬움 | 없음 |
| **마일스톤** | `index.html` `#milestones`, `hani-milestones.js`, `hani-design-system.css:1664-1700+` | 카드형 타임라인 + 지표 그리드 + 등급 칩 구조가 깔끔하나 카드 내 `description`/`background`/`meaning`/`agentComments` 전체 노출 시 텍스트 길어짐 | 목록 카드에서는 **날짜 + 등급 배지 + 대표 지표 2~4칸(전→후 화살표 칩) + 요약 1줄**만 노출하고, 배경·의미·코멘트는 기존 `ms-detail` 다이얼로그에서만 풀표시 | **기존 그림 재사용** (직원 아바타) + 3차 **새 치비(도연, 선택)** | 쉬움 | 없음 |

### C. 재무 · 투자 · 가계부 · 뉴스

| 화면 | 위치 (파일 · 함수/클래스/선택자) | 현재 글자 (관측 근거) | 제안 모양 | 필요 그림 | 난이도 | 데이터·계산 변경 |
|---|---|---|---|---|---|---|
| **투자 — 실시간 평가 요약** *(예시 2)* | `hani-asset-market-view.js` `HaniPortfolioDisplay.describe()`, `#portfolioLivePreview` (`summaryHtml()`, `bars()`, `table()`, `render()`), `index.html` `#investOverview` | `"실시간 평가 ₩2,355,210 · 11/16 15:09 ~ 11/16 19:59 시세 (KST) · 가격 연결분 기준"`, `"미평가 보유기록 3개..."`, `[data-p-coverage]` 장문 줄 | 상단 **큰 평가액 1개** + **시각/미평가 칩**(`🕒 11/16 15:09~19:59`, `⚠️ 미평가 3`) + **`ⓘ` 기준 접기**. 막대(`bars`)는 유지하고 표(`<details>`)는 칩으로 여닫기 | 아이콘·CSS만 | **핵심(1차)** | 없음 |
| **투자 — 종목 가격 그래프 / 포트폴리오 현황 / 거래·월간·연간·일기** | `index.html` `#investment`, `hani-main.js` `renderPortfolio()`, `renderInvestmentHighlights()`, `renderBrokerDashboard()`, `renderAnnualInvestment()`, `renderCashFlows()`, `renderWatchlist()`, `renderInvestmentJournal()` | `#marketStatus`·`#marketAsOf`·`#marketPosition`·`#marketChartMeta`·면책 `<p class="market-note">` 줄글 다수; `txGuide` 안내 문단; 월간 스냅샷 `snapshot-source-badge` 문구; 투자 일기 긴 `reason`/`context` 노출 | 시세 메타/면책 3줄 → **상태 점 칩 1줄 + `ⓘ` 접기**; 투자 일기는 제목·액션 배지·감정 이모지 1줄 요약 + 접힘; `renderInvestmentHighlights` 5개 카드에 기존 로고/아이콘 강조 | **기존 그림 재사용** (`investmentSecurityLogoHtml`, `chibi-sheet-v1` `jieun-think`) | 보통 | 없음 |
| **HANI 투자 리포트 (종목/월간/스트리트 저널)** | `index.html` `#investmentCommittee`, `hani-investment-committee.js` (`render()`, `renderMonthly()`, `reportKpisHtml()`, `reviewSummaryHtml()`), `hani-street-journal.js` | `ic-summary-strip`·확정 월간 리포트의 `confirmedDetailsHtml` 장문 prose·누적 적립식 소계 문장(`ic-account-subtotal`)·`ic-unresolved` 안내가 길게 출력됨; 스트리트 저널은 이미 430px 모바일 카드+gauge+chibi 형태로 고도화됨 | 확정 리포트의 `시장 관점/핵심 요약`은 **3줄 클램프 + 더보기**, `적립식`은 계좌별 금액 칩 표, `ic-review-summary`는 동의/적정가 칩+요약 1줄 우선. 스트리트 저널은 현행 유지 | **기존 그림 재사용** (`chibi-sheet-v1`, `heroes/investment-218.webp`, `hani-profile-hani.webp`) | 보통 | 없음 |
| **자산 업데이트 (가계부 Import + 투자계좌 캡처)** | `index.html` `#investmentIntake`, `hani-asset-update-v1.js`, `hani-main.js` (`ledgerImportRaw`) | `asset-capture-intro` 설명 줄, `asset-capture-account-first` `<small>`, `asset-paste-zone` 안내, `ledgerImportResult` 여러 줄 텍스트 | 3단계 인라인 스텝 인디케이터(`① 계좌 → ② 캡처 → ③ 확인`) + 1줄 힌트(`Ctrl+V / 파일`), 나머지 설명은 `ⓘ` 접기; 가계부 Import 미리보기는 요약 4 KPI 칩으로 정렬 | 아이콘·CSS만 (단계 뱃지 + 기존 📸/📋) | 쉬움 | 없음 |
| **자산 (통합 자산 대시보드)** | `index.html` `#asset`, `hani-main.js` `renderAssets()` (`#assetStats`, `#assetComposition`, `[data-portfolio-summary]`) | `#assetStats` 4칸 KPI + `[data-portfolio-summary]`(예시2 공유 문장) + `"종목 가격 그래프·보유 맵은 투자 › 종목별에서 볼 수 있어요"` + `.archive-disclaimer` 수식 장문 | `[data-portfolio-summary]`를 예시 2 공통 **큰 숫자 카드**로 통일, `.archive-disclaimer` 수식을 **`ⓘ` 계산 근거**로 접고 `현금 vs 투자상품` **가로 누적 막대 바(100% 스택 바)** 상단 배치 | **기존 그림 재사용** (`chibi-sheet-v1` `jieun-think`) | 쉬움 | 없음 |
| **가계부 — 지난달과 달라진 고정비 & 더치페이** *(예시 3)* | `index.html` `#ledger`, `hani-main.js` `renderLedgerPractical()` (`#ledgerPractical`) | `<details><summary>지난달과 달라진 고정비</summary>` 아래 설명 2문단 + 항목마다 `<h4>이름 · 이전 → 현재</h4><details>원본 행 보기</details>` 반복; `받을 돈 모아보기`도 리스트+반복 메모 | 고정비 변경분 → **4열 비교표(`항목 | 지난달 | 이번달 | 차이`)** + **`새 항목` / `▲+N원` / `▼-N원` 칩** + 행별 `원본` 팝오버/접기; 받을 돈 → **합계 큰 숫자 + 상태 표(`월|항목|금액|메모`)**; 상단 기준 문구 `ⓘ` 1개 | 아이콘·CSS만 | **핵심(1차)** | 없음 |
| **가계부 — 월간 소비 결산 & 소비 리뷰** | `index.html` `#ledgerMonthly`, `#ledgerReviews`, `hani-main.js` `renderLedger()`, `renderSpendReviews()` | `ledgerJispiStatus` 이모지+라벨에 목표 대비 금액/비율 3개 나열 + 발동 이유 문구; `spend-card`에 구매 이유+최신 리뷰+대기 안내문 세로 적층 | JISPI-T/C 카드에 **목표 대비 게이지 막대(세이프~서킷 구간 눈금)** 추가해 문구 대체; 소비 리뷰 카드는 **별점+판정 칩+금액**을 상단 1줄에 모아 높이를 40% 축소 | **기존 그림 재사용** (`chibi-sheet-v1` `jieun-think`) + 3차 **새 치비(도연, 선택)** | 보통 | 없음 |
| **뉴스룸 — 주간 시황 4컷 지난 호** *(예시 4)* | `index.html` `#newsroom`, `hani-newsroom-4cut.js` `render()` (`.newsroom-4cut-past`) | `<ol class="newsroom-4cut-past">` 안에 `제N호 · YYYY-MM-DD ~ MM-DD` **글자만 있는 버튼** 나열; 하단 면책 문구 중복 2곳 | **가로 썸네일 카드 스트립** (`assets/newsroom-4cut/${past.image}.webp` 직접 `<img loading="lazy">` 재사용 + `제N호` 배지 + 짧은 날짜 `11/10~16`) | **기존 그림 재사용** (`assets/newsroom-4cut/*.webp`) | **핵심(1차)** | 없음 |
| **뉴스룸 — 시황·종목별 뉴스·기업 Follow-up** | `index.html` `#newsroomMount`, `hani-main.js` `renderInvestmentNews()`, `hani-company-followup-preview.js`, `hani-ui-v02975.js`, `hani-ui-v02983.js` | 상단 설명(`.newsroom-v03-note`), `investmentNewsUsage` 텍스트, `investmentNewsEntityBriefs` 긴 점 구분 요약줄, `.company-followup-rule` 규칙 문구 | 안내·비용 주의(`.investment-news-cost-note`)·규칙 문구를 **`ⓘ` 접기** 1개로 수납; 종목 요약 행은 **종목 로고 + 감정 칩(`긍정`/`부정`/`중립`) + 최신 1줄 + 건수 칩**만 노출 | **기존 그림 재사용** (`investmentSecurityLogoHtml`) | 보통 | 없음 |

### D. 건강 · 성장 · 학습

| 화면 | 위치 (파일 · 함수/클래스/선택자) | 현재 글자 (관측 근거) | 제안 모양 | 필요 그림 | 난이도 | 데이터·계산 변경 |
|---|---|---|---|---|---|---|
| **다이어트 (계체량 측정)** | `index.html` `#diet`, `hani-main.js` `renderBody()`, `dietPaceMarkup()`, `weightJourneyMarkup()` | 상단 KPI + 체중 여정 + 하단 `.helper` 1줄 + `dietPaceMarkup()`의 5칸 통계 + 판정 `<p>` + 7일 간격 안내 `<p class="sub">` 2줄 적층 | **목표 여정 수평 트랙(시작점●━━현재●━━목표🏁)** 을 숫자 카드로 시각화하고, 4주/7일 계산 주의사항·키 안내 문단은 **`ⓘ` 접기** 1개로 통일 | **기존 그림 재사용** (`side/hero` 나은 프로필) + 3차 **새 치비(도연, 빈 상태·달성)** | 쉬움~보통 | 없음 |
| **운동 (헬스클럽)** | `index.html` `#exercise`, `hani-main.js` `renderExercise()`, `stepCalendar` | `#exerciseStats` + `#exerciseStepCalendar` (달력 내 `details.step-text`·범례·하단 `exercisePeriodBasis` 기준 문단) + 입력 안내 textarea 플레이스홀더 | 달력 상단 `오늘 목표 10,000보 달성률` **원형/막대 링** + 히트맵 칸 색상 대비 강화, 기준 설명(`exercisePeriodBasis`)은 상단 **칩 1개(`올해 기준`) + `ⓘ` 접기** | **기존 그림 재사용** (나은 프로필) + 3차 **새 치비(도연, 빈 상태·만보 달성)** | 쉬움 | 없음 |
| **독서·서재** | `index.html` `#reading`, `hani-main.js` `renderReading()`, `activityTrendHtml('reading')` | `readingActivityTrend`: 차트+연간 도넛 링+민지 반응+`<details>` 4문단(잘 접혀 있으나 상단 summary 4 KPI+목표 카드 2개+표지 카드 겹침) | `연간/이번 달 목표` 카드에 `activity-goal-ring` 과 **동일한 SVG 진행 링** 적용(글자 비율 줄이기), 반응 말풍선 폭 정돈 | **기존 그림 재사용** (`chibi-sheet-v2` `yoonseul-bookmark`, 민지 아바타) | 쉬움 | 없음 |
| **공부 (학습 보드·오답노트·모의고사)** | `index.html` `#study`, `hani-study-v02984.js` `injectStudyShell()`, `renderProjectList()`, `renderMain()`, `renderWrongTab()`, `renderHistory()`, `openExam()` | `#studyMainPanel` Learning Board 안에 `.note` 박스가 2단(뉴스 비율 안내 2줄 + 생성 여부 안내 2줄) 적층; 오답노트 `renderWrongTab()` 상단 설명 `.note` + 메타 4종 + 버튼 5개 나열 | 2단 `.note` 박스를 **1줄 상태 칩(`뉴스 1/4` · `자동출제일`/`대기`) + `ⓘ` 접기**로 축소; 프로젝트 카드 진도 바(`study-progress-line`) 굵기·퍼센트 숫자 강화; 오답노트는 `내 답(빨강 칩)` vs `정답(초록 칩)` 2열 카드 대비 강화 | **기존 그림 재사용** (`chibi-sheet-v2` `hina-cheer`, `hina-review`) + 3차 **새 치비(도연, 시험 응원 등)** | 보통 | 없음 |
| **대학교 관리** | `index.html` `#university`, `hani-main.js` `renderCampus()`, `renderCampusAssignments()`, `renderCampusGrades()`, `renderCampusCurriculum()` | `학사 일정` 위 `.campus-school-note` 2줄 + `학점·성적` 위 `.campus-school-note` 2줄 + 과제 14일 리스트 + 15주 아코디언 내 교시 힌트 텍스트 | 두 `.campus-school-note` 설명 박스 → 제목 옆 **`ⓘ` 안내 아이콘 토글**; 과목 카드(`campus-course-card`)에 **15주차 미니 도트 트랙(완료/미완료 15칸)** 삽입; 성적 요약 KPI 5칸에 GPA 게이지 바 추가 | 아이콘·CSS만 + 3차 **새 치비(도연, 빈 학기 상태)** | 보통 | 없음 |
| **자격증** | `index.html` `#certificate`, `hani-main.js` `renderCertificates()` | 등록 폼(9개 필드) + 현황 카드(`자격증명`, 기관·등급·시험일 줄글, `D-N` pill, 상태 배지, 결과 텍스트) | 현황 카드에 **D-day SVG 진행 링** + 상태 아이콘 배지(합격🏆/예정⏳/대기📝) 적용, 등록 폼은 `독서/시청`과 같은 접힘(`<details class="phase1-collapsible-form">`) 통일로 첫 화면 목록 가시성 확보 | 아이콘·CSS만 + **기존 그림 재사용** (`hina` 배너) | 쉬움 | 없음 |

### E. 라이프 · 스포츠 · 일기

| 화면 | 위치 (파일 · 함수/클래스/선택자) | 현재 글자 (관측 근거) | 제안 모양 | 필요 그림 | 난이도 | 데이터·계산 변경 |
|---|---|---|---|---|---|---|
| **Wish-list** | `index.html` `#wishlist`, `hani-main.js` `renderWishlist()`, `resetWishlistQuickAdd()` | 상단 4 KPI + 필터 + 카드(배지 4개+제목+메타+설명+`<details>상세 보기</details>`) + 하단 `하루와 나눈 대화` 가이드 박스 2줄 | 카드 상단 **배지 4개를 최대 2개(유형+상태) + 우선순위 컬러 바**로 단순화; 하단 `대화 가이드` 카드는 아바타+1줄 말풍선+`유나에게` 바로가기 버튼 | **기존 그림 재사용** (하루/유나 아바타) | 쉬움 | 없음 |
| **여행 (아카이브 · 맛집&명소 · 갈 여행)** | `index.html` `#travel`, `hani-main.js` `renderTravel()`, `renderTravelArchive()`, `renderTravelDetailLists()` | KPI 4개 + 여행 카드(설명+칩 4개+버튼 2개); 맛집&명소는 행마다 텍스트 5블록; Wish 탭에 `section-intro` 설명 줄 | 여행 카드에 기간·장소 수·평점 ★만 큰 아이콘 배지로 강조; Wish 안내 문장 `ⓘ` 또는 툴팁화; 일정 없을 때 기존 수연 치비 유지 | **기존 그림 재사용** (`chibi-sheet-v2` `sooyeon-map`, 업종 이모지) | 쉬움 | 없음 |
| **시청 아카이브** | `index.html` `#movie`, `hani-main.js` `renderMovies()`, `activityTrendHtml('movie')` | `movieActivityTrend`(차트+도넛 링+4문단 `ⓘ`) + 작품 카드(포스터 없으면 🎬 placeholder+유형+화수+별점+감상) | 작품 카드의 `S01 · EP01~` 진행률 막대 바 시각화 + 감상문 2줄 말줄임, 통계 4칸에 별점 분포 미니 바 추가 | **기존 그림 재사용** (`chibi-sheet-v3` `haru-popcorn`, 민지 아바타) | 쉬움 | 없음 |
| **스포츠 (`#game`)** | `index.html` `#game`, `hani-main.js` `sportsApplyCacheRow` 및 스포츠 탭 영역 *(상세 렌더 본문 미열람 → **추측**)* | *(추측)* 팀별(MLB/KBO/해외축구/LCK) 최근 경기·순위·캐시 시각 등 텍스트 카드·표 형태일 가능성 높음 | *(추측)* 승/무/패 컬러 도트 스트립(`W·W·L·D`), 경기 스코어보드 숫자 확대, 캐시 기준 안내 칩+`ⓘ` 접기, 기존 `assets/sports/*` 팀 엠블럼 강조 | **기존 그림 재사용** (`assets/sports/*` 엠블럼 — codemap 기준 존재 확인) | 보통 | 없음 |
| **일기** | `index.html` `#diary`, `hani-main.js` `renderDiary()`, `diaryCard()` | 기분 이모지+날짜/수정 여부+제목+긴 본문 미리보기 | **기분 이모지 배지 크게 + 390px에서 날짜/제목 1줄 + 본문 2줄 클램프**; 상단에 이달의 기분 분포 미니 도트 바(표시 전용) | **기존 그림 재사용** (`chibi-sheet-v3` `yoonseul-notebook`) | 쉬움 | 없음 |

### F. 업무 · 시스템 · 설정 · 공통 UI

| 화면 | 위치 (파일 · 함수/클래스/선택자) | 현재 글자 (관측 근거) | 제안 모양 | 필요 그림 | 난이도 | 데이터·계산 변경 |
|---|---|---|---|---|---|---|
| **할 일 (`#tasks`)** | `index.html` `#tasks`, `hani-main.js` `renderTaskCalendarHub()`, `renderTasks()` | `Google Calendar Sync` 카드에 설명 2줄+아이콘+안내 문단+KPI 3개(`대상/완료/재동기화`) 세로 적층; 할 일 목록 부제 | Sync 카드를 **1줄 상태 배지(`연결됨`/`미연결`) + 3개 숫자 칩 + `ⓘ` Sync 조건 접기**로 50% 압축; 할 일 항목에 `D-day` 칩 강조 | 아이콘·CSS만 | 쉬움 | 없음 |
| **캘린더 (`#calendar`)** | `index.html` `#calendar`, `hani-main.js` `renderCalendar()` | iframe + 미연결 시 `.placeholder` 안내 문장 1줄 | 미연결 안내에 큰 캘린더 일러스트 아이콘/CSS 카드 + `설정 열기` 원클릭 버튼 배치 | 아이콘·CSS만 (CSS 빈 상태 카드) | 쉬움 | 없음 |
| **업무 보조 (`#work`)** | `index.html` `#work`, `hani-stability-polish-v02972.js`, `hani-context-remote-v1.js` *(현재 DOM 세부 미열람 → **추측**)* | *(추측)* 빠른 메모 카드 및 외부 업무 링크 위주 | *(추측)* 바로가기 아이콘 타일화 + 메모 1장 카드 정돈 | 아이콘·CSS만 | 쉬움 | 없음 |
| **Drive (`#drive`)** | `index.html` `#drive`, `hani-main.js` `googleDriveRender()` (`[data-gdrive-*]`) | 연결 상태 문장 + 브레드크럼 + notice 문장(`수정일은 한국 시간(KST)입니다.` 등) + 파일 행 | 연결 배너를 **상태 점 칩 1줄 + `ⓘ` 시간/권한 접기**로 단순화; 파일 행은 아이콘(`📁📊📕`)+파일명+크기·시간 칩 유지 | 아이콘·CSS만 | 쉬움 | 없음 |
| **AI 업무 현황 (`#aiWork`)** | `index.html` `#aiWork`, `hani-main.js` `renderTeam()`, `renderTeamProfile()`, `renderAiTeamStatusSummary()` | `#aiTeamStatusSummary` 날짜 기준 문장 + 개발팀 카드 + `담당자 상세` 4박스 불릿 + 하단 긴 운영 안내 note | 팀 카드 `now[0]` + 날짜 칩으로 단축(`· 업무 내용은 YYYY-MM-DD 기준` 반복 제거 → 상단 칩 1회만 표시); 하단 note `ⓘ` 접기 | **기존 그림 재사용** (개발팀 5인 프로필) | 쉬움 | 없음 |
| **개발센터 (`#dev`)** | `index.html` `#dev`, `hani-development-history-v1.js` `mountDev()`, `row()` | KPI 3칸 + 필터 + 히스토리 행; **코드 48행에 `<details class="activity-trend-info">`가 이중 중첩**되어 있고 SHA `<code>` 노출 | 이중 `<details>` 중첩 1개로 정규화 + `status` 컬러 도트+버전 칩 중심 스캔뷰, SHA 코드는 우측 소형 모노 칩 처리 | 아이콘·CSS만 | 쉬움 | 없음 |
| **Gemini 개발 보고서 (`#geminiReports`)** | `index.html` `#geminiReports`, `hani-main.js` `HaniGeminiReports` (`renderList()`, `openReport()`) | 좌측 목록+우측 장문 마크다운 원문(`왜 바꿨나요`, `체감 변화` 표, `내부 변경` 표, `안전에 영향`, `아직 남은 것` 표, `알아둘 점`) | 상단에 **요약 스냅샷 스트립(버전·배포일·체감 표만 우선)**, 상세 `내부적으로 무엇이/안전에 영향` 섹션은 **접힘 아코디언**화해 스크롤 50% 단축 | 아이콘·CSS만 | 보통 | 없음 |
| **배포센터 (`#deployment`)** | `index.html` `#deployment`, `hani-main.js` `deployCenterRender()`, `deployExecutiveRender()`, `hani-style-07.css` | 대표 status 카드 + 5 KPI(`deployStatusGrid`) + Inbox 요약 + HINA 체크리스트 + 5단계 Progress + 고급 아코디언 내 긴 설명 `<p>` 다수 | 상단을 **신호등 카드(🟢/🟡/🔴 큰 상태 + `대표 승인 대기` 버튼 1개) + 5단계 원형 스텝퍼**만 첫 화면에 남기고 세부 5개 KPI·기술 결과는 `기술 상세 ▾` 내부로 통일 | 아이콘·CSS만 + 3차 **새 치비(도연, 히나 Gate 통과/보류 스탬프)** | 보통 | 없음 |
| **AI 주간 예산 (`#aiBudget`)** | `index.html` `#aiBudget`, `hani-ai-budget.js` (`render()`, `claudeUsage()`, `geminiUsage()`, `antigravityHint()`) | 3개 카드(`Claude`/`Gemini`/`Antigravity`) 각각에 모델별 사용량·주간 한도·리셋 시각·추정치 설명 문장이 여러 줄 나열 | 각 도구 카드 상단에 **사용량 진행 바(`usage%`) + 리셋 카운트다운 칩(`D-N / H시간 후`)** 배치, 추정치·계산 한계 설명은 **`ⓘ` 접기** | **기존 그림 재사용** (`./assets/ai-budget/*.png` — codemap/요약 확인) | 쉬움 | 없음 |
| **테마 스튜디오 (`#aura`)** | `index.html` `#aura`, `hani-main.js` `syncSeasonCollection()`, `syncThemeCollections()` | 캠페인 포스터 2장 + 조합 상태 줄 + Finish 라디오 5종 + Season 4종 + 분기 컬렉션 카드(출시일/상태/팔레트) | 포스터 2장 아래 Finish 스와치와 Season 카드를 **미니 프리뷰 스와치 격자**로 정리, 상태 문구 중복(`#auraCurrentCombination` vs `#seasonCollectionStatus`) 1곳으로 축소 | **기존 그림 재사용** (`hani-galaxy-characters-v2.png`, `seasonal-collection/*.webp`) | 쉬움 | 없음 |
| **설정·데이터 (`#settings` & `#policy`)** | `index.html:1166-1374`, `hani-main.js` `renderCloudPanel()`, `renderStoragePanel()`, `renderGoalRegistry()`, `renderAgentPolicyRegistry()`, `hani-goal-progress.js` | ①~⑥ 6개 그룹 내 장문 `<p class="sub">` 다수(`storage-warning`, Cloud 복구 설명, 표지 분리 B/C단계 설명, Data Hub 안내, 목표 이력 `<p>` 줄줄 나열); `policy` 4박스 안내 + 규칙 리스트 텍스트 밀집 | ①~⑥ 그룹마다 **상단 상태 요약 칩 1줄 + `ⓘ` 안내 접기** 적용; `목표 변경 이력` `<p>` 줄줄 → **표(`지표|기간|목표값|적용일|상태|삭제`)**; `goalProgressGrid` 카드에 **달성률 막대/링** 추가; `policy` 4박스→상단 아이콘 칩 4개 | 아이콘·CSS만 | 보통 | 없음 |
| **공통 — 상단 바 · 헬퍼봇 · 리모트 · 로그인** | `index.html` (`header.top.ui26-top`, `#loginGate`), `hani-style-08.css`, `hani-ui-v02992.js` (`HaniHelperBot`, `HaniFunPreview`), `hani-context-remote-v1.js`, `hani-main.js` (`haniWorkShow`) | 상단 `storage-strip` 4구간 텍스트 연결; 헬퍼봇 말풍선 내 인사/안내 문단 여러 줄; Context Remote 카드 내 텍스트 3줄+버튼 4종; 로그인 화면 설명 *(일부 **추측**)* | 상단 `storage-strip`은 **저장 도트+날짜 칩**만(데스크탑 3번째 span 축약); 헬퍼봇 기본 화면은 **한마디 1줄 + 아이콘 버튼 4개**로 가볍게; Context Remote는 1줄 인용 클램프 | **기존 그림 재사용** (`chibi-launch-v1-day/night.webp`, `context-remote/*.jpg`, `sprites-v3/*`) | 쉬움 | 없음 |

---

## 2. 공통 부품 제안 (7종)

> 기존 CSS 토큰(`--panel`, `--panel2`, `--line`, `--text`, `--muted`, `--control-accent`, `--surface-*`, `--border-strong`) 위에서 동작하며, 다크 피니시(`:root:is([data-finish="midnight-black"],[data-finish="titanium-graphite"])`)와 390px 화면을 기본 지원합니다. **새 `localStorage` 키는 만들지 않습니다.**

1. **상태 칩 (`ds-chip`)**
   - **역할**: 현재 분산된 `.pill`, `.study-status`, `.agent-status`, `.ic-review-chip`, `.news-sentiment`, `.watchlist-status`의 여백·글자크기(`11px~12px`, `min-height: 24px`)·모서리(`999px`)를 4가지 톤(`neutral`, `ok/mint`, `warn/amber`, `bad/rose`, `accent`)으로 통합.
   - **효과**: `"연결됨 · revision 12 · ..."` 같은 긴 문장을 `[🟢 연결됨] [r12] [11/16 19:59]` 처럼 스캔 가능한 칩으로 분해.
2. **큰 숫자 카드 (`ds-kpi-hero`)**
   - **구성**: ① 라벨 + 우측 `ⓘ` 아이콘(선택) ② **큰 숫자(1줄, `clamp(24px, 3vw, 34px)`, `tabular-nums`)** ③ 아래 **상태/비교 칩 1~2개**.
   - **적용처**: 투자 실시간 평가(예시 2), 자산 요약, AI 주간 예산, 목표 진행 카드(`hani-goal-progress`), 월말 점검.
3. **진행 링 / 막대 (`ds-ring` & `ds-meter`)**
   - **설계**: `hani-main.js:4513`에서 이미 쓰는 SVG 원형 링(`.activity-goal-ring`, `pathLength="100"`, `stroke-dasharray`)을 공통화(`44px`/`56px`, 색상은 `var(--ds-tone, currentColor)`). 수평 진행 바는 목표 지점 마커(`●`)가 있는 트랙(예: 체중 여정, JISPI 지출 구간) 지원.
   - **적용처**: 홈 자격증 D-day 링(예시 1), 독서/시청 연간 목표, 공부 진도, 대학 15주 도트 트랙, 다이어트 여정.
4. **차이 화살표 칩 (`ds-delta-chip`)**
   - **규칙**: `▲ +값` / `▼ -값` / `– 동일` / `NEW 새 항목`.
   - **의미 색상 분리**: 자산·정답률·걸음수는 `상승=빨강/초록(기존 invest-up 규칙 준수)`, 지출·체중은 `하락=긍정` 의미를 데이터 속성(`data-polarity="up-good" | "down-good"`)으로 구분해 혼동 방지.
   - **적용처**: 가계부 고정비 비교표(예시 3), Life Ticker, 월간 보고 증감, 투자 평가.
5. **`ⓘ` 설명 접기 (`ds-info-fold`)**
   - **설계**: `<details class="ds-info-fold"><summary aria-label="기준 설명">ⓘ <span>기준</span></summary><div>...</div></details>` — `hani-main.js:4514` `.activity-trend-info` 스타일을 OS 전역 공용 클래스로 승격.
   - **원칙**: 모든 화면의 산출 기간, 예외 조건, 면책 안내, 추정치 설명은 **문장 자체를 삭제하지 않고** `ds-info-fold` 안으로 이동(정보 보존 + 화면 다이어트 동시 달성).
6. **빈 상태 치비 스티커 (`ds-empty-chibi`)**
   - **설계**: 기존 `.hani-chibi-note` (`hani-main.js:3649-3662`)와 `.empty` 박스를 결합한 **Persistent Slot** 형태 (`치비 72px/56px + 짧은 1줄 말풍선 + 주 행동 버튼 1개`).
   - **적용처**: 투자 미확인, 가계부 빈 달, 독서/시청/일기/여행/자격증/오답 빈 상태, 월간 보고 대기.
7. **아이콘 세트 (`ds-icon`)**
   - **전략**: 외부 아이콘 폰트·CDN을 추가하지 않고, `index.html` 사이드바 24px `stroke="currentColor"` SVG 라인 아이콘과 `hani-main.js:2987` `investmentLogoIconSvg`, `hani-ilbo.js` 이모지 규격(`16px~20px`)을 조합한 **소형 인라인 SVG 12종**(`ⓘ` 정보, `🕒` 시세시각, `⚠️` 주의, `📅` D-day, `✓` 완료, `▲▼` 변동, `🏦` 계좌, `🧾` 영수증, `🎯` 목표, `🛡️` 보호, `📈` 추이, `📎` 원본) 정의. `currentColor` 기반이므로 다크/라이트 피니시 6종에 자동 대응.

### 다크 피니시 & 390px 모바일 공통 가이드
- **다크 피니시 (`midnight-black`, `titanium-graphite`)**: 배경/테두리에 하드코딩 `#fff`·`#f7f8fb` 대신 `var(--surface-panel)`, `var(--surface-raised)`, `var(--surface-soft)`, `var(--border-strong)`, `color-mix()` 사용(기존 `hani-design-system.css` 패턴 준수).
- **390px 모바일**: 칩 그룹은 `flex-wrap: wrap` + `gap: 6px`; 비교표는 390px에서 `grid-template-columns` 기반 2~3열 카드형/압축표로 전환(`white-space: normal; overflow-wrap: anywhere`); 터치 대상 `min-height: 44px`; `prefers-reduced-motion`에서 링 애니메이션 비활성화.

---

## 3. 묶음 순서 & 도연 그림 목록

### 1차 묶음: 효과 큰 Top 10 (CSS + 기존 글자 정리 + 기존 그림만 사용)

| 순위 | 대상 | 핵심 작업 (표시 전용) | 필요 자산 | 기대 효과 |
|---:|---|---|---|---|
| **1** | **홈 — 자격증 D-day 카드** *(예시 1)* | `renderHaniCareCards()` (`[data-care-certificate]`)에 SVG 30일 카운트다운 링 + 큰 `D-N` 배지 + `hsj-p-hina-cheer` 스티커 적용 | 기존 `chibi-sheet-v2.webp` + CSS | 예시 1 즉시 해결, 홈 상단 시각 집중도 급상승 |
| **2** | **투자 — 실시간 평가 요약** *(예시 2)* | `HaniPortfolioDisplay.describe()` & `#portfolioLivePreview` 출력을 큰 숫자 + 시세/미평가 칩 + `ds-info-fold(ⓘ)` 로 재배치 | 아이콘·CSS만 | 예시 2 즉시 해결, 투자 첫 화면 글자 60% 감소 |
| **3** | **가계부 — 지난달과 달라진 고정비** *(예시 3)* | `renderLedgerPractical()` 세로 아티클을 **4열 비교표(`항목|지난달|이번달|차이`)** + `새 항목`/`▲▼` 칩 + 기준 `ⓘ` 접기로 전환 | 아이콘·CSS만 | 예시 3 즉시 해결, 변동 항목 한눈 비교 |
| **4** | **뉴스룸 — 이번 주 시장 4컷 지난 호** *(예시 4)* | `hani-newsroom-4cut.js` `.newsroom-4cut-past` 버튼에 `assets/newsroom-4cut/${past.image}.webp` 썸네일 카드 스트립 적용 | 기존 `assets/newsroom-4cut/*.webp` | 예시 4 즉시 해결, 4컷 아카이브 탐색성 극대화 |
| **5** | **홈 — 상단 Data Hub 안내 4줄 축소** | `#dataHubPeriod`, `#dataHubStatus`, `#dataHubPeriodHelp`, `#dataHubLatestRecord`, `#lifeMarketBasis` 를 칩 1줄 + `ⓘ` 접기로 통합 | 아이콘·CSS만 | 홈 진입 시 첫 스크린에 지표 6개가 곧바로 노출 |
| **6** | **미룬 일 보드 (`#procrastination`)** | 상단 `.pb-note` `ⓘ` 접기 + 각 카드에 0~4단계 **삐짐 게이지 바** + 기존 `sidebarAgentImages` 썸네일 배치 | 기존 프로필 썸네일 + CSS | 장문 하단 노트 제거, 삐짐 단계 직관화 |
| **7** | **할 일(Calendar Sync) · 설정/Cloud 안내 접기** | `#taskCalendarHub` 설명과 `#settings` 각 그룹 상단 `<p class="sub">`·`#cloudRestoreGuide`·`#mediaSeparationStats`를 칩+`ⓘ` 접기로 전환 | 아이콘·CSS만 | 설정·할 일 화면 스크롤 대폭 축소 |
| **8** | **AI 주간 예산 (`#aiBudget`)** | 3개 카드 수치에 사용률 진행 바 + 리셋 카운트다운 칩 배치, 긴 추정/계산 설명 `ⓘ` 접기 | 기존 `assets/ai-budget/*.png` + CSS | 토큰 현황 3초 파악 가능 |
| **9** | **다이어트 여정·페이스 & 운동 기준 접기** | `weightJourneyMarkup()` 목표 여정 바(시작→현재→목표) + `dietPaceMarkup()`·`exercisePeriodBasis` 안내문 `ⓘ` 접기 | 아이콘·CSS만 | 체중 진행률 직관화, 불필요 주의 문구 수납 |
| **10** | **개발센터 중복 `<details>` 수정 & 뉴스룸 안내 접기** | `hani-development-history-v1.js:48` 이중 `<details>` 정규화 + `#newsroom` 상단 `.newsroom-v03-note`·`.investment-news-cost-note` `ⓘ` 접기 | 아이콘·CSS만 | 실제 마크업 버그 정리 + 뉴스 기사 가독성 향상 |

### 2차 묶음: 표·차트·공통 부품 확장 리팩토링 (기존 자산 활용)
1. **목표 진행 & 이력 표 전환**: `hani-goal-progress.js` 목표 카드마다 원형/막대 진행률 + `renderGoalRegistry()` 이력 `<p>` 목록을 표로 변환.
2. **자산 구성 100% 누적 막대 & 소비리뷰 1줄 헤더화**: `#assetComposition` 상단 누적 비율 바 + `.archive-disclaimer` `ⓘ` 접기; `renderSpendReviews()` 1줄 요약 + `renderLedger()` JISPI 온도계 게이지.
3. **공부 보드 & 오답노트 경량화**: `hani-study-v02984.js` `.note` 박스 2개→칩+`ⓘ` 접기, 오답 `내 답/정답` 2단 카드 대비 강화, 대학교 15주차 도트 트랙 + 자격증 폼 접힘 통일.
4. **오피스 & 보고서 정보 계층화**: `agentReview` 가드레일·Context·Policy 설명 `ⓘ` 접기, `monthlyReport` 분기 10씬 네비게이터(또는 도트 스위치), `deployment` 상단 신호등 카드 강조, `geminiReports` 요약 표 우선.
5. **일기/위시/취향 보드 콤팩트화**: 일기 기분 분포 바, 위시 배지 2개 상한 정리, `characterArchive` 하단 메모 기본 접힘, 스포츠(`#game`) 승패 도트(상세 확인 후 반영).

### 3차 묶음: 새 치비·그림 제작 요청 (도연 그림 목록)

> **패키징 제안**: 배포 패키지 파일 수 제한(128파일 계약)과 로딩 효율을 위해 기존 `chibi-sheet-v1/v2/v3.webp` 처럼 **투명 배경 PNG 원본 제작 → 1024×1024 (`2×2` 4컷, 컷당 512px) `.webp` 시트 1~2장**으로 묶어 등록하는 방식을 권장합니다.

#### 도연 그림 목록 (신규 치비·스티커 발주 명세)

| # | 파일/시트 슬롯 | 캐릭터 | 포즈 · 표정 · 소품 | 적용 화면 / 위치 | 비고 |
|---:|---|---|---|---|---|
| **D-1** | `chibi-sheet-v4` (1/4) | **히나 (Hina)** | 책/플래시카드 안고 **반짝이는 눈으로 파이팅(응원) 포즈**, 연필 또는 D-day 부적 소품 | 홈 `자격증 시험이 다가와요` 카드 *(예시 1)*, `#certificate`, `#study` 학습 독려 배지 | 1차에서는 `v2` `hina-cheer` 임시 재사용 후 교체 |
| **D-2** | `chibi-sheet-v4` (2/4) | **나은 (Naeun)** | **체중계 옆에서 물병 들고 스트레칭/엄지척** 하는 상쾌한 포즈 (다이어트·운동 빈 상태/기록 응원) | `#diet` 빈/여정 카드, `#exercise` 만보 달성·빈 상태 | 현재 `chibi-sheet-v1~3`에 나은 전신 치비 부재 |
| **D-3** | `chibi-sheet-v4` (3/4) | **수아 (Sua)** | **클립보드와 체크리스트를 들고 반듯하게 체크✓** 하는 실무 비서 포즈 | `#tasks` 완료 상태/Sync 카드, `#calendar` 미연결 빈 상태 | 현재 `chibi-sheet-v1~3`에 수아 치비 부재 |
| **D-4** | `chibi-sheet-v4` (4/4) | **유나 (Yuna)** | **큼직한 영수증·사진 뭉치를 양팔로 안고 "맡겨주세요!" 🫡** 경례하는 막내 포즈 | `#intake` 빈 Preview 상태, `#investmentIntake` 상단 📸 대체 | 기존 `📸` 이모지 박스 교체 |
| **D-5** | `chibi-sheet-v5` (1/4) | **다온 (Daon)** | **작은 방패/돋보기 들고 숫자를 조심스레 살피는** 신중한 표정 | `#investment` 미평가/리스크 안내, `#asset` 현금·평가 주의 | 현재 다온은 스탠딩 v3 흉상만 있음 |
| **D-6** | `chibi-sheet-v5` (2/4) | **하루 (Haru)** | **쇼핑백/선물상자 옆에서 가격표를 안경 너머로 재보는** 귀엽고 재치있는 포즈 | `#wishlist` 빈 상태/대화 가이드, `#ledger` 소비 리뷰 대기 카드 | 현재 `v3`에 `haru-popcorn`만 존재 |
| **D-7** | `chibi-sheet-v5` (3/4) | **히나 (Hina) · 검수 스탬프** | **합격/PASS 도장을 손에 든 진지하고 꼼꼼한** QA 표정 | `#deployment` HINA Gate PASS/BLOCKED 배너, `#agentReview` Verify 배지 | 기존 `hina-review`는 오답 빨간펜 컨셉이라 구분 필요 |
| **D-8** | `chibi-sheet-v5` (4/4) | **나은 · 지은 · 하니** 중 1종 *(선택)* | **미룬 일 보드 전용 "삐짐/웅크림" 표정 스탬프** (볼 부풀리고 등 돌린 미니 치비) | `#procrastination` 2~4단계(`삐짐`/`뒤돌아 흥!`/`구석에서 웅크림`) | 우선 도연 부담을 줄이려면 D-1~D-6 6컷 먼저 우선 발주 권장 |

---

## 4. 구현 시 공통 확인·주의사항 (다음 단계 핸드오프)

1. **절대 건드리지 않는 것**:
   - `hani_os_life_v23` 키 이름·스키마·read/write 로직, `VERSION = "2.9.15-safe-baseline-bootstrap"`.
   - `hani-asset-market-view.js` 시세/수량/추정치 계산, `hani-main.js` 가계부 `ledgerFixedChanges`/`ledgerCalc`, Cloud/Drive 백업·동기화 흐름.
   - `localStorage` 신규 키 생성 금지 (접힘 상태는 기본 `<details>` DOM 상태만 사용).
2. **추측 표시 항목 (구현 착수 전 5분 재확인 필요)**:
   - `#game` (스포츠) 내부 카드/테이블 렌더러 HTML/클래스 상세 (`hani-main.js` 내 `sports*` 렌더 블록).
   - `#work` 섹션 내부 마크업 (`index.html` 및 `hani-stability-polish-v02972.js` 리라우트 여부).
   - `#loginGate` 내부 문구 전체 (`index.html` 앞부분 라인).
3. **권장 QA 기준 (적용 시)**:
   - 5개 Signature Finish(특히 `midnight-black`, `titanium-graphite`, `pure-white`) 모두에서 글자·칩·SVG 링 명암비 4.5:1 이상 확인.
   - 390px 모바일 폭에서 가로 스크롤(`scrollWidth <= innerWidth`) 확인 및 버튼/summary `min-height: 44px` 유지.
   - 기존 기능 ID/선택자(`#dataHubStatus`, `[data-portfolio-summary]`, `#ledgerPractical`, `.newsroom-4cut-past`, `[data-care-certificate]` 등)를 유지한 채 표현 계층만 업데이트해 회귀 테스트와 `codemap.json` 호환성을 지킵니다.
