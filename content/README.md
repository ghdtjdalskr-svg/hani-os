# HANI OS 콘텐츠 폴더 (`content/`)

이 폴더는 앱 코드 배포(버전 증가·런타임 빌드) 없이 올리는 **읽기 전용 정적 콘텐츠 자리**입니다.

## 현재 상태

- `releases/history-v1.json` — 개발 히스토리 (2.9.334부터)
- `reports/` — 개발보고서 목록과 본문
- `newsroom-4cut/` — 시황 4컷 **6호부터** (2.9.381부터). 1~5호는 `assets/`에 그대로 있어요.
- `toons/` — 하니툰 **새 화부터** (2.9.381부터). 기존 화는 `assets/`에 그대로 있어요.

## 시황 4컷 새 호 올리기

1. 그림을 `content/newsroom-4cut/<이름>.webp`로 넣어요 (600KB 이하).
2. `content/newsroom-4cut/issues.json`의 `issues` 배열에 한 호를 추가해요. 칸은 `assets/data/newsroom-4cut/issues.json`과 같아요 (`number`, `publishDate`, `week`, `image`, `title`, `alt`, `facts`…).
3. 앱은 `assets` 목록에 없는 **새 번호만** 이 파일에서 더해요. `publishDate`가 되면(한국 시간) 저절로 보여요.

## 하니툰 새 화 올리기

1. 그림을 `content/toons/<이름>.webp`, 썸네일을 `content/toons/thumb/<이름>.webp`로 넣어요. 한 장이 600KB를 넘으면 여러 조각(`parts`)으로 나눠요.
2. `content/toons/hani-toons-v1.json`(`{"v":1,"items":[…]}`)에 한 화를 추가해요. 칸은 `assets/data/hani-toons-v1.json`과 같아요.
3. 앱은 `assets`에 없는 **새 id만** 더해요.

두 경우 모두 이 폴더만 바꾸는 PR이라 앱 버전을 올리지 않아요. 파일이 없거나 깨져도 앱은 기존 호·화를 그대로 보여 줘요.

## 준수 규칙

- **개인정보·비밀정보 금지**: 이메일 주소, 휴대폰 번호, API 키, 토큰, 내부 저장소 키 등 민감한 정보는 절대 포함할 수 없습니다.
- **JSON 규격**: 모든 `.json` 파일은 UTF-8 인코딩과 유효한 JSON 문법을 지켜야 하며, `content/schemas/content-rules.json`이 존재하면 해당 종류의 필수 칸 규칙을 충족해야 합니다.
- **이미지 상한**: `.webp`, `.png`, `.jpg` 확장자만 허용되며, **1장당 최대 600KB**, **PR 1회 추가 용량 총합 최대 5MB**로 제한됩니다.
