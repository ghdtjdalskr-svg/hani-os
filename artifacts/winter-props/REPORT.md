# 12월 사무실 겨울 소품 2개

2026-12-05 KST · 도연 / Codex · 그림 제작 완료, 서윤 화면 적용 대기.
작업 위치 `winter5`, 전달 branch `hani/office-winter-props`, 전달 기준 origin/main 표시 버전 2.9.359. Git 금지 지시에 따라 실제 branch·base SHA·원격 최신성은 조회하지 않았습니다.

| 파일 | 픽셀 크기 | 내용 |
|---|---:|---|
| snowman.png | 72×96 | 투명 PNG, 아래 가운데 접지 |
| menu-board.png | 104×60 | 투명 PNG, 나무 테두리·메뉴 그림 3개, 글자·숫자 없음 |
| snowman-large.png | 384×512 | 같은 눈사람의 큰 원본 |
| menu-board-large.png | 520×300 | 같은 메뉴판의 큰 원본 |
| compare.png | 1200×1120 | 기존 트리·선물과 동일 2배율 비교, 옥상·카페 각각 2배 정적 합성 |
| alpha-check.png | 1200×650 | 밝고 어두운 배경의 가장자리 확인용 |

**레퍼런스:** `assets/office-season/xmas.webp`, `assets/office-props/office-props-sheet-v1.webp`, `assets/building/floor-1f-v2.webp`, `assets/building/floor-5f-217.webp`. 네 파일 모두 built-in image_gen에 스타일 레퍼런스로 직접 전달했습니다. 사용한 프롬프트 전문은 [PROMPTS.txt](PROMPTS.txt)에 있습니다.

**확인:** 큰 원본에서 알파를 보존하는 Lanczos로 최종 PNG를 축소했습니다. 생성 이미지의 저불투명도 외곽 잔상을 정리했고, 투명 픽셀 RGB=0·알파 범위 0~255·요청 크기를 확인했습니다. 밝은/어두운 배경과 실제 바닥 정적 합성을 육안 확인했습니다. 원본 레퍼런스 4개는 작업 전후 SHA-256 일치했습니다. 새 파일은 이 폴더 안에만 작성했으며 운영 코드·기존 assets·시험 파일은 수정하지 않았습니다.

**아쉬운 점·미검증:** 눈사람 명암은 기존 트리보다 조금 더 매끈합니다. 메뉴판 축소본에서는 분필 질감·시나몬 세부가 약해집니다. 그림체의 최종 적합성은 성민 대표님 확인이 필요합니다. 실제 앱·Edge Preview는 실행하지 않았으며 버전/build/Release QA는 그림 전용 작업으로 N/A입니다.

**인계:** 서윤이 기존 시트 빈 칸과 화면에 적용합니다. 합성 좌표는 눈사람 좌상단 (884,694), 아래 가운데 (920,790), 메뉴판 좌상단 (1550,585)입니다. Git·PR·merge·배포는 수행하지 않았습니다. Notion·connector는 이번 작업의 명시적 금지에 따라 사용하지 않았습니다. 이 결과는 화면 반영·배포 승인을 뜻하지 않습니다.
