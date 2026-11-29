# 단체 장면 4·5·6호 초안 보고

- **작성**: 세린 연구원 (Gemini · AI플랫폼개발실)
- **산출물**: `docs/drafts/group-scenes-4-6-v1.json` (운영 JS/CSS/HTML 및 `spatial-contract-v4.json` 미수정)
- **기준 스키마**: `data/hani-building/spatial-contract-v4.json`의 기존 단체 장면 3종(`group-terrace-lunch`, `group-evening-cinema`, `group-naeun-fitness`)과 동일한 필드 구성 적용

## 장면별 정리

| 호 | ID / 제목 | 시간 (평일) | 장소 (floorId / roomId / anchors) | 멤버 (required / optional) | 고른 이유 |
|---|---|---|---|---|---|
| 4호 | `group-rooftop-badminton` (옥상 배드민턴) | `15:00~16:00` | `5f` / `event_roof` (`rooftop_event_slot_2`, `3`, `4`, `5`) | **required**: `sooyeon` / **optional**: `naeun`, `dohyun`, `minji` | `phase4-3-group-scenes-v1.json`의 `group-rooftop-badminton` 기반. 15:00~16:30 오후 쉬는 시간 중 앞쪽 1시간으로 잡아 기존 12:00 점심·18:00 시네마·18:30 운동과 `crossFloorSeconds: 5400` 쿨다운 충돌을 피함. `phase4-3-slots-v1.json`의 2:2 마주 보는 옥상 슬롯 4개를 1인 1앵커로 배치. |
| 5호 | `group-cafe-coffee-break` (1층 카페 커피 브레이크) | `10:30~11:30` | `1f` / `cafe` (`lobby-nw`, `lobby-ne`, `lobby-sw`, `lobby-se`) | **required**: `jieun` / **optional**: `daon`, `taeo`(채원), `serin` | 기존 3종(5F 테라스·크리에이티브 시네마·피트니스)과 방·시간 모두 겹치지 않는 1F 카페 소파 4석 활용. 오전 스탠드업 이후 가벼운 휴식 시간대이며, 기존 단체 장면에 아직 참여하지 않았던 재무실·기업솔루션·개발실 멤버 4명을 배정. |
| 6호 | `group-lounge-teatime` (4층 라운지 티타임) | `16:30~17:30` | `4f` / `mir_nook` (`lounge-armchair`, `hani-side`, `lounge-center`, `lounge-east`) | **required**: `hani` / **optional**: `gaeun`, `ieum`, `mir` | 기존 3종 및 4·5호와 방·시간 모두 비겹침. 4F 라운지 좌석 4개를 1인 1앵커로 사용하며, 4F 전략기획실·비서실·미르가 함께 쉬는 늦은 오후 티타임으로 구성. (미르는 음용 대신 향기·분위기 관찰 대사로 반영) |

## 정합성 확인 메모

- **멤버·시간대 충돌 없음**: 1~6호 전체 시간대가 겹치지 않으며(기존 3·1호 `18:00~18:45`·`18:30~19:30` 제외, 해당 둘은 멤버 비겹침), `seongmin`·어린이·동물 제외 및 `spatial-contract-v4.json` 실제 `active` ID만 사용.
- **앵커 참고**: 5호(`lobby-*`)와 6호(`lounge-*`, `hani-side`) 앵커는 `spatial-contract-v4.json`에 등록 완료 상태이며, 4호(`rooftop_event_slot_2~5`)는 `docs/drafts/phase4-3-slots-v1.json`의 설계 슬롯이므로 운영 연결 시 해당 4개 슬롯 등록이 함께 필요함.
- **대사 규칙 준수**: `beats` 키 `gather`/`exercise`/`finish` 유지, 전 대사 22자 이내, 금지 소재(금액·운동 강요·개구리·외모·연애·회장님) 미포함, `go`에 실제 장소 이름(`옥상`, `1층 카페`, `4층 라운지`) 포함.
