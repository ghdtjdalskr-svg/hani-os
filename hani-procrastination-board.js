/* Read-only projection. No persistence, timers, observers or background work. */
(() => {
  'use strict';
  const DAY = 86400000;
  const LABELS = ['괜찮아요 😊', '살짝 서운', '삐짐 😤', '단단히 삐짐', '대삐짐'];
  const UNKNOWN_SPEECH = '회장님, 첫 기록부터 같이 시작해요.';
  // No record yet: each card greets with its own first line instead of one shared sentence.
  const FIRST_SPEECH = Object.freeze({
    steps:'만보기가 아직 새것이에요. 첫 산책 가요!',
    weight:'체중계가 첫 발걸음을 기다려요!',
    workout:'운동 기록 첫 칸, 제가 응원할게요!',
    quiz:'첫 문제지 준비해 뒀어용! 같이 풀어용!',
    wrongReview:'이거 아세요? 오답노트도 시작이 반!',
    assets:'첫 잔고 기록부터 차분히 시작해요.',
    ledger:'첫 영수증 한 장부터 같이 적어 봐요.',
    wishlist:'장바구니가 텅 비었어요. 첫 위시 골라요!',
    spendReview:'산 물건 첫 후기, 제가 제일 궁금해요!',
    culture:'첫 감상 한 줄이면 레디, 액션이에요!',
    tasks:'첫 할 일만 적어 주시면 제가 챙길게요.',
    diary:'회장님 첫 한 줄, 제일 먼저 읽고 싶어요♡',
    goals:'첫 목표를 세우면 제가 같이 지켜볼게요♡',
    backup:'첫 백업 한 번이면 기록이 든든해져요!',
    release:'배포 기록 확인하는 중이에용!'
  });
  const STAFF = {
    naeun: {
      name:'나은', role:'건강 · 루틴',
      lines:[
        '회장님, 오늘도 제가 응원해요!',
        '회장님, 오늘 기록 깜빡하셨죠?',
        '저 살짝 삐졌어요. 물 한 잔 어때요?',
        '흥, 잠깐 삐진 척만 할게요!',
        '구석에서 기다릴래요… 같이 해요.'
      ],
      thanks:'드디어! 고마워요♡ 오늘도 건강해요!',
      reply:'헤헤, 지금 바로 같이 챙겨요!',
      mediation:'회장님, 나은이가 구석에서 시무룩해요…'
    },
    hina: {
      name:'히나', role:'학습 · 최종 리뷰',
      lines:[
        '회장님♡ 오늘도 차근차근 가용!',
        '문제지가 회장님 기다리고 있어용!',
        '흥! 히나 삐졌어용. 한 문제만용?',
        '칠판 보고 있을게용. 오면 봐용!',
        '구석에서 문제지 안고 있을래용…'
      ],
      thanks:'드디어! 고마워요♡ 최고예용!',
      reply:'히히, 연필 딱 깎아 둘게용!',
      mediation:'회장님, 히나가 구석에서 문제지 안고 있어요…'
    },
    jieun: {
      name:'지은', role:'재무 · 자산',
      lines:[
        '회장님, 숫자가 차분히 쌓이고 있어요.',
        '정리할 숫자가 조금 기다려요.',
        '조금 서운해요. 장부 펴 둘게요.',
        '잠깐 등 돌릴게요. 오시면 봐요.',
        '구석에서 장부 안고 기다릴게요…'
      ],
      thanks:'드디어! 고마워요♡ 든든하네요.',
      reply:'좋아요, 계산기 바로 켜 둘게요.',
      mediation:'회장님, 지은이가 장부 안고 돌아앉았어요…'
    },
    haru: {
      name:'하루', role:'소비 · 구매 검토',
      lines:[
        '회장님, 취향이 예쁘게 모이고 있어요.',
        '목록이 회장님 손길을 기다려요.',
        '음, 살짝 삐졌어요. 하나만 볼까요?',
        '잠깐 뒤돌아 있을게요. 꼭 봐요!',
        '구석에서 메모지 접고 있을래요…'
      ],
      thanks:'드디어! 고마워요♡ 딱 알맞네요.',
      reply:'와, 그럼 목록부터 펼쳐 둘게요!',
      mediation:'회장님, 하루가 메모지 만지작거리고 있어요…'
    },
    minji: {
      name:'민지', role:'콘텐츠 · 문화',
      lines:[
        '회장님, 요즘 본 작품 재미있었죠?',
        '엔딩 크레딧 후 감상이 궁금해요!',
        '컷! 책이랑 영화 기록 기다려요.',
        '카메라 덮고 삐질래요. 한 줄만요!',
        '구석에서 팝콘 식히며 기다려요…'
      ],
      thanks:'드디어! 고마워요♡ 멋진 감상이에요!',
      reply:'진짜죠?! 팝콘 들고 기다릴게요!',
      mediation:'회장님, 민지가 카메라 덮고 구석에 있어요…'
    },
    hani: {
      name:'하니', role:'전략 · 총괄',
      lines:[
        '회장님, 오늘 하루도 들려주세요♡',
        '오늘 무슨 일 있었는지 궁금해요.',
        '조금 서운하네, 한 줄만 남겨줘요.',
        '나도 잠깐 삐진 척할래요. 진짜로!',
        '구석에서 일기장 안고 기다릴게요…'
      ],
      thanks:'드디어! 고마워요♡ 오늘도 수고했어요.',
      reply:'알겠어요, 차 한 잔 내어 올게요♡',
      mediation:''
    },
    gaeun: {
      name:'가은', role:'회장 비서',
      lines:[
        '회장님, 오늘 일정이 매끄럽네요.',
        '회장님, 지난 할 일이 하나 남았어요.',
        '조금 아쉽네요. 지금 같이 볼까요?',
        '수첩 덮고 잠깐 서운해할게요…',
        '구석에서 수첩 안고 기다리고 있어요.'
      ],
      thanks:'드디어! 고마워요♡ 깔끔하게 끝났네요.',
      reply:'네, 회장님! 바로 준비해 둘게요.',
      mediation:'회장님, 가은이가 수첩 안고 기다리고 있어요…'
    },
    sooyeon: {
      name:'수연', role:'여행 · 스포츠',
      lines:[
        '회장님, 오늘도 땀 흘릴 준비 됐죠?',
        '회장님! 몸 풀 시간 살짝 지났어요!',
        '승부욕 발동! 오늘 한 판 어때요?',
        '저 삐져서 스트레칭만 하고 있을래요!',
        '트랙 구석에서 기록표 보고 있어요…'
      ],
      thanks:'드디어! 고마워요♡ 오늘 최고예요!',
      reply:'좋았어요! 지금 바로 출발해요!',
      mediation:'회장님, 수연이가 운동화 끈만 만지고 있어요…'
    },
    yoonseul: {
      name:'윤슬', role:'러닝 리서처',
      lines:[
        '회장님, 이거 아세요? 복습이 힘이에요!',
        '회장님, 이거 아세요? 오답이 기다려요.',
        '조금 서운해요. 한 문제만 다시 봐요!',
        '책갈피만 만지작거리고 있을게요…',
        '구석에서 오답노트 꼭 안고 있어요…'
      ],
      thanks:'드디어! 고마워요♡ 딱 정리됐어요!',
      reply:'와! 오답노트 바로 펼쳐 놓을게요!',
      mediation:'회장님, 윤슬이가 책갈피 꽂아두고 기다려요…'
    },
    ieum: {
      name:'이음', role:'기록 · 지식 관리',
      lines:[
        '회장님 기록, 오늘도 안전해요.',
        '백업 한 번 해 두면 마음 편해요.',
        '조금 불안해요… 백업 한 번만요!',
        '기록 보관함 앞에서 서성이고 있어요.',
        '구석에서 외장 상자 꼭 안고 있어요…'
      ],
      thanks:'드디어! 고마워요♡ 기록이 든든해요.',
      reply:'네, 백업 버튼 바로 찾아 둘게요!',
      mediation:'회장님, 이음이가 기록 상자 안고 걱정해요…'
    }
  };
  const SPECS = [
    {
      id:'steps', title:'걸음 수 입력', owner:'naeun', route:'exercise', cadence:'주 1회', bounds:[7,14,30,60],
      lines:[
        '회장님, 오늘 산책길 가뿐했죠!',
        '만보기 숫자가 오늘 비어 있어요.',
        '저 삐졌어요. 잠깐 산책 어때요?',
        '흥, 운동화 끈만 만지고 있을게요!',
        '구석에서 만보기 흔들며 기다려요…'
      ],
      thanks:'드디어! 고마워요♡ 발걸음 가뿐해요!',
      reply:'헤헤, 같이 가볍게 걸어 봐요!',
      mediation:'회장님, 나은이가 만보기만 보고 있어요…'
    },
    {
      id:'weight', title:'체중 입력', owner:'naeun', route:'diet', cadence:'주 1회', bounds:[7,14,30,60],
      lines:[
        '회장님, 오늘도 물 챙겨 드셨죠?',
        '체중계가 회장님 발길을 기다려요.',
        '살짝 삐졌어요. 물 한 잔 마실까요?',
        '흥, 체중계 옆에서 토라져 있을게요!',
        '구석에서 물컵 안고 기다릴래요…'
      ],
      thanks:'드디어! 고마워요♡ 컨디션 최고예요!',
      reply:'좋아요, 물 한 모금부터 챙겨요!',
      mediation:'회장님, 나은이가 물컵 들고 시무룩해요…'
    },
    {
      id:'workout', title:'운동 세션 기록', owner:'sooyeon', route:'exercise', cadence:'주 1회', bounds:[7,14,30,60],
      lines:[
        '회장님, 오늘 흘린 땀 멋졌어요!',
        '오늘 운동 세트 기록이 비었어요!',
        '승부욕 발동! 가볍게 한 세트 어때요?',
        '저 삐져서 스트레칭만 하고 있을래요!',
        '땀 닦고 트랙 구석에서 기다려요…'
      ],
      thanks:'드디어! 고마워요♡ 오늘 땀 최고!',
      reply:'좋았어요! 한 세트 바로 가시죠!',
      mediation:'회장님, 수연이가 덤벨 옆에서 시무룩해요…'
    },
    {
      id:'quiz', title:'미완료 퀴즈 풀기', owner:'hina', route:'study', cadence:'문제 예정일 기준', bounds:[7,14,30,60],
      lines:[
        '회장님♡ 오늘 문제지 술술 풀리네용!',
        '문제지가 책상에서 기다리고 있어용!',
        '흥! 히나 삐졌어용. 한 문제만용?',
        '문제지 덮고 살짝 돌아앉을래용!',
        '구석에서 문제지 꼭 안고 있을래용…'
      ],
      thanks:'드디어! 고마워요♡ 백점 예감이에용!',
      reply:'히히, 새 문제지 바로 펼쳐 둘게용!',
      mediation:'회장님, 히나가 문제지 안고 삐졌어요…'
    },
    {
      id:'wrongReview', title:'오답노트 복습', owner:'yoonseul', route:'study', cadence:'2주 1회', bounds:[14,30,45,60],
      lines:[
        '회장님, 오답 정리 흐름이 좋아요!',
        '빨간펜 든 오답노트가 기다려요.',
        '조금 서운해요. 한 줄만 다시 봐요!',
        '책갈피만 만지작거리고 있을게요…',
        '구석에서 빨간펜 꼭 쥐고 있어요…'
      ],
      thanks:'드디어! 고마워요♡ 깔끔히 복습됐어요!',
      reply:'와, 빨간펜이랑 노트 펴 둘게요!',
      mediation:'회장님, 윤슬이가 빨간펜 쥐고 기다려요…'
    },
    {
      id:'assets', title:'자산 업데이트', owner:'jieun', route:'investmentIntake', cadence:'월 1회', bounds:[31,45,60,90],
      lines:[
        '회장님, 포트폴리오가 참 단정하네요.',
        '이번 달 잔고 확인이 기다리고 있어요.',
        '살짝 서운해요. 포트폴리오 봐둘까요?',
        '차트 접고 잠깐 돌아앉아 있을게요.',
        '구석에서 잔고표 안고 기다릴게요…'
      ],
      thanks:'드디어! 고마워요♡ 잔고가 든든해요.',
      reply:'좋아요, 포트폴리오 바로 열어 둘게요.',
      mediation:'회장님, 지은이가 잔고표 안고 돌아앉았어요…'
    },
    {
      id:'ledger', title:'가계부 입력', owner:'jieun', route:'ledger', cadence:'월 1회', bounds:[31,45,60,90],
      lines:[
        '회장님, 영수증 정리가 깔끔하네요.',
        '서랍 속 영수증들이 기다리고 있어요.',
        '조금 서운해요. 영수증 같이 볼까요?',
        '영수증 묶음만 만지작거릴게요…',
        '구석에서 영수증 철 안고 기다려요…'
      ],
      thanks:'드디어! 고마워요♡ 숫자가 딱 맞네요.',
      reply:'네, 영수증 정리 칸 바로 켜 둘게요.',
      mediation:'회장님, 지은이가 영수증 철 안고 있어요…'
    },
    {
      id:'wishlist', title:'위시리스트 정리', owner:'haru', route:'wishlist', cadence:'월 1회', bounds:[31,45,60,90],
      lines:[
        '회장님, 장바구니 취향이 멋져요!',
        '장바구니 목록이 손길을 기다려요.',
        '음, 살짝 삐졌어요. 하나만 비울까요?',
        '장바구니 덮고 잠깐 토라져 있을게요.',
        '구석에서 장바구니 접고 있을래요…'
      ],
      thanks:'드디어! 고마워요♡ 목록이 깔끔해요.',
      reply:'와, 장바구니부터 같이 펼쳐 봐요!',
      mediation:'회장님, 하루가 장바구니만 보고 있어요…'
    },
    {
      id:'spendReview', title:'소비 후속 리뷰', owner:'haru', route:'ledger', cadence:'구매 후 한 달', bounds:[31,45,60,90],
      lines:[
        '회장님, 산 물건 잘 쓰시니 뿌듯해요.',
        '지난번 산 물건 후기가 궁금해요.',
        '조금 서운해요. 별점 하나만 남길까요?',
        '후기 카드만 만지작거리고 있을게요.',
        '구석에서 후기 메모지 접고 있어요…'
      ],
      thanks:'드디어! 고마워요♡ 후기가 알차네요.',
      reply:'좋아요, 후기 칸 바로 열어 둘게요!',
      mediation:'회장님, 하루가 후기 메모지 만지작거려요…'
    },
    {
      id:'culture', title:'책·영화 기록', owner:'minji', route:'movie', cadence:'월 1회', bounds:[31,45,60,90],
      lines:[
        '회장님, 오늘 본 감상 멋졌어요!',
        '엔딩 크레딧 후 감상이 궁금해요!',
        '컷! 책이랑 영화 감상 기다려요.',
        '카메라 덮고 삐질래요. 한 줄 감상!',
        '구석에서 팝콘 식히며 기다려요…'
      ],
      thanks:'드디어! 고마워요♡ 멋진 감상이에요!',
      reply:'진짜죠?! 감상 노트 펼쳐 둘게요!',
      mediation:'회장님, 민지가 감상 노트 덮고 삐졌어요…'
    },
    {
      id:'tasks', title:'밀린 할 일', owner:'gaeun', route:'tasks', cadence:'마감일 기준', bounds:[7,14,30,60],
      lines:[
        '회장님, 오늘 마감이 매끄럽네요.',
        '지난 마감 할 일이 하나 남았어요.',
        '조금 아쉽네요. 마감 같이 볼까요?',
        '일정표 덮고 잠깐 서운해할게요…',
        '구석에서 마감 수첩 안고 기다려요…'
      ],
      thanks:'드디어! 고마워요♡ 마감이 깔끔해요.',
      reply:'네, 회장님! 바로 준비해 둘게요.',
      mediation:'회장님, 가은이가 마감 수첩 안고 있어요…'
    },
    {
      id:'diary', title:'하루 한 줄 기록', owner:'hani', route:'diary', cadence:'주 1회', bounds:[7,14,30,60],
      lines:[
        '회장님, 오늘 한 줄도 든든하네요♡',
        '오늘의 한 줄 이야기가 궁금해요.',
        '조금 서운하네, 한 줄만 남겨줘요.',
        '나도 잠깐 삐진 척할래요. 진짜로!',
        '구석에서 한 줄 노트 안고 기다려요…'
      ],
      thanks:'드디어! 고마워요♡ 한 줄이 참 좋아요.',
      reply:'알겠어요, 차 한 잔 내어 올게요♡'
    },
    {
      id:'goals', title:'목표 점검', owner:'hani', route:'settings', cadence:'월 1회', bounds:[31,45,60,90],
      lines:[
        '회장님, 목표 지도가 선명하네요♡',
        '이번 달 목표, 한 번 같이 볼까요?',
        '목표판에 먼지가 살짝 앉았어요.',
        '나 목표판 앞에서 팔짱 꼈어요. 흥!',
        '구석에서 목표 지도 펼쳐 놓고 있어요…'
      ],
      thanks:'드디어! 고마워요♡ 방향이 딱 잡혔어요.',
      reply:'좋아요, 목표판 바로 펼쳐 둘게요♡'
    },
    {
      id:'backup', title:'데이터 백업', owner:'ieum', route:'settings', cadence:'월 1회', bounds:[31,45,60,90],
      lines:[
        '회장님 기록, 오늘도 안전해요.',
        '백업 한 번 해 두면 마음 편해요.',
        '조금 불안해요… 백업 한 번만요!',
        '기록 보관함 앞에서 서성이고 있어요.',
        '구석에서 외장 상자 꼭 안고 있어요…'
      ],
      thanks:'드디어! 고마워요♡ 기록이 든든해요.',
      reply:'네, 백업 버튼 바로 찾아 둘게요!',
      mediation:'회장님, 이음이가 기록 상자 안고 걱정해요…'
    },
    {
      id:'release', title:'새 배포 소식', owner:'hina', route:'deployment', cadence:'주 1회', bounds:[7,14,21,30],
      lines:[
        '회장님♡ 최근 배포로 앱이 싱싱해용!',
        '새 배포 소식 기다리고 있어용!',
        '흥! 배포 소식이 뜸해서 심심해용.',
        '배포 상자에 먼지 쌓이는 중이에용!',
        '구석에서 배포 일정표 안고 있을래용…'
      ],
      thanks:'드디어! 고마워요♡ 새 버전 나왔어용!',
      reply:'히히, 배포센터 바로 열어 둘게용!',
      mediation:'회장님, 히나가 배포 상자 안고 기다려요…'
    }
  ];
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const rows = x => Array.isArray(x) ? x.filter(object) : [];
  const positive = x => (typeof x === 'number' || typeof x === 'string' && x.trim() !== '') && Number.isFinite(Number(x)) && Number(x) > 0;
  // Date-only values are calendar dates in KST. Timestamps must carry an explicit zone.
  function dayNumber(value) {
    if (typeof value !== 'string') return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const ms = Date.parse(value + 'T00:00:00Z');
      return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === value ? ms / DAY : null;
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || dayNumber(value.slice(0,10)) === null) return null;
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? Math.floor((ms + 9 * 3600000) / DAY) : null;
  }
  function elapsed(value, now = new Date().toISOString()) {
    const day = dayNumber(value), today = dayNumber(now);
    return day === null || today === null || day > today ? null : today - day;
  }
  function stage(days, bounds = [1,7,14,30]) {
    return !Number.isInteger(days) || days < 0 ? null : bounds.filter(bound => days >= bound).length;
  }
  function latest(values, now) {
    return values.filter(value => elapsed(value, now) !== null).sort((a,b) => dayNumber(b) - dayNumber(a))[0] || null;
  }
  function oldest(values, now) {
    return values.filter(value => elapsed(value, now) !== null).sort((a,b) => dayNumber(a) - dayNumber(b))[0] || null;
  }
  function updated(row) { return row.updatedAt || row.importedAt || row.createdAt; }
  function project(input, now = new Date().toISOString(), release = null) {
    const state = object(input) ? input : {};
    // 새 배포 소식: days since the newest released entry of the shared release catalog
    // (loaded once by the organization hub; this board never fetches). Unloaded → unknown.
    const releaseDate = object(release) && typeof release.date === 'string' ? release.date : null;
    const projects = rows(state.learningProjects).filter(p => typeof p.id === 'string' && p.id.trim());
    const activeProjectIds = new Set(projects.filter(p => !['paused','archived'].includes(p.status)).map(p => p.id));
    const quizzes = rows(state.learningQuizzes);
    const pendingQuizzes = quizzes.filter(q =>
      ['pending','in_progress'].includes(q.status) &&
      typeof q.projectId === 'string' && activeProjectIds.has(q.projectId) &&
      rows(q.questions).length && elapsed(q.scheduledDate || q.date, now) !== null
    );
    const completedQuiz = latest(quizzes.filter(q => q.status === 'completed').map(q => q.completedAt), now);
    const oldestQuiz = oldest(pendingQuizzes.map(q => q.scheduledDate || q.date), now);

    const wrongs = rows(state.learningWrongAnswers).filter(w => typeof w.projectId === 'string' && activeProjectIds.has(w.projectId));
    const reviewedStates = new Set(['reviewed','retry_completed','mastered']);
    const pendingWrongs = wrongs.filter(w => !reviewedStates.has(w.reviewStatus) && elapsed(w.lastWrongDate || w.firstWrongDate || updated(w), now) !== null);
    const reviewedWrong = latest(wrongs.filter(w => reviewedStates.has(w.reviewStatus)).map(w => w.lastRetryAt || w.reviewedAt || w.masteredAt || updated(w)), now);
    const oldestWrong = oldest(pendingWrongs.map(w => w.lastWrongDate || w.firstWrongDate || updated(w)), now);

    const wishes = rows(state.wishlistItems).filter(r => typeof r.name === 'string' && r.name.trim());
    const spends = rows(state.spendReviews).filter(r => typeof r.date === 'string' && dayNumber(r.date) !== null || rows(r.reviews).length);
    const pendingSpends = spends.filter(r => !rows(r.reviews).length && elapsed(r.date, now) !== null);
    const reviewedSpend = latest(spends.flatMap(r => rows(r.reviews)).map(rv => rv.date || updated(rv)), now);
    const oldestSpend = oldest(pendingSpends.map(r => r.date), now);

    const validTasks = rows(state.tasks).filter(t => typeof t.done === 'boolean' || (typeof t.text === 'string' && t.text.trim()) || elapsed(t.due || t.dueAt, now) !== null);
    const overdueTasks = validTasks.filter(t => !t.done && t.dueKnown !== false && (elapsed(t.due || t.dueAt, now) ?? 0) >= 1);
    const oldestTask = oldest(overdueTasks.map(t => t.due || t.dueAt), now);

    const bookDates = rows(state.books).filter(r => r.title === undefined || (typeof r.title === 'string' && r.title.trim())).map(r => r.completedDate || r.readDate || updated(r));
    const movieDates = rows(state.movies).filter(r => r.title === undefined || (typeof r.title === 'string' && r.title.trim())).map(r => r.watchedDate || updated(r));

    const dates = {
      steps: latest(rows(state.exercise).filter(r => positive(r.steps)).map(r => r.date), now),
      weight: latest(rows(state.body).filter(r => positive(r.weight)).map(r => r.date), now),
      workout: latest([...rows(state.exercise).filter(r => r.strength === true).map(r => r.date), ...rows(state.strength).map(r => r.date)], now),
      quiz: elapsed(completedQuiz, now) === 0 ? completedQuiz : oldestQuiz || completedQuiz,
      wrongReview: elapsed(reviewedWrong, now) === 0 ? reviewedWrong : oldestWrong || reviewedWrong,
      assets: latest(rows(state.investmentBrokerSnapshots).filter(r => r.status === 'confirmed' && (r.mode === 'actual' || r.recordType === 'positions')).map(r => updated(r) || r.snapshotDate), now),
      ledger: latest(rows(state.ledgerMonths).filter(r => rows(r.items).length).map(updated), now),
      wishlist: latest(wishes.map(updated), now),
      spendReview: elapsed(reviewedSpend, now) === 0 ? reviewedSpend : oldestSpend || reviewedSpend,
      culture: latest([...bookDates, ...movieDates], now),
      tasks: oldestTask,
      diary: latest(rows(state.diaries).filter(r => typeof r.content === 'string' && r.content.trim()).map(r => r.date), now),
      goals: latest((Array.isArray(state.goalRegistry) ? rows(state.goalRegistry) : rows(object(state.goalRegistry) ? (state.goalRegistry.goals || state.goalRegistry.items) : [])).map(updated), now),
      backup: latest([object(state.meta) ? state.meta.lastBackupAt : null], now),
      release: latest([releaseDate], now)
    };
    const clears = {
      quiz: !pendingQuizzes.length && !!completedQuiz,
      wrongReview: !pendingWrongs.length && wrongs.some(w => reviewedStates.has(w.reviewStatus)),
      spendReview: !pendingSpends.length && spends.some(r => rows(r.reviews).length > 0),
      tasks: !overdueTasks.length && validTasks.length > 0
    };
    const thanksToday = {
      quiz: elapsed(completedQuiz, now) === 0,
      wrongReview: elapsed(reviewedWrong, now) === 0,
      spendReview: elapsed(reviewedSpend, now) === 0,
      tasks: false
    };
    const pendingCounts = {
      quiz: pendingQuizzes.length,
      wrongReview: pendingWrongs.length,
      spendReview: pendingSpends.length,
      tasks: overdueTasks.length
    };

    return SPECS.map(spec => {
      const date = dates[spec.id], rawDays = elapsed(date, now);
      const clear = !!clears[spec.id];
      const level = clear ? 0 : stage(rawDays, spec.bounds), staff = STAFF[spec.owner];
      const days = clear ? 0 : rawDays;
      const pending = Object.prototype.hasOwnProperty.call(pendingCounts, spec.id) ? pendingCounts[spec.id] : null;
      const celebrated = Object.prototype.hasOwnProperty.call(thanksToday, spec.id) ? thanksToday[spec.id] : rawDays === 0;
      const lines = Array.isArray(spec.lines) ? spec.lines : staff.lines;
      const thanks = spec.thanks || staff.thanks;
      const reply = spec.reply || staff.reply;
      const speech = celebrated ? thanks : level === null ? (FIRST_SPEECH[spec.id] || UNKNOWN_SPEECH) : (lines[level] ?? staff.lines[level]);
      const mediationText = spec.mediation || staff.mediation;
      const mediation = Number.isInteger(level) && level >= 3 && spec.owner !== 'hani' ? mediationText : null;
      return {
        ...spec, staff, reply,
        date: date ? new Date(dayNumber(date) * DAY).toISOString().slice(0,10) : null,
        days, level, pending, speech, mediation
      };
    });
  }
  function basisSuffix(item) {
    if (item.id === 'quiz' && item.pending !== null) return ` · 남은 문제지 ${item.pending}개`;
    if (item.id === 'wrongReview' && item.pending) return ` · 복습 대기 ${item.pending}개`;
    if (item.id === 'spendReview' && item.pending) return ` · 리뷰 대기 ${item.pending}건`;
    if (item.id === 'tasks' && item.pending) return ` · 마감 지난 일 ${item.pending}개`;
    return '';
  }
  let releaseInfo = null, releaseAsked = false, lastState = null;
  function render(state) {
    const root = document.getElementById('procrastinationBoard');
    if (!root) return;
    // Persistent cards: attach once, update text and pose through existing render calls.
    if (!root.children.length) root.innerHTML = SPECS.map(spec => {
      const staff = STAFF[spec.owner];
      return `<article class="pb-card" data-pb-card="${spec.id}"><div class="pb-copy"><p class="pb-owner">${staff.name} <span>${staff.role}</span></p><h3>${spec.title}</h3></div><div class="pb-scene"><div class="pb-bubble-wrap"><span class="pb-nametag">${staff.name}</span><p class="pb-speech"></p></div><span class="pb-portrait" role="img" aria-label="${staff.name}"></span><div class="pb-mediation" hidden><span class="pb-mediation-tag">하니 전무</span><p class="pb-mediation-text"></p></div></div><div class="pb-footer"><p class="pb-level"></p><div class="pb-gauge" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div><p class="pb-age"></p><p class="pb-basis"></p><div class="pb-actions"><button type="button" class="btn pb-reply-btn" data-pb-reply="${spec.id}">미안해, 지금 할게! 🐸</button><button type="button" class="btn" data-pb-go="${spec.route}">${spec.id === 'quiz' ? '문제 풀러 가기' : '기록하러 가기'} <span aria-hidden="true">↗</span></button></div></div></article>`;
    }).join('');
    lastState = state;
    // Ask the shared catalog once; when it answers, re-run this same render (persistent cards only update).
    const catalog = window.HaniReleaseCatalog;
    if (!releaseAsked && catalog && typeof catalog.load === 'function') {
      releaseAsked = true;
      Promise.resolve().then(() => catalog.load()).then(value => {
        // The catalog resolves to the validated entry array (older shape: {entries}); newest date wins.
        const entries = Array.isArray(value) ? value : value && Array.isArray(value.entries) ? value.entries : [];
        const dates = entries.filter(entry => entry && ['released','pages'].includes(entry.status) && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)).map(entry => entry.date).sort();
        releaseInfo = dates.length ? {date: dates[dates.length - 1]} : null;
        render(lastState);
      }).catch(() => {});
    }
    const model = project(state, undefined, releaseInfo);
    for (const item of model) {
      const card = root.querySelector(`[data-pb-card="${item.id}"]`);
      card.dataset.level = item.level === null ? 'unknown' : String(item.level);
      card.dataset.owner = item.owner;
      delete card.dataset.replied;
      card.querySelector('.pb-portrait').setAttribute('aria-label', `${item.staff.name} · ${item.level === null ? '기록 없음 · 기간 미확인' : item.level + '단계 · ' + LABELS[item.level]}`);
      card.querySelector('.pb-age').textContent = item.days === null ? '기록 없음 · 기간 미확인' : item.days === 0 ? '오늘은 괜찮아요' : item.level === 0 ? `${item.days}일째 · 아직 여유 있어요` : `${item.days}일째 미룸`;
      card.querySelector('.pb-level').textContent = item.level === null ? '아직 판단하지 않아요' : `${item.level}단계 · ${LABELS[item.level]}`;
      const speechEl = card.querySelector('.pb-speech');
      speechEl.textContent = item.speech;
      const mediationSlot = card.querySelector('.pb-mediation');
      mediationSlot.hidden = !item.mediation;
      card.querySelector('.pb-mediation-text').textContent = item.mediation || '';
      card.querySelector('.pb-basis').textContent = `${item.date ? '기준 ' + item.date : '확인된 날짜 없음'} · ${item.cadence}${basisSuffix(item)}`;
      card.querySelector('[data-pb-go]').onclick = () => showView(item.route);
      card.querySelector('[data-pb-reply]').onclick = () => {
        if (card.dataset.replied === 'true') return;
        card.dataset.replied = 'true';
        speechEl.textContent = item.reply || item.staff.reply;
        setTimeout(() => {
          delete card.dataset.replied;
          showView(item.route);
        }, 480);
      };
    }
    renderToon(model);
    const count = document.getElementById('procrastinationCount');
    if (count) count.textContent = `${model.filter(item => item.level > 0).length}개가 기다리는 중`;
  }
  // 오늘의 한 컷 (2.9.384): the three most-sulking staff as a chibi strip + level sticker chips. Read-only.
  const TOON_FACE = ['😊','🥺','😤','🙅','🫣'], TOON_SHORT = ['괜찮아','서운','삐짐','흥!','웅크림'];
  function renderToon(model) {
    const G = window.HaniGraphic;
    if (!G || typeof document.querySelector !== 'function') return;
    const header = document.querySelector('#procrastination .pb-header');
    if (!header) return;
    let slot = document.getElementById('procrastinationToon');
    if (!slot) { slot = document.createElement('div'); slot.id = 'procrastinationToon'; header.insertAdjacentElement('afterend', slot); header.classList.add('pb-has-toon'); }
    const known = model.filter(item => Number.isInteger(item.level)).sort((a, b) => b.level - a.level || (b.days || 0) - (a.days || 0));
    const sulking = known.filter(item => item.level > 0), seen = new Set(), picks = (sulking.length ? sulking : known).filter(item => !seen.has(item.owner) && seen.add(item.owner)).slice(0, 3);
    const cuts = picks.map(item => ({go: item.route, name: item.staff.name, tone: item.level >= 3 ? 'hot' : item.level > 0 ? 'warm' : 'calm', say: item.level > 0 ? `${item.days}일째… ${TOON_FACE[item.level]}` : '고마워 😊', art: `<span class="pb-toon-art" data-owner="${item.owner}" data-level="${item.level}"><span class="pb-portrait" aria-hidden="true"></span></span>`}));
    const counts = [0, 1, 2, 3, 4].map(level => model.filter(item => item.level === level).length);
    const html = (cuts.length ? G.toon(cuts, '오늘의 한 컷') : '') + G.chips(counts.map((n, level) => ({icon: TOON_FACE[level], text: `${TOON_SHORT[level]} ${n}`, title: `${level}단계 · ${LABELS[level]}`, tone: !n ? 'dim' : level >= 3 ? 'hot' : level > 0 ? 'warm' : 'good'}))) + copierDoor(lastState);
    if (slot.dataset.html !== html) { slot.dataset.html = html; slot.innerHTML = html; }
    G.bind(slot);
    const door = slot.querySelector('[data-pb-copier]');
    if (door) door.onclick = () => { showView('agentReview'); if (window.haniOfficeCopier) window.haniOfficeCopier(); else window.haniOfficeCopierWanted = true; };
  }
  // ---------- 미룬 일 먹는 복사기 (12/23): 오늘 날짜가 남은 기록만 읽어요. 저장도 기억도 없어서 새로고침해도 같은 종이가 나와요. ----------
  // 할 일은 끝낸 시각이 기록에 없어서 재료로 쓰지 않아요.
  const FEED = Object.freeze({
    quiz:['퀴즈','📝','hina','회장님! 오늘 퀴즈 푸신 거 다 봤어용♡'],
    wrong:['오답 복습','🖍️','yoonseul','회장님, 오늘 오답 다시 보셨죠? 멋져요!'],
    spend:['소비 리뷰','🧾','haru','회장님, 오늘 후기 남기신 거 읽었어요.'],
    study:['공부','📖','yoonseul','회장님, 오늘 공부 도장 찍으셨던데요!'],
    steps:['걸음','👟','naeun','회장님, 오늘 걸으셨죠? 소문 다 났어요!'],
    workout:['근력 운동','💪','sooyeon','회장님, 오늘 운동하셨다면서요? 최고예요!'],
    weight:['체중','⚖️','naeun','회장님, 오늘 체중계랑 화해하셨네요!'],
    book:['책','📚','minji','회장님, 오늘 책 한 권 끝내셨다면서요?'],
    movie:['영화·드라마','🎬','minji','회장님, 오늘 보신 작품 얘기 해 주세요!'],
    food:['맛집','🍽️','yuna','회장님! 오늘 맛집 다녀오신 거 저도 알아요!'],
    diary:['일기','✍️','hani','회장님, 오늘도 한 줄 남겨 주셨네요♡'],
    morning:['모닝루틴','☀️','naeun','회장님, 오늘 아침 루틴 확인했어요!']
  });
  // [재료, 제목, 내용, 말하는 직원, 한마디]
  const PAGES = [
    ['quiz+spend','이번 소비, 정답입니까?','① 정답 ② 오답 ③ 이미 뜯어서 채점 불가','haru','③번이 가장 많이 나왔어요.'],
    ['wrong+spend','같은 물건을 또 산 이유','오답노트에 옮겨 적으려다 장바구니에 옮겨 적었습니다.','haru','복습은 좋은데 재구매는 천천히요.'],
    ['quiz+wrong','틀린 문제의 사과문','「헷갈리게 생겨서 죄송합니다. 다음엔 쉽게 나오겠습니다.」','hina','드디어 문제가 먼저 사과했어용!'],
    ['quiz+steps','걸으면서 찍은 답','왼발은 ①번, 오른발은 ②번. 멈춰 서면 ③번입니다.','hina','이 방법은 시험장에서 쓰면 안 돼용!'],
    ['quiz+food','맛집 필기시험','문제 1. 다음 중 또 갈 집을 모두 고르시오. (전부 정답)','yuna','이 시험은 제가 만점이에요!'],
    ['quiz+movie','결말 맞히기 모의고사','보기에 결말이 적혀 있어 시험이 취소되었습니다.','minji','스포일러는 반칙이에요!'],
    ['wrong+diary','어제의 나에게 보내는 정오표','「괜찮다」를 「꽤 잘했다」로 고칩니다.','yoonseul','이건 바로 고쳐 둘게요.'],
    ['wrong+book','책갈피의 자백','꽂힌 자리와 읽은 자리가 다르다는 사실을 인정합니다.','yoonseul','다들 한 번쯤은 그래요.'],
    ['spend+food','영수증 감정 결과','맛있게 드신 소비는 충동구매로 보지 않습니다.','haru','맛있게 쓰셨으면 후회 없는 픽이에요.'],
    ['spend+steps','걸어가서 산 물건의 배송비','회장님의 다리가 전액 부담하였습니다.','naeun','다리에게 스트레칭으로 갚아 주세요!'],
    ['spend+diary','물건이 쓴 일기','「오늘 드디어 후기를 받았다. 일기장 첫 줄에 적어 둔다.」','haru','읽다가 조금 뭉클했어요.'],
    ['spend+movie','팝콘 구매 심의서','영화의 일부로 인정하여 심의 없이 통과시킵니다.','jieun','이 건은 즉시 승인이에요.'],
    ['steps+food','산책 맛집 코스 완주증','잘 걷고 잘 드셨습니다. 두 기록 모두 전액 적립됩니다.','yuna','이 코스, 저도 따라가 보고 싶어요!'],
    ['steps+movie','엔딩 크레딧 산책로','주인공보다 회장님이 더 많이 걸으셨습니다.','minji','다음 작품 주연은 회장님이세요!'],
    ['steps+book','걸어 다니는 독서왕','한 걸음에 한 줄씩 읽으면 전봇대를 만납니다.','naeun','걸을 땐 앞을 봐 주세요!'],
    ['steps+weight','체중계의 출석 확인서','「오늘도 걷고 들러 주셨군요. 출석 도장 찍어 드립니다.」','naeun','물 한 잔 드시고 편하게 쉬세요!'],
    ['workout+food','근육이 낸 주문서','단백질 하나, 추가로 회장님 칭찬 하나.','sooyeon','칭찬은 제가 배달할게요!'],
    ['workout+quiz','근육통 받아쓰기','「악」을 세 번 정확하게 쓰시오.','sooyeon','쓰셨으면 오늘 운동은 합격이에요!'],
    ['workout+study','근육과 두뇌의 합동 훈련','팔도 쓰고 머리도 써서 오늘은 전신 운동으로 처리합니다.','yoonseul','몸도 머리도 튼튼한 하루네요!'],
    ['workout+weight','근육의 전입신고서','오늘부로 입주 완료. 짐은 천천히 풀겠습니다.','sooyeon','장기 거주 확정! 오늘 페이스 최고예요!'],
    ['book+movie','원작과 영화의 합의서','「둘 다 재미있었다」로 원만히 합의합니다.','minji','역사적인 순간이에요. 찰칵!'],
    ['book+food','맛있는 책 감별서','국물 자국이 있는 쪽이 가장 재미있는 부분입니다.','minji','그 장면, 저도 궁금해요!'],
    ['movie+diary','회장님 하루 예고편','「평범한 하루인 줄 알았다. 그런데…」 (다음 편은 내일)','minji','내일도 개봉해 주세요!'],
    ['food+diary','배부른 날의 문장','「맛있었다」 한 줄이면 충분합니다. 나머지는 배가 기억합니다.','hani','그 한 줄이 제일 좋아요♡'],
    ['study+food','집중력 재료표','공부 한 숟갈, 간식 두 숟갈. 순서가 바뀌면 낮잠이 됩니다.','yoonseul','순서가 정말 중요해요.'],
    ['study+movie','다음 화 자동재생 금지령','공부 다음에 한 편. 한 편 다음에… 다음 화.','yoonseul','금지령이 십 초 만에 풀렸어요.'],
    ['morning+steps','아침형 신발 인증서','주인보다 먼저 일어나 현관에서 기다렸습니다.','naeun','신발이 정말 부지런하네요!'],
    ['morning+diary','아침과 저녁의 교대 근무표','아침 회장님이 저녁 회장님께 하루를 잘 넘겼습니다.','hani','두 분 다 수고하셨어요♡'],
    ['quiz','히나의 긴급 연구 결과','문제를 푼 사람은 간식을 먹을 자격이 있다.','hina','제가 연구했으니까 확실해용♡'],
    ['wrong','오답 퇴사 신고','「다시 풀리는 바람에 이만 물러납니다.」','yoonseul','붙잡지 않기로 했어요.'],
    ['spend','물건이 받은 성적표','태도 양호, 쓸모 양호. 오늘 후기까지 받아 우등생 확정.','haru','꼼꼼히 돌아보시니 다음 픽도 든든해요.'],
    ['study','의자 근무 확인서','위 의자는 회장님을 끝까지 모셨음을 확인합니다.','yoonseul','방석도 같이 표창할까요?'],
    ['steps','오늘 걸음의 행방','냉장고 앞 왕복은 산책으로 인정합니다. 한 번만요.','naeun','두 번째부터는 간식이에요!'],
    ['workout','내일의 근육통 예약 확인','예약이 완료되었습니다. 취소는 스트레칭으로 가능합니다.','sooyeon','취소 수수료는 없어요!'],
    ['weight','체중계 근무 일지','오늘도 발자국 두 개를 받았다. 단골손님이 생긴 것 같다.','naeun','오늘도 기록해 주셔서 든든해요!'],
    ['book','마지막 장의 소감','「여기까지 와 주신 분은 정말 오랜만입니다.」','minji','감동 실화예요. 컷!'],
    ['movie','관객 한 명의 기립 박수','소파에서 일어나신 김에 물도 드셨습니다.','minji','완벽한 엔딩이에요!'],
    ['food','빈 그릇의 진술','「저는 원래 비어 있었습니다.」 (국물 자국 발견)','yuna','제가 봤어요! 아니에요!'],
    ['diary','오늘 하루 초판 발행서','분량은 한 줄이지만 회장님 전용 한정판입니다.','hani','첫 번째 독자 자리는 제가 맡을게요♡'],
    ['morning','아침이 보낸 감사장','「알람보다 먼저 저를 챙겨 주셔서 감사합니다.」','naeun','내일 아침도 만나요!']
  ].map(([need, title, body, who, say]) => Object.freeze({need:need.split('+'), title, body, who, say}));
  const STAMPS = ['참 잘했어요','결재 완료','오늘의 특종','원본 대조필','긴급 접수','회장님 전용','보존 기한 평생','복사기 극찬'];
  function feed(input, now = new Date().toISOString()) {
    const s = object(input) ? input : {}, day = dayNumber(now), is = value => elapsed(value, now) === 0, count = {}, detail = {};
    const name = (list, key, wrap) => { const v = String(list.at(-1)?.[key] || '').trim(); return v ? wrap[0] + (v.length > 14 ? v.slice(0, 13) + '…' : v) + wrap[1] + (list.length > 1 ? ' 외 ' + (list.length - 1) : '') : ''; };
    count.quiz = rows(s.learningQuizzes).filter(q => q.status === 'completed' && is(q.completedAt)).length;
    count.wrong = rows(s.learningWrongAnswers).filter(w => ['reviewed','retry_completed','mastered'].includes(w.reviewStatus) && (is(w.lastRetryAt) || is(w.reviewedAt))).length;
    count.spend = rows(s.spendReviews).flatMap(r => rows(r.reviews)).filter(r => is(r.date)).length;
    count.study = rows(s.studyCheckins).filter(r => is(r.date)).length;
    const walked = rows(s.exercise).filter(r => is(r.date) && positive(r.steps)).reduce((sum, r) => sum + Number(r.steps), 0);
    count.steps = walked ? 1 : 0; detail.steps = Math.round(walked).toLocaleString('ko-KR') + '보';
    count.workout = rows(s.exercise).some(r => is(r.date) && r.strength === true) || rows(s.strength).some(r => is(r.date)) ? 1 : 0;
    count.weight = rows(s.body).some(r => is(r.date) && positive(r.weight)) ? 1 : 0;
    const books = rows(s.books).filter(r => r.status === 'read' && is(r.completedDate || r.readDate)), movies = rows(s.movies).filter(r => r.status === 'watched' && is(r.watchedDate)), foods = rows(s.travelPlaces).filter(r => /맛집|음식|식당|카페/.test(r.type || '') && is(r.visitDate));
    count.book = books.length; detail.book = name(books, 'title', ['『', '』']);
    count.movie = movies.length; detail.movie = name(movies, 'title', ['「', '」']);
    count.food = foods.length; detail.food = name(foods, 'name', ['', '']);
    count.diary = rows(s.diaries).some(r => is(r.date)) ? 1 : 0;
    count.morning = rows(s.morningRoutine).some(r => is(r.date) && rows(r.items).some(x => x.done)) ? 1 : 0;
    const items = Object.keys(FEED).filter(id => count[id]).map(id => ({id, label:FEED[id][0], icon:FEED[id][1], who:FEED[id][2], line:FEED[id][3], count:count[id], text:detail[id] || FEED[id][0] + (count[id] > 1 ? ' ' + count[id] : '')}));
    const fits = PAGES.filter(p => p.need.every(id => count[id])), pairs = fits.filter(p => p.need.length > 1), solos = fits.filter(p => p.need.length === 1);
    const turn = list => list.map((_, i) => list[(i + day) % list.length]);
    return {key:day + '|' + items.map(x => x.id).join('+'), items, stamps:STAMPS.map((_, i) => STAMPS[(i + day) % STAMPS.length]), pages:[...turn(pairs), ...turn(solos)]};
  }
  // 말줄임 없이 한 줄: 오늘 넣은 기록이 있을 때만 사무실로 가는 문이 보여요.
  function copierDoor(state) {
    const items = feed(state).items; if (!items.length) return '';
    return `<button type="button" class="pb-copier" data-pb-copier><span class="pb-copier-ico" aria-hidden="true">🖨️</span><span><b>복사기가 오늘 기록을 삼켰어요</b><small>${items.slice(0, 3).map(x => x.icon + ' ' + x.label).join(' · ')}${items.length > 3 ? ' 외 ' + (items.length - 3) + '개' : ''}</small></span><em>종이 꺼내기 →</em></button>`;
  }
  window.HaniProcrastination = Object.freeze({project, elapsed, stage, render, feed, today:() => feed(typeof state === 'object' ? state : null)});
  // A direct hash entry can precede this script during initial boot.
  if (typeof document !== 'undefined' && document.body?.dataset.view === 'procrastination' && typeof state !== 'undefined') render(state);
})();
