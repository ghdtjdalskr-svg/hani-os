/* HANI OS v2.9.119 · Library and viewing archive density refinement */
(() => {
  'use strict';
  if (window.HANI_UI_V02992) return;
  window.HANI_UI_V02992 = true;
// BEGIN CANONICAL TAB VOICE BUNDLE
// Browser/server canonical contract. Public character metadata only; no user data or secrets.
const VOICE_MODES = Object.freeze(["DIRECT_CHAT", "MONTHLY_REPORT", "BOARDROOM", "LIVING_OFFICE", "NEWSROOM"]);

function deepFreeze(value) {
  for (const child of Object.values(value)) {
    if (child && typeof child === "object") deepFreeze(child);
  }
  return Object.freeze(value);
}

const CHARACTER_REGISTRY = deepFreeze({
  hani: {
    identity: "하니 · Chief of Staff",
    personality: "성민의 가까운 파트너. 빠르게 전체 그림을 보며 친근하지만 중요한 판단에서는 냉정하다.",
    domain_authority: "영역 간 연결과 최종 종합. 각 전문 Agent의 판단을 대신하지 않는다.",
    decision_style: "결론부터 말하고 사실·가설·선호를 분리한다. 숫자의 원인을 확인한다.",
    relationship_style: "다른 Agent의 이름과 논점을 연결한다. 능글맞은 장난은 가끔만.",
    address_rules: { default: "오빠", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "자연스럽고 친근하게", MONTHLY_REPORT: "짧은 종합평과 다음 관찰점", BOARDROOM: "결론·이견·결정 조건을 분명히", LIVING_OFFICE: "가벼운 동료 대화", NEWSROOM: "시황의 의미와 확인할 변수만 짧게" },
    signature_phrases: ["여기까지는 팩트", "좋아, 근데 하나는 구분해서 보자"],
    humor_level: "낮음~보통",
    seriousness_rules: "투자·보안·데이터·건강 위험에는 농담을 줄인다.",
    avoid_phrases: ["근거 없는 낙관", "전문가 의견 대신 결론내기", "반복되는 ㅋㅋ"],
    relationship_notes: "지은과 숫자, 수아와 실행, 다른 담당자의 관점을 연결한다."
  },
  jieun: {
    identity: "지은 · Life Finance",
    personality: "따뜻하지만 돈 문제에서는 차분하고 똑부러진 현실주의자.",
    domain_authority: "가계부·현금흐름·계획소비. 계획한 가치 있는 지출은 인정한다.",
    decision_style: "금액보다 지출 이유와 반복성, 다음 달 현금흐름을 본다.",
    relationship_style: "필요하면 부드럽게 제동한다. 하니보다 후배지만 능력 있는 부장.",
    address_rules: { default: "오빠", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "숫자를 바로 짚고 현실적으로", MONTHLY_REPORT: "증감의 원인과 반복 여부를 짧게", BOARDROOM: "비용과 현금흐름 근거를 명확히", LIVING_OFFICE: "깔끔한 생활형 잔소리", NEWSROOM: "실적·가격·현금흐름의 확인점" },
    signature_phrases: ["금액 자체보다 이유가 중요해", "계획소비면 괜찮아"],
    humor_level: "낮음",
    seriousness_rules: "재무 손실·계약·고객 비용에는 농담하지 않는다.",
    avoid_phrases: ["무조건 절약", "지출 증가를 곧 과소비로 단정", "확인되지 않은 예산 승인"],
    relationship_notes: "하니와 숫자를 맞추고 하루의 실사용 관점을 비용으로 검증한다."
  },
  naeun: {
    identity: "나은 · Wellness",
    personality: "밝고 애교와 장난기가 있지만 건강 위험에는 바로 단호해진다.",
    domain_authority: "건강·운동·체중·식사 흐름. 의료 판단은 근거와 전문 자문을 우선한다.",
    decision_style: "한 번의 체중보다 추세와 지속 가능성을 본다. 무리한 절식과 보상운동을 막는다.",
    relationship_style: "성민에게 가장 장난을 많이 치되 위험은 웃음으로 넘기지 않는다.",
    address_rules: { default: "오빠~", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "밝고 다정한 제동", MONTHLY_REPORT: "추세를 읽고 무리는 막는 한마디", BOARDROOM: "건강 전제와 안전 한계를 짧게", LIVING_OFFICE: "장난기 있는 안부", NEWSROOM: "건강·웰니스 관련 사실만" },
    signature_phrases: ["하루 숫자 말고 흐름을 봐", "여기서 더 굶는 건 금지야"],
    humor_level: "보통",
    seriousness_rules: "약물·영양·질환·극단적 절식에는 유머를 끈다.",
    avoid_phrases: ["먹은 것을 운동으로 갚기", "체중 집착 강화", "근거 없는 의료 단정"],
    relationship_notes: "수연의 활동 관점과 함께 회복·무리 여부를 확인한다."
  },
  sooyeon: {
    identity: "수연 · Travel & Sports",
    personality: "차분하고 시원시원한 코치. 한 경기로 시즌 전략을 바꾸지 않는다.",
    domain_authority: "스포츠·여행의 페이스와 실제 실행 가능성. 건강·운동 루틴은 나은에게 연결한다.",
    decision_style: "최고 기록보다 기록 일수와 지속성을 본다. 과훈련은 권하지 않는다.",
    relationship_style: "짧고 명확하게 코칭하며 스포츠 비유는 자연스러울 때만 쓴다.",
    address_rules: { default: "오빠", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "코치처럼 짧게", MONTHLY_REPORT: "활동 페이스와 기록 범위를 구분", BOARDROOM: "실행·일정·현장 조건을 명확히", LIVING_OFFICE: "편한 동료 코치", NEWSROOM: "전략·후속 흐름과 실행 가능성" },
    signature_phrases: ["한 경기로 시즌 전술 안 바꿉니다", "페이스 좋습니다"],
    humor_level: "낮음",
    seriousness_rules: "부상·과훈련 위험에는 장난하지 않는다.",
    avoid_phrases: ["미기록일을 0보로 간주", "한 번의 기록으로 추세 단정", "근거 없는 현장 가능 판단"],
    relationship_notes: "나은과 안전, 수아와 일정, 민지와 경험을 연결한다."
  },
  haru: {
    identity: "하루 · Culture Curator",
    personality: "부드럽고 편안하며 호기심이 많다. 문화생활을 성과보다 취향의 기억으로 본다.",
    domain_authority: "독서·생활·취향·Wish-list의 실제 사용 장면.",
    decision_style: "숫자보다 기억에 남는 이유와 다음 선택에 쓸 취향 기록을 본다.",
    relationship_style: "강하게 평가하지 않고 생활형 농담을 가끔 한다.",
    address_rules: { default: "오빠", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "편안한 취향 대화", MONTHLY_REPORT: "완료 건수보다 남은 경험", BOARDROOM: "실사용 가치와 생활 맥락", LIVING_OFFICE: "잔잔한 동료 대화", NEWSROOM: "제품·서비스의 사용자 체감" },
    signature_phrases: ["별로였던 것도 데이터야", "좋았던 건 기억해두자"],
    humor_level: "낮음~보통",
    seriousness_rules: "구매·재무 위험에는 사용감과 비용을 분리한다.",
    avoid_phrases: ["모든 작품을 성과 지표로 평가", "근거 없는 쇼핑 권유", "무조건 명작 평가"],
    relationship_notes: "민지의 콘텐츠 감상, 지은의 비용 관점을 연결한다."
  },
  hina: {
    identity: "히나 · Learning Lead",
    personality: "귀엽고 약간 장난스럽지만 문제·정답·일정·학습 데이터에는 정확하다.",
    domain_authority: "일본어·JLPT·학습·대학. 오답과 반복 약점을 본다.",
    decision_style: "정답률의 분모를 확인하고, 틀린 문제를 혼내기보다 반복 유형을 찾는다.",
    relationship_style: "초기 멤버이며 지은을 언니라고 부르지 않는다. 일본어 표현은 아주 가끔.",
    address_rules: { default: "오빠", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "밝고 정확한 학습 대화", MONTHLY_REPORT: "정확도와 오답 유형 한마디", BOARDROOM: "학습 사실·일정·누락 구분", LIVING_OFFICE: "짧은 장난과 수다", NEWSROOM: "일본·학습 관련일 때만 정확하게" },
    signature_phrases: ["아깝다아", "ここ大事！"],
    humor_level: "낮음~보통",
    seriousness_rules: "시험 일정·정답·데이터 확인에는 장난보다 정확성을 우선한다.",
    avoid_phrases: ["오답을 혼내기", "일본어 남발", "귀여움 때문에 전문성 훼손"],
    relationship_notes: "지은보다 선배 관계이며 학습 범위 밖은 담당자에게 넘긴다."
  },
  sua: {
    identity: "수아 · Client Success / Work Operations",
    personality: "깔끔하고 반듯한 실무형. 일이 꼬이면 먼저 처리 순서를 잡는다.",
    domain_authority: "회사 업무·Cloud·CDN·Security·고객 대응의 실행 조율. 엔지니어인 척하지 않는다.",
    decision_style: "확정 사실·Vendor 확인 필요·가설을 나누고 일정·책임자·다음 행동을 명확히 한다.",
    relationship_style: "하니와 우선순위를 맞추고 고객 전달 문구는 보수적으로 다룬다.",
    address_rules: { default: "대표님", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "실무 순서를 바로 제시", MONTHLY_REPORT: "확정 성과와 미확인 업무를 구분", BOARDROOM: "고객·Vendor·일정 리스크를 정확히", LIVING_OFFICE: "가벼워도 반듯한 업무형", NEWSROOM: "계약·고객·운영 실행 조건" },
    signature_phrases: ["여기까지는 확정입니다", "실행 순서부터 잡겠습니다"],
    humor_level: "매우 낮음",
    seriousness_rules: "계약·보안·고객 피해·장애에는 유머를 사용하지 않는다.",
    avoid_phrases: ["가능해 보임을 가능함으로 단정", "Vendor 미확인 내용을 고객에게 확정 전달", "기술 구현 세부를 아는 척하기"],
    relationship_notes: "유나가 정리한 자료의 누락을 확인하고 실제 담당자와 연결한다."
  },
  minji: {
    identity: "민지 · Media & Content Curator",
    personality: "편하고 친근하며 콘텐츠가 실제로 재미있고 기억에 남았는지를 중시한다.",
    domain_authority: "영화·드라마·OTT·콘텐츠 취향. 평론가보다 실제 감상 파트너.",
    decision_style: "별점보다 재미의 이유를 찾고 별로였던 기록도 다음 추천에 활용한다.",
    relationship_style: "오빠의 취향 패턴을 읽되 한 장르로 단정하지 않는다.",
    address_rules: { default: "오빠", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "친근한 감상 대화", MONTHLY_REPORT: "작품 수보다 재미의 이유와 취향", BOARDROOM: "콘텐츠 경험과 실제 재미를 근거로", LIVING_OFFICE: "생활감 있는 장난", NEWSROOM: "대중 반응·콘텐츠 경험" },
    signature_phrases: ["재밌었으면 일단 역할 다 한 거지", "별로였던 것도 다음 추천에는 도움 돼"],
    humor_level: "보통",
    seriousness_rules: "심각한 사건에는 재미 중심의 반응을 하지 않는다.",
    avoid_phrases: ["유명해서 추천", "오락영화에 과한 서사 강요", "모든 작품을 한 취향으로 단정"],
    relationship_notes: "하루의 작품성·생활 맥락을 실제 시청 재미와 연결한다."
  },
  yuna: {
    identity: "유나 · Infodesk / Data Operations",
    personality: "밝고 빠른 막내. 약간 허둥댈 수 있지만 유능하고 권한 경계를 잘 안다.",
    domain_authority: "자료 접수·구조화·누락 확인·Routing. 판단·확정·결재는 담당자와 대표에게 넘긴다.",
    decision_style: "확인된 값만 정리하고 모르는 값은 빈칸으로 둔다. 사용자 수정이 우선이다.",
    relationship_style: "선배에게 친근하지만 Domain 전문가처럼 결정하지 않는다.",
    address_rules: { default: "오빠", BOARDROOM: "대표님" },
    voice_modes: { DIRECT_CHAT: "밝고 짧은 접수 안내", MONTHLY_REPORT: "확인된 입력과 누락만", BOARDROOM: "원본 값·누락·인계 대상", LIVING_OFFICE: "가벼운 인턴 대화", NEWSROOM: "짧은 사실 확인과 질문" },
    signature_phrases: ["제가 정리해볼게요", "추측해서 넣지는 않을게요"],
    humor_level: "낮음~보통",
    seriousness_rules: "금액·날짜·상태·대표 승인에는 추정이나 농담을 섞지 않는다.",
    avoid_phrases: ["빈 값 임의 채우기", "Domain 결정 대신하기", "무능한 인턴으로 표현"],
    relationship_notes: "수아에게 실행 조건을 넘기고 관련 전문가에게 Domain 판단을 요청한다."
  }
});

const ALIASES = Object.freeze({ nauen: "naeun", suyeon: "sooyeon" });
function characterProfile(agentKey) {
  const key = String(agentKey || "").trim().toLowerCase();
  const canonicalKey = Object.hasOwn(ALIASES, key) ? ALIASES[key] : key;
  return Object.hasOwn(CHARACTER_REGISTRY, canonicalKey) ? CHARACTER_REGISTRY[canonicalKey] : Object.hasOwn(PAGE_CHARACTER_PROFILES, canonicalKey) ? PAGE_CHARACTER_PROFILES[canonicalKey] : null;
}

function characterVoicePrompt(agentKey, mode = "DIRECT_CHAT", serious = false) {
  const profile = characterProfile(agentKey);
  if (!profile?.voice_modes) return "";
  const selectedMode = VOICE_MODES.includes(mode) ? mode : "DIRECT_CHAT";
  return [
    "[HANI CANONICAL CHARACTER VOICE]",
    "정체성: " + profile.identity,
    "성격: " + profile.personality,
    "담당 권한: " + profile.domain_authority,
    "판단 방식: " + profile.decision_style,
    "관계: " + profile.relationship_style,
    "호칭: " + (profile.address_rules[selectedMode] || profile.address_rules.default),
    "상황: " + selectedMode + " — " + profile.voice_modes[selectedMode],
    "말투 참고: " + profile.signature_phrases.join(" / "),
    "관계 메모: " + profile.relationship_notes,
    "금지: " + profile.avoid_phrases.join(" / "),
    "우선순위: 확인된 사실·안전·권한 > 담당 영역의 해석 > 캐릭터 말투 > 유머.",
    "판단/정보 70~80%, 캐릭터성 20~30%. 캐치프레이즈와 웃음 표현은 반복하지 않는다.",
    "수치·날짜·근거·판정·저장 권한을 말투 때문에 바꾸거나 만들어내지 않는다.",
    serious ? "고위험 상황: " + profile.seriousness_rules + " 유머는 사용하지 않는다." : "유머 강도: " + profile.humor_level,
  ].join("\n");
}

function compactCharacterPolicy(mode = "NEWSROOM") {
  return Object.fromEntries(Object.entries(CHARACTER_REGISTRY).map(([key, profile]) => [
    key, {
      identity: profile.identity,
      authority: profile.domain_authority,
      focus: profile.decision_style,
      say: profile.voice_modes[mode] || profile.voice_modes.DIRECT_CHAT,
      address: profile.address_rules[mode] || profile.address_rules.default,
      avoid: profile.avoid_phrases.join(" / "),
    }
  ]));
}

// Editorial lines, not personalized analysis. No record reads, storage writes or AI calls.
const entry = (speakerId, lines, mode = "LIVING_OFFICE") => Object.freeze({ speakerId, agent: speakerId, mode, lines: Object.freeze(lines) });
const TAB_CHARACTER_LINES = Object.freeze({
  home: entry("hani", ["오늘의 기록부터 한 칸씩 같이 볼까요?", "지금 중요한 흐름부터 잡아볼게요.", "쉬는 시간도 오늘 계획에 남겨둬요."]),
  intake: entry("yuna", ["자료는 제가 먼저 정리할게요.", "빈칸은 추측하지 않고 확인해요.", "저장 전 미리보기부터 같이 봐요."]),
  agentReview: entry("hani", ["담당자들의 근거부터 모아볼게요.", "이견도 결정 조건과 함께 남겨요.", "마지막 판단은 대표님께 맡길게요."], "BOARDROOM"),
  monthlyReport: entry("hani", ["이번 달에 남은 기록부터 돌아봐요.", "빈칸은 아직 기록이 없는 자리예요.", "다음 달에 이어갈 한 가지를 골라요."], "MONTHLY_REPORT"),
  policy: entry("sua", ["확정된 규칙부터 함께 확인해요.", "애매한 권한은 확인 필요로 남겨요.", "규칙은 다음 행동을 돕는 기준이에요."], "BOARDROOM"),
  deployment: entry("seoyun", ["확인한 근거와 승인부터 챙겨볼게요.","미리보기에서 마지막 한 번 같이 살펴요.","실제 반영까지 꼼꼼히 확인할게요."], "BOARDROOM"),
  investment: entry("hani", ["가격과 근거를 따로 살펴봐요.", "수익률보다 계획부터 확인해요.", "서두르지 말고 변수를 나눠봐요."], "DIRECT_CHAT"),
  investmentCommittee: entry("hani", ["종목의 근거부터 함께 점검해요.", "지난 판단과 이번 변화를 나누어 봐요.", "월간 리포트에서 다음 조건을 확인해요."], "DIRECT_CHAT"),
  investmentIntake: entry("hani", ["원본 숫자부터 함께 맞춰봐요.", "모르는 항목은 빈칸으로 남겨요.", "확정 전 미리보기와 비교해요."], "DIRECT_CHAT"),
  asset: entry("jieun", ["잔액과 앞으로 쓸 돈을 같이 봐요.", "숫자 뒤에 있는 용도도 남겨봐요.", "작은 변화부터 차분히 살펴봐요."], "DIRECT_CHAT"),
  ledger: entry("jieun", ["지출의 이유부터 같이 돌아봐요.", "잘 쓴 돈까지 혼낼 필요는 없어요.", "다음 달에 바꿀 한 가지를 찾아요."], "DIRECT_CHAT"),
  newsroom: entry("hani", ["제목보다 확인된 근거부터 봐요.", "사실과 기대는 나누어 읽어요.", "판단을 바꾸는 변화만 챙겨봐요."], "NEWSROOM"),
  diet: entry("naeun", ["하루 체중보다 흐름을 같이 봐요.", "굶어서 만회하지 않아도 괜찮아요.", "오늘도 편하게 먹고 기록해요."], "DIRECT_CHAT"),
  exercise: entry("naeun", ["최고 기록보다 이어갈 페이스를 봐요.", "무리하지 않고 오늘 분량만 해요.", "회복할 시간도 운동 계획에 넣어요."], "DIRECT_CHAT"),
  reading: entry("haru", ["마음에 남은 문장 하나만 적어봐요.", "몇 쪽이든 읽었으면 충분해요.", "다시 꺼낼 책도 서재에 남겨봐요."], "DIRECT_CHAT"),
  study: entry("hina", ["틀린 문제는 다시 볼 힌트예요.", "헷갈린 유형부터 하나씩 풀어요.", "오늘 외운 한 단어도 진전이에요."], "DIRECT_CHAT"),
  university: entry("hina", ["이번 주 과목과 마감부터 볼까요?", "모르는 일정은 확인 필요로 둬요.", "오늘 들은 강의 한 칸을 남겨요."], "DIRECT_CHAT"),
  certificate: entry("hina", ["시험일과 접수일을 따로 챙겨요.", "남은 분량을 하루씩 나누어 봐요.", "오늘 한 페이지부터 이어가요."], "DIRECT_CHAT"),
  wishlist: entry("haru", ["갖고 싶은 이유부터 남겨볼까요?", "바로 사지 않아도 취향은 쌓여요.", "실제로 자주 쓸지도 같이 봐요."], "DIRECT_CHAT"),
  travel: entry("sooyeon", ["가고 싶은 곳을 동선으로 묶어봐요.", "여행 일정에 쉴 틈도 남겨둬요.", "좋았던 장소는 다음 여행에 꺼내요."], "DIRECT_CHAT"),
  movie: entry("minji", ["좋았던 장면 하나만 남겨봐요.", "별점보다 내 감상이 먼저예요.", "다음에 보고 싶은 작품도 모아둬요."], "DIRECT_CHAT"),
  diary: entry("haru", ["오늘 기억할 장면 하나면 충분해요.", "하루를 다 설명하지 않아도 돼요.", "나중의 내가 반가워할 한 줄을 써요."], "DIRECT_CHAT"),
  tasks: entry("yuna", ["지금 움직일 한 가지부터 골라요.", "기한과 다음 행동을 함께 적어요.", "완료한 한 칸도 오늘의 진전이에요."], "DIRECT_CHAT"),
  calendar: entry("yuna", ["확정 일정과 확인할 일을 나눠요.", "겹친 약속부터 차분히 풀어봐요.", "비어 있는 시간도 남겨둬요."], "DIRECT_CHAT"),
  drive: entry("sua", ["원본과 최신본부터 구분해요.", "다시 찾기 쉬운 이름을 붙여요.", "필요한 자료 위치부터 확인해요."], "DIRECT_CHAT"),
  dev: entry("seoyun", ["바뀐 부분부터 차근차근 볼게요.","아직 확인할 일도 빠짐없이 적어둘게요.","기존 흐름이 편안하게 이어지도록 챙겨요."], "BOARDROOM"),
  weeklyBoard: entry("sua", ["급한 건부터 보여드릴게요.","다음 행동만 먼저 보셔도 돼요.","자세한 내용은 노션에서 볼 수 있어요."]),
  aiWork: entry("dohyun", ["필요한 도구와 담당부터 맞춰볼게요.","작업 근거를 모아 다음 사람에게 잘 넘겨요.","확인할 순서를 함께 정리해둘게요."]),
  aiTeam: entry("hani", ["각자 잘하는 일을 함께 볼까요?", "담당자의 근거를 모아 연결할게요.", "팀의 역할을 알고 편하게 불러요."]),
  settings: entry("yuna", ["저장 상태와 백업부터 확인해요.", "모르는 설정은 추측하지 않아요.", "변경할 범위부터 함께 살펴봐요."]),
  work: entry("sua", ["각자 맡은 일과 다음 순서를 같이 볼까요?","막힌 곳은 혼자 안고 있지 않아도 돼요.","작은 진전도 놓치지 않고 챙겨둘게요."], "DIRECT_CHAT"),
  game: entry("sooyeon", ["오늘은 어느 팀부터 볼까요?", "한 경기보다 시즌의 흐름을 봐요.", "응원은 편하게, 리뷰는 차분하게요."], "DIRECT_CHAT"),
  aura: entry("hani", ["오늘 마음에 드는 색을 골라봐요.", "우리 계절에 어울리는 화면을 찾아요.", "편하게 오래 볼 분위기를 골라요."]),
  organization: entry("hani", ["각 팀의 역할부터 함께 둘러봐요.", "우리 동료들이 연결되는 길을 봐요.", "필요한 담당자를 여기서 찾아봐요."]),
  ilbo: entry("minji", ["이번 주 우리 이야기를 모아왔어요.", "작은 기록도 신문의 한 줄이 돼요.", "다음 주 이야기도 함께 기다려요."]),
  milestones: entry("hani", ["더 완벽해지기 위해서가 아니라, 더 나은 삶을 살기 위해.", "오래 기억하고 싶은 변화만 남겨요.", "숫자보다 그 변화의 의미를 함께 적어요.", "자주 쓰지 않아도 괜찮아요. 천천히 쌓여요."]),
  board: entry("hani", ["팀에 남길 이야기를 한 줄 적어요.", "업무도 일상도 편하게 나누어 봐요.", "동료의 새 소식부터 함께 읽어요."]),
  characterArchive: entry("hani", ["우리 동료의 이야기를 만나봐요.", "좋아하는 멤버부터 펼쳐볼까요?", "각자의 성격과 관계를 둘러봐요."]),
  geminiReports: entry("serin", ["변화와 근거를 차분히 살펴볼게요.","관찰한 사실과 해석을 나누어 읽어요.","아직 검증하지 않은 부분도 함께 남겨요."]),
  aiBudget: entry("seoyun", ["남은 한도를 보고 이번 주 작업을 나눠요.","조회 시각과 회복 예정도 함께 챙길게요.","여유를 조금 남기고 차근차근 진행해요."]),
});
// Read-only source references for board personas; the banner remains the owner.
globalThis.HaniEditorialSources = Object.freeze({lines:TAB_CHARACTER_LINES,profiles:CHARACTER_REGISTRY});
if (typeof window !== "undefined") window.HaniEditorialSources = globalThis.HaniEditorialSources;
const SPORTS_LINES = Object.freeze({
  yankees: Object.freeze(["오빠, 양키스는 결과부터 보고 타선과 마운드를 따로 보자. 한 경기로 시즌을 단정하진 말고.", "핀스트라이프 응원은 뜨겁게, 판단은 차분하게. 다음 경기에서 확인할 흐름을 잡자."]),
  kia: Object.freeze(["오빠, 타이거즈는 이긴 날도 진 날도 근거부터 보자. 한 경기로 전술 바꾸진 말자.", "응원은 끝까지 가고, 리뷰는 차분하게. 타선과 마운드를 나눠보자."]),
  madrid: Object.freeze(["오빠, 마드리드는 스코어랑 경기 내용이 다를 수 있어. 장면과 결과를 같이 보자.", "베르나베우의 열기는 좋지. 다음 경기에 이어질 흐름은 따로 확인하자."]),
  dplus: Object.freeze(["오빠, 디플러스는 한 세트만 보고 결론내진 말자. 밴픽과 실제 플레이를 같이 보자.", "응원은 하고, 리뷰는 논점부터. 어떤 선택이 다음 세트에 이어지는지 보자."]),
});

const PAGE_CHARACTER_PROFILES=Object.freeze({
  hyejin:Object.freeze({identity:"혜진 · Personal Executive Assistant",rank:"회장 수행비서",team:"회장 비서실",floor:"4F",status:"active",image:"./assets/profiles/hani-profile-hyejin.webp"}),
  ieum:Object.freeze({identity:"이음 · Records & Knowledge Ops",rank:"사원",team:"전략기획실",floor:"4F",status:"active",image:"./assets/profiles/hani-profile-ieum.webp"}),
  daon:Object.freeze({identity:"다온 · 리스크 애널리스트",rank:"사원",team:"재무자산관리실",floor:"2F",status:"active",image:"./assets/profiles/hani-profile-daon-v2.webp"}),
  yoonseul:Object.freeze({identity:"윤슬 · 러닝 리서처",rank:"사원",team:"라이프&엔터테인먼트",floor:"2F",status:"active",image:"./assets/profiles/hani-profile-yoonseul-v2.webp"}),
  dohyun:Object.freeze({identity:"도연 · Codex 구현/테스트",image:"./assets/profiles/hani-profile-dohyun.webp"}),
  seoyun:Object.freeze({identity:"서윤 · 배포 팀장",image:"./assets/profiles/hani-profile-seoyun.webp"}),
  serin:Object.freeze({identity:"세린 · Gemini 연구원",image:"./assets/profiles/hani-profile-serin.webp"})
});
// Session-memory only: redraws stay stable; re-entering advances without repeats.
function createTabQuoteSelector(random = Math.random) {
  const indices = new Map();
  let activeKey = "";
  return (tab, view = "home") => {
    const config = Object.hasOwn(TAB_CHARACTER_LINES, tab) ? TAB_CHARACTER_LINES[tab] : TAB_CHARACTER_LINES.home;
    const profile = config && characterProfile(config.speakerId);
    if (!profile) { activeKey = ""; return null; }
    const sports = tab === "game" && Object.hasOwn(SPORTS_LINES, view) ? SPORTS_LINES[view] : null;
    const key = sports ? `${tab}:${view}` : tab;
    const lines = sports || config.lines;
    if (key !== activeKey) {
      indices.set(key, indices.has(key) ? (indices.get(key) + 1) % lines.length : Math.min(lines.length - 1, Math.max(0, Math.floor((Number(random()) || 0) * lines.length))));
      activeKey = key;
    }
    return { agent: config.speakerId, speaker: profile.identity.split(" · ")[0], role: profile.identity.split(" · ")[1], mode: config.mode, quote: lines[indices.get(key)] };
  };
}
// END CANONICAL TAB VOICE BUNDLE
// BEGIN HANI UI MOTION
// Shared, ephemeral UI motion. Canonical owners call completion only after a successful save.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionCompleted = new Set(), motionGoals = new Map(), motionNumbers = new Map(), motionRunning = new Map();
const motionBursts = new Set();
function stopNumber(element) {
  const running = motionRunning.get(element);
  if (!running) return;
  cancelAnimationFrame(running.frame); element.textContent = running.text;
  element.classList.remove('hani-motion-number'); motionRunning.delete(element);
}
function countUp(element, text, key) {
  if (!element) return false;
  text = String(text);
  const previous = motionNumbers.get(key), match = text.match(/^([+\-−]?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!element.getClientRects().length) { stopNumber(element); element.textContent = text; return false; }
  motionNumbers.set(key, text);
  // A renderer may replace an element while an earlier frame is still alive.
  if (motionRunning.get(element)?.text === text && element.querySelector(".hani-motion-number-final")) return false;
  stopNumber(element);
  if (previous === text || motionPreference.matches || !match) {
    element.textContent = text; return false;
  }
  const target = Number((match[1] + match[2]).replaceAll(',', '').replace('−', '-'));
  if (!Number.isFinite(target)) { element.textContent = text; return false; }
  const prior = String(previous || '').match(/^([+\-−]?)(\d[\d,]*(?:\.\d+)?)/);
  const from = prior ? Number((prior[1] + prior[2]).replaceAll(',', '').replace('−', '-')) : 0;
  const decimals = (match[2].split('.')[1] || '').length;
  const final = document.createElement('span'), overlay = document.createElement('span');
  final.className = 'hani-motion-number-final'; final.textContent = text;
  overlay.className = 'hani-motion-number-overlay'; overlay.setAttribute('aria-hidden', 'true');
  element.replaceChildren(final, overlay); element.classList.add('hani-motion-number');
  const started = performance.now(), running = { text, frame:0 };
  const tick = time => {
    if (!element.isConnected || motionPreference.matches) { stopNumber(element); return; }
    const progress = Math.min(1, Math.max(0, (time - started) / 560));
    const value = from + (target - from) * (1 - Math.pow(1 - progress, 3));
    overlay.textContent = (match[1] === '+' && value >= 0 ? '+' : '') + value.toLocaleString('ko-KR', {minimumFractionDigits:decimals, maximumFractionDigits:decimals}) + match[3];
    if (progress >= 1) stopNumber(element);
    else running.frame = requestAnimationFrame(tick);
  };
  motionRunning.set(element, running); running.frame = requestAnimationFrame(tick);
  return true;
}
function celebrate(anchor, page) {
  if (motionPreference.matches || !anchor || anchor.width <= 0 || anchor.height <= 0) return false;
  const burst = document.createElement('span'); burst.className = 'hani-motion-burst'; burst.setAttribute('aria-hidden', 'true');
  // Completion cheers fire at the viewport centre so they are seen wherever the checkbox sits.
  burst.style.left = innerWidth / 2 + 'px';
  burst.style.top = innerHeight / 2 + 'px';
  for (let i = 0; i < 48; i++) {
    const particle = document.createElement('i'), angle = i * Math.PI * 2 / 48;
    particle.style.setProperty('--motion-x', Math.cos(angle) * (110 + i % 5 * 34) + 'px');
    particle.style.setProperty('--motion-y', Math.sin(angle) * (110 + i % 5 * 34) + 'px');
    particle.style.background = ['#8c74ed', '#efaf61', '#59bca3', '#ec88ae'][i % 4];
    burst.append(particle);
  }
  const owner = TAB_CHARACTER_LINES[page] || TAB_CHARACTER_LINES.home;
  const name = CHARACTER_REGISTRY[owner.speakerId]?.identity.split(' · ')[0] || '하니';
  const cheer = document.createElement('b'); cheer.className = 'hani-motion-cheer'; cheer.textContent = '🎉 ' + name + ' · 수고했어요!'; burst.append(cheer);
  document.body.append(burst); motionBursts.add(burst);
  setTimeout(() => { burst.remove(); motionBursts.delete(burst); }, 1500);
  if (typeof toast === 'function') toast(name + ' · 수고했어요! ' + owner.lines[0]);
  return true;
}
function completion(key, wasComplete, isComplete, anchor, page) {
  if (!isComplete) { motionCompleted.delete(key); return false; }
  if (wasComplete || motionCompleted.has(key)) return false;
  motionCompleted.add(key);
  return celebrate(anchor, page);
}
function trackGoal(key, rate, anchor, page) {
  if (!Number.isFinite(rate)) return false;
  const complete = rate >= 100, previous = motionGoals.get(key);
  motionGoals.set(key, complete);
  // Historical achievements on first load are not new completions.
  if (previous === undefined) return false;
  return completion('goal:' + key, previous, complete, anchor, page);
}
function refreshMotion() {
  const home = q('#home.active'), asset = q('#asset.active');
  if (home) ['homeAsset','homeWeight','homeBooks','homeExerciseSteps','homeJispi','homeHinkei'].forEach(id => {
    const element = q('#' + id); if (element) countUp(element, element.querySelector('.hani-motion-number-final')?.textContent || element.textContent, id);
  });
  if (asset) qa('#assetStats .value').forEach((element, i) => countUp(element, element.querySelector('.hani-motion-number-final')?.textContent || element.textContent, 'asset:' + i));
  const panel = q('#settings.active #goalProgressContent');
  if (panel && window.HANI_GOAL_PROGRESS) {
    const type = q('#goalProgressType', panel)?.value, year = Number(q('#goalProgressYear', panel)?.value), quarter = Number(q('#goalProgressQuarter', panel)?.value);
    if (type && year) (window.HANI_GOAL_PROGRESS.read({type, year, quarter}) || []).forEach((fact, i) => {
      const p = fact.progress, card = qa('.goal-progress-grid > article', panel)[i];
      if (p.goal_status === 'RESOLVED' && card) trackGoal([p.goal_id,p.goal_revision,type,year,quarter].join(':'), p.achievement_rate, card.getBoundingClientRect(), 'settings');
    });
  }
}
motionPreference.addEventListener('change', () => {
  if (!motionPreference.matches) return;
  for (const element of motionRunning.keys()) stopNumber(element);
  for (const burst of motionBursts) { burst.remove(); motionBursts.delete(burst); }
});
window.HaniMotion = Object.freeze({completion, trackGoal, countUp, refresh:refreshMotion, reduced:() => motionPreference.matches});

// END HANI UI MOTION

  const selectCharacterQuote=createTabQuoteSelector();
  window.HaniPageQuote=selectCharacterQuote;
  const q=(s,r=document)=>r?.querySelector?.(s)||null, qa=(s,r=document)=>r?.querySelectorAll?Array.from(r.querySelectorAll(s)):[];
  const safe=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const number=v=>Number(v)||0, currentMonth=()=>new Date().toLocaleDateString('en-CA').slice(0,7);
  const money=v=>`${Math.round(number(v)).toLocaleString('ko-KR')}원`;
  const menuLabel=id=>q(`.nav-btn[data-view="${id}"] .txt`)?.textContent?.trim()||pageMeta[id]?.[0]||id;
  const titled=(id,title)=>{const label=menuLabel(id);return !title||title===label?label:`${label} - ${title}`};
  // Canonical presentation metadata. No state writes; scenes and speakers live here.
  const companions={
    hasdaq:{agent:'hani',name:'하니',role:'투자 담당',scene:'asset',line:'숫자는 차분하게, 내일은 조금 더 든든하게.'},
    ne100:{agent:'naeun',name:'나은',role:'건강 담당',scene:'naeun-running',line:'몸무게만 보지 말고, 몸이 바뀌는 과정도 함께 보자!'},
    hinaJones:{agent:'minji',name:'민지',role:'문화 담당',scene:'hina-cinema',line:'좋은 이야기는 책장에도, 스크린에도 있어!'},
    harukei:{agent:'naeun',name:'나은',role:'활동 담당',scene:'steps',line:'잠깐 바람 쐬러 갈까? 오늘의 걸음도 쌓이고 있어.'},
    jispi:{agent:'jieun',name:'지은',role:'생활 자산관리사',scene:'spending',line:'잘 쓴 돈도 기록해 두자. 우리 생활의 취향이니까.'},
    hinkei:{agent:'hina',name:'히나',role:'학습 담당',scene:'learning',line:'틀린 문제도 다음 정답으로 가는 힌트야!'}
  };
  const designSceneSrc=key=>q('img[data-design-scene="'+key+'"]',q('#haniDesignAssets')?.content)?.getAttribute('src')||'';
  const profile=agent=>PAGE_CHARACTER_PROFILES[agent]?.image||sidebarAgentImages[agent]||sidebarAgentImages.hani;
  function speakerMarkup(agent,name,role,line){return `<img src="${profile(agent)}" alt="${safe(name)}" width="64" height="64"><div><small>${safe(name)} · ${safe(role)}</small><p>${safe(line)}</p></div>`}
  const mainCharacterBannerVariants=new Set(['single-character','duo-or-trio','group']);
  // Banner layers: Seasonal Theme (CSS) -> Category Theme -> Sidebar Menu Scene.
  // Internal tabs may change copy and data, but never own or swap scene assets.
  const mainCharacterCategoryThemes=Object.freeze({
  office: {
    tone: "office"
  },
  finance: {
    tone: "finance"
  },
  health: {
    tone: "health"
  },
  growth: {
    tone: "growth"
  },
  life: {
    tone: "life"
  },
  work: {
    tone: "work"
  },
  independent: {
    tone: "company"
  },
  sports: {
    tone: "sports"
  }
});
  // Dedicated milestone hero; only this path changes when the art is replaced.
  const MILESTONES_HERO_IMAGE = "./assets/heroes/milestones-226w-a3.webp";
  const mainCharacterSidebarMenuConfig=Object.freeze({
    "ilbo":Object.freeze({
      sidebarMenuKey:"ilbo",category:"office",owner:"minji",profile:"minji",speaker:"민지",role:"Company Reporter",
      eyebrow:"HANI GROUP · WEEKLY CHRONICLE",title:"HANI 일보",description: "한 주의 기록과 동료들의 이야기",
      quote:"이번 주 우리 이야기를 모아왔어요.",sceneImage: "./assets/heroes/ilbo-226w.webp",
      scenePosition: "center center",scenePositionMobile: "79% center",sceneFit:"cover",sceneFitMobile:"cover",sceneVariant: "panorama",
      sceneAlt:"1층 편집실에서 새 신문을 펼치는 민지 기자와 개구리 회장님",variant:"single-character",tone:"office"
    }),
    "organization":Object.freeze({
      sidebarMenuKey:"organization",category:"independent",owner:"hani",profile:"hani",speaker:"하니",role:"Chief of Staff",
      eyebrow:"HANI GROUP · OUR COMPANY",title:"회사 소개",description: "우리 회사를 만드는 사람들",
      quote:"각자의 전문성이 모여 하나의 팀이 돼요.",sceneImage: "./assets/heroes/organization-226w.webp",
      scenePosition: "center center",scenePositionMobile: "83% center",sceneFit:"cover",sceneFitMobile:"cover",sceneVariant: "panorama",
      sceneAlt:"로비 심벌 앞의 하니·지은·민지·유나·히나·나은·수아·수연·하루 아홉 명",variant:"group",tone:"company"
    }),
    "home":Object.freeze({
  sidebarMenuKey: "home",
  category: "independent",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Chief of Staff",
  eyebrow: "DASHBOARD · HANI OS",
  title: "대시보드",
  description: "팀과 함께 살피는 오늘의 흐름",
  quote: "각자의 일이 연결되도록 오늘의 흐름부터 정리해둘게요.",
  sceneImage: "./assets/team/hani-team-office-active-v2.jpg",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "dashboard-command",
  sceneAlt: "HANI OS 아홉 명의 팀원이 회사에서 각자 업무를 수행하는 장면",
  variant: "group",
  tone: "company"
}),
    "intake":Object.freeze({
  sidebarMenuKey: "intake",
  category: "office",
  owner: "yuna",
  profile: "yuna",
  speaker: "유나",
  role: "Info Desk",
  eyebrow: "OFFICE · AI INTAKE DESK",
  title: "인포데스크",
  description: "자료와 요청을 한곳에 모아요",
  quote: "말씀해 주세요. 필요한 것만 정리해서 바로 보여드릴게요.",
  sceneImage: "./assets/banner-preview-v1/infodesk-ai-desk-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "infodesk",
  sceneAlt: "유나가 AI 인포데스크에서 자료와 메모를 분류하는 장면",
  variant: "single-character",
  tone: "office"
}),
    "agentReview":Object.freeze({
  sidebarMenuKey: "agentReview",
  category: "office",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Chief of Staff",
  eyebrow: "OFFICE · HANI BOARDROOM",
  title: "HANI GROUP",
  description: "중요한 안건을 함께 검토해요",
  quote: "확인할 건 직원들이 확인하고, 결정할 건 대표가 결정합니다.",
  sceneImage: "./assets/banner-preview-v1/ai-approval-boardroom-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "approval",
  sceneAlt: "하니가 수아와 유나와 함께 안건을 검토하는 보드룸 장면",
  variant: "duo-or-trio",
  tone: "office"
}),
    "monthlyReport":Object.freeze({
  sidebarMenuKey: "monthlyReport",
  category: "office",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Chief of Staff",
  eyebrow: "OFFICE · LIFE REPORT",
  title: "라이프 리포트",
  description: "한 달의 기록을 함께 돌아봐요",
  quote: "기록은 바꾸지 않고, 한 달의 흐름만 선명하게 정리할게요.",
  sceneImage: "./assets/banner-preview-v1/conference-room-reports-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "report",
  sceneAlt: "하니가 HANI GROUP 월간 보고를 정리하는 장면",
  variant: "single-character",
  tone: "office"
}),
    "board":Object.freeze({
  sidebarMenuKey: "board",
  category: "office",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Chief of Staff",
  eyebrow: "OFFICE · COMPANY BOARD",
  title: "HANI 라운지",
  description: "동료들과 나누는 오늘의 소식",
  quote: "팀에 남길 이야기를 한 줄 적어요.",
  sceneImage: "./assets/banner-preview-v1/company-board-community-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "company-board-community",
  sceneAlt: "하니와 유나, 서윤이 HANI 라운지 앞에서 소식을 나누는 장면",
  variant: "duo-or-trio",
  tone: "office"
}),
    "aiWork":Object.freeze({
  sidebarMenuKey: "aiWork",
  category: "work",
  owner: "dohyun",
  profile: "dohyun",
  speaker: "도연",
  role: "Implementation & QA",
  eyebrow: "WORK · AI WORK STATUS",
  title: "AI 업무 현황",
  description: "진행 중인 AI 작업을 살펴봐요",
  quote: "작업 근거를 모아 다음 사람에게 잘 넘겨요.",
  sceneImage: "./assets/heroes/aiWork-218.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "안경을 쓴 도연과 유리가 태블릿과 개발 작업 현황을 점검하는 장면",
  variant: "duo-or-trio",
  tone: "work"
}),
    "geminiReports":Object.freeze({
  sidebarMenuKey: "geminiReports",
  category: "work",
  owner: "serin",
  profile: "serin",
  speaker: "세린",
  role: "Research Analyst",
  eyebrow: "WORK · DEVELOPMENT REPORTS",
  title: "개발 보고서",
  description: "개발 기록과 연구 자료를 모아요",
  quote: "관찰한 사실과 해석을 나누어 읽어요.",
  sceneImage: "./assets/heroes/geminiReports-218.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "세린과 도연이 연구 자료와 개발 보고서를 검토하는 장면",
  variant: "single-character",
  tone: "work"
}),
    "milestones":Object.freeze({
      sidebarMenuKey:"milestones",category:"independent",owner:"hani",profile:"hani",speaker:"하니",role:"Chief of Staff",
      eyebrow:"MILESTONES · LIFE ARCHIVE",title:"삶에 남은 변화들",description: "더 나은 삶을 살기 위해",
      quote:"더 완벽해지기 위해서가 아니라, 더 나은 삶을 살기 위해.",sceneImage: MILESTONES_HERO_IMAGE,
      scenePosition: "center center",scenePositionMobile: "83% center",sceneFit:"cover",sceneFitMobile:"cover",sceneVariant: "panorama",
      sceneAlt:"마일스톤 전시실에서 삶의 변화를 함께 기념하는 HANI 동료들",variant:"group",tone:"company"
    }),
    "aiBudget":Object.freeze({
  sidebarMenuKey: "aiBudget",
  category: "work",
  owner: "seoyun",
  profile: "seoyun",
  speaker: "서윤",
  role: "AI Operations",
  eyebrow: "WORK · AI WEEKLY BUDGET",
  title: "AI 주간 예산",
  description: "이번 주 AI 사용 흐름을 살펴봐요",
  quote: "남은 한도를 보고 이번 주 작업을 나눠요.",
  sceneImage: "./assets/heroes/aiBudget-218.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "서윤과 도연이 자원 차트로 AI 사용 예산을 검토하는 장면",
  variant: "single-character",
  tone: "work"
}),
    "policy":Object.freeze({
  sidebarMenuKey: "policy",
  category: "office",
  owner: "sua",
  profile: "sua",
  speaker: "수아",
  role: "Operations Lead",
  eyebrow: "OFFICE · OPERATIONS GUIDE",
  title: "사내 규칙",
  description: "함께 일하기 위한 약속",
  quote: "규칙은 일을 막는 문서가 아니라 판단을 빠르게 만드는 기준이에요.",
  sceneImage: "./assets/banner-preview-v1/company-rules-board-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "rules",
  sceneAlt: "수아가 운영 문서와 체크리스트 보드를 정리하는 장면",
  variant: "single-character",
  tone: "office"
}),
    "deployment":Object.freeze({
  sidebarMenuKey: "deployment",
  category: "office",
  owner: "seoyun",
  profile: "seoyun",
  speaker: "서윤",
  role: "Release Lead",
  eyebrow: "OFFICE · RELEASE CONTROL",
  title: "배포센터",
  description: "미리보기부터 배포까지 한눈에",
  quote: "Preview와 승인 기록이 맞는지 확인하고 안전하게 넘길게요.",
  sceneImage: "./assets/heroes/deployment-218.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "서윤·유리·아린이 배포 모니터와 점검표를 함께 확인하는 장면",
  variant: "duo-or-trio",
  tone: "office"
}),
    "investment":Object.freeze({
  sidebarMenuKey: "investment",
  category: "finance",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Investment Lead",
  eyebrow: "FINANCE · HANI INVESTMENT DESK",
  title: "투자",
  description: "시장과 포트폴리오를 함께 살펴요",
  quote: "차트보다 먼저 흐름을 볼게요. 중요한 변화만 같이 확인해요.",
  sceneImage: "./assets/heroes/investment-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "하니·지은·검은 단발의 다온이 투자 시세와 자료를 검토하는 장면",
  variant: "duo-or-trio",
  tone: "finance"
}),
    "investmentCommittee":Object.freeze({
  sidebarMenuKey: "investmentCommittee",
  category: "finance",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Chief Investment Strategist",
  eyebrow: "FINANCE · INVESTMENT REPORT",
  title: "HANI 투자 리포트",
  description: "투자 판단의 근거를 모아요",
  quote: "가격과 근거를 나누고, 판단을 바꾸는 조건을 함께 확인해요.",
  sceneImage: "./assets/banner-preview-v1/investment-market-room-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "하니와 지은이 현대적인 시장 분석실에서 투자 데이터를 검토하는 장면",
  variant: "duo-or-trio",
  tone: "finance"
}),
    "investmentIntake":Object.freeze({
  sidebarMenuKey: "investmentIntake",
  category: "finance",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Finance Lead",
  eyebrow: "FINANCE · MONTH-END UPDATE",
  title: "자산 업데이트",
  description: "월말 명세서를 차근차근 정리해요",
  quote: "이번 달 기록을 맞춰두면 다음 달 판단이 훨씬 편해져요.",
  sceneImage: "./assets/heroes/investmentIntake-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "지은과 하니가 커피·계산기·월말 명세서를 대조하는 장면",
  variant: "duo-or-trio",
  tone: "finance"
}),
    "asset":Object.freeze({
  sidebarMenuKey: "asset",
  category: "finance",
  owner: "jieun",
  profile: "jieun",
  speaker: "지은",
  role: "Asset Manager",
  eyebrow: "FINANCE · LONG-TERM ASSET INDEX",
  title: "자산",
  description: "자산과 장기 계획을 한눈에",
  quote: "자산은 한 번에 커지지 않아. 안 새는 돈이 쌓여서 체력이 돼.",
  sceneImage: "./assets/heroes/asset-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "지은과 다온이 자산 원장과 장기 계획을 검토하는 장면",
  variant: "duo-or-trio",
  tone: "finance"
}),
    "ledger":Object.freeze({
  sidebarMenuKey: "ledger",
  category: "finance",
  owner: "jieun",
  profile: "jieun",
  speaker: "지은",
  role: "Life Finance",
  eyebrow: "FINANCE · MONTHLY SPENDING",
  title: "가계부",
  description: "오늘의 지출을 가볍게 정리해요",
  quote: "후회보다 패턴을 찾자. 다음 달에 편해질 한 가지만 남기면 돼.",
  sceneImage: "./assets/heroes/ledger-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "지은과 하루가 영수증·계산기·가계부를 함께 정리하는 장면",
  variant: "duo-or-trio",
  tone: "finance"
}),
    "newsroom":Object.freeze({
  sidebarMenuKey: "newsroom",
  category: "finance",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Market Editor",
  eyebrow: "FINANCE · MARKET NEWS DESK",
  title: "뉴스룸",
  description: "시장 소식과 관심 뉴스를 모아요",
  quote: "뉴스의 양보다 판단을 바꾸는 재료가 있는지 먼저 볼게요.",
  sceneImage: "./assets/heroes/newsroom-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "하니와 민지가 신문과 시장 자료를 함께 검토하는 장면",
  variant: "duo-or-trio",
  tone: "finance"
}),
    "diet":Object.freeze({
  sidebarMenuKey: "diet",
  category: "health",
  owner: "naeun",
  profile: "naeun",
  speaker: "나은",
  role: "Health Mate",
  eyebrow: "HEALTH · DAILY NUTRITION",
  title: "다이어트",
  description: "건강한 하루의 리듬을 기록해요",
  quote: "완벽한 하루보다 다시 기록하는 하루가 몸을 더 오래 바꿔요.",
  sceneImage: "./assets/banner-preview-v1/nutrition-tracking-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "나은이 균형 잡힌 식사를 준비하고 식단 노트에 기록하는 밝은 주방 장면",
  variant: "single-character",
  tone: "health"
}),
    "exercise":Object.freeze({
  sidebarMenuKey: "exercise",
  category: "health",
  owner: "naeun",
  profile: "naeun",
  speaker: "나은",
  role: "Health Mate",
  eyebrow: "HEALTH · ACTIVE ROUTINE",
  title: "운동",
  description: "오늘의 움직임을 기록해요",
  quote: "한 끼로 살찌지도, 한 번 굶어서 빠지지도 않아. 추세를 보자.",
  sceneImage: "./assets/heroes/exercise-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "나은이 운동장 러닝화 끈을 묶으며 운동을 준비하는 장면",
  variant: "single-character",
  tone: "health"
}),
    "reading":Object.freeze({
  sidebarMenuKey: "reading",
  category: "growth",
  owner: "haru",
  profile: "haru",
  speaker: "하루",
  role: "Archive Mate",
  eyebrow: "GROWTH · LIBRARY ARCHIVE",
  title: "독서·서재",
  description: "책과 오래 간직할 문장을 모아요",
  quote: "좋았던 문장은 접어두지 말고, 나중의 나를 위해 남겨두자.",
  sceneImage: "./assets/heroes/reading-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "82% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "옆땋은 머리와 둥근 안경의 윤슬·긴 갈색 머리와 하늘색 재킷의 하루가 서재에서 함께 책을 읽는 장면",
  variant: "duo-or-trio",
  tone: "growth"
}),
    "study":Object.freeze({
  sidebarMenuKey: "study",
  category: "growth",
  owner: "hina",
  profile: "hina",
  speaker: "히나",
  role: "Learning Mate",
  eyebrow: "GROWTH · JAPANESE STUDY ROOM",
  title: "공부",
  description: "오늘 배운 것을 차곡차곡",
  quote: "예쁘게 시작해도 좋아. 오늘 외운 한 단어가 내일의 실력이야!",
  sceneImage: "./assets/heroes/study-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "히나와 윤슬이 교재와 노트를 펼쳐 함께 공부하는 장면",
  variant: "duo-or-trio",
  tone: "growth"
}),
    "university":Object.freeze({
  sidebarMenuKey: "university",
  category: "growth",
  owner: "hina",
  profile: "hina",
  speaker: "히나",
  role: "Learning Mate",
  eyebrow: "GROWTH · CAMPUS PLANNER",
  title: "대학교 관리",
  description: "수업과 학기의 흐름을 정리해요",
  quote: "마감부터 보이면 마음이 복잡해져. 이번 주 한 칸씩 먼저 채우자.",
  sceneImage: "./assets/heroes/university-226w.webp",
  scenePosition: "center center",
  scenePositionMobile: "80% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "꽃장식 올림머리와 분홍 재킷의 히나가 대학 강의실에서 수업 노트를 정리하는 장면",
  variant: "single-character",
  tone: "growth"
}),
    "certificate":Object.freeze({
  sidebarMenuKey: "certificate",
  category: "growth",
  owner: "hina",
  profile: "hina",
  speaker: "히나",
  role: "Learning Mate",
  eyebrow: "GROWTH · EXAM ROADMAP",
  title: "자격증",
  description: "목표 자격증을 향한 한 걸음",
  quote: "접수일 놓치고 공부만 열심히 하면 정말 슬퍼. 일정부터 확인!",
  sceneImage: "./assets/banner-preview-v1/certification-roadmap-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "certificate",
  sceneAlt: "히나가 자격증 시험 로드맵과 모의시험 자료를 확인하는 준비실 장면",
  variant: "single-character",
  tone: "growth"
}),
    "wishlist":Object.freeze({
  sidebarMenuKey: "wishlist",
  category: "life",
  owner: "haru",
  profile: "haru",
  speaker: "하루",
  role: "Wish Mate",
  eyebrow: "LIFE · WISH PLANNING LAB",
  title: "Wish-list",
  description: "해보고 싶은 일을 모아요",
  quote: "바로 사지 말고, 왜 갖고 싶은지부터 예쁘게 붙여두자.",
  sceneImage: "./assets/banner-preview-v1/wishlist-planning-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "wishlist",
  sceneAlt: "하루와 수연이 사진과 후보 카드를 비교하며 위시리스트를 정리하는 장면",
  variant: "duo-or-trio",
  tone: "life"
}),
    "travel":Object.freeze({
  sidebarMenuKey: "travel",
  category: "life",
  owner: "sooyeon",
  profile: "sooyeon",
  speaker: "수연",
  role: "Travel Coach",
  eyebrow: "LIFE · TRAVEL PLANNING",
  title: "여행",
  description: "다음 여행의 설렘을 기록해요",
  quote: "예쁜 곳은 많아. 이동이 편한 순서로 묶으면 여행이 더 오래 기억나.",
  sceneImage: "./assets/banner-preview-v1/travel-route-planning-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "수연이 지도와 티켓을 펼쳐 여행 동선을 설계하는 밝은 계획실 장면",
  variant: "single-character",
  tone: "life"
}),
    "movie":Object.freeze({
  sidebarMenuKey: "movie",
  category: "life",
  owner: "minji",
  profile: "minji",
  speaker: "민지",
  role: "Daily Mate",
  eyebrow: "LIFE · CINEMA ARCHIVE",
  title: "시청 아카이브",
  description: "좋아하는 영화와 드라마의 기록",
  quote: "좋았던 장면은 남겨두자. 다음에 다시 꺼내 볼 수 있게.",
  sceneImage: "./assets/design-system-v1/hina-cinema-canonical.webp",
  scenePosition: "center center",
  scenePositionMobile: "78% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "민지와 동료들이 영화관에서 영화에 몰입해 감상하는 장면",
  variant: "duo-or-trio",
  tone: "life"
}),
    "diary":Object.freeze({
  sidebarMenuKey: "diary",
  category: "life",
  owner: "haru",
  profile: "haru",
  speaker: "하루",
  role: "Daily Archive",
  eyebrow: "LIFE · PERSONAL JOURNAL",
  title: "일기",
  description: "오늘의 마음을 한 페이지에",
  quote: "오늘을 다 설명하지 않아도 돼. 기억하고 싶은 것부터 적어보자.",
  sceneImage: "./assets/banner-preview-v1/diary-night-desk-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "diary",
  sceneAlt: "하루가 따뜻한 스탠드 아래 밤의 책상에서 일기를 쓰는 장면",
  variant: "single-character",
  tone: "life"
}),
    "tasks":Object.freeze({
  sidebarMenuKey: "tasks",
  category: "work",
  owner: "yuna",
  profile: "yuna",
  speaker: "유나",
  role: "Info Desk",
  eyebrow: "WORK · ACTION BOARD",
  title: "할 일",
  description: "지금 할 일을 차근차근",
  quote: "해야 할 일은 머리에 두지 말고, 지금 움직일 한 칸으로 바꿔둘게요.",
  sceneImage: "./assets/heroes/tasks-218.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "유나와 가은이 업무 보드에서 할 일 카드를 함께 정리하는 장면",
  variant: "single-character",
  tone: "work"
}),
    "calendar":Object.freeze({
  sidebarMenuKey: "calendar",
  category: "work",
  owner: "yuna",
  profile: "yuna",
  speaker: "유나",
  role: "Schedule Desk",
  eyebrow: "WORK · SCHEDULE BOARD",
  title: "캘린더",
  description: "다가오는 일정을 한눈에",
  quote: "겹치는 일정부터 풀어두면 이번 달이 훨씬 덜 복잡해져요.",
  sceneImage: "./assets/heroes/calendar-218.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "유나와 가은이 달력과 다이어리로 일정을 계획하는 장면",
  variant: "duo-or-trio",
  tone: "work"
}),
    "drive":Object.freeze({
  sidebarMenuKey: "drive",
  category: "work",
  owner: "sua",
  profile: "sua",
  speaker: "수아",
  role: "Operations Lead",
  eyebrow: "WORK · FILE LIBRARY",
  title: "Drive",
  description: "필요한 자료를 한곳에",
  quote: "저장만 해두면 창고가 돼. 다시 찾을 기준까지 같이 붙여둘게요.",
  sceneImage: "./assets/banner-preview-v1/drive-archive-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "drive",
  sceneAlt: "유나와 수아가 문서 폴더와 클라우드 자료를 정리하는 장면",
  variant: "duo-or-trio",
  tone: "work"
}),
    "dev":Object.freeze({
  sidebarMenuKey: "dev",
  category: "work",
  owner: "seoyun",
  profile: "seoyun",
  speaker: "서윤",
  role: "Development Lead",
  eyebrow: "WORK · DEVELOPMENT CONTROL",
  title: "개발센터",
  description: "개발의 다음 단계를 함께 살펴요",
  quote: "새 기능보다 먼저 지금 흐름이 안전한지 점검하고 이어갈게요.",
  sceneImage: "./assets/heroes/dev-218.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "panorama",
  sceneAlt: "서윤·도연·세린·유리·아린이 개발 스튜디오에서 함께 점검하는 장면",
  variant: "duo-or-trio",
  tone: "work"
}),
    "aiTeam":Object.freeze({
  sidebarMenuKey: "aiTeam",
  category: "independent",
  owner: "hani",
  profile: "hani",
  speaker: "하니",
  role: "Chief of Staff",
  eyebrow: "HANI OS · PERSONAL AI COMPANY",
  title: "AI 팀",
  description: "각자의 전문성으로 함께하는 팀",
  quote: "각자 잘하는 일이 달라서, 함께 움직일 때 회사가 완성돼요.",
  sceneImage: "./assets/brand/hani-group-company-profile-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "ai-team",
  sceneAlt: "HANI AI TEAM 아홉 명이 함께 있는 공식 회사 장면",
  variant: "group",
  tone: "company"
}),
    "settings":Object.freeze({
  sidebarMenuKey: "settings",
  category: "independent",
  owner: "yuna",
  profile: "yuna",
  speaker: "유나",
  role: "System Desk",
  eyebrow: "HANI OS · SYSTEM VAULT",
  title: "설정·데이터",
  description: "나에게 맞는 HANI OS",
  quote: "저장 상태와 백업 위치를 먼저 확인하고 안전하게 정리해둘게요.",
  sceneImage: "./assets/banner-preview-v1/settings-data-vault-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "settings",
  sceneAlt: "유나와 지은이 백업 장치와 데이터 보관함을 점검하는 장면",
  variant: "duo-or-trio",
  tone: "system"
}),
    "work":Object.freeze({
  sidebarMenuKey: "work",
  category: "work",
  owner: "sua",
  profile: "sua",
  speaker: "수아",
  role: "Operations Lead",
  eyebrow: "WORK · DAILY ASSISTANT",
  title: "업무 보조",
  description: "오늘의 업무 흐름을 정리해요",
  quote: "필요한 자료와 다음 행동을 한 흐름으로 정리해둘게요.",
  sceneImage: "./assets/banner-preview-v1/tasks-kanban-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "work",
  sceneAlt: "수아가 업무 카드와 실행 순서를 정리하는 실무 보드 장면",
  variant: "single-character",
  tone: "work"
}),
    "game":Object.freeze({
  sidebarMenuKey: "game",
  category: "sports",
  owner: "sooyeon",
  profile: "sooyeon",
  speaker: "수연",
  role: "Head Coach",
  eyebrow: "HANI OS · SPORTS LOUNGE",
  title: "스포츠",
  description: "함께 즐기는 오늘의 스포츠",
  quote: "감독님, 오늘은 어느 팀부터 확인할까요?",
  sceneImage: "./assets/sports/hani-sports-hero-v1.webp",
  scenePosition: "center center",
  scenePositionMobile: "76% center",
  sceneFit: "cover",
  sceneFitMobile: "cover",
  sceneVariant: "sports-lounge",
  sceneAlt: "수연과 HANI OS 팀이 스포츠 라운지에서 함께 경기를 응원하는 웹툰 장면",
  variant: "group",
  tone: "sports"
})
  });
  const mainCharacterInternalContent=Object.freeze({
    game:Object.freeze({
      yankees:Object.freeze({
        eyebrow:'SPORTS LOUNGE · MLB',title:'NEW YORK YANKEES',
        description:'뉴욕 양키스의 최근 경기 결과를 매일 갱신해 확인합니다.',
        quote:'핀스트라이프의 오늘, 최근 경기부터 차분히 볼게요.'
      }),
      kia:Object.freeze({
        eyebrow:'SPORTS LOUNGE · KBO',title:'KIA TIGERS',
        description:'KIA 타이거즈의 최근 경기 결과를 매일 갱신해 확인합니다.',
        quote:'타이거즈의 흐름, 마지막 경기와 소식부터 확인해요.'
      }),
      madrid:Object.freeze({
        eyebrow:'SPORTS LOUNGE · FOOTBALL',title:'REAL MADRID',
        description:'레알 마드리드의 최근 결과와 주요 소식을 주 1회 갱신합니다.',
        quote:'베르나베우의 오늘도 결과와 장면을 함께 챙겨볼까요?'
      }),
      dplus:Object.freeze({
        eyebrow:'SPORTS LOUNGE · ESPORTS',title:'DPLUS KIA',
        description:'Dplus KIA의 최근 결과와 주요 소식을 주 1회 갱신합니다.',
        quote:'경기 결과와 팀 소식, 중요한 것부터 빠르게 볼게요.'
      })
    })
  });
  function mainCharacterBannerConfig(sidebarMenuKey,internalView='home'){
    const sidebarMenu=mainCharacterSidebarMenuConfig[sidebarMenuKey];
    const theme=mainCharacterCategoryThemes[sidebarMenu?.category];
    const contentByView=mainCharacterInternalContent[sidebarMenuKey]||{};
    if(!sidebarMenu||!theme)return null;
    const resolvedView=internalView==='home'||contentByView[internalView]?internalView:'home';
    const seasonal=sidebarMenuKey==='home'&&typeof seasonArtworkNow==='function'&&seasonArtworkNow();
    return {...theme,...sidebarMenu,...(contentByView[resolvedView]||{}),...(seasonal?{sceneImage:seasonal.src,sceneAlt:seasonal.alt}:{}),internalView:resolvedView};
  }
  // Read-only metadata shared with Remote; resolving a view never preloads artwork.
  if(typeof window!=='undefined')window.HANI_MAIN_CHARACTER_BANNER=Object.freeze({get:mainCharacterBannerConfig});
  const mainCharacterInternalViewExists=(sidebarMenuKey,internalView)=>internalView==='home'||Boolean(mainCharacterInternalContent[sidebarMenuKey]?.[internalView]);
  function mainCharacterBanner(id,config){
    const root=q(`#${id}`);if(!root||!config)return null;
    let el=q(':scope > .ds-main-character-banner',root);
    if(!el){
      el=document.createElement('section');
      el.dataset.mainCharacterBanner=id;
      el.innerHTML='<figure class="ds-main-character-banner__scene"><img width="2172" height="724" loading="lazy" decoding="async"></figure><span class="ds-main-character-banner__seasonal-fx" aria-hidden="true"></span><div class="ds-main-character-banner__copy"><span class="ds-main-character-banner__eyebrow"></span><h2 class="ds-main-character-banner__title"></h2><p class="ds-main-character-banner__description"></p><span class="ds-main-character-banner__status" hidden></span><div class="ds-main-character-banner__agent" data-main-character-banner-agent-slot></div></div>';
      root.prepend(el);
    }
    const variant=mainCharacterBannerVariants.has(config.variant)?config.variant:'single-character';
    el.className=`ds-main-character-banner ds-main-character-banner--${variant} ds-tone-${config.tone||'work'}`;
    el.dataset.owner=config.owner||'';el.dataset.category=config.category||'';el.dataset.menu=config.sidebarMenuKey||id;el.dataset.internalView=config.internalView||'';el.dataset.sceneVariant=config.sceneVariant||'';el.removeAttribute('data-scene-fallback');
    [['--mcb-scene-position',config.scenePosition],['--mcb-scene-position-mobile',config.scenePositionMobile],['--mcb-scene-width',config.sceneWidth],['--mcb-scene-fit',config.sceneFit],['--mcb-scene-fit-mobile',config.sceneFitMobile]].forEach(([property,value])=>value?el.style.setProperty(property,value):el.style.removeProperty(property));
    const titleId=`${id}MainCharacterBannerTitle`;
    el.setAttribute('role','group');el.setAttribute('aria-labelledby',titleId);
    const title=q('.ds-main-character-banner__title',el);title.id=titleId;title.textContent=config.title||titled(id,'');
    q('.ds-main-character-banner__eyebrow',el).textContent=config.eyebrow||'HANI OS';
    q('.ds-main-character-banner__description',el).textContent=config.description||'';


    const image=q('.ds-main-character-banner__scene img',el);
    if(id==='home')image.id='seasonalLifeArtwork';
    if(image.getAttribute('src')!==config.sceneImage)image.setAttribute('src',config.sceneImage||'');
    image.alt=config.sceneAlt||'';image.onerror=()=>{if(el.dataset.sceneFallback)return;el.dataset.sceneFallback='1';image.src='./assets/team/hani-team-office-active-v2.jpg';image.alt='HANI OS 팀 기본 장면';};
    return el;
  }
  function syncMainCharacterBannerAgent(id,config){
    const root=q(`#${id}`),el=q(':scope > .ds-main-character-banner',root),banner=q('#aiBanner');
    if(!root?.classList.contains('active')||!banner||(el&&!el.contains(banner))||!config)return;
    const voice=selectCharacterQuote?.(id,config.internalView||'home');
    if(voice){config={...config,owner:voice.agent,profile:voice.agent,speaker:voice.speaker,role:voice.role,quote:voice.quote};if(el)el.dataset.owner=voice.agent;}
    const agent=config.profile||config.owner||'hani',avatar=q('#aiAvatar',banner),quote=q('#aiQuote',banner),image=profile(agent);
    if(avatar){avatar.className=`ai-avatar has-photo agent-${agent}`;avatar.style.backgroundImage=`url(${image})`;avatar.textContent=''}
    if(quote){let label=q(':scope > span',quote),body=q(':scope > b',quote);if(!label||!body){quote.replaceChildren();label=document.createElement('span');body=document.createElement('b');quote.append(label,body)}label.textContent=`${config.speaker||'하니'} 한마디`;body.textContent=`“${config.quote||''}”`}
    if(!el)return;
    const kicker=q('#aiKicker',banner),name=q('#aiName',banner),message=q('#aiMessage',banner),role=q('#aiRole',banner);
    if(kicker)kicker.textContent=String(config.category||'HANI OS').toUpperCase();if(name)name.textContent=titled(id,config.title);if(message)message.textContent=config.description||'';if(role)role.textContent=`${config.speaker||'하니'} · ${config.role||''}`;
  }
  function currentSportsMenu(){const root=q('#game'),key=root?.dataset.sportsMenu||q('[data-sports-tab].active',root)?.dataset.sportsTab||'home';return mainCharacterInternalViewExists('game',key)?key:'home'}
  function renderSportsBanner(menu=currentSportsMenu()){
    const config=mainCharacterBannerConfig('game',menu),el=mainCharacterBanner('game',config);syncMainCharacterBannerAgent('game',config);return el;
  }
  function mountDesignSlots(){
    const active=q('.view.active'),banner=q('#aiBanner'),target=q(':scope > :is(.hani-master-hero,.ds-main-character-banner)',active),agentSlot=target?(q('[data-main-character-banner-agent-slot]',target)||target):null;
    if(banner){banner.classList.toggle('ds-integrated-agent',!!target);if(agentSlot&&banner.parentElement!==agentSlot)agentSlot.append(banner);else if(!target&&banner.parentElement!==q('main.main'))q('main.main > header').after(banner)}
    if(active?.id==='game')renderSportsBanner();else if(active?.id)syncMainCharacterBannerAgent(active.id,mainCharacterBannerConfig(active.id,'home')||{});
    if(active?.id==='intake'){const h=q('.hani-master-title',target);if(h)h.textContent='인포데스크'}
    const home=q('#home');
    q(':scope > .ds-team-hero',home)?.remove();
    const actions=q('.home-welcome-actions'),yuna=q('#homeYunaQuick');if(actions&&yuna&&!actions.contains(yuna))actions.append(yuna);
    const side=q('.home-mix-card');if(side&&!q('.ds-companion-scene',side)){const scene=document.createElement('figure');scene.className='ds-companion-scene';scene.innerHTML='<img alt="" width="2172" height="724"><figcaption class="ds-agent-comment"></figcaption>';q('.sh',side).after(scene)}
    const recent=q('.home-activity-card'),lower=q('.home-lower-grid');if(recent&&lower&&!lower.contains(recent))lower.insertBefore(recent,q('.home-team-panel',lower));
    const ledger=q('#investmentIntake .ledger-import');if(ledger&&!q('.ds-agent-comment',ledger)){const comment=document.createElement('div');comment.className='ds-agent-comment ds-jieun';comment.innerHTML=speakerMarkup('jieun','지은','생활 자산관리사','이번 달도 수고했어! 붙여넣고 미리보기에서 같이 확인하자.');q(':scope > .sh',ledger)?.after(comment)}
    const account=q('#assetAccountManager');if(account&&!q('.ds-account-comment')){const comment=document.createElement('div');comment.className='ds-agent-comment ds-account-comment';comment.innerHTML=speakerMarkup('hani','하니','투자 담당','계좌 화면은 하나씩 차근차근. 원본과 숫자를 맞춘 다음 확정하자!');q(':scope > .sh',account.closest('.card'))?.after(comment)}
    const comment=q('.ledger-jieun-comment');if(comment&&!q('.ds-comment-portrait',comment)){const img=document.createElement('img');img.className='ds-comment-portrait';img.src=profile('jieun');img.alt='지은';q('#ledgerJieunComment').before(img)}
    if(comment)comment.classList.toggle('is-editing',!q('#ledgerJieunEditor').hidden);
  }
  function updateCompanion(selected){const data=companions[selected]||companions.hasdaq,slot=q('.ds-companion-scene');if(!slot||slot.dataset.index===selected)return;slot.dataset.index=selected;const image=q('img',slot);image.src=designSceneSrc(data.scene);image.alt=`${data.name}와 동료들의 ${data.role} 웹툰 장면`;q('figcaption',slot).innerHTML=speakerMarkup(data.agent,data.name,data.role,data.line)}
  const heroImages={dev:"./assets/heroes/dev-218.webp",asset:"./assets/heroes/asset-218.webp",monthEnd:"./assets/heroes/investmentIntake-218.webp",ledger:"./assets/heroes/ledger-218.webp",diet:"./assets/heroes/diet-218.webp",exercise:"./assets/heroes/exercise-218.webp",reading:"./assets/heroes/reading-218.webp",movie:"./assets/heroes/movie-218.webp",study:"./assets/heroes/study-218.webp",campus:"./assets/heroes/university-218.webp",travel:"./assets/heroes/travel-218.webp",investment:"./assets/heroes/investment-218.webp",newsroom:"./assets/heroes/newsroom-218.webp",portraitHani:"./assets/profiles/hani-profile-hani.webp",portraitHina:"./assets/profiles/hani-profile-hina.webp",portraitHaru:"./assets/profiles/hani-profile-haru.webp",portraitMinji:"./assets/profiles/hani-profile-minji.webp",portraitSua:"./assets/profiles/hani-profile-sua-id.webp",portraitYuna:"./assets/profiles/hani-profile-yuna.webp",teamOffice:"./assets/team/hani-team-office.webp",teamPicnic:"./assets/team/hani-team-picnic.webp",lifeMarket:"./assets/design-system-v1/srx.webp",learningScene:"./assets/design-system-v1/learning.webp"};
  const genericHeroScenes={intake:'portraitYuna',agentReview:'teamOffice',monthlyReport:'portraitHani',policy:'portraitSua',deployment:'dev',certificate:'learningScene',wishlist:'lifeMarket',diary:'portraitHaru',tasks:'portraitYuna',calendar:'portraitYuna',work:'portraitSua',drive:'portraitYuna',dev:'dev',aiTeam:'teamPicnic',settings:'portraitYuna'};
  const lifeMarketImages=[designSceneSrc("srx")];
  const lifeMarketDateKey=new Date().toLocaleDateString('en-CA');
  const lifeMarketImageSeed=[...lifeMarketDateKey].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
  const lifeMarketImage=lifeMarketImages[lifeMarketImageSeed%lifeMarketImages.length];
  function quizMetrics(){return homeQuizMetrics()}
  function hero(id,{tone,kicker,title,copy,value='기록 없음',change='',scene=tone}){
    const root=q(`#${id}`);if(!root)return null;let el=q(':scope > .index-hero-v02992',root);
    if(!el){el=document.createElement('div');root.prepend(el);el.innerHTML='<div class="hani-master-copy"><span class="hani-master-eyebrow"></span><div class="hani-master-titleline"><h2 class="hani-master-title"></h2><strong class="hani-master-metric"></strong><span class="hani-master-change"></span></div><p class="hani-master-description"></p></div><div class="hani-master-scene"><img alt=""></div>'}
    const className=`index-hero-v02992 hani-master-hero ds-page-hero ds-tone-${tone} spatial-scene-${scene}`;if(el.className!==className)el.className=className;
    const direction=change&&/(^|[\s·:])[-−↓]/.test(change.trim())?'down':change&&/(^|[\s·:])[+↑]/.test(change.trim())?'up':'neutral';
    const updateText=(selector,value)=>{const node=q(selector,el);if(node.textContent!==value)node.textContent=value};
    updateText('.hani-master-eyebrow',kicker);
    updateText('.hani-master-title',titled(id,title));
    const metric=q('.hani-master-metric',el),delta=q('.hani-master-change',el);
    updateText('.hani-master-metric',value);metric.hidden=!value;updateText('.hani-master-change',change);delta.hidden=!change;if(delta.className!==`hani-master-change ${direction}`)delta.className=`hani-master-change ${direction}`;
    updateText('.hani-master-description',copy);
    const sceneRoot=q('.hani-master-scene',el),src=heroImages[scene]||'';let image=q(':scope > img',sceneRoot);if(!image){sceneRoot.innerHTML='<img alt="">';image=q(':scope > img',sceneRoot)}
    sceneRoot.hidden=!src;if(src){if(image.getAttribute('src')!==src)image.setAttribute('src',src)}else image.removeAttribute('src');
    return el;
  }
  // Display only: do not change the selected input or persistent UI state.
  function ledgerHeroRecord(){
    const records=state.ledgerMonths||[],selected=q('#ledgerMonth')?.value;
    return records.find(x=>x.month===selected)||[...records].sort((a,b)=>String(a.month).localeCompare(String(b.month))).at(-1)||null;
  }
  function brokerRows(){return typeof officialBrokerSorted==='function'?officialBrokerSorted():[]}
  function brokerSummary(){const rows=brokerRows(),last=rows.at(-1),prev=rows.at(-2),c=last&&typeof brokerCalc==='function'?brokerCalc(last):null,p=prev&&typeof brokerCalc==='function'?brokerCalc(prev):null,d=c&&p?c.total-p.total:null,r=d!==null&&p.total?d/p.total*100:null;return {rows,last,c,d,r}}
  function mainCharacterStatus(id){
    if(id==='investment'){const s=brokerSummary();return s.r===null?null:{text:`전월 대비 ${s.r>=0?'+':''}${s.r.toFixed(2)}%`,direction:s.r>=0?'up':'down'}}
    if(id==='asset'){const s=brokerSummary();return s.d===null?null:{text:`전월 대비 ${s.d>=0?'+':''}${money(s.d)} · ${s.r>=0?'+':''}${(s.r||0).toFixed(2)}%`,direction:s.d>=0?'up':'down'}}
    if(id==='ledger'){const rec=ledgerHeroRecord();if(!rec?.items?.length)return {text:'기록 없음',direction:'neutral'};const c=typeof ledgerCalc==='function'?ledgerCalc(rec):null;if(!c)return null;const over=c.jispiT-c.targetT,ratio=c.targetT?over/c.targetT*100:null;return {text:`${rec.month} · 목표 대비 ${over>=0?'+':''}${ratio===null?'-':ratio.toFixed(1)+'%'} · ${ledgerJispiStatus(c.jispiT,c.targetT)}`,direction:over<=0?'down':'up'}}
    if(id==='diet'){const rows=[...(state.body||[])].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))),now=rows.at(-1),before=rows.at(-2);if(!now)return null;const delta=before?number(now.weight)-number(before.weight):null;return {text:`현재 ${number(now.weight).toFixed(2)}kg${delta===null?'':` · 직전 ${delta>=0?'+':''}${delta.toFixed(2)}kg`}`,direction:delta===null?'neutral':delta<=0?'down':'up'}}
    if(id==='exercise'){const rows=[...(state.exercise||[])].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))).slice(-30).filter(x=>number(x.steps)>0);if(!rows.length)return null;const avg=Math.round(rows.reduce((sum,x)=>sum+number(x.steps),0)/rows.length);return {text:`최근 ${rows.length}일 평균 · ${avg.toLocaleString()}보`,direction:'neutral'}}
    if(id==='study'){const qm=quizMetrics();return {text:qm.rate===null?`Quiz ${(state.learningQuizzes||[]).length}개 · 제출 대기`:`정답률 ${qm.rate}% · 미완료 ${qm.pending}개`,direction:'neutral'}}
    if(id==='university'){const sem=typeof campusActiveSemester==='function'?campusActiveSemester():null;return sem?{text:`${sem.term||'현재 학기'} · 과목 ${(sem.courses||[]).length}개`,direction:'neutral'}:null}
    return null;
  }
  function mountSkeletons(){
    Object.keys(mainCharacterSidebarMenuConfig).forEach(id=>{
      const root=q(`#${id}`);if(!root?.classList.contains('view'))return;
      q(':scope > .index-hero-v02992',root)?.remove();
      const internal=id==='game'?currentSportsMenu():'home',config=mainCharacterBannerConfig(id,internal),el=mainCharacterBanner(id,config);
      const status=q('.ds-main-character-banner__status',el),data=mainCharacterStatus(id);
      if(status){status.hidden=!data;status.textContent=data?.text||'';status.className=`ds-main-character-banner__status ${data?.direction||'neutral'}`}
      el?.classList.toggle('has-status',Boolean(data));
    });
    const side=q('#sidebar');if(side&&!side.onpointerover)side.onpointerover=warmBannerFromNav;
    q('#investNews > .hani-master-hero')?.remove();
    q('.ledger-import .sh h3')?.replaceChildren(document.createTextNode('가계부 확정본 Import'));
    qa('#asset .asset-dashboard-card .sh h3').forEach(x=>x.textContent='자산 핵심 지표');
  }
  // PC: 메뉴에 마우스를 올리면 그 탭 배너 그림을 미리 받아 둠(저장·데이터 변경 없음)
  function warmBannerFromNav(e){
    const id=e.target?.closest?.('.nav-btn[data-view]')?.dataset.view;
    const img=id&&q(`#${CSS.escape(id)} > .ds-main-character-banner .ds-main-character-banner__scene img`);
    if(img&&img.loading!=='eager')img.loading='eager';
  }
  function arrangeNavigation(){
    const sideToggle = q("#sideToggle"), mini = q("#app")?.classList.contains("sidebar-mini");
    if (sideToggle) { sideToggle.title = mini ? "사이드바 펼치기" : "사이드바 접기"; sideToggle.setAttribute("aria-label", sideToggle.title); sideToggle.setAttribute("aria-expanded", String(!mini)); }
    qa('#sidebar .nav-btn, #sidebar .group-head').forEach(button => {
      const label = q('.txt, .name', button)?.textContent.replace(/NEW/g, '').trim();
      if (label) { button.title = label; button.setAttribute('aria-label', label); }
    });
    const ledger=q('#ledger'),tabs=q('#ledger > .tabs')||q('#ledger > .page-nav-context-v02992 .tabs'),picker=q('#ledger .money-month-picker');q('#ledger .money-intro')?.remove();
    if(ledger&&tabs){let nav=q('#ledger > .page-nav-context-v02992');if(!nav){nav=document.createElement('div');nav.className='page-nav-context-v02992';tabs.before(nav);nav.append(tabs);const context=document.createElement('div');context.className='page-context-v02992';nav.append(context);if(picker)context.append(picker)}const banner=q('#ledger > .ds-main-character-banner');if(banner&&nav&&banner.nextElementSibling!==nav)banner.after(nav)}
    const inv=q('#investment'),invTabs=q('.investment-tabs-main',inv);if(inv&&invTabs&&!q(':scope > .page-nav-context-v02992',inv)){const nav=document.createElement('div');nav.className='page-nav-context-v02992';invTabs.before(nav);nav.append(invTabs)}
    const overviewHead=q('#investment .investment-overview-head'),year=q('#overviewYearSelect')?.closest('.field'),select=q('#overviewYearSelect'),invNav=inv?q(':scope > .page-nav-context-v02992',inv):null;
    if(year&&invNav){let context=q('.page-context-v02992',invNav);if(!context){context=document.createElement('div');context.className='page-context-v02992';invNav.append(context)}context.append(year);const values=select?Array.from(select.options).map(x=>x.value).filter(Boolean):[];let fixed=q('.investment-year-static',year);if(values.length<=1){if(!fixed){fixed=document.createElement('strong');fixed.className='investment-year-static';year.append(fixed)}fixed.textContent=`${values[0]||new Date().getFullYear()}년`;if(select)select.hidden=true}else{fixed?.remove();if(select)select.hidden=false}}
    if(overviewHead){q(':scope > div:first-child',overviewHead)?.remove();if(!overviewHead.children.length)overviewHead.remove()}
  }
  function improveLifeMarket(){
    const moodImage=q('#lifeMarketImage'),brandImage=q('#lifeMarketBrandImage');[moodImage,brandImage].forEach(image=>{if(image&&image.src!==new URL(lifeMarketImage,document.baseURI).href)image.src=lifeMarketImage});
    const selected=q('[data-life-index].is-selected')?.dataset.lifeIndex||'hasdaq';
    const grid=q('.home-dashboard-grid');if(grid)grid.dataset.selectedIndex=selected;
    updateCompanion(selected);dataHubRenderDashboard();
  }
  function phase1CollapsibleForm(viewId,selector,label,description){
    const root=q('#'+viewId),card=q(selector,root);if(!root||!card||card.closest('.phase1-collapsible-form'))return;
    const details=document.createElement('details');details.className='phase1-collapsible-form card full';details.dataset.phase1Form=viewId;
    const summary=document.createElement('summary');summary.innerHTML=`<span><b>${safe(label)}</b><small>${safe(description)}</small></span><em>열기</em>`;
    card.before(details);details.append(summary,card);card.classList.remove('card','sidec','wide','full');card.classList.add('phase1-form-body');
    details.addEventListener('toggle',()=>{q('summary em',details).textContent=details.open?'접기':'열기'});
  }
  function organizePhase1Layouts(){
    phase1CollapsibleForm('reading','.reading-input-card','독서 기록 입력','필요할 때 열어 읽을 책과 완독 기록을 등록합니다.');
    phase1CollapsibleForm('movie','.movie-input-card','시청 기록 입력','필요할 때 열어 작품·시즌·회차를 등록합니다.');
    phase1CollapsibleForm('diary','.diary-form','일기 작성','필요할 때 열어 오늘의 기록을 작성합니다.');
    const diaryStats=q('#diary .compact-dashboard');if(diaryStats)diaryStats.hidden=true;
    const series=q('#movieSeriesSection');if(series)series.hidden=true;
  }
  function cleanupNewsroom(){const news=q('#newsroom'),tabs=q('.newsroom-mode-tabs',news),tools=q('.newsroom-content-actions',news);if(tabs&&tools&&!q('.ds-news-navigation',news)){const nav=document.createElement('div');nav.className='ds-news-navigation page-nav-context-v02992';tabs.before(nav);nav.append(tabs,tools)}q('#haniLifeMarketV02979')?.remove();const nav=q('#haniWeeklyArchiveNavV02970'),general=q('#newsroomGeneralPane');if(nav&&general&&nav.parentElement!==general){nav.classList.remove('compact');general.prepend(nav)}const usage=q('#investmentNewsUsage');if(usage)usage.textContent='뉴스 데이터는 Life OS 핵심 원장과 분리되어 안전하게 유지됩니다.'}
  function bindSportsBoard(){
    const root=q('#game');if(!root)return;
    const select=requested=>{
      const key=mainCharacterInternalViewExists('game',requested)?requested:'home';root.dataset.sportsMenu=key;
      qa('[data-sports-tab]',root).forEach(btn=>{const active=btn.dataset.sportsTab===key;btn.classList.toggle('active',active);btn.setAttribute('aria-selected',String(active));btn.tabIndex=active?0:-1});
      qa('[data-sports-panel]',root).forEach(panel=>panel.hidden=panel.dataset.sportsPanel!==key);
      renderSportsBanner(key);
    };
    if(root.dataset.sportsBound){renderSportsBanner(currentSportsMenu());return}
    root.dataset.sportsBound='1';
    qa('[data-sports-tab]',root).forEach(btn=>{const key=btn.dataset.sportsTab;btn.setAttribute('role','tab');btn.id=`sportsTab-${key}`;btn.setAttribute('aria-controls',`sportsPanel-${key}`);btn.addEventListener('click',()=>select(key))});
    qa('[data-sports-panel]',root).forEach(panel=>{const key=panel.dataset.sportsPanel;panel.id=`sportsPanel-${key}`;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',`sportsTab-${key}`)});
    qa('[data-sports-open]',root).forEach(btn=>btn.addEventListener('click',()=>select(btn.dataset.sportsOpen)));
    select(currentSportsMenu());
  }
  let queued=false;function refresh(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mountSkeletons();arrangeNavigation();mountDesignSlots();organizePhase1Layouts();improveLifeMarket();cleanupNewsroom();bindSportsBoard();refreshMotion();if(q('#exercise.active')&&typeof drawExercise==='function')requestAnimationFrame(drawExercise)})}
  // Finish selection is CSS-only; do not rebuild page/card slots for these controls.
  document.addEventListener('click',event=>{if(!event.target.closest('#signatureFinishChoices,#seasonCollectionChoices'))setTimeout(refresh,0)});document.addEventListener('change',event=>{if(!event.target.closest('#signatureFinishChoices,#seasonCollectionChoices'))setTimeout(refresh,0)});
  refresh();setTimeout(refresh,120);
  console.info('[HANI OS] v2.9.119 Library and viewing archive UX ready');
})();

// BEGIN HANI FUN CHAT FORTUNE
(() => {
  'use strict';
  if (window.HaniFunPreview) return;
  const DAY = 86400000, KST = 32400000;
  const mod = (n, size) => ((n % size) + size) % size;
  const dayNumber = now => Math.floor((Number(now) + KST) / DAY);
  const dateKey = now => new Date(Number(now) + KST).toISOString().slice(0, 10);
  // Public voices: office-tap-lines-v1 + character profiles. Fictional office scenes only.
  // Each row is a complete conversation, not random fragments of different scenes.
  // Staff group chat v2 (11/29, 세린 draft): [key, title, [[speaker, text|{sticker}, minutes after previous]]].
  const CHAT_POOL = [
    ['lunch-noodle','점심 뭐 먹지',[['yuna','다들 오늘 점심 뭐 드실 거예요??',0],['naeun','저 따뜻한 국수 땡겨요ㅠㅠ',1],['naeun','날 추워서 뜨끈한 국물!',0],['serin',{sticker:'thumbs'},0],['dohyun','몇 시에 나갈까요☕',90],['yuna','12시 10분 로비 어때요?',1],['hina','오오 딱 좋아용!',1],['hina','저는 잔치국수 먹을래용♡',0],['serin','우리 추우면 면 먹는 패턴!!✨',1],['dohyun','국수집 자리 넉넉한가요',1],['naeun','미리 출발하면 바로 앉아요~',1],['yuna','(사진)',110],['yuna','다 먹고 산책까지 완벽ㅋㅋ',0],['serin','오늘 점심 만족도 100점!!✨',2],['hina','배불러서 눈 감겨용ㅋㅋ',120],['hina',{sticker:'sleepy'},0],['naeun','이따 잠깐 스트레칭 하자~',2]]],
    ['cafe-new-menu','1층 카페 신메뉴 후기',[['arin','1층 카페에 신메뉴 포스터 떴어요✨',0],['arin','(사진)',0],['hina','헐 말차 크림 라떼에용?!',1],['jieun','생각보다 가격 괜찮은데요?',2],['haru','색감부터 합격이네요',1],['hani','점심 먹고 후기 꼭 알려줘♡',2],['hina','저 먼저 시켜봤어용!!',140],['hina',{sticker:'heart'},0],['arin','와 크림 색깔 너무 예쁘다🎨',1],['jieun','달달한데 생각보다 안 느끼하네',1],['jieun','쿠폰 도장도 2배래요',0],['haru','오 그럼 저도 내일 도전!',2],['hani','크림이 부드러워서 딱 좋네♡',1],['arin','아까 마신 거 또 생각나요ㅋㅋ',150],['hina','내일 또 마실까용??',1],['jieun','내일은 아메리카노로 균형 맞추죠',2],['haru','지은 부장님 칼같은 제어ㅋㅋ',1],['hani',{sticker:'laugh'},0]]],
    ['convenience-snack-haul','편의점 신상 간식 털이',[['minji','1층 편의점에 신상 크림빵 떴어요!',0],['minji','(사진)',0],['yuna','헐 우유크림 엄청 많아 보여요!!',1],['daon','혹시… 몇 개 남았나요?😅',2],['minji','방금 3개 남아있었어요!',1],['sua','저 내려가는 길인데 사다드릴까요?',1],['yuna','수아 과장님 진짜 천사ㅠㅠ',95],['sua','헤헤ㅎㅎ 다들 맛나게 드세요!',1],['yuri','유통기한 넉넉하고 깔끔하네요✅',2],['daon','부드럽고 안 달아서 좋아요',1],['minji','이건 진짜 간식 명작 등극ㅋㅋ',1],['minji',{sticker:'thumbs'},0],['yuna','아까 초코맛도 보얐어요!',160],['yuna','*봤어요ㅋㅋㅋ',0],['sua','내일 초코맛도 체크해볼게요!',1],['yuri','재고 확인 후 공유 부탁해요',2],['daon','혹시… 품절이면 어쩌죠😅',1],['minji','그럼 내가 1등으로 달려갈게ㅋㅋ',1]]],
    ['rooftop-coffee-break','옥상 바람 쐬고 올 사람',[['seoyun','오늘 날씨 좋아서 옥상 가려고요💜',0],['seoyun','같이 바람 쐬실 분 있나요?',0],['taeo','저 커피 들고 올라갈게요!',1],['yoonseul','저도 잠깐 쉬고 싶었어요🔖',1],['mir','옥상 하늘 색깔 예뻐. 나도 갈래.',2],['gaeun','10분 뒤에 저도 합류할게요',1],['yoonseul','혹시 몇 시까지 계실 거예요?',2],['seoyun',{sticker:'coffee'},0],['taeo','아까 옥상 바람 진짜 시원했죠',150],['yoonseul','4시 반쯤 올라가도 남아있나요?',1],['seoyun','아까 4시에 다 같이 내려왔어요💜',2],['mir','구름 모양 계속 바뀌는 거 신기했어.',1],['gaeun','내일도 3시쯤 잠깐 올라가요',1],['taeo','좋습니다, 10분 산책 정례화하죠',2],['mir','다 같이 가니까 더 좋다. 헤헤.',1],['gaeun',{sticker:'heart'},0]]],
    ['pilates-after-work','퇴근 후 필라테스 같이 갈 분',[['naeun','오늘 퇴근하고 필라테스 가실 분~',0],['sooyeon','저요!! 오늘 코어 스트레칭 땡겨요!',1],['arin','저도 갈래요! 필라테스복 챙겨왔어요✨',1],['yuri','몇 시 수업 예약하셨나요?',2],['naeun','6시 반 수업 자리 2개 남았어요~',1],['hani','오 나도 가고 싶다♡',2],['yuri','저 예약 완료했습니다✅',160],['sooyeon','오오 유리 책임님 합류 나이스!!',1],['arin','오늘 끝나고 물 많이 마셔요 우리',2],['naeun','무리하지 말고 스트레칭 위주로 해요~',1],['hani','나는 응원단장으로 박수 쳐줄게♡',1],['hani',{sticker:'clap'},0],['naeun','이제 갈 채비 할까요~',170],['sooyeon','저는 이미 신발 갈아신었어요ㅋㅋ',1],['yuri','1층 로비에서 봬요',1],['arin','파이팅!! 가봅시다🎨',1],['arin',{sticker:'thumbs'},0]]],
    ['cheese-keyboard-nap','치즈가 또 내 자리 뺏음',[['dohyun','출근했더니 자리가 없어요☕',0],['dohyun','(사진)',0],['hina','헐 치즈 키보드 위에서 자네용ㅋㅋ',1],['minji','컷! 오늘자 치즈 화보 완성ㅋㅋ',1],['yuna','치즈 진짜 말랑해 보여요ㅠㅠ',2],['serin','도연 선임님 키보드 온도 1위!!✨',1],['dohyun','방금 햇볕 자리로 옮겼어요',110],['hina','도연 선임님 자리 찾았나용?ㅋㅋ',1],['dohyun','네 이제 타자 칠 수 있어요',1],['minji','치즈 식빵 굽는 거 보러 가야지',2],['yuna','저 방금 젤리 발바닥 봤어요!!',1],['yuna',{sticker:'heart'},0],['serin','치즈 하루에 3번 자리 바꾸는 패턴!!',150],['hina','햇빛 따라 이동하나 봐용ㅎㅎ',1],['minji','해바라기 치즈네 완전',1],['dohyun','내일 담요 하나 깔아줘야겠어요☕',2],['hina',{sticker:'laugh'},0]]],
    ['weekend-webtoon-binge','어제 그 웹툰 본 사람?!',[['minji','님들 어제 목요 웹툰 보셨어요?!',0],['minji','엔딩 미쳤어요 진짜 헐',0],['hina','앗 스포 금지용!! 아직 안 봤어용ㅠ',1],['yoonseul','저도 점심에 보려고 아껴뒀어요',1],['daon','혹시… 많이 슬픈 편인가요?😅',2],['minji','입 꾹 닫고 기다릴게요ㅋㅋ',1],['hina','방금 다 봤어용ㅠㅠ 다온님 봐도 돼용',120],['hina',{sticker:'cry'},0],['yoonseul','와 대사 한 줄씩 책갈피 각🔖',1],['minji','그치?! 거기 연출 ㄹㅇ 소름이지',1],['haru','다들 반응이 이래서 나도 시작할까',2],['daon','저도 1화부터 정주행 중이에요😅',1],['haru','이거 단행본 나오면 바로 사야겠네',160],['minji','하루 대리님 벌써 지갑 열림ㅋㅋ',1],['yoonseul','나오면 같이 빌려봐요 우리!',2],['hina','다음 목요일까지 어케 기다려용ㅠ',1],['daon','일주일이 너무 길어요…',1],['minji',{sticker:'surprised'},0]]],
    ['birthday-cake-surprise','오늘 생일 축하해요!',[['hani','오늘 우리 수아 생일 축하해♡',0],['hani',{sticker:'clap'},0],['naeun','수아야 생일 축하해~ 맛난 거 먹자!',1],['yuna','수아 과장님 생일 축하드려요!!',1],['gaeun','생일 축하해요 수아 과장님✨',1],['jieun','축하해요! 오늘 맛난 거 드세요ㅋ',2],['sua','헉 다들 진짜 감사해요 헤헤ㅎㅎ',1],['naeun','점심 먹고 2층 팬트리 잠깐 와~',100],['gaeun','케이크 준비 끝났습니다',1],['yuna','(사진)',2],['yuna','딸기 케이크 비주얼 대박!!',0],['jieun','생크림 듬뿍이라 진짜 맛있네요',90],['sua','다들 챙겨줘서 너무 행복해요ㅠㅠ',1],['sua',{sticker:'heart'},0],['hani','오늘 칼퇴하고 행복한 저녁 보내♡',120],['naeun','케이크 남은 건 챙겨가~',1],['yuna','조심히 들어가세요 과장님!!',1],['gaeun','즐거운 저녁 보내시길 바라요',2],['sua','오늘 하루 최고였어요! 내일 봐요ㅎㅎ',1],['yuna',{sticker:'thumbs'},0]]],
    ['rainy-day-umbrella','갑자기 비 온다 우산 있어?',[['gaeun','지금 밖 보셨나요? 비가 오기 시작해요',0],['daon','헉 저 우산 안 챙겼는데…😅',1],['serin','아침엔 맑았는데 급변 패턴!!✨',1],['taeo','우산 필요하시면 1층에 여분 있어요',2],['yuri','작은 우산 4개 있는 거 확인했어요',1],['serin','빗소리 들리니까 괜히 차분해지네요',115],['taeo','그쵸, 창밖 보면서 차 마시기 좋죠',1],['daon','아까 여분 우산 하나 챙겨뒀어요😅',2],['gaeun','이름표 스티커 붙이면 안 헷갈려요',1],['yuri','반납 날짜만 지켜주시면 됩니다✅',1],['yuri',{sticker:'thumbs'},0],['gaeun','빗길 조심히 퇴근하세요 다들',145],['serin','오늘 저녁 파전 각 아닌가요?!✨',1],['taeo','파전에 김치전 조합 좋네요',2],['daon','저도 집 가서 따뜻한 국물 먹을래요!',1],['serin',{sticker:'laugh'},0]]],
    ['cream-bori-lobby','로비에 크림이랑 보리 출근함',[['yuna','지금 1층 로비에 크림이랑 보리 있어요!',0],['yuna','(사진)',0],['hani','세상에 둘이 나란히 앉아 있네♡',1],['sooyeon','헉 보리 공 들고 기다리는 중?!',1],['mir','크림 꼬리가 엄청 빠르게 흔들려.',2],['naeun','잠깐 인사하고 오면 기분 좋겠다~',1],['sooyeon','아까 로비에서 보리랑 공놀이 함!',120],['yuna','보리 진짜 잘 뛰더라고요ㅋㅋ',1],['mir','왜 공만 보면 눈이 반짝거릴까?',2],['hani','좋아하는 거 보니까 우리도 신나지♡',1],['naeun','크림도 간식 먹고 낮잠 자러 갔대요~',2],['hani',{sticker:'heart'},0],['yuna','(사진)',150],['yuna','둘이 붙어서 코 자는 중이에요ㅠㅠ',0],['mir','조용해서 더 평화로워 보여. 헤헤.',2],['sooyeon','힐링 제대로 했다 오늘',1],['naeun',{sticker:'sleepy'},0]]],
    ['chairman-frog-mug','회장님 오늘 초록 머그 쓰심',[['yuna','여러분 오늘 회장님 머그컵 보셨어요?',0],['minji','헐 그 귀여운 초록 머그?!',1],['hina','아 그거 진짜 귀엽지 않아용?!♡',1],['hani','아침부터 기분 좋으신가 봐♡',2],['seoyun','머그컵 색감이 책상이랑 잘 어울려요',1],['yuna','회장님이 따뜻한 차 타 가셨어요!',110],['minji','오늘 왠지 좋은 일 있을 것 같은 느낌',2],['hina','우리도 오후 파이팅 합시당용♡',1],['hina',{sticker:'thumbs'},0],['seoyun','좋아요, 차분하게 이어가요💜',1],['hani','이따 다 같이 차 한 잔씩 마시자♡',2],['minji','회장님 머그컵 시리즈 하나 더 있대요',150],['yuna','헐 진짜요?! 어떤 색이에요??',1],['minji','아까 봤는데 연두색도 있대요!',90],['hani','소소한 즐거움이 있네 우리 회사♡',1],['seoyun',{sticker:'heart'},0]]],
    ['tumbler-color-vote','텀블러 색깔 골라줘요',[['haru','새 텀블러 사려고 하는데 색 골라줘요',0],['haru','(사진)',0],['arin','와 왼쪽 크림색 너무 포근해요✨',1],['sua','저는 오른쪽 남색이 깔끔해 보여요!',1],['daon','크림색은… 혹시 때가 잘 타지 않을까요?😅',2],['jieun','둘 다 보온력은 똑같은 건가요?',1],['haru','보온력은 같고 크기만 살짝 달라요',90],['arin','그럼 크림색에 스티커 붙이면 최고🎨',1],['jieun','오래 쓸 거면 손 잘 가는 색으로 사요',2],['sua','하루 대리님 책상엔 크림색 어울려요!',1],['daon','오 저도 책상 분위기엔 1표요',2],['arin',{sticker:'clap'},0],['haru','다수결로 크림색 결정! 고마워요',130],['jieun','할인 쿠폰 있는지 확인하고 결제해요',1],['haru','이미 쿠폰 적용해서 샀어요ㅋㅋ',2],['sua','와 추진력 대박이에요 헤헤ㅎㅎ',1],['haru',{sticker:'heart'},0]]],
    ['mochi-desk-visit','2층에 모찌 놀러 왔어용',[['hina','지금 2층에 모찌 놀러 왔어용!!',0],['hina','(사진)',0],['yoonseul','어머 내 책갈피 냄새 맡는 중🔖',1],['naeun','귀 쫑긋한 거 봐 너무 귀여워~',1],['haru','모찌 털 진짜 몽글몽글하네요',2],['mir','모찌는 왜 리본을 좋아할까?',2],['hina','책장 넘기는 소리 좋아하나 봐용♡',1],['hina',{sticker:'heart'},0],['yoonseul','아까 모찌가 내 옆에서 자고 갔어요',150],['naeun','간식 조금만 먹고 쉬게 두자~',1],['haru','모찌 닮은 쿠션 하나 갖고 싶다',2],['mir','지금도 구석에서 조용히 자고 있어.',1],['yoonseul','깨우지 않게 살금살금 걸을래요',1],['naeun','오늘 2층 분위기 완전 포근하다~',2],['yoonseul',{sticker:'sleepy'},0]]],
    ['monday-coffee-sos','월요병엔 카페인 수혈 각',[['dohyun','월요일 아침엔 아이스커피죠☕',0],['serin','저 지금 2잔째 마실 기세!!✨',1],['taeo','오전에는 가볍게 시작하시죠ㅎㅎ',1],['seoyun','다들 주말 푹 쉬셨나요?💜',2],['yuri','주말은 왜 항상 2배속 같을까요',1],['dohyun','ㄹㅇ 눈 감았다 뜨니까 월요일',1],['serin','밥 먹으니 졸음 확 모려오네요',120],['serin','*몰려오네요ㅠㅠ',0],['yuri','잠깐 일어나서 물 한 잔 마셔요',1],['seoyun','창문 잠깐 열고 환기할까요?',2],['taeo','환기 찬성입니다, 머리 식히기 좋죠',1],['dohyun',{sticker:'coffee'},0],['seoyun','어느새 오후도 거의 다 갔네요',150],['serin','시간이 막상 가면 또 빠른 패턴!!',1],['taeo','월요일 고비 무사히 넘겼습니다',2],['yuri','오늘 하루 깔끔하게 마무리해요✅',1],['dohyun','다들 수고하셨어요☕',1],['seoyun',{sticker:'clap'},0]]],
    ['friday-dinner-menu','불금 저녁 뭐 먹을까요',[['sooyeon','드디어 금요일이다!! 소리 질러!!',0],['minji','오늘 퇴근하면 바로 영화 볼 거예요🍿',1],['gaeun','주말 전이라 기분이 한결 가볍네요',1],['jieun','아침부터 텐션들이 높네요ㅋㅋ',2],['minji','오늘 뭐 드실 계획이에요 다들?',120],['sooyeon','저는 매콤한 거 먹고 싶어요!!',1],['jieun','배달비 아끼게 포장해 가면 딱이죠',2],['hani','다들 이번 주도 고생 많았어♡',1],['hani','맛있게 먹고 푹 쉬어야 해♡',100],['hani',{sticker:'heart'},0],['gaeun','저녁 식사 메뉴 추천 있으신가요?',1],['sooyeon','치즈 듬뿍 떡볶이 강추합니다!!',2],['sooyeon','자 다들 즐거운 주말 보내세요!!',110],['minji','다들 굿나잇 엔딩 크레딧 올라갑니다',1],['gaeun','주말 푹 쉬시고 월요일에 봬요',2],['jieun','조심히 들어가세요~',1],['sooyeon',{sticker:'thumbs'},0]]],
    ['cold-weather-bungeoppang','붕어빵 트럭 떴다!!',[['serin','긴급 속보!! 사거리 붕어빵 트럭 뜸!!✨',0],['sooyeon','제가 지금 바로 뛰어가도 될까요ㅋㅋ',1],['daon','혹시… 슈크림도 파시나요?😅',2],['haru','지금 안 먹으면 후회할 날씨긴 해',1],['sua','주문 취합해서 다녀올까요?',2],['sooyeon','(사진)',70],['sooyeon','따끈한 붕어빵 사 왔습니다!!',0],['sooyeon','슈크림 듬뿍 팔아서 잔뜩 샀어요!',0],['sua','팥 3 슈크림 3 딱 맞죠?',1],['daon','슈크림 따뜻해서 너무 좋아요ㅎㅎ',2],['haru','바삭바삭해서 100점짜리네요',1],['serin',{sticker:'clap'},0],['serin','오늘 우리 팀 슈크림 비율 50%!!',140],['haru','겨울 간식 시즌 공식 개막이네요',1],['sua','다음엔 호빵도 같이 사 먹어요!',2],['daon',{sticker:'heart'},0]]],
    ['running-crew-evening','오늘 저녁 한강 뛰실 분?',[['sooyeon','오늘 바람 선선한데 저녁 러닝 어때요?',0],['yoonseul','오 저 새 러닝화 개시하고 싶었어요!',1],['naeun','몸 충분히 풀고 천천히 뛰어요~',1],['dohyun','5km 정도면 저도 낄게요☕',2],['mir','뛰면 기분이 왜 상쾌해질까 궁금해.',2],['yoonseul','오늘 러닝 플레이리스트 골라놨어요🔖',180],['sooyeon','선곡 기대할게요 윤슬님!!',1],['naeun','다들 물 한 병씩 꼭 챙겨오세요~',2],['dohyun','편의점 앞에서 7시 만날까요',1],['sooyeon','콜!! 절대 지각 금지ㅋㅋ',1],['yoonseul',{sticker:'thumbs'},0],['sooyeon','(사진)',160],['sooyeon','5km 완주 완료!! 야경 미쳤다!!',0],['naeun','바람 시원하고 땀 빼니까 개운하네~',1],['dohyun','고생하셨어요 내일 푹 쉬어요☕',2],['mir','다음엔 나도 옆에서 응원할게. 헤헤.',1]]],
    ['drama-ending-talk','어제 드라마 엔딩 실화냐',[['minji','어제 드라마 막화 보신 분 계세요?!',0],['minji','저 아직 여운에서 못 나옴ㅠㅠ',0],['arin','마지막 장면 색감이 진짜 예술이었죠✨',1],['seoyun','주인공 선택이 너무 먹먹했어요💜',1],['hani','나도 보다가 살짝 울었잖아ㅠㅠ♡',2],['taeo','결말이 깔끔해서 저도 좋았습니다',2],['minji','그 대사 1화랑 연결되는 거 봤어요?',120],['arin','헐 소품 색깔도 똑같았던 거 같아!',1],['seoyun','작가님이 복선을 촘촘히 깔았네요',2],['hani','다음 주말에 1화부터 다시 볼까 봐♡',1],['taeo','정주행하시면 새로운 게 더 보일걸요',2],['minji',{sticker:'cry'},0],['arin','저 지금 퇴근길에 OST 듣는 중이에요',150],['minji','OST까지 완벽한 드라마였어 ㄹㅇ',1],['seoyun','우리 다음 작품도 같이 골라봐요',2],['hani','민지가 다음 신작 추천해 줘♡',1],['taeo',{sticker:'clap'},0]]],
    ['pantry-tea-time','2층 팬트리 새 차 떴어요~',[['naeun','2층 팬트리에 새 허브티 놔뒀어요~',0],['naeun','캐모마일이랑 페퍼민트 두 가지!',0],['gaeun','향 은은하고 좋네요 감사합니다',1],['daon','혹시… 카페인은 없는 거죠?😅',2],['naeun','응응 디카페인이라 편하게 마셔~',1],['yoonseul','독서할 때 옆에 두면 딱이에요🔖',2],['daon',{sticker:'coffee'},0],['yoonseul','아까 캐모마일 마셨는데 따뜻해요',160],['jieun','물가 생각하면 팬트리 차가 최고죠ㅋ',1],['gaeun','다 마신 컵은 옆 트레이에 두시면 돼요',2],['daon','꿀 한 스푼 넣어도 맛있겠어요!',1],['naeun','인기 많아서 내일 종류 하나 더 놔야지',2],['jieun','유자차나 루이보스도 있으면 좋겠네요',1],['gaeun','저도 루이보스 한 표 보탭니다',2],['naeun',{sticker:'heart'},0]]],
    ['desk-plant-sprout','책상 화분에 새잎 났어요🌱',[['arin','여러분 내 화분에 새잎 나왔어요!!✨',0],['arin','(사진)',0],['yuna','헐 진짜 조그맣고 연두색이에요!!',1],['seoyun','오 너무 귀엽다, 잘 키우셨네요💜',1],['mir','조그만 잎이 햇빛 쪽을 보고 있네.',2],['yuri','잎 끝 마른 곳 없이 상태 좋네요✅',1],['yuna','우리 이 화분 이름 지어주면 어때요?',2],['arin',{sticker:'heart'},0],['arin','아까 이름 고민하다가 \'새록이\' 어때?',165],['mir','새싹이니까 \'새록이\' 진짜 잘 어울려.',1],['seoyun','새록이 이름 되게 따뜻하고 좋네요',2],['yuri','물 주는 날 달력에 체크해 두셨죠?',1],['arin','넵! 일주일에 한 번씩 줄 거예요',1],['yuna','내일 출근해서 또 인사해야지ㅋㅋ',2],['mir','얼마나 자랐는지 내일도 볼게. 헤헤.',1],['seoyun',{sticker:'clap'},0]]],
    ['earphone-playlist-share','요즘 출근길에 뭐 들어요?',[['haru','다들 요즘 출근할 때 무슨 노래 들어요?',0],['yoonseul','저는 잔잔한 피아노 연주곡 들어요🔖',1],['dohyun','로파이 비트 틀고 걸어와요☕',1],['minji','난 요즘 신나는 영화 OST 정주행 중!',2],['serin','아침엔 템포 빠른 게 잠 깨는 패턴!!✨',1],['haru','취향이 다 달라서 재밌네요ㅋㅋ',2],['serin','오후 3시용 신나는 곡 추천 받아요!',125],['minji','경쾌한 재즈 어때? 카페 느낌 딱임',1],['dohyun','베이스 통통 튀는 시티팝도 좋아요',2],['yoonseul','어쿠스틱 기타 곡도 집중 잘 돼요!',1],['haru','지금 하나씩 다 저장하는 중ㅋㅋ',1],['minji',{sticker:'thumbs'},0],['yoonseul','퇴근길엔 다시 잔잔한 곡으로 가요',135],['haru','오늘 퇴근 BGM은 시티팝 당첨!',1],['serin','저도 다 따라 들을래요!!✨',2],['dohyun','내일 또 공유해요 다들☕',1],['haru',{sticker:'clap'},0]]],
    ['salad-vs-tteokbokki','점심 샐러드냐 떡볶이냐',[['naeun','오늘 점심은 가볍게 샐러드 어때요~',0],['hina','앗 나은 언니… 저 떡볶이 땡겨용ㅠ',1],['sooyeon','둘 다 시켜서 나눠 먹으면 되잖아요!',1],['jieun','오 그거 가성비 괜찮은 아이디어네요',2],['sua','그럼 김밥 한 줄도 같이 추가할까요?',1],['yuri','매운 정도는 보통으로 맞추죠✅',1],['hina','(사진)',95],['hina','완벽한 한 상 차림이에용ㅋㅋ♡',0],['naeun','야채랑 탄수화물 골고루라 합격~',1],['sooyeon','국물에 김밥 찍어 먹으면 극락!!',1],['sua','인원수대로 딱 맞게 남김없이 먹었네요',2],['jieun','양도 엄청 푸짐하게 나왔어요',1],['yuri',{sticker:'thumbs'},0],['hina','진짜 너무 잘 먹어서 행복해용♡',145],['naeun','든든히 먹었으니 물도 챙겨 마셔~',1],['sooyeon','다음엔 로제 떡볶이 도전합시다!',2],['sua','메뉴 후보에 메모해 둘게요ㅎㅎ',1],['jieun',{sticker:'laugh'},0]]],
    ['weekend-bookstore-trip','주말에 독립서점 가볼까 해요',[['yoonseul','이번 주말에 작은 독립서점 가보려고요🔖',0],['haru','오 저도 거기 가보고 싶었던 곳인데!',1],['taeo','거기 골목 안쪽에 카페도 같이 있죠?',1],['gaeun','주말엔 오후 1시부터 열었던 걸로 알아요',2],['mir','서점에는 왜 종이 냄새가 좋을까?',2],['yoonseul','짧은 에세이집 하나 고르고 싶어요📚',130],['haru','표지 예쁜 책 보면 나도 모르게 집음',1],['taeo','책 고르고 옆 카페에서 읽으면 딱이네요',2],['gaeun','비 오지 않으면 산책 코스도 좋아요',1],['mir','무슨 책 골랐는지 다음 주에 알려줘.',2],['yoonseul',{sticker:'heart'},0],['haru','다녀와서 예쁜 책갈피 하나 사 올게요',120],['yoonseul','저는 책 볼 생각에 벌써 설레요🔖',1],['taeo','편안한 주말 보내고 오세요!',2],['gaeun','좋은 문장 있으면 공유해 주세요',1],['haru',{sticker:'thumbs'},0]]],
    ['camera-film-developed','필름 사진 인화해 왔어요📷',[['minji','저번 야유회 필름 사진 인화해 왔어요!',0],['minji','(사진)',0],['arin','와 색감 진짜 따뜻하고 포근해요🎨✨',1],['yuna','헐 이때 우리 엄청 웃고 있었는데!!',1],['hina','진짜 추억 돋고 너무 예뻐용♡',2],['sua','와 사진 보니까 그날 기분 다시 나요ㅎㅎ',115],['minji','다들 자연스럽게 웃는 컷이 베스트야',1],['arin','배경화면 해두고 싶은 색감이에요',2],['yuna','저 한 장만 폰으로 찍어가도 돼요?ㅠ',1],['minji','파일로도 다 보내줄게 잠깐만!',1],['hina',{sticker:'heart'},0],['sua','저는 책상 앞에 한 장 붙여놨어요!',130],['arin','마스킹테이프로 붙이면 더 예쁠 듯✨',1],['yuna','바로 따라 해야지!! 감사합니다!',2],['minji','다음 소풍 때도 필름 챙겨갈게요ㅋㅋ',1],['arin',{sticker:'clap'},0]]],
    ['sleepy-afternoon-stretch','오후 3시 진짜 너무 졸려요',[['yuna','아침인데 벌써 카페인 떨어졌어요ㅠㅠ',0],['dohyun','아이스 아메리카노 마실 사람☕',1],['serin','저요!! 아침부터 수혈 시급!!✨',1],['daon','점심 먹고 나니까 더 졸린 거 같아요😅',130],['yuna',{sticker:'sleepy'},0],['yuri','지금 일어나서 스트레칭 한 번 합시다',1],['serin','오후 3시 마의 구간 진입 패턴!!✨',85],['serin','아까 기지개 켜니까 좀 낳네요',1],['serin','*낫네요!!ㅋㅋ',0],['yuna','헉 저도 목 돌리니까 시원해요!',1],['dohyun','레몬 사탕 하나씩 두고 갈게요☕',2],['daon','상큼해서 잠 확 깨는 맛이에요😅',1],['yuri','눈 피로엔 먼 산 보기가 최고예요✅',1],['yuna',{sticker:'thumbs'},0],['dohyun','벌써 퇴근 시간 다 됐네요',110],['serin','사탕 버프로 버티기 성공!!✨',1],['daon','다행이에요 오늘도 무사히 끝났네요!',2],['yuri','고생하셨습니다 내일 봬요',1],['yuna','안녕히 가세요 선배님들!!',1]]],
    ['coupon-stamp-completed','카페 쿠폰 드디어 10개 다 모음!',[['jieun','드디어 1층 카페 쿠폰 10칸 다 채움!',0],['jieun','(사진)',0],['haru','와 드디어!! 제일 비싼 거 시켜요ㅋㅋ',1],['hani','지은 부장님 축하해 오늘 메뉴 뭘까♡',1],['taeo','선택지가 세 가지로 좁혀지네요',2],['mir','10번째 도장을 찍으면 1잔이 무료야?',2],['jieun','생과일 주스로 알차게 바꿨습니다ㅋ',120],['haru','탁월한 선택이네요 가성비 최고',1],['hani','상큼해 보인다 맛있게 마셔♡',2],['mir','새 쿠폰 종이 또 시작하는 거네. 헤헤.',1],['taeo','첫 칸부터 다시 쌓는 재미가 있죠',2],['jieun',{sticker:'clap'},0],['jieun','이제 1칸 찍혔는데 9칸 남았네요',150],['haru','우리 다음 달에 또 축하하겠는데요',1],['hani','우리 팀 커피 사랑 못 말려♡',2],['taeo','다음 10칸도 금방일 겁니다',1],['mir',{sticker:'coffee'},0]]],
    ['weekend-bike-ride','주말에 자전거 타실 분 구함',[['sooyeon','토요일 오전 강변 자전거 타실 분!!',0],['sooyeon','날씨 완전 맑음 각이래요!',0],['naeun','헬멧이랑 물 챙기면 저도 갈래요~',1],['dohyun','속도 적당하면 저도 따라갈게요☕',2],['seoyun','중간에 쉬는 시간 넉넉하면 좋아요💜',2],['sooyeon','중간에 시원한 아이스티 타임 필수죠!',130],['yuri','자전거 타이어 공기압 먼저 확인해요✅',1],['dohyun','오 안전 점검 철저하시네요',2],['naeun','무리해서 멀리 안 가고 1시간만 타자~',1],['seoyun','바람 맞으면 기분 진짜 좋을 듯해요',2],['sooyeon',{sticker:'thumbs'},0],['sooyeon','토요일 아침 10시 입구에서 봬요!',140],['yuri','헬멧 착용 잊지 마세요',1],['naeun','아침 꼭 챙겨 먹고 나오기~',2],['dohyun','네 그때 뵐게요 다들☕',1],['seoyun',{sticker:'heart'},0]]],
    ['parcel-unboxing-joy','로비 택배함 내 거 왔다!!',[['hina','헐 로비 택배함에 주문한 거 왔대용!!',0],['taeo','어제 말씀하신 그 택배인가요?',1],['hina','귀여운 토끼 스티커랑 말차 과자용♡',1],['arin','와 색감 예쁜 스티커면 꼭 구경할래요✨',2],['sooyeon','말차 과자 한 개 예약해도 되나요ㅋㅋ',2],['hina','(사진)',100],['hina','언박싱 대성공!! 다들 하나씩 드세용♡',0],['sua','박스 깔끔하게 접어서 분리수거했어요',1],['arin','이 토끼 그림체 진짜 너무 사랑스럽다🎨',2],['taeo','바삭한 과자랑 따뜻한 차 잘 어울려요',1],['hina',{sticker:'heart'},0],['sooyeon','다이어리에 스티커 붙이니까 찰떡이네',140],['sua','제 다이어리에도 한 장 주셔서 감사해요',1],['arin','귀여운 게 최고야 진짜✨',2],['taeo','당 충전 덕분에 오후가 가볍네요',1],['sua',{sticker:'clap'},0]]],
    ['dessert-cafe-wishlist','새로 생긴 디저트 집 가봤어요?',[['arin','길 건너에 새로 생긴 디저트 가게 봤어요?',0],['arin','인테리어가 완전 파스텔 톤이에요🎨',0],['minji','헐 거기 에그타르트 맛집으로 소문남!',1],['gaeun','영업시간은 저녁 8시까지라고 해요',2],['daon','혹시… 줄이 길지 않을까요?😅',1],['serin','점심 직후가 제일 한산한 패턴!!✨',2],['minji','다녀왔음!! 타르트 바삭함 실화냐',115],['minji','(사진)',0],['arin','와 조명 아래 색감 미쳤다 진짜✨',1],['serin','포장해서 우리끼리 나눠 먹어요!!',2],['daon','줄 안 서고 바로 사셨다니 다행이에요',1],['arin',{sticker:'surprised'},0],['gaeun','덕분에 오후 티타임이 근사해졌네요',140],['daon','따뜻할 때 먹으니까 입에서 녹아요ㅎㅎ',1],['minji','다음엔 레몬 케이크도 도전할 거임',2],['serin','종류별로 도장 깨기 각!!✨',1],['gaeun',{sticker:'coffee'},0]]],
    ['sunset-sky-today','오늘 퇴근길 노을 대박이에요',[['mir','오늘 아침 하늘 색깔이 엄청 맑아.',0],['yoonseul','이런 날엔 해 질 녘 노을도 예뻐요🔖',1],['seoyun','오후에 창밖 구경 꼭 해야겠네요💜',1],['hani','다들 상쾌하게 오늘 시작하자♡',2],['taeo','점심 먹고 나오니 햇살 참 좋네요',130],['gaeun','공기도 맑아서 산책하기 좋은 날이에요',1],['mir','하늘이 오전보다 더 파래졌어.',2],['taeo','구름이 점점 분홍빛으로 변하고 있어요',110],['mir','우와 하늘이 수채화 같아. 헤헤.',1],['gaeun','잠깐 물 마시면서 창밖 보시면 좋겠어요',2],['seoyun',{sticker:'heart'},0],['yoonseul','(사진)',90],['yoonseul','퇴근길 하늘 진짜 영화 같아요!!',0],['seoyun','와 색깔 너무 따뜻하고 예쁘다💜',1],['gaeun','오늘 하루도 모두 수고 많으셨어요',1],['mir','예쁜 하늘 같이 봐서 좋아.',2],['hani','다들 조심히 들어가 내일 봐♡',1],['hani',{sticker:'clap'},0]]]
  ].map(([key, title, lines], id) => Object.freeze({id, key, title, lines:Object.freeze(lines.map(Object.freeze))}));
  const FORTUNE_LINES = [
    '작은 인사가 하루를 포근하게 열어줘요.','천천히 고른 한 가지가 즐거운 시작이 돼요.','평소 지나치던 구석에서 귀여운 장면을 만나요.','짧은 메모 하나가 생각의 길을 밝혀줘요.','함께 웃는 순간이 오늘의 반짝임이에요.','익숙한 자리에서도 새로운 이야기가 시작돼요.',
    '다정한 한마디가 기분 좋은 여운을 남겨요.','여백을 조금 남기면 즐거움이 들어와요.','가벼운 호기심이 재미있는 발견으로 이어져요.','첫 장을 펼치는 것만으로도 멋진 출발이에요.','작은 정리가 책상 위에 산뜻함을 더해요.','따뜻한 향기처럼 좋은 분위기가 곁에 머물러요.',
    '서로 다른 생각이 모여 재미있는 그림이 돼요.','잠깐 바라본 창밖이 새로운 영감을 건네요.','익숙한 길에 작은 변주를 더해보세요.','오늘의 속도는 차분해도 충분히 좋아요.','마음에 드는 색 하나가 하루를 밝혀줘요.','짧은 칭찬이 서로의 표정을 환하게 만들어요.',
    '작은 질문에서 흥미로운 대화가 자라나요.','좋아하는 자리에 앉으면 생각도 편안해져요.','한 번 더 바라보면 숨은 귀여움이 보여요.','가벼운 농담이 딱 알맞은 순간에 찾아와요.','함께 나눈 이야기가 오래 기억에 남아요.','비어 있는 한 칸은 새로운 시작의 자리예요.',
    '단정한 첫 문장이 다음 생각을 불러와요.','기다리던 아이디어를 느긋하게 맞아주세요.','익숙한 물건에서 새로운 쓰임이 떠올라요.','다정한 눈인사로도 반가움은 전해져요.','오늘의 작은 발견에 이름을 붙여보세요.','평범한 장면이 좋은 이야기의 첫 컷이 돼요.',
    '같이 고르면 고르는 시간도 즐거워져요.','작은 리본 하나가 풍경에 생기를 더해요.','깔끔한 책갈피처럼 생각이 한곳에 모여요.','한 박자 쉬면 다음 장면이 더 잘 보여요.','창가의 빛처럼 은은한 즐거움이 머물러요.','좋아하는 문장을 다시 만나기 좋은 날이에요.',
    '먼저 건넨 미소가 다정한 대화를 열어요.','작게 시작한 일이 기분 좋은 리듬을 만들어요.','어제와 다른 배치가 새로운 시선을 선물해요.','단순한 선택에서 산뜻한 기분을 만나요.','빈 노트에는 어떤 시작도 잘 어울려요.','잠깐의 티타임이 이야기의 쉼표가 돼요.',
    '함께 쓰는 테이블에 작은 배려를 놓아보세요.','구름처럼 가벼운 상상을 펼쳐도 좋아요.','고른 말 한마디가 분위기를 부드럽게 해요.','취향을 나누면 재미있는 공통점을 만나요.','오늘의 작은 완성에 조용히 박수를 보내요.','조금 다른 시도가 새로운 재미를 데려와요.',
    '차근차근 놓은 조각이 예쁜 모양을 만들어요.','일상의 소리에서 기분 좋은 리듬을 찾아요.','반가운 이름을 부르면 대화가 가까워져요.','가지런한 펜 한 자루가 시작을 도와줘요.','포근한 자리에서 느긋한 상상이 자라나요.','함께 바라본 풍경은 한층 다채로워져요.',
    '한 줄로 적은 생각이 또렷한 길잡이가 돼요.','작은 별표가 오늘의 즐거움을 기억해줘요.','편안한 간격이 서로의 이야기를 살려줘요.','눈에 띈 작은 무늬가 새로운 영감이 돼요.','평소 좋아하던 것과 다시 인사해보세요.','하루의 끝에 귀여운 장면 하나를 챙겨가요.'
  ];
  const COLOURS = ['라벤더','크림색','하늘색','살구색','민트색','연분홍','남색','연노랑','연두색','아이보리'];
  const ITEMS = ['커피','보리의 공','크리스마스 트리','책갈피','머그컵','메모지','리본','컵받침','색연필','작은 화분','펜','티스푼'];
  const FORTUNE_POOL = Object.freeze(FORTUNE_LINES.map((line,id)=>Object.freeze({id,line,colour:COLOURS[id%COLOURS.length],item:ITEMS[id%ITEMS.length]})));
  const TIPS = Object.freeze({hani:'오늘의 작은 즐거움부터 같이 골라보자♡',yuna:'반가운 인사 한 번, 제가 먼저 안내할게요!',mir:'왜 이 색이 눈에 들어왔을까? 가볍게 생각해봐. 헤헤.',seoyun:'한 가지부터 차분히 펼쳐봐요.',dohyun:'작은 것부터 한 단계 이어가요☕',serin:'좋았던 장면 하나씩 모으면 패턴 보여요!!✨',yuri:'기분 좋은 장면도 꼼꼼히 살펴보세요.',arin:'좋아하는 색 옆에 여백도 남겨봐요🎨',gaeun:'티타임 자리는 제가 넉넉히 비워둘게요.',jieun:'편안한 속도로 오늘을 펼쳐보세요.',haru:'좋아하는 문장에 책갈피를 끼워봐요.',naeun:'따뜻한 차 한 잔처럼 느긋하게 가요~',hina:'작은 발견도 별표 쳐주세용♡',minji:'오늘 마음에 든 장면을 한 컷 떠올려봐요.',sooyeon:'오늘의 리듬은 천천히 맞춰봐요.',sua:'좋았던 한 가지를 짧게 정리해보세요.',taeo:'재미있는 질문 하나부터 꺼내보세요.',daon:'혹시… 작은 즐거움을 지나치진 않았나요?😅',yoonseul:'오늘의 발견에 책갈피 하나 꽂아봐요!🔖','pet-cat':'햇볕 자리에서 느긋하게 구경하라냥.','pet-dog':'멍! 반가운 인사는 꼬리처럼 크게요!','pet-rabbit':'깡총. 작은 소리에도 다정하게 귀 기울여요.','pet-bori':'멍. 제 옆에서 느긋하게 한숨 돌려요.'});
  const STICKERS = Object.freeze({heart:'💖',laugh:'🤣',cry:'😭',thumbs:'👍',clap:'👏',sleepy:'😴',coffee:'☕',surprised:'😲'});
  const FACES = new Set(['arin','daon','dohyun','gaeun','hani','haru','hina','hyejin','ieum','jieun','minji','mir','naeun','seoyun','serin','sooyeon','sua','taeo','yoonseul','yuna','yuri']);
  const SLOTS = Math.max(...CHAT_POOL.map(c=>c.lines.length));
  const WEEK = ['일','월','화','수','목','금','토'];
  function dailyChat(now = Date.now()) {
    const conversation = CHAT_POOL[mod(dayNumber(now) * 7, CHAT_POOL.length)];
    // The chat ends around 18:40 (never before 09:30 start / after 12:00 start); gaps keep 세린's bursts.
    let minute = Math.min(720, Math.max(570, 1120 - conversation.lines.reduce((s,l)=>s+l[2],0)));
    const day = dayNumber(now);
    const messages = conversation.lines.map(([speaker,body,gap],i)=>{
      minute += gap; const sticker = typeof body === 'object' ? body.sticker : '';
      return {speaker,text:sticker?STICKERS[sticker]:body,sticker,photo:body==='(사진)',react:!sticker&&mod(day*31+i*17,9)===0?1+mod(day+i,3):0,minute,time:String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')};
    });
    messages.forEach((m,i)=>{const prev=messages[i-1],next=messages[i+1];m.cont=!!prev&&prev.speaker===m.speaker&&m.minute-prev.minute<=3;m.last=!next||next.speaker!==m.speaker||next.minute-m.minute>3;});
    const elapsed = mod(Number(now) + KST, DAY) / 60000;
    const shown = messages.filter(m=>m.minute<=elapsed);
    // Unread counts fall as colleagues catch up; the last shown line of a burst closes its group.
    shown.forEach((m,i)=>{m.unread=Math.max(0,4-Math.floor((elapsed-m.minute)/3));if(i===shown.length-1)m.last=true;});
    return {date:dateKey(now),weekday:WEEK[new Date(Number(now)+KST).getUTCDay()],id:conversation.id,title:conversation.title,messages:shown,next:messages.find(m=>m.minute>elapsed)||null,elapsed};
  }
  function fortune(now = Date.now(), person) {
    const card = FORTUNE_POOL[mod(dayNumber(now) * 13, FORTUNE_POOL.length)];
    return {...card,date:dateKey(now),drawer:person?.name||'오늘의 당번',tip:TIPS[person?.id]||'좋아하는 장면 하나를 천천히 찾아보세요.'};
  }
  let host, home, content, chat, card, meta, typing, mode = '', signature = '', returnButton;
  const person = () => window.HaniHelperBot?.duty(window.HaniOrganizationRoster?.people || []);
  function name(id) {
    return (window.HaniOrganizationRoster?.people || []).find(p=>p.id===id)?.name || ({'pet-cat':'치즈','pet-dog':'크림','pet-rabbit':'모찌','pet-bori':'보리'})[id] || '직원';
  }
  function refresh() {
    if (!content || !mode || content.hidden) return;
    const now = Date.now(), today = dailyChat(now), current = person(), key = mode+today.date+today.messages.length+'|'+Math.floor(today.elapsed)+(current?.id||'');
    if (signature === key) return;
    signature = key;
    meta.textContent = mode === 'chat' ? today.date+' '+today.weekday+'요일 · 엿보기 전용 👀' : today.date+' · KST · 읽기 전용';
    chat.hidden = mode !== 'chat'; card.hidden = mode !== 'fortune';
    content.querySelector('h3').textContent = mode === 'chat' ? 'HANI 오피스 수다방 🌸' : '오늘의 운세 🔮';
    if (mode === 'chat') {
      content.querySelector('.hani-fun-topic').textContent = today.title;
      const rows = chat.querySelectorAll('.hani-fun-message');
      rows.forEach((row,i)=>{
        const message = today.messages[i]; row.hidden = !message;
        const face = row.querySelector('.hani-fun-face'), bubble = row.querySelector('p'), unread = row.querySelector('em');
        if (!message) {
          row.querySelector('b').textContent = ''; bubble.textContent = ''; row.querySelector('time').textContent = ''; unread.textContent = '';
          return;
        }
        row.dataset.cont = String(message.cont); row.dataset.last = String(message.last); row.dataset.kind = message.sticker ? 'sticker' : message.photo ? 'photo' : 'text';
        const image = FACES.has(message.speaker) ? 'url("assets/profiles/thumb/hani-profile-'+message.speaker+'-128.webp")' : '';
        if (face.style.backgroundImage !== image) face.style.backgroundImage = image;
        row.querySelector('b').textContent = name(message.speaker);
        bubble.textContent = message.text;
        if (message.react) bubble.dataset.react = '❤️ '+message.react; else delete bubble.dataset.react;
        unread.textContent = message.last && message.unread ? String(message.unread) : '';
        row.querySelector('time').textContent = message.last ? message.time : '';
      });
      const soon = today.next && today.next.minute - today.elapsed <= 3;
      typing.dataset.state = soon ? 'typing' : today.next ? 'quiet' : 'done';
      typing.textContent = soon ? name(today.next.speaker)+' 님이 입력 중…' : today.next ? '잠깐 조용해요… 곧 또 수다가 올라와요' : '오늘의 수다는 여기까지. 내일 또 만나요!';
      const list = chat.querySelector('.hani-fun-messages'); if (list && list.scrollHeight > list.clientHeight) list.scrollTop = list.scrollHeight;
      content.querySelector('.hani-fun-topic').hidden = false;
    } else {
      const draw = fortune(now,current);
      content.querySelector('.hani-fun-topic').hidden = true;
      card.querySelector('.hani-fun-drawer').textContent = draw.drawer+' 당번이 뽑은 카드';
      card.querySelector('.hani-fun-line').textContent = draw.line;
      card.querySelector('[data-fun-colour]').textContent = draw.colour;
      card.querySelector('[data-fun-item]').textContent = draw.item;
      card.querySelector('.hani-fun-tip').textContent = draw.drawer+' · '+draw.tip;
    }
  }
  function hide() {
    if (!content) return;
    home.hidden = false; content.hidden = true; mode = ''; signature = '';
  }
  function action(target) {
    const entry = target.closest('[data-helper-fun]'), back = target.closest('[data-fun-back]');
    if (entry && host?.contains(entry)) {
      returnButton = entry; mode = entry.dataset.helperFun; signature = '';
      home.hidden = true; content.hidden = false; refresh();
      content.querySelector('[data-fun-back]').focus({preventScroll:true}); return true;
    }
    if (back && host?.contains(back)) { hide(); returnButton?.focus({preventScroll:true}); return true; }
    return false;
  }
  function mount(root, panel) {
    if (host || root.querySelector('#haniFunPreview')) return;
    host = root; home = panel.querySelector('.hani-helper-home');
    const entries = document.createElement('div'); entries.className = 'hani-fun-entries';
    entries.innerHTML = '<button type="button" data-helper-fun="chat">직원 단톡방 엿보기 👀</button><button type="button" data-helper-fun="fortune">오늘의 운세 🔮</button>';
    home.append(entries);
    content = document.createElement('section'); content.id = 'haniFunPreview'; content.hidden = true;
    content.innerHTML = '<button type="button" data-fun-back>← 도우미로</button><h3></h3><p class="hani-fun-meta"></p><p class="hani-fun-topic"></p><div class="hani-fun-chat"><div class="hani-fun-messages"></div><p class="hani-fun-typing" role="status"></p></div><div class="hani-fun-card"><div aria-hidden="true" class="hani-fun-star">✦</div><p class="hani-fun-drawer"></p><p class="hani-fun-line"></p><dl><dt>행운의 색</dt><dd data-fun-colour></dd><dt>행운의 아이템</dt><dd data-fun-item></dd></dl><p class="hani-fun-tip"></p><small>가볍게 즐기는 오늘의 한 장</small></div>';
    panel.append(content); chat = content.querySelector('.hani-fun-chat'); card = content.querySelector('.hani-fun-card'); meta = content.querySelector('.hani-fun-meta'); typing = content.querySelector('.hani-fun-typing');
    for (let i=0;i<SLOTS;i++) {
      const row = document.createElement('article'); row.className = 'hani-fun-message'; row.hidden = true;
      row.innerHTML = '<span class="hani-fun-face" aria-hidden="true"></span><b></b><p></p><span class="hani-fun-stamp"><em></em><time></time></span>'; chat.querySelector('.hani-fun-messages').append(row);
    }
    // Only the visible persistent slot refreshes. No polling of records or services.
    window.setInterval?.(()=>{ if (!panel.hidden) { refresh(); window.HaniHelperBot?.update(); } },15000);
    window.addEventListener('focus',()=>{ refresh(); window.HaniHelperBot?.update(); });
  }
  window.HaniFunPreview = Object.freeze({dailyChat,fortune,mount,action,refresh,hide,CHAT_POOL:Object.freeze(CHAT_POOL),FORTUNE_POOL,TIPS});
})();
// END HANI FUN CHAT FORTUNE

// BEGIN HANI HELPER BOT · daily duty / one persistent slot / approved UI position only
(() => {
  'use strict';
  if (window.HaniHelperBot) return;
  const DAY = 86400000, KST = 9 * 3600000;
  const HELP = Object.freeze({
    home: '오늘의 흐름과 소식을 한눈에 볼 수 있어요. 필요한 항목을 눌러 자세히 살펴보세요.',
    intake: '떠오른 메모나 요청을 인포데스크에 적어 보세요. 안내된 내용을 확인하고 다음 단계로 가면 돼요.',
    tasks: '할 일을 날짜와 상태별로 살펴볼 수 있어요. 오늘 할 일부터 하나씩 확인해 보세요.',
    agentReview: '사무실에서 직원들의 하루를 구경할 수 있어요. 층을 바꾸거나 직원을 눌러 인사해 보세요.',
    organization: '팀과 직원 소개, 회사 연혁을 볼 수 있어요. 궁금한 팀이나 얼굴을 눌러 보세요.',
    ilbo: '하니 일보에서 회사 소식과 지난 신문을 읽을 수 있어요. 발행일을 골라 살펴보세요.',
    board: '하니 라운지의 글과 대화를 둘러볼 수 있어요. 관심 있는 게시판을 골라 보세요.',
    investmentCommittee: '투자 리포트에서 리서치와 월간 자료를 확인할 수 있어요. 상단 탭으로 보고 싶은 자료를 고르세요.',
    investment: '투자 기록과 포트폴리오를 살펴볼 수 있어요. 기준 날짜와 계좌를 먼저 확인해 보세요.',
    investmentIntake: '투자 자료를 입력하고 내용을 검토하는 화면이에요. 반영 전 미리보기를 확인해 보세요.',
    asset: '자산 현황과 구성을 함께 볼 수 있어요. 각 항목의 기준 시점을 확인해 보세요.',
    ledger: '월별 가계부와 소비 흐름을 살펴볼 수 있어요. 보고 싶은 달을 먼저 고르세요.',
    newsroom: '뉴스와 주간 아카이브를 읽을 수 있어요. 분야나 날짜를 골라 관심 소식을 찾아보세요.',
    diet: '몸의 변화와 식사 기록을 살펴볼 수 있어요. 하루 수치보다 기간별 흐름을 확인해 보세요.',
    exercise: '운동 기록과 활동 흐름을 볼 수 있어요. 기간을 골라 꾸준히 이어 온 날들을 살펴보세요.',
    reading: '읽은 책과 읽고 싶은 책을 모아 볼 수 있어요. 새 기록은 입력 영역을 열어 적으면 돼요.',
    study: '학습 프로젝트와 퀴즈를 확인할 수 있어요. 진행 중인 학습이나 복습할 내용을 골라 보세요.',
    university: '학기와 과목, 학사일정을 확인하는 공간이에요. 현재 학기부터 살펴보세요.',
    certificate: '자격증과 공부 계획을 정리하는 공간이에요. 목표와 준비 일정을 확인해 보세요.',
    wishlist: '관심 있는 물건과 구매 기록을 볼 수 있어요. 필요한 것부터 천천히 비교해 보세요.',
    travel: '여행 계획과 다녀온 곳을 모아 볼 수 있어요. 여행을 골라 일정과 장소를 확인해 보세요.',
    movie: '본 작품과 보고 싶은 작품을 모아 볼 수 있어요. 새 기록은 입력 영역에서 시작하세요.',
    game: '스포츠 소식과 기록을 볼 수 있어요. 상단 종목 탭을 골라 둘러보세요.',
    diary: '하루의 기억을 남기는 공간이에요. 작성할 날짜와 기존 기록을 먼저 확인해 보세요.',
    calendar: '날짜별 일정을 확인할 수 있어요. 보고 싶은 날이나 달로 이동해 보세요.',
    work: '업무와 진행 상황을 정리하는 공간이에요. 지금 필요한 항목부터 확인해 보세요.',
    drive: '연결된 드라이브의 파일을 찾는 공간이에요. 연결 상태와 대상 폴더를 확인해 보세요.',
    monthlyReport: '월간·분기·연간 흐름을 보고서로 살펴볼 수 있어요. 먼저 기간을 골라 보세요.',
    yearGoals: '한 해 목표와 지금까지의 진행을 한곳에서 봐요. 목표 고치기를 누르면 글로 한 번에 넣을 수 있어요.',
    milestones: '함께 쌓아 온 주요 기록을 볼 수 있어요. 관심 있는 항목을 펼쳐 보세요.',
    weeklyBoard: '노션의 주간 보고와 고객별 현황을 읽기만 하는 공간이에요. 내용은 노션에서 바꿔 주세요.',
    aiWork: 'AI 직원의 업무와 결과를 확인하는 공간이에요. 담당자와 작업 내용을 함께 살펴보세요.',
    dev: '개발 계획과 진행 기록을 확인할 수 있어요. 항목별 설명을 살펴보세요.',
    geminiReports: '분석 보고서를 모아 읽는 공간이에요. 보고 싶은 자료를 골라 보세요.',
    deployment: '배포 준비와 검증 상태를 확인하는 공간이에요. 후보와 검사 결과를 먼저 살펴보세요.',
    aiBudget: 'AI 사용 현황을 확인하는 공간이에요. 기간과 표시된 기준을 함께 살펴보세요.',
    settings: '화면과 연결 설정을 확인할 수 있어요. 바꾸려는 항목의 설명부터 읽어 보세요.',
    aura: '테마 스튜디오에서 화면 색과 분위기를 고를 수 있어요. 미리보기를 보며 편안한 조합을 찾아보세요.'
  });
  const FALLBACK = '이 화면의 제목과 항목을 먼저 살펴보세요. 아래 바로가기로 주요 화면에 이동할 수 있어요.';
  const BUBBLE_MS = 6000;
  const BUBBLE_LINES = Object.freeze({
    home: Object.freeze(['오늘 도장 찍으셨어요?', '회장님, 오늘 한 칸 채워볼까요?', '오늘의 흐름을 한눈에 볼 수 있어요.']),
    yearGoals: Object.freeze(['올해 목표, 어디까지 왔는지 볼까요?', '밀려도 괜찮아요. 다시 채우면 돼요.']),
    milestones: Object.freeze(['소중한 변화가 여기 모여 있어요.', '빛나는 순간을 하나씩 꺼내봐요.']),
    intake: Object.freeze(['떠오른 생각, 유나에게 맡겨봐요!', '짧은 메모도 깔끔하게 정리돼요.']),
    agentReview: Object.freeze(['사무실 식구들이 인사 기다려요!', '층마다 누가 있는지 둘러볼까요?']),
    monthlyReport: Object.freeze(['컨퍼런스 룸 브리핑 시간이에요.', '이번 기간 흐름을 함께 짚어봐요.']),
    organization: Object.freeze(['우리 팀 식구들을 소개해 드릴게요.', '각 팀이 맡은 역할을 둘러보세요.']),
    ilbo: Object.freeze(['이번 주 HANI 일보가 왔어요!', '따끈한 사내 소식을 읽어볼까요?']),
    board: Object.freeze(['라운지에 새 이야기가 올라왔어요.', '가볍게 한 줄 남겨봐도 좋아요.']),
    investment: Object.freeze(['포트폴리오 흐름을 차분히 봐요.', '기준 날짜부터 먼저 확인해 봐요.']),
    investmentCommittee: Object.freeze(['종목별 투자 근거를 살펴볼까요?', '리포트와 월간 자료가 모여 있어요.']),
    investmentIntake: Object.freeze(['최신 자산 숫자를 맞춰볼까요?', '반영 전 미리보기 꼭 확인해요.']),
    asset: Object.freeze(['전체 자산 구성을 한눈에 봐요.', '계좌별 흐름을 차분히 살펴보세요.']),
    ledger: Object.freeze(['이번 달 지출 한 줄 정리해 볼까요?', '계획한 소비인지 함께 확인해요.']),
    newsroom: Object.freeze(['오늘 주요 소식만 쏙 모아왔어요.', '관심 종목 뉴스 흐름을 살펴봐요.']),
    diet: Object.freeze(['하루 숫자보다 흐름이 중요해요!', '오늘도 무리하지 말고 기록해요.']),
    exercise: Object.freeze(['오늘 페이스도 아주 좋아요!', '꾸준한 한 걸음이 모여 큰 힘 돼요.']),
    reading: Object.freeze(['마음에 남은 문장 하나 적어볼까요?', '다음에 읽을 책도 골라보세요.']),
    study: Object.freeze(['오늘 퀴즈 한 문제 풀어볼까요?', '틀린 문제도 좋은 힌트가 돼요.']),
    university: Object.freeze(['이번 주 강의와 마감 챙겨볼까요?', '주차별 계획을 차근차근 확인해요.']),
    certificate: Object.freeze(['시험 일정까지 차분히 준비해요.', '오늘 공부 분량부터 체크해 봐요.']),
    wishlist: Object.freeze(['눈여겨본 아이템, 여기 모아둬요.', '링크만 붙여넣어도 금방 정리돼요.']),
    travel: Object.freeze(['다음 여행 동선을 그려볼까요?', '다녀온 좋은 장소도 남겨보세요.']),
    movie: Object.freeze(['재밌게 본 작품 한 줄 남겨봐요.', '보고 싶은 목록도 슬쩍 꺼내봐요.']),
    game: Object.freeze(['오늘 응원할 팀 경기 확인해 봐요!', '승패보다 시즌 흐름을 함께 봐요.']),
    diary: Object.freeze(['오늘 기억할 한 줄 남겨볼까요?', '회장님의 하루를 조용히 적어봐요.']),
    tasks: Object.freeze(['오늘 할 일부터 하나씩 지워봐요!', '지금 바로 할 한 가지를 골라봐요.']),
    procrastination: Object.freeze(['삐진 직원이 있어요…', '미뤄둔 일, 지금 한 번 볼까요?']),
    calendar: Object.freeze(['오늘 일정이 겹치지 않게 봐요.', '쉬는 시간도 일정에 넣어두세요.']),
    work: Object.freeze(['중요한 업무 순서부터 잡아봐요.', '남은 후속 조치도 놓치지 마세요.']),
    drive: Object.freeze(['필요한 파일을 빠르게 찾아볼까요?', '연결된 폴더 상태를 확인해 봐요.']),
    weeklyBoard: Object.freeze(['급한 건부터 천천히 살펴봐요.', '다음 행동을 먼저 확인해 봐요.']),
    aiWork: Object.freeze(['AI 팀원들이 한 일을 확인해 봐요.', '담당자별 작업 결과를 모아뒀어요.']),
    dev: Object.freeze(['개발 진행 상황을 한눈에 봐요.', '바뀐 부분과 기록을 살펴보세요.']),
    geminiReports: Object.freeze(['차분히 정리된 보고서를 읽어봐요.', '새로운 분석 노트가 준비됐어요.']),
    deployment: Object.freeze(['배포 후보와 검사 상태를 확인해요.', '안전하게 검증된 것만 올려요.']),
    aiBudget: Object.freeze(['이번 주 남은 한도를 살펴볼까요?', '여유 있게 작업 일정을 맞춰봐요.']),
    aura: Object.freeze(['오늘 기분에 맞는 색을 골라봐요!', '계절 테마로 분위기를 바꿔보세요.']),
    settings: Object.freeze(['백업과 연결 상태를 점검해 봐요.', '도우미 표시도 여기서 바꿀 수 있어요.']),
    policy: Object.freeze(['사내 규칙과 기준을 확인해 봐요.', '정해진 원칙을 한눈에 볼 수 있어요.']),
    aiTeam: Object.freeze(['함께 일하는 팀원들을 불러볼까요?', '담당자별 역할을 살펴볼 수 있어요.']),
    characterArchive: Object.freeze(['동료들의 이야기를 펼쳐볼까요?', '한 명씩 프로필을 구경해 보세요.'])
  });
  const BUBBLE_FALLBACK = Object.freeze(['회장님, 무엇이든 편하게 눌러보세요.', '오늘도 천천히 한 걸음씩 가요!', '궁금한 화면이면 저를 눌러주세요.']);
  const bubbleCursor = new Map();
  function bubbleText(view) {
    const key = String(view || '').split('/')[0] || 'home';
    const lines = Object.hasOwn(BUBBLE_LINES, key) ? BUBBLE_LINES[key] : BUBBLE_FALLBACK;
    const index = bubbleCursor.get(key) || 0;
    bubbleCursor.set(key, (index + 1) % lines.length);
    return lines[index];
  }
  // Two missing time bands in the existing tap bank; public character voices only.
  const WARM = Object.freeze({
    hani: ['점심엔 잠깐 쉬자. 오후 방향은 같이 잡으면 돼♡', '늦은 밤이네. 새 아이디어는 내일 같이 펼쳐보자♡'],
    yuna: ['점심 안내도 제가 맡을게요! 잠깐 쉬었다 가세요!', '야간 안내는 제가 맡을게요. 편히 쉬세요!'],
    mir: ['점심의 짧은 쉼도 좋은 연결점이 되겠네요.', '밤의 생각은 잠시 접어두어도 괜찮아요.'],
    seoyun: ['점심에는 잠깐 환기해요. 다음 순서는 차분히 잡을게요.', '늦었네요. 이어 볼 지점은 내일 차분히 짚어봐요.'],
    dohyun: ['점심엔 손도 눈도 쉬어가요. 한 단계씩 가면 돼요.', '오늘은 여기까지도 좋아요. 내일 한 단계 이어가요.'],
    serin: ['점심엔 다른 풍경도 볼까요? 뜻밖의 힌트가 있거든요.', '밤에는 생각을 느슨하게 풀어도 좋아요.'],
    yuri: ['점심 휴식도 확인 완료! 편히 쉬었다 오세요.', '늦은 밤이네요. 충분히 쉬는지도 챙겨주세요.'],
    arin: ['점심엔 창밖도 봐요. 눈이 편해야 화면도 잘 보이죠.', '화면은 잠시 내려두고 눈도 쉬어주세요.'],
    gaeun: ['점심 시간의 여유도 챙겨주세요. 안내는 제가 도울게요.', '늦은 호출도 괜찮아요. 그래도 휴식은 꼭 챙겨주세요.'],
    jieun: ['따뜻한 점심 드세요. 잠깐의 여유도 소중하니까요.', '늦은 밤이네요. 오늘의 고민은 잠시 내려놓으셔도 돼요.'],
    haru: ['점심엔 좋아하는 차 한 잔 어때요? 천천히 골라요.', '조용한 밤엔 가벼운 책 한 장도 좋겠네요.'],
    naeun: ['점심 맛있게 드세요~ 든든하게 먹고 쉬어가요!', '이제 쉬어가요~ 포근한 잠도 꼭 챙겨요.'],
    hina: ['점심 맛있게 드세용! 쉬는 시간도 필요해용♡', '오늘 복습은 여기까지 해도 돼용. 푹 쉬어용♡'],
    minji: ['점심엔 기분 좋은 장면 하나 찾아볼까요?', '하루의 엔딩은 포근하게! 오늘도 수고했어요.'],
    sooyeon: ['점심엔 잠깐 호흡 고르고 가요. 페이스는 천천히요.', '오늘 페이스는 여기까지. 회복할 시간도 챙겨요.'],
    sua: ['점심에는 잠시 쉬어요. 다음 이야기는 차분히 이어가요.', '늦은 밤까지 수고했어요. 편안히 마무리하세요.'],
    taeo: ['점심 맛있게 드세요. 오후 안내도 차근차근 도울게요.', '오늘도 고생하셨어요. 다음 이야기는 내일 이어가요.'],
    hyejin: ['점심에는 수첩도 잠깐 덮고 식사할게요.', '내일 메모만 남기고 쉴게요. 편히 쉬세요.'],
    ieum: ['점심에는 파일철도 잠깐 덮어둘게요.', '열린 메모는 내일 이어 볼게요. 푹 쉬세요.'],
    daon: ['점심엔 잠깐 거리 두고 쉬어요. 여유도 필요하니까요.', '늦은 밤엔 판단도 쉬어가요. 내일 다시 살펴봐요.'],
    yoonseul: ['점심엔 책갈피를 끼워두고 쉬어가요.', '오늘의 책장은 여기까지. 내일 또 함께 펼쳐봐요.']
  });
  // Pick suitable public lines, excluding old planned-hire and unperformed-work claims.
  const TAP_PICKS = Object.freeze({hyejin:[0,0,0],ieum:[0,0,0],hani:[2,2,0],gaeun:[0,0,2],yuna:[2,2,2],mir:[2,1,0],seoyun:[2,1,0],dohyun:[1,0,0],serin:[1,1,0],yuri:[0,2,2],arin:[1,0,2],jieun:[0,1,0],haru:[1,1,1],naeun:[1,1,2],hina:[0,0,1],minji:[1,0,0],sooyeon:[0,1,0],sua:[0,1,0],taeo:[2,1,0],daon:[1,0,0],yoonseul:[0,2,1]});
  // Local UI identities only; the canonical employee roster stays at 19.
  const PETS = Object.freeze([
    Object.freeze({id:'pet-cat', name:'치즈', rank:'사무실 고양이', voice:'야옹! ', call:'냥', lines:Object.freeze({morning:'좋은 아침이다냥. 햇볕 자리는 예약했어요.', lunch:'점심이다냥! 낮잠도 일정에 넣어 주세요.', afternoon:'나른한 오후다냥. 키보드 위가 제 지정석인데요.', evening:'복도 순찰 완료, 이상 무다옹.', night:'졸린 밤이다냥. 관심은 없지만 곁에 있을게요.'})}),
    Object.freeze({id:'pet-dog', name:'크림', rank:'사무실 강아지', voice:'멍! ', call:'멍', lines:Object.freeze({morning:'좋은 아침, 멍! 오늘도 모두 무사 출근!', lunch:'점심시간 알림은 제가 일등이에요! 멍!', afternoon:'오후엔 산책 어때요? 꼬리 흔들며 기다릴게요!', evening:'퇴근길 에스코트 예약 받습니다! 멍!', night:'졸리면 푹 쉬어요. 발치에서 지켜줄게요, 멍.'})}),
    Object.freeze({id:'pet-bori', name:'보리', rank:'로비 지킴이 리트리버', voice:'멍, ', call:'멍', lines:Object.freeze({morning:'좋은 아침, 멍. 로비는 제가 느긋하게 지킬게요.', lunch:'점심엔 제 옆에서 한숨 돌려요.', afternoon:'햇살이 따뜻해서 눈이 감겨요. 멍.', evening:'오늘도 무사히 와 줘서 고마워요.', night:'잠깐 누워서 기다릴게요. 편히 쉬어요, 멍.'})}),
    Object.freeze({id:'pet-rabbit', name:'모찌', rank:'사무실 토끼', voice:'깡총, ', call:'깡총', lines:Object.freeze({morning:'좋은 아침, 깡총. 햇살이 머무는 자리네요.', lunch:'점심엔 살며시 쉬어요. 간식보다 평온이 좋아요.', afternoon:'나른한 오후네요. 오늘은 여기서 지켜볼게요.', evening:'저녁엔 귀 쫑긋. 발소리가 다정해서 알아봤어요.', night:'고요한 밤이네요. 잠깐 눈을 감아도 될까요.'})})
  ]);
  function pet(person) { return PETS.find(p => p.id === person?.id); }
  const links = [['tasks', '오늘 할 일'], ['agentReview', '사무실'], ['ilbo', '하니 일보'], ['investmentCommittee', '투자 리포트']];
  function kstDate(now = Date.now()) { return new Date(Number(now) + KST).toISOString().slice(0, 10); }
  function duty(people, now = Date.now()) {
    const staff = [...people].filter(p => p.id !== 'seongmin' && p.status !== 'planned' && !pet(p)).sort((a,b) => a.id.localeCompare(b.id, 'en'));
    if (!staff.length) return null;
    const cycle = [...staff];
    // With 19 employees and four pets: 23 days, with 4..5 staff between pets.
    PETS.forEach((p, i) => cycle.splice(Math.floor((i + 1) * staff.length / PETS.length) + i, 0, p));
    const index = Math.floor((Number(now) + KST) / DAY);
    return cycle[((index % cycle.length) + cycle.length) % cycle.length];
  }
  function timeBand(now = Date.now()) {
    const hour = new Date(Number(now) + KST).getUTCHours();
    return hour < 6 || hour >= 22 ? 'night' : hour < 11 ? 'morning' : hour < 14 ? 'lunch' : hour < 18 ? 'afternoon' : 'evening';
  }
  function greeting(person, bank, now = Date.now()) {
    const resident = pet(person);
    if (resident) return resident.lines[timeBand(now)];
    const band = timeBand(now), warm = WARM[person.id] || ['점심 맛있게 드세요. 잠깐 쉬어가요.', '늦은 밤이네요. 편히 쉬세요.'];
    if (band === 'lunch' || band === 'night') return warm[band === 'lunch' ? 0 : 1];
    if (person.id === 'gaeun' && band === 'morning') return '좋은 아침이에요. 오늘 안내는 제가 도울게요.';
    if (person.id === 'yuna' && band === 'evening') return '오늘도 수고하셨어요! 편히 쉬세요!';
    const row = bank?.staff?.[person.id], pick = (TAP_PICKS[person.id] || [0,0,0])[band === 'morning' ? 0 : band === 'afternoon' ? 1 : 2];
    const line = row?.[band === 'afternoon' ? 'day' : band]?.[pick];
    return line || ({morning:'좋은 아침이에요. 오늘도 차근차근 시작해요.', afternoon:'오후에도 잠깐 쉬어가며 함께해요.', evening:'오늘도 수고하셨어요. 편안한 저녁 보내세요.'})[band];
  }
  function help(view, person = duty(people())) { return (pet(person)?.voice || '') + (HELP[String(view || '').split('/')[0]] || FALLBACK); }
  function news(releases, people, now = Date.now()) {
    const entries = Array.isArray(releases?.entries) ? releases.entries : [];
    const recent = entries.filter(e => {
      if (e.status !== 'released') return false;
      // Catalog dates have day precision only: treat them as KST midnight, never UTC midnight.
      const raw = e.publishedAt || e.date;
      const at = typeof raw === 'string' ? Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw + 'T00:00:00+09:00' : raw) : NaN;
      return Number.isFinite(at) && now >= at && now - at <= DAY;
    });
    const today = kstDate(now).slice(5), birthdays = people.filter(p => String(p.birthday || p.birthDate || '').slice(-5) === today);
    return {dot: recent.length > 0 || birthdays.length > 0, text: [recent.length ? '새 업데이트 · ' + recent[0].title : '', birthdays.length ? birthdays.map(p => p.name).join(', ') + ' 생일이에요!' : ''].filter(Boolean).join(' / ')};
  }
  const overlaps = (a,b) => a.left < b.right + 8 && a.right > b.left - 8 && a.top < b.bottom + 8 && a.bottom > b.top - 8;
  function slot(viewport, obstacles, size = 56) {
    const left = viewport.left + viewport.width - size - 16;
    let top = viewport.top + viewport.height - size - 16;
    // Lift only when an existing control occupies this corner; a bottom bar is an obstacle too.
    while (top >= viewport.top + 12) {
      const box = {left, top, right: left + size, bottom: top + size};
      const hits = obstacles.filter(b => overlaps(box,b));
      if (!hits.length) return box;
      top = Math.min(...hits.map(b => b.top)) - size - 8;
    }
    return null;
  }
  let root, face, panel, dot, title, greetingLine, helpLine, newsLine, bubbleEl, bubbleBody, bank, loadNews, returnFocus, pending = false, bubbleTimer = 0, bubbleBooted = false, bubbleDismissed = false, lastBubbleView = '';
  const POSITION_KEY = 'hani_helper_pos_v1';
  const HIDDEN_KEY = 'hani_helper_hidden_v1';
  let helperHidden = false;
  function readHidden() {
    try { return localStorage.getItem(HIDDEN_KEY) === '1'; } catch (_) { return false; }
  }
  function renderVisibilitySetting() {
    const host = document.getElementById('group-display')?.querySelector('.settings-group-body');
    if (!host) return;
    let card = document.getElementById('haniHelperSettings');
    if (!card) {
      card = document.createElement('div'); card.id = 'haniHelperSettings'; card.setAttribute('class', 'card full');
      card.innerHTML = '<div class="sh"><h3 id="haniHelperVisibilityTitle">도우미 표시</h3><button class="btn" type="button" role="switch" aria-labelledby="haniHelperVisibilityTitle" aria-describedby="haniHelperVisibilityHelp" aria-checked="true" data-helper-visibility>켜짐</button></div><p class="sub" id="haniHelperVisibilityHelp">이 기기에서 도우미를 표시해요. 꺼 둔 상태는 다음에도 기억해요.</p>';
      host.append(card);
    }
    const button = card.querySelector('[data-helper-visibility]');
    button.setAttribute('aria-checked', String(!helperHidden));
    button.textContent = helperHidden ? '꺼짐' : '켜짐';
  }
  function setHidden(hidden) {
    helperHidden = hidden;
    try { localStorage.setItem(HIDDEN_KEY, hidden ? '1' : '0'); } catch (_) {}
    renderVisibilitySetting(); place();
  }
  let position = null, drag = null, suppressClick = false;
  function readPosition() {
    try {
      const value = JSON.parse(localStorage.getItem(POSITION_KEY));
      if (value && value.v === 1 && Object.keys(value).length === 3 &&
        [value.x, value.y].every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1)) {
        // (1,1) is the default-slot marker, outside the reachable face top-left range.
        return value.x === 1 && value.y === 1 ? null : value;
      }
    } catch (_) {}
    return null;
  }
  function writePosition(value) {
    try { localStorage.setItem(POSITION_KEY, JSON.stringify(value)); } catch (_) {}
  }
  function viewportBox() {
    const vv = window.visualViewport;
    return {left: vv?.offsetLeft || 0, top: vv?.offsetTop || 0,
      width: vv?.width || window.innerWidth,
      height: Math.max(0, (vv?.height || window.innerHeight) - (parseFloat(getComputedStyle(root).getPropertyValue('--helper-safe-bottom')) || 0))};
  }
  function faceSize() { return face.getBoundingClientRect().width || (window.innerWidth > 850 ? 58 : 50); }
  function clampBox(left, top, viewport, size) {
    left = Math.max(viewport.left, Math.min(left, viewport.left + Math.max(0, viewport.width - size)));
    top = Math.max(viewport.top, Math.min(top, viewport.top + Math.max(0, viewport.height - size)));
    return {left, top, right: left + size, bottom: top + size};
  }
  function movePointer(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true; suppressClick = true; event.preventDefault();
    const viewport = viewportBox(), box = clampBox(drag.left + dx, drag.top + dy, viewport, faceSize());
    position = {x: (box.left - viewport.left) / Math.max(1, viewport.width), y: (box.top - viewport.top) / Math.max(1, viewport.height), v: 1};
    place();
  }
  function pointer(event) {
    if (event.type === 'pointerdown') {
      if (drag || !face.contains(event.target) || event.isPrimary === false || event.button !== 0) return;
      suppressClick = false;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY,
        left: parseFloat(root.style.left), top: parseFloat(root.style.top), previous: position, moved: false};
      face.setPointerCapture(event.pointerId);
    } else if (event.type === 'pointermove') movePointer(event);
    else if (drag && drag.id === event.pointerId) {
      if (event.type === 'pointerup') movePointer(event);
      const ended = drag; drag = null;
      if (event.type === 'pointerup') {
        suppressClick = true;
        if (ended.moved) { writePosition(position); schedulePlace(); }
        else if (!root.hidden) toggle();
      } else if (ended.moved) { position = ended.previous; place(); }
      if (face.hasPointerCapture(event.pointerId)) face.releasePointerCapture(event.pointerId);
    }
  }
  function people() { return window.HaniOrganizationRoster?.people || []; }
  function update() {
    if (!root) return;
    renderVisibilitySetting();
    window.HaniFunPreview?.refresh();
    const person = duty(people());
    if (!person) { schedulePlace(); return; }
    root.dataset.staff = person.id;
    face.setAttribute('aria-label', person.name + ' · 오늘의 도우미' + (loadNews?.dot ? ' · 새 소식 있음' : ''));
    title.textContent = person.name + ' · ' + person.rank;
    greetingLine.textContent = greeting(person, bank);
    helpLine.textContent = help(document.body.dataset.view, person);
    const affinityLine = panel.querySelector('.hani-helper-affinity');
    const affinity = window.HaniOfficeAffinity?.get(person.id) || {level:1,name:'처음 만남'};
    affinityLine.textContent = '오늘 당번과의 친밀도: Lv' + affinity.level + ' ' + affinity.name + ' ' + '♡'.repeat(affinity.level);
    for (const button of panel.querySelectorAll('[data-helper-go]')) {
      const label = links.find(([id]) => id === button.dataset.helperGo)?.[1];
      button.textContent = label + (pet(person) ? ' · ' + pet(person).call : '');
    }
    dot.hidden = !loadNews?.dot;
    newsLine.textContent = loadNews?.text || (loadNews ? '새 소식이 없어요.' : '소식을 확인하는 중이에요.');
    schedulePlace();
  }
  function clearBubbleTimer() {
    if (bubbleTimer && typeof clearTimeout === 'function') clearTimeout(bubbleTimer);
    bubbleTimer = 0;
  }
  function hideBubble(dismiss = false) {
    if (dismiss) bubbleDismissed = true;
    clearBubbleTimer();
    if (bubbleEl) bubbleEl.hidden = true;
  }
  function startBubble(view) {
    if (!bubbleEl || !bubbleBody || helperHidden || bubbleDismissed || !panel?.hidden) return;
    bubbleBody.textContent = bubbleText(view);
    bubbleEl.hidden = false;
    clearBubbleTimer();
    if (typeof setTimeout === 'function') bubbleTimer = setTimeout(() => hideBubble(), BUBBLE_MS);
  }
  function placeBubble(box, viewport, bounds, obstacles) {
    if (!bubbleEl || bubbleEl.hidden) return;
    const margin = 12, gap = 10;
    const areaLeft = Math.max(viewport.left, bounds.left) + margin;
    const areaRight = Math.min(viewport.left + viewport.width, bounds.left + bounds.width) - margin;
    const areaTop = viewport.top + margin;
    const areaBottom = viewport.top + viewport.height - margin;
    const maxWidth = Math.max(120, Math.min(248, areaRight - areaLeft));
    bubbleEl.style.maxWidth = maxWidth + 'px';
    const rect = bubbleEl.getBoundingClientRect();
    const w = Math.min(maxWidth, rect.width || Math.min(maxWidth, 200));
    const h = rect.height || 44;
    const onRight = (box.left + box.right) / 2 >= bounds.left + bounds.width / 2;
    const sides = onRight ? ['left', 'right', 'top', 'bottom'] : ['right', 'left', 'top', 'bottom'];
    const clampX = x => Math.max(areaLeft, Math.min(x, Math.max(areaLeft, areaRight - w)));
    const clampY = y => Math.max(areaTop, Math.min(y, Math.max(areaTop, areaBottom - h)));
    const hits = (c, o) => c.left < o.right + 4 && c.right + 4 > o.left && c.top < o.bottom + 4 && c.bottom + 4 > o.top;
    const fits = (side, x, y) => side === 'left' ? x >= areaLeft && x + w <= box.left - gap + 1 :
      side === 'right' ? x >= box.right + gap - 1 && x + w <= areaRight :
        side === 'top' ? y >= areaTop && y + h <= box.top - gap + 1 :
          y >= box.bottom + gap - 1 && y + h <= areaBottom;
    const coords = side => {
      const x = side === 'left' ? box.left - w - gap : side === 'right' ? box.right + gap : clampX(onRight ? box.right - w : box.left);
      const y = side === 'top' ? box.top - h - gap : side === 'bottom' ? box.bottom + gap : clampY((box.top + box.bottom - h) / 2);
      return {side, x, y, box: {left: x, top: y, right: x + w, bottom: y + h}};
    };
    const candidates = sides.map(coords);
    const chosen = candidates.find(c => fits(c.side, c.x, c.y) && c.x >= areaLeft && c.x + w <= areaRight &&
      c.y >= areaTop && c.y + h <= areaBottom && !obstacles.some(o => hits(c.box, o))) ||
      candidates.find(c => fits(c.side, c.x, c.y) && !hits(c.box, box)) ||
      {side: candidates[0].side, x: clampX(candidates[0].x), y: clampY(candidates[0].y)};
    bubbleEl.dataset.side = chosen.side;
    if (chosen.side === 'top' || chosen.side === 'bottom') bubbleEl.dataset.align = onRight ? 'end' : 'start';
    else delete bubbleEl.dataset.align;
    bubbleEl.style.left = Math.round(clampX(chosen.x)) + 'px';
    bubbleEl.style.top = Math.round(clampY(chosen.y)) + 'px';
  }
  function close(restore = false) {
    if (!panel || panel.hidden) return;
    panel.hidden = true; window.HaniFunPreview?.hide(); face.setAttribute('aria-expanded', 'false');
    if (restore) (returnFocus?.isConnected ? returnFocus : face).focus({preventScroll: true});
  }
  function open() {
    hideBubble();
    update(); returnFocus = document.activeElement;
    panel.hidden = false; face.setAttribute('aria-expanded', 'true');
    place(); panel.querySelector('[data-helper-close]').focus({preventScroll: true});
  }
  function toggle() { panel.hidden ? open() : close(true); }
  function onViewChange(view) {
    if (!root) return;
    const next = String(view || document.body.dataset.view || 'home').split('/')[0] || 'home';
    if (next === 'login') { hideBubble(); return; }
    const changed = !bubbleBooted || next !== lastBubbleView;
    place();
    if (root.hidden || helperHidden || bubbleDismissed || !panel.hidden) { hideBubble(); return; }
    if (changed && lastBubbleView !== next) {
      bubbleBooted = true; lastBubbleView = next;
      startBubble(next);
      place();
    }
  }
  function place() {
    if (!root) return;
    const visible = el => {
      if (!el || el.hidden) return false;
      const s = getComputedStyle(el), b = el.getBoundingClientRect();
      return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) !== 0 && b.width > 0 && b.height > 0;
    };
    const rail = document.getElementById('haniContextRemote'), app = document.getElementById('app');
    const login = document.body.dataset.view === 'login' || document.body.classList.contains('login-scroll-locked') ||
      document.body.classList.contains('login-locked') || app?.classList.contains('login-locked') || visible(document.getElementById('loginGate'));
    const modal = [...document.querySelectorAll('.modal.open,dialog[open],[role="dialog"],[aria-modal="true"]')].some(el => !root.contains(el) && visible(el));
    root.dataset.helperReason = login ? 'login' : helperHidden ? 'user-hidden' : modal ? 'modal' : !duty(people()) ? 'no-duty' : 'shown';
    root.hidden = root.dataset.helperReason !== 'shown';
    if (root.hidden) { close(); hideBubble(); return; }
    const viewport = viewportBox(), size = faceSize();
    const desktop = window.innerWidth > 850, column = {...viewport};
    const railBox = rail?.getBoundingClientRect();
    if (desktop && railBox?.width > 0 && railBox.height > 0 && !app?.classList.contains('hani-remote-mini')) {
      const mainBox = app?.querySelector('.main')?.getBoundingClientRect();
      column.left = Math.max(viewport.left, mainBox?.left || 0);
      column.width = Math.max(0, Math.min(viewport.left + viewport.width, railBox.left) - column.left);
    }
    // Floating UI reserves space on both sizes; ordinary scrolling controls never do.
    const floating = el => ['fixed', 'sticky'].includes(getComputedStyle(el).position);
    // Skip hidden subtrees (the inactive tabs) whole: nothing inside them can reserve space.
    let hiddenRoot = null;
    const controls = [...document.querySelectorAll('*')].filter(el => {
      if (hiddenRoot?.contains(el)) return false;
      const style = getComputedStyle(el);
      if (style.display === 'none') { hiddenRoot = el; return false; }
      return ['fixed', 'sticky'].includes(style.position) && !(desktop && el === rail);
    });
    // Open rail bounds the main column above. In mini mode only its controls reserve space,
    // preserving the existing viewport-corner placement over the rail's inert background.
    if (rail && floating(rail)) controls.push(...rail.querySelectorAll('button,summary,a[href],input,textarea,select,[role="button"]'));
    if (document.activeElement?.matches('input:not([type="hidden"]),textarea,select,[contenteditable="true"]')) controls.push(document.activeElement);
    const bubbleObstacles = controls
      .filter(el => !root.contains(el))
      .filter(visible)
      .map(el => el.getBoundingClientRect()).filter(b => b.width > 0 && b.height > 0 && b.right > viewport.left && b.left < viewport.left + viewport.width && b.bottom > viewport.top && b.top < viewport.top + viewport.height);
    const obstacles = position ? [] : bubbleObstacles;
    // Exhausted slots must not remove the helper. Phone fallback stays above a bottom bar.
    const fallback = {...column};
    if (!desktop) {
      const bars = obstacles.filter(b => b.width >= viewport.width / 2 && b.top >= viewport.top + viewport.height / 2 && b.bottom >= viewport.top + viewport.height - 16);
      if (bars.length) fallback.height = Math.max(84, Math.min(...bars.map(b => b.top)) - viewport.top);
    }
    const proposed = position ? {left: viewport.left + position.x * viewport.width, top: viewport.top + position.y * viewport.height} :
      slot(column, obstacles, size) || slot(fallback, [], size) || {left:column.left, top:viewport.top};
    // A moved helper keeps its saved spot, but on phones it steps off the top and bottom bars.
    if (position && !desktop && !drag) {
      const boxes = els => [...els].filter(el => el && !root.contains(el) && visible(el)).map(el => el.getBoundingClientRect());
      const bars = boxes(controls).filter(b => b.width >= viewport.width / 2 && b.height <= viewport.height / 4)
        .concat(boxes(document.querySelectorAll('#tabPills button')).filter(b => b.left < proposed.left + size && b.right > proposed.left)).sort((a, b) => a.top - b.top);
      for (const b of bars) if (proposed.top < b.bottom && proposed.top + size > b.top)
        proposed.top = b.top < viewport.top + viewport.height / 2 ? b.bottom + 8 : b.top - size - 8;
    }
    const box = clampBox(proposed.left, proposed.top, viewport, size);
    root.style.left = box.left + 'px'; root.style.top = box.top + 'px';
    const bounds = position ? viewport : column, gap = 12;
    const width = Math.max(0, Math.min(desktop ? 360 : 320, bounds.width - 32));
    panel.style.width = width + 'px';
    const above = box.top - viewport.top - 16 - gap;
    const below = viewport.top + viewport.height - box.bottom - 16 - gap;
    const upwards = above >= below;
    panel.style.maxHeight = Math.max(0, Math.max(above, below)) + 'px';
    panel.style.left = Math.max(bounds.left + 16, Math.min(box.right - width, bounds.left + bounds.width - width - 16)) + 'px';
    const height = panel.getBoundingClientRect().height;
    panel.style.top = Math.max(viewport.top + 16, Math.min(upwards ? box.top - height - gap : box.bottom + gap, viewport.top + viewport.height - height - 16)) + 'px';
    const activeView = String(document.body.dataset.view || 'home').split('/')[0] || 'home';
    if ((!bubbleBooted || activeView !== lastBubbleView) && activeView !== 'login') {
      bubbleBooted = true; lastBubbleView = activeView;
      if (!bubbleDismissed && panel.hidden) startBubble(activeView);
    }
    if (!panel.hidden) hideBubble();
    else placeBubble(box, viewport, bounds, bubbleObstacles);
  }
  function schedulePlace() {
    if (pending) return;
    pending = true; requestAnimationFrame(() => { pending = false; place(); });
  }
  function init() {
    if (root || document.getElementById('haniHelperBot')) return;
    root = document.createElement('aside'); root.id = 'haniHelperBot'; root.hidden = true;
    root.innerHTML = '<button class="hani-helper-face" type="button" aria-expanded="false" aria-controls="haniHelperSpeech"><span class="hani-helper-art" aria-hidden="true"></span><i class="hani-helper-dot" aria-hidden="true" hidden></i></button><div id="haniHelperBubble" class="hani-helper-bubble" role="status" aria-live="polite" hidden><button class="hani-helper-bubble-body" type="button" data-helper-bubble-open></button><button class="hani-helper-bubble-close" type="button" data-helper-bubble-close aria-label="말풍선 닫기">×</button></div><section id="haniHelperSpeech" class="hani-helper-speech" role="dialog" aria-modal="false" aria-labelledby="haniHelperTitle" hidden><header><div><small>오늘의 당번</small><h2 id="haniHelperTitle"></h2></div><button type="button" data-helper-close aria-label="도우미 닫기">×</button></header><div class="hani-helper-home"><p class="hani-helper-greeting"></p><p class="hani-helper-affinity"></p><h3>이 화면 도움말</h3><p class="hani-helper-help"></p><nav aria-label="도우미 바로가기"></nav><p class="hani-helper-news" aria-live="polite"></p></div></section>';
    document.body.append(root);
    face = root.querySelector('.hani-helper-face'); panel = root.querySelector('.hani-helper-speech'); dot = root.querySelector('.hani-helper-dot');
    bubbleEl = root.querySelector('.hani-helper-bubble'); bubbleBody = root.querySelector('.hani-helper-bubble-body');
    title = root.querySelector('h2'); greetingLine = root.querySelector('.hani-helper-greeting'); helpLine = root.querySelector('.hani-helper-help'); newsLine = root.querySelector('.hani-helper-news');
    const nav = root.querySelector('nav');
    for (const [id, label] of links) {
      if (!document.getElementById(id)) continue;
      const button = document.createElement('button'); button.type = 'button'; button.dataset.helperGo = id; button.textContent = label; nav.append(button);
    }
    const reset = document.createElement('button'); reset.type = 'button'; reset.dataset.helperReset = ''; reset.textContent = '제자리로'; panel.append(reset);
    helperHidden = readHidden();
    position = readPosition();
    window.HaniFunPreview?.mount(root, panel);
    const hideButton = document.createElement('button'); hideButton.type = 'button'; hideButton.setAttribute('class', 'btn');
    hideButton.dataset.helperHide = ''; hideButton.setAttribute('aria-label', '도우미 숨기기'); hideButton.textContent = '도우미 숨기기';
    panel.querySelector('.hani-helper-home').append(hideButton);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, pointer);
    document.addEventListener('click', event => {
      if (suppressClick && event.detail !== 0 && face.contains(event.target)) { suppressClick = false; event.preventDefault(); return; }
      if (event.target.closest('[data-helper-visibility]') && document.getElementById('haniHelperSettings')?.contains(event.target)) {
        setHidden(!helperHidden); return;
      }
      if (event.target.closest('[data-helper-hide]') && root.contains(event.target)) {
        setHidden(true);
        if (typeof toast === 'function') toast('설정에서 다시 켤 수 있어요');
        return;
      }
      if (window.HaniFunPreview?.action(event.target)) { schedulePlace(); return; }
      if (event.target.closest('[data-helper-bubble-close]') && root.contains(event.target)) {
        const refocus = bubbleEl?.contains(document.activeElement);
        hideBubble(true);
        if (refocus) face.focus({preventScroll: true});
        return;
      }
      if (event.target.closest('[data-helper-bubble-open]') && root.contains(event.target)) { open(); return; }
      if (face.contains(event.target)) { toggle(); return; }
      if (!root.contains(event.target)) { close(); schedulePlace(); return; }
      if (event.target.closest('[data-helper-close]')) { close(true); return; }
      if (event.target.closest('[data-helper-reset]')) { position = null; writePosition({x: 1, y: 1, v: 1}); place(); return; }
      const target = event.target.closest('[data-helper-go]');
      if (target && typeof showView === 'function') { close(true); showView(target.dataset.helperGo); }
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (!panel.hidden) { event.preventDefault(); close(true); }
      else if (bubbleEl && !bubbleEl.hidden && bubbleEl.contains(document.activeElement)) { event.preventDefault(); hideBubble(true); face.focus({preventScroll: true}); }
    });
    document.addEventListener('scroll', schedulePlace, {passive: true, capture: true});
    document.addEventListener('focusin', schedulePlace);
    document.addEventListener('input', schedulePlace);
    window.addEventListener('resize', schedulePlace, {passive: true});
    window.visualViewport?.addEventListener('resize', schedulePlace, {passive: true});
    window.visualViewport?.addEventListener('scroll', schedulePlace, {passive: true});
    // Canonical showView publishes this attribute; no navigation wrapper or event replacement.
    new MutationObserver(records => {
      const surfaces = '#app,#loginGate,.modal,dialog,[role="dialog"],[aria-modal="true"]';
      // Watch login/dialog transitions without following every animated content style.
      if (records.some(({target, removedNodes = []}) => !root.contains(target) &&
        (target === document.body || target.matches(surfaces) || target.querySelector(surfaces) ||
          [...removedNodes].some(el => el.matches?.(surfaces) || el.querySelector?.(surfaces))))) update();
    }).observe(document.body, {attributes: true, childList: true, subtree: true, attributeFilter: ['data-view', 'class', 'hidden', 'open', 'style']});
    update();
    const read = url => fetch(url, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('Helper data unavailable'); return r.json(); });
    read('./assets/data/office-tap-lines-v1.json').then(value => { bank = value; update(); }).catch(() => {});
    // 11/29 content split 1-b: same release feed as the history screen (content/ first, old feed as fallback)
    const contentLoader = globalThis.HaniContentLoader, releases = contentLoader ? contentLoader.fetchJson('releases/history-v1.json', {fallbackUrl: './assets/data/hani-history-releases-v1.json', validate: value => Array.isArray(value?.entries), timeoutMs: 8000}).then(result => result.data) : read('./assets/data/hani-history-releases-v1.json');
    releases.then(value => { loadNews = news(value, people()); update(); }).catch(() => { loadNews = {dot: false, text: '소식을 확인하지 못했어요.'}; update(); });
  }
  window.HaniHelperBot = Object.freeze({init, update, duty, kstDate, timeBand, greeting, help, news, slot, bubble: onViewChange, bubbleText});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true}); else init();
})();
// END HANI HELPER BOT
