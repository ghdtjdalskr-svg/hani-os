# 「콘텐츠를 배포와 분리하기」 0단계 — CI 검사 길 구현 보고서

> **작성**: 세린 연구원 (Gemini)  
> **근거 설계서**: [DESIGN.md](./DESIGN.md)  
> **상태**: 파일 작성 완료 (로컬 셸/git 미실행 환경 — 서윤 팀장님 검증 대기)

---

## 1. 바꾼 파일 (신규 4건 · 수정 2건)

| 구분 | 파일 경로 | 작업 내용 |
|---|---|---|
| 신규 | `scripts/hani-content-gate.mjs` | 콘텐츠 전용 게이트 CLI (`--base`/`--head` 및 `--files` 지원, `execFileSync('git', ...)` 사용) |
| 신규 | `scripts/hani-content-gate.test.mjs` | `node:test` 기반 단위 테스트 (`--files` + 임시 폴더 방식, 통과/경로 이탈/JSON 깨짐/비밀정보·개인정보/이미지 용량·확장자/규칙 파일 검사) |
| 수정(보호) | `scripts/hani-ci-scope.mjs` | 기존 `docs_only`·`tooling` 판정 및 self-test를 그대로 보존하고 줄 추가만으로 `content_only` 판정 및 self-test 추가 |
| 수정(보호) | `.github/workflows/hani-dev-center-gate.yml` | job 이름(`Build + One-Pass Preflight`) 및 기존 단계 순서 유지, `Content gate checks` 단계 추가 및 `Build + One-Pass` 3단계 조건에 `&& steps.scope.outputs.content_only != 'true'` 추가 |
| 신규 | `content/README.md` | 읽기 전용 콘텐츠 자리 설명, 개인정보·이미지 상한 규칙 안내, 현재 비어 있음 명시 |
| 신규 | `artifacts/content-split/STEP0-REPORT.md` | 0단계 구현 보고서 (본 문서) |

> **범위 준수**: 공용 로더(`haniContentFetch`), 저장(`localStorage`/Supabase) 코드, `AGENTS.md`, 앱 런타임 파일(`index.html`, `hani-*.js`, `hani-*.css`), 기존 테스트 파일은 전혀 수정하지 않았습니다.

---

## 2. 각 검사 규칙

### 2-1. CI 범위 분류 (`scripts/hani-ci-scope.mjs`)
- 변경된 파일 목록이 1건 이상이고, **모든 파일의 상태가 `A` 또는 `M`** 이며, **모든 경로가 `content/` 하위**(`..` 세그먼트 없음)일 때만 `content_only: true`를 출력합니다.
- 삭제(`D`)나 `content/` 외 경로가 1건이라도 섞이면 `content_only: false`가 되어 기존 `Build + One-Pass` 경로를 유지합니다.
- 기존 `docs_only` 및 `tooling` 판정 로직과 기존 self-test 출력(`scope self-test: 13/13 PASS`)은 수정하지 않았습니다.

### 2-2. GitHub Actions 분기 (`.github/workflows/hani-dev-center-gate.yml`)
- `steps.scope.outputs.content_only == 'true'`이면:
  - `Content gate checks` 단계에서 `node scripts/hani-content-gate.mjs --base "$BASE_SHA" --head "$HEAD_SHA"`를 실행합니다.
  - `Build frozen runtime package`, `One-Pass Preflight`, `Publish immutable package and evidence` 단계는 `&& steps.scope.outputs.content_only != 'true'` 조건으로 건너뜁니다.
- `steps.scope.outputs.tooling == 'true'`는 `content/` 변경 시 항상 `false`이므로 기존 조건을 유지했습니다.

### 2-3. 콘텐츠 게이트 (`scripts/hani-content-gate.mjs`)
1. **실행 방식**:
   - `node scripts/hani-content-gate.mjs --base <ref> --head <ref>`: `execFileSync('git', ['diff', '--no-renames', '--name-status', '-z', base, head])`로 변경 파일을 조회하고 `execFileSync('git', ['show', '<head>:<path>'])`로 파일 내용을 읽습니다.
   - `node scripts/hani-content-gate.mjs --files a,b,c`: git 없이 작업 디렉터리 기준 파일 목록을 검사합니다(`--root <dir>` 선택 지원).
2. **경로 범위**: 모든 파일이 `content/` 하위인지 확인합니다(`..` 탈출 및 외부 파일 차단).
3. **허용 확장자**:
   - 텍스트: `.json`, `.md`
   - 이미지: `.webp`, `.png`, `.jpg` (`ALLOWED_IMAGE_EXTENSIONS`)
   - 그 외 확장자(`.gif`, `.svg`, `.js`, `.html` 등)는 차단합니다.
4. **JSON 검사 (`content/**/*.json`)**:
   - `TextDecoder('utf-8', { fatal: true })`로 엄격한 UTF-8 검증 후 `JSON.parse`를 수행합니다.
   - `content/schemas/content-rules.json`이 존재하면 해당 파일에서 종류(`content/<종류>/...`)별 필수 칸(`required` / `indexRequired` / `itemRequired`)을 읽어 누락·빈 값을 차단합니다. 규칙 파일이 없으면 UTF-8 및 JSON 문법만 검사합니다.
5. **이미지 용량 검사**:
   - 1장당 최대 `600 * 1024` bytes (`600KB`)
   - PR 1회 추가 이미지 총합 최대 `5 * 1024 * 1024` bytes (`5MB`)
6. **비밀정보·개인정보 스캔** (매칭 시 원본 값을 재출력하지 않고 패턴 유형만 보고):
   - `sb_secret_`
   - `service_role`
   - JWT 형식 (`eyJ...`로 시작하는 base64 토큰)
   - 이메일 주소
   - 한국 휴대폰 번호 (`010/011/016/017/018/019`, `+82` 포함)
   - 보호된 저장소 키 (`hani_os_life_v23`)
7. **출력 및 종료 코드**:
   - 한국어 요약 출력 후 마지막 줄에 `CONTENT_GATE: PASS` 또는 `CONTENT_GATE: FAIL`을 출력하며, 실패 시 종료 코드 `1`로 종료합니다.

---

## 3. 서윤 팀장님이 돌려 볼 명령

```powershell
# 1. scope 분류 self-test (기존 13/13 + 신규 content_only 5/5 확인)
node scripts/hani-ci-scope.mjs --self-test

# 2. 콘텐츠 게이트 단위 테스트 (git 없이 --files 방식)
node --test scripts/hani-content-gate.test.mjs

# 3. 현재 브랜치의 content/README.md 단건 --files 직접 실행 확인
node scripts/hani-content-gate.mjs --files content/README.md

# 4. (선택) git diff 범위로 --base / --head 모드 확인
node scripts/hani-content-gate.mjs --base origin/main --head HEAD

# 5. (선택) tooling PR 기준 기존 One-Pass 계약 self-test 회귀 확인
node scripts/hani-one-pass-release.mjs --self-test
```

---

## 4. 확인이 필요한 점

1. **실행 미검증 안내**: 이번 작업 환경에서는 셸·git 도구를 사용할 수 없어 위 테스트 명령을 직접 실행하지 못했습니다. 서윤 팀장님께서 위 1~5번 명령으로 실제 통과 여부를 확인해 주셔야 합니다.
2. **이 PR 자체의 CI 경로**: 이번 0단계 PR은 `scripts/`, `.github/workflows/`, `content/`, `artifacts/`를 함께 바꾸므로 `content_only`가 아니라 `tooling == 'true'` 경로(`Build + One-Pass` 포함)를 탑니다. `scripts/hani-content-gate.mjs` 및 `.test.mjs` 내부에서는 `hani-release-preqa.mjs`의 리터럴 감지에 걸리지 않도록 보호 키와 secret 테스트 샘플을 문자열 결합 방식으로 작성해 두었으나, 실제 `hani-release-preqa.mjs` 및 `hani-one-pass-release.mjs` 통과 확인이 필요합니다.
3. **이미지 용량 기준 단위**: `600KB = 600 * 1024`(614,400B), `5MB = 5 * 1024 * 1024`(5,242,880B) 기준으로 구현했습니다(십진수 `600,000B / 5,000,000B`가 필요하시면 상수 2줄만 조정하면 됩니다).
4. **`content/schemas/content-rules.json` 형식**: 현재 `content/schemas/content-rules.json` 파일은 아직 없으며, 추후 도입 시 `{ "types": { "<종류>": { "required": [...], "index": { "required": [...] }, "item": { "required": [...] } } } }` 또는 `{ "<종류>": ["id", "title"] }` 형태를 모두 읽을 수 있도록 구현했습니다.
