# 대공사 4-3 단체 장면 1호 「나은의 운동 모임」 구현 보고서

- **작성자**: 세린 연구원(Gemini, 개발 담당)
- **대상 작업**: `docs/drafts/phase4-3-group-scenes-v1.json`의 `group-naeun-fitness` 구현
- **비고**: 현재 환경에는 셸 및 Git 도구가 제공되지 않아 파일 읽기/쓰기만 수행했으며, 구문 검증·테스트 실행·브라우저 미리보기·커밋은 서윤 팀장님 확인이 필요합니다.

---

## 1. 고른 방식과 이유

### 채택 경로: `creative` 층 `visitRules` + `visitPlan` 프로그램 예약 경로
새 엔진, 새 타이머(`setInterval`), 새 이벤트 핸들러, 새 JS 파일을 만들지 않고 **`data/hani-building/spatial-contract-v4.json`의 `creative.visitRules` 선언과 `hani-office-live.js`의 `visitPlan` · `snapshot` · 기존 말풍선 경로**를 그대로 확장했습니다.

- **적합성**: 목표 장소가 라이프·크리에이티브 층(`creative`, 5F) `fitness` 방이고, 기존 피트니스/스트레칭 포즈 분기(`pose`의 `/fit|stretch|pilates/` 및 `treadmill` 처리)와 `hani-office-live.css`의 `.hani-office-actor[data-pose^="exercise"]` 소품 숨김 규칙이 이미 `creative` `visitRules` 이벤트에 연결되어 있습니다.
- **`shifts`/면접 방식 대비 장점**:
  - `shifts`는 1층 로비·카페 교대 전담이고, 면접/방문자 경로는 외부 게스트 스폰·호스트 페어링 구조라 2F/3F 직원이 함께 `5F`로 이동해 각자 기존 앵커 4개를 나눠 쓰는 단체 모임에는 맞지 않습니다.
  - `visitPlan`은 이미 canon `path`/`slot`/`excursion`/`reserve`/`programOutings`/`programCompatible`로 전 층 이동 용량, 정적 홈 충돌, 연속 `clearSweep`(20px/24px) 안전성을 보장합니다.
- **그룹을 1개 다인 이벤트(`creativeGroup: true`)로 묶은 설계 이유**:
  - 기존 `visitPlan`은 1인당 1개 이벤트로 예약했으나, `transitCapacity`(`hani-office-live.js` 1721줄)가 경유 층(4F)에서 동시에 이동하는 단위를 `c.units <= 2 && c.groups <= 1`로 제한하므로 4명이 별도 이벤트로 출발하면 예약이 거절됩니다. 1개 다인 이벤트(`people` 3~4명)로 묶으면 `c.units = 1, c.groups = 1`로 경유 층 제한을 통과하고 `programCompatible`의 ±15분 양보도 한 번에 적용됩니다.
  - `fit_treadmill_a/b`(x≈14.35%)로 가는 경로가 `fit_mat_b`(x≈32.00%, y≈86.29%)를 5.5~19.4px(`24px` 미만) 스치므로, `travelOrder(e.people, 'outbound')`와 `travelOrder(e.people, 'inbound')`를 사용해 **입장 시에는 러닝머신 참가자가 통과·도착한 뒤 매트 참가자가 착석하고, 퇴장 시에는 매트 참가자가 먼저 빠진 뒤 러닝머신 참가자가 출발**하도록 순서를 맞췄습니다.
  - 기존 `event.group`은 `blockPlan` 동행 수다 덮어쓰기(2720~2723, 2795~2798줄)가 소유하고 있으므로, 충돌을 피하기 위해 `creativeGroup: true` 플래그로 분리했습니다.

---

## 2. 바꾼 곳 (파일 및 줄 번호)

- `hani-office-live.css`: 변경 없음 (기존 `.hani-office-actor[data-pose^="exercise"]` 규칙 그대로 사용)

### `data/hani-building/spatial-contract-v4.json`
- **3592–3662줄**: `creative` 층 `visitRules` 배열 끝에 `group-naeun-fitness` 규칙 추가 (기존 규칙들의 시간/속성 미변경)
  - `priority`: `60` (기존 야간 피트니스 규칙 `40`보다 먼저 예약)
  - `who`: `required: ["naeun"]`, `optional: ["arin", "seoyun", "yuri"]`, `minParticipants: 3`, `maxParticipants: 4`
  - `when`: `days: "weekday"`, `timeWindows: [["18:30", "19:30"]]`
  - `trigger`: `{ "mode": "deterministic_slot" }`
  - `where.anchors`: `["fit_mat_a", "fit_mat_b", "fit_treadmill_a", "fit_treadmill_b"]` (4인 기준 `naeun`→`fit_mat_a`, `arin`→`fit_mat_b`, `seoyun`→`fit_treadmill_a`, `yuri`→`fit_treadmill_b`)
  - `durationSeconds`: `[480, 720]`, `go`: `"피트니스 운동 모임 가는 중"`
  - `beats`: `docs/drafts/phase4-3-group-scenes-v1.json`의 `gather` · `exercise` · `finish` 참가자별 대사(전부 22자 이하, 업무 대화 없음) 반영

### `hani-office-live.js`
- **2551–2660줄 (`visitPlan`)**:
  - `rules`를 `(b.priority || 0) - (a.priority || 0)` 내림차순으로 안정 정렬해 `priority: 60` 규칙이 먼저 슬롯을 확보하도록 변경.
  - `rule.who?.required?.length || rule.beats` 분기 추가: 필수 인원 존재 여부와 `minParticipants`~`maxParticipants` 확인, 18시 이후 `lateWorkers`(`seoyun`) 제외 예외(그룹 규칙에 한해 허용), `travelOrder` 기반 `outbound` 교차 대기 + FIFO 레그 직렬화 및 `inbound` 순차 복귀, `reserve(e, ledger, allowed)` 호출.
  - 그룹·솔로 분기 모두 `roomPeopleCount`(층 `maxVisible: 4` 기준, 이벤트 수 대신 실제 인원수 합산)와 `anchorTaken`(동일 앵커 중복 배정 방지) 검사 적용.
- **2662–2674줄 (`creativeGroupPhase`)**:
  - `[performStart, performEnd]` 구간을 **모이기(`gather`, 초반 `max(8, N*2.5)`초) → 같이 운동(`exercise`, 본 운동) → 마무리(`finish`, 종료 직전 `N*2.8`초)** 3개 비트로 분할하고, `finish` 구간에서 참가자별 2.8초 간격 순차 발화(`speaker`, `line`, `key`) 계산.
- **2717–2724줄 (`snapshot` — `AT_PLACE` 대사)**:
  - `event.creativeGroup`일 때 현재 비트(`gather`/`exercise`/`finish`, 종료 후 복귀 대기 시 `finish` 유지)에 맞는 참가자별 대사 적용.
- **2734–2741줄 (`snapshot` — 동기화 포즈)**:
  - `gather`/`finish` 비트에서는 `standing` 유지.
  - `exercise` 비트에서만 운동 포즈 적용: 매트(`fit_mat_a`, `fit_mat_b`)는 `Math.floor((seconds - groupPhase.gatherEnd) / 1.6) % 2`로 `seed(p.id)` 오프셋을 제거해 **같은 박자(`exercise` / `exercise-b`)로 동기화**, 러닝머신(`fit_treadmill_a`, `fit_treadmill_b`)은 `Math.floor((seconds - groupPhase.gatherEnd) * 3) % 2`로 `walk-a` / `walk-b` 제자리 달리기. (`reducedMotion` 시 매트는 `exercise`, 러닝머신은 `standing`)
- **2781줄 (`snapshot`)**:
  - `e.creativeGroup` 이벤트가 `signatures`/`gatheringPhrases` 루프에 의해 대사가 덮어써지지 않도록 `if(e.creativeGroup||seconds<e.performStart||seconds>=e.performEnd)continue;` 가드 추가.
- **2832–2835줄 (`snapshot` 반환값)**:
  - `finish` 비트 중 현재 층에 도착해 정지한 발화자가 있을 때 `groupScene` 메타데이터(`id`, `floor`, `speaker`, `line`, `key`) 반환.
- **2947, 2970줄 (`phoneActions`)**:
  - 모바일 요약 라벨에 운동 모임 이동(`운동하러 감|운동 모임감|운동 이동`) 및 운동 중 상태(`운동 하는중|몸 풀기|기지개 켜기|같이 운동|자세 잡기|...`) 패턴 추가.
- **4782, 4907, 4933, 4980줄**:
  - `fitStatusLabels`, `scheduleFloorBubble`, `bubbleText`, `showBubble`에 `bubbleSelection?.groupScene` / `floorSnapshot?.groupScene` 연동(기존 `kidsVisit` · `staffChat`과 동일한 말풍선 표시 및 충돌 회피, 고정 `2800ms` 유지).
- **5427–5438, 5457, 5507줄 (`updateGroupSceneBubble`, `updateBuilding`)**:
  - 기존 `updateBuilding` 루프(200ms) 안에서 `updateGroupSceneBubble()`을 호출해 `finish` 비트 동안 4명의 마무리 대사를 2.8초 간격으로 순차 표시 (`nextKey === layoutKey` 조기 반환 경로와 레이아웃 갱신 경로 양쪽 모두 호출). 새 `setInterval`이나 이벤트 리스너 추가 없음.

---

## 3. 장면 시각을 정하는 규칙

1. **요일 제한**: `when.days = "weekday"` — KST 기준 평일(월~금)에만 예약되며, 주말(토·일)에는 건너뜁니다.
2. **허용 시간창**: `18:30~19:30` KST (`begin = 66600`, `end = 70200`).
3. **결정적 시작 시각 선택 (`visitPlan` 2573–2581줄)**:
   - 일자별 시드 `seed(day + '|group-naeun-fitness|stay')`로 머무는 시간 `stay`를 `480~720`초(8~12분) 사이로 결정합니다.
   - 기본 시작 시각 `baseStart`는 `18:45~19:00` 사이 정분(minute) 슬롯으로 선택합니다 (`18:30` + `900`초 + `seed(day + '|group-naeun-fitness|slot') % slotSpan`의 분 단위 내림).
     - `18:45~19:00`을 기본 앵커로 잡은 이유: 선행 규칙인 `creative-1650-fit`(`16:50~17:50`, `crossFloorSeconds: 5400`)의 90분 쿨다운(~18:38)과 겹치지 않으면서도 전체 모임(이동 포함 약 9~13분)이 `19:30` 이전에 안정적으로 끝나도록 하기 위함입니다.
   - 만약 `baseStart`가 기존 `locked` 공식 일정(저녁/심야 `night-*`, `sig-*` 등)과 물리·시간 충돌이 나면 `baseStart + 60, baseStart - 60, baseStart + 120, baseStart - 120 ...` 순으로 `18:30~19:30` 범위 내 1분 간격으로 폴백 탐색합니다.
4. **기존 장면 시간 무변경**:
   - 기존 `visitRules`(`creative-evening-fit`, `creative-eve-fit`, `creative-eve-cinema` 등, 모두 `priority: 40`)의 시간창·쿨다운·규칙 정의는 수정하지 않았습니다.
   - `group-naeun-fitness`(`priority: 60`)가 먼저 예약된 뒤, 기존 규칙들은 원래 쿨다운(`5400`초)과 `creative` 층 `maxVisible: 4`·빈 앵커 검사를 거쳐 남는 시간대에 자연스럽게 배치됩니다.

---

## 4. 확인이 필요한 점 (서윤 팀장님 검증 요청 목록)

현재 환경에서 셸·Node·브라우저를 실행할 수 없어 아래 항목은 아직 직접 실행 검증하지 못했습니다.

1. **JSON / JS 구문 및 정적 검증**:
   - `data/hani-building/spatial-contract-v4.json` 파싱 오류 여부
   - `hani-office-live.js` 구문 검사(`node --check hani-office-live.js`)
2. **기존 테스트 스위트 및 예약 무결성**:
   - `dev-center/codemap.json`의 `living-office` 대상 테스트 실행
   - 평일 18:30~19:30 KST 시뮬레이션 시 `group-naeun-fitness` 1일 1회 정상 생성, 4인(`naeun`, `arin`, `seoyun`, `yuri`) 출근/동행 시 `reserve()` 통과, 일부 인원 결근(3인) 시 정상 동작, `clearSweep` 및 `transitCapacity` 위반 없음 확인
   - 기존 `creative-evening-fit`, `creative-eve-fit`, `creative-eve-cinema` 및 낮 시간대 장면 시간대가 변경/누락되지 않았는지 확인
3. **브라우저 화면 · 애니메이션 · 말풍선 실사 확인**:
   - `모이기` 이동 중 `fit_mat_b` 앞 통로에서 러닝머신 참가자와 매트 참가자가 겹치거나 멈춤 오류가 없는지 확인
   - `같이 운동` 구간에서 `fit_mat_a`·`fit_mat_b` 두 캐릭터의 `exercise` / `exercise-b` 전환 박자가 일치하는지 확인 (시트 열 4·5 미반영 상태에서는 `standing` 폴백 동작 확인)
   - `마무리` 구간(`performEnd` 직전 약 11.2초)에서 4명의 마무리 대사가 2.8초 간격으로 차례로 말풍선에 뜨고 닫히는지, 모바일 화면에서 라벨이 겹치지 않는지 확인
4. **금지 사항 자가 점검 완료**:
   - `localStorage`·Cloud 쓰기 변경 없음 / 신규 이벤트 핸들러 없음 / 신규 `setInterval` 없음 / 신규 JS 파일 없음 / 기존 장면 시간 수정 없음 / 허용된 파일 외 수정 없음.

---

## 3차 (서윤 엔진 수정 후)

### 서윤 팀장님 엔진 수정 사항 및 결과
- **경로 대기 위치 변경**: 양보하는 사람이 경로 중간 노드에 서 있지 않고, 자기 책상(출발 자리)에서 기다렸다가 출발하도록 수정.
- **노드 통과 간격 확대**: 공유 노드 간 시간 간격을 `0.2초`에서 `0.4초`로 확대.
- **인원 규칙 복원**: 다른 프로그램의 인원 제한 규칙은 원래대로 복원.
- **실행 결과**: 평일 5일 중 **5/5 모두 성사** 확인.

### 단체 장면 2·3호 초안 요약 (`docs/drafts/group-scenes-2-3-v1.json`)
- **2호 `group-terrace-lunch` (「테라스 점심 수다」)**: 평일 `12:00~13:00`, `5f` `terrace` (`rooftop_table_slot_2`, `3`, `4`, `6` — 1인당 1앵커, `base-lunch`의 `slot_1` 회피). 필수 `sooyeon` + 선택 `hina`, `sua`, `yuna` (3~4인, `priority: 60`, `360~540초`).
- **3호 `group-evening-cinema` (「퇴근 전 영화 한 편 미리보기」)**: 평일 `18:00~18:45`, `creative` `library_cinema` (`cinema_sofa_a`, `cinema_sofa_b`, `lib_study_a`, `lib_study_b` — 1인당 1앵커). 필수 `minji` + 선택 `haru`, `dohyun`, `yoonseul` (3~4인, `priority: 55`, `360~480초`, 1호 `18:30~19:30`과 인원·시간 분리).
- **규칙 점검**: 회장님(`seongmin`) 제외, `beats`(`gather`/`exercise`/`finish`) 22자 이내 밝은 말투 및 금지어(금액·운동 강요·개구리·외모·연애) 미포함. (셸/노드 미제공 환경으로 구문·시뮬레이션 실행 검증은 서윤 팀장님 확인 필요)
