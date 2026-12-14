"use strict";
(()=>{
  if(window.HANI_DEVELOPMENT_HISTORY_V1)return;
  const HISTORY=Object.freeze([
    {id:"v2.9.175",date:"2026-10-05",status:"pages",title:"Mobile Controls · Dashboard Period",summary:"모바일 조작 요소와 대시보드 기간 안내를 개선한 운영 기준선입니다. main과 Pages 표시를 확인했으며 개별 기능 검증 원장은 별도로 보존합니다.",ref:"PR #176 · 69ea05d · Pages 표시 확인"},
    {id:"v2.9.168",date:"2026-10-04",status:"released",title:"Asset Input · Canonical Holding Contract",summary:"평균매입가를 선택 입력으로 바꾸고, 부분 업데이트와 전체 보유목록을 명시적으로 구분했습니다. 누락 종목은 자동 매도하지 않으며 전체 목록은 기존 보유종목 포함과 대표 확인을 요구합니다. 종목 ID 우선 매칭과 포트폴리오 완전성 표시를 함께 보강했습니다.",ref:"PR #165 · 9099d89 · Pages/read-back PASS"},
    {id:"v2.9.166",date:"2026-10-04",status:"released",title:"P1 Safety · Portfolio Contrast",summary:"오래된 안정화 핫픽스를 최신 main 기준으로 다시 분류하고, 5개 Finish에서 밝은 포트폴리오 카드의 제목·표·상세 글자 대비를 보강했습니다. Asset Input 계약은 보호 저장 경로를 변경하지 않고 남은 승인 항목만 분리했습니다.",ref:"PR #161"},
    {id:"P0",date:"2026-10-04",status:"process",title:"Central Development History",summary:"개발 기록을 중앙 폴더와 저장소 문서로 취합하고 완료·후보·보류·대체 상태를 구분했습니다. 오래된 PR 61·68은 후속 운영 릴리스로 대체된 후보로 정리했습니다.",ref:"183be6c"},
    {id:"v2.9.165",date:"2026-10-04",status:"pages",title:"AURA · Deployment Menu Group",summary:"사이드바에서 AURA와 배포센터 메뉴 그룹을 정리했습니다. main과 Pages 반영은 확인됐고 전체 메뉴 기능 read-back은 별도 상태로 유지합니다.",ref:"b80c620"},
    {id:"v2.9.164",date:"2026-10-04",status:"released",title:"HANI Data Hub · Batch A/B/C",summary:"월별 Metric Registry와 비교 엔진, 재생성 가능한 IndexedDB 파생 캐시를 만들고 Dashboard 6대 지표를 실제 데이터 기준으로 연결했습니다.",ref:"f5274ce"},
    {id:"v2.9.163",date:"2026-10-04",status:"released",title:"Canonical Tab Character Voice",summary:"28개 화면과 스포츠 세부 화면의 담당 캐릭터 한마디를 공식 프로필 기준으로 통일했습니다.",ref:"ad3a041"},
    {id:"v2.9.162",date:"2026-10-04",status:"released",title:"Live Portfolio Analytics",summary:"보유 수량과 확인된 현재가로 평가액·비중을 계산하는 읽기 전용 포트폴리오와 계좌·통화 필터, Desktop·Mobile 시각화를 추가했습니다.",ref:"022b296"},
    {id:"v2.9.161",date:"2026-10-03",status:"released",title:"테마 스튜디오 · Seasonal Collection",summary:"5개 Signature Finish와 계절 컬렉션을 분리하고 Remote·Sidebar·주요 화면의 공통 Surface를 정리했습니다.",ref:"6d46ec9"},
    {id:"v2.9.135",date:"2026-09-27",status:"preview",title:"Context Remote · Seasonal Character Rail",summary:"화면별 주요 작업·유나 빠른 입력·담당 Agent·최근 항목·조건부 알림을 묶은 Context Remote와 공식 9인 프로필 기반 사계절 세로 배너 8장을 추가했습니다.",ref:"c631d7d"},
    {id:"Meeting Preview",date:"2026-09-27",status:"preview",title:"Meeting Deliberation · Cross Review",summary:"실제 안건을 기준으로 Agent 소집, 상호 검토와 결론 흐름을 연결하는 회의 Preview를 준비했습니다.",ref:"f7117cf"},
    {id:"Design System P1",date:"2026-09-21",status:"preview",title:"Global Frame · Sidebar · Top Utility",summary:"전역 프레임 토큰, 사이드바 정보 구조, 상단 Utility와 주요 화면의 시각 계층을 일관된 디자인 시스템으로 정리했습니다.",ref:"df73d3a"},
    {id:"v2.9.134",date:"2026-09-26",status:"released",title:"Learning Quiz Partial Regeneration",summary:"통과한 문제는 보존하고 부족하거나 중복된 문항만 다시 생성하도록 Quiz 재생성 피드백과 중복 회피 흐름을 강화했습니다.",ref:"2152453"},
    {id:"Workflow",date:"2026-09-26",status:"process",title:"HANI 개발 Flow 정립",summary:"요구사항 정리부터 Static Test, 유리·히나 QA, Preview, 대표 승인, Production read-back까지의 안전한 개발 절차를 문서화했습니다.",ref:"730657b"},
    {id:"v2.9.133",date:"2026-09-21",status:"released",title:"Daily Quiz Duplicate Guard",summary:"최근 문제와 같은 세트의 중복 문항을 차단하고 유효 문항을 부분 재생성하는 안전장치를 보강했습니다.",ref:"6d1016a"},
    {id:"v2.9.132",date:"2026-09-21",status:"released",title:"Living Office · Actual Case Meeting",summary:"성민 오피스의 캐릭터 활동을 실제 AI 결재 Case와 연결하고 회의 장면과 상태 표현을 확장했습니다.",ref:"61b5df3"},
    {id:"v2.9.131",date:"2026-09-21",status:"released",title:"YUNA Helpdesk · Preview Correction",summary:"유나 인포데스크의 자연어 접수 흐름을 정리하고 독서 Preview 수정 내용을 구조화 상태로 안전하게 보존했습니다.",ref:"bf3ef76"},
    {id:"Travel Places",date:"2026-09-20",status:"released",title:"Independent Travel Places Library",summary:"여행 일정과 분리된 장소 아카이브, 후기·평점·재방문 의사와 독립 브라우저 검증을 추가했습니다.",ref:"a0b7665"},
    {id:"v2.9.129",date:"2026-09-20",status:"released",title:"Asset Account-first Review",summary:"증권사 캡처를 반영하기 전에 기존 계좌를 먼저 선택하고 Preview에서 대상 계좌를 재확인하도록 자산 입력 안전성을 높였습니다.",ref:"f19a635"},
    {id:"v2.9.128",date:"2026-09-20",status:"released",title:"Weekly Company Follow-up",summary:"보유 종목과 분리된 기업·산업 Follow-up 보드를 추가하고 주간 핵심 변화만 간결하게 추적하도록 구성했습니다.",ref:"020c59f"},
    {id:"v2.9.127",date:"2026-09-20",status:"released",title:"Movie Season · Episode Parser",summary:"시청 자연어 입력에서 작품명과 시즌·회차를 분리해 아카이브에 정확히 반영하도록 파서를 수정했습니다.",ref:"121ec88"},
    {id:"v2.9.126",date:"2026-09-20",status:"released",title:"Meeting Engine v2 · Batch 1",summary:"추가 질문과 답변을 회의 Preview 안에서 이어가고 Decision Readiness에 따라 다음 단계로 이동하는 흐름을 적용했습니다.",ref:"8b7f364"},
    {id:"v2.9.125",date:"2026-09-20",status:"released",title:"Safe Account Screenshot Update",summary:"여러 계좌 캡처의 귀속을 확인하고 불확실한 계좌 자동 생성을 막으며 계좌 정리 전 백업·검증 절차를 강화했습니다.",ref:"01efcec"},
    {id:"v2.9.123",date:"2026-09-20",status:"released",title:"Learning Board UX · Quiz Reliability",summary:"프로젝트별 학습 보드와 시험지 UX를 정리하고 Quiz 생성·제출·오답 흐름의 안정성을 높였습니다.",ref:"4f011be"},
    {id:"v2.9.122",date:"2026-09-19",status:"released",title:"Screenshot-only Account Update",summary:"자산 캡처 입력과 클립보드 붙여넣기를 연결하고 저장 전 계좌·보유종목 Preview 확인을 강화했습니다.",ref:"3f02818"},
    {id:"v2.9.121",date:"2026-09-19",status:"released",title:"Sports Background Sync",summary:"스포츠 결과를 서버 기반으로 점검하고 공식 출처와 최신 완료 경기 상태를 화면에 안전하게 동기화했습니다.",ref:"83c6368"},
    {id:"v2.9.120",date:"2026-09-15",status:"released",title:"Library · Watch Archive",summary:"독서와 시청 기록을 아카이브 중심으로 재구성하고 목록 탐색과 상세 기록 가독성을 개선했습니다.",ref:"654af6b"}
  ]);
  function mergeEntries(legacy,releases){
    const byId=new Map(legacy.map(entry=>[entry.id,entry]));
    for(const entry of releases||[])byId.set(entry.id,{...entry,summary:entry.source?.subject||"",ref:entry.source?.commit||""});
    return [...byId.values()].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id,undefined,{numeric:true}));
  }
  let entries=mergeEntries(HISTORY,[]),historyNotice="배포 기록을 불러오는 중입니다.",activeFilter="all";
  async function refreshCatalog(){
    if(!window.HaniReleaseCatalog)return;
    let releases=null;try{releases=await window.HaniReleaseCatalog.load()}catch(_){}
    entries=mergeEntries(HISTORY,releases);
    historyNotice=releases?"":"배포 기록을 불러오지 못해 기존 기록을 표시합니다.";
    mount();
  }
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const statusLabel={preview:"미리보기",released:"운영 반영",pages:"Pages 확인",process:"개발 절차"};
  const row=entry=>`<article class="hani-history-row" data-history-status="${esc(entry.status)}"><div class="hani-history-marker" aria-hidden="true"></div><div class="hani-history-copy"><div class="hani-history-meta"><span class="hani-history-version">${esc(entry.id)}</span><span class="hani-history-status is-${esc(entry.status)}">${esc(statusLabel[entry.status]||entry.status)}</span><time datetime="${esc(entry.date)}">${esc(entry.date.replaceAll("-","."))}</time></div><h4>${esc(entry.title)}</h4><details class="activity-trend-info"><summary>ⓘ 변경 내용</summary><p>${esc(entry.summary)}</p></details></div><code>${esc(entry.ref?.slice(0,7))}</code></article>`;
  const openDev=()=>{const nav=document.querySelector('.nav-btn[data-view="dev"]');if(nav)nav.click();else if(typeof showView==="function")showView("dev");setTimeout(()=>document.querySelector("#haniDevelopmentHistory")?.scrollIntoView({behavior:"smooth",block:"start"}),80)};
  function mountHome(){
    const home=document.querySelector("#home"),lower=home?.querySelector(".home-lower-grid");if(!home||!lower)return;
    const existing=document.querySelector("#haniDevelopmentSnapshot");if(existing){existing.querySelector(".hani-history-compact").innerHTML=entries.slice(0,4).map(row).join("");existing.querySelector("[data-history-notice]").textContent=historyNotice;return;}
    const slot=document.createElement("section");slot.id="haniDevelopmentSnapshot";slot.className="hani-development-snapshot card";slot.innerHTML=`<div class="hani-history-head"><div><h3>최근 개발 업데이트</h3></div><button type="button" class="btn sm" data-history-open>개발센터 전체보기 ›</button></div><div class="hani-history-compact">${entries.slice(0,4).map(row).join("")}</div><small data-history-notice role="status">${esc(historyNotice)}</small>`;
    lower.after(slot);slot.querySelector("[data-history-open]")?.addEventListener("click",openDev);
  }
  // 최근 2주 출시 그래프 (2.9.390) · 기록을 읽어서 그리기만 해요
  const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  function pulse(){const today=new Date(),count={};entries.filter(item=>item.status==="released"&&item.date).forEach(item=>{count[item.date]=(count[item.date]||0)+1});
    const days=[...Array(14)].map((_,i)=>{const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-13+i);return {key:dayKey(d),day:d.getDate(),n:count[dayKey(d)]||0}}),max=Math.max(1,...days.map(d=>d.n)),todayN=days[13].n,month=dayKey(today).slice(0,7),monthN=Object.entries(count).filter(([k])=>k.startsWith(month)).reduce((a,[,v])=>a+v,0);
    let streak=0;for(let i=13;i>=0&&days[i].n>0;i--)streak++;
    const bars=days.map((d,i)=>`<div class="hani-pulse-bar${i===13?" is-today":""}" title="${esc(d.key)} · ${d.n}개"><i style="height:${d.n?Math.max(10,Math.round(d.n/max*100)):4}%"></i><small>${d.day}</small></div>`).join("");
    const chips=[["🚀",`오늘 ${todayN}개`],["📅",`이번 달 ${monthN}개`],...(streak>1?[["🔥",`연속 ${streak}일`]]:[])].map(([i,t])=>`<span class="hani-pulse-chip"><i>${i}</i>${esc(t)}</span>`).join("");
    return `<div class="hani-pulse-head"><b>최근 2주 출시</b><div class="hani-pulse-chips">${chips}</div></div><div class="hani-pulse-bars" role="img" aria-label="최근 14일 운영 반영 ${days.reduce((a,d)=>a+d.n,0)}개">${bars}</div>`}
  function pulseSlot(shell){const box=shell?.querySelector(".hani-dev-history-overview");if(!box)return;let slot=box.querySelector(".hani-history-pulse");if(!slot){slot=document.createElement("div");slot.className="hani-history-pulse";box.append(slot)}const html=pulse();if(slot.dataset.html!==html){slot.dataset.html=html;slot.innerHTML=html}}
  function mountDev(){
    const dev=document.querySelector("#dev");if(!dev)return;
    const existing=document.querySelector("#haniDevelopmentHistory");if(existing){existing.querySelector(".hani-history-kpis").innerHTML=kpis();existing.querySelector(".hani-history-list").innerHTML=entries.map(row).join("");existing.querySelector("[data-history-notice]").textContent=historyNotice;applyFilter(existing);pulseSlot(existing);return;}
    [...dev.children].filter(child=>!child.classList.contains("ds-main-character-banner")).forEach(child=>child.remove());
    const shell=document.createElement("section");shell.id="haniDevelopmentHistory";shell.className="hani-dev-history-shell";
    shell.innerHTML=`<div class="hani-dev-history-overview"><div><h3>Codex 개발 히스토리</h3><p>미리보기는 승인 전 후보입니다.</p></div><div class="hani-history-kpis">${kpis()}</div></div><div class="hani-history-toolbar" role="group" aria-label="개발 히스토리 필터"><button type="button" class="is-active" data-history-filter="all">전체</button><button type="button" data-history-filter="released">운영 반영</button><button type="button" data-history-filter="preview">미리보기</button><button type="button" data-history-filter="process">개발 절차</button></div><small data-history-notice role="status">${esc(historyNotice)}</small><div class="hani-history-list">${entries.map(row).join("")}</div>`;
    dev.append(shell);
    shell.querySelectorAll("[data-history-filter]").forEach(button=>button.addEventListener("click",()=>{activeFilter=button.dataset.historyFilter;applyFilter(shell)}));pulseSlot(shell);
  }
  const kpis=()=>'<div><b>'+entries.length+'</b><small>기록</small></div><div><b>'+entries.filter(item=>item.status==="released").length+'</b><small>운영 반영</small></div><div><b>'+entries.filter(item=>item.status==="preview").length+'</b><small>미리보기</small></div>';
  function applyFilter(shell){shell.querySelectorAll("[data-history-filter]").forEach(item=>item.classList.toggle("is-active",item.dataset.historyFilter===activeFilter));shell.querySelectorAll(".hani-history-row").forEach(item=>item.hidden=activeFilter!=="all"&&item.dataset.historyStatus!==activeFilter)}
  const mount=()=>{mountHome();mountDev()};mount();setTimeout(mount,180);
  window.HANI_DEVELOPMENT_HISTORY_V1=Object.freeze({get entries(){return entries},mergeEntries,mount,openDev});
  window.addEventListener?.('hani-release-catalog-ready',refreshCatalog);
  refreshCatalog();
})();
