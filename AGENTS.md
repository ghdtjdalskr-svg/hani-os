# PROJECT HANI / HANI OS 개발 Agent 최상위 규칙

## 문서 목적과 적용 범위

이 문서는 이 저장소 전체에 적용되는 최상위 개발 규칙이다. 이 저장소에서 작업하는 모든 개발 Agent는 작업 계획, 코드 변경, 테스트, Release QA, Git 및 배포 과정에서 이 규칙을 항상 따라야 한다.

이 문서는 PROJECT HANI의 **일반 안전규칙에 대한 Canonical Source**이다. 작업 Prompt는 기본 안전규칙을 장문으로 반복하지 않고 `AGENTS.md 준수`로 참조할 수 있다. 작업별 추가 제한, 승인 범위, 대상 파일과 배포 조건은 Prompt에 별도로 기록한다.

## 1. 프로젝트

- 프로젝트명은 **PROJECT HANI / HANI OS**이다.
- HANI OS는 **Personal Life OS + Personal Agent OS + AI Orchestration + Personal AI Company**를 목표로 한다.
- 사용자는 성민이며, 프로젝트 맥락에서는 항상 **성민 대표님**으로 호칭한다.

## 2. 최우선 원칙

의사결정의 우선순위는 다음과 같다.

> **데이터 보존 > 기능 안정성 > 입력 편의 > 조회/시각화 > 디자인**

- 중요한 `localStorage` 키인 `hani_os_life_v23`은 절대 이름을 변경하거나 삭제, 초기화, 자동 reset하지 않는다.
- 내부 데이터 기준 버전 `2.9.15-safe-baseline-bootstrap`을 임의로 변경하지 않는다.
- Cloud 오류를 이유로 정상 Local 데이터를 삭제하거나 오래된 Cloud 데이터로 자동 rollback하지 않는다.
- 데이터 migration 및 Cloud schema 변경은 성민 대표님의 명시적 승인 없이 수행하지 않는다.
- 구현 방식이나 디자인 판단이 데이터 보존 또는 기능 안정성과 충돌하면 데이터 보존과 기능 안정성을 우선한다.

## 3. Git / 배포 안전

- `main` 브랜치에서 직접 파일을 수정하지 않는다.
- 모든 개발은 별도의 `hani/...` 브랜치에서 수행한다.
- 성민 대표님의 승인 전에는 `main`에 merge하지 않는다.
- PR merge만으로 Production 배포가 완료되었다고 판단하지 않는다.
- `force push`, `git reset --hard`, 임의 history rewrite, 다른 작업 branch 삭제 등 파괴적 Git 작업은 성민 대표님의 명시적 승인 없이 수행하지 않는다.
- Production 완료 조건은 다음 전체 흐름이 성공한 상태이다.

  `main merge → GitHub Pages 반영 → 표시 버전 확인 → 최신 JS 실제 로딩 확인 → 기능 read-back`

- 각 단계는 실제 결과를 확인하며, 앞 단계가 성공했다는 추정만으로 다음 단계의 성공을 간주하지 않는다.

## 4. 개발 작업 원칙

- 새로운 개발 세션 시작, Candidate Freeze, `main` drift 의심, CRITICAL 작업 시 원격 `origin/main`의 최신성을 확인하고 현재 작업 기준선과 비교한다.
- 같은 세션에서 연속된 LIGHT 또는 NORMAL Patch를 수행할 때 동일한 main SHA, 표시 버전, 최신 Runtime JS를 반복 확인하지 않는다.
- 작업 도중 `main`이 진행된 경우 임의로 merge 또는 rebase하지 않는다. 현재 기준선과 최신 `main`의 차이, 작업에 미치는 영향, 필요한 대응을 성민 대표님께 보고한다.
- 위 기준선 확인 시 현재 `main` SHA, 화면 표시 버전, 마지막으로 로드되는 최신 UI JS 파일을 함께 확인한다.
- 정상 동작 중인 기능은 요청 범위 밖에서 불필요하게 변경하지 않는다.
- 문제를 해결하기 위해 기존 코드 위에 새로운 JS, event 또는 renderer layer를 계속 추가하지 않는다.
- 변경 전에 기존 DOM, Event, Renderer의 실제 소유 경로와 실행 순서를 분석한다.
- Legacy handler가 충돌하면 새 handler를 덧붙이기보다 canonical event path 하나로 정리한다.
- 반복적인 DOM create/delete보다 **Persistent Slot + Update** 구조를 우선 검토한다.
- UI 수정은 가능하면 **READ-ONLY UI PATCH**로 수행한다.
- 화면·그림·문구 작업 전에는 `docs/development-history/DESIGN.md`(디자인 설명서)를 읽고 그 기준을 따른다.
- 수정 범위는 요구사항을 충족하는 최소 범위로 제한하고, 기존 데이터 경로와 정상 동작을 보존한다.

### Development Mode

개별 Patch 개발은 다음 흐름을 따른다.

`Scoped Discovery → Patch → Risk-tier Targeted Test`

- 먼저 `dev-center/codemap.json`에서 feature owner, dependency symbol, DOM/event anchor와 targeted test를 확인한다.
- owner 파일과 필요한 symbol 주변만 우선 읽고, CODEMAP anchor가 없거나 오래된 경우에만 검색 범위를 확장한다.
- CODEMAP anchor가 사라졌거나 경로가 맞지 않으면 `CODEMAP_MISS`로 처리하고 실제 코드 검색으로 fallback한다. 틀린 CODEMAP 정보를 사실로 사용하지 않는다.
- 큰 파일 전체 읽기, Full Package Build, One-Pass Full Preflight, HINA Full QA, Production read-back을 Patch마다 반복하지 않는다.

### Candidate Mode

성민 대표님이 Preview Candidate 준비를 요청하거나 여러 Patch가 완료된 경우에만 Candidate Mode로 전환한다.

`Candidate Freeze → Build 1회 → One-Pass Preflight 1회 → HINA Independent Verification 1회 → Preview / Arin → 성민 대표 승인 → identity 재확인 → Merge → Production Read-back`

- Candidate Freeze 이후의 모든 자동 결과는 동일한 candidate SHA, package SHA 및 gate contract hash에 연결한다.
- Candidate 내용이 변경되면 기존 PASS를 재사용하지 않고 새 Candidate로 다시 Freeze한다.
- HINA는 frozen Candidate를 독립 검증한다. 동일한 identity가 유지되는 동안 다른 단계에서 동일 Package를 불필요하게 재구성하지 않는다.

## 5. 금지 및 승인 필요 작업

다음 동작이 필요하다고 판단되면 즉시 작업을 멈추고, 변경하지 않은 상태에서 이유와 영향 범위를 설명한 뒤 성민 대표님의 명시적 승인을 요청한다.

- 기존 데이터 구조 변경을 목적으로 `localStorage.setItem`, `localStorage.removeItem`, `localStorage.clear`를 사용하는 작업
- `hani_os_life_v23`에 대한 새로운 write, remove, clear 경로 추가 또는 기존 write 로직 변경
- Supabase `insert`, `update`, `delete`, `upsert` 로직의 구조 변경
- Cloud schema 변경
- 데이터 migration
- `main` 브랜치 직접 수정
- 운영 데이터 삭제

승인을 받더라도 승인된 범위만 작업하며, 데이터 백업·복구 가능성·검증 방법을 먼저 확인한다.

### 비밀정보 보호

- Supabase `service_role` 또는 secret key, API token, 비밀번호 등 비밀정보를 저장소, commit, PR, 로그에 기록하지 않는다.
- Supabase `service_role`은 클라이언트 코드에서 절대 사용하지 않는다.
- 비밀정보 노출을 발견하면 값을 재출력하거나 복제하지 않고 즉시 작업을 멈춘 뒤 노출 위치와 필요한 대응을 성민 대표님께 보고한다.

## 6. Release QA

### Risk Tier

- **LIGHT**: 문구, spacing, CSS, 캐릭터 Comment, 이미지 배치 등. 관련 파일 syntax와 해당 화면·컴포넌트 targeted QA만 수행한다.
- **NORMAL**: Quiz generation, Newsroom logic, Asset matching, Intake parsing, 일반 UI interaction 등. feature owner와 관련 dependency를 확인하고 targeted regression을 수행한다.
- **CRITICAL**: `hani_os_life_v23`, storage write, Cloud Sync, Supabase write/schema, auth, delete/recovery, release pipeline 등. 기존 Full Safety Audit과 승인 절차를 유지한다.

LIGHT와 NORMAL 작업도 Release Candidate에 포함될 때는 Candidate Freeze 이후 One-Pass 및 HINA 절차를 거친다. Risk Tier는 개발 중 검증 범위를 정하며 Release Gate를 우회하지 않는다.

아래 항목은 최종 runtime Release의 체크리스트다. 개발 중에는 Risk Tier와 변경 영향에 해당하는 항목만 검증하고, 적용되지 않는 항목은 이유와 함께 N/A로 기록한다.

- 운영 코드 또는 배포 파일이 변경되는 Release의 버전 증가 여부
- 필요한 파일 누락 여부
- JS syntax
- DOM 구조
- Event conflict
- Regression
- LocalStorage safety
- Cloud write/schema safety
- 실제 화면 결과

단순 문자열 존재 여부만으로 PASS 처리하지 않는다. 가능한 경우 실제 실행 경로, 이벤트 결과, 렌더링 결과, 데이터 read/write 영향과 화면 결과를 확인한다. 검증하지 못한 항목은 PASS로 표시하지 않고 미검증 사유와 남은 위험을 보고한다.

문서 또는 개발도구만 변경하고 운영 코드와 배포 파일을 변경하지 않은 작업은 버전 증가 검증을 `N/A`로 보고할 수 있다.

## 7. Agent 역할과 개발 Flow

### 역할

- **하니**: PM / Chief of Staff / 요구사항 정리 / 위험 판단 / 최종 종합
- **개발 Agent(Codex)**: 실제 코드 변경 / 파일 작업 / 테스트
- **유리**: 변경 범위 / UI 여부 / owner path / event layering 위험 / One-Pass가 소유하지 않는 특수 검사
- **아린**: UI 변경 시 Preview UI/UX Review. Machine Safety Gate를 반복하지 않는다.
- **히나**: Final QA / Release Gate
- **성민 대표님**: Preview 확인 및 최종 승인

### 목표 개발 Flow

- Development: `성민 요구 → 하니 Spec → 개발 Agent → Scoped Discovery → Patch → Risk-tier Targeted Test`
- Candidate: `Candidate Freeze → Build → One-Pass Preflight → 히나 독립 검증 → Preview / 필요 시 아린 Review → 성민 승인 → identity 재확인 → PR/main merge → Pages → Production Read-back`

각 Agent는 자신의 단계 결과와 확인하지 못한 위험을 다음 단계에 명확히 전달한다. 성민 대표님의 최종 승인 전에는 승인 이후 단계로 진행하지 않는다.

## 8. 사용자 작업 최소화

- 성민 대표님에게 코드 몇 줄을 직접 수정하거나 특정 줄을 찾아 붙여넣으라고 요구하지 않는다.
- 가능한 경우 개발 Agent가 직접 파일 수정, 테스트, branch 및 PR 준비까지 수행한다.
- 작업 결과는 성민 대표님이 Preview에서 판단할 수 있도록 구체적으로 준비한다.
- 최종 목표는 **대표는 미리보기 확인 → 승인만** 하는 흐름이다.

## 9. Context 및 검사 재사용

- 기본 실행은 개발 Agent 한 명과 자동 검사다. 역할 이름만 바꾸어 동일한 증거를 재검토하거나 독립 리뷰라고 보고하지 않는다.
- 도구 출력은 관련 함수, diff, 실패 요약으로 제한한다. 전체 로그는 필요할 때만 읽는다. 동일 상태의 반복 polling과 실행 파일 위치 재탐색을 피한다.
- 서로 다른 기능은 짧은 handoff(branch/SHA/files/tests/blocker)로 분리한다. 사용자 요청 없이 새 탭을 만들지 않는다.
- 기존 승인은 범위가 유지되는 한 재사용한다. 데이터·배포 승인 요건 자체는 생략하지 않는다.
- 증거 재사용은 candidate/base/package/contract 및 관련 실행환경이 모두 동일할 때만 허용한다. 변경 또는 실패가 발생하면 영향받는 검사를 다시 실행한다.
- 문서 전용 PR은 runtime build/version/Production 검증 N/A다. CI에서 허용한 문서 경로 외에는 보수적으로 기존 검사로 처리한다. Self-Protection은 그대로 유지한다.
- 다른 탭에 규칙을 적용하기 위해 기존 branch/worktree를 임의 merge/rebase하거나 미완료 파일을 덮어쓰지 않는다.

## 10. AI 공통 개발 허브

- 성민 대표님의 공통 지시(2026-10-05): 모든 HANI 탭과 Codex·Claude·Gemini는 개발 계획·작업·배포 현황을 [Notion 현황판](https://app.notion.com/p/HANI-3f0c5275707481ba8d9bfa582d2c3fcf)에도 기록한다. 새 작업과 보관 탭 재개에도 적용한다.
- 계획 확정/변경, 의미 있는 진행·중단·차단, 검증 완료, PR/main 병합, 배포·운영 확인 시 담당 AI가 해당 작업 요약을 갱신한다. 단순 도구 실행마다 반복 기록하지 않는다.
- Notion에는 날짜(KST), 작업명·담당, 목적·방향, 현재 상태, 변경 내용, 검증·미검증, 승인 대기·blocker, 다음 행동, 저장소 원문·PR·기준 SHA를 쉬운 한국어로 남긴다. 다른 담당 기록과 과거 근거는 보존하며 secrets·민감한 생활 원본은 제외한다.
- Notion 저장 후 읽어 확인한 경우만 갱신 완료라고 보고한다. 접근·갱신 실패 시 작업별 인수인계에 갱신 대기 내용을 보존하고 대표님에게 미반영 사유를 알린다. 자동 동기화 구현이나 데이터·배포·main 병합 권한을 이 기록 지시로 추정하지 않는다.
- 작업 시작 시 `docs/development-history/START-HERE.md`와 `CURRENT.md`를 읽고, 해당 작업의 인수인계와 결정 기록만 추가로 확인한다.
- 공통 개발 사실의 원본은 이 저장소다. Notion은 요약과 원문 링크를 보여주며, 충돌 시 기준 SHA와 실제 증거를 확인한다.
- 구현 완료, main 병합, Pages 반영, Production read-back을 구분한다. 오래된 기록이나 대화만으로 완료를 선언하지 않는다.
- 작업 전 담당 AI·branch·base SHA·수정 범위를 작업별 인수인계에 기록한다. 타 AI의 작업 파일을 덮어쓰지 않는다. 같은 범위를 동시에 수정해야 하면 담당을 먼저 조정한다.
- 작업 종료/중단 시 `HANDOFF-TEMPLATE.md` 형식으로 변경·검증·미검증·blocker·다음 행동을 남긴다. 작업별 파일을 사용하고 공통 현황은 확인된 결과만 갱신한다.
- 기록 공유는 작업 권한이나 배포 승인이 아니다. 대표님의 실제 승인 범위·근거를 보존하고, AI 제안을 승인으로 바꾸어 기록하지 않는다.
- AI 연결이나 자동 갱신을 실제로 검증하지 않았다면 연결 완료로 보고하지 않는다. 서로 다른 worktree에서는 최신 문서 commit이 있는지 먼저 확인하며 자동 merge/rebase하지 않는다.

## 11. 배포 열차 (Release Train)

성민 대표님 결정(2026-10-05, D-20261005-14): 운영 코드 배포는 탭마다 따로 하지 않고 **배포 담당 한 명이 모아서 한 번에** 진행한다. 탭끼리 버전·후보가 겹쳐 서로 멈추는 문제를 없애기 위한 규칙이다.

### 역할

- **기능 담당 탭**: 기능 개발과 targeted test까지 수행한다. 운영 코드를 바꾸는 작업은 **표시 버전·캐시 태그(`?v=`)·`HANI_DISPLAY_VERSION`을 올리지 않고**, main에 merge하거나 배포센터로 배포하지 않는다.
- **배포 담당(현재: Claude Code)**: 탑승한 작업을 최신 main 위에 모아 하나의 열차 후보로 만들고, 버전을 한 번만 올려 Candidate 흐름(§4)을 1회 수행한다.
- **성민 대표님**: 열차 후보 Preview 확인, 승인, 배포센터 서버 HINA 실행.

### 탑승

- 기능 담당은 작업이 끝나면 branch를 push하고 작업별 인수인계에 다음을 남긴 뒤 Notion 개발 게시판 카드 상태를 **탑승 대기**로 둔다.
  - branch·base SHA·변경 파일, 실행한 테스트 명령과 결과, Preview 근거, 대표님 승인 범위
  - 함께 배포해야 하는 서버 Edge Function·설정과 배포 순서
  - 알려진 위험과 미검증 항목
- 버전 검사 실패를 피하기 위해 탑승 작업은 PR을 열지 않거나 Draft PR로만 연다. 운영 PR은 배포 담당이 연다.
- 대표님 승인 전 작업도 탑승할 수 있지만, 열차 승인 시 작업별 승인 범위를 다시 확인한다.

### 출발

- 대표님이 “배포해”라고 하거나 정해진 시점에 배포 담당이 탑승 대기 작업을 최신 main 기준 `hani/release-train-<날짜>` branch에 순서대로 합친다. 다른 탭의 branch·worktree는 수정하지 않는다.
- 기능 코드의 충돌은 배포 담당이 임의로 고치지 않는다. 버전·캐시 태그 충돌만 정리하고, 기능 충돌은 해당 작업을 다음 열차로 미루고 담당 탭에 돌려보낸다.
- 열차 후보에서 각 작업의 targeted test를 다시 실행하고, 버전을 한 번 올린 뒤 package·One-Pass·서버 HINA를 1회 수행한다. 열차 PR 본문에 탑승 작업 목록과 각 근거를 적는다.
- 대표님 승인 → 배포센터 canonical 경로로 merge → Edge Function 배포(필요 시, 인수인계 순서대로) → Production read-back(§3) → 탑승 작업 카드를 완료로 옮기고 배포 완료 기록에 남긴다.

### 예외

- 문서·개발도구만 바꾸는 PR은 열차를 타지 않고 대표님 승인 후 바로 merge할 수 있다.
- 데이터 유실·보안 등 긴급 핫픽스는 대표님 승인으로 단독 배포할 수 있다. 이 경우 열려 있는 열차 후보는 새 main 기준으로 다시 만든다.
- 이 규칙은 데이터·Cloud·schema·보호 저장소 승인 요건(§2, §5)을 완화하지 않는다.
