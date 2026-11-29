# 콘텐츠 분리 1단계 (`STEP 1`) 구현 계획

- **작성자**: 세린 연구원 (Gemini)
- **기준 저장소**: `contentstep1` (현재 앱 표시 버전 `v2.9.331`, Step 0 CI 게이트 [#597] 반영 완료 기준)
- **상위 설계**: `artifacts/content-split/DESIGN.md` (§4)
- **대상 3종**:
  1. 개발 히스토리: `assets/data/hani-history-releases-v1.json`
  2. AI 업무현황: `assets/data/ai-team-status.json` (미참조 중복본 `data/ai-team-status.json` 포함)
  3. 개발보고서: `docs/gemini-reports/*.md` → `hani-main.js` 내 `HaniGeminiReportCatalog` 번들
- **작업 범위 원칙**: 이 문서는 구현 계획만 정의하며, 코드·테스트·데이터·저장소(`localStorage`/`Supabase`)는 전혀 변경하지 않았습니다.

---

## 1. 지금 코드 그대로 확인

### 1-1. 개발 히스토리 (`assets/data/hani-history-releases-v1.json`)

| 읽는 위치 (`파일:줄`) | 함수 / 진입 경로 | 현재 동작 | 실패 / 오류 시 동작 |
|---|---|---|---|
| `hani-organization-hub.js:90-101` | `loadHistoryReleases()` (`window.HaniReleaseCatalog.load`) | `fetch('./assets/data/hani-history-releases-v1.json', {cache:'no-store'})` 1회 요청 후 promise 캐시. `schema===1` 및 `Array.isArray(value.entries)` 검사 뒤 `entries.filter(...)`로 개별 항목 검증(`L95`), 완료 시 `renderOverview()` + `hani-release-catalog-ready` 이벤트 발행 | 네트워크/HTTP/`schema!==1`/비배열이면 `catch`로 `historyReleasesFailed=true`, `renderOverview()`, `return null`. 개별 bad row는 `.filter`에서 제외되나 `r` 접근 예외 시 전체 `catch` 위험 |
| `hani-organization-hub.js:102-153` | `renderOverview()` | `historyReleases` 또는 실패 시 `HANI_DEVELOPMENT_HISTORY_V1.entries`를 읽어 연혁 타임라인·마일스톤·카운트를 그릴 때 `loadHistoryReleases()` 트리거 | `historyReleasesFailed` 상태에서도 기존 내장 연혁/폴백 표시 유지 |
| `hani-development-history-v1.js:38-45, 68-70` | `refreshCatalog()`, `mergeEntries(HISTORY, releases)` | 모듈 로드 시 & `hani-release-catalog-ready` 수신 시 `window.HaniReleaseCatalog.load()` 호출, `L4-32` 하드코딩 `HISTORY`(28건)와 병합(`mount()`) | `releases`가 `null`이거나 throw면 기존 `HISTORY` 유지, `historyNotice = "배포 기록을 불러오지 못해 기존 기록을 표시합니다."` 표시 |
| `hani-ui-v02992.js:1686-1697, 1799, 1810-1811, 2024-2026` | `HaniHelperBot.init()`, `read()`, `news()`, `update()` | `HaniReleaseCatalog`를 **거치지 않고** 로컬 `read()`로 `fetch('./assets/data/hani-history-releases-v1.json', {cache: 'no-cache'})` 직접 호출(`L2024-2026`, `no-store` 아님). 최근 24h(KST 자정 기준) `released` 항목과 생일을 조합해 봇 배지(`dot`) 및 소식 문구 갱신 | `catch` 시 `loadNews = {dot: false, text: '소식을 확인하지 못했어요.'}`, `update()` 재호출. 단, `news()`(`L1688`)는 `e.status`에 optional chaining이 없어 `entries` 안에 `null`/비정상 요소가 섞이면 `TypeError`로 전체 `loadNews`가 실패 처리됨 |
| `hani-main.js:5131-5140` | `loadAiTeamRelease()`, `aiTeamReleaseSummary()`, `renderAiTeamStatusSummary()` | `globalThis.HaniReleaseCatalog.load()` 결과에서 `status==='released'` 최신 1건을 계산해 `#aiTeamStatusSummary` 및 팀 프로필 signature에 날짜·운영 버전 표시 | `releases`가 없거나 예외 시 `aiTeamRelease=null`, 문구 `'릴리스 기록을 불러오지 못했어요'` 출력 |
| *(빌드/검증 도구)* `scripts/hani-history-coverage.test.mjs:7-22` | `assertHistoryCoverage()`, CLI | `index.html` `<title>` 버전이 `assets/data/hani-history-releases-v1.json`의 `status === 'released'` 항목에 있는지 검사 | 누락 시 exit code `1`로 릴리스 검사 실패 |
| *(보고서 생성기)* `scripts/hani-dev-report-generate.mjs:41-57, 152-154` | `selectedEntries()`, `generate()` | `assets/data/hani-history-releases-v1.json`을 직접 읽어 버전 범위별 개발보고서 `.md` 생성 | 파일 누락/스키마 불일치 시 throw |

> **참고**: `DESIGN.md`에 과거 `hani-organization-hub.js`의 `.every` 전멸 버그가 언급되었으나, 현 `v2.9.331` 기준 `L95`는 이미 `.filter(...)`로 바뀌어 있음(`scripts/hani-audit-1.test.mjs:128-136`). 다만 `try/catch` 항목 단위 격리·격리 로그(`quarantined`)와 `hani-ui-v02992.js:1688`의 `null` row 방어가 빠져 있다.

---

### 1-2. AI 업무현황 (`assets/data/ai-team-status.json`)

| 읽는 위치 (`파일:줄`) | 함수 / 진입 경로 | 현재 동작 | 실패 / 오류 시 동작 |
|---|---|---|---|
| `hani-main.js:5143-5159` | `loadAiTeamStatus()` | `fetch('./assets/data/ai-team-status.json', {cache:'no-store', signal:controller.signal})` (8초 `AbortController` 타임아웃). `updatedAt`(`YYYY-MM-DD`), `productionVersion`(`2.9.x`), `members` 검증 후 `aiTeamStatus` 저장 및 `loadAiTeamRelease()`·`renderTeam()` 호출 | **전체 전멸 구조(`L5152`)**: `for (const member of developmentTeam)` 루프에서 7명 중 **1명만** 형식 오류·누락이어도 `throw new Error('Invalid AI team member')` → `aiTeamStatus = null`로 7명 전부 `'현황을 불러오지 못했어요'` 표시 |
| `hani-main.js:5133, 5141-5142, 5179-5183, 5188-5195, 5211` | `renderAiTeamStatusSummary()`, `developmentMemberStatus()`, `developmentMemberView()`, `teamMeta()`, `renderTeamProfile()`, `renderTeam()` | `aiTeamStatus.members`에서 `member.imageKey`로 찾아 카드 요약·프로필(지금 하는 일/최근 완료/다음 할 일/기준일) 렌더링 | `aiTeamStatus === null`이면 카드·프로필·요약 모두 `'현황을 불러오지 못했어요'` |
| `data/ai-team-status.json:1-55` | *(미참조 중복본)* | `assets/data/ai-team-status.json`과 동일 내용(`2026-10-16` / `v2.9.214`)이나 런타임 `fetch` 및 `resolveRuntimeClosure`에서 미참조 상태(`dev-center/one-pass-release.md:63` 문서에만 언급) | N/A (폐기 정리 대상, Step 1에서는 유지) |

---

### 1-3. 개발보고서 (`docs/gemini-reports/*.md` → `hani-main.js` 내장 번들)

| 위치 (`파일:줄`) | 함수 / 진입 경로 | 현재 동작 | 실패 / 오류 시 동작 |
|---|---|---|---|
| `scripts/hani-gemini-reports-build.mjs:13-74` | `locateBundle()`, `reportFromFile()`, `build()` | 빌드 시 `docs/gemini-reports/*.md`(`_` 접두 제외, 31편)를 읽어 `hani-main.js` 마커(`HANI_GEMINI_REPORTS_BUNDLE_START`~`END`) 안의 단일 줄 JSON `globalThis.HaniGeminiReportCatalog`(`catalog_version: 9`)을 덮어씀 | `--check` 불일치 시 exit `1`, 파싱/헤딩 누락 시 throw |
| `hani-main.js:9185` | `globalThis.HaniGeminiReportCatalog` | 31편 보고서 전체 `body` 마크다운까지 단일 줄(약 222KB) `Object.freeze(...)`로 런타임 번들에 포함 | `hani-main.js` 수정 없이 보고서 추가·갱신 불가 |
| `hani-main.js:2023` | `showView(id)` | `id==="geminiReports"`일 때 `window.HaniGeminiReports?.render()` 호출 | — |
| `hani-main.js:9186-9290` | `HaniGeminiReports` IIFE (`validateCatalog` `L9214-9227`, `openReport` `L9248-9271`, `render` `L9272-9289`) | `render()`가 `globalThis.HaniGeminiReportCatalog`를 읽어 `JSON.stringify(catalog).length > 1000000` 제한 + `validateCatalog()` 후 최신 보고서 `openReport()`. `openReport()`는 `cache` 또는 `report.body` 동기 참조 후 마크다운 DOM 렌더링(`L9253-9254`) | **전체 전멸 구조(`L9217-9225`)**: 31편 중 **1편만** 필드 검증 실패하거나 `previous_report_id`가 존재하지 않으면 `throw Error('report'|'previous')` → 전체 화면이 `'목록을 읽지 못했습니다. 목록 새로고침으로 다시 확인해 주세요.'`(`L9283`)로 실패 |

---

## 2. Step 0 이미 반영된 기반 vs Step 1에서 필요한 선행 사항

현재 저장소(`main`)에는 Step 0의 **CI 측 게이트(#597)** 만 이미 반영되어 있고, **클라이언트 공용 로더 및 `content/` 디렉터리**는 아직 없다.

- **이미 반영됨 (`#597`)**:
  - `scripts/hani-ci-scope.mjs`: `content/` 하위 `A`/`M` 변경만 있으면 `content_only=true` 출력.
  - `.github/workflows/hani-dev-center-gate.yml:40-45`: `content_only == 'true'`일 때 무거운 `Build + One-Pass Preflight` 대신 `node scripts/hani-content-gate.mjs` 실행.
  - `scripts/hani-content-gate.mjs`: `content/` JSON 구문·`content/schemas/content-rules.json`(선택)·UTF-8·비밀키/개인정보 패턴·이미지 크기 검사.
- **Step 1 착수 전 아직 없음 (선행 필요)**:
  - 공용 로더 JS (`hani-content-loader.js` — `haniContentFetch` / `partitionValidContent` / `HANI_CONTENT_BASE`)
  - `content/` 데이터 디렉터리 (`content/status/`, `content/releases/`, `content/reports/`, 선택 스키마 `content/schemas/content-rules.json`)

---

## 3. 작은 묶음으로 나누기 (배치 `0-loader` + `1-a` / `1-b` / `1-c`)

### ⚠ 새 JS 파일 추가 시 One-Pass / Deploy Bridge 규칙과 "참조 없이 추가하는 선행 PR"

코드 확인 결과(`scripts/hani-one-pass-release.mjs:18`, `scripts/hani-one-pass-rules.mjs:41`, `supabase/functions/hani-deploy-bridge/index.ts:139, 749, 1345`, `scripts/hani-release-304.test.mjs:130`):

1. **왜 참조 없이 먼저 넣어야 하는가**:
   - 일반 개발 PR(`.github/workflows/hani-dev-center-gate.yml:50-57`)에서 새 JS 파일(`hani-content-loader.js`)을 `index.html`에 바로 연결(`<script src="./hani-content-loader.js?v=...">`)하면 `resolveRuntimeClosure`가 새 파일을 런타임 패키지에 즉시 포함시켜 `hani-one-pass-release.mjs:18`의 `baselineOnly`가 `false`가 됩니다. 기능 PR은 `AGENTS.md §11`(배포 열차)에 따라 버전을 올리면 안 되므로 `version_forward` (`candidate > production`) 게이트가 **BLOCKED** 됩니다.
   - 반대로, **참조 없이 새 JS 파일(`hani-content-loader.js`)만 먼저 추가**하면 `resolveRuntimeClosure`(`index.html` 기점 174개)에 들어가지 않아 `baselineOnly === true`가 되고, 버전 상승 없이 CI `One-Pass Preflight PASS`를 통과해 `main`에 안전하게 선착지시킬 수 있습니다.
   - *(중요 구분)* 단, `supabase/functions/hani-deploy-bridge/index.ts:419, 749, 1345`는 `hani/release-*` 릴리스 PR에서 **미참조 파일 변경(`changedRuntimeOnly`)** 과 `index.html` 미변경을 차단합니다. 따라서 선행 PR(`0-loader`)은 **`hani/release-*` 배포 열차가 아닌 일반 GitHub PR(`hani/...`)** 로 대표님 확인 후 `main`에 먼저 병합해야 하며, 이후 `1-a`에서 `index.html`에 `<script>` 참조를 연결할 때 정식 런타임 클로저(174→175개)에 편입됩니다.

---

### Batch `0-loader` (사전 선행 PR): 공용 콘텐츠 로더 추가 (참조 0개)

- **독립 배포 가능**: 예 (단독 GitHub PR로 `main` 선반영. 앱 동작 변화 0%, 기존 테스트·클로저 174개 불변).
- **혼합 CRLF/LF 접촉 파일**: 없음 (`hani-main.js`, `hani-ui-v02992.js`, `index.html` 미수정).
- **저장소 접촉**: 없음 (`localStorage`, `sessionStorage`, `Supabase` 접근 0회).
- **추가 파일**: `hani-content-loader.js` (루트 `hani-*.js` 네이밍으로 `one-pass-gate-contract.json` `allowed_paths` 및 `hani-deploy-bridge/index.ts:139` `isAllowedReleasePath` 허용 범위 준수).
- **새 코드 초안** (`hani-content-loader.js`):
  ```js
  "use strict";
  ((global) => {
    // 반드시 문자열 조합(HANI_CONTENT_BASE + path)으로 fetch해 runtime-closure 리터럴 스윕을 차단한다.
    const DEFAULT_BASE = "./content/";
    const resolveBase = () => {
      const base = String(global.HANI_CONTENT_BASE || DEFAULT_BASE);
      return base.endsWith("/") ? base : base + "/";
    };

    async function fetchOne(url, { timeoutMs = 8000, responseType = "json" } = {}) {
      const hasAbort = typeof AbortController === "function";
      const controller = hasAbort ? new AbortController() : null;
      const timer = controller && timeoutMs > 0
        ? global.setTimeout(() => controller.abort(), timeoutMs)
        : 0;
      try {
        const res = await global.fetch(url, {
          cache: "no-store",
          ...(controller ? { signal: controller.signal } : {})
        });
        if (!res.ok) throw new Error(`Content HTTP ${res.status}`);
        return responseType === "text" ? await res.text() : await res.json();
      } finally {
        if (timer) global.clearTimeout?.(timer);
      }
    }

    async function haniContentFetch(relPath, options = {}) {
      const cleanPath = String(relPath || "").replace(/^\.?\/+/, "");
      if (!cleanPath || cleanPath.includes("..")) throw new Error("Invalid content path");
      const primaryUrl = resolveBase() + cleanPath;
      try {
        return await fetchOne(primaryUrl, options);
      } catch (primaryError) {
        if (!options.fallbackUrl) throw primaryError;
        global.console?.warn?.("[hani-content] primary failed, trying fallback:", cleanPath);
        return await fetchOne(options.fallbackUrl, options);
      }
    }

    function partitionValidContent(items, validateItem, label = "content") {
      if (!Array.isArray(items)) return { valid: [], quarantined: [{ index: -1, reason: "not-array" }] };
      const valid = [];
      const quarantined = [];
      items.forEach((item, index) => {
        try {
          const ok = validateItem(item, index);
          if (ok) valid.push(item);
          else quarantined.push({ index, id: item?.id ?? null, reason: "validation-false" });
        } catch (err) {
          quarantined.push({ index, id: item?.id ?? null, reason: String(err?.message || err) });
        }
      });
      if (quarantined.length) {
        global.console?.warn?.(`[hani-content] quarantined ${quarantined.length} ${label} item(s)`, quarantined.slice(0, 5));
      }
      return { valid, quarantined };
    }

    global.HaniContentLoader = Object.freeze({
      get base() { return resolveBase(); },
      fetch: haniContentFetch,
      partition: partitionValidContent
    });
  })(globalThis);
  ```
- **정적 분석 안전 확인**:
  - `fetch(url, { cache: "no-store" })`는 변수 `url`만 넘기므로 `scripts/hani-runtime-closure.mjs:49` 정규식 `/\bfetch\s*\(\s*["']([^"']+)["']/g`에 **절대 잡히지 않음**.
  - `DEFAULT_BASE = "./content/"`는 파일 확장자/허용 접두(`assets/`, `data/`, `js/`)가 아니며 JS 리터럴로만 존재해 클로저에 포함되지 않음.
  - `addEventListener`, `localStorage`, `sessionStorage`, `hani_state` 미사용 (`hani-release-preqa.mjs` 통과).
- **롤백 방법**: `git revert <0-loader-commit>` (참조 파일이 0개이므로 즉시 롤백해도 부작용 없음).

---

### Batch `1-a`: AI 업무현황 분리 (`assets/data/ai-team-status.json` → `content/status/ai-team-status.json`)

- **독립 배포 가능**: 예 (`1-b`, `1-c`와 독립 동작. `index.html`에 `hani-content-loader.js`를 처음 연결).
- **혼합 CRLF/LF 접촉 여부**:
  - **`hani-main.js` 수정함** (대상 구간 `L5143-5159`은 현재 LF이며, 인접 `L5163-5178`은 CRLF — `L5143-5159` 최소 범위만 수정하고 나머지 줄바꿈 1바이트도 변경 금지).
  - **`index.html` 수정함** (`L1841` 앞 1줄 삽입만 수행 — `index.html`도 혼합 EOL이므로 `hani-ui-203b.test.mjs:83-89` 호환을 위해 `LF` 1줄만 삽입하고 기존 줄 미수정).
  - `hani-ui-v02992.js`: **접촉 안 함**.
- **수정 파일 및 정확한 위치**:
  1. `[신규] content/status/ai-team-status.json` (`assets/data/ai-team-status.json` 시드 복사 후 최신 현황 반영).
  2. `[유지(fallback)] assets/data/ai-team-status.json` (Step 1 과도기 동안 삭제하지 않고 fallback으로 유지. `data/ai-team-status.json`도 Step 1에서는 미수정 유지).
  3. `index.html:1841` 직전 — 동기 `<script>` 체인(`hani-main.js` 실행 전 전역 등록 필수, **`defer` 금지**):
     ```html
     <script src="./hani-content-loader.js?v=2.9.331"></script>
     ```
  4. `hani-main.js:5143-5159` (`loadAiTeamStatus`) — 수정 줄 최소화 (~14줄 교체):
     ```js
     function isValidAiTeamMember(row){
       return Boolean(row&&typeof row.id==='string'&&row.id.trim()&&typeof row.role==='string'&&row.role.trim()&&['now','recent','next'].every(k=>Array.isArray(row[k])&&row[k].length&&row[k].every(v=>typeof v==='string'&&v.trim())));
     }
     function loadAiTeamStatus(){
       if(aiTeamStatusPromise)return aiTeamStatusPromise;
       aiTeamStatusPromise=(async()=>{
         const fallback='./assets/data/ai-team-status.json';
         try{
           const loader=globalThis.HaniContentLoader;
           const data=loader
             ? await loader.fetch('status/ai-team-status.json',{timeoutMs:8000,fallbackUrl:fallback})
             : await fetch(fallback,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('AI team status unavailable');return r.json()});
           if(!data||typeof data.updatedAt!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(data.updatedAt)||!/^2\.9\.\d+$/.test(data.productionVersion)||!Array.isArray(data.members))throw new Error('Invalid AI team status');
           const part=loader?loader.partition(data.members,isValidAiTeamMember,'ai-team-status'):{valid:data.members.filter(isValidAiTeamMember),quarantined:[]};
           const byId=new Map();for(const row of part.valid){if(!byId.has(row.id))byId.set(row.id,row);}
           const members=developmentTeam.map(m=>byId.get(m.imageKey)).filter(Boolean);
           if(!members.length)throw new Error('No valid AI team member');
           aiTeamStatus={...data,members};
         }catch(_){aiTeamStatus=null}
         await loadAiTeamRelease();renderAiTeamStatusSummary();renderTeam();
       })();
       return aiTeamStatusPromise;
     }
     ```
- **개선 확인**:
  - `loader.fetch('status/ai-team-status.json', ...)`는 조합 경로(`HANI_CONTENT_BASE + 'status/ai-team-status.json'`) + `cache:'no-store'` 사용, 실패 시 `./assets/data/ai-team-status.json` fallback.
  - 7명 중 1명의 `members` 항목이 깨져도 해당 row만 격리(`quarantined`)되고 나머지 6명은 정상 표시(개별 미존재 멤버만 `developmentMemberView` `L5142`에서 `'현황을 불러오지 못했어요'` 출력).
- **롤백 방법**: `hani-main.js:5143-5159`를 기존 17줄로 되돌리는 패치 PR(또는 열차 제외). `content/status/ai-team-status.json`은 미참조 상태로 남기거나 함께 제거 가능.

---

### Batch `1-b`: 개발 히스토리 분리 (`assets/data/hani-history-releases-v1.json` → `content/releases/history-v1.json`)

- **독립 배포 가능**: 예 (`1-a` 및 `0-loader`의 `<script src="./hani-content-loader.js">`가 이미 `index.html`에 반영되었다고 전제; 만약 `1-b`를 먼저 내보낸다면 `<script src="./hani-content-loader.js">` 1줄을 `1-b`에 포함).
- **혼합 CRLF/LF 접촉 여부**:
  - **`hani-ui-v02992.js` 수정함** (`L1686-1697` `news()` 및 `L2024-2026` `init()`만 최소 수정 — `hani-ui-v02992.js` 역시 혼합 CRLF/LF 파일이므로 수정 줄 외 줄바꿈 변경 금지).
  - **`hani-main.js`**: **접촉 안 함** (`hani-main.js:5134-5140` `loadAiTeamRelease()`는 이미 `HaniReleaseCatalog.load()`만 호출하므로 수정 불필요!).
  - `hani-organization-hub.js:90-100` (`loadHistoryReleases`) 수정 (LF 위주 파일이나 최소 범위 유지).
- **수정 파일 및 정확한 위치**:
  1. `[신규] content/releases/history-v1.json` (`assets/data/hani-history-releases-v1.json` 복사본).
  2. `[유지(fallback)] assets/data/hani-history-releases-v1.json` (Step 1 과도기 fallback + `make-release`/기존 테스트 호환을 위해 유지).
  3. `hani-organization-hub.js:90-99` (`loadHistoryReleases`) — ~9줄 수정:
     ```js
     function isValidReleaseEntry(r){
       return Boolean(r&&/^v\d+\.\d+\.\d+$/.test(r.id)&&typeof r.title==='string'&&/[가-힣]/.test(r.title)&&[...r.title].length<=24&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(Date.parse(r.date+'T00:00:00Z'))&&new Date(r.date+'T00:00:00Z').toISOString().slice(0,10)===r.date&&['released','pages'].includes(r.status)&&Array.isArray(r.credits));
     }
     function loadHistoryReleases(){
       if(historyReleasesRequested)return historyReleasesPromise;
       historyReleasesRequested=true;
       const fallback='./assets/data/hani-history-releases-v1.json',loader=window.HaniContentLoader;
       const read=loader?loader.fetch('releases/history-v1.json',{fallbackUrl:fallback}):fetch(fallback,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('release catalog');return r.json()});
       return historyReleasesPromise=read.then(value=>{
         if(value?.schema!==1||!Array.isArray(value.entries))throw Error('release metadata');
         const validEntries=loader?loader.partition(value.entries,isValidReleaseEntry,'releases').valid:value.entries.filter(isValidReleaseEntry);
         historyReleases=validEntries;renderOverview();return historyReleases;
       }).catch(()=>{historyReleasesFailed=true;renderOverview();return null});
     }
     ```
     > **주의**: `L99` 주석(`// The literal catalog fetch above...`)과 `scripts/hani-audit-1.test.mjs:129`의 `source.indexOf('  // The literal catalog fetch', start)` 및 `scripts/hani-history-unify.test.mjs:16, 176`의 literal fetch 검사가 이 블록을 직접 슬라이싱한다 (§4 테스트 목록 참고).
  4. `hani-ui-v02992.js:1686-1695` (`news`) & `2024-2026` (`init`) — 총 ~6줄만 수정:
     - `L1688-1694` (`news()` 내부): 각 항목 판별을 `try { if (!e || e.status !== 'released') return false; ... } catch (_) { return false; }`로 감싸 깨진 1건으로 봇 소식 전체가 죽지 않게 격리.
     - `L2024-2026` (`init()` 내부):
       ```js
       const read = url => fetch(url, {cache: 'no-store'}).then(r => { if (!r.ok) throw new Error('Helper data unavailable'); return r.json(); });
       read('./assets/data/office-tap-lines-v1.json').then(value => { bank = value; update(); }).catch(() => {});
       const readReleases = window.HaniContentLoader
         ? window.HaniContentLoader.fetch('releases/history-v1.json', {fallbackUrl: './assets/data/hani-history-releases-v1.json'})
         : read('./assets/data/hani-history-releases-v1.json');
       readReleases.then(value => { loadNews = news(value, people()); update(); }).catch(() => { loadNews = {dot: false, text: '소식을 확인하지 못했어요.'}; update(); });
       ```
       *(또는 `window.HaniReleaseCatalog?.load()` 재사용도 가능하나, `HaniReleaseCatalog.load()`는 `entries` 배열만 반환하고 `news()`는 `{entries}` 형태를 기대하며 `hani-ui-v02992.js`가 `hani-organization-hub.js`보다 먼저 로드되므로 위처럼 `HaniContentLoader.fetch(..., {fallbackUrl})` 사용 시 로드 순서·반환 형태가 기존과 100% 호환됨. `office-tap-lines-v1.json`도 `'no-store'`로 통일.)*
- **롤백 방법**: `hani-organization-hub.js:90-99` 및 `hani-ui-v02992.js:1688-1694, 2024-2026` 원복 (기존 `assets/data/hani-history-releases-v1.json`과 `HISTORY` fallback이 살아있어 무중단 롤백 가능).

---

### Batch `1-c`: 개발보고서 분리 (`docs/gemini-reports` / `hani-main.js` 번들 → `content/reports/`)

- **독립 배포 가능**: 예 (단, `hani-main.js`의 222KB 단일 줄 `L9185` 제거 + `HaniGeminiReports` fetch 전환 + `scripts/hani-gemini-reports-build.mjs` 출력 타깃 전환을 한 묶음으로 처리해야 드리프트 방지).
- **혼합 CRLF/LF 접촉 여부**:
  - **`hani-main.js` 수정함** (`L9184-9290` `HANI_GEMINI_REPORTS_BUNDLE_START`~`END` 구간만 수정. 특히 `L9185`는 현재 `LF`, `L9290` 주변 줄바꿈 보존 필수. `hani-gemini-reports-build.test.mjs:39, 68-73`이 마커 바깥 바이트/줄바꿈 보존을 엄격히 검사함).
  - `hani-ui-v02992.js`: **접촉 안 함**.
- **목표 구조 (`content/reports/`)**:
  - `content/reports/index.json`: `{ catalog_version, reports: [{ id, title, date, release_version, review_status, file, previous_report_id }] }` (**`body` 제외** → 수십 KB 수준 경량 목록).
  - `content/reports/<file>.md`: 개별 마크다운 본문 파일 (기존 `docs/gemini-reports/*.md`에서 복사·정규화, `hani-main.js`에서 222KB 본문 제거).
  - **이전 경로 fallback 전략 (중요)**:
    - Step 1 과도기 안전망: `HaniContentLoader.fetch('reports/index.json')` 실패 시 `global.HaniGeminiReportCatalog`(비어 있는 fallback stub `{catalog_version, reports:[]}` 또는 `docs/gemini-reports/`를 직접 참조하지 않고 최신 요약 stub/재시도 버튼 제공)로 안전 열화. 만약 기존 `HaniGeminiReportCatalog` 전체 fallback을 남기면 `hani-main.js`에서 222KB가 줄어들지 않으므로, Step 1에서 **본문은 즉시 `content/reports/<file>.md` fetch로 분리**하되 목록 JSON fetch 실패 시에만 `global.HaniGeminiReportCatalog`(선택적 소형 fallback 또는 graceful error + `목록 새로고침` 버튼)를 쓰거나, Step `1-c`를 2단계(`1-c1` 목록·본문 동시 fetch + `HaniGeminiReportCatalog` fallback 읽기 지원 → Preview 확인 후 `1-c2`에서 `hani-main.js:9185` 222KB 인라인 제거)로 나누는 것이 가장 안전함.
- **수정 파일 및 정확한 위치**:
  1. `[신규] content/reports/index.json` + `content/reports/*.md` (31편 이관; `_SOURCE-release-log.md` 등 `_` 파일 제외).
  2. `scripts/hani-gemini-reports-build.mjs:13-75`: `hani-main.js` `L9185`를 덮어쓰는 대신 `docs/gemini-reports/*.md`(또는 `content/reports/*.md`)에서 `content/reports/index.json` + `content/reports/*.md`를 생성/검증하도록 변경 (세부 변경은 §4 참고).
  3. `hani-main.js:9185-9289` (`HaniGeminiReports` IIFE) — 핵심 변경점 요약:
     - **`validateCatalog` 부분 격리(`L9214-9227`)**:
       ```js
       function isValidMeta(r){
         return Boolean(r&&/^\d{4}-\d{2}-\d{2}-[a-z0-9.-]+$/.test(r.id)&&typeof r.title==='string'&&r.title.length<=160&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&typeof r.release_version==='string'&&/^v\d+\.\d+\.\d+(?:\s*(?:[~–—-]|\.\.)\s*v?\d+\.\d+\.\d+)?$/.test(r.release_version)&&Object.hasOwn(STATUSES,r.review_status)&&/^\d{4}-\d{2}-\d{2}-[a-z0-9.-]+\.md$/.test(r.file)&&!r.file.includes('/')&&!r.file.includes('..')&&(r.previous_report_id===null||typeof r.previous_report_id==='string'));
       }
       function validateCatalog(value){
         if(!value||!Number.isSafeInteger(value.catalog_version)||value.catalog_version<1||!Array.isArray(value.reports)||value.reports.length>300)throw Error('catalog');
         const part=global.HaniContentLoader?global.HaniContentLoader.partition(value.reports,isValidMeta,'reports'):{valid:value.reports.filter(isValidMeta)};
         const ids=new Set(),unique=[];
         for(const r of part.valid){if(!ids.has(r.id)){ids.add(r.id);unique.push(r);}}
         // previous_report_id가 격리/삭제된 보고서를 가리켜도 전체 목록을 깨지 않고 해당 링크만 null로 정리
         return unique.map(r=>r.previous_report_id&&!ids.has(r.previous_report_id)?{...r,previous_report_id:null}:r);
       }
       ```
     - **`openReport(id)` 본문 비동기 fetch (`L9253-9255`)**:
       ```js
       let body=cache.get(report.id);
       if(!body){
         if(typeof report.body==='string'&&report.body.trim()){
           body=report.body;
         }else if(global.HaniContentLoader){
           body=await global.HaniContentLoader.fetch('reports/'+report.file,{responseType:'text'});
         }else{
           throw Error('report-loader');
         }
         if(typeof body!=='string'||!body.trim()||body.length>100000)throw Error('report-body');
         cache.set(report.id,body);
       }
       ```
     - **`render(refresh=false)` 목록 비동기 fetch (`L9282`)**:
       ```js
       const catalog=global.HaniContentLoader
         ? await global.HaniContentLoader.fetch('reports/index.json')
         : global.HaniGeminiReportCatalog;
       ```
       *(목록 fetch 실패 시 `global.HaniGeminiReportCatalog`가 존재하면 fallback으로 사용 가능하도록 `{fallbackUrl}` 또는 `try/catch` 2차 fallback 구성 가능; `L9185`에 인라인 본문 제거 시 `globalThis.HaniGeminiReportCatalog`는 제거하거나 빈 safe stub으로 유지)*.
- **롤백 방법**: `hani-main.js:9185-9290`을 이전 커밋으로 복원하고 `scripts/hani-gemini-reports-build.mjs`가 다시 `hani-main.js` 번들을 가리키게 되돌림. `docs/gemini-reports/*.md` 원본은 Step 1 동안 그대로 보존되므로 데이터 손실 0%.

---

## 4. 배포 도구 및 테스트 영향

### 4-1. 서윤 팀장의 릴리스 절차 (`make-release` / 배포 열차 / `hani-deploy-bridge`) 영향

1. **저장소 확인 사실**:
   - 이 저장소 안에는 `make-release`라는 이름의 스크립트 파일(`scripts/make-release.mjs`, `scripts/hani-make-release.mjs`, `.claude/commands/make-release.md`, `.agents/workflows/make-release.md`)이 존재하지 않습니다.
   - 실제 저장소에 구현·문서화된 릴리스 기록 규칙은 `dev-center/one-pass-release.md:63`, `scripts/hani-history-coverage.test.mjs:7-22`, `supabase/functions/hani-deploy-bridge/index.ts:135-143, 744-750, 1338-1345`에 있습니다.

2. **`hani-deploy-bridge` 구조상 충돌 원인 (핵심)**:
   - `supabase/functions/hani-deploy-bridge/index.ts:135-143`의 `isAllowedReleasePath()`는 `index.html`, `manifest.webmanifest`, `hani-*.(js|css)`, `js|css/**`, `assets/**`만 허용하며 **`content/` 경로를 허용하지 않습니다**.
   - 또한 `index.ts:749, 1345`의 `changedRuntimeOnly` 검사는 `hani/release-*` PR의 모든 변경 파일이 `runtimePackagePaths`(런타임 클로저) 안에 있어야 통과시킵니다.
   - 따라서 현재처럼 `make-release`가 한 번의 `hani/release-*` PR 안에 **코드/버전 + `content/releases/history-v1.json`** 을 같이 넣으면 **`hani-deploy-bridge`와 One-Pass가 즉시 차단(`허용되지 않은 변경 경로` / `런타임에서 참조되지 않는 파일 변경`)** 합니다.

3. **릴리스 절차 변경 방향**:
   - **Step 1 과도기 (`1-b` 직후 ~ Step 3 이전)**:
     - `assets/data/hani-history-releases-v1.json`은 fallback용으로 남아 있으므로 `make-release`는 기존대로 릴리스 PR에서 `assets/data/hani-history-releases-v1.json`을 1건 추가(`scripts/hani-history-coverage.test.mjs` 통과 유지)하고, **배포 병합 직후 후속 `content_only` PR**로 `content/releases/history-v1.json`을 동기화합니다(병합된 실제 커밋 SHA까지 `source.commit`에 채워 넣을 수 있음).
     - 또는 Step 1부터 `content/releases/history-v1.json`을 주 원장으로 쓰려면 `make-release`가 ① 런타임 PR(`hani/release-*`) 배포 완료 후 ② `content/releases/history-v1.json` 추가 PR(`content_only=true`, `hani-content-gate.mjs` 자동 통과)을 분리 실행하도록 절차를 이원화해야 합니다. (다만 과도기에 `assets/`와 `content/`가 어긋나지 않게 `make-release`의 2단계 동기화가 필요합니다.)
   - **Step 3(트랙 분리 완성 시)**:
     - `dev-center/one-pass-release.md:63`과 `make-release`를 **`content/releases/history-v1.json` + `content_only` 후속 PR** 전용으로 전환하고, `scripts/hani-history-coverage.test.mjs`도 `content/releases/history-v1.json`을 검사하도록 변경합니다.

---

### 4-2. 해당 기록·파일을 고정(pin)하고 있는 테스트 목록과 수정 방향

| 테스트 / 도구 파일 (`파일:줄`) | 무엇을 고정(pin)하고 있는가 | 영향 배치 | 필요한 수정 방향 |
|---|---|---|---|
| `scripts/hani-history-coverage.test.mjs:7-22` | `assets/data/hani-history-releases-v1.json`에 `index.html` `<title>` 버전의 `released` 항목 존재 강제 | `1-b` (장기) / Step 3 | 과도기엔 `assets/` 동기화로 유지; 최종 `content/releases/history-v1.json` 읽기로 경로 전환 (단, `release` PR이 아닌 후속 `content_only` 커밋 시점 검증인지 릴리스 직전 검증인지 절차 정의 필요) |
| `scripts/hani-history-unify.test.mjs:13-17, 46-48, 106, 122-153, 155-179` | ① `assets/data/hani-history-releases-v1.json`, `assets/data/ai-team-status.json` 직접 `fs.readFileSync` ② `fetch` URL 일치(`'./assets/data/ai-team-status.json'`, `'./assets/data/hani-history-releases-v1.json'`) ③ `'업무 내용은 2026-10-16 기준'` 문구 기대 ④ `[history,hub,main]` 내 리터럴 `fetch('./assets/data/hani-history-releases-v1.json'` 1회 강제(`L176`) | `1-a`, `1-b` | ① `HaniContentLoader`를 VM context에 주입하거나 `content/` 경로(`content/status/ai-team-status.json`, `content/releases/history-v1.json`)와 fallback 모두 모킹 ② `L176` 리터럴 fetch 단언을 "`content/` 리터럴 fetch 0회 + 공용 로더 경유 1회" 검증으로 교체 ③ `ai-team-status.json` 날짜가 `2026-10-16`보다 업데이트될 경우 `L125,140`의 날짜 단언을 fixture 기반 동적 비교(`feed.updatedAt`)로 교정 |
| `scripts/hani-history-226.test.mjs:23, 53, 65-69` | `assets/data/hani-history-releases-v1.json` 직접 파싱 + mock `fetch` URL(`url.includes('hani-history-releases')`) | `1-b` | 과도기엔 `assets/` 유지로 동작하나, `HaniContentLoader` 경로(`releases/history-v1.json`)도 처리하도록 mock URL 조건 확장 필요 |
| `scripts/hani-helper-bot.test.mjs:17, 94, 593` | `assets/data/hani-history-releases-v1.json` 직접 파싱, mock `fetch`가 `url.includes('releases')` 분기, 브라우저 E2E(`593`)에서 `.hani-helper-news` 로드 대기 | `1-b` | `content/releases/history-v1.json`에도 `'releases'` 문자열이 포함되어 단위 mock은 호환되나, E2E 정적 서버(`L565-569`)가 `content/` 경로를 서빙(이미 `root` 하위 서빙) 및 `.md`/`.json` MIME 확인 + 로더 전역(`HaniContentLoader`) 로드 확인 필요 |
| `scripts/hani-audit-1.test.mjs:128-136` | `hani-organization-hub.js`의 `  function loadHistoryReleases(` ~ `  // The literal catalog fetch` 슬라이스, `assets/data/hani-history-releases-v1.json` 파싱 | `1-b` | `1-b`에서 `// The literal catalog fetch` 마커 주석을 보존하거나 테스트 슬라이스 경계·`HaniContentLoader` mock을 함께 갱신 |
| `scripts/hani-dev-report-generate.mjs:153, 158` | `assets/data/hani-history-releases-v1.json`에서 릴리스 목록을 읽고 `docs/gemini-reports`에 보고서 작성 | `1-b`, `1-c` | 입력 원장을 `content/releases/history-v1.json`(fallback `assets/...`)으로, 출력/동기화 대상을 `content/reports/`(또는 `docs/gemini-reports` → `content/reports` 동기화)로 전환 |
| `scripts/hani-gemini-reports-build.mjs:13-75` & `scripts/hani-gemini-reports-build.test.mjs:10-105` | `hani-main.js` 안의 `globalThis.HaniGeminiReportCatalog` 치환 및 주변 바이트 불변 검사, 동기 `validateCatalog` 검사 | `1-c` | 빌더가 `hani-main.js`를 절대 수정하지 않고 `content/reports/index.json` + `.md`를 생성/검증하도록 재작성하고, 테스트도 `content/reports/index.json` 생성·격리 검증으로 전환 |
| `scripts/hani-dev-report-generate.test.mjs:14, 142-222` | `hani-main.js`에서 `HaniGeminiReportCatalog` 추출 + `fetch: forbidden`(`L175`)으로 브라우저 테스트 중 `fetch` 0회 강제 | `1-c` | `1-c` 전환 시 `HaniGeminiReports`가 `content/reports/`를 `fetch`해야 하므로 `L175`의 `fetch: forbidden`을 **`content/reports/` 읽기 전용 mock 허용(저장소/Cloud write만 여전히 금지)** 으로 수정하고 `hani-main.js` 내장 카탈로그 길이 단언(`L160,196-203`) 이관 |
| `scripts/hani-ui-203b.test.mjs:83-98` | `hani-main.js`, `index.html`의 **모든 유지 줄 EOL 일치** + `localStorage`/`writeProtectedState`/`commit(` 라인 수/순서 불변 | `1-a`, `1-c` | 수정 금지 테스트. `1-a`/`1-c` 작업 시 `hani-main.js`와 `index.html`의 미변경 줄 EOL을 1바이트도 바꾸지 않아야 통과 |
| **역사적 릴리스 역투영(inverse preload) 체인**: `scripts/hani-release-304.test.mjs`, `hani-release-303.test.mjs`, `scripts/hani-design-polish-2.test.mjs`, `scripts/hani-theme-thaw-source.test.mjs`, `scripts/hani-lounge-queen-v3.test.mjs`, `scripts/hani-release-version-layers.test.mjs` 및 `hani-release-305-preload.cjs` 이후 외곽 preload 체인 | `index.html`, `hani-main.js`, `hani-ui-v02992.js`, `assets/data/hani-history-releases-v1.json`의 **정확한 바이트 SHA-256**과 `resolveRuntimeClosure` 파일 수(`174` 등)를 릴리스별 layer JSON(`scripts/fixtures/release-*-layer.json`)으로 연쇄 검증 | `1-a`, `1-b`, `1-c` | 현재 프로젝트 구조상 `index.html`·`hani-main.js`·`hani-ui-v02992.js`·`assets/data/hani-history-releases-v1.json`을 수정할 때마다 최외곽 inverse layer(또는 릴리스 레이어 갱신/디커플링)가 필요함. **특히 Step 1에서 `assets/data/hani-history-releases-v1.json`을 건드리지 않고 유지하면** 이 파일에 대한 303/304/305/version-layers 해시 충돌을 피할 수 있음. 단 `index.html`(`<script>` 추가), `hani-main.js`, `hani-ui-v02992.js` 수정 및 `closure.files.length` 증가(174→175)에 대한 최외곽 테스트 레이어 정합성은 개발 PR/열차 빌드 시 반드시 확인 필요 |

---

## 5. 추천 순서와 이유

**추천 실행 순서: `0-loader (사전 PR)` → `1-a (AI 업무현황)` → `1-b (개발 히스토리)` → `1-c (개발보고서)`**

1. **1번: `0-loader` (공용 로더 `hani-content-loader.js` 참조 없이 선행 PR)**
   - 기존 런타임·혼합 EOL 파일(`hani-main.js`, `hani-ui-v02992.js`, `index.html`)과 174개 클로저에 전혀 손대지 않고 `One-Pass Preflight(baselineOnly)`를 통과시켜 공통 기반(`HaniContentLoader.fetch` + `partition`)을 `main`에 안착시킵니다.
2. **2번: `1-a` (AI 업무현황: `content/status/ai-team-status.json`)**
   - 읽는 곳이 `hani-main.js:5143-5159` 단 1곳뿐이고, `make-release` 스크립트·역사적 연혁 테스트(`303`/`304`/`coverage`)와 무관해 영향 반경이 가장 작습니다. 여기서 `index.html` `<script src="./hani-content-loader.js">` 연결(174→175개)과 `HaniContentLoader` 실운영 검증을 먼저 끝냅니다.
3. **3번: `1-b` (개발 히스토리: `content/releases/history-v1.json`)**
   - `hani-organization-hub.js` + `hani-ui-v02992.js`(혼합 EOL) 2곳을 연결하되, `assets/data/hani-history-releases-v1.json`은 fallback + `make-release`/`coverage` 테스트 호환용으로 유지해 릴리스 파이프라인을 깨지 않고 런타임 읽기만 먼저 전환합니다.
4. **4번: `1-c` (개발보고서: `content/reports/index.json` + `*.md`)**
   - `hani-main.js`에서 약 222KB 인라인 번들(`L9185`) 제거 + `scripts/hani-gemini-reports-build.mjs` 출력 타깃 전환 + 다수 테스트(`hani-gemini-reports-build.test.mjs`, `hani-dev-report-generate.test.mjs`) 동반 수정이 필요하므로 가장 마지막에 단독으로 분리해 검증합니다.

---

## 6. 회장님 승인이 필요한 지점

1. **배치 착수 승인 (`0-loader` 선행 PR 방식)**:
   - 공용 로더(`hani-content-loader.js`)를 **참조 없는 선행 PR**로 `main`에 먼저 병합하는 것에 대한 승인 (`hani-deploy-bridge`가 아닌 일반 GitHub PR 경로로 병합 필요).
2. **`1-a`에서 AI 업무현황 데이터 최신화 범위**:
   - `content/status/ai-team-status.json` 생성 시 기존 `2026-10-16 (v2.9.214)` 그대로 이관할지, 최신 `v2.9.331` 기준으로 업무내용을 갱신할지 결정 (`hani-history-unify.test.mjs:125` 수정 여부와 연동).
3. **`1-b` 이후 릴리스 기록(`make-release` / `hani-history-coverage.test.mjs`) 운영 방식 선택**:
   - Step 1 과도기 동안 `assets/data/hani-history-releases-v1.json` fallback에도 계속 새 릴리스 기록을 쓸지, 아니면 릴리스 PR 병합 직후 `content/releases/history-v1.json`만 `content_only` 후속 PR로 갱신하도록 `make-release`와 `hani-history-coverage.test.mjs`를 먼저 바꿀지 결정 (`hani-deploy-bridge`는 `content/` 변경이 포함된 릴리스 PR을 거부함).
4. **`1-c` 개발보고서 전환 시 fallback 범위**:
   - `hani-main.js:9185`의 222KB 인라인 카탈로그를 `1-c`에서 바로 제거할지(목록 fetch 실패 시 안내 + 새로고침 버튼), 아니면 목록·본문 fetch 전환(`1-c1`)을 먼저 운영 확인한 뒤 인라인 제거(`1-c2`)를 할지 결정.
5. **역사적 릴리스 inverse preload 체인 테스트 정책**:
   - `hani-main.js`, `hani-ui-v02992.js`, `index.html` 수정 시 기존 `release-304`·`305` 이후 외곽 inverse preload 체인의 해시/클로저 수(`174`) 핀을 맞추기 위한 외곽 projection 레이어 추가(서윤 팀장/개발 담당 작업 범위)에 대한 승인.

---

## 7. 0-loader 구현 완료

- **구현 파일**:
  - `hani-content-loader.js` (루트, LF, `globalThis.HaniContentLoader` frozen API: `HANI_CONTENT_BASE`, `fetchJson`, `partitionValid`)
  - `scripts/hani-content-loader.test.mjs` (`node:test` + `vm` 기반 단위/안전성 테스트)
- **구현 요약**:
  - `fetchJson(path, { fallbackUrl, validate })`는 경로 정규화(`..`, 절대 URL, 앞쪽 `/`, 비허용 문자 거부) 후 `HANI_CONTENT_BASE + path`를 `cache: 'no-store'`, `credentials: 'omit'`으로 조회하고, 실패(네트워크 오류, 비-200, JSON 파싱 오류, `validate` 실패) 시 `fallbackUrl`을 동일 조건으로 1회 재시도해 `{ data, source: 'content' | 'fallback' }`를 반환한다(둘 다 실패 시 throw).
  - `partitionValid(items, validateItem, label)`은 항목별 `try/catch` 격리 후 `{ valid, quarantined }`를 반환하고 격리 발생 시 `console.warn` 한 줄로 경고한다.
  - 기존 파일(`index.html`, `hani-main.js`, `hani-ui-v02992.js`, 기존 테스트)은 수정하지 않았으며, 셸/테스트 실행은 서윤 팀장님 확인 대상이다.
