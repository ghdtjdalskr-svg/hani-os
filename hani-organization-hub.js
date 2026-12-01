/* Organization Hub: read-only presentation and in-memory overview. No storage writes. */
(() => {
  'use strict';
  // One title id shared by the person and team dialogs (only one is open at a time).
  const DETAIL_TITLE_OPEN='<h2 id="ogh-detail-title">';
  const root = document.getElementById('haniOrganizationHub');
  const teams = [
    {id:'strategy',name:'전략기획실',en:'STRATEGY',color:'#685486',tint:'#eee7f4',symbol:'✳',line:'그룹 전략과 실행 우선순위를 설계합니다.',tags:['전략','조율','운영'],mood:'전체를 보면서, 작은 맥락도 놓치지 않습니다.',collab:'모든 팀의 전문성을 연결하는 운영 허브',scene:'ai-approval-boardroom-v1.webp'},
    {id:'platform',name:'AI플랫폼개발실',en:'AI PLATFORM',color:'#43637f',tint:'#e6edf3',symbol:'⌘',line:'AI 제품과 자동화 시스템을 개발합니다.',tags:['개발','QA','자동화'],mood:'아이디어보다 한 걸음 더. 실제로 작동하게.',collab:'전략기획실과 제품화 · 히나와 사용자 관점 검수',scene:'development-studio-v1.webp'},
    {id:'finance',name:'재무자산관리실',en:'FINANCE',color:'#836445',tint:'#f2e9db',symbol:'◈',line:'자산과 현금흐름을 통합 관리합니다.',tags:['자산','예산','소비'],mood:'숫자 뒤에 있는 선택의 이유까지 살핍니다.',collab:'라이프&엔터테인먼트와 생활 계획·예산 조율',scene:'investment-market-room-v1.webp'},
    {id:'life',name:'라이프&엔터테인먼트',en:'LIFE & CULTURE',color:'#42675e',tint:'#e5eee7',symbol:'❋',line:'건강·학습·문화 경험을 지원합니다.',tags:['건강','학습','경험'],mood:'가장 자유로워 보이지만, 회장 케어 최전선.',collab:'재무자산관리실과 실행 계획 · 개발실과 학습 QA',scene:'travel-route-planning-v1.webp'},
    {id:'business',name:'기업솔루션사업부',en:'BUSINESS',color:'#815962',tint:'#f2e6e8',symbol:'↗',line:'고객 과제를 기술 솔루션으로 연결합니다.',tags:['B2B','제안','실행'],mood:'대화가 끝난 뒤에도, 다음 행동은 이어집니다.',collab:'전략기획실과 우선순위 · 개발실과 기술 검토',scene:'tasks-kanban-v1.webp'}
  ];
  const rows = [
    ['hani','하니','전무','strategy','전략 · 총괄','각자의 전문성이 한 방향으로 향하도록.','조율 · 오케스트레이션 · 의사결정','M9'],
    ['yuna','유나','사원','strategy','운영 · 안내','작은 요청도, 놓치지 않는 시작점.','안내 · 일정 · 연결','M9'],
    ['mir','MIR · 미르','AI 스페셜리스트','strategy','AI · 맥락/특수 지원','인간이 아닌 AI 동료로서, 흩어진 생각 사이의 연결점을 찾습니다.','맥락 · 탐색 · 독립 지원','AI STAFF'],
    ['seoyun','서윤','개발 리드','platform','Claude · 설계/통합','복잡한 요구를 명확한 설계로.','설계 · 통합 · 리뷰','AI STAFF'],
    ['dohyun','도연','개발 선임','platform','Codex · 구현/테스트','설계를 실제로 움직이는 코드로.','구현 · 테스트 · 개선','AI STAFF'],
    ['serin','세린','연구원','platform','Gemini · 분석/자동화','넓게 살피고, 반복은 줄입니다.','분석 · 리서치 · 자동화','AI STAFF'],
    ['yuri','유리','QA 책임','platform','품질 · 사전 검증','완료라는 말에, 확인의 근거를 더합니다.','검증 · 회귀 · 품질','AI STAFF'],
    ['arin','아린','UI/UX 선임','platform','사용성 · 디자인 리뷰','보기 좋은 것에서, 쓰기 좋은 것으로.','사용성 · 접근성 · 디자인','AI STAFF'],
    ['gaeun','뮤즈 · 가은','회장 비서','strategy','Muse · 일정/회의 지원','회장님의 생각이 다음 행동으로 이어지도록, 일정과 요청을 정리합니다.','일정 · 회의 준비 · 요청 정리 · 후속 확인','AI STAFF'],
    ['jieun','지은','부장','finance','재무 · 자산','오늘의 숫자에서 내일의 여유를 찾습니다.','예산 · 현금흐름 · 리스크','M9'],
    ['haru','하루','대리','finance','소비 · 구매 검토','갖고 싶은 것과 필요한 것 사이의 좋은 선택.','소비 판단 · 비교 · 구매','M9'],
    ['naeun','나은','차장','life','건강 · 루틴','지속할 수 있는 변화가 가장 좋은 변화.','건강 · 운동 · 일상','M9'],
    ['hina','히나','과장','life','학습 · 최종 리뷰','이해가 될 때까지, 한 번 더 살펴봅니다.','학습 · 검수 · 사용자 관점','M9'],
    ['minji','민지','대리','life','콘텐츠 · 문화','평범한 하루에도, 기억할 한 장면을.','콘텐츠 · 문화 · 기록','M9'],
    ['sooyeon','수연','주임','life','여행 · 스포츠','일상 밖에서 다음 에너지를 찾습니다.','여행 · 스포츠 · 경험','M9'],
    ['sua','수아','과장','business','B2B · 고객 대응','제안부터 후속 실행까지, 빈틈없이.','고객 · 제안 · 클라우드/CDN/보안','M9']
    ,['taeo','채원','솔루션 매니저','business','Claude · 기업 업무','고객 요구를 분석하고 제안과 후속 실행을 지원합니다.','B2B · 제안 · 기술 검토','AI STAFF']
  ];
  rows.push(['hyejin','혜진','회장 수행비서','strategy','Personal Executive Assistant','아, 그것도 챙겨뒀어요!','개인 실무 실행 · 생활·이동 일정 · 선제 준비','AI STAFF','active'],['ieum','이음','사원','strategy','Records & Knowledge Ops','이거… 끝난 거 맞죠?','노션 통합 현황판 · 기록 정리 · 완료 확인','AI STAFF','active'],['daon','다온','사원','finance','리스크 애널리스트','회장님, 기대 수익 전에 하방 위험부터 확인할게요.','하방 위험 · 투자 시나리오 · 리스크 자료 정리','AI STAFF','active'],['yoonseul','윤슬','사원','life','러닝 리서처','회장님, 궁금한 주제부터 함께 책장을 펼쳐봐요.','공부 자료 조사 · 독서 길잡이 · 학습 자료 정리','AI STAFF','active']);
  const staffProfile=id=>window.HANI_CHARACTER_ARCHIVE_DATA?.characters.find(c=>c.id===id);
  const people = rows.map(([id,name,rank,team,role,line,keywords,group,status])=>({id,name,rank,team,role,line,keywords,group,...(status?{status,registration:status==='planned'?'planned':'registered',floor:id==='ieum'||id==='hyejin'?'4F':'2F',profile:staffProfile(id)}:{})})).sort((a,b)=>Number(b.group==='M9')-Number(a.group==='M9'));
  window.HaniOrganizationRoster=Object.freeze({
    chairman:Object.freeze({id:"seongmin",name:"성민",rank:"회장",team:"HANI GROUP"}),
    teams:Object.freeze(teams.map(({id,name,color,tint})=>Object.freeze({id,name,color,tint}))),
    people:Object.freeze(people.map(({id,name,rank,team,group,role,line,keywords,status,registration,floor})=>Object.freeze({id,name,rank,team,group,role,line,keywords,status,registration,floor})))
  });
  (document.querySelectorAll?.('.sidebar-corporate-lockup small')||[]).forEach(label=>{label.textContent='PERSONAL AI COMPANY · '+window.HaniOrganizationRoster.people.length+' AGENTS'});
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = 'true';
  root.addEventListener('error',event=>{const image=event.target;if(image.matches?.('.ogh-portrait')){image.hidden=true;const fallback=document.createElement('span');fallback.className='ogh-portrait-fallback';fallback.textContent=image.alt;image.after(fallback)}},true);
  const teamOf = id => teams.find(t=>t.id===id);
  const leaders={strategy:'hani',platform:'seoyun',finance:'jieun',life:'naeun',business:'sua'};
  const plannedBadge=p=>p.status==='planned'?'<span class="ogh-planned-badge">입사 예정</span>':'';
  const specialListingBadge=p=>p.id==='seoyun'?'<span class="ogh-planned-badge">M9 특별 합류 · Platform Architect</span>':'';
  const leaderBadge=p=>leaders[p.team]===p.id?'<span class="ogh-leader-badge">팀장</span>':'';
  const members = id => people.filter(p=>p.team===id);
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Static portrait assets; labels remain real text for legibility and accessibility.
  const portraitFiles=Object.freeze({daon:'./assets/profiles/hani-profile-daon-v2.webp',yoonseul:'./assets/profiles/hani-profile-yoonseul-v2.webp',sua:'./assets/profiles/hani-profile-sua-id.webp'});
  const portraitSource=id=>portraitFiles[id]||`./assets/profiles/hani-profile-${id}.webp`;
  const portrait = (p,cls='') => `<img class="ogh-portrait ${cls}" src="${portraitSource(p.id)}" alt="${p.name} · ${p.role}" loading="lazy" width="720" height="720">`;
  const avatar = p => `<button type="button" class="ogh-avatar" data-person="${p.id}" aria-label="${p.name} · ${p.role} 소개">${portrait(p)}<span class="ogh-nameplate"><strong>${p.name} ${leaderBadge(p)}${plannedBadge(p)}</strong>${specialListingBadge(p)}<small>${p.role}</small></span></button>`;
  const tags = items => `<div class="ogh-tags">${items.map(s=>`<span>${esc(s)}</span>`).join('')}</div>`;
  const scenePaths = {
    strategy:'./assets/team/hani-org-strategy-v1.webp',
    platform:'./assets/team/hani-org-platform-v1.webp',
    finance:'./assets/team/hani-org-finance-v1.webp',
    life:'./assets/team/hani-org-life-v1.webp',
    business:'./assets/team/hani-org-business-v1.webp'
  };
  const teamBanner = t => `<figure class="ogh-team-banner"><img src="${scenePaths[t.id]}" alt="${t.name}: ${members(t.id).map(p=>p.name).join(', ')}의 협업 장면" loading="lazy" width="1672" height="941"><figcaption><span>${t.en} / AT WORK</span><span>${members(t.id).map(p=>p.name).join(' · ')}</span></figcaption></figure>`;
  root.className='ogh';
  root.dataset.typography='tech';
  function organizationOverviewData(data,history,roster,now=Date.now()){
    const today=new Date(now+9*3600000).toISOString().slice(0,10),month=today.slice(0,7);
    const releases=(Array.isArray(history)?history:[]).filter(r=>/^v\d/.test(r.id||"")&&["released","pages"].includes(r.status)&&r.date<=today);
    const unique=[...new Map(releases.map(r=>[r.id,r])).values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.id).localeCompare(String(a.id),undefined,{numeric:true}));
    const stats=[],entryKeys=["transactions","ledgerMonths","body","exercise","cardio","strength","books","movies","diaries","tasks","campusSemesters","travelTrips","certificates","learningQuizzes"];
    if(data&&entryKeys.some(key=>Array.isArray(data[key])))stats.push({label:"생활 기록",value:entryKeys.reduce((sum,key)=>sum+(Array.isArray(data[key])?data[key].length:0),0),unit:"건"});
    if(Array.isArray(data?.boardPosts))stats.push({label:"게시판 글",value:data.boardPosts.length,unit:"개"});
    if(Array.isArray(history))stats.push({label:"이번 달 배포",value:unique.filter(r=>r.date.slice(0,7)===month).length,unit:"회 · 기록 기준"});
    if(Array.isArray(roster?.people))stats.push({label:"AI 직원",value:roster.people.length,unit:"명"});
    const counts=new Map(),publishedPosts=(Array.isArray(data?.boardPosts)?data.boardPosts:[]).filter(r=>r&&!r.draft&&!r.pending&&!r.boardMeta&&!r.disposition),postIds=new Set(publishedPosts.map(r=>r.id));
    const activity=[...publishedPosts,...(Array.isArray(data?.boardComments)?data.boardComments:[]).filter(r=>r&&!r.draft&&!r.pending&&!r.disposition&&postIds.has(r.postId))];
    for(const row of activity){const date=Date.parse(row.createdAt);if(!Number.isFinite(date)||date>now||new Date(date+9*3600000).toISOString().slice(0,7)!==month)continue;counts.set(row.authorId,(counts.get(row.authorId)||0)+1)}
    const staff=(roster?.people||[]).map(p=>({...p,count:counts.get(p.id)||0})).filter(p=>p.count>0).sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
    return {releases:unique,milestones:unique.slice(0,8),stats,employee:staff[0]||null};
  }
  // Curated moments for 성민 대표님, in editorial priority order (at most 3 per month).
  // October prioritizes the HQ opening, newspaper launch and chibi greeting. Other big
  // changes stay in the complete timeline; title keywords never promote routine patches.
  const historyMilestonePriority=['v2.9.215','v2.9.213','v2.9.222','v2.9.216','v2.9.218','v2.9.161','v2.9.164','v2.9.120','v2.9.132','v2.9.135'];
  let historyReleases=null,historyReleasesRequested=false,historyReleasesFailed=false,historyReleasesPromise=null;
  let historyExpanded=false,historyKey='',countsKey='',detailsKey='';
  const historyExpandedMonths=new Set(),historyRegularLimit=5;
  function loadHistoryReleases(){
    if(historyReleasesRequested)return historyReleasesPromise;
    historyReleasesRequested=true;
    // 11/29 content split 1-b: content/releases first, old feed as fallback when missing or not schema 1
    const loader=globalThis.HaniContentLoader,usable=value=>value?.schema===1&&Array.isArray(value.entries);
    const read=loader?loader.fetchJson('releases/history-v1.json',{fallbackUrl:'./assets/data/hani-history-releases-v1.json',validate:usable,timeoutMs:8000}).then(result=>result.data):fetch('./assets/data/hani-history-releases-v1.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('release catalog');return r.json()});
    return historyReleasesPromise=read.then(value=>{
      if(value?.schema!==1||!Array.isArray(value.entries))throw Error('release metadata');
      const validEntries=value.entries.filter(r=>/^v\d+\.\d+\.\d+$/.test(r?.id)&&typeof r.title==='string'&&/[가-힣]/.test(r.title)&&[...r.title].length<=24&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(Date.parse(r.date+'T00:00:00Z'))&&new Date(r.date+'T00:00:00Z').toISOString().slice(0,10)===r.date&&['released','pages'].includes(r.status)&&Array.isArray(r.credits));
      if(!validEntries.length)throw Error('no usable release');historyReleases=validEntries;renderOverview();return historyReleases;
    }).catch(()=>{historyReleasesFailed=true;renderOverview();return null});
  }
  // The literal catalog fetch above is the only release loader (also traced by closure).
  window.HaniReleaseCatalog=Object.freeze({load:loadHistoryReleases});
  window.dispatchEvent?.(new Event('hani-release-catalog-ready'));
  function renderOverview(){
    const slot=root.querySelector('.ogh-overview');if(!slot)return;
    const model=organizationOverviewData(typeof state==='undefined'?null:state,historyReleases,window.HaniOrganizationRoster),employee=model.employee;
    if(!slot.querySelector('.ogh-history'))slot.innerHTML='<section class="ogh-hero" aria-labelledby="ogh-title"><div class="ogh-hero-copy"><span class="ogh-kicker">HANI GROUP / PERSONAL AI COMPANY</span><h1 id="ogh-title">사람의 전문성.<br><em>AI의 실행력.</em></h1><p>전략, 기술, 재무, 라이프, 비즈니스.<br>다섯 전문 조직을 하나의 AI 운영 체계로 연결합니다.</p><p class="ogh-staff-count" data-ogh-staff-count></p><button type="button" class="ogh-cta" data-scroll="ogh-chart">조직 구조 살펴보기 <span>↘</span></button><div class="ogh-signature">HANI GROUP <span>Expertise. Technology. Execution.</span></div></div><figure class="ogh-hero-art"><img src="./assets/team/hani-team-office.webp" alt="M9 아홉 동료의 단체 사진 · 전체 직원 명단은 아래 조직도에서 확인" width="1439" height="810" loading="lazy" decoding="async"><figcaption>M9 / OUR PEOPLE</figcaption></figure></section>'+
      '<section class="ogh-section ogh-history" aria-labelledby="ogh-history-title"><div class="ogh-history-head"><div><span class="ogh-kicker">HANI GROUP / CHRONICLE</span><h2 id="ogh-history-title">HANI GROUP 연혁</h2><p>함께 만든 변화, 기록으로 이어가다.</p></div><div class="ogh-history-counts" aria-label="HANI 기록 집계"></div></div><div class="ogh-history-months" id="ogh-history-months"></div><button type="button" class="ogh-history-more" data-history-more aria-controls="ogh-history-months" aria-expanded="false" hidden>더 보기</button></section><div class="ogh-overview-details"></div>';
    const staff=window.HaniOrganizationRoster.people.filter(p=>p.status!=='planned'&&p.registration!=='planned');
    const headcount=slot.querySelector('[data-ogh-staff-count]');if(headcount)headcount.textContent='함께하는 AI 직원 '+staff.length+'명 · 전체 명단은 조직도에서 만나요.';
    const issueCount=window.HaniIlbo?.publishedCount?.()??null;
    const key=JSON.stringify([model.releases,staff,historyReleases===null,historyReleasesFailed]);
    const countsMarkup='<span title="배포 이력 카탈로그 전체 기록">릴리스 <strong>'+(historyReleases===null?'—':model.releases.length)+'</strong>회</span><span title="입사 예정 제외">직원 <strong>'+staff.length+'</strong>명</span><span data-history-ilbo title="일보 모듈의 발행 목록 기준">하니일보 <strong>—</strong>호</span>';
    if(countsMarkup!==countsKey){slot.querySelector('.ogh-history-counts').innerHTML=countsMarkup;countsKey=countsMarkup;}
    const issueSlot=slot.querySelector('[data-history-ilbo] strong'),issueText=String(issueCount??'—');
    if(issueSlot.textContent!==issueText)issueSlot.textContent=issueText;
    if(key!==historyKey){
      historyKey=key;
      const months=[...new Set(model.releases.map(r=>r.date.slice(0,7)))];
      const milestoneIds=new Set(),monthlyMilestones=new Map();
      for(const id of historyMilestonePriority){const record=model.releases.find(r=>r.id===id);if(!record)continue;const month=record.date.slice(0,7),count=monthlyMilestones.get(month)||0;if(count<3){milestoneIds.add(id);monthlyMilestones.set(month,count+1)}}
      slot.querySelector('.ogh-history-months').innerHTML=months.map((month,index)=>{
        const releases=model.releases.filter(r=>r.date.slice(0,7)===month);
        const regular=releases.filter(r=>!milestoneIds.has(r.id)),overflowIds=new Set(regular.slice(historyRegularLimit).map(r=>r.id));
        return '<section class="ogh-history-month" data-history-month="'+esc(month)+'" aria-labelledby="ogh-month-'+esc(month)+'"'+(index>1&&!historyExpanded?' hidden':'')+'><h3 id="ogh-month-'+esc(month)+'"><span>'+month.slice(0,4)+'</span><strong>'+month.slice(5)+'</strong><small>월 · '+releases.length+'회</small></h3><ol class="ogh-timeline" id="ogh-timeline-'+esc(month)+'">'+releases.map(r=>{
          const milestone=milestoneIds.has(r.id);
          // A feature/portrait/brand mention is not attribution. Only documented credits.
          const text=[r.title,r.summary,r.ref].join(' ');
          const credited=staff.filter(p=>r.credits?.includes(p.id));
          // Only explicit completed chairman approval on a launch, never a pending gate.
          const approved=/(?:회장님?|성민 대표님?)(?:의|이|께서)?\s*(?:최종\s*)?승인(?:\s*(?:완료|확정)|을\s*받아)/.test(text)&&/(?:출시|오픈|창간|합류|launch)/i.test(r.title)&&!/(?:미승인|승인\s*(?:대기|필요|예정|요청|취소)|승인되지|승인\s*(?:완료|확정)\s*아님)/.test(text);
          const credits=credited.map(p=>{
            const file=(portraitFiles[p.id]||'./assets/profiles/hani-profile-'+p.id+'.webp').replace('/profiles/','/profiles/thumb/').replace('.webp','-128.webp');
            return '<span class="ogh-history-credit"><img src="'+file+'" alt="" loading="lazy" width="28" height="28"><span>'+esc(p.name)+'</span></span>';
          }).join('');
          return '<li class="ogh-history-entry'+(milestone?' is-milestone':'')+'" data-history-release="'+esc(r.id)+'"'+(overflowIds.has(r.id)?' data-history-overflow'+(!historyExpandedMonths.has(month)?' hidden':''):'')+'><div class="ogh-history-meta"><time datetime="'+esc(r.date)+'">'+esc(r.date.slice(5).replace('-','.'))+'</time><span>'+esc(r.id)+'</span>'+(milestone?'<span class="ogh-history-label">MILESTONE</span>':'')+'</div><h4>'+esc(r.title)+'</h4>'+(credits||approved?'<div class="ogh-history-credits">'+credits+(approved?'<span class="ogh-history-approved"><span aria-hidden="true">🐸</span> 회장님 승인</span>':'')+'</div>':'')+'</li>';
        }).join('')+(overflowIds.size?'<li class="ogh-history-month-toggle"><button type="button" class="ogh-history-month-more" data-history-month-more="'+esc(month)+'" data-history-hidden-count="'+overflowIds.size+'" aria-controls="ogh-timeline-'+esc(month)+'" aria-expanded="false">이 달 '+overflowIds.size+'건 더 보기</button></li>':'')+'</ol></section>';
      }).join('')||'<p class="ogh-overview-empty">'+(historyReleases===null?(historyReleasesFailed?'배포 기록을 불러오지 못했습니다. 새로고침해 주세요.':'배포 기록을 불러오는 중입니다.'):'공개된 배포 기록이 아직 없습니다.')+'</p>';
    }
    const monthNodes=slot.querySelectorAll('[data-history-month]');
    monthNodes.forEach((node,index)=>{
      node.hidden=index>1&&!historyExpanded;
      const expanded=historyExpandedMonths.has(node.dataset.historyMonth);
      node.querySelectorAll('[data-history-overflow]').forEach(row=>{row.hidden=!expanded});
      const toggle=node.querySelector('[data-history-month-more]');
      if(toggle){toggle.setAttribute('aria-expanded',String(expanded));toggle.textContent=expanded?'이 달 접기':'이 달 '+toggle.dataset.historyHiddenCount+'건 더 보기';}
    });
    const more=slot.querySelector('[data-history-more]');
    more.hidden=monthNodes.length<=2;more.setAttribute('aria-expanded',String(historyExpanded));
    more.textContent=historyExpanded?'접기':'더 보기 · 이전 '+Math.max(0,monthNodes.length-2)+'개월';
    const detailsMarkup='<section class="ogh-section"><div class="ogh-section-head"><div><span class="ogh-kicker">AT A GLANCE</span><h2>숫자로 보는 HANI</h2></div><p>현재 메모리에 있는 기록과 공개 카탈로그 기준</p></div><dl class="ogh-stats">'+model.stats.map(s=>'<div><dt>'+esc(s.label)+'</dt><dd><strong>'+s.value.toLocaleString('ko-KR')+'</strong><small>'+esc(s.unit)+'</small></dd></div>').join('')+'</dl>'+(model.stats.length?'':'<p class="ogh-overview-empty">기록을 불러오면 숫자를 보여드립니다.</p>')+'</section>'+
      '<section class="ogh-section"><div class="ogh-section-head"><div><span class="ogh-kicker">PEOPLE OF THE MONTH</span><h2>이달의 직원</h2></div><p>한국 시간 이번 달의 게시글 + 공개 댓글 기준 · 동률은 직원 ID순</p></div>'+(employee?'<div class="ogh-employee">'+portrait(employee)+'<div><h3>'+esc(employee.name)+'</h3><p>'+esc(employee.rank)+' · '+esc(teamOf(employee.team)?.name||employee.team)+'</p><strong>게시글·댓글 '+employee.count.toLocaleString('ko-KR')+'건</strong></div></div>':'<p class="ogh-overview-empty">이번 달 게시판 활동이 쌓이면 이달의 직원을 소개합니다.</p>')+'</section>';
    if(detailsMarkup!==detailsKey){slot.querySelector('.ogh-overview-details').innerHTML=detailsMarkup;detailsKey=detailsMarkup;}
    loadHistoryReleases();
  }
  window.addEventListener('hani-ilbo-ready',renderOverview);
  function renderTeamPanels(){
    return `<div class="ogh-team-tabs" role="tablist" aria-label="팀별 소개">${teams.map((t,i)=>`<button type="button" role="tab" id="ogh-tab-${t.id}" aria-controls="ogh-panel-${t.id}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-team-tab="${t.id}"><span>0${i+1}</span>${t.name}</button>`).join('')}</div>
      <div class="ogh-team-panels">${teams.map((t,i)=>`<article class="ogh-team-panel" id="ogh-panel-${t.id}" role="tabpanel" aria-labelledby="ogh-tab-${t.id}" tabindex="0" ${i===0?'':'hidden'} style="--team:${t.color};--tint:${t.tint}">
        ${teamBanner(t)}
        <div class="ogh-panel-summary"><div><span class="ogh-kicker">${t.en}</span><h3>${t.name}</h3><p>${t.line}</p>${tags(t.tags)}</div><span class="ogh-panel-index" aria-hidden="true">0${i+1}</span></div>
        <div class="ogh-panel-meta"><span>TEAM MEMBERS / ${String(members(t.id).length).padStart(2,'0')}</span><p>${t.collab}</p></div>
        <div class="ogh-panel-members">${members(t.id).map(p=>`<div class="ogh-panel-member">${avatar(p)}<small>${p.rank}</small><p>${p.role}</p></div>`).join('')}</div>
      </article>`).join('')}</div>`;
  }
  root.innerHTML = `
    <header class="ogh-mast"><span class="ogh-wordmark">HANI GROUP</span><nav aria-label="조직 소개 섹션"><button type="button" data-scroll="ogh-chart">Organization</button><button type="button" data-scroll="ogh-teams">Teams</button><button type="button" data-scroll="ogh-people">People</button></nav><span class="ogh-edition">ORGANIZATION / PEOPLE / TECHNOLOGY</span></header>
    <div class="ogh-strip"><span>01 — STRATEGY</span><span>02 — TECHNOLOGY</span><span>03 — FINANCE</span><span>04 — LIFE</span><span>05 — BUSINESS</span></div>
    <div class="ogh-overview"></div>
    <section id="ogh-chart" class="ogh-section" aria-labelledby="ogh-chart-title"><div class="ogh-section-head"><div><span class="ogh-kicker">01 / ORGANIZATION</span><h2 id="ogh-chart-title">하나의 그룹. 다섯 전문 조직.</h2></div><p>다섯 전문 조직, 같은 방향.<br>팀과 얼굴을 눌러 만나보세요.</p></div><div class="ogh-org"><div class="ogh-chair"><img class="ogh-chair-icon" src="./assets/team/hani-org-chair-v1.webp" alt="성민 회장 실루엣" width="80" height="80"><div><small>CHAIRMAN</small><strong>성민 <span>회장</span></strong></div><span class="ogh-chair-note">방향과 최종 의사결정</span></div><div class="ogh-branches">${teams.map((t,i)=>`<article class="ogh-node" style="--team:${t.color};--tint:${t.tint}"><button type="button" class="ogh-node-title" data-team="${t.id}" aria-label="${t.name} 팀 소개"><span class="ogh-node-symbol" aria-hidden="true">${t.symbol}</span><small>0${i+1} / ${t.en}</small><h3>${t.name}</h3><span class="ogh-node-arrow" aria-hidden="true">↗</span></button><div class="ogh-node-people">${members(t.id).map(avatar).join('')}</div></article>`).join('')}</div><div class="ogh-org-foot"><span><i></i> M9 · 기존 캐릭터</span><span><i class="ogh-dashed"></i> AI STAFF · 확장 배치안</span><span>히나 ↔ AI플랫폼개발실 <b>학습 QA · 사용자 관점 연결</b></span></div></div>
      <section class="ogh-mascots" aria-labelledby="ogh-mascots-title"><div class="ogh-mascots-heading"><span class="ogh-kicker">HANI COMPANIONS</span><h3 id="ogh-mascots-title">사내 마스코트</h3><p>함께 지내는 친구들을 소개합니다.</p></div><div class="ogh-mascot-grid">
        <article class="ogh-mascot"><div class="ogh-mascot-portrait ogh-mascot-cheese" role="img" aria-label="초록 목걸이를 한 주황·흰 고양이 치즈"></div><div><h4>치즈</h4><span>사내 고양이</span><p>도도하고 느긋하게, 어느새 곁에 와 있어요.</p></div></article>
        <article class="ogh-mascot"><div class="ogh-mascot-portrait ogh-mascot-cream" role="img" aria-label="빨간 목걸이를 한 베이지색 강아지 크림"></div><div><h4>크림</h4><span>사내 강아지</span><p>사람을 좋아하는, 밝고 동글동글한 친구예요.</p></div></article>
        <article class="ogh-mascot"><div class="ogh-mascot-portrait ogh-mascot-mochi" role="img" aria-label="회분홍 귀와 작은 분홍 리본을 한 흰색·아이보리 토끼 모찌"></div><div><h4>모찌</h4><span>사내 토끼</span><p>조용하고 섬세하게 지켜보다, 천천히 마음을 열고 발치에 앉아요.</p></div></article>
        <article class="ogh-mascot"><div class="ogh-mascot-portrait ogh-mascot-bori" role="img" aria-label="골든 리트리버 보리"></div><div><h4>보리</h4><span>골든 리트리버</span><p>크고 순한 친구예요. 로비에 누워 느긋하게 함께 쉬어요.</p></div></article>
      </div></section>
      <section class="ogh-mascots ogh-lobby-staff" aria-labelledby="ogh-lobby-title"><div class="ogh-mascots-heading"><span class="ogh-kicker">HANI LOBBY</span><h3 id="ogh-lobby-title">1층 로비 스태프</h3><p>1층 편의점·안내데스크·카페에서 낮과 밤을 나눠 지켜요.</p></div><div class="ogh-mascot-grid">
        <article class="ogh-mascot ogh-staff-card"><div class="ogh-mascot-portrait ogh-staff-dasom" role="img" aria-label="HANI 24 편의점 낮 점원 다솜의 프로필 그림"></div><div><h4>다솜</h4><span>HANI 24 편의점 · 낮 (07~19시)</span><p>밝고 수다스러운 낮 점원. 신상 간식 후기는 다솜에게 물어보세요.</p></div></article>
        <article class="ogh-mascot ogh-staff-card"><div class="ogh-mascot-portrait ogh-staff-narae" role="img" aria-label="HANI 24 편의점 밤 점원 나래의 프로필 그림"></div><div><h4>나래</h4><span>HANI 24 편의점 · 밤 (19~07시)</span><p>무표정하지만 누구보다 꼼꼼하게 챙겨 주는 밤 점원이에요.</p></div></article>
        <article class="ogh-mascot ogh-staff-card"><div class="ogh-mascot-portrait ogh-staff-sodam" role="img" aria-label="로비 안내데스크 낮 담당 소담의 프로필 그림"></div><div><h4>소담</h4><span>로비 안내데스크 · 낮 (09~18시)</span><p>단정하고 친절하게 손님을 맞이하는 안내 담당이에요.</p></div></article>
        <article class="ogh-mascot ogh-staff-card"><div class="ogh-mascot-portrait ogh-staff-haram" role="img" aria-label="로비 안내데스크 저녁~새벽 담당 하람의 프로필 그림"></div><div><h4>하람</h4><span>로비 안내데스크 · 저녁~새벽 (18~09시)</span><p>밤의 로비를 차분하게 지키는 든든한 담당이에요.</p></div></article>
        <article class="ogh-mascot ogh-staff-card"><div class="ogh-mascot-portrait ogh-staff-iseul" role="img" aria-label="HANI Coffee 낮 바리스타 이슬의 프로필 그림"></div><div><h4>이슬</h4><span>HANI Coffee 바리스타 · 낮 (07~19시)</span><p>아침 원두를 새로 볶는 야무진 낮 바리스타예요.</p></div></article>
        <article class="ogh-mascot ogh-staff-card"><div class="ogh-mascot-portrait ogh-staff-eunha" role="img" aria-label="HANI Coffee 밤 바리스타 은하의 프로필 그림"></div><div><h4>은하</h4><span>HANI Coffee 바리스타 · 밤 (19~07시)</span><p>가끔 졸지만 단골 주문은 절대 잊지 않아요.</p></div></article>
      </div></section></section>
    <section id="ogh-teams" class="ogh-section" aria-labelledby="ogh-teams-title"><div class="ogh-section-head"><div><span class="ogh-kicker">02 / OUR TEAMS</span><h2 id="ogh-teams-title">Teams & capabilities</h2></div><p>팀을 선택해 역할과 구성원을 확인하세요.</p></div>${renderTeamPanels()}</section>
    <section id="ogh-people" class="ogh-section" aria-labelledby="ogh-people-title"><div class="ogh-section-head"><div><span class="ogh-kicker">03 / OUR PEOPLE</span><h2 id="ogh-people-title">People at HANI</h2></div><p>전문 분야별 핵심 인력과 AI 파트너</p></div><div class="ogh-controls"><div class="ogh-filters" role="group" aria-label="인원 구분">${['ALL','M9','AI STAFF'].map((g,i)=>`<button type="button" data-group="${g}" aria-pressed="${i===0}">${g}</button>`).join('')}</div><label class="ogh-select-label"><span>팀</span><select id="ogh-team-filter" aria-label="팀별 보기"><option value="all">모든 팀</option>${teams.map(t=>`<option value="${t.id}">${t.name}</option>`).join('')}</select></label><label class="ogh-search-label"><span aria-hidden="true">⌕</span><input id="ogh-search" type="search" placeholder="이름, 역할 검색" aria-label="이름 또는 역할 검색" maxlength="100"></label></div><div class="ogh-result-line"><span id="ogh-count" role="status" aria-live="polite"></span><span>신규 AI 이름·역할은 Preview 제안안입니다.</span></div><div class="ogh-people-grid">${people.map(p=>{const t=teamOf(p.team);return `<button type="button" class="ogh-person" data-person="${p.id}" data-card-person="${p.id}" style="--team:${t.color};--tint:${t.tint}"><div class="ogh-person-image">${portrait(p)}<span class="ogh-person-badge">${p.status==='planned'?'입사 예정':p.status==='active'?'AI STAFF':p.group==='M9'?'M9':'AI · 제안'}</span><span class="ogh-person-arrow" aria-hidden="true">↗</span></div><div class="ogh-person-caption"><small>${t.name}</small><h3>${p.name}<span>${p.rank}</span></h3><p>${p.role}</p>${specialListingBadge(p)}</div></button>`;}).join('')}</div><div class="ogh-empty" hidden><p>조건에 맞는 팀원이 없습니다.</p><button type="button" data-reset>전체 팀원 보기</button></div></section>
    <footer class="ogh-footer"><span class="ogh-wordmark">HANI GROUP</span><p>Expertise. Technology. Execution.</p><span>ORGANIZATION HUB · DESIGN PREVIEW</span></footer>
    <dialog class="ogh-dialog" aria-labelledby="ogh-detail-title"><button type="button" class="ogh-close" aria-label="소개 닫기">×</button><div class="ogh-detail"></div></dialog>`;
  const dialog=root.querySelector('dialog'), detail=root.querySelector('.ogh-detail');
  root.querySelectorAll('.ogh-node').forEach((node,i)=>node.dataset.department=teams[i].id);
  const directory=root.querySelector('#ogh-people');
  const directoryLayout=document.createElement('div');directoryLayout.className='ogh-directory-layout';
  const teamRail=document.createElement('nav');teamRail.className='ogh-team-rail';teamRail.setAttribute('aria-label','인원 목록 팀 필터');
  teamRail.innerHTML='<span class="ogh-kicker">TEAMS</span><button type="button" data-filter-team="all" aria-pressed="true"><span class="ogh-rail-icon" aria-hidden="true">⊞</span><span>모든 팀<small>'+people.length+' PEOPLE</small></span></button>'+teams.map(t=>`<button type="button" data-filter-team="${t.id}" aria-pressed="false" style="--team:${t.color};--tint:${t.tint}"><span class="ogh-rail-icon" aria-hidden="true">${t.symbol}</span><span>${t.name}<small>${members(t.id).length} PEOPLE</small></span></button>`).join('');
  const directoryMain=document.createElement('div');directoryMain.className='ogh-directory-main';
  ['.ogh-controls','.ogh-result-line','.ogh-people-grid','.ogh-empty'].forEach(s=>directoryMain.append(directory.querySelector(s)));
  directoryLayout.append(teamRail,directoryMain);directory.append(directoryLayout);
  people.forEach(p=>{if(leaders[p.team]===p.id)root.querySelector('[data-card-person="'+p.id+'"] .ogh-person-caption h3').insertAdjacentHTML('beforeend',leaderBadge(p));});
  const typeControls=document.createElement('div');
  typeControls.className='ogh-type-controls';
  typeControls.innerHTML='<span>TYPOGRAPHY / 제목 스타일</span><div role="group" aria-label="제목 글꼴 스타일"><button type="button" data-typography="tech" aria-pressed="true">테크</button><button type="button" data-typography="editorial" aria-pressed="false">에디토리얼</button><button type="button" data-typography="classic" aria-pressed="false">클래식</button></div><small>현재 화면에만 적용</small>';
  root.querySelector('.ogh-mast').after(typeControls);
  const search=root.querySelector('#ogh-search'), select=root.querySelector('#ogh-team-filter');
  let group='ALL';
  function filterPeople() {
    const query=search.value.trim().toLocaleLowerCase();
    let count=0;
    for (const p of people) {
      const match=(group==='ALL'||p.group===group)&&(select.value==='all'||p.team===select.value)&&`${p.name} ${p.role} ${p.rank} ${p.keywords} ${teamOf(p.team).name}`.toLocaleLowerCase().includes(query);
      root.querySelector(`[data-card-person="${p.id}"]`).hidden=!match;
      if(match) count++;
    }
    root.querySelector('#ogh-count').textContent=`${String(count).padStart(2,'0')} PEOPLE`;
    root.querySelector('.ogh-empty').hidden=count!==0;
    root.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)));
    teamRail.querySelectorAll('[data-filter-team]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filterTeam===select.value)));
  }
  function showDetail(type,id) {
    if(type==='person'&&id==='seongmin'){
      detail.innerHTML='<div class="ogh-detail-copy"><span class="ogh-kicker">CHAIRMAN</span>'+DETAIL_TITLE_OPEN+'성민 회장</h2><p>HANI GROUP의 방향과 최종 의사결정을 담당합니다.</p></div>';
      if(!dialog.open)dialog.showModal();root.querySelector('.ogh-close').focus();return;
    }
    const item=(type==='person'?people:teams).find(x=>x.id===id);
    if(!item) return;
    const t=type==='person'?teamOf(item.team):item;
    dialog.style.setProperty('--team',t.color);dialog.style.setProperty('--tint',t.tint);
    detail.innerHTML=type==='person'
      ? `<div class="ogh-detail-portrait${item.id==='seoyun'?' ogh-special-cut':''}">${item.id==='seoyun'?'<img class="ogh-portrait" src="./assets/character-archive/seoyun-m9-special-cut.webp" alt="개구리 회장님과 서윤의 M9 특별 합류 기념 하이파이브" width="1024" height="1024">':portrait(item)}</div><div class="ogh-detail-copy"><span class="ogh-kicker">${item.group} / ${t.en}</span>${DETAIL_TITLE_OPEN}${item.name} <small>${item.rank}</small>${plannedBadge(item)}</h2>${specialListingBadge(item)}<p class="ogh-detail-role">${item.role}</p><p class="ogh-detail-line">${item.line}</p>${tags(item.keywords.split(' · '))}<p class="ogh-detail-note">${item.id==='seoyun'?'M9 특별 합류 · Platform Architect (하니 전무 승인)':item.status==='planned'||item.status==='active'?esc(item.profile?.seniority||(item.status==='planned'?'2F · 입사 예정':'2F'))+' · '+esc(item.profile?.sections.find(s=>s.label==='PERSONALITY')?.text||item.keywords)+' · '+esc(item.profile?.sections.find(s=>s.label==='SEONGMIN')?.text||item.line):item.group==='M9'?'기존 캐릭터 이미지와 직급을 유지합니다.':'신규 이름·역할은 제안안입니다. 프로필은 M9 그림체를 바탕으로 개별 설계한 시안입니다.'}</p><button type="button" class="ogh-detail-link" data-team="${t.id}">${t.name} 소개 ↗</button></div>`
      : `${teamBanner(t)}<div class="ogh-detail-copy"><span class="ogh-kicker">${t.en}</span>${DETAIL_TITLE_OPEN}${t.name}</h2><p class="ogh-detail-line">${t.line}</p>${tags(t.tags)}<p>${t.mood}</p><p class="ogh-detail-note">${t.collab}</p><div class="ogh-detail-members">${members(t.id).map(avatar).join('')}</div></div>`;
    if(!dialog.open) dialog.showModal();
    root.querySelector('.ogh-close').focus();
  }
  function selectTeam(id,focus=false){
    root.querySelectorAll('[data-team-tab]').forEach(tab=>{
      const selected=tab.dataset.teamTab===id;
      tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
      root.querySelector('#ogh-panel-'+tab.dataset.teamTab).hidden=!selected;
      if(selected&&focus)tab.focus();
    });
  }
  root.querySelector('.ogh-team-tabs').addEventListener('keydown',e=>{
    const tabs=[...root.querySelectorAll('[data-team-tab]')],index=tabs.indexOf(e.target);
    if(index<0)return;
    let next;
    if(e.key==='ArrowRight')next=(index+1)%tabs.length;
    else if(e.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
    else if(e.key==='Home')next=0;
    else if(e.key==='End')next=tabs.length-1;
    else return;
    e.preventDefault();selectTeam(tabs[next].dataset.teamTab,true);
  });
  root.addEventListener('click',e=>{
    const button=e.target.closest('button'); if(!button||!root.contains(button))return;
    if(button.hasAttribute('data-history-more')){historyExpanded=!historyExpanded;renderOverview();}
    else if(button.hasAttribute('data-history-month-more')){const month=button.dataset.historyMonthMore;if(historyExpandedMonths.has(month))historyExpandedMonths.delete(month);else historyExpandedMonths.add(month);renderOverview();}
    else if(button.matches('.ogh-close'))dialog.close();
    else if(button.dataset.typography){
      root.dataset.typography=button.dataset.typography;
      typeControls.querySelectorAll('[data-typography]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    }
    else if(button.dataset.teamTab)selectTeam(button.dataset.teamTab);
    else if(button.dataset.person)showDetail('person',button.dataset.person);
    else if(button.dataset.team)showDetail('team',button.dataset.team);
    else if(button.dataset.scroll){
      const peopleTab=document.querySelector('[data-organization-tab="people"]');
      if(peopleTab)peopleTab.click();
      else selectHubTab('people');
      root.querySelector(`#${button.dataset.scroll}`).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    }
    else if(button.dataset.group){group=button.dataset.group;filterPeople();}
    else if(button.dataset.filterTeam){select.value=button.dataset.filterTeam;filterPeople();}
    else if(button.hasAttribute('data-reset')){group='ALL';search.value='';select.value='all';filterPeople();}
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  search.addEventListener('input',filterPeople);select.addEventListener('change',filterPeople);
  filterPeople();
  function selectHubTab(tab){
    const directoryMode=tab==='people'||tab==='aiTeam';
    const overview=root.querySelector('.ogh-overview');
    if(overview){overview.hidden=tab!=='overview';if(!overview.hidden)renderOverview()}
    root.dataset.hubTab=tab;
    root.querySelectorAll('.ogh-hero,.ogh-demo-card').forEach(node=>{node.hidden=tab!=='overview'});
    root.querySelectorAll('.ogh-strip').forEach(node=>{node.hidden=directoryMode});
    root.querySelectorAll('#ogh-chart,#ogh-teams,.ogh-type-controls').forEach(node=>{node.hidden=tab!=='people'});
    root.querySelector('.ogh-mast nav').hidden=tab!=='people';
    directory.hidden=!directoryMode;
    group=tab==='aiTeam'?'AI STAFF':'ALL';select.value='all';search.value='';filterPeople();
  }
  function openPerson(id){
    if(id!=='seongmin'&&!people.some(p=>p.id===id))return false;
    if(root.hidden && typeof window.showView==='function')window.showView('organization/aiTeam');
    const card=root.querySelector('[data-card-person="'+id+'"]');
    card?.focus({preventScroll:true});showDetail('person',id);return true;
  }
  window.HaniOrganizationHub=Object.freeze({selectTab:selectHubTab,openPerson,portraitSource,overviewData:organizationOverviewData});
  if(document.querySelector('.organization-tabs')){
    selectHubTab(root.dataset.hubTab||'overview');
  }else renderOverview();
})();
