# 콘텐츠를 앱 배포와 떼어 내기 설계안

> **작성**: 세린 연구원  
> **승인 목표**: 성민 회장님 11/18 승인  
> **문서 성격**: 읽기 전용 설계안 (`AGENTS.md` 및 `.agy-task.md` 기준, 운영 코드·시험·워크플로우 미수정)  
> **선행 조사**: [SURVEY.md](../../artifacts/auto-update/SURVEY.md)

---

## 요약: 왜 지금 콘텐츠 하나 고치는데 앱 버전까지 올려야 하나?

현재 저장소에서는 하니일보 호수, 4컷 만화, 개발보고서, 히스토리, AI 업무현황, 라운지 게시판, 연속극·대사 같은 **읽기 전용 편집 콘텐츠**를 고치기만 해도 **앱 코드 배포(버전 증가 + One-Pass + HINA 게이트)** 를 거쳐야 한다. 실제 코드 기준 원인은 세 가지다.

1. **정적 `fetch("...")`가 JSON을 앱 런타임 묶음(closure) 안으로 끌어들이기 때문**  
   `scripts/hani-runtime-closure.mjs:47`은 JS 안의 리터럴 `fetch("...")`를 정규식(`/\bfetch\s*\(\s*["']([^"']+)["']/g`)으로 추적해 해당 JSON(`scripts/hani-runtime-closure.mjs:53-66`)까지 **앱 런타임 파일 173개**(`scripts/hani-release-299.test.mjs:89`) 안에 편입한다. 하나라도 바뀌면 `scripts/hani-one-pass-rules.mjs:27-56`이 `version_forward`(앱 표시 버전 `HANI_DISPLAY_VERSION` 증가)를 요구한다.
2. **빌드 시점에 콘텐츠를 JS 파일 안으로 구워 넣기 때문**  
   - 개발보고서(`docs/gemini-reports/*.md`)는 `scripts/hani-gemini-reports-build.mjs:51-74`를 거쳐 `hani-main.js:9009`의 `HaniGeminiReportCatalog` 리터럴로 직접 삽입된다.
   - 하니일보·4컷 헤드라인·라운지 게시판(`data/hani-ilbo/issues.json`, `assets/data/newsroom-4cut/issues.json`, `data/board-library/*.json`)은 `scripts/hani-board-library-build.mjs:80-96,147-162`를 거쳐 `hani-board-library.js`(`index.html:1863` 로드)로 구워진다.
   - 그 결과 글 한 편만 고쳐도 핵심 JS 파일 해시가 바뀌고, `hani-main.js` / `hani-board-library.js`를 고정해 둔 18개 버전 레이어 및 릴리스 시험이 연쇄 실패한다.
3. **CI와 배포 브리지가 `docs_only` 외에는 전부 `RUNTIME` 배포로 보기 때문**  
   - `.github/workflows/hani-dev-center-gate.yml:32-33,44-61`과 `scripts/hani-ci-scope.mjs:6-15`는 `AGENTS.md`, `dev-center/one-pass-release.md`, `docs/development-history/*.md`만 `docs_only`로 면제하고 나머지는 모두 `Build + One-Pass`를 강제한다.
   - 배포센터 서버(`supabase/functions/hani-deploy-bridge/index.ts:35,135-143,433,749,1344`) 역시 `hani/release-` 브랜치와 `assets/` 중심 허용 목록(`isAllowedReleasePath`), `VERSION_FORWARD`, `MAX_RELEASE_FILES = 200`(`index.ts:37`, `dev-center/one-pass-gate-contract.json:5`)만 허용한다.

이 설계안의 핵심 목표는 **"앱 코드(기능·데이터 저장) 배포"와 "콘텐츠(`content/`) 발행"을 완전히 분리**하여, 글·만화·소식이 올라올 때마다 앱 버전(`2.9.xxx`)을 올리거나 해시 고정 시험에 발목 잡히지 않도록 만드는 것이다.

---

## 1. 콘텐츠 목록 표

현재 저장소에서 실제로 읽히고 있거나 빌드·시험에 묶여 있는 주요 콘텐츠 목록은 다음과 같다.

| 콘텐츠 종류 | 지금 파일 경로 | 읽는 코드(함수 / 위치) | 그 파일을 고정한 시험 목록 (`파일:줄`) | 자주 바뀌는 정도 |
|---|---|---|---|---|
| **① 개발 히스토리 (릴리스 목록)** | `assets/data/hani-history-releases-v1.json` | `hani-organization-hub.js:90-97` (`loadHistoryReleases`)<br>`hani-development-history-v1.js:39-45` (`refreshCatalog`)<br>`hani-ui-v02992.js:1609` (`HaniHelperBot.news`)<br>`scripts/hani-dev-report-generate.mjs:41-57` | - `scripts/hani-release-299.test.mjs:20-39,55-63,82-100` (closure/바이트)<br>- `scripts/hani-release-298.test.mjs:20-39,53-60,78-89`<br>- `scripts/hani-release-297.test.mjs:18-37,51-60,81-90`<br>- `scripts/hani-release-296.test.mjs:17-39,54-64,87-96`<br>- `scripts/hani-release-295.test.mjs:15-38,48-59,76-89`<br>- `scripts/hani-release-294.test.mjs:17-49,61`<br>- `scripts/hani-release-version-layers.test.mjs:62-128,153-175` + `scripts/fixtures/release-version-layers.json:18-28,50-60,82-92`<br>- `scripts/hani-design-polish-2.test.mjs:25` (`7a91982` 바이트 고정)<br>- `scripts/hani-history-coverage.test.mjs:7-14`<br>- `scripts/hani-history-226.test.mjs:22-27,64-86,100` (98건·77/21건수·24자)<br>- `scripts/hani-helper-bot.test.mjs:16,93`, `scripts/hani-fun-chat-fortune.test.mjs:21` | **매우 잦음** (매 배포마다) |
| **② 개발보고서 (Gemini Reports)** | `docs/gemini-reports/*.md`<br>(빌드 결과: `hani-main.js:9009` `HaniGeminiReportCatalog` 내장) | `scripts/hani-gemini-reports-build.mjs:51-74` (빌드)<br>`hani-main.js:9008-9114` (`HaniGeminiReports`, `validateCatalog`) | - `scripts/hani-gemini-reports-build.test.mjs:13-100` (round-trip·18+편·`validateCatalog`)<br>- `hani-main.js` 바이트/해시를 고정하는 **모든 릴리스 시험**: `hani-release-299..294.test.mjs`, `hani-release-version-layers.test.mjs`, `hani-office-release-projection.test.mjs:17-24`, `hani-design-polish-2.test.mjs`, `hani-theme-thaw-source.test.mjs`, `hani-chibi-pack-1/2/3*.test.mjs`, `hani-save-guard.test.mjs`, `hani-helper-toggle.test.mjs` | **잦음** (배포/월간마다) |
| **③ AI 업무현황** | `assets/data/ai-team-status.json`<br>(미참조 중복: `data/ai-team-status.json`, `one-pass-release.md:63` 언급) | `hani-main.js:4977-4993` (`loadAiTeamStatus`)<br>`hani-main.js:4968-4973` (`loadAiTeamRelease`) | - `scripts/hani-release-299.test.mjs:88-94` (173개 closure 바이트 고정)<br>- `scripts/hani-release-298.test.mjs:84-89` (closure 바이트 고정)<br>- `hani-main.js:4985-4986` 런타임 스키마 검사(`productionVersion`, 7인 `now/recent/next`) | **매우 잦음** (수시/매 배포) |
| **④ 하니일보** | `data/hani-ilbo/issues.json`<br>`data/hani-ilbo/001.json`~`004.json`<br>`data/hani-ilbo/extra-m9.json`<br>`assets/hani-ilbo/*.webp` | `hani-ilbo.js:62-84,154-205` (`boot`, `render`, `parseManifest`, `parseIssue`)<br>`scripts/hani-board-library-build.mjs:80-93` (`hani-board-library.js` 생성) | - `scripts/hani-ilbo-213.test.mjs:15-16,38-54,103-105` (`001.json` 인터뷰 SHA-256 `c844548c...` 고정, 6문답·8캡션 등)<br>- `scripts/hani-ilbo-banner-215.test.mjs:21,40,44-47,65`<br>- `scripts/hani-history-226.test.mjs:25,82,86,133-135` (날짜별 발행 건수 0→1→2)<br>- `scripts/hani-board-library.test.mjs` (`--check`)<br>- `hani-board-library.js` closure 고정 (`hani-release-299.test.mjs:88-94`, `298.test.mjs:84-89`) | **정기 잦음** (매주 목요일 목표) |
| **⑤ 뉴스룸 4컷 만화** | `assets/data/newsroom-4cut/issues.json`<br>`assets/newsroom-4cut/*.webp` | `hani-newsroom-4cut.js:9-25,140` (`published`, `imageFile`, `enter`)<br>`scripts/hani-board-library-build.mjs:94-95` | - `scripts/hani-newsroom-4cut-230.test.mjs:18,59-64,71-90,133`<br>- `scripts/hani-newsroom-288-source.cjs:4-18` (`fixtures/newsroom-288-delta.json` SHA-256 델타 핀)<br>- `scripts/hani-board-library.test.mjs` (`--check`)<br>- `scripts/hani-release-299.test.mjs:88-94`, `298.test.mjs:84-89` (closure 바이트 고정) | **정기 잦음** (주간/마일스톤) |
| **⑥ 라운지·게시판** | `data/board-library/*.json` (`part-c.json` 등) → `hani-board-library.js`<br>`hani-board.js:1423-1454` (`fixedQueenResults`, `queenImages`, `loungeAds`) | `scripts/hani-board-library-build.mjs:147-162` (빌드)<br>`hani-board.js:1461-1472` (`loungeBannerItems` 등) | - `scripts/hani-board-library.test.mjs` (`--check` 드리프트 실패)<br>- `scripts/hani-join-ieum.test.mjs:77-82`<br>- `scripts/hani-release-299.test.mjs:88-94`, `298.test.mjs:84-89` (`hani-board-library.js`, `hani-board.js` closure 고정) | **보통~잦음** (월간/사내 소식) |
| **⑦ 미니 연속극** | `assets/data/office-drama-v1.json`<br>(초안: `docs/drafts/office-drama-week1..4.md`) | `hani-office-live.js:73-88,170-181` (`dramaDate`, `validDramaBank`, `createTapLines.load`) | - `scripts/hani-office-drama.test.mjs:13,49-68` (4주×5일×5줄=100줄 원문 대조, `weeks.length === 4` 고정)<br>- `scripts/hani-release-299.test.mjs:88-94`, `298.test.mjs:84-89` (closure 바이트 고정) | **보통** (새 시즌/에피소드) |
| **⑧ 오피스 대사·행동·홈·챗/포춘** | `assets/data/office-tap-lines-v1.json`<br>`assets/data/office-actions-221.json`<br>`hani-main.js:5276-5314` (`HOME_DIALOGUES`)<br>`hani-ui-v02992.js:1373-1416` (`CHAT_POOL`, `FORTUNE_LINES`)<br>`hani-office-live.js:391-435` (`staffChatLines`) | `hani-office-live.js:23-26,63-72,170-181`<br>`hani-main.js:5276-5314`<br>`hani-ui-v02992.js:1373-1416` | - `scripts/hani-office-tap-lines.test.mjs:30-52`, `scripts/hani-join-ieum.test.mjs:60,68-72`, `scripts/hani-seoyun-m9.test.mjs:61-71`<br>- `scripts/hani-office-actions-221.test.mjs:23-37` (정확히 120개 동작 고정)<br>- `scripts/hani-fun-chat-fortune.test.mjs:20,35-67` (30개·60개 정확한 건수 고정)<br>- `scripts/hani-helper-bot.test.mjs:15`<br>- `scripts/hani-release-299.test.mjs:88-94`, `298.test.mjs:84-89` | **보통~낮음** (신입/이벤트 시) |
| **⑨ 시즌 테마 컬렉션** | `assets/theme-collections/collections.json`<br>`assets/theme-collections/*.webp`<br>루트 `hani-theme-collections.json` | `hani-main.js:2225-2235` (`loadThemeCollections`) | - `scripts/hani-theme-thaw.test.mjs:9,34-76,97-98` (정확히 1개 `thaw-2027q1` 고정)<br>- `scripts/hani-theme-thaw-source.test.mjs:47-66` (루트 파일 일치, closure +3파일, `.webp`/JSON SHA-256 핀)<br>- `scripts/hani-release-299.test.mjs:88-94` | **낮음~보통** (계절마다) |
| **⑩ 책상 마스코트·기념일 등 준고정 설정** | `assets/data/desk-mascots-v1.json`<br>`hani-main.js:5414-5425` (`CHIBI_STAFF_BIRTHDAYS`)<br>`hani-character-archive-data.js`<br>`hani-relationship-seed.js` | `hani-desk-mascots.js:103,130`<br>`hani-main.js:5414-5425` | - `scripts/hani-desk-mascots.test.mjs:14-57` (정확히 19인, 좌표, 72×72 webp 헤더 고정)<br>- `scripts/hani-release-299.test.mjs:88-94`, `298.test.mjs:84-89` | **낮음** (인원/캐릭터 변경 시) |

> **참고**: `hani-release-299.test.mjs:88-94` 및 `hani-release-298.test.mjs:84-89`는 `resolveRuntimeClosure`로 추적된 173개 파일 전체를 git 릴리스 커밋 트리 바이트와 1:1 대조하므로, closure에 들어간 모든 JSON·JS는 사실상 **매 릴리스마다 해시 고정**되는 상태다.

---

## 2. 새 구조 제안

### 2-1. `content/` 폴더 트리 (종류별 `index.json` + 개별 글/에피소드 분리)

앱 실행 코드(`index.html`, `hani-*.js`, `hani-*.css`)와 완전히 분리된 **`content/` 최상위 디렉터리**를 둔다.  
각 콘텐츠는 **목록 manifest(`index.json`) + 개별 파일(`entries/*.json` 또는 `issues/*.json`)** 구조로 쪼개, 새 호/새 글이 늘어도 기존 글 파일을 건드리지 않게 한다.

```text
content/
  releases/
    index.json               # 개발 히스토리 목록 (기존 hani-history-releases-v1.json 이관)
  reports/
    index.json               # 개발보고서 목록 (제목·날짜·요약·파일경로 메타)
    2026-10-04-v2.9.164.json # 개별 보고서 본문 (hani-main.js 내장 해제)
  team-status/
    status.json              # AI 업무현황 단일 정본 (assets/data + data 이중화 제거)
  ilbo/
    index.json               # 하니일보 호수 목록
    issues/
      001.json ... 005.json  # 호별 본문 JSON
    media/
      004-comic.webp         # 호별 삽화/배너 (필요 시 assets/hani-ilbo 점진 통합)
  newsroom-4cut/
    index.json               # 4컷 이슈 목록
    media/
      001.webp ...           # 4컷 이미지
  board/
    index.json               # 게시판 카테고리·공지·광고 메타
    threads/
      part-a.json ...        # 게시판 스레드 데이터 (JS 빌드 제거)
  office-drama/
    index.json               # 연속극 시즌/주차 메타 (weeks % 4 고정 해제)
    seasons/
      s01.json ...
  office-lines/
    tap-lines.json           # 직원 탭 대사
    actions.json             # 오피스 행동 테이블
    home-dialogues.json      # 홈 대사 (HOME_DIALOGUES 분리)
    chat-fortune.json        # 챗/포춘 풀 (CHAT_POOL, FORTUNE_LINES 분리)
    staff-chats.json         # 직원 채팅 씬 (staffChatLines 분리)
  themes/
    index.json               # 시즌 테마 컬렉션 목록
    media/
      *.webp
  schemas/
    content-rules.json       # Content Schema Gate가 읽는 형식 규칙 선언 (코드 외부화, 추측: 스크립트 상수 병행 가능)
```

### 2-2. 왜 이 구조가 런타임 closure(`200` 파일 상한)에서 빠지는가?

- `scripts/hani-runtime-closure.mjs:47`과 `supabase/functions/hani-deploy-bridge/runtime-closure.ts`는 JS 코드 안의 **문자열 리터럴** `fetch("경로")`만 정적으로 긁어 모은다.
- 따라서 새 공용 로더 `haniContentFetch(subPath)`를 다음과 같이 1개만 두면(문자열 결합 + `CONTENT_BASE`), `collectReferences`가 `content/` 내부 JSON과 이미지를 앱 런타임 closure로 쓸어 담지 않는다.
  - 예: `const HANI_CONTENT_BASE = "./content/";` → `fetch(HANI_CONTENT_BASE + cleanPath, { cache: "no-store", credentials: "omit" })`
- 이미 `hani-ilbo.js:155`(`fetch(file)`)와 `hani-newsroom-4cut.js:24`(`assets/newsroom-4cut/${issue.image}.webp`)가 같은 원리로 개별 이슈 JSON과 `.webp` 이미지를 closure 밖으로 빼둔 선례가 있다(`scripts/hani-newsroom-4cut-230.test.mjs:133`에서 이를 명시적으로 검증 중).
- 결과적으로 `content/` 아래 글이나 이미지가 500개, 1,000개로 늘어나도 `dev-center/one-pass-gate-contract.json:5` 및 `supabase/functions/hani-deploy-bridge/index.ts:37`의 **`MAX_RELEASE_FILES = 200` 제한을 전혀 소모하지 않는다.**

### 2-3. 시험 방식 전환: 해시/건수 고정 → 형식 검사(Schema Validation) 전용

콘텐츠 시험은 **"어제 글과 1바이트도 같아야 한다"** 가 아니라 **"화면을 깨뜨리지 않는 올바른 형식인가"** 만 검사한다.

- **필수 검사 항목**:
  1. JSON 문법 유효성 (`JSON.parse` 성공) 및 UTF-8 인코딩.
  2. 필수 칸 존재 여부 (예: `id`, `title`, `date`, `version`/`number`, 본문 필드).
  3. 제목 길이 및 문자열 형식 제한 (예: 히스토리 `title` <= 24자 또는 UI 규격, 날짜 `YYYY-MM-DD` 실존 날짜).
  4. **참조 이미지 실존 및 용량 검사**: 본문이나 manifest가 가리키는 `.webp`/`.png` 파일이 실제로 `content/`(또는 전환 중 `assets/`) 안에 존재하는지, 1파일 용량 상한(예: 배너 <= 120KB `hani-ilbo-banner-215.test.mjs:45`, 4컷/삽화 <= 500KB `추측`)을 넘지 않는지.
  5. **공개 저장소 안전 스캔**: 금지어·API 키·비밀번호·개인 생활 데이터 원문 패턴 미포함 확인.
- **폐기할 고정 방식**: SHA-256 해시 고정(`hani-ilbo-213.test.mjs:48`, `hani-newsroom-288-source.cjs:4-18`), 정확한 총 건수 고정(`hani-history-226.test.mjs`의 98건, `hani-office-actions-221.test.mjs`의 120건, `hani-fun-chat-fortune.test.mjs`의 30/60건, `hani-theme-thaw.test.mjs`의 1건), 초안 Markdown과 100% 원문 일치 비교(`hani-office-drama.test.mjs:49-68`).

### 2-4. 부분 격리(Fault Isolation): 한 편이 틀려도 나머지는 살린다

어제 발생한 **`hani-history-releases-v1.json` 전체 멈춤 버그**의 직접 원인은 `hani-organization-hub.js:94`의 all-or-nothing 검사다.

```js
// 현행: hani-organization-hub.js:94-96
if(!Array.isArray(value?.entries)||!value.entries.every(r=>isNonEmptyString(r?.version)&&...&&[...r.title].length<=24))
  throw new Error('release metadata');
// → 단 1건(예: 27자 제목)만 규격을 넘어도 throw → historyReleasesFailed = true → 전체 목록 0건 표시!
```

새 공용 파서 `partitionValidContent(items, validateItem, label)`은 **항목 단위 격리**를 표준으로 삼는다.

1. 배열 각 원소 `item`에 대해 개별적으로 `validateItem(item)` 실행 (예외가 나도 `try/catch`로 잡음).
2. 통과한 원소는 정상 렌더링 목록(`validItems`)에 담고, 실패한 원소만 `quarantined` 목록으로 빼낸 뒤 `console.warn`에 어떤 `id`/인덱스가 어떤 사유로 제외됐는지 1줄 기록한다.
3. 정상 항목이 1건 이상 있으면 UI는 정상 동작하고, 기존 fallback(`hani-development-history-v1.js:4-37`의 baseline 등)과 결합해 화면이 통째로 백지화되거나 멈추는 일을 막는다.
4. 단, **PR 단계의 `Content Schema Gate`에서는 불량 항목이 1건이라도 있으면 머지 자체를 차단**한다. 즉 **"빌드/CI에서는 엄격하게 막고, 런타임 화면에서는 혹시 들어와도 1건만 격리해 나머지를 지킨다"** 는 이중 방어 구조다.

---

## 3. 배포 경로 (CI 게이트 · 버전 · 출시 계약 · 배포센터 · 캐시)

### 3-1. 현행 파일별 수정 지점 (`파일:줄`)

| 구분 | 현행 파일 및 위치 (`파일:줄`) | 현재 동작 (문제) | 변경 설계 |
|---|---|---|---|
| **CI 범위 분류** | `scripts/hani-ci-scope.mjs:6-15` | `docs_only`(`AGENTS.md`, `one-pass-release.md`, `docs/development-history/*.md`)와 `tooling`만 구분. 그 외는 전부 `RUNTIME` | **`content_only` 분류 추가**: 변경된 모든 파일이 `content/**` (및 승인된 `scripts/hani-content-*.test.mjs` 추가/수정만 허용할지 여부는 정책 결정, 기본은 `content/**`만 순수 허용)이고 `A`/`M` 범위이면 `content_only: true` 반환 |
| **GitHub Actions 워크플로우** | `.github/workflows/hani-dev-center-gate.yml:32-61` | `docs_only`가 아니면 무조건 `preqa` → `release-package` → `one-pass-release` 실행 | `scope.content_only == 'true'` 분기 신설: `Build + One-Pass`를 건너뛰고 **`node scripts/hani-content-gate.mjs`** 실행 (JSON 스키마 + 이미지 실존/용량 + 비밀정보 스캔 + 런타임 코드 미변경 확인) |
| **One-Pass 규칙 & 계약** | `scripts/hani-one-pass-rules.mjs:27-56`<br>`scripts/hani-one-pass-release.mjs:18`<br>`dev-center/one-pass-gate-contract.json:5,9-14` | closure 파일이 바뀌면 `version_forward` 필수; `allowed_paths`에 `content/` 없음; `max_files: 200` | `content/`는 **앱 릴리스 계약(`one-pass-gate-contract.json`) 바깥의 독립 트랙**으로 유지한다. 따라서 앱 버전(`HANI_DISPLAY_VERSION`, `index.html`)도 올리지 않고 `max_files: 200`도 침범하지 않는다 |
| **배포 프리플라이트 (유리)** | `scripts/hani-release-preqa.mjs:121-134` (`isAllowedPath`) | `hani-release-preqa.mjs`가 허용 경로 외 파일을 차단 | 코드 배포 시에는 기존 `isAllowedPath` 유지(오히려 `content/`를 코드 PR에 섞지 않도록 분리 유도 가능). 콘텐츠 전용 게이트는 비밀정보/금칙어 스캔 규칙만 재사용 |
| **배포센터 서버 (HINA)** | `supabase/functions/hani-deploy-bridge/index.ts:35,37,135-143,160-182,433,749,1344` | `RELEASE_PREFIX = "hani/release-"`, `isAllowedReleasePath`가 `assets/`만 허용, `VERSION_FORWARD` 강제, `changedRuntimeOnly` 검사 | **아래 3-2의 두 가지 운영 트랙 중 선택** |

### 3-2. 배포센터(`hani-deploy-bridge`)와의 관계 — 2가지 선택지

- **안 A · 완전 분리 트랙 (권장)**  
  - **앱 코드 배포**: 기존대로 `hani/release-*` 브랜치 → `One-Pass + HINA` → 배포센터(`hani-main.js:7558-7572` + `hani-deploy-bridge/index.ts:1280-1427`) → 성민 회장님 승인 후 `merge_release`.  
  - **콘텐츠 발행**: `hani/content-*` 브랜치 → GitHub Actions **`Content Schema Gate` PASS** → 성민 회장님이 **GitHub PR에서 직접 Review & Merge** (`main` 보호 규칙 + 필수 Status Check로 안전 보장).  
  - **장점**: `hani/release-*`와 Release Train이 콘텐츠 때문에 막히지 않고, 배포센터 Edge Function(`index.ts`)의 `GATE_CONTRACT_SHA256`(`index.ts:42`)을 자주 건드리지 않아도 된다.
- **안 B · 배포센터 안에서도 "콘텐츠 결재" 버튼으로 처리 (향후 확장 옵션)**  
  - `supabase/functions/hani-deploy-bridge/index.ts`에 `CONTENT_PREFIX = "hani/content-"`(`L35` 부근)를 추가하고, `inspectPendingRelease`(`L703-802`)·`merge_release`(`L1280-1427`)에서 `content/` 전용 PR일 때는 `VERSION_FORWARD`(`L433`)와 `changedRuntimeOnly`(`L749,1344`)를 면제(`N/A`)하되 **경로가 `^content\/`인지 + `Content Schema Gate` 통과 여부만 확인**해 머지하도록 확장한다. `hani-main.js:7565-7570`의 UI도 콘텐츠 PR 카드로 분기 표시한다.  
  - **판단**: 1단계~2단계까지는 **안 A**로 단순·안전하게 열고, 회장님이 앱 안에서 한 번에 머지하고 싶으시면 3단계 이후 **안 B**를 별도 승인받아 붙이는 편이 위험이 적다.

### 3-3. GitHub Pages 반영, 캐시, 그리고 Read-back 확인 방법

- **캐시 무력화 (`fetch` + Manifest 개정 번호)**:
  - 현재 `hani-organization-hub.js:93`과 `hani-main.js:4982`는 `{ cache: 'no-store' }`를 쓰고 있으나, `hani-ilbo.js:155`, `hani-newsroom-4cut.js:140`, `hani-office-live.js:173,177`, `hani-desk-mascots.js:130`에는 `cache: 'no-store'`가 빠져 있다.
  - 새 공용 로더는 ① `index.json` 등 목록 manifest를 **`{ cache: 'no-store' }`** 로 읽고, ② 개별 글/이미지는 manifest 각 항목의 `rev` 또는 `updatedAt`을 붙여 **`?v=${encodeURIComponent(entry.rev)}`** 로 요청한다.
  - GitHub Pages CDN은 자체 캐시 TTL(일반적으로 약 10분 안팎, **`추측`**)을 가지므로, `main` 머지 직후 즉시 반영 확인 시에는 CDN 갱신 대기 후 검증해야 한다.
- **콘텐츠 배포 완료 판정 (Read-back 체크리스트)**:
  - 코드 배포(`AGENTS.md §3`, `hani-main.js:7565-7570`)의 "최신 JS 실제 로딩 확인" 대신 콘텐츠 PR은 아래 3단계를 확인하면 완료로 본다.
    1. `main` PR 머지 커밋 SHA 확인.
    2. GitHub Pages 공개 URL(`.../content/<종류>/index.json`)을 원격 조회(`HTTP 200` + 신규 추가된 `id` 또는 `updatedAt` 일치 확인).
    3. 실제 브라우저 화면에서 해당 뷰(예: 하니일보 5호, 개발보고서 최신 편)가 열리고 새 항목이 렌더링되는지 확인.

---

## 4. 옮기는 순서 (3단계) · 시험 정리 · 되돌리기 · 회장님 승인 지점

### 사전 준비 (0단계 · 코드 PR 1회 · 회장님 승인 필요)

1. `scripts/hani-ci-scope.mjs` + `.github/workflows/hani-dev-center-gate.yml` + `scripts/hani-content-gate.mjs` 추가 (CI에 `content_only` 트랙 및 스키마·보안 게이트 개통).
2. 공용 `haniContentFetch` + 항목별 격리 파서(`partitionValidContent`) 1회 도입.

### 단계별 이관 계획

| 단계 | 대상 콘텐츠 | 핵심 작업 | 기존 시험 층 정리 방법 | 되돌리기(Rollback) 방법 |
|---|---|---|---|---|
| **1단계**<br>(단순 JSON + 내장 보고서 분리) | ① `assets/data/ai-team-status.json` (`data/ai-team-status.json` 중복 정리)<br>② `assets/data/hani-history-releases-v1.json`<br>③ `docs/gemini-reports/*.md` (`hani-main.js:9009` 내장 제거) | - `content/team-status/status.json`, `content/releases/index.json`, `content/reports/` 생성<br>- `hani-organization-hub.js:94` `.every()` → 항목별 격리로 교체<br>- `hani-main.js:9106` `HaniGeminiReportCatalog` 동기 읽기 → 비동기 `content/reports/index.json` + 개별 JSON fetch로 전환 (1MB 인라인 한도 압박 해소) | - `hani-history-226.test.mjs`, `hani-history-coverage.test.mjs`, `hani-gemini-reports-build.test.mjs`를 **형식 검사 + 불량 1건 격리 단위 테스트**로 대체<br>- 173개 closure에서 이 파일들이 빠지므로, **전환 Release 이후 신규 기준선**부터 `hani-release-*.test.mjs` / `release-version-layers.json` 생성 시 새 closure 기준으로 반영 (과거 294~299 커밋 불변 검증은 삭제하지 않고 기존 히스토리용으로 보존 또는 `scripts/fixtures/release-version-layers.json` 스키마 유지) | - **데이터/글 문제**: 해당 `content/` PR만 `Revert` (코드·버전 영향 없음)<br>- **로더 코드 문제**: 전환 초기에는 `hani-development-history-v1.js:4-37`의 baseline fallback 및 `assets/data/...` 1세대 백업 복사본을 읽기 fallback으로 남겨 두고, 문제 시 로더 코드 PR만 이전 릴리스로 롤백 |
| **2단계**<br>(정기 발행물 + 빌드 결합 해제) | ① `data/hani-ilbo/*` (특히 `hani-board-library-build.mjs:85-93` 분리)<br>② `data/board-library/*` & `hani-board.js:1447-1472` (`loungeAds` 등)<br>③ `office-drama-v1.json`, `office-tap-lines-v1.json`, `office-actions-221.json`, `collections.json`, `desk-mascots-v1.json` 및 JS 내장 대사(`HOME_DIALOGUES`, `CHAT_POOL`, `FORTUNE_LINES`, `staffChatLines`) | - `hani-board-library-build.mjs`가 일보·4컷·라운지를 `hani-board-library.js`에 구워 넣던 경로를 끊고, 런타임에 `content/ilbo/index.json`, `content/board/index.json`을 직접 fetch<br>- `hani-office-live.js:73-88`의 `weeks % 4` (`validDramaBank` 4주 고정)를 N주 확장 가능 구조로 변경<br>- `hani-theme-collections.json` vs `assets/theme-collections/collections.json` 이중 경로 단일화 | - `hani-ilbo-213.test.mjs:48` (SHA-256 핀), `hani-history-226.test.mjs:133-135` (날짜별 호수 고정), `hani-office-drama.test.mjs:49-68` (100줄 고정), `hani-office-actions-221.test.mjs` (120건 고정), `hani-fun-chat-fortune.test.mjs` (30/60건 고정), `hani-theme-thaw.test.mjs` (1건 고정), `hani-board-library.test.mjs` (`--check`) → **모두 형식 검사 + 로더 격리 테스트로 전환**<br>- 반대로 `hani-save-guard.test.mjs`, `hani-join-ieum.test.mjs` 중 UI/상태 보존 핵심 로직은 목업 JSON을 주입해 계속 검증 | - `hani-board-library.js` 빌드 연결 전 마지막 버전을 baseline으로 보존해 fetch 실패 시 정적 fallback 제공<br>- 새 호/에피소드 JSON 오류 시 `content/` 커밋만 즉시 되돌림 |
| **3단계**<br>(이미지 동반 콘텐츠) | ① `assets/data/newsroom-4cut/issues.json` + `assets/newsroom-4cut/*.webp`<br>② `assets/hani-ilbo/*.webp` & `assets/theme-collections/*.webp` | - `content/newsroom-4cut/index.json` + `media/*.webp` 이관 (기존 `assets/newsroom-4cut/` 경로는 과거 호 호환용으로 점진 이관 또는 경로 규칙 통합)<br>- `hani-board-library-build.mjs:94-95` 연결 완전 종료<br>- `Content Schema Gate`에 이미지 확장자(`webp` 권장)·용량·해상도·고아 파일 검사 활성화 | - `hani-newsroom-4cut-230.test.mjs`, `hani-newsroom-288-source.cjs`, `hani-ilbo-banner-215.test.mjs`, `hani-theme-thaw-source.test.mjs:47-66` (`.webp` SHA-256 핀) → **이미지 실존, 용량 상한, 크기 검증 스키마 테스트로 대체** | - 이미지 경로 필드를 `content/...`와 기존 `assets/...` 모두 읽을 수 있는 호환 리졸버로 두어, 이관 중 깨진 이미지가 있어도 경로 매핑만으로 즉시 복구 가능 |

### 기존 시험 층 정리 원칙 (삭제가 아니라 역할 분리)

- **보존할 시험**: 앱 코드(`hani-main.js` 저장/동기화, `hani-save-guard.test.mjs`, `AGENTS.md §2` 보호 로직)와 과거 커밋 스냅샷 자체를 검증하는 이력 보존용 테스트(`scripts/fixtures/release-version-layers.json`에 이미 기록된 과거 레이어).
- **대체할 시험**: 콘텐츠 내용/개수/바이트 해시를 고정해 새 글 추가를 막는 어설션은 모두 **형식 검사(Schema)** 와 **부분 격리 렌더링 테스트**로 바꾼다.

### 성민 회장님 승인 필요 지점

1. **[승인 1 — 게이트 변경]** `.github/workflows/hani-dev-center-gate.yml` 및 `scripts/hani-ci-scope.mjs`에 `content_only` 예외 경로 추가 승인.
2. **[승인 2 — 각 단계 코드 전환 PR]** 0~3단계마다 런타임 로더·빌드 스크립트·시험 층을 바꾸는 **코드 Release PR**(기존 Release Train 규칙 적용)의 `main` 머지 승인.
3. **[승인 3 — 배포센터 확장 시(선택)]** 안 B를 채택할 경우 `supabase/functions/hani-deploy-bridge/index.ts` 수정 승인 (`AGENTS.md §5` 주의 대상).
4. **[승인 4 — 매 콘텐츠 PR]** 자동/수동으로 올라온 `hani/content-*` PR을 확인하고 최종 `Merge` 버튼 클릭 (AI 임의 머지 금지).

---

## 5. 자동 초안 연결 (예약 작업 → 세린 초안 → 콘텐츠 PR → 회장님 승인)

예약 작업이 동작하더라도 **AI가 `main`에 직접 커밋·머지하지 않고, 반드시 `content/` 전용 PR을 올려 회장님 승인을 기다리는 흐름**으로 설계한다.

```text
[예약 트리거 (크론/스케줄, 추측: GitHub Actions schedule 또는 로컬 예약)]
   ├─ 매주 목요일: 하니일보 주간 호 초안
   ├─ 주간/이벤트: 4컷 만화 / 미니 연속극 새 에피소드 / 라운지 소식
   └─ 배포 직후·월간: 개발보고서(hani-dev-report-generate.mjs 활용) · 개발 히스토리 · AI 업무현황
          │
          ▼
[세린 연구원 초안 생성 단계]
   1. 최신 main의 릴리스 로그·handoff·기존 content/ 마지막 호수 읽기
   2. content/<종류>/ 규격에 맞는 JSON/이미지 초안 생성 (기존 글은 건드리지 않음)
   3. 자체 사전 검증: scripts/hani-content-gate.mjs 로컬 실행 (스키마·용량·금칙어 확인)
          │
          ▼
[자동 PR 생성 (브랜치: hani/content-<종류>-<날짜>)]
   - 변경 파일: content/** 만 포함 (JS/HTML/CSS 변경 0건)
   - PR 본문: 새로 추가된 제목/요약/이미지 목록/사전 검사 결과 요약
          │
          ▼
[GitHub Actions: Content Schema Gate 자동 실행 → PASS]
   (One-Pass 버전 증가·runtime closure 게이트는 자동 Skip)
          │
          ▼
[성민 회장님 확인 및 최종 Merge 승인]
          │
          ▼
[GitHub Pages 반영 → 원격 JSON Read-back 확인]
```

> **구현 참고**: 위 흐름 중 예약 스케줄러(GitHub Actions `on.schedule` 또는 로컬 cron) 및 PR 자동 생성 봇 토큰 권한 구성은 아직 저장소에 구현되어 있지 않으므로, 실제 구축 시 범위와 실행 환경을 별도로 확정해야 한다(`추측`). 다만 `scripts/hani-dev-report-generate.mjs`처럼 이미 초안을 생성하는 스크립트가 있으므로, 출력 경로만 `content/reports/` 규격에 맞춰 연결하면 재사용이 쉽다.

---

## 6. 위험 및 방어 대책

| 위험 항목 | 상세 원인 및 영향 | 방어 대책 |
|---|---|---|
| **① 데이터 보존 (`hani_os_life_v23` 무관성 확인)** | `AGENTS.md §2, §5`의 최우선 보호 대상은 `localStorage` 키 `hani_os_life_v23`, 내부 기준 버전 `2.9.15-safe-baseline-bootstrap`, Supabase `hani_state`이다. | `content/`는 **100% 읽기 전용 정적 파일**이므로 `localStorage.setItem`/`removeItem`/`clear`나 Supabase write 경로를 전혀 호출하지 않는다. 다만 0~3단계에서 JS 로더를 수정하는 **코드 PR**에는 기존 `scripts/hani-release-preqa.mjs`의 storage/supabase write 감시와 `hani-save-guard.test.mjs`를 100% 그대로 유지해 우발적 침범을 원천 차단한다. |
| **② 공개 저장소 민감 정보 노출** | 이 저장소와 GitHub Pages는 외부 공개 가능 환경(`hani-newsroom-4cut.js:140`의 `{credentials: 'omit'}` 전제)이다. 자동 초안이 `docs/development-history/handoffs/`나 대화 맥락을 요약하다가 실명·개인 일정·재무 수치(`hani_os_life_v23` 원문)·API 키/`service_role`을 글에 실을 위험이 있다. | `Content Schema Gate`에 **비밀정보/개인정보 패턴 차단기**(`sb_secret_`, `eyJ`, `service_role`, 이메일/전화번호 패턴, 사용자 정의 금칙어 목록)를 필수로 넣고, 자동 초안 생성 프롬프트에도 "공개용 사내 세계관/릴리스 요약만 작성, 개인 Life OS 수치·자격증명 금지" 원칙을 강제한다. |
| **③ 브라우저 & GitHub Pages CDN 캐시 불일치** | `hani-ilbo.js:155`, `hani-newsroom-4cut.js:140`, `hani-office-live.js:173,177`, `hani-desk-mascots.js:130`은 `cache: 'no-store'`가 빠져 있어 오래된 JSON을 다시 읽을 수 있다. 또한 `index.json`만 최신이고 개별 파일(`005.json`)이나 이미지가 CDN/브라우저 캐시에 옛날 버전으로 남을 수 있다(GitHub Pages CDN TTL은 보통 수 분~10분 안팎, **`추측`**). | 모든 콘텐츠 fetch에 `{ cache: 'no-store' }`를 적용하고, `index.json` 안 각 항목의 `rev`(해시 또는 수정 시각)를 하위 파일 URL 쿼리(`?v=${entry.rev}`)로 붙여 캐시 불일치를 막는다. 배포 완료 확인 시에도 GitHub Pages URL 원격 read-back으로 `updatedAt`/`rev`가 실제로 바뀌었는지 확인한다. |
| **④ 이미지 용량 및 저장소 비대화** | 4컷 만화·하니일보 삽화·테마 아트가 매주 쌓이면 리포지토리 크기, GitHub Pages 전송량, 모바일 초기 로딩이 무거워진다. | ① **WebP 포맷 표준화**, ② `Content Schema Gate`에서 **이미지 1장당 용량 상한**(배너 <= 120KB `hani-ilbo-banner-215.test.mjs:45`, 일반 삽화/4컷 <= 500KB `추측`) 및 **1회 PR 추가 용량 상한(예: <= 5MB)** 자동 차단, ③ 화면 렌더링 시 `loading="lazy"` 적용, ④ `index.json`에서 참조되지 않는 고아 이미지 경고 검사 추가. |
