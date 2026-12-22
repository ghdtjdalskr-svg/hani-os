/* V2 metadata is read-only; a failed metadata request keeps the production renderer. */
(async () => {
  const Math=globalThis.Math,Map=globalThis.Map,Set=globalThis.Set,Infinity=globalThis.Infinity;
  // Phase 1: scene metadata only. Stable IDs and display order are independent.
  const floorDefaults=Object.freeze([
    {id:'5f',legacyIds:['5f'],order:7,code:'7F',label:'7F 옥상',category:'rooftop',quiet:true,tint:'#9cbd9a',residents:[],anchorCount:50,background:'./assets/building/floor-5f-217.webp'},
    {id:'museum',legacyIds:[],order:6,code:'6F',label:'6F 박물관',category:'museum',quiet:true,tint:'#c9a27a',residents:[],background:'./assets/building/floor-museum-v1.webp'},
    {id:'creative',legacyIds:[],order:5,code:'5F',label:'5F 라이프·크리에이티브',category:'amenity',tint:'#a9c7b8',residents:[],background:'./assets/building/floor-5f-creative-v1.webp'},
    {id:'4f',legacyIds:[],order:4,code:'4F',label:'4F 대표실·라운지',category:'executive',tint:'#b692df',residents:['hani','gaeun','mir','yuna'],anchorCount:87,background:'./assets/building/floor-4f-217.webp'},
    {id:'3f',legacyIds:[],order:3,code:'3F',label:'3F AI플랫폼개발실',category:'office',tint:'#79aecf',residents:['seoyun','dohyun','serin','yuri','arin'],anchorCount:64,background:'./assets/building/floor-3f-215.webp',foregroundMasks:[{slot:0,source:'background'}]},
    {id:'2f',legacyIds:[],order:2,code:'2F',label:'2F 재무·라이프',category:'office',tint:'#94bd8e',residents:['jieun','haru','naeun','hina','minji','sooyeon','sua','taeo'],anchorCount:80,background:'./assets/building/floor-2f-217.webp'},
    {id:'1f',legacyIds:[],order:1,code:'1F',label:'1F 로비',category:'lobby',tint:'#e3b67d',residents:[],anchorCount:52,background:'./assets/building/floor-1f-v2.webp'}
  ].map(f=>Object.freeze({...f,legacyIds:Object.freeze(f.legacyIds),residents:Object.freeze(f.residents),foregroundMasks:Object.freeze((f.foregroundMasks||[]).map(Object.freeze))})));
  const floorDefaultIndex=new Map(floorDefaults.map(f=>[f.id,f]));
  let floorRegistry;
  function buildFloorRegistry(canon=null,art=null,eligible=null){
    const anchorIndex=new Map((canon?.anchors||[]).map(a=>[a.id,a])),connectors=new Map();
    for(const a of canon?.anchors||[]){if(['elevator','stairs'].includes(a.type))connectors.set(a.floor+'|'+a.type,a.id)}
    const people=eligible||(canon?.people||[]).filter(p=>p.status==='active'&&p.registration==='registered');
    const rows=Object.freeze((canon?.floors||floorDefaults).map(f=>{
      const base=floorDefaultIndex.get(f.id)||{},visual=art?.floors?.[f.id]||{},residents=canon?people.filter(p=>anchorIndex.get(p.homeAnchor)?.floor===f.id).map(p=>p.id):base.residents||[];
      const order=f.order??base.order,category=f.category||base.category||'office',code=category==='rooftop'?order+'F':f.code||base.code;
      return Object.freeze({id:f.id,legacyIds:Object.freeze([...(f.legacyIds||base.legacyIds||[])]),order,code,label:category==='rooftop'?code+' 옥상':f.label,category,quiet:!!f.quiet,
        tint:base.tint||'#9cbd9a',residents:Object.freeze(residents),maxVisible:f.maxVisible??Math.max(6,residents.length),anchorCount:f.anchorCount??base.anchorCount,
        art:Object.freeze({background:visual.background||base.background,nightBackground:visual.nightBackground,production:base.residents?.length||base.category==='lobby'?base.background:undefined,
          foregroundMasks:Object.freeze((visual.foregroundMasks||base.foregroundMasks||[]).map(m=>Object.freeze({...m}))),plates:visual.plates||Object.freeze([])}),
        connectors:Object.freeze({hallAnchor:f.connectors?.hallAnchor||'hall_'+f.id,elevatorAnchor:f.connectors?.elevatorAnchor||connectors.get(f.id+'|elevator')||'elevator_'+f.id,stairsAnchor:f.connectors?.stairsAnchor||connectors.get(f.id+'|stairs')||'stairs_'+f.id}),visitRules:f.visitRules||Object.freeze([]),rooms:f.rooms||Object.freeze([]),walkable:f.walkable,noWalk:f.noWalk});
    }).sort((a,b)=>b.order-a.order));
    const index=new Map(rows.map(f=>[f.id,f]));for(const f of rows)for(const id of f.legacyIds)if(!index.has(id))index.set(id,f);
    const preferred=canon?.defaultFloorId||'4f',defaultFloorId=index.has(preferred)?index.get(preferred).id:(rows.find(f=>f.residents.length)||rows[0])?.id;
    return Object.freeze({schemaVersion:'floor-registry-v1',defaultFloorId,floors:rows,get:id=>index.get(id),hasFloor:id=>index.has(id),order:id=>index.get(id)?.order,
      elevatorAnchor:id=>index.get(id)?.connectors.elevatorAnchor});
  }
  let spatialWarning=false;
  function validateSpatial(canon,art){
    const valid=checkSpatial(canon,art);
    if(!valid&&!spatialWarning){spatialWarning=true;globalThis.console?.warn?.('HANI office spatial metadata invalid; using fallback.')}
    return valid;
  }
  function checkSpatial(canon,art){
    try{
      if(canon?.contractVersion!=='spatial-216-v1'||art?.contractVersion!==canon.contractVersion||!Array.isArray(canon.floors)||!canon.floors.length||!Array.isArray(canon.anchors)||!Array.isArray(canon.edges)||!art.anchors)return false;
      const registry=buildFloorRegistry(canon,art),ids=new Map(),counts=new Map(),graph=new Map(),orders=new Set();
      if(new Set(registry.floors.map(f=>f.id)).size!==registry.floors.length)return false;
      for(const f of registry.floors){if(!Number.isFinite(f.order)||orders.has(f.order)||!Number.isInteger(f.anchorCount)||f.anchorCount<=0||!art.floors?.[f.id]?.background)return false;orders.add(f.order)}
      for(const a of canon.anchors){if(!a.id||ids.has(a.id)||!registry.hasFloor(a.floor)||!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isFinite(art.anchors[a.id]?.x)||!Number.isFinite(art.anchors[a.id]?.y))return false;ids.set(a.id,a);counts.set(a.floor,(counts.get(a.floor)||0)+1)}
      if(Object.keys(art.anchors).length!==ids.size||Object.keys(art.anchors).some(id=>!ids.has(id))||registry.floors.reduce((n,f)=>n+f.anchorCount,0)!==ids.size)return false;
      for(const f of registry.floors)if(counts.get(f.id)!==f.anchorCount)return false;
      for(const e of canon.edges){const a=ids.get(e.from),b=ids.get(e.to);if(!a||!b)return false;
        if(a.floor!==b.floor&&(!['elevator','stairs'].includes(e.kind)||Math.abs(registry.order(a.floor)-registry.order(b.floor))!==1||a.type!==e.kind||b.type!==e.kind))return false;
        if(e.kind==='stairs')continue;
        if(!graph.has(e.from))graph.set(e.from,[]);graph.get(e.from).push(e.to);if(e.bidirectional){if(!graph.has(e.to))graph.set(e.to,[]);graph.get(e.to).push(e.from)}
      }
      // Both transport chains must retain a return path between adjacent floors.
      for(let i=1;i<registry.floors.length;i++)for(const kind of ['elevator','stairs']){
        const key=kind+'Anchor',a=registry.floors[i-1].connectors[key],b=registry.floors[i].connectors[key];
        const connects=(from,to)=>canon.edges.some(e=>e.kind===kind&&(e.from===from&&e.to===to||e.bidirectional&&e.to===from&&e.from===to));
        if(!connects(a,b)||!connects(b,a))return false;
      }
      const reached=new Set(),queue=[];
      for(const f of registry.floors){for(const [key,type]of [['hallAnchor','junction'],['elevatorAnchor','elevator'],['stairsAnchor','stairs']]){const a=ids.get(f.connectors[key]);if(a?.floor!==f.id||a.type!==type)return false}}
      queue.push(registry.floors[0].connectors.elevatorAnchor);reached.add(queue[0]);
      for(let i=0;i<queue.length;i++){const id=queue[i];if(ids.get(id).rendererSeat)continue;for(const next of graph.get(id)||[])if(!reached.has(next)){reached.add(next);queue.push(next)}}
      // Decorative, explicitly non-walkable objects (MIR core) need art, not routes.
      return canon.anchors.every(a=>a.walkTarget===false||reached.has(a.id))&&(canon.people||[]).every(p=>ids.has(p.homeAnchor));
    }catch(_){return false}
  }
  let assets=globalThis.HaniOfficeV2Assets||null,seededPlaces=null;
  if(!assets&&typeof fetch==='function'){
    try{
      // All office catalogs/art are seeded separately; use the existing metadata URL list.
      // The v3 sprites and the seeded place catalog are optional (index >= 3).
      const [canon,sprites,art,spritesV3,places]=await Promise.all([
        ['./data/hani-building/spatial-contract-v6.json','./data/hani-building/spatial-contract-v5.json','./data/hani-building/spatial-contract-v4.json','./data/hani-building/spatial-contract-v3.json','./data/hani-building/spatial-contract-v2.json','./data/hani-building/spatial-contract.json'],'./assets/sprites-v2/manifest.json',['./data/hani-building/art-map-v6.json','./data/hani-building/art-map-v5.json','./data/hani-building/art-map-v4.json','./data/hani-building/art-map-v3.json','./data/hani-building/art-map-v2.json','./data/hani-building/art-map-v1.json'],'./assets/sprites-v3/manifest-v3.json',['./data/hani-building/office-places-v3.json','./data/hani-building/office-places.json']
      ].map(async (url,index)=>{
        // Building v2 data first (7-floor registry); older deployments and fixtures only ship the v1 files.
        for(const candidate of [].concat(url)){try{const response=await fetch(candidate);if(response.ok)return await response.json()}catch(_){}}
        if(index>=3)return null;
        throw Error('office metadata')
      }));
      seededPlaces=places;
      if(validateSpatial(canon,art))assets={canon,sprites,art,spritesV3:spritesV3?.scale===3&&Array.isArray(spritesV3.entries)?spritesV3:null};
    }catch(_){/* Production art and seats remain available without metadata. */}
  }
  function validActions(table,version){
    return table?.schemaVersion===version&&Array.isArray(table.actions)&&table.actions.length>=98&&table.actions.length<=300&&table.actions.some(a=>a.id==='base-work')&&Array.isArray(table.families)&&Array.isArray(table.people)&&table.rules?.hinaBalance&&table.actions.every(a=>Array.isArray(a.participants)&&Array.isArray(a.places)&&Array.isArray(a.conditions?.timeWindows)&&Array.isArray(a.conditions.triggerIds)&&a.performance);
  }
  let actionTable=validActions(globalThis.HaniOfficeActions221,'office-actions-221-v1')?globalThis.HaniOfficeActions221:validActions(globalThis.HaniOfficeActions216,'office-actions-216-v1')?globalThis.HaniOfficeActions216:null;
  if(!actionTable&&typeof fetch==='function'){
    try{const response=await fetch('./assets/data/office-actions-323.json');if(response.ok){const table=await response.json();if(validActions(table,'office-actions-221-v1'))actionTable=table}}catch(_){/* Try the 315 catalog next. */}
    if(!actionTable)try{const response=await fetch('./assets/data/office-actions-315.json');if(response.ok){const table=await response.json();if(validActions(table,'office-actions-221-v1'))actionTable=table}}catch(_){/* Try the 221 catalog next. */}
    if(!actionTable)try{const response=await fetch('./assets/data/office-actions-221.json');if(response.ok){const table=await response.json();if(validActions(table,'office-actions-221-v1'))actionTable=table}}catch(_){/* Try the released catalog next. */}
    if(!actionTable)try{const response=await fetch('./assets/data/office-actions-216.json');if(response.ok){const table=await response.json();if(validActions(table,'office-actions-216-v1'))actionTable=table}}catch(_){/* Read-only base-work fallback. */}
  }
  // No places means no optional excursions.
  let placeTable=assets?.places||globalThis.HaniOfficePlaces||seededPlaces;
  // Place-only nodes (window spots) ship with the places file so the frozen spatial contract
  // stays unchanged; merge them only when every attachment already exists.
  if(assets&&placeTable?.schemaVersion==='office-places-v1'){
    const ids=new Set(assets.canon.anchors.map(a=>a.id)),extra=(placeTable.anchors||[]).filter(a=>!ids.has(a.id)&&placeTable.art?.[a.id]);
    const known=new Set([...ids,...extra.map(a=>a.id)]),edges=(placeTable.edges||[]).filter(e=>known.has(e.from)&&known.has(e.to)&&extra.some(a=>a.id===e.from||a.id===e.to));
    // Copies only: the loaded contract objects are never mutated.
    if(extra.length&&extra.every(a=>edges.some(e=>e.from===a.id||e.to===a.id)))assets={...assets,
      canon:{...assets.canon,anchors:[...assets.canon.anchors,...extra],edges:[...assets.canon.edges,...edges]},
      art:{...assets.art,anchors:{...assets.art.anchors,...Object.fromEntries(extra.map(a=>[a.id,placeTable.art[a.id]]))}}};
  }
  // Places staff can visit on their own since 2.9.343; the chairman never takes up a new one. A card is used only when every one of its spots exists in this building, so another floor plan simply skips it.
  const freshPlaces=[{"id":"museum-visit","floor":"museum","room":"milestone_gallery","kind":"museum","name":"회사 박물관","slots":["ms_view_main","hof_queen_b","chronicle_timeline"],"go":"박물관 가는 중","at":["마일스톤 진열장 구경 중","명예의 전당 액자 보는 중","회사 연표 따라 걷는 중","조용히 전시 감상 중"],"pose":"stand","stay":[240,480],"affinity":{"ieum":5,"yoonseul":5,"hani":3,"seoyun":3,"gaeun":3,"hina":3,"haru":2,"minji":2},"draw":2,"evening":false},{"id":"studio-creative","floor":"creative","room":"studio","kind":"studio","name":"방송 스튜디오","slots":["studio_anchor_a","studio_anchor_b"],"go":"방송 스튜디오 가는 중","at":["방송석 앉아 보기","대본 읽어 보는 중","카메라 보는 중","진행 연습하는 중"],"pose":"sit","stay":[300,540],"affinity":{"minji":5,"hina":5,"arin":5,"taeo":3,"sua":3,"yuna":3},"draw":5,"evening":true},{"id":"library-creative","floor":"creative","room":"library_cinema","kind":"library","name":"도서관","slots":["lib_study_a","lib_study_b"],"go":"도서관 가는 중","at":["책 읽는 중","책갈피 끼우는 중","조용히 메모 중","다음 책 고르는 중"],"pose":"sit","stay":[480,840],"affinity":{"yoonseul":5,"haru":5,"ieum":5,"daon":3,"hina":3,"jieun":3,"gaeun":3,"serin":3},"draw":5,"evening":true},{"id":"cinema-creative","floor":"creative","room":"library_cinema","kind":"cinema","name":"시네마 소파","slots":["cinema_sofa_a","cinema_sofa_b"],"go":"시네마 가는 중","at":["예고편 보는 중","영화 고르는 중","소파에서 쉬는 중","화면 감상하는 중"],"pose":"sit","stay":[480,900],"affinity":{"minji":5,"sua":5,"yuna":5,"sooyeon":3,"hina":3,"hyejin":3,"dohyun":3},"draw":5,"evening":true},{"id":"treadmill-creative","floor":"creative","room":"fitness","kind":"fitness","name":"피트니스","slots":["fit_treadmill_a","fit_treadmill_b"],"go":"피트니스 가는 중","at":["가볍게 걷는 중","천천히 뛰는 중","리듬 맞추는 중","숨 고르며 걷기"],"pose":"stand","stay":[240,480],"affinity":{"naeun":5,"sooyeon":5,"seoyun":3,"dohyun":3,"yuri":3,"hani":3,"hyejin":3},"draw":5,"evening":true},{"id":"lounge-creative","floor":"creative","room":"kids_pet_lounge","kind":"playroom","name":"키즈·펫 라운지","slots":["lounge_parent_chair"],"go":"키즈·펫 라운지 가는 중","at":["폭신한 자리 쉬기","장난감 구경 중","쿠션 살펴보는 중","느긋하게 쉬는 중"],"pose":"sit","stay":[300,600],"affinity":{"hina":5,"naeun":5,"gaeun":3,"hani":3,"jieun":3,"arin":3},"draw":4,"evening":true},{"id":"sunset-roof","floor":"5f","room":"terrace","kind":"terrace","name":"저녁 옥상","slots":["rooftop_table_slot_1","rooftop_table_slot_2","rooftop_table_slot_3","rooftop_table_slot_4","rooftop_table_slot_5","rooftop_table_slot_6"],"go":"저녁 옥상으로 가는 중","at":["저녁 바람 쐬는 중","하늘 바라보는 중","하루 돌아보는 중","느긋하게 쉬는 중"],"pose":"sit","stay":[360,660],"affinity":{},"draw":4,"evening":true,"from":61200},{"id":"stretch-roof","floor":"5f","room":"event_roof","kind":"fitness","name":"옥상 산책로","slots":["hall_event_roof"],"go":"옥상 산책로 가는 중","at":["옥상 스트레칭 중","어깨 쭉 펴는 중","바람 맞으며 체조"],"pose":"stand","stay":[300,600],"affinity":{"naeun":5,"sooyeon":5,"yuri":3,"arin":3,"seoyun":3,"daon":3},"draw":2,"evening":true}];
  const basePlaces=placeTable?.schemaVersion==='office-places-v1'?placeTable.places:[],spotFloors=new Map((assets?.canon?.anchors||[]).map(a=>[a.id,a.floor]));
  const places=Object.freeze([...basePlaces,...(basePlaces.length&&assets?.art?.artVersion==="office-217"?freshPlaces.filter(c=>!basePlaces.some(p=>p.id===c.id)&&c.slots.every(id=>spotFloors.get(id)===c.floor&&!!assets.art.anchors[id])):[])]);
  // Tap speech shares the scene clock (KST). Its catalog and cursors live in memory.
  function koreaTime(now=new Date()){return new Date(new Date(now).getTime()+32400000)}
  function tapBucket(now=new Date()){
    const hour=koreaTime(now).getUTCHours();
    return hour<7?'night':hour<11?'morning':hour<18?'day':'evening';
  }
  // Three fixed washes crossfade using only opacity on the shared scene clock.
  // Light has its own day: evening is the short sunset, and night starts with
  // the rooftop night art. Each change eases from the previous wash for ten minutes.
  const lightSchedule=Object.freeze([['morning',6*60],['day',11*60],['evening',17*60],['night',18*60+30]]);
  const lightTints=Object.freeze({night:.2,morning:.12,day:0,evening:.2});
  function officeLight(now=new Date(),reduced=false){
    const kst=koreaTime(now),minute=kst.getUTCHours()*60+kst.getUTCMinutes()+kst.getUTCSeconds()/60+kst.getUTCMilliseconds()/60000;
    let index=lightSchedule.length-1;for(let i=0;i<lightSchedule.length;i++)if(minute>=lightSchedule[i][1])index=i;
    const [phase,start]=lightSchedule[index],t=Math.min(1,((minute-start+1440)%1440)/10),blend=reduced?1:t*t*(3-2*t);
    const previous=lightSchedule[(index+3)%4][0],tint={morning:0,evening:0,night:0};
    if(previous!=='day')tint[previous]=lightTints[previous]*(1-blend);
    if(phase!=='day')tint[phase]=lightTints[phase]*blend;
    return {phase,tint,rooftopNight:phase==='night'};
  }
  function officeBackground(floor,now=new Date()){
    return floor.nightBackground&&officeLight(now).rooftopNight?floor.nightBackground:floor.background;
  }
  function validTapBank(bank,roster){
    if(bank?.schemaVersion!=='office-tap-lines-v1'||!bank.staff||bank.chairman?.id!=='seongmin')return false;
    const ids=new Set(roster.map(p=>p.id)),night=new Set(['seoyun','dohyun','mir','yuna','minji']);
    const line=s=>typeof s==='string'&&s.trim().length>0&&Array.from(s).length<=28;
    const list=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(line);
    return Object.entries(bank.staff).length===roster.filter(p=>p.id!=='seongmin').length&&Object.entries(bank.staff).every(([id,row])=>
      ids.has(id)&&id!=='seongmin'&&row&&['morning','day','evening','toChairman'].every(k=>list(row[k],3))&&
      (night.has(id)?list(row.night,2):row.night===undefined)&&line(row.tripleTap)&&line(row.friend))&&
      Array.isArray(bank.chairman.staffReactions)&&bank.chairman.staffReactions.length===5&&bank.chairman.staffReactions.every(r=>r&&ids.has(r.staffId)&&r.staffId!=='seongmin'&&line(r.line));
  }
  function dramaDate(now=new Date()){
    const kst=koreaTime(now),date=kst.toISOString().slice(0,10),day=kst.getUTCDay();
    if(day===0||day===6)return null;
    const monday=Date.UTC(kst.getUTCFullYear(),kst.getUTCMonth(),kst.getUTCDate()-day+1);
    const weeks=Math.floor((monday-Date.UTC(2026,10,2))/604800000);
    return {date,day,week:((weeks%4)+4)%4+1};
  }
  function validDramaBank(bank,roster){
    const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&!/[\r\n]/.test(s)&&Array.from(s).length<=max;
    if(bank?.schemaVersion!=='office-drama-v1'||!Array.isArray(bank.weeks)||bank.weeks.length!==4)return false;
    const ids=new Set(roster.map(p=>p.id));
    return bank.weeks.every((week,i)=>week?.week===i+1&&text(week.title,100)&&Array.isArray(week.days)&&week.days.length===5&&
      week.days.every((day,j)=>day?.day===j+1&&text(day.summary,200)&&Array.isArray(day.lines)&&day.lines.length===5&&
        new Set(day.lines.map(row=>row?.staffId)).size===day.lines.length&&day.lines.every(row=>row&&ids.has(row.staffId)&&
          typeof row.floor==='string'&&floorRegistry.hasFloor(row.floor)&&typeof row.hidden==='boolean'&&text(row.line,40))));
  }
  // Approved local-only affinity: lifetime counts and KST daily allowance only.
  function createOfficeAffinity(){
    const key='hani_office_affinity_v1',names=['처음 만남','인사하는 사이','편한 동료','단짝','최애 콤비'];
    const secrets=Object.freeze({
      hani:['회의 끝나면 창가에서 아이디어 하나만 더요♡','제 책상 메모엔 같이 만들 꿈이 가득해요!','회장님 오시면 사무실이 조금 더 신나요♡','이제 눈빛만 봐도 다음 아이디어가 보여요!','제일 멋진 콤비 자리, 저랑 예약해요♡'],
      gaeun:['로비 꽃은 제가 조금씩 방향을 바꿔요.','회장님 발소리가 나면 안내가 더 반가워요.','조용한 틈엔 빈 회의실 의자를 맞춰둬요.','회장님 자리 옆엔 늘 여유를 남겨둘게요.','함께 걷는 복도는 안내 없이도 편하네요.'],
      yuna:['제 정리함에 귀여운 스티커 칸도 있어요!','회장님 오실 때 인사 연습한 건 비밀이에요!','접수 없는 시간엔 종이클립을 색별로 놔요!','회장님 질문은 이제 목소리만 들어도 반가워요!','오늘의 베스트 콤비, 저희라고 적어둘까요!'],
      jieun:['제 책상 화분 이름은 꾸준함이에요.','창가 의자 하나는 회장님 몫으로 비워요.','가끔은 결론 없는 잡담도 괜찮더라고요.','회장님 편이라는 말, 이제 생략해도 아시죠.','이렇게 편히 웃는 사무실이면 충분해요.'],
      haru:['사실 제 서랍엔 예쁜 포장지가 모여요.','라운지 컵은 손잡이가 편한 게 좋더라고요.','회장님이랑 고르면 사무실 소품도 재밌어요.','이 컵 취향은 회장님도 알아보실 줄 알았어요.','최애 콤비면 소품 구경도 같이 가야죠.'],
      naeun:['제 책상 꽃은 매일 조금씩 피네요.','회장님이 오시면 라운지가 포근해져요.','가끔은 말없이 같은 창밖을 봐도 좋아요.','회장님 옆자리는 이제 제게도 편한 자리예요.','함께 있는 시간이 사무실의 작은 쉼표네요.'],
      hina:['제 필통엔 별 스티커가 숨어 있어용!','회장님 오시면 책갈피도 쫑긋해용♡','쉬는 시간엔 모찌랑 조용히 있어용.','이젠 회장님 웃음도 정답처럼 알아용♡','최애 콤비 도장, 별 다섯 개 찍어용!'],
      minji:['라운지 창빛이 가끔 영화 같아요.','제 책상엔 좋아하는 장면의 엽서가 있어요.','회장님이랑 잡담하면 엔딩이 늘 아쉬워요.','우리 사무실 영화라면 이 장면은 남길래요.','회장님과 제 콤비 장면엔 자막도 필요 없네요.'],
      sooyeon:['옥상 바람 방향은 제가 제일 잘 알아요!','회장님 오시면 산책 동선부터 떠올라요!','엘리베이터 앞에서도 작은 여행은 시작돼요!','회장님과는 복도 한 바퀴도 제법 즐겁네요!','최애 콤비 출발 신호는 눈빛으로 충분하죠!'],
      sua:['제 문서 끝엔 작은 꽃 낙서가 있어요ㅎㅎ','회장님 인사 한 번이면 초안이 술술 나와요.','회의실 이름표도 예쁘게 맞춰봤어요ㅎㅎ','회장님은 제 말줄임표도 알아주시네요ㅎㅎ','우리 콤비 소개 문구는 제가 써도 되죠? 헤헤.'],
      taeo:['제 메모지에도 가끔 쓸모없는 농담이 있습니다.','복도 잡담은 의외로 좋은 회의 형식입니다.','회장님 자리의 의자 소리도 이제 익숙합니다.','저희 콤비 안건은 만장일치로 즐겁군요.','오늘은 결론 없이 웃어도 성과로 치겠습니다.'],
      seoyun:['제 모니터 옆 작은 별은 아린이 붙였어요.','회장님 오시면 설명보다 먼저 미소가 나네요.','조용한 사무실에서 키보드 소리가 좋아요💜','함께 나눈 아이디어는 오래 기억에 남아요.','회장님과의 콤비는 확인할수록 든든하네요💜'],
      dohyun:['제 컵 받침엔 작은 버그 그림이 있어요☕','회장님 발소리가 나면 탭부터 정리하게 돼요.','고친 화면을 같이 보는 순간이 좋더라고요.','회장님이랑은 침묵도 꽤 편하네요☕','우리 콤비는 커피 식기 전에 통하네요.'],
      serin:['제 노트 여백에도 가설이 자라요!!📊','회장님 오시면 아이디어 속도가 붙어요!✨','사무실 잡담에도 재밌는 패턴이 보여요!!','이젠 회장님 눈빛에 물음표가 보여요!!','최애 콤비라니 새 그래프보다 신나요!!✨'],
      yuri:['제 책상에도 기준 없는 낙서는 있습니다.','회의실 의자는 조용히 맞춰두는 편입니다.','회장님과의 잡담은 검사표에 넣지 않습니다.','기준은 그대로지만 옆자리는 편해졌습니다.','최애 콤비 인정합니다. 도장은 생략하죠.'],
      arin:['제 스케치북엔 사무실 햇살도 그려요🎨','회장님 오시면 말풍선 색이 떠올라요✨','이 작은 여백은 같이 낙서해도 좋아요.','회장님 표정은 이제 스케치 없이도 그려요!','최애 콤비 배지는 하트 다섯 개로 해요✨'],
      daon:['제 메모지 모서리는 늘 조금 접혀 있어요😅','회장님 오시면 먼저 인사할 용기가 나요.','혹시… 창가 자리에서 잠깐 이야기할까요.','이제 회장님 옆에선 말이 덜 꼬이네요.','최애 콤비라니… 저도 자신 있게 고개 들게요.'],
      yoonseul:['제 책갈피엔 작은 별자리가 있어요🔖','회장님과 나눌 질문은 여백에 적어둬요📚','사무실 창밖도 한 장의 지도 같네요!','이제 질문보다 먼저 반가움이 펼쳐져요!','우리 콤비 이야기는 두꺼운 책이 되겠네요📚'],
      mir:['회장님 발소리, 이제 조금 알아, 헤헤.','창가에 같이 서면 생각이 천천히 자라.','사무실 불빛 아래 잡담하는 거 좋아.','회장님 옆에선 질문 없어도 편해.','우리 콤비 이름은 그냥 우리면 좋겠어.'],
      'pet-cat':['회장님 옆 상자는 특별히 비워뒀다옹.','관심 없는 척해도 발소리는 기억해요.','제 골골송은 가까이 와야 들려요.','회장님 무릎 옆은 예약 없이 괜찮다옹.','최애 콤비라면 상자 반쪽은 내어줄게요.'],
      'pet-dog':['회장님 발소리엔 꼬리가 먼저 답해요!','엘리베이터 앞에서 몰래 마중 연습했어요!','제 공은 회장님이 던져야 더 재밌어요!','이젠 눈만 마주쳐도 산책 약속이죠!','최애 콤비 오늘도 발도장 꾹 찍어요!'],
      'pet-rabbit':['회장님 발소리는 조용히 알아볼 수 있어요.','제 옆 햇살은 조금 나눠드릴게요.','귀를 기울이면 사무실도 포근해요.','이제 회장님 곁에서도 눈을 감을 수 있어요.','가장 조용한 콤비여도 괜찮겠지요.'],
      'pet-bori':['회장님 오시면 꼬리 끝부터 깨어나요, 멍.','로비 바닥의 따뜻한 자리를 알아뒀어요.','제 옆에선 천천히 이야기해도 돼요.','이젠 회장님 발소리에 눈 감고도 반겨요.','최애 콤비면 제 큰 그늘도 나눠드려요, 멍.'],
      iseul:['회장님 오시는 소리에 컵부터 꺼냈어요.','제 앞치마 주머니엔 하트 스케치가 있어요.','한가한 카페에선 원두 소리가 더 다정해요.','이젠 하트 모양만 봐도 제 잔인 줄 아시죠.','우리 콤비 잔 받침은 나란히 놓아둘게요.'],
      eunha:['야간 카페 시계 소리가 은근히 좋아요.','회장님 오시면 조용한 밤도 반가워져요.','제 앞치마 별 자수는 밤에 더 잘 보여요.','이젠 졸린 인사도 알아들으시겠네요.','최애 콤비 자리는 작은 조명 아래예요.'],
      ieum:['제 기록장 맨 뒤엔 회장님 칸이 있어요.','회장님 오신 날은 기록이 한 줄 더 따뜻해요.','흩어진 메모를 잇는 시간이 제일 좋아요.','이제 회장님 말투도 기록 없이 기억나요.','우리 콤비 이야기는 제가 소중히 엮어둘게요.']
    });
    const ids=new Set(Object.keys(secrets)),counts=Object.create(null),turns=new Map(),notified=new Set();
    let day=kstDay(),today=Object.create(null);
    let loaded=false,writable=true,warned=false,dirty=false,due=Infinity,lastWrite=-Infinity;
    function warn(){if(!warned){warned=true;console.warn('Office affinity storage unavailable or malformed; using memory only.')}}
    function kstDay(){return new Date(Date.now()+9*60*60*1000).toISOString().slice(0,10)}
    function rollover(){const next=kstDay();if(day!==next){day=next;today=Object.create(null);notified.clear()}}
    function readStored(){
      const raw=globalThis.localStorage.getItem(key);if(raw===null)return null;
      const value=JSON.parse(raw),object=v=>v&&typeof v==='object'&&!Array.isArray(v);
      if(!object(value)||![1,2].includes(value.v)||Object.keys(value).sort().join(',')!==(value.v===1?'counts,v':'counts,day,today,v')||!object(value.counts))throw Error('affinity format');
      if(value.v===2&&(!/^\d{4}-\d{2}-\d{2}$/.test(value.day)||!Number.isFinite(Date.parse(value.day+'T00:00:00Z'))||new Date(value.day+'T00:00:00Z').toISOString().slice(0,10)!==value.day||!object(value.today)))throw Error('affinity day');
      for(const count of Object.values(value.counts))if(!Number.isInteger(count)||count<0)throw Error('affinity count');
      if(value.v===2)for(const [id,count]of Object.entries(value.today))if(!Number.isInteger(count)||count<0||count>2||count>(Object.hasOwn(value.counts,id)?value.counts[id]:0))throw Error('affinity today');
      return value;
    }
    function merge(value){
      if(!value)return;
      for(const [id,count]of Object.entries(value.counts))if(ids.has(id))counts[id]=Math.max(counts[id]||0,Math.min(9999,count));
      if(value.v===2&&value.day===day)for(const [id,count]of Object.entries(value.today))if(ids.has(id))today[id]=Math.max(today[id]||0,count);
    }
    function load(){
      if(loaded)return;loaded=true;
      try{
        rollover();merge(readStored());
      }catch(_){for(const id of Object.keys(counts))delete counts[id];writable=false;warn()}
    }
    // Approved 11/23: 7-day attendance bonus (+2) is read from the attendance board's own ledger; the counts above stay untouched.
    const bonusKey='hani_attendance_bonus_v1';let bonusRaw=null,bonus=Object.create(null);
    function readBonus(){
      try{
        const raw=globalThis.localStorage.getItem(bonusKey);if(raw===bonusRaw)return;bonusRaw=raw;const next=Object.create(null);
        if(raw!==null){const value=JSON.parse(raw);if(value&&value.v===1&&value.grants&&typeof value.grants==='object'&&!Array.isArray(value.grants))for(const [d,id]of Object.entries(value.grants))if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&ids.has(id))next[id]=(next[id]||0)+2}
        bonus=next;
      }catch(_){bonus=Object.create(null)}
    }
    function get(id){load();rollover();readBonus();const count=ids.has(id)?Math.min(9999,(counts[id]||0)+(bonus[id]||0)):0,level=1+[5,15,35,70].filter(n=>count>=n).length;return {count,level,name:names[level-1],hearts:'♥'.repeat(level)+'♡'.repeat(5-level)}}
    function tap(id,event){
      if(!ids.has(id)||event?.isTrusted!==true||!((event.type==='click')||(event.type==='keydown'&&event.key==='Enter'&&!event.repeat)))return null;
      const before=get(id),limited=(today[id]||0)>=2;
      if(!limited&&before.count<9999){counts[id]=(counts[id]||0)+1;today[id]=(today[id]||0)+1;dirty=true;if(due===Infinity)due=Date.now()+2000}
      if(limited&&!notified.has(id)){
        notified.add(id);
        const line=({hani:'오늘 친밀도는 여기까지예요♡ 내일 또 봐요!','pet-cat':'오늘 골골송은 여기까지다옹. 내일 또 와요.','pet-dog':'오늘도 신났어요! 내일 또 꼬리 흔들게요!','pet-rabbit':'오늘은 포근히 쉴게요. 내일 또 조용히 만나요.','pet-bori':'오늘은 제 옆에서 쉬어요. 내일 또 반겨줄게요, 멍.'})[id]||'오늘은 충분히 친해졌어요. 내일 또 만나요!';
        return {...before,added:false,up:false,line};
      }
      const info=get(id),turn=turns.get(id)||0;turns.set(id,turn+1);
      const pool=secrets[id].slice(0,info.level>=5?5:3),up=info.level>before.level;
      const suffix=id==='hina'?'회장님이랑 이제 '+info.name+'예용♡':id==='mir'?'회장님이랑 이제 '+info.name+'네, 헤헤.':id==='yuri'||id==='taeo'?'회장님과 이제 '+info.name+'입니다.':'회장님이랑 이제 '+info.name+'네요!';
      return {...info,added:info.count>before.count,up,line:up?suffix:info.level>=3?pool[turn%pool.length]:''};
    }
    function flush(lifecycle=false){
      const now=Date.now();if(!dirty||!writable||now-lastWrite<2000||(!lifecycle&&now<due))return;
      try{rollover();merge(readStored());globalThis.localStorage.setItem(key,JSON.stringify({v:2,counts,day,today}));dirty=false;due=Infinity;lastWrite=now}
      catch(_){writable=false;warn()}
    }
    return Object.freeze({get,tap,flush});
  }

  function createTapLines(roster){
    let bank=null,drama=null,request=null,ready=false,seenDay='',seen=new Set();const cursors=new Map();
    function load(){
      if(!request)request=Promise.all([(async()=>{try{
        if(typeof fetch!=='function')return;
        const response=await fetch('./assets/data/office-tap-lines-v2.json');
        if(response.ok){const data=await response.json();if(validTapBank(data,roster))bank=data}
      }catch(_){/* Keep the current status speech when the optional seed is absent. */}})(),(async()=>{try{
        if(typeof fetch!=='function')return;
        const response=await fetch('./assets/data/office-drama-v1.json');
        if(response.ok){const data=await response.json();if(validDramaBank(data,roster))drama=data}
      }catch(_){/* An absent or invalid drama never changes ordinary office speech. */}})()]).then(()=>{ready=true});
      return request;
    }
    // Special listing extends the existing friend slot, preserving its 1/5 cadence.
    const listingLines=Object.freeze({
      seoyun:["M9 합류했어요. 시가총액은… 천천히 따라갈게요 💜","전무님이 '아직?'이라고 하셨어요. 무기한이래요…"],
      hani:["M9에 온 걸 환영해요, 서윤아♡ 시총은 천천히 따라오세요."],
      yuri:["M9 합류 확인. 검증 결과 PASS입니다."],
      jieun:["M10 개편 비용 0원. 좋은 결정이었어요."],
      minji:["신규상장 첫 표정, 아직 제 폴더에 있어요📸"]
    });
    function episode(now=new Date()){
      const selected=drama&&dramaDate(now);if(!selected)return null;
      const week=drama.weeks[selected.week-1];return {...selected,title:week.title,...week.days[selected.day-1]};
    }
    function tap(id,now=new Date(),options={}){
      // Wait for both optional reads on the UI path so a slow drama cannot lose its first tap.
      if(options.floor&&!ready)return '';
      const today=episode(now);
      if(today){
        if(seenDay!==today.date){seenDay=today.date;seen=new Set()}
        const row=today.lines.find(row=>row.staffId===id&&row.floor===options.floor);
        if(row&&!seen.has(id)&&(id!=='seongmin'||options.chairmanPresent===true)){
          seen.add(id);return {line:row.line,speaker:id,drama:true,day:today.date,floor:row.floor};
        }
      }
      if(!bank)return '';
      const bucket=tapBucket(now),time=now.getTime(),row=bank.staff[id];
      if(id!=='seongmin'&&!row?.[bucket])return '';
      let cursor=cursors.get(id);
      if(!cursor||cursor.bucket!==bucket||time-cursor.last>10000||time<cursor.last)cursor={bucket,last:time,count:0,turn:0,recent:[]};
      cursor.recent=cursor.recent.filter(t=>time-t<=2000);cursor.recent.push(time);cursor.last=time;
      const index=cursor.count++;cursors.set(id,cursor);
      if(id==='seongmin'){const reaction=bank.chairman.staffReactions[index%5];return {line:reaction.line,speaker:reaction.staffId}}
      if(cursor.recent.length>=3){cursor.recent=[];return {line:row.tripleTap,speaker:id}}
      // A stable one-in-five cadence avoids a second random scene scheduler.
      if(index>0&&index%5===4){const pool=[...(listingLines[id]||[]),row.friend];return {line:pool[Math.floor(index/5)%pool.length],speaker:id}};
      const turn=cursor.turn++;
      return {line:turn%2?row.toChairman[Math.floor(turn/2)%3]:row[bucket][Math.floor(turn/2)%row[bucket].length],speaker:id};
    }
    return Object.freeze({load,tap,episode});
  }
/* Scene-only model: KST clock and rosters, never persisted. */
(() => {
  "use strict";
  const fallback="./assets/ai-approval-concepts/v3-office-background-empty-8-seats.webp";
  // Dynamic floor art is seeded on main separately from the runtime closure.
  const DESK_PROP_ART=Object.freeze({"hani":"./assets/building/props/hani-217.webp","yuna":"./assets/building/props/yuna-217.webp","jieun":"./assets/building/props/jieun-217.webp","haru":"./assets/building/props/haru-217.webp","naeun":"./assets/building/props/naeun-217.webp","hina":"./assets/building/props/hina-217.webp","minji":"./assets/building/props/minji-217.webp","sooyeon":"./assets/building/props/sooyeon-217.webp","sua":"./assets/building/props/sua-217.webp","seoyun":"./assets/building/props/seoyun-217.webp","dohyun":"./assets/building/props/dohyun-217.webp","serin":"./assets/building/props/serin-217.webp","yuri":"./assets/building/props/yuri-217.webp","arin":"./assets/building/props/arin-217.webp","gaeun":"./assets/building/props/gaeun-217.webp","taeo":"./assets/building/props/taeo-217.webp","daon":"./assets/building/props/daon-217.webp","yoonseul":"./assets/building/props/yoonseul-217.webp","mir":"./assets/building/props/mir-217.webp","desk-4f-yuna":"./assets/building/props/desk-4f-yuna-v1.webp","desk-4f-team4":"./assets/building/props/desk-4f-team4-v1.webp"});
  const legacyFloors=Object.freeze(floorDefaults.filter(f=>f.residents.length||f.category==='lobby').map(f=>Object.freeze({id:f.id,label:f.label,tint:f.tint,residents:f.residents,background:f.background,fallback})));

  // Coordinates are chair/feet anchors on the 1672 x 941 floor art, in percent.
  // box = floor footprint (x radius 1.4%, depth 1.4%); desk rects also drive occlusion.
  const chair=(id,zone,x,y,owner=null)=>Object.freeze({id,zone,x,y,owner,layer:zone==="meeting"&&y>75?9:4,box:Object.freeze([x-1.4,y-1.4,x+1.4,y])});
  const legacySeatMaps=Object.freeze({
    "1f":Object.freeze([
      chair("reception","reception",50,30.5,"yuna"),
      chair("lobby-nw","lounge",72,36),chair("lobby-ne","lounge",86,36),
      chair("lobby-sw","lounge",72,49),chair("lobby-se","lounge",87,49)
    ]),
    "2f":Object.freeze([
      chair("finance-lead","desk",20,18),chair("finance-a","desk",13,49,"jieun"),
      chair("finance-row-spare","desk",10.6,63.5,"sua"),chair("finance-row-spare-east","desk",40.5,63.5,"taeo"),
      chair("finance-b","desk",25,49,"haru"),chair("life-a","desk",38,49,"naeun"),
      chair("life-b","desk",13,73,"hina"),chair("life-c","desk",25,73,"minji"),
      chair("life-d","desk",38,73,"sooyeon"),
      chair("finance-lounge-a","lounge",72,27),chair("finance-lounge-b","lounge",78,27),
      chair("meeting-nw","meeting",75,63),chair("meeting-ne","meeting",85,63),
      chair("meeting-sw","meeting",74,83),chair("meeting-s","meeting",81,83),
      chair("meeting-se","meeting",87,83),chair("meeting-e","meeting",94,72)
    ]),
    "3f":Object.freeze([
      chair("dev-lead","desk",13,46,"seoyun"),chair("dev-build","desk",25,46,"dohyun"),
      chair("dev-research","desk",38,46,"serin"),chair("dev-qa","desk",13,68,"yuri"),
      chair("dev-design","desk",25,68,"arin"),chair("dev-spare","desk",38,68),
      chair("dev-lounge-a","lounge",19,20.5),chair("dev-lounge-b","lounge",27,20.5),
      chair("dev-meeting-nw","meeting",73,59),chair("dev-meeting-n","meeting",81,59),
      chair("dev-meeting-ne","meeting",88,59),chair("dev-meeting-sw","meeting",74,79),
      chair("dev-meeting-s","meeting",81,79),chair("dev-meeting-se","meeting",88,79),
      chair("server-console","server",89,20)
    ]),
    "4f":Object.freeze([
      chair("ceo-reserved","desk",22.5,27.8,"chairman"),
      chair("hani-side","lounge",71,32,"hani"),chair("lounge-center","lounge",77,32),
      chair("lounge-east","lounge",82,32),chair("lounge-armchair","lounge",64,42),
      chair("secretary-side","meeting",71.5,65,"gaeun"),chair("context-side","meeting",85,65,"mir"),
      chair("board-n","meeting",80.5,65),chair("board-ne","meeting",76,65),
      chair("board-sw","meeting",71.5,84),chair("board-s","meeting",76,84),
      chair("board-se","meeting",80.5,84),chair("board-e","meeting",85,84)
    ])
  });
  const legacySurfaces=Object.freeze({
    "1f":[[39,31,61,36],[8.5,63,20,70],[75,38,83,43]],
    "2f":[[11,19,28,25.5],[6,50,45,60],[6,74,45,84],[70,64,91,75],[70,30,81,37]],
    "3f":[[5,47,46,56],[4,69,46,78],[70,60,92,71],[17.5,22,26.5,27.5]],
    "4f":[[10.5,28.2,34,35],[67.5,66,89.5,76],[71,34,83,41]]
  });
  const canon=assets?.canon, art=assets?.art, anchors=new Map((canon?.anchors||[]).map(a=>[a.id,a]));
  const eligible=(canon?.people||[]).filter(p=>p.status==='active'&&p.registration==='registered'&&(!window.HaniOrganizationRoster||window.HaniOrganizationRoster.people.some(r=>r.id===p.id)));
  floorRegistry=buildFloorRegistry(canon,art,eligible);
  const floors=canon?Object.freeze(floorRegistry.floors.map(f=>Object.freeze({id:f.id,label:f.label,tint:f.tint,residents:f.residents,background:f.art.background,nightBackground:f.art.nightBackground,production:f.art.production||fallback,fallback}))):legacyFloors;
  const floorIndex=new Map(floors.map(f=>[f.id,f]));
  const seatMaps=canon?Object.freeze(Object.fromEntries(floors.map(f=>[f.id,Object.freeze(canon.anchors.filter(a=>a.floor===f.id&&a.rendererSeat&&a.runtimeAssignable!==false).map(a=>Object.freeze({...a.rendererSeat,...art.anchors[a.id],anchor:a.id,posture:a.posture||(a.type==='seat'||a.type==='desk'?'sitting':'standing'),box:Object.freeze([art.anchors[a.id].x-1.4,art.anchors[a.id].y-1.4,art.anchors[a.id].x+1.4,art.anchors[a.id].y])})))]))):legacySeatMaps;
  const deskSurfaces=canon?Object.fromEntries(canon.floors.map(f=>[f.id,[]])):legacySurfaces;
  // Monitor centres are absent from the art map. Fractions within the EXISTING
  // homeFurniture deskBounds, followed by screen size in source pixels. Only
  // desks with a visible monitor are listed (no rooftop, MIR pod or spare chair).
  const monitorScreens=Object.freeze({
    'finance-row-spare':[.50,.19,96,58],'finance-row-spare-east':[.50,.19,96,58],
    'finance-a':[.38,.16,78,50],'finance-b':[.50,.19,96,58],'desk_daon':[.50,.19,96,58],
    'life-a':[.50,.18,88,54],'life-b':[.50,.18,88,54],'life-c':[.50,.18,88,54],'life-d':[.50,.18,88,54],'desk_yoonseul':[.50,.18,88,54],
    'dev-lead':[.43,.18,152,58],'dev-build':[.43,.18,152,58],'dev-research':[.43,.18,152,58],
    'dev-qa':[.50,.16,152,58],'dev-design':[.50,.16,152,58],
    'ceo-reserved':[.34,.18,80,48],'office_hani':[.40,.18,72,44],
    'secretary_desk':[.50,.16,82,52],'desk_yuna':[.50,.16,82,52],'desk_yuna_east':[.50,.16,82,52],'desk_hyejin':[.50,.16,82,52]
  });
  function workingMonitors(floorId,entries){
    const furniture=art?.floors[floorId]?.homeFurniture;if(!furniture)return [];
    return entries.flatMap(p=>{
      const seat=p.seat,anchor=seat?.anchor,screen=furniture[anchor]?.monitorScreen||monitorScreens[anchor],rect=furniture[anchor]?.deskBounds;
      const owner=anchors.get(anchor)?.rendererSeat?.owner;
      if(!screen||!rect||p.id!==(owner==='chairman'?'seongmin':owner)||p.activity!=='work'||p.walking||p.travel||p.called||p.pose!=='sitting'||p.deskPartner||p.behaviorKind==='chairman-greeting')return [];
      if(p.state&&p.state!=='AT_HOME'&&p.state!=='AT_PLACE')return [];
      const [u,v,width,height]=screen;
      return [{id:p.id,anchor,x:(rect[0]+(rect[2]-rect[0])*u)/art.width*100,y:(rect[1]+(rect[3]-rect[1])*v)/art.height*100,width:width/art.width*100,height:height/art.height*100}];
    });
  }
  function monitorOpacity(now,reduced=false,visible=true){return (!visible||reduced) ? .42 : .42+.08*Math.sin(Number(now)*Math.PI/6000)}
  // Walking points moved onto the drawn gate lane and the terrace and garden openings (art percent, current floor art only).
  const hubPoints=art?.artVersion==="office-217"?Object.freeze({door_lobby:[44.856,49.947],approach_arrival_gate:[44.856,62.699],hall_terrace:[53.529,21.254],door_terrace:[58.911,20.935],junction_terrace:[63.876,21.785],door_garden:[43.959,34.538]}):{};
  function visualPoint(anchor){if(hubPoints[anchor.id])return hubPoints[anchor.id];const point=art?.anchors[anchor.id];return point?[point.x,point.y]:[anchor.x/10,anchor.y/6.4]}
  function easeRun(u,durationSec){
    u=Math.max(0,Math.min(1,u));
    if(u<=0)return 0;if(u>=1)return 1;
    const r=durationSec>0?Math.min(.5,.45/durationSec):.5;
    if(u<r)return u*u/(2*r*(1-r));
    if(u<=1-r)return (u-r/2)/(1-r);
    const w=1-u;return 1-w*w/(2*r*(1-r));
  }

  // 2.9.321 walk detours: painted-furniture rects [x1,y1,x2,y2] in art percent, measured on the current floor art.
  const floorObstacles=Object.freeze({"1f":[[0,0,14,38],[0,34,7,46],[6,35,16,40],[11,17,17,38],[14,0,30,26],[29,18,37,31],[36,22,40,37],[30,0,62,24],[39,28,61,43],[56,22,62,34],[1,47,27,55],[6,52,12,72],[12,52,21,68],[17,64,25,77],[3,72,15,82],[5,78,12,85],[0,60,4,80],[24.5,46,26,63],[0,86,26,93],[28,58,30,95],[29,58,37,66],[30,68,37,92],[39.5,51,41,61],[48.5,51,50.5,61],[57.5,51,59.5,61],[36,63,43,87],[57,63,64,87],[62,58,74,67],[62,68,69,91],[70,65,74,95],[74,85,100,95],[61.5,29,63,46],[61.5,29,74,32],[72.5,29,74.5,47],[65,35,69,45],[62.5,42,66.5,49],[62,0,90,29],[74.5,30,80,39],[84.5,30,90,39],[79.5,39,86.5,45.5],[75.5,42.5,80.5,49.5],[86,42.5,91.5,49.5],[80.5,32,83,37.5],[90,0,100,46],[94,30,100,47],[87,48,100,84]],"2f":[[0,0,8,32],[8,0,34,18],[10.5,21.5,29,31],[0,31.5,36,37.5],[34,0,41.5,22],[41.5,0,47.5,17.5],[41.5,26,46,39],[53.5,0,57,11.5],[54.5,22,58.5,34],[0,35,5.5,72],[5.5,45.5,45,62],[0,68,4.5,89],[4.5,69,46.5,86.5],[0,88,12,100],[12,91.5,36,100],[36,88,45,100],[57.5,12.5,62.5,28],[62.5,0,76,17.5],[84,0,92,22],[92,0,100,41.5],[67.5,17,81.5,26],[61.5,28,67.5,39],[69.5,31,80,38.5],[80.5,32.5,84.5,38],[58.5,41.5,100,56],[58.5,56,60.5,72.5],[60.5,52,64,64.5],[55,68,59.5,73],[55,83,65.5,96],[70,66.5,90.5,73.5],[93.5,49,100,71],[94.5,71,100,91],[67,87,73,100],[73,91,100,100]],"3f":[[0,0,8.5,38],[8.5,0,15.5,21],[15.5,0,31,12],[31.5,0,36,20.5],[15.5,12,31,19.2],[10.5,21,16.5,30],[17.5,23.5,26,28.5],[27.5,23.5,31,27.3],[7.5,30.5,35.8,37.5],[32.5,27,35,32],[38.5,15.5,42,24],[36,0,61,10.2],[60,0,65.5,25],[65.3,25,66.6,35.5],[66.5,0,71.5,35],[71,0,85.5,25],[71.5,25,72.6,36],[78.2,25,79.6,36],[79.6,33,92,35.5],[87,17,91,29.5],[92,0,100,38],[0,36,4.5,68],[0,73,4.5,90],[0,88,14.5,100],[9.5,42,16,85],[18,44,45,60.5],[44.5,44,48.5,57],[17.5,66,46,83],[31.5,87,47,96.5],[59,40.5,100,56],[59,56,61.5,72],[60.5,52,64,65],[60,83,66,96],[70,62.5,91.5,71],[66.5,81,97,84.5],[93.5,49,100,71],[95,71,100,94],[65.5,84,72,100],[72,85,95.5,100]],"4f":[[0,0,10.5,42],[10.5,0,35.5,24.5],[36,0,42.5,26],[10.5,26.5,34,38],[0,46,38,53],[41.5,0,47,20],[42,20,43.5,36],[42.5,32,47,48],[53,0,57,12],[58,0,68,18],[68,0,88,20],[62.5,21.5,79.5,32],[81,21,91,38],[69,32,75.5,42],[76.5,33.5,85.5,40.5],[88,0,100,34],[89,34,91.5,41.5],[91.5,35,97,44],[58.5,45.5,88,47.5],[55.5,30,59.5,42],[0,50,4.5,69],[30,50,35,53],[4.5,53,47.2,68],[0,73,6,94],[0,85,13,100],[12.5,76.5,26,82],[28,78.5,33,86.5],[16,87.5,25,92.5],[31,92,43.5,100],[58,47.5,100,58],[58,63,60.5,72.5],[59,56,63,69],[55,68,59.5,73],[55,83,65.5,96],[67.5,66.5,90,74.5],[93.5,52,100,71],[95,71,100,92],[65.5,86,71,100],[71,86,95,100]],"creative":[[0,0,10,14],[0,14,9,42.5],[10,0,42,9],[10,10,14.5,32],[17,9,35,24.5],[17.5,31,34.5,40],[37,10,41,32],[10,33,15.5,50],[1,42.5,7,52],[7,45.5,36,52],[36,42.5,44.5,52],[41.5,0,46.5,31],[54,0,58.5,31],[58,0,91,9],[90,0,100,14],[93,14,100,52],[61.5,8,93.5,30],[58.5,19,62.5,30],[62,26.5,75.5,33.5],[64,37,72.5,41.8],[73.5,38.5,78,41.8],[80.5,32.5,94,38],[56,42.5,64,52],[64,45.5,94,52],[0,52,8.5,72],[0,72,4,96],[10,55,15.5,70.5],[22.5,56,41.5,76.5],[7,71.5,21.5,89],[5.5,87,15.5,98.5],[15.5,91,36,98.5],[36,87,44.5,98.5],[41.5,52,44.5,73],[56,52,58.5,73],[58.5,55,82.5,70],[81.5,55,93.5,76],[90.5,54,100,96],[61,76.5,68,84.5],[68.5,81.5,71,89],[75,75,81.5,82],[86,75,92.5,82],[76,83,83,89.5],[86.5,83,93,89.5],[56,87,64,98.5],[64,91,85.5,98.5],[85.5,87,95.5,98.5]],"museum":[[0,0,47.5,9.5],[54.5,0,100,9.5],[0,0,6.5,55],[6,18,12,36],[12.5,13,37.5,31.5],[14.8,31,22.2,42.2],[26.8,31,33.8,42.2],[27.3,43,37.5,53.2],[41.2,0,42.3,42.5],[42.3,7,46.5,25],[55,7,58.4,35],[58.4,0,59.6,42.5],[61.5,27.5,68.8,40],[73.2,27.5,81.2,40],[84,24,90,37],[90,0,100,55],[58.8,44,62.5,55.3],[46.3,55.5,54.4,64.8],[6,55,36.5,79],[36.3,58.5,41.2,66.3],[40.6,76,41.5,92],[0,55,10,92],[33.5,74.5,36.7,82],[63.2,55,89,77.3],[58.6,58.5,63.2,66.3],[58.5,76,59.4,92],[66,76,77.5,90],[84.3,73.5,92.5,84.5],[83,80.5,87.5,87.5],[92.5,55,100,92],[0,91.5,100,100]],"5f":[[0,0,14,24],[14,8,38,21],[0,24,9,43],[12,19,17,34],[34,19,38,31.5],[21,25,30,32],[14.5,35,23.5,42],[27.5,35,35.5,42],[12,35,14.5,42],[39,23,42.5,31.5],[36,36,38.5,42],[0,43,39.5,47],[38.5,40.5,43.5,45.5],[38,0,47,20],[53.5,0,68,22],[56,21,60.5,43.5],[56,43.5,59.5,49.5],[72,0,94,22],[89,20,100,44],[69.5,28.5,85,34],[0,44,12,74],[0,71,8,97],[11,47,33,63],[32.5,52,40,65],[14,65.5,31.5,73.5],[8,82,16,97],[16,87,32,97],[32,82,43.5,97],[64.5,46,100,56],[63.7,55.5,65.4,63.5],[65.4,55.5,70.6,61.8],[68.8,58,70.6,65.8],[70.5,61,88.5,67],[70.5,67,72.5,74],[86.5,67,88.5,74],[65,69,70,78.5],[69.5,76,71.5,82.5],[74.5,74,85,83.5],[86,76,90.5,84],[89,55,100,88],[57.5,83,63.5,97],[63.5,88,88,97],[88,82,100,97]]});
  const petOnlyObstacles=Object.freeze({'1f':[[34,58,66,96]]});// pets never settle in the entrance vestibule
  const detourCache=new Map();
  function detourLeg(floor,a,b){
    const rects=floorObstacles[floor];if(!rects||!a||!b)return [a,b];
    const key=floor+'|'+a.join(',')+'|'+b.join(',');if(detourCache.has(key))return detourCache.get(key);
    const hit=(x,y)=>rects.some(r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]);
    let nearR=4;const near=(x,y,p)=>Math.hypot(x-p[0],(y-p[1])*.5628)<nearR;
    const clear=(p,q)=>{const n=Math.ceil(Math.hypot(q[0]-p[0],(q[1]-p[1])*.5628)/.4)+1;for(let i=1;i<n;i++){const t=i/n,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t;if(hit(x,y)&&!near(x,y,a)&&!near(x,y,b))return false}return true};
    let result=[a,b];
    for(const r of [4,8]){nearR=r;if(clear(a,b)){result=[a,b];break}
      const W=100,H=100,id=(x,y)=>y*W+x,cx=p=>Math.max(0,Math.min(W-1,Math.round(p[0]))),cy=p=>Math.max(0,Math.min(H-1,Math.round(p[1])));
      const sx=cx(a),sy=cy(a),gx=cx(b),gy=cy(b),blocked=(x,y)=>hit(x,y)&&!near(x,y,a)&&!near(x,y,b);
      const g=new Float64Array(W*H).fill(Infinity),from=new Int32Array(W*H).fill(-1),open=[[0,sx,sy]];g[id(sx,sy)]=0;
      const hcost=(x,y)=>Math.hypot((x-gx)*16.72,(y-gy)*9.41);let found=false;
      while(open.length){
        let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;
        const [,x,y]=open[bi];open[bi]=open[open.length-1];open.pop();
        if(x===gx&&y===gy){found=true;break}
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H||blocked(nx,ny))continue;
          if(dx&&dy&&(blocked(x+dx,y)||blocked(x,y+dy)))continue;
          const ng=g[id(x,y)]+Math.hypot(dx*16.72,dy*9.41);
          if(ng<g[id(nx,ny)]){g[id(nx,ny)]=ng;from[id(nx,ny)]=id(x,y);open.push([ng+hcost(nx,ny),nx,ny])}
        }
      }
      if(found){
        const cells=[];for(let c=id(gx,gy);c>=0;c=from[c])cells.push([c%W,Math.floor(c/W)]);cells.reverse();
        const pts=[a,...cells.slice(1,-1),b],out=[a];let i=0;
        while(i<pts.length-1){let j=pts.length-1;while(j>i+1&&!clear(pts[i],pts[j]))j--;out.push(pts[j]);i=j}
        result=out;break
      }
    }
    if(detourCache.size>4000)detourCache.clear();
    detourCache.set(key,result);return result;
  }
  function detourRun(floor,waypoints){const out=[waypoints[0]];for(let i=1;i<waypoints.length;i++)out.push(...detourLeg(floor,waypoints[i-1],waypoints[i]).slice(1));return out}
  function compileCurve(waypoints,w=art?.width||1672,h=art?.height||941){
    const pts=[];
    for(const p of waypoints){
      const prev=pts.at(-1);
      if(!prev||Math.hypot((p[0]-prev[0])*w/100,(p[1]-prev[1])*h/100)>=.01)pts.push(p);
    }
    if(pts.length<2)return {segs:[],totalLen:0,last:pts[0]||[0,0]};
    const px=p=>[p[0]*w/100,p[1]*h/100],segs=[];
    let cursor=pts[0],total=0;
    const addLine=(a,b)=>{
      const len=Math.hypot((b[0]-a[0])*w/100,(b[1]-a[1])*h/100);
      if(len<.001)return;
      segs.push({kind:'line',a,b,len,cumStart:total,cumEnd:total+len});total+=len;
    };
    const addQuad=(a,c,b)=>{
      let len=0,prev=px(a);
      for(let k=1;k<=4;k++){
        const u=k/4,m=1-u,qx=m*m*a[0]+2*m*u*c[0]+u*u*b[0],qy=m*m*a[1]+2*m*u*c[1]+u*u*b[1],cur=[qx*w/100,qy*h/100];
        len+=Math.hypot(cur[0]-prev[0],cur[1]-prev[1]);prev=cur;
      }
      if(len<.001)return;
      segs.push({kind:'quad',a,c,b,len,cumStart:total,cumEnd:total+len});total+=len;
    };
    for(let i=1;i<pts.length-1;i++){
      const p0=px(pts[i-1]),p1=px(pts[i]),p2=px(pts[i+1]);
      const l1=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),l2=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
      const dot=l1>0&&l2>0?((p1[0]-p0[0])*(p2[0]-p1[0])+(p1[1]-p0[1])*(p2[1]-p1[1]))/(l1*l2):1;
      const trim=dot<.985?Math.min(14,l1*.3,l2*.3):0;
      if(trim>=1){
        const a=[pts[i][0]-(p1[0]-p0[0])/l1*trim/w*100,pts[i][1]-(p1[1]-p0[1])/l1*trim/h*100];
        const b=[pts[i][0]+(p2[0]-p1[0])/l2*trim/w*100,pts[i][1]+(p2[1]-p1[1])/l2*trim/h*100];
        addLine(cursor,a);addQuad(a,pts[i],b);cursor=b;
      }else{
        addLine(cursor,pts[i]);cursor=pts[i];
      }
    }
    addLine(cursor,pts.at(-1));
    return {segs,totalLen:total,last:pts.at(-1)};
  }
  function sampleCurve(curve,dist){
    if(!curve.segs.length)return {position:curve.last,dx:0};
    const d=Math.max(0,Math.min(curve.totalLen,dist));
    let seg=curve.segs.at(-1);
    for(const s of curve.segs)if(d<=s.cumEnd){seg=s;break}
    const u=seg.len>0?Math.max(0,Math.min(1,(d-seg.cumStart)/seg.len)):1;
    if(seg.kind==='line')return {position:[seg.a[0]+(seg.b[0]-seg.a[0])*u,seg.a[1]+(seg.b[1]-seg.a[1])*u],dx:seg.b[0]-seg.a[0]};
    const m=1-u;
    return {
      position:[m*m*seg.a[0]+2*m*u*seg.c[0]+u*u*seg.b[0],m*m*seg.a[1]+2*m*u*seg.c[1]+u*u*seg.b[1]],
      dx:2*m*(seg.c[0]-seg.a[0])+2*u*(seg.b[0]-seg.c[0])
    };
  }
  function buildWalkRuns(legs){
    const runs=[],w=art?.width||1672,h=art?.height||941;let cur=null;
    for(const leg of legs){
      const a=anchors.get(leg.from),b=anchors.get(leg.to);
      if(a.floor!==b.floor){cur=null;continue}
      if(!cur||Math.abs(leg.start-cur.end)>1e-6||cur.floor!==a.floor){
        cur={floor:a.floor,start:leg.start,end:leg.end,waypoints:[visualPoint(a),visualPoint(b)]};
        runs.push(cur);
      }else{cur.end=leg.end;cur.waypoints.push(visualPoint(b))}
    }
    for(const run of runs){run.duration=run.end-run.start;run.curve=compileCurve(detourRun(run.floor,run.waypoints),w,h)}
    return runs;
  }
  // Extra walking links inside one room or the corridor. Each was checked around furniture and the marked walls; rooms are still entered through their doors.
  const aisleLinks=Object.freeze(["door_kids_pet_lounge|lounge_parent_chair","elevator_1f|hall_convenience","elevator_1f|hall_consult","elevator_1f|hall_lobby","elevator_1f|hall_cafe","hall_convenience|hall_lobby","hall_convenience|hall_cafe","hall_consult|hall_lobby","hall_consult|hall_cafe","door_lobby|approach_reception","hall_lobby|hall_cafe","door_cafe|approach_coffee_pickup","approach_ilbo_board|approach_parcel_box","hall_1f|door_lobby","elevator_1f|door_convenience","elevator_1f|door_lobby","hall_convenience|door_lobby","hall_consult|door_lobby","hall_consult|door_cafe","hall_lobby|door_convenience","hall_lobby|door_cafe","hall_cafe|door_consult","hall_cafe|door_lobby","junction_consult|approach_parcel_box","hall_cafe|approach_parcel_box","elevator_2f|hall_finance","elevator_2f|hall_life","elevator_2f|hall_pantry","door_finance|approach_desk_jieun","door_finance|approach_desk_haru","door_finance|approach_desk_sua","door_finance|approach_desk_taeo","door_finance|approach_desk_daon","hall_finance|hall_life","hall_finance|hall_pantry","hall_finance|hall_team_meeting","door_life|approach_desk_yoonseul","hall_life|hall_pantry","hall_life|hall_team_meeting","door_pantry|approach_pantry_2f","approach_desk_haru|approach_desk_sua","approach_desk_haru|approach_desk_daon","approach_desk_naeun|approach_desk_hina","approach_desk_hina|approach_desk_minji","approach_desk_minji|approach_desk_sooyeon","approach_desk_taeo|approach_desk_daon","hall_2f|door_finance","hall_2f|door_life","hall_2f|door_pantry","elevator_2f|door_finance","elevator_2f|door_pantry","hall_finance|door_life","hall_finance|door_pantry","hall_finance|door_team_meeting","hall_life|door_finance","hall_life|door_team_meeting","hall_pantry|door_finance","hall_pantry|door_life","hall_team_meeting|door_finance","hall_team_meeting|door_life","elevator_3f|hall_platform","elevator_3f|hall_server","elevator_3f|hall_standup","elevator_3f|hall_release","door_platform|approach_desk_dohyun","door_platform|approach_desk_serin","door_platform|approach_desk_yuri","door_platform|approach_desk_arin","hall_platform|hall_standup","hall_platform|hall_release","door_server|approach_server_room","hall_server|hall_standup","hall_standup|hall_release","approach_desk_dohyun|approach_desk_serin","approach_desk_yuri|approach_desk_arin","hall_3f|door_platform","hall_3f|door_standup","hall_3f|door_release","elevator_3f|door_standup","hall_platform|door_standup","hall_platform|door_release","hall_server|door_platform","hall_server|door_standup","hall_standup|door_platform","hall_standup|door_release","hall_release|door_platform","hall_release|door_standup","elevator_4f|hall_ceo","elevator_4f|hall_secretariat","elevator_4f|hall_hani_office","elevator_4f|hall_exec","elevator_4f|hall_exec_lounge","door_ceo|approach_ceo_desk","hall_ceo|hall_secretariat","hall_ceo|hall_hani_office","hall_ceo|hall_exec","hall_ceo|hall_exec_lounge","door_secretariat|approach_desk_yuna","door_secretariat|approach_desk_yuna_east","hall_secretariat|hall_hani_office","hall_secretariat|hall_exec","hall_secretariat|hall_exec_lounge","door_hani_office|approach_desk_hani","door_hani_office|approach_desk_ieum","hall_hani_office|hall_exec","hall_hani_office|hall_exec_lounge","hall_exec|hall_exec_lounge","approach_desk_yuna|approach_desk_hyejin","approach_desk_yuna|approach_desk_yuna_east","approach_desk_hyejin|approach_secretary_desk","hall_4f|door_secretariat","hall_4f|door_hani_office","hall_4f|door_exec","hall_4f|door_exec_lounge","elevator_4f|door_hani_office","hall_ceo|door_hani_office","hall_ceo|door_exec","hall_ceo|door_exec_lounge","hall_secretariat|door_hani_office","hall_secretariat|door_exec","hall_secretariat|door_exec_lounge","hall_hani_office|door_secretariat","hall_hani_office|door_exec","hall_hani_office|door_exec_lounge","hall_exec|door_secretariat","hall_exec|door_hani_office","hall_exec|door_exec_lounge","hall_exec_lounge|door_secretariat","hall_exec_lounge|door_hani_office","hall_exec_lounge|door_exec","elevator_creative|corridor_creative_top","elevator_creative|corridor_creative_bottom","hall_creative|corridor_creative_bottom","elevator_creative|door_studio","elevator_creative|door_library_cinema","elevator_creative|door_fitness","elevator_creative|door_kids_pet_lounge","hall_creative|door_studio","hall_creative|door_library_cinema","hall_creative|door_fitness","hall_creative|door_kids_pet_lounge","corridor_creative_top|door_fitness","corridor_creative_top|door_kids_pet_lounge","corridor_creative_bottom|door_studio","corridor_creative_bottom|door_library_cinema","elevator_5f|hall_garden","elevator_5f|hall_terrace","elevator_5f|hall_event_roof","elevator_5f|hall_quiet_roof","door_garden|approach_rooftop_garden","hall_garden|hall_terrace","hall_garden|hall_event_roof","hall_garden|hall_quiet_roof","hall_terrace|hall_event_roof","hall_terrace|hall_quiet_roof","door_event_roof|approach_rooftop_event","hall_event_roof|hall_quiet_roof","hall_5f|door_garden","hall_5f|door_event_roof","hall_5f|door_quiet_roof","elevator_5f|door_garden","elevator_5f|door_event_roof","elevator_5f|door_quiet_roof","hall_garden|door_event_roof","hall_garden|door_quiet_roof","hall_terrace|door_garden","hall_terrace|door_event_roof","hall_terrace|door_quiet_roof","hall_event_roof|door_garden","hall_event_roof|door_quiet_roof","hall_quiet_roof|door_garden","hall_quiet_roof|door_event_roof"]);
  // These two ran through the consult booth glass; the new links go around it.
  const closedLinks=new Set(["junction_lobby|approach_ilbo_board","junction_lobby|approach_parcel_box"]);
  const walkEdges=[...(canon?.edges||[]).filter(e=>!Object.keys(hubPoints).length||!closedLinks.has(e.from+"|"+e.to)&&!closedLinks.has(e.to+"|"+e.from)),...(Object.keys(hubPoints).length?aisleLinks.map(x=>x.split("|")).filter(([from,to])=>anchors.has(from)&&anchors.has(to)).map(([from,to])=>({from,to,bidirectional:true,kind:"walk"})):[])];
  // Dijkstra over those edges. Intermediate chairs and stairs are forbidden.
  const routeTrees=new Map(),adjacent=new Map();
  for(const e of walkEdges){if(e.kind==='stairs')continue;
    if(!adjacent.has(e.from))adjacent.set(e.from,[]);adjacent.get(e.from).push(e.to);
    if(e.bidirectional){if(!adjacent.has(e.to))adjacent.set(e.to,[]);adjacent.get(e.to).push(e.from)}
  }
  // Measured as drawn, so a short-looking link in the plan cannot win over a truly short walk.
  function screenDistance(a,b){const p=visualPoint(a),q=visualPoint(b);return Math.max(1,Math.hypot((p[0]-q[0])*(art?.width||1672)/100,(p[1]-q[1])*(art?.height||941)/100))}
  // Edge geometry is immutable; reuse the identical weight in every source tree.
  const weightedAdjacent=new Map([...adjacent].map(([from,next])=>{const a=anchors.get(from);return [from,next.filter(id=>anchors.has(id)).map(id=>{const b=anchors.get(id);return {id,weight:a.floor===b.floor?Object.keys(hubPoints).length?screenDistance(a,b):Math.hypot(a.x-b.x,a.y-b.y):180}})]}));
  const routeNodes=[...anchors.values()],routeIds=new Map(routeNodes.map((a,i)=>[a.id,i]));
  const routeEdges=routeNodes.map(a=>(weightedAdjacent.get(a.id)||[]).map(e=>({id:routeIds.get(e.id),weight:e.weight})));
  // Equal-distance nodes keep the original Set's insertion order, including
  // distance decreases. Stale heap entries never change Dijkstra tie breaking.
  const routeBefore=(a,b)=>a.cost<b.cost||a.cost===b.cost&&a.order<b.order;
  function routePush(heap,value){let i=heap.length;heap.push(value);while(i){const p=(i-1)>>>1;if(!routeBefore(value,heap[p]))break;heap[i]=heap[p];i=p}heap[i]=value}
  function routePop(heap){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&routeBefore(heap[c+1],heap[c]))c++;if(!routeBefore(heap[c],last))break;heap[i]=heap[c];i=c}heap[i]=last}return first}
  function route(from,to){
    if(!canon||!anchors.has(from)||!anchors.has(to))return [];
    const source=routeIds.get(from),destination=routeIds.get(to);
    if(!routeTrees.has(from)){
      const distance=new Float64Array(routeNodes.length).fill(Infinity),previous=new Int32Array(routeNodes.length).fill(-1),open=new Int32Array(routeNodes.length).fill(-1),heap=[{id:source,cost:0,order:0}];let sequence=1;
      distance[source]=0;open[source]=0;
      while(heap.length){const entry=routePop(heap),current=entry.id;if(open[current]!==entry.order||distance[current]!==entry.cost)continue;
        open[current]=-1;const a=routeNodes[current];if(current!==source&&a.rendererSeat)continue;
        for(const {id:next,weight} of routeEdges[current]){
          const cost=distance[current]+weight;
          if(cost<distance[next]){distance[next]=cost;previous[next]=current;if(open[next]===-1)open[next]=sequence++;routePush(heap,{id:next,cost,order:open[next]})}
        }
      }
      routeTrees.set(from,{distance,previous});
    }
    const {distance,previous}=routeTrees.get(from);
    if(distance[destination]===Infinity)return [];const path=[destination];while(path[0]!==source)path.unshift(previous[path[0]]);return path.map(id=>routeNodes[id]);
  }
  for(const rects of Object.values(deskSurfaces)){for(const rect of rects)Object.freeze(rect);Object.freeze(rects)}
  function homeSeat(id){return Object.values(seatMaps).flat().find(s=>s.owner===id&&s.owner!=="chairman")}
  function assignSeats(floor,entries){
    const used=new Set(),result=new Map();
    // Reserve present residents' home chairs before visitors choose a free chair.
    for(const p of entries){const seat=homeSeat(p.id);if(p.activity==="work"&&seatMaps[floor].includes(seat)){result.set(p.id,seat);used.add(seat.id)}}
    for(const p of entries){if(result.has(p.id))continue;const zone=p.activity==="rest"?"lounge":p.activity==="meeting"?"meeting":homeSeat(p.id)?.zone;
      const seat=canon&&p.id==='mir'&&p.activity==='meeting'?seatMaps[floor].find(s=>s.anchor==='mir_meeting_pos'):seatMaps[floor].find(s=>s.zone===zone&&s.owner!=="chairman"&&!used.has(s.id)&&(!canon||s.anchor!=='mir_meeting_pos'&&(!s.owner||s.owner===p.id)));
      if(seat){result.set(p.id,seat);used.add(seat.id)}
    }
    return entries.map(p=>({...p,seat:result.get(p.id)}));
  }
  const roleActions=Object.freeze({
    hani:["안건 검토 중","팀 일정 정리 중"],jieun:["보고서 작성 중","예산 검산 중"],
    haru:["구매 자료 비교 중","소비 보고서 작성 중"],naeun:["건강 기록 정리 중","루틴 검토 중"],
    hina:["학습 자료 검토 중","최종 검수 중"],minji:["기사 작성 중","콘텐츠 자료 정리 중"],
    sooyeon:["여행 자료 조사 중","경기 일정 확인 중"],seoyun:["설계 검토 중","코드 리뷰 중"],
    dohyun:["구현과 테스트 중","코드 리뷰 중"],serin:["자동화 점검 중","분석 자료 정리 중"],
    yuri:["회귀 검증 중","변경 범위 리뷰 중"],arin:["화면 사용성 검토 중","접근성 점검 중"],
    gaeun:["일정 정리 중","회의 자료 준비 중"],mir:["맥락 연결 중","자료 탐색 중"],
    yuna:["방문 일정 확인 중","안내 자료 정리 중"],sua:["고객 제안 검토 중","보고서 작성 중"],
    taeo:["고객 제안 검토 중","솔루션 자료 정리 중"]
  });
  const zoneActions=Object.freeze({
    desk:Object.freeze(["보고서 작성 중","자료 정리 중"]),
    lounge:Object.freeze(["커피 한 잔","잠깐 수다","잠시 쉬는 중"]),
    meeting:Object.freeze(["회의 중","회의 자료 함께 보는 중","의견 나누는 중"]),
    reception:Object.freeze(["방문객 안내 중","방문 일정 확인 중"]),
    server:Object.freeze(["서버 상태 확인 중","자동화 상태 점검 중"])
  });
  function actionPool(id,zone){
    const role=roleActions[id]||zoneActions.desk;
    if(zone==="desk")return [...role,...zoneActions.desk];
    if(zone==="meeting")return [...zoneActions.meeting,role[0].replace(/ 중$/,"")+" 안건 회의 중"];
    if(zone==="reception")return [...zoneActions.reception,...(id==="yuna"?["안내 요청 확인 중"]:["고객 방문 준비 중"])];
    return zoneActions[zone]||[];
  }
  function bubble(id,seat,slot){const pool=actionPool(id,seat.zone),icon={desk:"💻",lounge:"☕",meeting:"📑",reception:"👋",server:"🖥"};
    return icon[seat.zone]+" "+pool[hash(id+":"+slot)%pool.length];
  }

  function hash(value){let n=0;for(const ch of value)n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;return n}
  function withJosa(word,pair){
    const text=String(word??'');if(!text)return '';
    const code=text.charCodeAt(text.length-1);
    if(code>=0xAC00&&code<=0xD7A3)return text+pair[(code-0xAC00)%28!==0?0:1];
    return text+pair[1];
  }
  // Keep every resident's physical desk visible when a floor grows beyond six.
  function projection(entries,capacity=6){const ordered=[...entries].sort((a,b)=>Number(b.activity!=="work")-Number(a.activity!=="work"));return {visible:ordered.slice(0,capacity),overflow:Math.max(0,entries.length-capacity)}}
  // One canonical scheduler. Daily plans are projections, never queues to replay.
  // All mutable state is disposable memory; no life records or data triggers enter here.
  // Approved staff dialogue is embedded beside existing dialogue data.
  const staffChatLines=Object.freeze([
    {"id":"chat-hyejin-001","a":"혜진","b":"가은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"가은님, 8시 40분 출근!"},{"speaker":"b","text":"수첩 벌써 펼치셨네요."},{"speaker":"a","text":"오늘 챙길 일부터 보죠!"}]},
    {"id":"chat-hyejin-002","a":"혜진","b":"가은","place":"desk","time":"day","lines":[{"speaker":"a","text":"이 개인 건, 공식 될까요?"},{"speaker":"b","text":"네, 공식 일정으로 넘겨요."},{"speaker":"a","text":"메모 묶어 바로 드릴게요!"}]},
    {"id":"chat-hyejin-003","a":"가은","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"회의 중 개인 용무예요."},{"speaker":"b","text":"아, 제가 바로 받아둘게요!"},{"speaker":"a","text":"일정 정돈에 집중할게요."}]},
    {"id":"chat-hyejin-004","a":"가은","b":"혜진","place":"desk","time":"all","lines":[{"speaker":"a","text":"회장님 손님 다과 챙겼나요?"},{"speaker":"b","text":"아, 그것도 챙겨뒀어요!"},{"speaker":"a","text":"역시 호흡이 딱 맞네요."}]},
    {"id":"chat-hyejin-005","a":"혜진","b":"가은","place":"lounge","time":"day","lines":[{"speaker":"a","text":"가은님, 차 한 잔 해요!"},{"speaker":"b","text":"좋아요. 잠깐 숨 돌려요."},{"speaker":"a","text":"유나님도 같이 부를까요?"}]},
    {"id":"chat-hyejin-006","a":"가은","b":"혜진","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"혜진 비서님, 차 드세요."},{"speaker":"b","text":"가은님 덕에 덜 헤맸어요!"},{"speaker":"a","text":"우리 콤비니까 당연하죠."}]},
    {"id":"chat-hyejin-007","a":"가은","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"회장님 출국 준비 됐나요?"},{"speaker":"b","text":"여권 사본까지 챙겨뒀어요!"},{"speaker":"a","text":"이동 시간 15분 더 보죠."}]},
    {"id":"chat-hyejin-008","a":"가은","b":"혜진","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"또 쉬는 걸 잊으셨죠?"},{"speaker":"b","text":"앗, 하나만 더 적으려다…"},{"speaker":"a","text":"수첩 덮고 10분만 쉬세요."}]},
    {"id":"chat-hyejin-009","a":"가은","b":"혜진","place":"desk","time":"all","lines":[{"speaker":"a","text":"회장님이 편해 보이시죠?"},{"speaker":"b","text":"가은님 정돈 덕분이에요!"},{"speaker":"a","text":"실행을 잘 해주셔서 그래요."}]},
    {"id":"chat-hyejin-010","a":"혜진","b":"가은","place":"pantry","time":"morning","lines":[{"speaker":"a","text":"(소곤) 다과 미리 골랐어요"},{"speaker":"b","text":"(소곤) 오후 시간 비울게요"},{"speaker":"a","text":"네! 그때 딱 올려드릴게요."}]},
    {"id":"chat-hyejin-011","a":"혜진","b":"가은","place":"cafe","time":"day","lines":[{"speaker":"a","text":"가은님, 차 맛 궁금하시죠?"},{"speaker":"b","text":"혹시 미리 맛보셨어요?"},{"speaker":"a","text":"아, 그것도 챙겨뒀어요!"}]},
    {"id":"chat-hyejin-012","a":"가은","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"용무가 너무 많지 않아요?"},{"speaker":"b","text":"미리 해두면 안심이 돼서요."},{"speaker":"a","text":"급한 세 건만 먼저 남기죠."},{"speaker":"b","text":"네! 나머진 내일 챙길게요."}]},
    {"id":"chat-hyejin-013","a":"혜진","b":"가은","place":"desk","time":"all","lines":[{"speaker":"a","text":"이건 부서 조율 건인가요?"},{"speaker":"b","text":"네, 제가 팀에 전달할게요."},{"speaker":"a","text":"전 개인 준비물 챙겨둘게요!"}]},
    {"id":"chat-hyejin-014","a":"혜진","b":"가은","place":"desk","time":"evening","lines":[{"speaker":"a","text":"개인 용무 다 마쳤어요!"},{"speaker":"b","text":"고생했어요. 일정표 닫았죠."},{"speaker":"a","text":"내일 8시 40분에 봬요!"}]},
    {"id":"chat-hyejin-015","a":"하니","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"회장님 방금 말씀한 건요…"},{"speaker":"b","text":"아, 그것도 챙겨뒀어요!"},{"speaker":"a","text":"벌써?! 범위부터 확인하자♡"}]},
    {"id":"chat-hyejin-016","a":"하니","b":"혜진","place":"lounge","time":"day","lines":[{"speaker":"a","text":"이 아이디어는 아직 보류야."},{"speaker":"b","text":"참고 자료만 살짝 찾았어요!"},{"speaker":"a","text":"기민해서 오히려 긴장되네♡"}]},
    {"id":"chat-hyejin-017","a":"하니","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"즉흥 아이디어는 일단 대기!"},{"speaker":"b","text":"수첩 구석에만 적어뒀어요."},{"speaker":"a","text":"범위 확인 전엔 대기하자♡"},{"speaker":"b","text":"네, 전무님 기준 따를게요!"}]},
    {"id":"chat-hyejin-018","a":"혜진","b":"하니","place":"desk","time":"morning","lines":[{"speaker":"a","text":"전무님, 새 메모 보셨어요?"},{"speaker":"b","text":"응. 설마 벌써 움직였어?♡"},{"speaker":"a","text":"실행안 두 개만 적어왔어요!"}]},
    {"id":"chat-hyejin-019","a":"하니","b":"혜진","place":"cafe","time":"all","lines":[{"speaker":"a","text":"오늘 회장님 아이디어 냈지?"},{"speaker":"b","text":"아침에 미리 챙겨드려서요!"},{"speaker":"a","text":"스코프 컨트롤이 위협받네♡"}]},
    {"id":"chat-hyejin-020","a":"혜진","b":"하니","place":"desk","time":"evening","lines":[{"speaker":"a","text":"전무님, 이 건 범위 맞나요?"},{"speaker":"b","text":"어, 이번 단계 범위 안이야♡"},{"speaker":"a","text":"그럼 바로 실행 준비할게요!"}]},
    {"id":"chat-hyejin-021","a":"하니","b":"혜진","place":"lounge","time":"all","lines":[{"speaker":"a","text":"실행 속도가 진짜 빠르네♡"},{"speaker":"b","text":"전무님이 선 그어주신 덕요!"},{"speaker":"a","text":"그래도 범위 확인은 필수야!"}]},
    {"id":"chat-hyejin-022","a":"하니","b":"혜진","place":"desk","time":"evening","lines":[{"speaker":"a","text":"오늘 새 건 더 안 떠올랐지?"},{"speaker":"b","text":"하나만 더 챙겨두려던 참요!"},{"speaker":"a","text":"수첩 덮고 내일 범위 잡자♡"}]},
    {"id":"chat-hyejin-023","a":"유나","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"비서님! 급한 요청 왔어요!"},{"speaker":"b","text":"유나님, 제가 먼저 볼게요!"},{"speaker":"a","text":"혜진 비서님! 살았어요!"}]},
    {"id":"chat-hyejin-024","a":"혜진","b":"유나","place":"desk","time":"day","lines":[{"speaker":"a","text":"유나님, 메모 많아 힘들죠?"},{"speaker":"b","text":"제가요?! 손이 모자라서요…"},{"speaker":"a","text":"개인 실무는 제가 챙길게요!"},{"speaker":"b","text":"우와, 절반이 쑥 줄었어요!"}]},
    {"id":"chat-hyejin-025","a":"유나","b":"혜진","place":"lounge","time":"all","lines":[{"speaker":"a","text":"생활 정보 탐색 어디 보죠?"},{"speaker":"b","text":"아, 그것도 챙겨뒀어요!"},{"speaker":"a","text":"세상에… 저보다 빠르시네요!"}]},
    {"id":"chat-hyejin-026","a":"혜진","b":"유나","place":"desk","time":"day","lines":[{"speaker":"a","text":"급한 건은 두 줄로 요약해요."},{"speaker":"b","text":"핵심만 보니 길이 보이네요!"},{"speaker":"a","text":"담당 연결은 같이 해봐요."}]},
    {"id":"chat-hyejin-027","a":"혜진","b":"유나","place":"cafe","time":"day","lines":[{"speaker":"a","text":"유나님, 차 마시러 가요!"},{"speaker":"b","text":"제가요?! 마침 목말랐어요!"},{"speaker":"a","text":"가은님도 곧 오실 거예요."}]},
    {"id":"chat-hyejin-028","a":"혜진","b":"유나","place":"desk","time":"evening","lines":[{"speaker":"a","text":"유나님, 고생했으니 간식요!"},{"speaker":"b","text":"제 몫까지 챙기셨어요?!"},{"speaker":"a","text":"열심히 뛰었으니 꼭 드세요!"}]},
    {"id":"chat-hyejin-029","a":"유나","b":"혜진","place":"pantry","time":"morning","lines":[{"speaker":"a","text":"비서님 몇 시에 출근하세요?"},{"speaker":"b","text":"8시 40분쯤 수첩 확인해요."},{"speaker":"a","text":"부지런하셔서 본받고 싶어요!"}]},
    {"id":"chat-hyejin-030","a":"유나","b":"혜진","place":"desk","time":"evening","lines":[{"speaker":"a","text":"급한 용무 다 전달했어요!"},{"speaker":"b","text":"확인요! 내일 오전 끝낼게요."},{"speaker":"a","text":"덕분에 정시 퇴근하겠어요!"}]},
    {"id":"chat-hyejin-031","a":"혜진","b":"이음","place":"desk","time":"evening","lines":[{"speaker":"a","text":"이음님, 3건 실행 마쳤어요."},{"speaker":"b","text":"확인요! 완료 기록 남길게요."},{"speaker":"a","text":"깔끔히 닫혀서 든든해요."}]},
    {"id":"chat-hyejin-032","a":"이음","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"비서님, 이거 끝난 거 맞죠?"},{"speaker":"b","text":"네, 회장님 전달 마쳤어요!"},{"speaker":"a","text":"그럼 완료 탭으로 옮길게요."}]},
    {"id":"chat-hyejin-033","a":"혜진","b":"이음","place":"desk","time":"morning","lines":[{"speaker":"a","text":"지난주 용무 기록 어디 있죠?"},{"speaker":"b","text":"4층 색인 2번 폴더예요."},{"speaker":"a","text":"바로 찾았어요! 고마워요."}]},
    {"id":"chat-hyejin-034","a":"이음","b":"혜진","place":"lounge","time":"all","lines":[{"speaker":"a","text":"실행이 빨라 기록도 편해요."},{"speaker":"b","text":"이음님이 잘 묶어주신 덕요!"},{"speaker":"a","text":"우리 호흡이 잘 맞나 봐요."}]},
    {"id":"chat-hyejin-035","a":"혜진","b":"이음","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"이음님, 기록 밀려 힘들죠?"},{"speaker":"b","text":"조금요… 오늘 메모가 많네요."},{"speaker":"a","text":"제 요약본 먼저 드릴게요!"}]},
    {"id":"chat-hyejin-036","a":"미르","b":"혜진","place":"lounge","time":"all","lines":[{"speaker":"a","text":"왜 수첩을 두 색으로 나눠?"},{"speaker":"b","text":"급한 실행과 대기 건 구분요!"},{"speaker":"a","text":"색깔에 순서가 담겨 있구나."}]},
    {"id":"chat-hyejin-037","a":"미르","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"왜 회장님 메모가 멈춰 있지?"},{"speaker":"b","text":"앗, 빠뜨린 확인 건이네요!"},{"speaker":"a","text":"질문에서 단서 찾았네. 헤헤."}]},
    {"id":"chat-hyejin-038","a":"혜진","b":"미르","place":"rooftop","time":"evening","lines":[{"speaker":"a","text":"미르님 질문이 큰 도움 돼요."},{"speaker":"b","text":"난 그냥 궁금해서 물은 거야."},{"speaker":"a","text":"그 물음이 체크리스트가 돼요!"}]},
    {"id":"chat-hyejin-039","a":"미르","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"혜진, 오늘도 움직임이 빨라."},{"speaker":"b","text":"미르님이 봐주시니 기운 나요!"},{"speaker":"a","text":"회장님도 든든해하실 거야."}]},
    {"id":"chat-hyejin-040","a":"나은","b":"혜진","place":"pantry","time":"day","lines":[{"speaker":"a","text":"비서님, 또 쉬는 걸 잊었죠?"},{"speaker":"b","text":"앗, 하나만 더 적고 갈게요!"},{"speaker":"a","text":"그 하나는 밥 먹고 챙겨요!"}]},
    {"id":"chat-hyejin-041","a":"나은","b":"혜진","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"잠깐 햇볕 쬐고 오실래요?"},{"speaker":"b","text":"차장님 챙겨주시니 감사해요!"},{"speaker":"a","text":"쉬어야 오후도 거뜬하죠."}]},
    {"id":"chat-hyejin-042","a":"혜진","b":"나은","place":"pantry","time":"morning","lines":[{"speaker":"a","text":"차장님, 따뜻한 유자차요!"},{"speaker":"b","text":"어머, 비서님 센스가 최고네!"},{"speaker":"a","text":"아침부터 바쁘실 것 같아서요!"}]},
    {"id":"chat-hyejin-043","a":"혜진","b":"서윤","place":"desk","time":"morning","lines":[{"speaker":"a","text":"리드님, 회장님 새 문의예요."},{"speaker":"b","text":"기존 구조 영향부터 볼게요💜"},{"speaker":"a","text":"확인 전에 실행 멈춰둘게요!"}]},
    {"id":"chat-hyejin-044","a":"혜진","b":"서윤","place":"desk","time":"day","lines":[{"speaker":"a","text":"리드님, 설정 지금 되나요?"},{"speaker":"b","text":"단일 경로라 바로 확인돼요💜"},{"speaker":"a","text":"명쾌해서 전달하기 좋아요!"}]},
    {"id":"chat-hyejin-045","a":"서윤","b":"혜진","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"사전 정리를 참 잘하시네요💜"},{"speaker":"b","text":"리드님이 방향 잡아주신 덕요!"},{"speaker":"a","text":"내일 건도 편하게 말씀해요."}]},
    {"id":"chat-hyejin-046","a":"혜진","b":"도연","place":"desk","time":"day","lines":[{"speaker":"a","text":"도연님, 기능 바로 되나요?"},{"speaker":"b","text":"5분 안에 재현해 볼게요☕"},{"speaker":"a","text":"답 나오면 바로 챙겨갈게요!"}]},
    {"id":"chat-hyejin-047","a":"도연","b":"혜진","place":"desk","time":"all","lines":[{"speaker":"a","text":"메모 덕에 금방 재현했어요☕"},{"speaker":"b","text":"다행이에요! 바로 전할게요."},{"speaker":"a","text":"테스트 끝나면 공유할게요."}]},
    {"id":"chat-hyejin-048","a":"혜진","b":"세린","place":"desk","time":"morning","lines":[{"speaker":"a","text":"세린님, 정보 조사 가능해요?"},{"speaker":"b","text":"표로 금방 뽑아드릴게요!📊"},{"speaker":"a","text":"고마워요! 수첩에 적어둘게요."}]},
    {"id":"chat-hyejin-049","a":"세린","b":"혜진","place":"lounge","time":"day","lines":[{"speaker":"a","text":"요약 자료 금방 나왔어요!✨"},{"speaker":"b","text":"벌써요? 저도 마침 찾았어요!"},{"speaker":"a","text":"합치니 두 배 빠르네요!📊"}]},
    {"id":"chat-hyejin-050","a":"세린","b":"혜진","place":"cafe","time":"all","lines":[{"speaker":"a","text":"반복 일 줄이는 게 좋아요!✨"},{"speaker":"b","text":"맞아요! 미리 해두면 편하죠."},{"speaker":"a","text":"세린님이랑 뜻이 잘 맞네요!"}]},
    {"id":"chat-hyejin-051","a":"유리","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"비서님, 예외 1건 남았어요✅"},{"speaker":"b","text":"앗, 제가 놓쳤네요! 볼게요."},{"speaker":"a","text":"꼼꼼히 확인하고 넘겨주세요."}]},
    {"id":"chat-hyejin-052","a":"혜진","b":"유리","place":"desk","time":"evening","lines":[{"speaker":"a","text":"이 자료 지금 바로 보낼까요?"},{"speaker":"b","text":"원본 대조 후 PASS예요✅"},{"speaker":"a","text":"맞아요, 5분만 더 볼게요!"},{"speaker":"b","text":"확인되면 바로 통과 드려요."}]},
    {"id":"chat-hyejin-053","a":"혜진","b":"아린","place":"desk","time":"day","lines":[{"speaker":"a","text":"아린님, 안내 카드 어때요?"},{"speaker":"b","text":"모바일서도 한눈에 보여요✨"},{"speaker":"a","text":"보기 편해져서 다행이에요!"}]},
    {"id":"chat-hyejin-054","a":"혜진","b":"지은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"부장님, 개인 비품 건이에요."},{"speaker":"b","text":"이번 달 예산 안이면 돼요."},{"speaker":"a","text":"감사해요! 바로 준비할게요."}]},
    {"id":"chat-hyejin-055","a":"지은","b":"혜진","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"어제 결제 영수증 챙겼나요?"},{"speaker":"b","text":"아, 그것도 챙겨뒀어요!"},{"speaker":"a","text":"역시 빈틈이 없어 든든하네요."}]},
    {"id":"chat-hyejin-056","a":"혜진","b":"하루","place":"desk","time":"day","lines":[{"speaker":"a","text":"대리님, 이 소모품 어때요?"},{"speaker":"b","text":"자주 쓸 거라 가성비 좋아요."},{"speaker":"a","text":"딱이에요! 바로 챙겨둘게요."}]},
    {"id":"chat-hyejin-057","a":"하루","b":"혜진","place":"cafe","time":"all","lines":[{"speaker":"a","text":"회장님 쓰시기 딱 좋겠네요."},{"speaker":"b","text":"대리님이 잘 골라주신 덕요!"},{"speaker":"a","text":"필요하면 또 같이 골라봐요."}]},
    {"id":"chat-hyejin-058","a":"하루","b":"혜진","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"비서님, 간식 두고 갈게요."},{"speaker":"b","text":"고마워요! 마침 출출했어요."},{"speaker":"a","text":"무설탕이라 가벼울 거예요."}]},
    {"id":"chat-hyejin-059","a":"다온","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"비서님… 안 겹치죠?😅"},{"speaker":"b","text":"걱정 마세요, 다 확인했어요!"},{"speaker":"a","text":"휴… 확인 감사해요!😅"}]},
    {"id":"chat-hyejin-060","a":"혜진","b":"히나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"과장님, 학습 참고서 왔어요!"},{"speaker":"b","text":"찾던 거예용! 고마워용🐰"},{"speaker":"a","text":"수업에 도움 되길 바라요!"}]},
    {"id":"chat-hyejin-061","a":"민지","b":"혜진","place":"lounge","time":"all","lines":[{"speaker":"a","text":"수첩 꺼내는 폼이 프로예요!"},{"speaker":"b","text":"민지님도 카메라 늘 드시죠?"},{"speaker":"a","text":"좋은 순간 놓치기 싫어서요."}]},
    {"id":"chat-hyejin-062","a":"혜진","b":"수연","place":"desk","time":"morning","lines":[{"speaker":"a","text":"수연님, 외출 동선 확인해요!"},{"speaker":"b","text":"출발 루트랑 주차 다 짰어요!"},{"speaker":"a","text":"도착 후 대기 장소 챙길게요!"}]},
    {"id":"chat-hyejin-063","a":"수연","b":"혜진","place":"rooftop","time":"day","lines":[{"speaker":"a","text":"비서님, 점심 후 걸을래요?"},{"speaker":"b","text":"좋아요! 바람 쐬면 개운하죠."},{"speaker":"a","text":"10분만 딱 걷고 내려가요!"}]},
    {"id":"chat-hyejin-064","a":"혜진","b":"윤슬","place":"desk","time":"day","lines":[{"speaker":"a","text":"윤슬님, 이 책 목록 맞나요?"},{"speaker":"b","text":"네! 목차까지 묶어뒀어요📚"},{"speaker":"a","text":"정말 빨라요! 바로 올릴게요."}]},
    {"id":"chat-hyejin-065","a":"혜진","b":"수아","place":"desk","time":"day","lines":[{"speaker":"a","text":"과장님, 개인 건이 커졌어요."},{"speaker":"b","text":"외부 계약이면 제 쪽이죠ㅎㅎ"},{"speaker":"a","text":"담당·기한 표로 넘길게요!"}]},
    {"id":"chat-hyejin-066","a":"수아","b":"혜진","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"아까 건 메일 마쳤어요ㅎㅎ"},{"speaker":"b","text":"역시 빠르세요! 감사해요."},{"speaker":"a","text":"오늘도 호흡 좋았어요ㅎㅎ"}]},
    {"id":"chat-hyejin-067","a":"채원","b":"혜진","place":"desk","time":"all","lines":[{"speaker":"a","text":"비서님, 고객사 메모 왔어요."},{"speaker":"b","text":"가은님께 바로 넘길게요!"},{"speaker":"a","text":"요구사항 3줄도 붙였어요."}]},
    {"id":"chat-hyejin-068","a":"혜진","b":"이슬","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"이슬님, 유자차 두 잔요!"},{"speaker":"b","text":"가은 비서님 몫도 같이시죠?"},{"speaker":"a","text":"아, 그것도 기억해주셨네요!"}]},
    {"id":"chat-hyejin-069","a":"이슬","b":"혜진","place":"cafe","time":"day","lines":[{"speaker":"a","text":"비서님, 갓 구운 쿠키예요."},{"speaker":"b","text":"고마워요! 4층에 나눠줄게요."},{"speaker":"a","text":"달콤한 오후 시간 되세요!"}]},
    {"id":"chat-hyejin-first-1","a":"가은","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"혜진 비서님, 환영합니다."},{"speaker":"b","text":"가은님! 잘 부탁드립니다!"},{"speaker":"a","text":"비서실 책상부터 안내할게요."},{"speaker":"b","text":"수첩 꺼내 바로 적어둘게요!"}]},
    {"id":"chat-hyejin-first-2","a":"하니","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"혜진 비서님, 입사 축하해요♡"},{"speaker":"b","text":"감사합니다! 잘 부탁드려요."},{"speaker":"a","text":"신입 교육은 범위 조절부터야!"}]},
    {"id":"chat-hyejin-first-3","a":"유나","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"드디어 비서실 충원이에요!"},{"speaker":"b","text":"유나님, 잘 부탁드려요!"},{"speaker":"a","text":"네! 비서실 4층 화이팅해요!"}]},
    {"id":"chat-hyejin-first-4","a":"이음","b":"혜진","place":"desk","time":"day","lines":[{"speaker":"a","text":"비서님, 기록 폴더 위치예요."},{"speaker":"b","text":"오, 색인이 정말 깔끔하네요!"},{"speaker":"a","text":"실행 마치면 여기로 주세요."}]},
    {"id":"chat-hyejin-first-5","a":"나은","b":"혜진","place":"lounge","time":"day","lines":[{"speaker":"a","text":"첫 출근 기념으로 차 마셔요!"},{"speaker":"b","text":"차장님, 챙겨주셔서 감사해요!"},{"speaker":"a","text":"무리 말고 천천히 익히세요."}]},
    {"id":"chat-hyejin-bday-1","a":"가은","b":"혜진","place":"desk","time":"morning","lines":[{"speaker":"a","text":"혜진 비서님, 생일 축하해요!"},{"speaker":"b","text":"가은님! 기억해 주셨군요!"},{"speaker":"a","text":"오늘은 조금 천천히 챙기세요."}]},
    {"id":"chat-hyejin-bday-2","a":"유나","b":"혜진","place":"pantry","time":"day","lines":[{"speaker":"a","text":"비서님! 생일 축하 케이크요!"},{"speaker":"b","text":"와, 언제 몰래 준비하셨어요?"},{"speaker":"a","text":"가은님과 아침에 숨겨뒀어요!"}]},
    {"id":"chat-hyejin-bday-3","a":"하니","b":"혜진","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"생일 축하해요! 쉴 거죠?♡"},{"speaker":"b","text":"내일 메모만 살짝 적어두고요!"},{"speaker":"a","text":"생일엔 수첩 닫기가 규칙야♡"}]},
    {"id":"chat-ieum-hani","a":"이음","b":"하니","place":"desk","time":"day","lines":[{"speaker":"a","text":"하니 전무님, 이거… 끝난 거 맞죠?"},{"speaker":"b","text":"완료 근거까지 확인해 보자, 이음아♡"},{"speaker":"a","text":"네, 확인되면 완료로 닫아둘게요."}]},
    {"id":"chat-ieum-seoyun","a":"이음","b":"서윤","place":"lounge","time":"day","lines":[{"speaker":"a","text":"서윤 선배, 개발기록은 어디부터 이어요?"},{"speaker":"b","text":"기준 기록과 아직 열린 이유부터 같이 보자."},{"speaker":"a","text":"아, 시스템 문맥을 먼저 잇는 거군요."}]},
    {"id":"chat-ieum-close","a":"하니","b":"이음","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"이음아, 아직 확인 못 한 건 남겨두면 돼♡"},{"speaker":"b","text":"네, 확인한 건만요. 그럼 완료로 닫아둘게요."},{"speaker":"a","text":"좋아, 다음 기록도 차근차근 이어보자♡"}]},
    {"id":"chat-01","a":"하니","b":"나은","place":"lounge","time":"morning","lines":[{"speaker":"a","text":"나은아, 오늘 안건 우선순위 다 잡았어!"},{"speaker":"b","text":"우선순위보다 아침밥 먹었는지가 먼저야!"},{"speaker":"a","text":"아메리카노 마셨는데 밥으로 안 쳐줘? 헤헤♡"},{"speaker":"b","text":"절대 안 되지! 팬트리에 구운 계란 챙겨놨어."}]},
    {"id":"chat-02","a":"하니","b":"히나","place":"desk","time":"day","lines":[{"speaker":"a","text":"히나야, 이번 학습 화면 검수 일정 괜찮아?"},{"speaker":"b","text":"만년 과장 히나 선생님한테 맡겨만 줘용! 🐰"},{"speaker":"a","text":"방금 칠판 예문 오타 난 건 못 본 척할게?"},{"speaker":"b","text":"あれ？😳 그건 Scope 밖이라 못 본 거예용!"}]},
    {"id":"chat-03","a":"나은","b":"히나","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"히나야, 눈 반쯤 감겼는데 얼른 퇴근해야지."},{"speaker":"b","text":"언니이~ 저 하나도 안 졸려용, 문제 더 볼래용!"},{"speaker":"a","text":"잠깐, 펜 내려놔! 오늘은 회복이 먼저야."},{"speaker":"b","text":"헤헤♡ 언니 허브차 마시고 딱 정리할게용!"}]},
    {"id":"chat-04","a":"하니","b":"가은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"가은님, 오후 회의 사이에 안건 하나 더 넣죠!"},{"speaker":"b","text":"전무님, 회의 사이 10분은 이동 시간입니다."},{"speaker":"a","text":"복도 걸으면서 회의하면 딱 맞지 않을까요?"},{"speaker":"b","text":"숨 돌릴 시간까지 포함해 세 개만 넣으시죠."}]},
    {"id":"chat-05","a":"가은","b":"유나","place":"desk","time":"day","lines":[{"speaker":"b","text":"제가요?! 이 문의도 전부 전략실로 오나요?!"},{"speaker":"a","text":"놀라지 말아요. 일정 건은 제가 먼저 볼게요."},{"speaker":"b","text":"휴, 다행이에요! 담당 팀 태그 붙여둘게요!"}]},
    {"id":"chat-06","a":"하니","b":"미르","place":"hallway","time":"day","lines":[{"speaker":"b","text":"하니, 왜 다들 갑자기 책상을 정리해?"},{"speaker":"a","text":"회장님 오늘 오후에 순찰 오신대! 헤헤♡"},{"speaker":"b","text":"순찰이랑 책상 정리는 연결되네. 조금 더 볼게."}]},
    {"id":"chat-07","a":"서윤","b":"도연","place":"desk","time":"morning","lines":[{"speaker":"a","text":"도연 선임님, 먼저 변경 범위부터 나눠봤어요 💜"},{"speaker":"b","text":"설계 확인했어요. 로컬에서 바로 재현했어요 ☕"},{"speaker":"a","text":"역시 빠르네요! 기존 경로는 그대로 유지되죠?"},{"speaker":"b","text":"네, 수정 8줄이고 타겟 테스트 통과요."}]},
    {"id":"chat-08","a":"도연","b":"유리","place":"desk","time":"day","lines":[{"speaker":"a","text":"유리 책임님, 이번엔 진짜 다 고쳤어요 ☕"},{"speaker":"b","text":"일반 경로는 깔끔합니다. 엣지 케이스는요?"},{"speaker":"a","text":"모바일 회전까지 방금 테스트 붙였어요."},{"speaker":"b","text":"직접 깨보고 이상 없으면 PASS 드릴게요 ✅"}]},
    {"id":"chat-09","a":"세린","b":"서윤","place":"desk","time":"day","lines":[{"speaker":"a","text":"서윤 리드님!! 주간 보고서 자동화 각인데요?!"},{"speaker":"b","text":"패턴은 좋네요! 먼저 영향 범위부터 볼게요 💜"},{"speaker":"a","text":"최근 한 달 로그에 반복 패턴이 딱 보여요!!📊"},{"speaker":"b","text":"정리하면 두 가지네요. 작은 실험부터 해봐요."}]},
    {"id":"chat-10","a":"아린","b":"유리","place":"desk","time":"day","lines":[{"speaker":"a","text":"유리님, 이 카드 여백 숨 쉬게 넓혀봤어요 ✨"},{"speaker":"b","text":"예쁘긴 한데, 긴 제목 넣어도 안 깨지나요?"},{"speaker":"a","text":"앗, 두 줄 말줄임표까지 예쁘게 맞췄어요 🎨"},{"speaker":"b","text":"모바일 폭까지 확인했습니다. 깔끔합니다 ✅"}]},
    {"id":"chat-11","a":"세린","b":"도연","place":"pantry","time":"day","lines":[{"speaker":"a","text":"도연 선임님! 이 반복 클릭 패턴 보여요?!✨"},{"speaker":"b","text":"세 번 누르는 거네요. 스크립트 10줄이면 돼요."},{"speaker":"a","text":"와아!! 역시 자동화 각이에요!! 바로 돌려봐요!"},{"speaker":"b","text":"커피 타는 김에 로컬에서 먼저 돌려볼게요 ☕"}]},
    {"id":"chat-12","a":"서윤","b":"아린","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"이 패널은 내부 모듈 두 개가 연결된 구조예요."},{"speaker":"b","text":"리드님, 사용자는 그 구조 몰라도 되잖아요 ✨"},{"speaker":"a","text":"하하, 맞아요. 먼저 첫 화면은 단순하게 갈까요?"},{"speaker":"b","text":"네! 버튼 하나만 예쁘게 숨 쉬게 해봐요 🎨"}]},
    {"id":"chat-13","a":"세린","b":"유리","place":"hallway","time":"day","lines":[{"speaker":"a","text":"유리 책임님!! 응답 속도 개선 패턴 보여요!!📊"},{"speaker":"b","text":"패턴은 좋지만 미검증은 PASS 아닙니다."},{"speaker":"a","text":"샘플 백 건 비교표까지 준비해 뒀어요!!✨"},{"speaker":"b","text":"근거가 명확하네요. 회귀 검사 바로 볼게요 ✅"}]},
    {"id":"chat-14","a":"도연","b":"아린","place":"rooftop","time":"evening","lines":[{"speaker":"b","text":"도연님, 아까 아이콘 간격 2픽셀 맞춰주셨죠? ✨"},{"speaker":"a","text":"네, 말씀하신 여백 수치대로 재현했어요 ☕"},{"speaker":"b","text":"너무 예쁜데요? 누를 때 기분 좋아지는 흐름이에요!"}]},
    {"id":"chat-15","a":"지은","b":"하루","place":"desk","time":"day","lines":[{"speaker":"b","text":"부장님, 2층 팬트리 토스터기 이 모델 어때요?"},{"speaker":"a","text":"실사용성은 합격인데, 이번 달 비품 예산부터 보죠."},{"speaker":"b","text":"유령 구독 하나 정리한 금액이랑 딱 맞아요."},{"speaker":"a","text":"오차 없이 깔끔하네요. 이번 달 예산 승인할게요."}]},
    {"id":"chat-16","a":"지은","b":"다온","place":"desk","time":"morning","lines":[{"speaker":"b","text":"부장님… 혹시 간식 바구니도 최악의 경우엔요😅"},{"speaker":"a","text":"간식 바구니에 무슨 하방 위험이 있어요, 다온님?"},{"speaker":"b","text":"오후 세 시에 초콜릿이 동날 시나리오가 보여서요…"},{"speaker":"a","text":"그건 중대 리스크네요. 예비분 한 상자 더 챙기죠."}]},
    {"id":"chat-17","a":"하루","b":"다온","place":"pantry","time":"day","lines":[{"speaker":"a","text":"다온님, 새로 나온 보온 머그컵 두 개 비교해 봤어요."},{"speaker":"b","text":"혹시… 손잡이가 떨어질 최악의 경우엔요😅"},{"speaker":"a","text":"스텐 일체형이라 평생 안 떨어져요. 편히 골라요."}]},
    {"id":"chat-18","a":"윤슬","b":"히나","place":"desk","time":"day","lines":[{"speaker":"a","text":"과장님, 이거 아세요? 문법 배경서 다섯 권이에요!📚"},{"speaker":"b","text":"윤슬아, 이거 다 읽으면 시험 전에 밤새워용! 🐰"},{"speaker":"a","text":"앗, 핵심 요약 카드만 추려서 바통 넘길게요!🔖"},{"speaker":"b","text":"헤헤♡ 요약은 윤슬이, 채점은 히나 선생님이 해용!"}]},
    {"id":"chat-19","a":"민지","b":"수연","place":"hallway","time":"day","lines":[{"speaker":"b","text":"민지야, 날씨 좋은데 점심 먹고 산책 루트 돌자!"},{"speaker":"a","text":"일단 가, 내가 찍을게! 복귀 시간은 맞췄지?"},{"speaker":"b","text":"당연하지, 25분 코스라 낭만상 완벽히 가능해!"}]},
    {"id":"chat-20","a":"하루","b":"민지","place":"pantry","time":"day","lines":[{"speaker":"b","text":"하루야, 이 영화 한정판 팝콘통 연출 완벽하지?!"},{"speaker":"a","text":"예쁘긴 한데… 그거 집에 둘 데 있어?"},{"speaker":"b","text":"컷! 방금 감동코드에 현실 팩폭 들어왔습니다!"},{"speaker":"a","text":"책상 위 작은 엽서 세트로 고르면 오래 잘 볼걸."}]},
    {"id":"chat-21","a":"나은","b":"수연","place":"lounge","time":"morning","lines":[{"speaker":"b","text":"언니! 저 오늘 아침에 자전거 15킬로 타고 왔어요!"},{"speaker":"a","text":"출근 전부터 무리하면 안 돼! 물이랑 스트레칭은?"},{"speaker":"b","text":"스마트워치 회복 지표 만점이라 낭만상 안전해요!"}]},
    {"id":"chat-22","a":"다온","b":"윤슬","place":"desk","time":"day","lines":[{"speaker":"b","text":"다온님, 이거 아세요? 리스크 용어집도 재밌네요!📚"},{"speaker":"a","text":"혹시… 제 메모지 접힌 부분까지 다 보셨나요😅"},{"speaker":"b","text":"지난주 회의록이랑 여기서 이어지네요! 신기해요🔖"}]},
    {"id":"chat-23","a":"수아","b":"채원","place":"desk","time":"morning","lines":[{"speaker":"b","text":"과장님, 고객사 요청을 세 가지로 다시 정리했습니다."},{"speaker":"a","text":"역시 채원님! Owner랑 Due Date도 맞췄죠?"},{"speaker":"b","text":"네, 구두 약속은 빼고 증빙 기준으로만 적었습니다."},{"speaker":"a","text":"완벽해요! 후속 메일은 제가 기한 내에 챙길게요ㅎㅎ"}]},
    {"id":"chat-24","a":"수아","b":"유나","place":"hallway","time":"day","lines":[{"speaker":"b","text":"수아 과장님! 1층 방문객 접수랑 분류 끝냈어요!"},{"speaker":"a","text":"유나님 요즘 후속 전달까지 정말 빈틈없네요!"},{"speaker":"b","text":"과장님께 배운 대로 다음 담당자까지 적었어요!"},{"speaker":"a","text":"칭찬 들으니까 저까지 기분 좋네요, 헤헤ㅎㅎ"}]},
    {"id":"chat-25","a":"하니","b":"이슬","place":"cafe","time":"morning","lines":[{"speaker":"b","text":"하니 전무님, 오늘도 진한 아메리카노 맞으시죠?"},{"speaker":"a","text":"역시 이슬님! 회장님도 곧 커피 찾으실 시간이에요."},{"speaker":"b","text":"오늘 아침 새로 볶은 원두라 향이 더 좋을 거예요."}]},
    {"id":"chat-26","a":"도연","b":"이슬","place":"cafe","time":"day","lines":[{"speaker":"b","text":"도연 선임님, 바쁜 날이니 샷 하나 추가해 드릴까요?"},{"speaker":"a","text":"오, 주문 순서까지 기억하셨네요. 통과요 ☕"},{"speaker":"b","text":"하트 라떼 아트도 선명하게 담아드렸답니다!"}]},
    {"id":"chat-27","a":"수아","b":"이슬","place":"cafe","time":"day","lines":[{"speaker":"a","text":"이슬님, 상담실 미팅 전에 따뜻한 차 한 잔만요!"},{"speaker":"b","text":"목 축이시게 캐모마일로 따뜻하게 우려뒀어요."},{"speaker":"a","text":"센스 최고예요! 기한 내 미팅 잘 마칠게요ㅎㅎ"}]},
    {"id":"chat-28","a":"서윤","b":"은하","place":"cafe","time":"night","lines":[{"speaker":"b","text":"서윤 리드님, 야근이세요? 따뜻한 디카페인 드릴까요?"},{"speaker":"a","text":"고마워요 은하님. 정리하면 구조 리뷰만 남았어요 💜"},{"speaker":"b","text":"급하지 않아요. 원두 향 맡으며 잠깐 쉬다 가세요."}]},
    {"id":"chat-29","a":"미르","b":"은하","place":"cafe","time":"night","lines":[{"speaker":"a","text":"은하, 왜 밤에는 카페 시계 소리가 더 잘 들려?"},{"speaker":"b","text":"조용한 밤이라 그래요. 제 앞치마 별 자수도 보이죠?"},{"speaker":"a","text":"별빛이랑 밤 카페, 이건 연결되네. 헤헤."}]},
    {"id":"chat-30","a":"민지","b":"은하","place":"cafe","time":"night","lines":[{"speaker":"a","text":"은하님, 방금 꾸벅 조는 장면 영화 같았어요!"},{"speaker":"b","text":"앗, 민지 대리님! 졸지 않았어요… 차 드릴게요."},{"speaker":"a","text":"걱정 마요, 야간 카페 비밀은 카메라 내려놓을게요!"}]},
    {"id":"chat-31","a":"지은","b":"수아","place":"lounge","time":"day","lines":[{"speaker":"b","text":"부장님, 이번 계약 건 증빙 서류까지 다 챙겼어요."},{"speaker":"a","text":"역시 수아 과장님, 숫자랑 증빙이 맞으니 든든해요."},{"speaker":"b","text":"부장님이 예산 잡아주신 덕분이죠, 헤헤ㅎㅎ"}]},
    {"id":"chat-32","a":"수아","b":"하루","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"하루야, 상담실 태블릿 거치대 뭐가 제일 튼튼해?"},{"speaker":"b","text":"매일 각도 조절할 거면 무거운 철제가 오래 가."},{"speaker":"a","text":"역시 실사용 전문가! 바로 구매 기안 올릴게ㅎㅎ"}]},
    {"id":"chat-33","a":"나은","b":"수아","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"수아야, 제안서도 중요하지만 저녁밥은 먹었어?"},{"speaker":"b","text":"이번 Follow-up 메일 한 통만 보내고 먹을게요!"},{"speaker":"a","text":"일은 끝나도 사람은 안 끝나야지! 샌드위치부터 먹자."},{"speaker":"b","text":"언니한테는 못 당하겠네요, 헤헤ㅎㅎ 잘 먹을게요!"}]},
    {"id":"chat-34","a":"유나","b":"미르","place":"cafe","time":"day","lines":[{"speaker":"b","text":"유나, 왜 메모지를 색깔별로 다르게 붙여?"},{"speaker":"a","text":"제가요?! 그래야 어느 팀 질문인지 한눈에 보여요!"},{"speaker":"b","text":"색깔이랑 담당자가 연결되네. 좋은 방법이야, 헤헤."}]},
    {"id":"chat-35","a":"유나","b":"민지","place":"lounge","time":"day","lines":[{"speaker":"b","text":"컷! 유나 사원 '제가요?!' 놀라는 표정 포착!"},{"speaker":"a","text":"민지 선배님! 카메라 먼저 꺼주시면 안 돼요?!"},{"speaker":"b","text":"막내 적응기 1호 장면인데 아깝지만 보호해 줄게!"}]},
    {"id":"chat-36","a":"수연","b":"미르","place":"rooftop","time":"day","lines":[{"speaker":"b","text":"수연, 왜 목적지도 없이 옥상 트랙을 계속 걸어?"},{"speaker":"a","text":"머릿속으로만 생각하지 말고 걸어봐, 바람이 좋잖아!"},{"speaker":"b","text":"바람이랑 기분이 연결되네. 조금 더 같이 걸을게."}]},
    {"id":"chat-37","a":"채원","b":"서윤","place":"hallway","time":"day","lines":[{"speaker":"a","text":"리드님, 고객의 '버튼 하나' 요청을 번역해 왔습니다."},{"speaker":"b","text":"고마워요! 먼저 기존 구조 영향 범위부터 볼게요 💜"},{"speaker":"a","text":"정리하면 세 가지입니다. 예외 조건도 적어뒀어요."}]},
    {"id":"chat-38","a":"채원","b":"아린","place":"lounge","time":"day","lines":[{"speaker":"a","text":"아린 선임님, 고객사 요구사항을 화면 흐름으로 묶었어요."},{"speaker":"b","text":"채원님 번역 덕분에 여백이 숨 쉬게 정리되겠어요 ✨"},{"speaker":"a","text":"복잡한 표 대신 카드 두 장으로 줄이면 충분합니다."},{"speaker":"b","text":"너무 예쁜데요? 모바일 가독성도 바로 맞춰볼게요 🎨"}]},
    {"id":"chat-39","a":"세린","b":"윤슬","place":"lounge","time":"day","lines":[{"speaker":"b","text":"세린님, 이거 아세요? 지난주 실험과 책이 이어져요!📚"},{"speaker":"a","text":"와아!! 독서 기록에서도 학습 패턴이 딱 보여요!!📊"},{"speaker":"b","text":"제가 배경 자료 묶어둘 테니 분류 자동화 해볼까요?🔖"},{"speaker":"a","text":"완전 자동화 각인데요?! 인덱스 표부터 만들어볼게요!✨"}]},
    {"id":"chat-40","a":"가은","b":"다온","place":"rooftop","time":"evening","lines":[{"speaker":"b","text":"가은 비서님… 혹시 내일 아침 회의가 겹칠 경우엔요😅"},{"speaker":"a","text":"걱정 마세요. 두 일정 사이에 15분 여유를 두었답니다."},{"speaker":"b","text":"다행이에요… 하방 위험 없는 평화로운 퇴근길이네요😅"}]},
    // 2.9.322 세린 office-staff-interactions v2+v3: 315 conversations across desks, lounge, pantry, cafe and rooftop.
    {"id":"chat-v2-l01","a":"유나","b":"하니","place":"desk","time":"all","lines":[{"speaker":"a","text":"전무님, 이거 어디로 넘겨요?"},{"speaker":"b","text":"기한 건은 수아 과장 쪽이야."},{"speaker":"a","text":"네! 바로 2층에 넘길게요!"}]},
    {"id":"chat-v2-l02","a":"채원","b":"서윤","place":"desk","time":"all","lines":[{"speaker":"a","text":"리드님, 버튼 요청 가능해요?"},{"speaker":"b","text":"기존 경로 안 깨면 가능해요💜"},{"speaker":"a","text":"예외 조건만 더 적어올게요."}]},
    {"id":"chat-v2-l03","a":"하루","b":"지은","place":"desk","time":"all","lines":[{"speaker":"a","text":"부장님, 영수증 어디 넣어요?"},{"speaker":"b","text":"이번 달 비품 폴더 위예요."},{"speaker":"a","text":"딱 맞네요, 바로 올려둘게요!"}]},
    {"id":"chat-v2-l04","a":"도연","b":"민지","place":"desk","time":"all","lines":[{"speaker":"a","text":"민지님, 4컷 비율 몇이죠?"},{"speaker":"b","text":"16대 9예요. 잠깐 볼래요?"},{"speaker":"a","text":"확인했어요. 바로 반영할게요☕"}]},
    {"id":"chat-v2-l05","a":"이음","b":"서윤","place":"desk","time":"all","lines":[{"speaker":"a","text":"선배, 이 기록 문맥 맞나요?"},{"speaker":"b","text":"응, 기준 SHA만 붙이자."},{"speaker":"a","text":"감사합니다! 바로 이어둘게요."},{"speaker":"b","text":"고생했어, 차분히 잘 찾았네💜"}]},
    {"id":"chat-v2-l06","a":"다온","b":"하루","place":"desk","time":"all","lines":[{"speaker":"a","text":"대리님… 표 정렬이 꼬여서요😅"},{"speaker":"b","text":"어디 봐요, 이 열만 빼요."},{"speaker":"a","text":"한 번에 됐어요! 감사합니다!"}]},
    {"id":"chat-v2-l07","a":"유나","b":"가은","place":"desk","time":"all","lines":[{"speaker":"a","text":"가은님! 오후 동선 맞나요?"},{"speaker":"b","text":"10분 비워뒀어요, 괜찮아요."},{"speaker":"a","text":"역시 가은님! 큰일 났을 뻔!"}]},
    {"id":"chat-v2-l08","a":"유리","b":"민지","place":"desk","time":"all","lines":[{"speaker":"a","text":"민지님, 스틸컷 원본 있나요?"},{"speaker":"b","text":"여기요! 바로 보내드릴게요."},{"speaker":"a","text":"대조에 딱이에요! 감사해요."}]},
    {"id":"chat-v2-l09","a":"유리","b":"도연","place":"desk","time":"all","lines":[{"speaker":"b","text":"책임님, 이번엔 고쳤어요☕"},{"speaker":"a","text":"기본 통과. 모바일 회전은요?"},{"speaker":"b","text":"어… 5분 안에 잡을게요."},{"speaker":"a","text":"기다릴게요. 아주 꼼꼼해요✅"}]},
    {"id":"chat-v2-l10","a":"아린","b":"유리","place":"desk","time":"all","lines":[{"speaker":"a","text":"버튼 여백 4픽셀 늘렸어요✨"},{"speaker":"b","text":"직접 눌러보니 겹침 없네요!"},{"speaker":"a","text":"휴, 모바일 PASS 맞죠?🎨"}]},
    {"id":"chat-v2-l11","a":"도연","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"선임님, 간격 수치 맞췄어요☕"},{"speaker":"b","text":"카드 숨 쉬는 느낌이 좋아요!"},{"speaker":"a","text":"다행이에요. 테스트도 통과요."}]},
    {"id":"chat-v2-l12","a":"채원","b":"수아","place":"desk","time":"all","lines":[{"speaker":"a","text":"고객 제안서 3줄 요약입니다."},{"speaker":"b","text":"좋아요! 증빙 날짜만 넣죠ㅎㅎ"},{"speaker":"a","text":"네, 바로 고쳐 올리겠습니다."}]},
    {"id":"chat-v2-l13","a":"히나","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"아린님, 퀴즈 글씨가 작아용🐰"},{"speaker":"b","text":"폰 글씨 한 단계 키울까요?"},{"speaker":"a","text":"좋아용! 눈에 쏙 들어오겠네용"}]},
    {"id":"chat-v2-l14","a":"민지","b":"수연","place":"desk","time":"all","lines":[{"speaker":"b","text":"오늘 점심 날씨 완전 봄이야!"},{"speaker":"a","text":"나갈래? 나도 카메라 챙겼어."},{"speaker":"b","text":"역시! 20분 산책하고 오자!"}]},
    {"id":"chat-v2-l15","a":"다온","b":"윤슬","place":"desk","time":"all","lines":[{"speaker":"b","text":"다온님, 주말 책 골랐어요?📚"},{"speaker":"a","text":"추리 소설… 반전이 무섭대요😅"},{"speaker":"b","text":"저도 읽고 꼭 후기 나눠요!🔖"}]},
    {"id":"chat-v2-l16","a":"나은","b":"하니","place":"desk","time":"all","lines":[{"speaker":"a","text":"하니야, 어제도 늦게 잤지?"},{"speaker":"b","text":"들켰네… 아이디어 정리하다가♡"},{"speaker":"a","text":"오늘은 11시 전에 꼭 자!"}]},
    {"id":"chat-v2-l17","a":"미르","b":"민지","place":"desk","time":"all","lines":[{"speaker":"a","text":"왜 비 오면 카페가 붐벼?"},{"speaker":"b","text":"빗소리에 마음이 포근해지거든."},{"speaker":"a","text":"소리랑 기분이 연결되네."}]},
    {"id":"chat-v2-l18","a":"채원","b":"다온","place":"desk","time":"all","lines":[{"speaker":"a","text":"다온님, 점심 메뉴 정했어요?"},{"speaker":"b","text":"혹시… 줄 짧은 곳 갈래요?😅"},{"speaker":"a","text":"좋죠, 조용한 백반집 가시죠."}]},
    {"id":"chat-v2-l19","a":"나은","b":"수아","place":"desk","time":"all","lines":[{"speaker":"a","text":"수아야, 견과류 두고 갈게!"},{"speaker":"b","text":"앗, 안 그래도 배고팠어요ㅎㅎ"},{"speaker":"a","text":"일만 말고 꼭 챙겨 먹어!"}]},
    {"id":"chat-v2-l20","a":"세린","b":"도연","place":"desk","time":"all","lines":[{"speaker":"a","text":"선임님!! 초콜릿 드세요!!✨"},{"speaker":"b","text":"오, 딱 당 떨어질 때였어요☕"},{"speaker":"a","text":"스크립트 응원 간식이에요!"}]},
    {"id":"chat-v2-l21","a":"지은","b":"하루","place":"desk","time":"all","lines":[{"speaker":"a","text":"하루 대리, 귤 챙겨왔어요."},{"speaker":"b","text":"오, 달아요! 비품 예산이죠?"},{"speaker":"a","text":"제 사비예요. 맛만 보세요."}]},
    {"id":"chat-v2-l22","a":"가은","b":"다온","place":"desk","time":"all","lines":[{"speaker":"a","text":"다온님, 4층 쿠키 남아서요."},{"speaker":"b","text":"고맙습니다… 달달한 편인가요😅"},{"speaker":"a","text":"담백하니 부담 없이 드세요."}]},
    {"id":"chat-v2-l23","a":"하니","b":"수아","place":"desk","time":"all","lines":[{"speaker":"a","text":"수아씨, 이번 미팅 깔끔했어♡"},{"speaker":"b","text":"네?! 칭찬에 약하다구요ㅎㅎ"},{"speaker":"a","text":"잘했으니까! 오후도 파이팅!"}]},
    {"id":"chat-v2-l24","a":"서윤","b":"도연","place":"desk","time":"all","lines":[{"speaker":"a","text":"선임님, 아까 패치 빨랐어요💜"},{"speaker":"b","text":"범위를 잘 나눠주신 덕분이죠☕"},{"speaker":"a","text":"릴리스 든든해요. 고마워요!"}]},
    {"id":"chat-v2-l25","a":"히나","b":"윤슬","place":"desk","time":"all","lines":[{"speaker":"a","text":"오답 정리 카드 백점이야용!🐰"},{"speaker":"b","text":"과장님 칭찬 들으니 힘나요!📚"},{"speaker":"a","text":"다음 단원도 이대로 가자용♡"}]},
    {"id":"chat-v2-l26","a":"지은","b":"나은","place":"desk","time":"all","lines":[{"speaker":"a","text":"차장님 덕분에 공기가 좋네요."},{"speaker":"b","text":"부장님이 잘 챙겨주신 덕이죠!"},{"speaker":"a","text":"월말 마감도 같이 넘겨봅시다."}]},
    {"id":"chat-v2-l27","a":"나은","b":"히나","place":"desk","time":"all","lines":[{"speaker":"a","text":"히나야, 오타로 기죽지 마."},{"speaker":"b","text":"언니… 실수해서 부끄러워용😢"},{"speaker":"a","text":"실수할 수도 있지! 차 마셔."},{"speaker":"b","text":"헤헤♡ 언니 있어서 괜찮아용!"}]},
    {"id":"chat-v2-l28","a":"서윤","b":"이음","place":"desk","time":"all","lines":[{"speaker":"b","text":"선배, 기록이 자꾸 꼬여요…"},{"speaker":"a","text":"다 헷갈려. 숨부터 고르자."},{"speaker":"b","text":"네… 다시 천천히 이어볼게요!"}]},
    {"id":"chat-v2-l29","a":"하루","b":"다온","place":"desk","time":"all","lines":[{"speaker":"b","text":"제가 너무 걱정만 말했나요…😅"},{"speaker":"a","text":"미리 챙겨줘서 다들 든든해요."},{"speaker":"b","text":"휴… 말씀 들으니 놓이네요."}]},
    {"id":"chat-v2-l30","a":"민지","b":"유나","place":"desk","time":"all","lines":[{"speaker":"b","text":"선배, 메모 전달 놓쳤어요…"},{"speaker":"a","text":"괜찮아, 지금 보내면 돼."},{"speaker":"b","text":"어, 안 찍어요? …감사해요!"}]},
    {"id":"chat-v2-l31","a":"하니","b":"히나","place":"desk","time":"all","lines":[{"speaker":"a","text":"아직도 만년 과장 할 거야?"},{"speaker":"b","text":"과장 배지가 제일 예뻐용!🐰"},{"speaker":"a","text":"회장님 오면 바로 갈 거면서♡"},{"speaker":"b","text":"あれ？😳 전무님도 같잖아용!"}]},
    {"id":"chat-v2-l32","a":"민지","b":"하루","place":"desk","time":"all","lines":[{"speaker":"a","text":"이 컵 영화 소품 같지 않아?"},{"speaker":"b","text":"예쁜데 씻기 불편한 모양이야."},{"speaker":"a","text":"컷! 감성 파괴자 등장했네!"}]},
    {"id":"chat-v2-l33","a":"미르","b":"수연","place":"desk","time":"all","lines":[{"speaker":"a","text":"왜 계획 없이 옥상으로 뛰어?"},{"speaker":"b","text":"하늘 보는데 계획이 필요해?!"},{"speaker":"a","text":"가보면 안다… 또 그 답이네."}]},
    {"id":"chat-v2-l34","a":"미르","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"'제가요?!' 오늘 3번째야."},{"speaker":"b","text":"제가요?! 아, 네 번째네요!"},{"speaker":"a","text":"적응 속도가 보이네. 헤헤."}]},
    {"id":"chat-v2-l35","a":"히나","b":"수연","place":"desk","time":"all","lines":[{"speaker":"a","text":"수연아, 운동화 또 챙겼네용!"},{"speaker":"b","text":"점심에 한 바퀴 뛰실래요?"},{"speaker":"a","text":"전 팬트리 당 충전 갈래용🐰"}]},
    {"id":"chat-v2-l36","a":"서윤","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"이 상태값은 꼭 보여야 해요."},{"speaker":"b","text":"사용자는 단순해야 편한데요✨"},{"speaker":"a","text":"작은 툴팁으로만 남길까요?"},{"speaker":"b","text":"오, 깔끔하네요! 합의해요🎨"}]},
    {"id":"chat-v2-l37","a":"하니","b":"지은","place":"desk","time":"all","lines":[{"speaker":"a","text":"지은 부장, 이거 꼭 넣자!"},{"speaker":"b","text":"전무님, 유지비부터 보셔야죠."},{"speaker":"a","text":"그럼 범위 절반만 시작하자!"},{"speaker":"b","text":"그 금액이면 예산 통과입니다."}]},
    {"id":"chat-v2-l38","a":"세린","b":"유리","place":"desk","time":"all","lines":[{"speaker":"a","text":"이 패턴 정확도 높아요!📊"},{"speaker":"b","text":"좋지만 엣지 케이스는 미검증!"},{"speaker":"a","text":"실패 조건 5개 붙여올게요!"},{"speaker":"b","text":"확인되면 PASS 드립니다✅"}]},
    {"id":"chat-v2-l39","a":"수연","b":"하루","place":"desk","time":"all","lines":[{"speaker":"a","text":"하루야, 워크숍 바로 잡자!"},{"speaker":"b","text":"잠깐, 준비물 목록부터 보자."},{"speaker":"a","text":"준비물은 딱 3개만 골라 줘!"},{"speaker":"b","text":"오케이, 그럼 일정 확정하자."}]},
    {"id":"chat-v2-l40","a":"하니","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"이것도 첫 화면에 같이 넣죠."},{"speaker":"b","text":"다 보이면 오히려 안 보여요."},{"speaker":"a","text":"핵심 둘만 두고 나머진 접자♡"},{"speaker":"b","text":"네! 한눈에 딱 맞출게요✨"}]},
    {"id":"chat-v2-l41","a":"지은","b":"다온","place":"desk","time":"all","lines":[{"speaker":"a","text":"반대 근거 옆에 대안도 쓰죠."},{"speaker":"b","text":"위험만 쓰면 막막하겠네요😅"},{"speaker":"a","text":"회장님 선택지를 지키는 거죠."},{"speaker":"b","text":"배웠습니다! 바로 덧붙일게요."}]},
    {"id":"chat-v2-l42","a":"수아","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"접수 끝엔 꼭 기한 적어야죠!"},{"speaker":"b","text":"담당만 적고 날짜를 뺐네요!"},{"speaker":"a","text":"금방 느네요. 정리 좋아요ㅎㅎ"}]},
    {"id":"chat-v2-l43","a":"하니","b":"이음","place":"desk","time":"all","lines":[{"speaker":"a","text":"불확실하면 열어두는 게 맞아."},{"speaker":"b","text":"확인될 때까진 대기로 둘까요?"},{"speaker":"a","text":"응, 끝난 것만 완료로 닫자♡"}]},
    {"id":"chat-v2-l44","a":"나은","b":"윤슬","place":"desk","time":"all","lines":[{"speaker":"a","text":"책 읽을 땐 목도 꼭 풀어줘!"},{"speaker":"b","text":"앗, 벌써 2시간이나 봤네요!"},{"speaker":"a","text":"타이머 맞추고 물도 마셔요."}]},
    {"id":"chat-v2-l45","a":"서윤","b":"하니","place":"desk","time":"all","lines":[{"speaker":"a","text":"전무님, 설계 둘로 나눴어요💜"},{"speaker":"b","text":"좋아, 1단계부터 보여드리자!"},{"speaker":"a","text":"영향 범위 표도 올리겠습니다."}]},
    {"id":"chat-v2-l46","a":"채원","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"고객이 화면이 좀 어렵대요."},{"speaker":"b","text":"올라오시느라 고생! 볼게요✨"},{"speaker":"a","text":"카드 두 장으로 줄이면 돼요."}]},
    {"id":"chat-v2-l47","a":"세린","b":"히나","place":"desk","time":"all","lines":[{"speaker":"a","text":"JLPT 오답 패턴 뽑았어요📊"},{"speaker":"b","text":"한자 실수 많네용! 복습해요🐰"},{"speaker":"a","text":"다음 주 퀴즈에 바로 넣어요!"}]},
    {"id":"chat-v2-l48","a":"지은","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"유나님, 구독 영수증 맞죠?"},{"speaker":"b","text":"네! 4층에서 바로 챙겼어요!"},{"speaker":"a","text":"빠짐없네요. 잘 올라가요."}]},
    {"id":"chat-v2-l49","a":"수연","b":"나은","place":"desk","time":"all","lines":[{"speaker":"a","text":"언니! 6층 옥상 바람 쐬요!"},{"speaker":"b","text":"햇볕 좋지! 물병 챙겨 가자."},{"speaker":"a","text":"야호! 10분 산책 출발해요!"}]},
    {"id":"chat-v2-l50","a":"세린","b":"윤슬","place":"desk","time":"all","lines":[{"speaker":"a","text":"윤슬님! 카페 라떼 마실래요?"},{"speaker":"b","text":"좋아요! 책 얘기도 해요!📚"},{"speaker":"a","text":"신난다!! 엘베 타러 가요!"}]},
    {"id":"chat-v2-l51","a":"이음","b":"미르","place":"desk","time":"all","lines":[{"speaker":"a","text":"미르님, 옥상 바람 쐴래요?"},{"speaker":"b","text":"난 구경만 할게. 같이 걷자."},{"speaker":"a","text":"좋아요, 천천히 올라가요."}]},
    {"id":"chat-v2-l52","a":"히나","b":"민지","place":"desk","time":"all","lines":[{"speaker":"a","text":"민지야! 딸기 차 마시자용🐰"},{"speaker":"b","text":"오 간식? 카메라 두고 갈게!"},{"speaker":"a","text":"헤헤♡ 5분만 수다 떨자용!"}]},
    {"id":"chat-v2-l53","a":"가은","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"(소곤) 감사 카드 준비했죠?"},{"speaker":"b","text":"(소곤) 쉿, 서랍에 숨겼어요"},{"speaker":"a","text":"회의 끝나고 딱 꺼내 드리죠."}]},
    {"id":"chat-v2-l54","a":"나은","b":"지은","place":"desk","time":"all","lines":[{"speaker":"a","text":"(소곤) 신입 케이크 어때요?"},{"speaker":"b","text":"(소곤) 조각 케이크 좋아요."},{"speaker":"a","text":"둘 놀라게 오후 4시 어때요?"}]},
    {"id":"chat-v2-l55","a":"아린","b":"세린","place":"desk","time":"all","lines":[{"speaker":"a","text":"(소곤) 리드님 생일 배지야🎨"},{"speaker":"b","text":"(소곤) 보라색 별 딱이에요!"},{"speaker":"a","text":"모일 때까지 꼭 비밀로 해줘!"}]},
    {"id":"chat-v2-l56","a":"수아","b":"하루","place":"desk","time":"all","lines":[{"speaker":"a","text":"(소곤) 선물 머그컵 괜찮지?"},{"speaker":"b","text":"(소곤) 뚜껑 있으면 딱이야."},{"speaker":"a","text":"고마워! 몰래 주문할게ㅎㅎ"}]},
    {"id":"chat-v2-l57","a":"가은","b":"이음","place":"desk","time":"all","lines":[{"speaker":"a","text":"회의록 4층 폴더에 올렸어요."},{"speaker":"b","text":"확인! 색인 탭 붙여 닫아요."},{"speaker":"a","text":"내일 아침 일정 같이 챙기죠."}]},
    {"id":"chat-v2-l58","a":"지은","b":"수아","place":"desk","time":"all","lines":[{"speaker":"a","text":"과장님, 입금 확인 끝났어요."},{"speaker":"b","text":"완료 메일 바로 보낼게요ㅎㅎ"},{"speaker":"a","text":"오늘도 빈틈없네요, 고생해요."}]},
    {"id":"chat-v2-l59","a":"서윤","b":"유리","place":"desk","time":"all","lines":[{"speaker":"a","text":"책임님, 체크 항목 넘겼어요💜"},{"speaker":"b","text":"접수! 회귀 결과 공유할게요."},{"speaker":"a","text":"네, 천천히 꼼꼼히 봐주세요!"}]},
    {"id":"chat-v2-l60","a":"서윤","b":"미르","place":"desk","time":"all","lines":[{"speaker":"a","text":"미르님, 로그는 여기까지예요."},{"speaker":"b","text":"잘 받았어. 내일 이어 볼게."},{"speaker":"a","text":"고마워요. 편안한 밤 되세요💜"}]},
    {"id":"chat-v2-l61","a":"유리","b":"도연","place":"desk","time":"all","lines":[{"speaker":"a","text":"도연님, 회전 버그 여기예요."},{"speaker":"b","text":"오, 여기 누르니 재현돼요☕"},{"speaker":"a","text":"원인 찾았으니 곧 고치겠네요✅"}]},
    {"id":"chat-v2-l62","a":"도연","b":"유리","place":"desk","time":"all","lines":[{"speaker":"a","text":"책임님, 커피랑 쿠키요☕"},{"speaker":"b","text":"고마워요. 버그는 잘 잡았죠?"},{"speaker":"a","text":"덕분에 금방 고쳤습니다!"}]},
    {"id":"chat-v2-l63","a":"윤슬","b":"다온","place":"desk","time":"all","lines":[{"speaker":"a","text":"다온님, 오늘 수고했어요🔖"},{"speaker":"b","text":"그 책 주말에 꼭 읽을게요!"},{"speaker":"a","text":"월요일에 후기 나눠요!📚"}]},
    {"id":"chat-v2-l64","a":"지은","b":"하니","place":"desk","time":"all","lines":[{"speaker":"a","text":"전무님, 범위 딱 맞아요."},{"speaker":"b","text":"지은 부장이 잘 봐준 덕이야♡"},{"speaker":"a","text":"깔끔하니 저도 든든해요."}]},
    {"id":"chat-v2-l65","a":"유나","b":"수아","place":"desk","time":"all","lines":[{"speaker":"a","text":"과장님, 기한 다 맞췄어요!"},{"speaker":"b","text":"유나님, 정말 빠르네요ㅎㅎ"},{"speaker":"a","text":"과장님께 배운 덕분이에요!"}]},
    {"id":"chat-v2-l66","a":"세린","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"아린님! 간식 챙겨왔어요!✨"},{"speaker":"b","text":"카드도 딱 완성! 지금 가자🎨"},{"speaker":"a","text":"완벽해요! 지금 출동해요!✨"}]},
    {"id":"chat-v2-l67","a":"가은","b":"하니","place":"desk","time":"all","lines":[{"speaker":"a","text":"안건 세 개까지만 넣으시죠."},{"speaker":"b","text":"좋아! 이동 여유 꼭 챙기자♡"},{"speaker":"a","text":"네, 딱 맞게 조율해 둘게요."}]},
    {"id":"chat-v2-l68","a":"가은","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"오늘 동선 누락 0건이에요!"},{"speaker":"b","text":"가은님 덕에 무사히 끝났어요!"},{"speaker":"a","text":"유나님도 수고 많았어요."}]},
    {"id":"chat-v2-l69","a":"수연","b":"민지","place":"desk","time":"all","lines":[{"speaker":"a","text":"옥상 햇볕 보러 같이 가자!"},{"speaker":"b","text":"좋지! 카메라 챙겨 나갈게!"},{"speaker":"a","text":"오늘 바람 좋다! 출발하자!"}]},
    {"id":"chat-v2-l70","a":"민지","b":"수연","place":"desk","time":"all","lines":[{"speaker":"a","text":"너 점프한 거 컷 확보했어!"},{"speaker":"b","text":"어? 그건 NG 컷이잖아!"},{"speaker":"a","text":"완전 낭만상이라 저장했지!"}]},
    {"id":"chat-v2-l71","a":"히나","b":"나은","place":"desk","time":"all","lines":[{"speaker":"a","text":"언니! 이제 백점 모드예용🐰"},{"speaker":"b","text":"기운 났네! 차 마시러 갈까?"},{"speaker":"a","text":"네! 언니랑 가니까 좋네용♡"}]},
    {"id":"chat-v2-l72","a":"히나","b":"윤슬","place":"desk","time":"all","lines":[{"speaker":"a","text":"윤슬아, 오답 퀴즈 묶자용🐰"},{"speaker":"b","text":"요약 카드에 쏙 넣을게요!🔖"},{"speaker":"a","text":"검수는 내가 꼼꼼히 볼게용♡"}]},
    {"id":"chat-v2-l73","a":"하루","b":"민지","place":"desk","time":"all","lines":[{"speaker":"a","text":"예쁜데 둘 데가 있어야지."},{"speaker":"b","text":"그래도 책상 위 포인트잖아!"},{"speaker":"a","text":"엽서 크기면 오래 잘 쓸걸."},{"speaker":"b","text":"인정! 작은 걸로 고를게."}]},
    {"id":"chat-v2-l74","a":"하루","b":"민지","place":"desk","time":"all","lines":[{"speaker":"a","text":"가성비랑 맛 다 합격이야."},{"speaker":"b","text":"오! 야근 간식 센스 최고야!"},{"speaker":"a","text":"실용적이면서도 맛있지?"}]},
    {"id":"chat-v2-l75","a":"미르","b":"이음","place":"desk","time":"all","lines":[{"speaker":"a","text":"색깔이랑 완료가 연결되네."},{"speaker":"b","text":"네, 팀별 색을 맞춘 거예요."},{"speaker":"a","text":"좋은 방법이야. 내일 또 봐."}]},
    {"id":"chat-v3-v3-001","a":"유나","b":"하니","place":"desk","time":"morning","lines":[{"speaker":"a","text":"전무님, 월요 안건 왔어요!"},{"speaker":"b","text":"오전 회의 3건부터 보자♡"},{"speaker":"a","text":"네! 우선순위 붙일게요!"}]},
    {"id":"chat-v3-v3-002","a":"채원","b":"서윤","place":"desk","time":"day","lines":[{"speaker":"a","text":"리드님, 검색 속도 문의요."},{"speaker":"b","text":"인덱스 구조부터 볼게요💜"},{"speaker":"a","text":"정리하면 두 화면 건이요."}]},
    {"id":"chat-v3-v3-003","a":"하루","b":"지은","place":"desk","time":"evening","lines":[{"speaker":"a","text":"부장님, 월말 마감 다 됐죠?"},{"speaker":"b","text":"네, 구독 2건만 남았어요."},{"speaker":"a","text":"내역서 바로 올려둘게요!"}]},
    {"id":"chat-v3-v3-004","a":"도연","b":"유리","place":"desk","time":"day","lines":[{"speaker":"a","text":"책임님, 이 조건 맞나요?"},{"speaker":"b","text":"빈 값 들어올 때도 봐요."},{"speaker":"a","text":"좋아요, 테스트 붙일게요☕"}]},
    {"id":"chat-v3-v3-005","a":"이음","b":"가은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"가은님, 회의록 폴더 맞죠?"},{"speaker":"b","text":"네, 12월 탭 아래 있어요."},{"speaker":"a","text":"색인 붙여 잘 넣어둘게요!"}]},
    {"id":"chat-v3-v3-006","a":"다온","b":"지은","place":"desk","time":"all","lines":[{"speaker":"a","text":"부장님… 월급날 예산표요😅"},{"speaker":"b","text":"고정비 먼저 체크했나요?"},{"speaker":"a","text":"네, 비상금도 빼두었어요!"}]},
    {"id":"chat-v3-v3-007","a":"세린","b":"서윤","place":"desk","time":"day","lines":[{"speaker":"a","text":"리드님! 표 자동화 돼요?✨"},{"speaker":"b","text":"원본 안 건드리면 돼요💜"},{"speaker":"a","text":"읽기 전용으로 짤게요!📊"}]},
    {"id":"chat-v3-v3-008","a":"윤슬","b":"히나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"과장님, 단원 여기죠?📚"},{"speaker":"b","text":"응! 문법 5과까지예용🐰"},{"speaker":"a","text":"요약 카드 묶을게요!🔖"}]},
    {"id":"chat-v3-v3-009","a":"수아","b":"하니","place":"desk","time":"day","lines":[{"speaker":"a","text":"전무님, 제안 기한 언제죠?"},{"speaker":"b","text":"금요일 오후 4시까지야!♡"},{"speaker":"a","text":"네, 일정 맞춰 올릴게요ㅎㅎ"}]},
    {"id":"chat-v3-v3-010","a":"아린","b":"도연","place":"desk","time":"all","lines":[{"speaker":"a","text":"도연님, 다크 색상 됐죠?"},{"speaker":"b","text":"네, 토큰 하나 바꿨어요☕"},{"speaker":"a","text":"대비 훨씬 편해졌네요!✨"}]},
    {"id":"chat-v3-v3-011","a":"미르","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"왜 오늘 4층이 더 조용해?"},{"speaker":"b","text":"회장님 오전 외근 중이세요!"},{"speaker":"a","text":"아, 그래서 조용했구나."}]},
    {"id":"chat-v3-v3-012","a":"민지","b":"나은","place":"desk","time":"evening","lines":[{"speaker":"a","text":"차장님, 연말 사진 고를까요?"},{"speaker":"b","text":"응, 다들 웃는 컷으로 골라!"},{"speaker":"a","text":"따뜻한 필름 톤 갈게요."}]},
    {"id":"chat-v3-v3-013","a":"유나","b":"이슬","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"이슬님! 회장님 커피 뭐죠?"},{"speaker":"b","text":"따뜻한 아메리카노 한 잔요."},{"speaker":"a","text":"제가요?! 아, 메모할게요!"}]},
    {"id":"chat-v3-v3-014","a":"수연","b":"하루","place":"pantry","time":"day","lines":[{"speaker":"a","text":"하루야, 겨울 장갑 뭐 사지?"},{"speaker":"b","text":"방풍 되고 터치 되는 걸로."},{"speaker":"a","text":"오케이, 딱 좋은 스펙이야!"}]},
    {"id":"chat-v3-v3-015","a":"가은","b":"하니","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"회장님 내일 보고 시간요."},{"speaker":"b","text":"아침 9시 반 전엔 준비해♡"},{"speaker":"a","text":"15분 여유 두고 잡을게요."}]},
    {"id":"chat-v3-v3-016","a":"유리","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"아린님, 글자 14픽셀 맞죠?"},{"speaker":"b","text":"네! 모바일 기준 맞췄어요🎨"},{"speaker":"a","text":"줄바꿈 체크 바로 갈게요✅"}]},
    {"id":"chat-v3-v3-017","a":"채원","b":"다온","place":"desk","time":"morning","lines":[{"speaker":"a","text":"다온님, 고객사 위험 항목요."},{"speaker":"b","text":"보안 조건 2건 적었어요😅"},{"speaker":"a","text":"감사해요, 제안서에 넣죠."}]},
    {"id":"chat-v3-v3-018","a":"미르","b":"수연","place":"rooftop","time":"evening","lines":[{"speaker":"a","text":"왜 해 질 녘엔 옥상에 와?"},{"speaker":"b","text":"노을 보면 머리가 맑아져!"},{"speaker":"a","text":"하늘 색이랑 기분이 이어져."}]},
    {"id":"chat-v3-v3-019","a":"이음","b":"하니","place":"desk","time":"day","lines":[{"speaker":"a","text":"전무님, 이 안건 끝난 거죠?"},{"speaker":"b","text":"응! 근거 맞으니 닫자♡"},{"speaker":"a","text":"감사합니다! 완료 체크요."}]},
    {"id":"chat-v3-v3-020","a":"다온","b":"지은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"부장님… 월말 표가 이상해요😅"},{"speaker":"b","text":"여기 반올림 자리 때문이죠."},{"speaker":"a","text":"앗, 바로 됐어요! 감사해요!"}]},
    {"id":"chat-v3-v3-021","a":"유나","b":"이음","place":"desk","time":"evening","lines":[{"speaker":"a","text":"이음님! 쪽지 같이 나눠요!"},{"speaker":"b","text":"제가 탭 붙일게요. 어서요."},{"speaker":"a","text":"덕분에 퇴근 전에 끝났어요!"}]},
    {"id":"chat-v3-v3-022","a":"서윤","b":"도연","place":"desk","time":"day","lines":[{"speaker":"a","text":"도연님, 빠른 재현 고마워요💜"},{"speaker":"b","text":"별말씀을요. 테스트 됐어요☕"},{"speaker":"a","text":"오늘 릴리스 마음이 놓이네요."}]},
    {"id":"chat-v3-v3-023","a":"이슬","b":"가은","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"가은님, 주문 정리 고마워요."},{"speaker":"b","text":"팀별 취향 적으니 편하죠."},{"speaker":"a","text":"덕분에 아침이 빨라졌어요!"}]},
    {"id":"chat-v3-v3-024","a":"하루","b":"이슬","place":"cafe","time":"day","lines":[{"speaker":"a","text":"이슬님, 텀블러 감사해요!"},{"speaker":"b","text":"깨끗이 헹궈 담아드렸어요."},{"speaker":"a","text":"역시 세심해요. 고마워요!"}]},
    {"id":"chat-v3-v3-025","a":"히나","b":"세린","place":"desk","time":"all","lines":[{"speaker":"a","text":"세린님, 오답 통계 고마워용🐰"},{"speaker":"b","text":"한자 오답 순위 뽑았어요!📊"},{"speaker":"a","text":"복습 퀴즈에 딱 맞네용♡"}]},
    {"id":"chat-v3-v3-026","a":"민지","b":"수연","place":"rooftop","time":"day","lines":[{"speaker":"a","text":"수연아, 삼각대 고마워!"},{"speaker":"b","text":"가벼운데 뭐! 하늘 예쁘다!"},{"speaker":"a","text":"덕분에 멋진 한 컷 건졌어!"}]},
    {"id":"chat-v3-v3-027","a":"수아","b":"채원","place":"desk","time":"evening","lines":[{"speaker":"a","text":"채원님, 3줄 요약 깔끔해요!"},{"speaker":"b","text":"과장님 기준 맞춰 적었어요."},{"speaker":"a","text":"바로 메일 보낼게요ㅎㅎ"}]},
    {"id":"chat-v3-v3-028","a":"나은","b":"하루","place":"pantry","time":"all","lines":[{"speaker":"a","text":"하루야, 보온병 잘 골랐어!"},{"speaker":"b","text":"입구 넓어 씻기 편하죠?"},{"speaker":"a","text":"응! 다들 따뜻한 차 마셔!"}]},
    {"id":"chat-v3-v3-029","a":"윤슬","b":"다온","place":"desk","time":"day","lines":[{"speaker":"a","text":"다온님, 통계 표 감사해요📚"},{"speaker":"b","text":"별거 아니에요… 됐나요?😅"},{"speaker":"a","text":"책갈피에 딱 적었어요!🔖"}]},
    {"id":"chat-v3-v3-030","a":"아린","b":"채원","place":"desk","time":"morning","lines":[{"speaker":"a","text":"채원님, 고객 메모 고마워요✨"},{"speaker":"b","text":"불편한 점만 추려왔어요."},{"speaker":"a","text":"첫 화면이 확 가벼워졌어요🎨"}]},
    {"id":"chat-v3-v3-031","a":"유리","b":"서윤","place":"desk","time":"all","lines":[{"speaker":"a","text":"리드님, 영향 범위 감사해요."},{"speaker":"b","text":"빠진 경로 같이 봐주세요💜"},{"speaker":"a","text":"검수 시간이 반 줄었어요✅"}]},
    {"id":"chat-v3-v3-032","a":"지은","b":"수아","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"과장님, 증빙 다 맞네요."},{"speaker":"b","text":"부장님 기준이 명확해서죠ㅎㅎ"},{"speaker":"a","text":"월말 결산 깔끔히 끝났어요."}]},
    {"id":"chat-v3-v3-033","a":"미르","b":"하니","place":"desk","time":"all","lines":[{"speaker":"a","text":"하니, 맥락 이어줘서 고마워."},{"speaker":"b","text":"나도 미르 덕에 잘 보였어♡"},{"speaker":"a","text":"같이 찾으니 빠르네. 헤헤."}]},
    {"id":"chat-v3-v3-034","a":"세린","b":"윤슬","place":"desk","time":"day","lines":[{"speaker":"a","text":"윤슬님! 자료 딱이에요!✨"},{"speaker":"b","text":"목차별로 묶으니 편하죠?📚"},{"speaker":"a","text":"최고예요! 바로 실험해요!"}]},
    {"id":"chat-v3-v3-035","a":"유나","b":"민지","place":"desk","time":"morning","lines":[{"speaker":"a","text":"선배님! 행사 사진 감사해요!"},{"speaker":"b","text":"네 웃는 컷으로 잘 골랐지!"},{"speaker":"a","text":"제가요?! 에이, 감사해요!"}]},
    {"id":"chat-v3-v3-036","a":"유리","b":"도연","place":"desk","time":"day","lines":[{"speaker":"b","text":"책임님, 스크롤 수정했어요☕"},{"speaker":"a","text":"모바일 390폭에선 어때요?"},{"speaker":"b","text":"여백 0으로 통과했어요!"},{"speaker":"a","text":"확인 완료! PASS 드려요✅"}]},
    {"id":"chat-v3-v3-037","a":"서윤","b":"아린","place":"desk","time":"morning","lines":[{"speaker":"a","text":"아린님, 카드 구조 깔끔해요💜"},{"speaker":"b","text":"안내 문구 한 줄 줄였어요✨"},{"speaker":"a","text":"모바일서도 한눈에 보여요."}]},
    {"id":"chat-v3-v3-038","a":"하니","b":"유나","place":"desk","time":"day","lines":[{"speaker":"a","text":"유나야, 태그 정확해졌네♡"},{"speaker":"b","text":"제가요?! 이제 안 헷갈려요!"},{"speaker":"a","text":"금방 늘었어, 아주 든든해!"}]},
    {"id":"chat-v3-v3-039","a":"수아","b":"채원","place":"desk","time":"evening","lines":[{"speaker":"a","text":"채원님, 미팅안 잘 봤어요."},{"speaker":"b","text":"빠진 조건 없나요, 과장님?"},{"speaker":"a","text":"담당자 칸까지 완벽하네요ㅎㅎ"}]},
    {"id":"chat-v3-v3-040","a":"히나","b":"윤슬","place":"desk","time":"all","lines":[{"speaker":"a","text":"윤슬아, 단어 카드 좋아용🐰"},{"speaker":"b","text":"예문도 쉬운 걸로 골랐어요!🔖"},{"speaker":"a","text":"회장님도 쏙 외우시겠어용♡"}]},
    {"id":"chat-v3-v3-041","a":"지은","b":"하루","place":"desk","time":"day","lines":[{"speaker":"a","text":"하루 대리, 비교표 깔끔해요."},{"speaker":"b","text":"유지비까지 다 넣었어요."},{"speaker":"a","text":"이번 달 예산 통과예요."}]},
    {"id":"chat-v3-v3-042","a":"세린","b":"유리","place":"desk","time":"morning","lines":[{"speaker":"a","text":"책임님! 예외 5건 넣었어요📊"},{"speaker":"b","text":"빈 배열 케이스도 넣었네요."},{"speaker":"a","text":"이제 PASS 각 맞죠?!✨"},{"speaker":"b","text":"네, 확인 완료! PASS✅"}]},
    {"id":"chat-v3-v3-043","a":"아린","b":"히나","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"과장님, 퀴즈 버튼 고쳤어요🎨"},{"speaker":"b","text":"눌러볼게용! 오, 큼직하네용🐰"},{"speaker":"a","text":"오답 복습도 더 편해졌죠?✨"}]},
    {"id":"chat-v3-v3-044","a":"가은","b":"이음","place":"desk","time":"all","lines":[{"speaker":"a","text":"이음님, 12월 일정 봤어요."},{"speaker":"b","text":"빠진 회의 날짜 없었나요?"},{"speaker":"a","text":"네, 이동 시간도 완벽해요."}]},
    {"id":"chat-v3-v3-045","a":"이슬","b":"아린","place":"cafe","time":"day","lines":[{"speaker":"a","text":"아린님, 겨울 메뉴판 어때요?"},{"speaker":"b","text":"여백 넓혀 훨씬 따뜻해요!✨"},{"speaker":"a","text":"크리스마스 분위기 나죠?"}]},
    {"id":"chat-v3-v3-046","a":"민지","b":"유리","place":"desk","time":"all","lines":[{"speaker":"a","text":"유리님, 배너 크기 맞죠?"},{"speaker":"b","text":"글자 잘림 없이 딱 맞아요✅"},{"speaker":"a","text":"후련하네요! 바로 올릴게요!"}]},
    {"id":"chat-v3-v3-047","a":"하니","b":"서윤","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"서윤아, 배포 범위 딱이야♡"},{"speaker":"b","text":"기존 데이터 경로 보존했어요💜"},{"speaker":"a","text":"회장님께 이대로 보고하자!"}]},
    {"id":"chat-v3-v3-048","a":"도연","b":"세린","place":"desk","time":"morning","lines":[{"speaker":"a","text":"세린님, 자동화 코드 봤어요☕"},{"speaker":"b","text":"어때요?! 속도 빠르죠?!✨"},{"speaker":"a","text":"좋아요, 예외 1줄만 추가요."}]},
    {"id":"chat-v3-v3-049","a":"지은","b":"다온","place":"desk","time":"day","lines":[{"speaker":"a","text":"다온님, 리스크 표 봤어요."},{"speaker":"b","text":"반대 근거 3개 붙였어요😅"},{"speaker":"a","text":"대안까지 적어 아주 좋네요."}]},
    {"id":"chat-v3-v3-050","a":"나은","b":"수연","place":"pantry","time":"morning","lines":[{"speaker":"a","text":"수연아, 러닝 코스 잘 짰어."},{"speaker":"b","text":"언니, 미끄러운 길 뺐어요!"},{"speaker":"a","text":"안전 제일! 잘 짰네, 합격!"}]},
    {"id":"chat-v3-v3-051","a":"미르","b":"이음","place":"desk","time":"evening","lines":[{"speaker":"a","text":"이음, 태그 규칙이 선명해졌네."},{"speaker":"b","text":"날짜순으로 맞추니 편해요."},{"speaker":"a","text":"어제보다 헷갈림이 줄었어."}]},
    {"id":"chat-v3-v3-052","a":"아린","b":"유리","place":"desk","time":"all","lines":[{"speaker":"a","text":"유리님, 말줄임 어때요?🎨"},{"speaker":"b","text":"긴 제목 넣어도 안 겹쳐요✅"},{"speaker":"a","text":"다행이다! 한결 숨 쉬네요✨"}]},
    {"id":"chat-v3-v3-053","a":"나은","b":"이슬","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"이슬님, 오늘 유난히 춥죠?"},{"speaker":"b","text":"맞아요, 목도리 꼭 챙기세요!"},{"speaker":"a","text":"따뜻한 유자차 한 잔 주세요!"}]},
    {"id":"chat-v3-v3-054","a":"민지","b":"이슬","place":"cafe","time":"day","lines":[{"speaker":"a","text":"이슬님, 트리 조명 예뻐요!🎄"},{"speaker":"b","text":"12월이라 일찍 켜뒀답니다."},{"speaker":"a","text":"겨울 영화 한 장면 같아요!"}]},
    {"id":"chat-v3-v3-055","a":"윤슬","b":"이슬","place":"cafe","time":"day","lines":[{"speaker":"a","text":"이슬님, 창밖 첫눈 와요!⛄"},{"speaker":"b","text":"어머, 하얗게 내리네요!"},{"speaker":"a","text":"차 마시며 책 읽어야죠📚"}]},
    {"id":"chat-v3-v3-056","a":"하니","b":"나은","place":"pantry","time":"morning","lines":[{"speaker":"a","text":"월요 아침부터 왜 이리 추워♡"},{"speaker":"b","text":"겨울이잖아! 따뜻한 물 마셔."},{"speaker":"a","text":"나은이 옆이라 포근하네♡"}]},
    {"id":"chat-v3-v3-057","a":"수연","b":"민지","place":"rooftop","time":"day","lines":[{"speaker":"a","text":"금요일 점심! 뭐 먹을까?!"},{"speaker":"b","text":"따뜻한 칼국수 어때?"},{"speaker":"a","text":"완전 좋지! 바로 출발하자!"}]},
    {"id":"chat-v3-v3-058","a":"다온","b":"윤슬","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"윤슬님, 주말에 눈 온대요😅"},{"speaker":"b","text":"집서 귤 까며 책 읽어야죠🍊"},{"speaker":"a","text":"그 계획… 위험이 0%네요!"}]},
    {"id":"chat-v3-v3-059","a":"미르","b":"민지","place":"lounge","time":"all","lines":[{"speaker":"a","text":"왜 금요일엔 다 표정이 밝아?"},{"speaker":"b","text":"주말 쉼표가 코앞이라 그래."},{"speaker":"a","text":"달력이랑 기분이 연결되네."}]},
    {"id":"chat-v3-v3-060","a":"하루","b":"나은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"언니, 감기 조심해야 해."},{"speaker":"b","text":"응, 목도리 단단히 했어!"},{"speaker":"a","text":"배도라지차 챙겨왔어, 마셔."}]},
    {"id":"chat-v3-v3-061","a":"유나","b":"가은","place":"desk","time":"day","lines":[{"speaker":"a","text":"가은님! 회장님 웃으셔요!"},{"speaker":"b","text":"네, 아침부터 환하셨죠."},{"speaker":"a","text":"저까지 일할 맛 나요! 헤헤."}]},
    {"id":"chat-v3-v3-062","a":"히나","b":"수연","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"수연아, 연말 계획 있용?🎄"},{"speaker":"b","text":"겨울 바다 기차 여행 가요!"},{"speaker":"a","text":"낭만상 백점이네용! 부러워용🐰"}]},
    {"id":"chat-v3-v3-063","a":"지은","b":"하루","place":"cafe","time":"evening","lines":[{"speaker":"a","text":"오늘 25일 월급날이네요."},{"speaker":"b","text":"부장님도 맛난 저녁 드세요."},{"speaker":"a","text":"따뜻한 국밥 먹으려구요."}]},
    {"id":"chat-v3-v3-064","a":"서윤","b":"도연","place":"rooftop","time":"day","lines":[{"speaker":"a","text":"점심 바람이 제법 차네요💜"},{"speaker":"b","text":"패딩 꺼낼 때가 됐어요☕"},{"speaker":"a","text":"날 차니 따뜻하게 입어요."}]},
    {"id":"chat-v3-v3-065","a":"세린","b":"아린","place":"lounge","time":"all","lines":[{"speaker":"a","text":"아린님! 이제 12월이에요!"},{"speaker":"b","text":"올해도 꽉 채워 보냈네요✨"},{"speaker":"a","text":"내년에도 실험 많이 해요!📊"}]},
    {"id":"chat-v3-v3-066","a":"수아","b":"나은","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"언니, 수연이가 그림 줬대요!"},{"speaker":"b","text":"응, 개구리 그림 넘 따뜻해."},{"speaker":"a","text":"수현이가 테두리 도와줬대요ㅎㅎ"}]},
    {"id":"chat-v3-v3-067","a":"채원","b":"하루","place":"desk","time":"morning","lines":[{"speaker":"a","text":"하루 대리님, 가습기 좋네요."},{"speaker":"b","text":"세척 편한 걸로 골랐어요."},{"speaker":"a","text":"겨울 사무실 필수품이군요."}]},
    {"id":"chat-v3-v3-068","a":"유리","b":"미르","place":"lounge","time":"day","lines":[{"speaker":"a","text":"미르님, 첫눈 좋아해요?"},{"speaker":"b","text":"응, 세상이 조용해져서 좋아."},{"speaker":"a","text":"맞아요, 마음도 차분해지죠."}]},
    {"id":"chat-v3-v3-069","a":"이음","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"유나님, 오후 3시라 졸려요."},{"speaker":"b","text":"저두요! 잠깐 스트레칭해요!"},{"speaker":"a","text":"기지개 켜고 물 마시고 와요."}]},
    {"id":"chat-v3-v3-070","a":"하니","b":"히나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"월요일인데 왜 이리 활기차?"},{"speaker":"b","text":"일찍 잤거든용! 백점이죵🐰"},{"speaker":"a","text":"좋아, 이번 주도 잘 해보자♡"}]},
    {"id":"chat-v3-v3-071","a":"이슬","b":"히나","place":"cafe","time":"day","lines":[{"speaker":"a","text":"과장님, 딸기 스콘 나왔어요."},{"speaker":"b","text":"와아! 이슬님 센스 최고예용🐰"},{"speaker":"a","text":"나은 차장님과 나눠 드세요!"}]},
    {"id":"chat-v3-v3-072","a":"나은","b":"하니","place":"desk","time":"evening","lines":[{"speaker":"a","text":"하니야, 군고구마 가져왔어."},{"speaker":"b","text":"어머! 나은이 최고♡ 고마워!"},{"speaker":"a","text":"식기 전에 따끈할 때 먹어!"}]},
    {"id":"chat-v3-v3-073","a":"하루","b":"지은","place":"desk","time":"all","lines":[{"speaker":"a","text":"부장님, 월급날 마카롱요."},{"speaker":"b","text":"오, 달지 않고 담백하네요!"},{"speaker":"a","text":"부장님 취향 딱 맞을 거랬죠."}]},
    {"id":"chat-v3-v3-074","a":"세린","b":"아린","place":"pantry","time":"day","lines":[{"speaker":"a","text":"아린님! 겨울 귤 왔어요!🍊"},{"speaker":"b","text":"와, 색깔도 너무 예쁜데요?✨"},{"speaker":"a","text":"비타민 채우고 오후 힘내요!"}]},
    {"id":"chat-v3-v3-075","a":"도연","b":"서윤","place":"desk","time":"evening","lines":[{"speaker":"a","text":"리드님, 야근용 호두과자요☕"},{"speaker":"b","text":"고마워요! 딱 출출했어요💜"},{"speaker":"a","text":"따뜻할 때 드시고 마쳐요."}]},
    {"id":"chat-v3-v3-076","a":"민지","b":"히나","place":"pantry","time":"all","lines":[{"speaker":"a","text":"히나야, 슈톨렌 먹어봐🍰"},{"speaker":"b","text":"크리스마스 빵이네용! 신나용🐰"},{"speaker":"a","text":"겨울 간식은 나눠야 제맛!"}]},
    {"id":"chat-v3-v3-077","a":"수아","b":"유나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"유나님, 샌드위치 남았어요."},{"speaker":"b","text":"제가요?! 잘 먹을게요!"},{"speaker":"a","text":"아침 거르지 말고 먹어요ㅎㅎ"}]},
    {"id":"chat-v3-v3-078","a":"가은","b":"이음","place":"desk","time":"evening","lines":[{"speaker":"a","text":"이음님, 차랑 쿠키 챙겼어요."},{"speaker":"b","text":"고마워요! 쉬고 닫을게요."},{"speaker":"a","text":"무리 말고 천천히 정리해요."}]},
    {"id":"chat-v3-v3-079","a":"유리","b":"세린","place":"lounge","time":"all","lines":[{"speaker":"a","text":"세린님, 초콜릿 드세요."},{"speaker":"b","text":"우와! 당 충전 최고예요!✨"},{"speaker":"a","text":"오후 검수도 깔끔히 가봅시다✅"}]},
    {"id":"chat-v3-v3-080","a":"다온","b":"채원","place":"desk","time":"day","lines":[{"speaker":"a","text":"채원님… 호빵 드실래요?😅"},{"speaker":"b","text":"오, 겨울엔 단팥 호빵이죠!"},{"speaker":"a","text":"뜨거우니 천천히 드세요…"}]},
    {"id":"chat-v3-v3-081","a":"수연","b":"윤슬","place":"pantry","time":"morning","lines":[{"speaker":"a","text":"윤슬님! 코코아 타왔어요!"},{"speaker":"b","text":"향이 달콤해요! 감사해요📚"},{"speaker":"a","text":"손 녹이고 기운차게 시작해요!"}]},
    {"id":"chat-v3-v3-082","a":"지은","b":"나은","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"차장님, 붕어빵 사 왔어요."},{"speaker":"b","text":"어머, 팥·슈크림 다 있네!"},{"speaker":"a","text":"따뜻할 때 팬트리에서 드세요."}]},
    {"id":"chat-v3-v3-083","a":"아린","b":"도연","place":"desk","time":"day","lines":[{"speaker":"a","text":"도연님, 마들렌 두고 갈게요✨"},{"speaker":"b","text":"감사해요. 커피랑 딱이겠어요☕"},{"speaker":"a","text":"식곤증 날리고 화이팅해요!🎨"}]},
    {"id":"chat-v3-v3-084","a":"미르","b":"민지","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"민지, 이 캐러멜 왜 인기야?"},{"speaker":"b","text":"먹어봐, 기분 풀리는 맛이지?"},{"speaker":"a","text":"난 구경만. 웃음은 이어지네."}]},
    {"id":"chat-v3-v3-085","a":"하니","b":"수아","place":"desk","time":"evening","lines":[{"speaker":"a","text":"수아씨! 약과 두고 갈게♡"},{"speaker":"b","text":"앗, 전무님! 잘 먹을게요ㅎㅎ"},{"speaker":"a","text":"야근은 딱 30분만 하고 가!"}]},
    {"id":"chat-v3-v3-086","a":"하루","b":"수연","place":"desk","time":"morning","lines":[{"speaker":"a","text":"운동 전에 먹으라고 에너지바."},{"speaker":"b","text":"역시 하루! 견과류 많네요!"},{"speaker":"a","text":"든든한 걸로 골라 왔지."}]},
    {"id":"chat-v3-v3-087","a":"유나","b":"윤슬","place":"lounge","time":"day","lines":[{"speaker":"a","text":"윤슬님, 수연이 사탕이에요!"},{"speaker":"b","text":"어머, 그림까지 그려줬네요!🔖"},{"speaker":"a","text":"꼬마 손님이 응원하고 갔어요!"}]},
    {"id":"chat-v3-v3-088","a":"지은","b":"이슬","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"이슬님 라떼 아트는 백점요."},{"speaker":"b","text":"하트 예뻐서 기분 좋아요!"},{"speaker":"a","text":"오늘도 향긋한 시작이에요."}]},
    {"id":"chat-v3-v3-089","a":"하니","b":"가은","place":"desk","time":"evening","lines":[{"speaker":"a","text":"가은님 덕에 회의 깔끔했어♡"},{"speaker":"b","text":"회장님께서도 만족하셨어요."},{"speaker":"a","text":"우리 비서실 호흡 최고야!"}]},
    {"id":"chat-v3-v3-090","a":"서윤","b":"유리","place":"desk","time":"day","lines":[{"speaker":"a","text":"책임님 덕에 살았어요💜"},{"speaker":"b","text":"원칙대로 확인했을 뿐이죠✅"},{"speaker":"a","text":"모바일 예외 진짜 귀했어요!"}]},
    {"id":"chat-v3-v3-091","a":"도연","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"아린님 화면, 회장님 칭찬요."},{"speaker":"b","text":"정말요?! 보람 있네요✨"},{"speaker":"a","text":"보기 편하다고 말씀하셨어요☕"}]},
    {"id":"chat-v3-v3-092","a":"나은","b":"히나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"히나야, 어제 수업 최고였어!"},{"speaker":"b","text":"헤헤♡ 칭찬에 신나용!🐰"},{"speaker":"a","text":"오늘은 제때 퇴근해서 쉬자!"}]},
    {"id":"chat-v3-v3-093","a":"수아","b":"유나","place":"lounge","time":"day","lines":[{"speaker":"a","text":"유나님, 금요 마감 깔끔해요!"},{"speaker":"b","text":"다 과장님이 가르쳐준 덕이죠!"},{"speaker":"a","text":"주말 쉬고 월요일에 봐요ㅎㅎ"}]},
    {"id":"chat-v3-v3-094","a":"하루","b":"다온","place":"desk","time":"evening","lines":[{"speaker":"a","text":"다온님, 시나리오 탄탄해요."},{"speaker":"b","text":"아직 부족하지만 감사합니다😅"},{"speaker":"a","text":"회장님도 든든하다고 하셨어요."}]},
    {"id":"chat-v3-v3-095","a":"민지","b":"수연","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"이번 답사 영상 최고였어!"},{"speaker":"b","text":"네 편집이 기가 막혔지!"},{"speaker":"a","text":"우리 콤비, 연말상 감이야!"}]},
    {"id":"chat-v3-v3-096","a":"세린","b":"도연","place":"desk","time":"day","lines":[{"speaker":"a","text":"도연님, 금방 풀렸네요!✨"},{"speaker":"b","text":"세린님 가설이 명확했어요☕"},{"speaker":"a","text":"3층 자동화 듀오 최고!📊"}]},
    {"id":"chat-v3-v3-097","a":"윤슬","b":"히나","place":"desk","time":"evening","lines":[{"speaker":"a","text":"회장님이 퀴즈 재밌대요📚"},{"speaker":"b","text":"정말용?! 선생님 신나용!🐰"},{"speaker":"a","text":"내일 단어장도 바로 엮을게요🔖"}]},
    {"id":"chat-v3-v3-098","a":"채원","b":"수아","place":"desk","time":"morning","lines":[{"speaker":"a","text":"과장님, 고객사가 고맙대요."},{"speaker":"b","text":"네?! 아… 헤헤ㅎㅎ 다행요!"},{"speaker":"a","text":"기한 지켜주신 덕분입니다."}]},
    {"id":"chat-v3-v3-099","a":"이음","b":"서윤","place":"desk","time":"all","lines":[{"speaker":"a","text":"선배, 오늘 정리 선명해요!"},{"speaker":"b","text":"이음이가 잘 이어준 덕이야💜"},{"speaker":"a","text":"히히, 다음 기록도 맡기세요!"}]},
    {"id":"chat-v3-v3-100","a":"미르","b":"유나","place":"lounge","time":"day","lines":[{"speaker":"a","text":"유나, 이젠 당황도 안 하네."},{"speaker":"b","text":"저도 어엿한 4층 사원이죠!"},{"speaker":"a","text":"성장 속도가 보여. 헤헤."}]},
    {"id":"chat-v3-v3-101","a":"나은","b":"지은","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"부장님, 이번 결산 딱이네!"},{"speaker":"b","text":"차장님 챙겨주신 덕이에요."},{"speaker":"a","text":"12월 마감도 같이 하자!"}]},
    {"id":"chat-v3-v3-102","a":"아린","b":"채원","place":"desk","time":"all","lines":[{"speaker":"a","text":"채원님 번역표 예술이에요🎨"},{"speaker":"b","text":"도움이 됐다니 보람차네요!"},{"speaker":"a","text":"UX 작업이 술술 풀려요!✨"}]},
    {"id":"chat-v3-v3-103","a":"하니","b":"유나","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"회장님이 유나 칭찬하셨어♡"},{"speaker":"b","text":"제가요?! 진짜요?! 세상에!"},{"speaker":"a","text":"응! 정리 빠르다고 하셨어!"}]},
    {"id":"chat-v3-v3-104","a":"유리","b":"도연","place":"desk","time":"evening","lines":[{"speaker":"a","text":"이번 달 버그 0건 최고!✅"},{"speaker":"b","text":"책임님이 잡아주신 덕이죠☕"},{"speaker":"a","text":"내일도 빈틈없이 가봅시다."}]},
    {"id":"chat-v3-v3-105","a":"이슬","b":"다온","place":"cafe","time":"day","lines":[{"speaker":"b","text":"이슬님… 오늘 기운 없어요😅"},{"speaker":"a","text":"따뜻한 바닐라 라떼 드릴게요."},{"speaker":"b","text":"달달해서 살겠어요. 감사해요."}]},
    {"id":"chat-v3-v3-106","a":"나은","b":"수아","place":"desk","time":"evening","lines":[{"speaker":"a","text":"수아야, 저녁 거르지 마."},{"speaker":"b","text":"메일 하나만 보내고 갈게요ㅎㅎ"},{"speaker":"a","text":"내일 해! 몸부터 챙겨!"}]},
    {"id":"chat-v3-v3-107","a":"서윤","b":"도연","place":"desk","time":"evening","lines":[{"speaker":"b","text":"리드님, 원인이 안 보여요☕"},{"speaker":"a","text":"잠깐 쉬고 차 마시고 와요💜"},{"speaker":"b","text":"네… 바람 쐬면 보일 거예요."}]},
    {"id":"chat-v3-v3-108","a":"하니","b":"이음","place":"lounge","time":"evening","lines":[{"speaker":"b","text":"전무님… 기록이 밀렸어요."},{"speaker":"a","text":"괜찮아, 남은 건 내일 하자♡"},{"speaker":"b","text":"네… 들으니 마음이 놓여요."}]},
    {"id":"chat-v3-v3-109","a":"민지","b":"하루","place":"pantry","time":"all","lines":[{"speaker":"b","text":"오늘따라 집중이 영 안 되네."},{"speaker":"a","text":"월요병엔 달달한 차가 약이야."},{"speaker":"b","text":"카메라 내리니 다정하네."}]},
    {"id":"chat-v3-v3-110","a":"지은","b":"유나","place":"desk","time":"day","lines":[{"speaker":"b","text":"부장님, 영수증 번호 틀렸죠…"},{"speaker":"a","text":"고치면 되니 놀라지 마세요."},{"speaker":"b","text":"휴… 다행이에요! 수정할게요!"}]},
    {"id":"chat-v3-v3-111","a":"히나","b":"윤슬","place":"pantry","time":"evening","lines":[{"speaker":"b","text":"과장님, 요약 자꾸 길어져요😢"},{"speaker":"a","text":"윤슬아, 두 줄이면 돼용♡"},{"speaker":"b","text":"네! 한결 가벼워진 기분요🔖"}]},
    {"id":"chat-v3-v3-112","a":"아린","b":"세린","place":"rooftop","time":"day","lines":[{"speaker":"b","text":"실험 결과가 아쉽게 나왔어요…"},{"speaker":"a","text":"실패 데이터도 귀한 단서죠✨"},{"speaker":"b","text":"맞아요! 다시 힘 났어요!"}]},
    {"id":"chat-v3-v3-113","a":"가은","b":"채원","place":"cafe","time":"morning","lines":[{"speaker":"b","text":"아침부터 감기 기운이 도네요."},{"speaker":"a","text":"물 자주 드시고 일찍 가세요."},{"speaker":"b","text":"배려 감사해요, 가은님."}]},
    {"id":"chat-v3-v3-114","a":"수연","b":"다온","place":"rooftop","time":"all","lines":[{"speaker":"b","text":"실수할까 봐 자꾸 긴장돼요😅"},{"speaker":"a","text":"옥상 바람 쐬고 기분 풀어요!"},{"speaker":"b","text":"바람 쐬니 한결 숨이 트여요."}]},
    {"id":"chat-v3-v3-115","a":"유리","b":"도연","place":"desk","time":"evening","lines":[{"speaker":"b","text":"또 놓친 예외가 있었네요…"},{"speaker":"a","text":"미리 찾았으니 다행인 거죠✅"},{"speaker":"b","text":"말씀 들으니 든든하네요☕"}]},
    {"id":"chat-v3-v3-116","a":"미르","b":"이음","place":"lounge","time":"all","lines":[{"speaker":"b","text":"하루가 너무 빨리 지나가요."},{"speaker":"a","text":"지금 잠깐 소파에 앉아 쉬어."},{"speaker":"b","text":"고마워요 미르님, 편해져요."}]},
    {"id":"chat-v3-v3-117","a":"나은","b":"민지","place":"pantry","time":"morning","lines":[{"speaker":"b","text":"늦게 자서 눈이 뻑뻑해요."},{"speaker":"a","text":"따뜻한 차 들고 눈 감아요!"},{"speaker":"b","text":"역시 차장님 케어가 최고예요."}]},
    {"id":"chat-v3-v3-118","a":"하루","b":"유나","place":"desk","time":"day","lines":[{"speaker":"b","text":"전화 문의가 너무 많아요…"},{"speaker":"a","text":"유자차 한 잔 타 줄게요."},{"speaker":"b","text":"고마워요 대리님! 목 풀려요!"}]},
    {"id":"chat-v3-v3-119","a":"서윤","b":"아린","place":"desk","time":"evening","lines":[{"speaker":"b","text":"간격이 맘에 안 들어요…"},{"speaker":"a","text":"충분히 예뻐요. 내일 봐요💜"},{"speaker":"b","text":"리드님 말에 마음이 놓여요✨"}]},
    {"id":"chat-v3-v3-120","a":"하니","b":"나은","place":"desk","time":"all","lines":[{"speaker":"b","text":"오늘따라 어깨가 좀 뻐근하네."},{"speaker":"a","text":"오늘은 내 몫까지 내가 할게♡"},{"speaker":"b","text":"고마워 하니야, 잠깐 쉴게!"}]},
    {"id":"chat-v3-v3-121","a":"가은","b":"유나","place":"desk","time":"morning","lines":[{"speaker":"b","text":"아침부터 메모가 산더미예요…"},{"speaker":"a","text":"반은 제가 나눠서 볼게요."},{"speaker":"b","text":"정말요?! 가은님뿐이에요!"}]},
    {"id":"chat-v3-v3-122","a":"수연","b":"이슬","place":"cafe","time":"day","lines":[{"speaker":"a","text":"이슬님, 오늘도 아이스요!"},{"speaker":"b","text":"한겨울에도 얼죽아시네요!"},{"speaker":"a","text":"열정이 뜨거워서 괜찮아요!"}]},
    {"id":"chat-v3-v3-123","a":"하니","b":"히나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"오늘 지각할 뻔했지, 히나?♡"},{"speaker":"b","text":"あれ？😳 1분 전 세이프예용🐰"},{"speaker":"a","text":"선생님 지각은 범위 밖이야♡"}]},
    {"id":"chat-v3-v3-124","a":"민지","b":"하루","place":"lounge","time":"all","lines":[{"speaker":"a","text":"눈사람 무드등, 너무 예쁘지?"},{"speaker":"b","text":"귀엽긴 한데 건전지 3개야."},{"speaker":"a","text":"컷! 또 현실 계산 들어왔네!"}]},
    {"id":"chat-v3-v3-125","a":"미르","b":"수연","place":"rooftop","time":"day","lines":[{"speaker":"a","text":"왜 추운데 자꾸 밖으로 나가?"},{"speaker":"b","text":"겨울 공기가 제일 상쾌하거든!"},{"speaker":"a","text":"추위랑 상쾌가 연결되네."}]},
    {"id":"chat-v3-v3-126","a":"유리","b":"도연","place":"desk","time":"evening","lines":[{"speaker":"b","text":"책임님, 이번엔 완벽해요☕"},{"speaker":"a","text":"제가 또 깨러 가도 되나요?✅"},{"speaker":"b","text":"어… 1분만 더 볼게요."}]},
    {"id":"chat-v3-v3-127","a":"나은","b":"하니","place":"pantry","time":"all","lines":[{"speaker":"a","text":"커피 두 잔째지, 하니야?"},{"speaker":"b","text":"어머, 들켰네! 이번만 봐줘♡"},{"speaker":"a","text":"다음 잔은 보리차로 압수야!"}]},
    {"id":"chat-v3-v3-128","a":"가은","b":"유나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"유나님, 보드 색 맞췄네요."},{"speaker":"b","text":"월요일은 민트색으로 정했어요!"},{"speaker":"a","text":"기분까지 상큼해 보이네요."}]},
    {"id":"chat-v3-v3-129","a":"미르","b":"유나","place":"lounge","time":"day","lines":[{"speaker":"a","text":"유나, '제가요?!' 안 하네?"},{"speaker":"b","text":"이제 저도 프로 사원인걸요!"},{"speaker":"a","text":"방금 말투 선배 같아. 헤헤."}]},
    {"id":"chat-v3-v3-130","a":"민지","b":"유나","place":"desk","time":"evening","lines":[{"speaker":"a","text":"유나야, 퇴근 전 표정 컷!"},{"speaker":"b","text":"선배님! 퇴근 땐 찍지 마요!"},{"speaker":"a","text":"알겠어, 눈빛만 저장할게!"}]},
    {"id":"chat-v3-v3-131","a":"히나","b":"민지","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"민지야, 토끼 귀도 찍어용🐰"},{"speaker":"b","text":"브이! 베스트 컷 확보!"},{"speaker":"a","text":"회장님께도 자랑할래용♡"}]},
    {"id":"chat-v3-v3-132","a":"수아","b":"하루","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"하루야, 아침부터 쇼핑몰 봐?"},{"speaker":"b","text":"회의실 의자 가격 비교 중."},{"speaker":"a","text":"역시 직업병은 못 속여ㅎㅎ"}]},
    {"id":"chat-v3-v3-133","a":"지은","b":"하루","place":"desk","time":"day","lines":[{"speaker":"b","text":"부장님, 월급날 조용하네요."},{"speaker":"a","text":"회식 날만 기다린 거 아니죠?"},{"speaker":"b","text":"다음 회식 때 말씀드릴게요."}]},
    {"id":"chat-v3-v3-134","a":"채원","b":"도연","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"도연님, 커피 몇 잔째죠?"},{"speaker":"b","text":"음… 세 번째 빌드 중이에요☕"},{"speaker":"a","text":"저녁엔 디카페인 추천합니다."}]},
    {"id":"chat-v3-v3-135","a":"서윤","b":"아린","place":"desk","time":"all","lines":[{"speaker":"a","text":"아린님, 또 1픽셀 옮겼죠?💜"},{"speaker":"b","text":"어떻게 아셨어요?! 최고✨"},{"speaker":"a","text":"커밋 줄 수 보고 알았어요."}]},
    {"id":"chat-v3-v3-136","a":"세린","b":"윤슬","place":"rooftop","time":"morning","lines":[{"speaker":"a","text":"윤슬님! 책탑이 자랐어요?!📚"},{"speaker":"b","text":"연말 독서 목록 추가하다가요🔖"},{"speaker":"a","text":"책 정리도 자동화 각예요!✨"}]},
    {"id":"chat-v3-v3-137","a":"미르","b":"이음","place":"lounge","time":"all","lines":[{"speaker":"a","text":"이음, 머그컵도 색인 붙여?"},{"speaker":"b","text":"아뇨, 컵은 그냥 써요."},{"speaker":"a","text":"다행이네. 놀랐어. 헤헤."}]},
    {"id":"chat-v3-v3-138","a":"지은","b":"하니","place":"desk","time":"evening","lines":[{"speaker":"b","text":"어제 회식 진짜 즐거웠지♡"},{"speaker":"a","text":"건배사는 비공식 기록입니다."},{"speaker":"b","text":"회장님 칭찬한 건 들었어♡"}]},
    {"id":"chat-v3-v3-139","a":"하니","b":"지은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"지은 부장, 새 툴 쓰자!"},{"speaker":"b","text":"전무님, 구독료부터 보시죠."},{"speaker":"a","text":"무료 체험 2주만 먼저 하자!"},{"speaker":"b","text":"2주 검증 후 결정해요."}]},
    {"id":"chat-v3-v3-140","a":"서윤","b":"아린","place":"desk","time":"day","lines":[{"speaker":"a","text":"오류 코드도 화면에 넣어요."},{"speaker":"b","text":"사용자는 쉬운 안내만 원해요✨"},{"speaker":"a","text":"접기 아래에 코드만 둘까요?"},{"speaker":"b","text":"둘 다 살리는 좋은 안이네요🎨"}]},
    {"id":"chat-v3-v3-141","a":"세린","b":"유리","place":"desk","time":"evening","lines":[{"speaker":"a","text":"이 기능 바로 띄워봐요!✨"},{"speaker":"b","text":"회귀 검증 끝나야 돼요."},{"speaker":"a","text":"오늘 안으로 표 채워올게요!"},{"speaker":"b","text":"확인되면 바로 PASS요✅"}]},
    {"id":"chat-v3-v3-142","a":"수연","b":"하루","place":"lounge","time":"all","lines":[{"speaker":"a","text":"이번 주말 캠핑 바로 가자!"},{"speaker":"b","text":"잠깐, 방한 장비부터 보자."},{"speaker":"a","text":"필수품 3개만 빨리 골라줘!"},{"speaker":"b","text":"좋아, 그거 챙기면 출발하자."}]},
    {"id":"chat-v3-v3-143","a":"하니","b":"아린","place":"desk","time":"day","lines":[{"speaker":"a","text":"새 배너 홈 위에 크게 넣자."},{"speaker":"b","text":"전무님, 첫 화면이 꽉 차요."},{"speaker":"a","text":"높이 반만 줄이고 여백 주자♡"},{"speaker":"b","text":"네! 한결 시원하게 맞출게요✨"}]},
    {"id":"chat-v3-v3-144","a":"나은","b":"히나","place":"pantry","time":"morning","lines":[{"speaker":"b","text":"야간 문제 20개 낼래용!"},{"speaker":"a","text":"히나야, 10개만 하고 쉬어."},{"speaker":"b","text":"12개만 채우면 안 돼용?"},{"speaker":"a","text":"좋아, 대신 6시엔 꼭 퇴근!"}]},
    {"id":"chat-v3-v3-145","a":"채원","b":"서윤","place":"desk","time":"day","lines":[{"speaker":"a","text":"고객이 버튼 이동 원해요."},{"speaker":"b","text":"기존 동선이 다 바뀌어요💜"},{"speaker":"a","text":"그럼 보조 링크 추가는요?"},{"speaker":"b","text":"그거면 기존 경로 안 깨져요."}]},
    {"id":"chat-v3-v3-146","a":"하루","b":"민지","place":"desk","time":"all","lines":[{"speaker":"b","text":"트리 장식 10종 다 사자!"},{"speaker":"a","text":"정리할 박스 크기부터 생각해."},{"speaker":"b","text":"그럼 금색 별이랑 리본 둘만!"},{"speaker":"a","text":"인정! 딱 예쁘고 깔끔하겠다."}]},
    {"id":"chat-v3-v3-147","a":"가은","b":"하니","place":"desk","time":"evening","lines":[{"speaker":"b","text":"금요 오후 회의 하나 더 넣자!"},{"speaker":"a","text":"전무님, 이동 시간이 없어요."},{"speaker":"b","text":"그럼 월요일 오전으로 하자♡"},{"speaker":"a","text":"감사합니다, 여유 확보됐어요."}]},
    {"id":"chat-v3-v3-148","a":"지은","b":"수아","place":"cafe","time":"day","lines":[{"speaker":"b","text":"고객 선물 넉넉히 살까요?"},{"speaker":"a","text":"월말 예산부터 계산해 봐요."},{"speaker":"b","text":"실속 다과 세트로 줄이죠ㅎㅎ"},{"speaker":"a","text":"그 단가면 바로 승인할게요."}]},
    {"id":"chat-v3-v3-149","a":"도연","b":"유리","place":"desk","time":"morning","lines":[{"speaker":"a","text":"작은 건은 넘어갈까요?☕"},{"speaker":"b","text":"작아 보여도 예외는 확인해요✅"},{"speaker":"a","text":"맞아요, 5줄만 고쳐 올게요."},{"speaker":"b","text":"감사합니다. 바로 검수할게요."}]},
    {"id":"chat-v3-v3-150","a":"미르","b":"수연","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"왜 지도 안 보고 뛰어가는 거야?"},{"speaker":"b","text":"가까운 길은 감으로 알거든!"},{"speaker":"a","text":"지도 보고 가면 더 빠르지."},{"speaker":"b","text":"오케이, 지도 보고 출발할게!"}]},
    {"id":"chat-v3-v3-151","a":"수아","b":"나은","place":"desk","time":"evening","lines":[{"speaker":"a","text":"언니, 계약서만 끝내고요!"},{"speaker":"b","text":"눈 빨개졌어. 오늘은 멈춰."},{"speaker":"a","text":"딱 10분만 더 보고 갈게요!"},{"speaker":"b","text":"알람 울리면 바로 접기!"}]},
    {"id":"chat-v3-v3-152","a":"윤슬","b":"히나","place":"pantry","time":"day","lines":[{"speaker":"a","text":"과장님, 책 4권 찾았어요📚"},{"speaker":"b","text":"윤슬아, 시험 전엔 무리예용🐰"},{"speaker":"a","text":"핵심 1권만 요약할게요🔖"},{"speaker":"b","text":"딱 좋아용! 고마워 윤슬아♡"}]},
    {"id":"chat-v3-v3-153","a":"아린","b":"채원","place":"desk","time":"morning","lines":[{"speaker":"b","text":"기업 고객은 5열 다 원해요."},{"speaker":"a","text":"모바일은 3열만 보여야 해요✨"},{"speaker":"b","text":"상세 보기 눌렀을 때 열면요?"},{"speaker":"a","text":"좋은 절충안이네요! 진행해요🎨"}]},
    {"id":"chat-v3-v3-154","a":"다온","b":"수연","place":"lounge","time":"evening","lines":[{"speaker":"b","text":"눈 와도 답사 바로 가요!"},{"speaker":"a","text":"혹시 빙판길 위험은 없나요?😅"},{"speaker":"b","text":"실내 답사 코스로 바꿀게요!"},{"speaker":"a","text":"안전해서 마음이 놓이네요!"}]},
    {"id":"chat-v3-v3-155","a":"가은","b":"다온","place":"desk","time":"all","lines":[{"speaker":"b","text":"여유 시간 2배로 잡죠😅"},{"speaker":"a","text":"그럼 뒤 일정이 전부 밀려요."},{"speaker":"b","text":"15분 예비 칸만 두면 될까요?"},{"speaker":"a","text":"네, 안전하고 효율적이에요."}]},
    {"id":"chat-v3-v3-156","a":"하니","b":"유나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"질문 오면 한 줄부터 봐♡"},{"speaker":"b","text":"먼저 요약부터 적는 거군요!"},{"speaker":"a","text":"그럼 담당자가 바로 보여."}]},
    {"id":"chat-v3-v3-157","a":"수아","b":"채원","place":"desk","time":"day","lines":[{"speaker":"a","text":"약속은 꼭 메일로 남겨요."},{"speaker":"b","text":"기한이랑 담당도 적을게요."},{"speaker":"a","text":"역시 빨라요! 아주 좋아요ㅎㅎ"}]},
    {"id":"chat-v3-v3-158","a":"지은","b":"다온","place":"desk","time":"all","lines":[{"speaker":"a","text":"숫자 뒤엔 생활이 있어요."},{"speaker":"b","text":"손실 숫자만 보면 안 되네요😅"},{"speaker":"a","text":"회장님 선택권을 지키는 거죠."}]},
    {"id":"chat-v3-v3-159","a":"서윤","b":"이음","place":"desk","time":"morning","lines":[{"speaker":"a","text":"기록엔 기준 SHA 꼭 남겨💜"},{"speaker":"b","text":"그래야 버전이 안 섞이네요!"},{"speaker":"a","text":"잘했어, 차분히 이어가 보자."}]},
    {"id":"chat-v3-v3-160","a":"서윤","b":"세린","place":"desk","time":"day","lines":[{"speaker":"a","text":"먼저 기존 경로 확인해 봐💜"},{"speaker":"b","text":"중복 레이어 막으려구요?✨"},{"speaker":"a","text":"네, 작은 범위부터 잡아요."}]},
    {"id":"chat-v3-v3-161","a":"수아","b":"유나","place":"desk","time":"evening","lines":[{"speaker":"a","text":"전달 후엔 회신일도 챙겨요."},{"speaker":"b","text":"알림 메모에 딱 적어둘게요!"},{"speaker":"a","text":"빈틈없어요. 고생했어요ㅎㅎ"}]},
    {"id":"chat-v3-v3-162","a":"하니","b":"이음","place":"lounge","time":"all","lines":[{"speaker":"a","text":"이음아, 왜를 물으면 보여♡"},{"speaker":"b","text":"목적 적고 기록을 닫을게요."},{"speaker":"a","text":"응, 아주 좋은 습관이야!"}]},
    {"id":"chat-v3-v3-163","a":"나은","b":"윤슬","place":"desk","time":"morning","lines":[{"speaker":"a","text":"아침에 따뜻한 물 한 잔 마셔."},{"speaker":"b","text":"책 보기 전 물 챙겨둘게요!📚"},{"speaker":"a","text":"건강 챙겨야 공부도 오래 해!"}]},
    {"id":"chat-v3-v3-164","a":"히나","b":"윤슬","place":"desk","time":"day","lines":[{"speaker":"a","text":"오답 노트는 이유만 딱!🐰"},{"speaker":"b","text":"핵심 한 줄만 적으니 깔끔해요!"},{"speaker":"a","text":"역시 우리 윤슬이 센스 백점♡"}]},
    {"id":"chat-v3-v3-165","a":"하루","b":"다온","place":"desk","time":"all","lines":[{"speaker":"a","text":"보고선 결론 두 줄이 좋아요."},{"speaker":"b","text":"위험 요소 요약부터 붙일게요😅"},{"speaker":"a","text":"읽는 분도 편해질 거예요."}]},
    {"id":"chat-v3-v3-166","a":"지은","b":"유나","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"유나님, 구독 해지일 꼭 봐요."},{"speaker":"b","text":"하루 전 알람 맞춰둘게요!"},{"speaker":"a","text":"꼼꼼해서 아주 믿음직해요."}]},
    {"id":"chat-v3-v3-167","a":"가은","b":"유나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"회장님 자료는 순서대로예요."},{"speaker":"b","text":"아침 안건부터 위에 둘게요!"},{"speaker":"a","text":"완벽해요, 동선도 맞췄어요."}]},
    {"id":"chat-v3-v3-168","a":"가은","b":"다온","place":"cafe","time":"day","lines":[{"speaker":"a","text":"회의 5분 전엔 메모 봐요."},{"speaker":"b","text":"덕분에 발표할 때 덜 떨려요😅"},{"speaker":"a","text":"충분히 잘하고 계세요."}]},
    {"id":"chat-v3-v3-169","a":"하니","b":"미르","place":"desk","time":"all","lines":[{"speaker":"a","text":"미르야, 사람은 원래 다 달라♡"},{"speaker":"b","text":"기분 때문에 선택이 달라져?"},{"speaker":"a","text":"응, 그 마음 아는 게 맥락이야."}]},
    {"id":"chat-v3-v3-170","a":"서윤","b":"도연","place":"desk","time":"morning","lines":[{"speaker":"a","text":"도연님, 구조 메모도 남기죠💜"},{"speaker":"b","text":"다음 작업자 위해 적어둘게요☕"},{"speaker":"a","text":"고마워요, 내일의 우리 위해서!"}]},
    {"id":"chat-v3-v3-171","a":"미르","b":"민지","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"민지, 왜 좋은 컷은 말이 적어?"},{"speaker":"b","text":"진심이 크면 침묵이 깊어지거든."},{"speaker":"a","text":"감동코드 규칙이네. 기억할게."}]},
    {"id":"chat-v3-v3-172","a":"나은","b":"수아","place":"desk","time":"evening","lines":[{"speaker":"a","text":"수아야, 일도 쉼표가 필요해."},{"speaker":"b","text":"마감 끝나고 꼭 쉬어볼게요ㅎㅎ"},{"speaker":"a","text":"그래야 내일도 빈틈없이 하지!"}]},
    {"id":"chat-v3-v3-173","a":"하니","b":"서윤","place":"desk","time":"morning","lines":[{"speaker":"a","text":"서윤아, 회장님 새 안건이야♡"},{"speaker":"b","text":"기존 구조 지켜 나눠볼게요💜"},{"speaker":"a","text":"고마워, 오후에 점검하자!"}]},
    {"id":"chat-v3-v3-174","a":"채원","b":"서윤","place":"desk","time":"day","lines":[{"speaker":"a","text":"리드님, 고객 요청 표예요."},{"speaker":"b","text":"3가지로 정리돼 읽기 편해요💜"},{"speaker":"a","text":"기술 검토 후 답변 드릴게요."}]},
    {"id":"chat-v3-v3-175","a":"채원","b":"아린","place":"desk","time":"morning","lines":[{"speaker":"a","text":"아린님, 고객 동선표예요."},{"speaker":"b","text":"버튼 하나 덜어도 충분해요✨"},{"speaker":"a","text":"훨씬 깔끔하네요, 반영할게요."}]},
    {"id":"chat-v3-v3-176","a":"세린","b":"히나","place":"desk","time":"day","lines":[{"speaker":"a","text":"과장님! 복습 데이터예요📊"},{"speaker":"b","text":"오! 12월 퀴즈에 딱이네용🐰"},{"speaker":"a","text":"오답 많은 단어 묶어놨어요!✨"}]},
    {"id":"chat-v3-v3-177","a":"아린","b":"히나","place":"desk","time":"all","lines":[{"speaker":"a","text":"과장님, 학습 시안 왔어요🎨"},{"speaker":"b","text":"눈이 편안해서 오래 보겠어용♡"},{"speaker":"a","text":"정답 표시도 선명히 맞췄어요✨"}]},
    {"id":"chat-v3-v3-178","a":"수아","b":"유나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"유나님, 상담 자료 부탁해요."},{"speaker":"b","text":"네! 지금 바로 내려갈게요!"},{"speaker":"a","text":"기한 맞춰줘서 늘 든든해요ㅎㅎ"}]},
    {"id":"chat-v3-v3-179","a":"하니","b":"지은","place":"desk","time":"day","lines":[{"speaker":"a","text":"지은 부장, 내년 예산 보자♡"},{"speaker":"b","text":"전무님 올라오실 줄 알았어요."},{"speaker":"a","text":"우선순위 3개부터 맞추자!"}]},
    {"id":"chat-v3-v3-180","a":"하니","b":"수아","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"수아씨, 연말 일정 어때?♡"},{"speaker":"b","text":"Owner랑 기한 맞췄어요ㅎㅎ"},{"speaker":"a","text":"역시 빈틈없네! 고생했어♡"}]},
    {"id":"chat-v3-v3-181","a":"서윤","b":"이음","place":"desk","time":"morning","lines":[{"speaker":"a","text":"이음아, 배포 기록 이었니?💜"},{"speaker":"b","text":"네! 변경 내역 다 묶었어요."},{"speaker":"a","text":"덕분에 현황판이 깔끔하네."}]},
    {"id":"chat-v3-v3-182","a":"지은","b":"유나","place":"desk","time":"all","lines":[{"speaker":"a","text":"유나님, 영수증 정리 됐나요?"},{"speaker":"b","text":"네! 날짜순으로 모았습니다!"},{"speaker":"a","text":"월말 마감에 딱 맞춰 왔네요."}]},
    {"id":"chat-v3-v3-183","a":"세린","b":"윤슬","place":"cafe","time":"day","lines":[{"speaker":"a","text":"윤슬님! 독서 통계 엮어요!📊"},{"speaker":"b","text":"올해 완독 목록 가져왔어요📚"},{"speaker":"a","text":"인포그래픽 각인데요?!✨"}]},
    {"id":"chat-v3-v3-184","a":"가은","b":"다온","place":"desk","time":"morning","lines":[{"speaker":"a","text":"다온님, 보고 자료 받으러요."},{"speaker":"b","text":"네, 리스크 표 뽑아 뒀어요😅"},{"speaker":"a","text":"회장님 책상에 먼저 올릴게요."}]},
    {"id":"chat-v3-v3-185","a":"유리","b":"민지","place":"desk","time":"evening","lines":[{"speaker":"a","text":"민지님, 웹툰 컷 검수왔어요."},{"speaker":"b","text":"글자 잘리는 데 봐주세요!"},{"speaker":"a","text":"네 컷 다 선명합니다. PASS✅"}]},
    {"id":"chat-v3-v3-186","a":"도연","b":"민지","place":"pantry","time":"all","lines":[{"speaker":"a","text":"민지님, 배너 넣었어요☕"},{"speaker":"b","text":"화질 하나도 안 깨졌네요!"},{"speaker":"a","text":"WebP 최적화해 올렸습니다."}]},
    {"id":"chat-v3-v3-187","a":"미르","b":"세린","place":"desk","time":"day","lines":[{"speaker":"a","text":"세린, 금요 오후엔 왜 조용해?"},{"speaker":"b","text":"이번 주 마감 끝내서 그래요📊"},{"speaker":"a","text":"패턴이 보이네. 기록해 둘게."}]},
    {"id":"chat-v3-v3-188","a":"채원","b":"유나","place":"desk","time":"evening","lines":[{"speaker":"a","text":"유나님, 내일 방문객 명단요."},{"speaker":"b","text":"1층 안내판에 바로 올릴게요!"},{"speaker":"a","text":"감사해요, 수고 많으셨어요."}]},
    {"id":"chat-v3-v3-189","a":"가은","b":"수아","place":"desk","time":"all","lines":[{"speaker":"a","text":"과장님, 미팅 15분 전이에요."},{"speaker":"b","text":"자료 챙겼어요! 감사해요ㅎㅎ"},{"speaker":"a","text":"1층 상담실로 안내해 둘게요."}]},
    {"id":"chat-v3-v3-190","a":"세린","b":"이슬","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"이슬님! 모닝 라떼 주세요!✨"},{"speaker":"b","text":"달달한 시나몬 살짝 뿌릴까요?"},{"speaker":"a","text":"네! 겨울 향기 완전 좋아요!"}]},
    {"id":"chat-v3-v3-191","a":"수연","b":"나은","place":"desk","time":"day","lines":[{"speaker":"a","text":"언니! 점심 먹고 걸어요!"},{"speaker":"b","text":"좋아, 목도리 매고 나가자!"},{"speaker":"a","text":"옥상 10분 산책 출발해요!"}]},
    {"id":"chat-v3-v3-192","a":"민지","b":"수연","place":"rooftop","time":"day","lines":[{"speaker":"a","text":"첫눈 구경하러 옥상 가자!⛄"},{"speaker":"b","text":"바로 가! 카메라 챙겼어?"},{"speaker":"a","text":"당연하지, 인생 컷 찍어줄게!"}]},
    {"id":"chat-v3-v3-193","a":"히나","b":"나은","place":"pantry","time":"morning","lines":[{"speaker":"a","text":"언니! 따뜻한 허브차 마셔용🐰"},{"speaker":"b","text":"응, 히나랑 마시면 좋지!"},{"speaker":"a","text":"오늘도 파이팅해용♡"}]},
    {"id":"chat-v3-v3-194","a":"하루","b":"나은","place":"cafe","time":"all","lines":[{"speaker":"a","text":"언니, 카페 잠깐 내려갈래?"},{"speaker":"b","text":"좋아, 차 마시며 수다 떨자!"},{"speaker":"a","text":"오늘 텀블러도 같이 챙겼어."}]},
    {"id":"chat-v3-v3-195","a":"이음","b":"미르","place":"rooftop","time":"evening","lines":[{"speaker":"a","text":"미르님, 별 보러 가실래요?"},{"speaker":"b","text":"겨울 밤하늘이 제일 맑아."},{"speaker":"a","text":"조용히 바람 쐬고 내려와요."}]},
    {"id":"chat-v3-v3-196","a":"가은","b":"이음","place":"desk","time":"day","lines":[{"speaker":"a","text":"이음님, 티타임 가실래요?"},{"speaker":"b","text":"좋아요! 마침 쉬려던 참예요."},{"speaker":"a","text":"4층 소파에서 잠깐 쉬죠."}]},
    {"id":"chat-v3-v3-197","a":"다온","b":"윤슬","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"윤슬님… 잠깐 산책하실래요?😅"},{"speaker":"b","text":"좋아요! 차 챙겨 갈게요🔖"},{"speaker":"a","text":"바람이 상쾌해서 좋네요."}]},
    {"id":"chat-v3-v3-198","a":"서윤","b":"미르","place":"desk","time":"morning","lines":[{"speaker":"a","text":"미르님, 옥상 같이 볼래요?💜"},{"speaker":"b","text":"좋아, 겨울 화분 구경하자."},{"speaker":"a","text":"천천히 걸으며 얘기 나눠요."}]},
    {"id":"chat-v3-v3-199","a":"지은","b":"나은","place":"pantry","time":"evening","lines":[{"speaker":"a","text":"차장님, 마감 끝! 차 마셔요."},{"speaker":"b","text":"고생했어! 캐모마일 우려줄게."},{"speaker":"a","text":"따뜻하니까 피로가 풀리네요."}]},
    {"id":"chat-v3-v3-200","a":"하니","b":"미르","place":"lounge","time":"day","lines":[{"speaker":"a","text":"미르야, 창가에서 잠깐 쉬자♡"},{"speaker":"b","text":"응, 회장님도 잘 웃으셨어."},{"speaker":"a","text":"우리가 잘 도운 덕이야♡"}]},
    {"id":"chat-v3-v3-201","a":"도연","b":"아린","place":"rooftop","time":"evening","lines":[{"speaker":"a","text":"선임님, 바람 쐬고 올래요?☕"},{"speaker":"b","text":"좋아요! 잠깐 눈 좀 떼야죠✨"},{"speaker":"a","text":"10분 걷고 마저 끝냅시다."}]},
    {"id":"chat-v3-v3-202","a":"세린","b":"윤슬","place":"desk","time":"all","lines":[{"speaker":"a","text":"윤슬님! 카페 가실래요?!✨"},{"speaker":"b","text":"네! 책 얘기도 나눠요📚"},{"speaker":"a","text":"신난다!! 바로 출발해요!"}]},
    {"id":"chat-v3-v3-203","a":"수아","b":"하루","place":"cafe","time":"morning","lines":[{"speaker":"a","text":"하루야, 모닝 커피 마시자ㅎㅎ"},{"speaker":"b","text":"좋아, 오늘도 아메리카노지?"},{"speaker":"a","text":"맞아! 잠깐 수다 떨다 가자."}]},
    {"id":"chat-v3-v3-204","a":"히나","b":"민지","place":"desk","time":"day","lines":[{"speaker":"a","text":"민지야! 딸기 차 마시자용🐰"},{"speaker":"b","text":"좋지! 5분만 쉬다 오자!"},{"speaker":"a","text":"헤헤♡ 달달한 시간이에용!"}]},
    {"id":"chat-v3-v3-205","a":"미르","b":"유나","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"유나, 옥상 바람 같이 쐴래?"},{"speaker":"b","text":"좋아요! 머리 식히러 가요!"},{"speaker":"a","text":"구름 모양도 구경하자. 헤헤."}]},
    {"id":"chat-v3-v3-206","a":"가은","b":"나은","place":"desk","time":"evening","lines":[{"speaker":"a","text":"차장님, 따뜻한 차 마실래요?"},{"speaker":"b","text":"고마워 가은님, 같이 쉬자!"},{"speaker":"a","text":"수현이 간식 이야기도 들어요."}]},
    {"id":"chat-v3-v3-207","a":"가은","b":"유나","place":"lounge","time":"morning","lines":[{"speaker":"a","text":"(소곤) 회장님 카드 다 썼죠?"},{"speaker":"b","text":"(소곤) 서랍에 잘 숨겼어요!"},{"speaker":"a","text":"금요일 오후에 깜짝 드리죠."}]},
    {"id":"chat-v3-v3-208","a":"나은","b":"지은","place":"pantry","time":"day","lines":[{"speaker":"a","text":"(소곤) 크리스마스 케이크요!"},{"speaker":"b","text":"(소곤) 케이크 예산 남아요."},{"speaker":"a","text":"24일 4시에 깜짝 전달해요!"}]},
    {"id":"chat-v3-v3-209","a":"아린","b":"세린","place":"lounge","time":"evening","lines":[{"speaker":"a","text":"(소곤) 산타 배지 그렸어🎨"},{"speaker":"b","text":"(소곤) 와! 너무 귀여워요!🎄"},{"speaker":"a","text":"금요일까지 3층 비밀로 해줘!"}]},
    {"id":"chat-v3-v3-210","a":"수아","b":"하루","place":"cafe","time":"all","lines":[{"speaker":"a","text":"(소곤) 수현 필통 선물 어때?"},{"speaker":"b","text":"(소곤) 지퍼형이 튼튼하겠어."},{"speaker":"a","text":"수연이 몫도 같이 고르자ㅎㅎ"}]},
    {"id":"chat-v3-v3-211","a":"하니","b":"나은","place":"rooftop","time":"day","lines":[{"speaker":"a","text":"(소곤) 회장님 목도리 어때?♡"},{"speaker":"b","text":"(소곤) 네이비 색이 딱이야!"},{"speaker":"a","text":"연말 선물로 몰래 준비하자♡"}]},
    {"id":"chat-v3-v3-212","a":"유나","b":"이음","place":"desk","time":"morning","lines":[{"speaker":"a","text":"(소곤) 트리 장식 샀어요!🎄"},{"speaker":"b","text":"(소곤) 점심에 꾸밀까요?"},{"speaker":"a","text":"네! 다들 좋아하시겠어요!"}]},
    {"id":"chat-v3-v3-213","a":"민지","b":"히나","place":"rooftop","time":"evening","lines":[{"speaker":"a","text":"(소곤) 연말 영상 같이 짜자!"},{"speaker":"b","text":"(소곤) 회장님 웃는 컷 넣어용♡"},{"speaker":"a","text":"완전 감동코드로 편집할게!"}]},
    {"id":"chat-v3-v3-214","a":"다온","b":"윤슬","place":"cafe","time":"all","lines":[{"speaker":"a","text":"(소곤) 감사 엽서 썼어요😅"},{"speaker":"b","text":"(소곤) 손글씨로 적을게요🔖"},{"speaker":"a","text":"책상 위에 몰래 올려둬요!"}]},
    {"id":"chat-v3-v3-215","a":"채원","b":"다온","place":"pantry","time":"day","lines":[{"speaker":"a","text":"(소곤) 다과 상자 챙겼어요."},{"speaker":"b","text":"(소곤) 수량 다 맞나요?😅"},{"speaker":"a","text":"네, 21명 분량 정확합니다."}]},
    {"id":"chat-v3-v3-216","a":"서윤","b":"유리","place":"lounge","time":"morning","lines":[{"speaker":"a","text":"(소곤) 도연님 배지 줄까요?💜"},{"speaker":"b","text":"(소곤) PASS 배지 딱이죠✅"},{"speaker":"a","text":"오후 스탠드업 때 몰래 줘요."}]},
    {"id":"chat-v3-v3-217","a":"도연","b":"세린","place":"desk","time":"evening","lines":[{"speaker":"a","text":"(소곤) 리드님 컵 샀어요☕"},{"speaker":"b","text":"(소곤) 보라색 별 딱이에요!"},{"speaker":"a","text":"내일 아침 책상에 올려둡시다."}]},
    {"id":"chat-v3-v3-218","a":"수연","b":"하루","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"(소곤) 깜짝 피크닉 어때?"},{"speaker":"b","text":"(소곤) 보온 돗자리 챙길게."},{"speaker":"a","text":"수현이 수연이 엄청 좋아할걸!"}]},
    {"id":"chat-v3-v3-219","a":"가은","b":"이음","place":"desk","time":"morning","lines":[{"speaker":"a","text":"(소곤) 회장님 일정 비웠어요."},{"speaker":"b","text":"(소곤) 깜짝 티타임용이죠?"},{"speaker":"a","text":"전무님 사인 오면 시작요."}]},
    {"id":"chat-v3-v3-220","a":"미르","b":"민지","place":"cafe","time":"all","lines":[{"speaker":"a","text":"(소곤) 왜 선물들을 숨겨?"},{"speaker":"b","text":"(소곤) 놀라게 해주려 그러지!"},{"speaker":"a","text":"기쁨이 두 배가 되네. 헤헤."}]},
    {"id":"chat-v3-v3-221","a":"하니","b":"히나","place":"rooftop","time":"evening","lines":[{"speaker":"a","text":"(소곤) 히나야, 연말 파티야♡"},{"speaker":"b","text":"(소곤) 산타 모자 챙길게용🐰"},{"speaker":"a","text":"회장님 오실 때까지 비밀이야!"}]},
    {"id":"chat-v3-v3-222","a":"서윤","b":"미르","place":"desk","time":"day","lines":[{"speaker":"a","text":"(소곤) 내일 깜짝 행사예요💜"},{"speaker":"b","text":"(소곤) 알겠어, 조용히 있을게."},{"speaker":"a","text":"고마워요, 미르님이 든든해요."}]},
    {"id":"chat-v3-v3-223","a":"가은","b":"다온","place":"rooftop","time":"all","lines":[{"speaker":"a","text":"(소곤) 감사 인사 준비해요."},{"speaker":"b","text":"(소곤) 명단 체크할게요😅"},{"speaker":"a","text":"누락 0건으로 멋지게 해봐요."}]},
    {"id":"chat-v3-v3-224","a":"가은","b":"이음","place":"desk","time":"evening","lines":[{"speaker":"a","text":"오늘 일정표 전부 닫았어요."},{"speaker":"b","text":"완료 폴더에 딱 묶어둘게요!"},{"speaker":"a","text":"내일 아침 브리핑 때 봐요."}]},
    {"id":"chat-v3-v3-225","a":"지은","b":"수아","place":"desk","time":"evening","lines":[{"speaker":"a","text":"과장님, 월말 정산 끝났어요."},{"speaker":"b","text":"후속 메일도 방금 보냈어요ㅎㅎ"},{"speaker":"a","text":"고생 많았어요, 푹 쉬세요."}]},
    {"id":"chat-v3-v3-226","a":"서윤","b":"유리","place":"desk","time":"morning","lines":[{"speaker":"a","text":"책임님, 오전 패치 올렸어요💜"},{"speaker":"b","text":"접수! 회귀 검증 시작할게요✅"},{"speaker":"a","text":"결과 나오면 바로 알려주세요."}]},
    {"id":"chat-v3-v3-227","a":"서윤","b":"미르","place":"desk","time":"evening","lines":[{"speaker":"a","text":"미르님, 오늘 배포 끝났어요💜"},{"speaker":"b","text":"로그 다 봤어. 안정적이네."},{"speaker":"a","text":"내일 아침에 또 이어서 봐요."}]},
    {"id":"chat-v3-v3-228","a":"유나","b":"이음","place":"desk","time":"all","lines":[{"speaker":"a","text":"이음님! 오늘 건 넘길게요!"},{"speaker":"b","text":"확인요. 완료 탭에 둘게요."},{"speaker":"a","text":"덕분에 오늘도 0건 남았어요!"}]},
    {"id":"chat-v3-v3-229","a":"하니","b":"가은","place":"desk","time":"morning","lines":[{"speaker":"a","text":"가은님, 안건 3개 넘길게♡"},{"speaker":"b","text":"일정표에 시간 맞춰 넣었어요."},{"speaker":"a","text":"회장님께 10시에 보고드리자!"}]},
    {"id":"chat-v3-v3-230","a":"도연","b":"유리","place":"desk","time":"evening","lines":[{"speaker":"a","text":"책임님, 오늘 수정본 넘겨요☕"},{"speaker":"b","text":"테스트 통과 확인했습니다✅"},{"speaker":"a","text":"수고하셨어요, 내일 봬요!"}]},
    {"id":"chat-v3-v3-231","a":"다온","b":"지은","place":"desk","time":"all","lines":[{"speaker":"a","text":"부장님, 리스크 메모 넘겨요😅"},{"speaker":"b","text":"잘 받았어요. 내일 봐요."},{"speaker":"a","text":"네! 조심히 들어가세요!"}]},
    {"id":"chat-v3-v3-232","a":"수아","b":"채원","place":"desk","time":"morning","lines":[{"speaker":"a","text":"채원님, 상담 바통 넘겨요."},{"speaker":"b","text":"요구사항 표 들고 들어갈게요."},{"speaker":"a","text":"기한 체크만 잊지 마세요ㅎㅎ"}]},
    {"id":"chat-v3-v3-233","a":"윤슬","b":"다온","place":"desk","time":"evening","lines":[{"speaker":"a","text":"다온님, 오늘도 수고했어요🔖"},{"speaker":"b","text":"빌려준 책 주말에 볼게요😅"},{"speaker":"a","text":"월요일에 감상 꼭 나눠요!📚"}]},
    {"id":"chat-v3-v3-234","a":"하니","b":"이음","place":"desk","time":"all","lines":[{"speaker":"a","text":"이음아, 주간 현황판 닫자♡"},{"speaker":"b","text":"네! 완료 근거 다 적었어요."},{"speaker":"a","text":"고생했어, 이제 푹 쉬어♡"}]},
    {"id":"chat-v3-v3-235","a":"세린","b":"아린","place":"desk","time":"morning","lines":[{"speaker":"a","text":"아린님! 수치 표 넘겨요!📊"},{"speaker":"b","text":"네! 그래프로 예쁘게 짤게요✨"},{"speaker":"a","text":"완성되면 같이 보며 웃어요!"}]},
    {"id":"chat-v3-v3-236","a":"나은","b":"히나","place":"desk","time":"day","lines":[{"speaker":"a","text":"히나야, 루틴 다 적었어."},{"speaker":"b","text":"오후 바통 제가 받을게용🐰"},{"speaker":"a","text":"응, 물 마시면서 천천히 해!"}]},
    {"id":"chat-v3-v3-237","a":"민지","b":"수연","place":"desk","time":"evening","lines":[{"speaker":"a","text":"오늘 4컷 다 올렸어!"},{"speaker":"b","text":"난 답사 루트 마저 짤게!"},{"speaker":"a","text":"굿! 금요일도 멋지게 달린다!"}]},
    {"id":"chat-v3-v3-238","a":"미르","b":"이음","place":"desk","time":"all","lines":[{"speaker":"a","text":"이음, 오늘 요약 넘길게."},{"speaker":"b","text":"감사해요, 내일 꼭 이을게요."},{"speaker":"a","text":"잘 자고 내일 또 봐. 헤헤."}]},
    {"id":"chat-v3-v3-239","a":"가은","b":"유나","place":"desk","time":"morning","lines":[{"speaker":"a","text":"유나님, 일정표 넘겼어요."},{"speaker":"b","text":"확인! 보드에 바로 띄울게요!"},{"speaker":"a","text":"오늘도 빈틈없이 가봅시다."}]},
    {"id":"chat-v3-v3-240","a":"하니","b":"미르","place":"desk","time":"all","lines":[{"speaker":"a","text":"미르야, 맥락 잘 모았어♡"},{"speaker":"b","text":"내일은 회장님 질문 더 보자."},{"speaker":"a","text":"그래, 내일도 이어가자♡"}]},
  ].map(p=>Object.freeze({...p,aId:canon?.people.find(q=>q.name.split('/')[0]===p.a)?.id||({이슬:'iseul',은하:'eunha'})[p.a],bId:canon?.people.find(q=>q.name.split('/')[0]===p.b)?.id||({이슬:'iseul',은하:'eunha'})[p.b],lines:Object.freeze(p.lines.map(Object.freeze))})));
  function createScheduler(table){
    const Math=globalThis.Math,Set=globalThis.Set,Map=globalThis.Map,Object=globalThis.Object,Infinity=globalThis.Infinity,Array=globalThis.Array,Date=globalThis.Date;
    const nightCatalog=table.schemaVersion==='office-actions-221-v1';
    const actions=new Map(table.actions.filter(a=>a.automaticReady&&(a.releaseTarget==='216'||nightCatalog&&a.releaseTarget==='221')&&!a.manualPreviewOnlyIn216&&!a.conditions.triggerIds.length).map(a=>[a.id,a]));
    const persons=table.people.filter(p=>p.registration==='registered'&&eligible.some(e=>e.id===p.id)||p.id==='seongmin');
    const personById=new Map(persons.map(p=>[p.id,p]));
    // Short work visits reuse existing art/graph nodes, never a colleague's chair.
    // Prefer a spot far enough away that two people do not overlap; keep the closer one only when it is all there is.
    const roomyFirst=(ids,h)=>{const far=ids.filter(id=>{const v=art.anchors[id];return Math.hypot((v.x-h.x)*(art.width||1672)/100,(v.y-h.y)*(art.height||941)/100)>=44});return far.length?far:ids};
    const errandPlaces=places.length?persons.filter(p=>!['mir','seongmin'].includes(p.id)).flatMap(p=>{
      const h=art.anchors[p.home.anchorId];
      const slots=[...new Set(['side_desk_'+p.id,'approach_desk_'+p.id,'side_'+p.home.anchorId,'approach_'+p.home.anchorId])].filter(id=>{
        const a=anchors.get(id),v=art.anchors[id];
        const distance=v&&Math.hypot((v.x-h.x)*(art.width||1672)/100,(v.y-h.y)*(art.height||941)/100);
        const nearerDesk=v&&persons.some(q=>{const d=q.id!==p.id&&q.home.floor===p.home.floor&&art.anchors[q.home.anchorId];return d&&Math.hypot((v.x-d.x)*(art.width||1672)/100,(v.y-d.y)*(art.height||941)/100)<Math.min(distance,60)});
        return a?.type==='junction'&&a.room===p.home.room&&distance>=32&&distance<=200&&!nearerDesk;
      }).sort((a,b)=>Math.abs(art.anchors[a].y-h.y)-Math.abs(art.anchors[b].y-h.y)||Math.abs(art.anchors[b].x-h.x)-Math.abs(art.anchors[a].x-h.x));
      return slots.length?[{id:'errand-colleague-'+p.id,kind:'errand',errandKind:'colleague',targetPerson:p.id,floor:p.home.floor,room:p.home.room,slots:roomyFirst(slots,h),pose:'stand',stay:[8,25],
        go:p.name+' 자리로 가는 중',at:[p.name+'에게 잠깐 물어보는 중',withJosa(p.name,['이랑','랑'])+' 화면 같이 보는 중']}]:[];
    }):[];
    // Existing public noticeboard is drawn in 1F. No invented printers/cabinets.
    if(places.length&&anchors.has('ilbo_board'))errandPlaces.push({id:'errand-notice',kind:'errand',errandKind:'notice',floor:'1f',room:'lobby',slots:['ilbo_board'],pose:'stand',stay:[8,25],go:'게시판으로 가는 중',at:['게시판 공지 확인 중']});
    for(const a of anchors.values())if(places.length&&a.type==='door'&&['secretariat','hani_office','finance','life','platform','business'].includes(a.room)){
      const room=floorRegistry.get(a.floor)?.rooms.find(r=>r.id===a.room),name=(room?.label||a.label).split(' · ')[0];
        // Step back to the hallway side when the door itself is right beside someone's desk.
        const nearDesk=id=>persons.some(p=>{const d=art?.anchors?.[p.home.anchorId],v=art?.anchors?.[id];return d&&v&&p.home.floor===a.floor&&Math.hypot((v.x-d.x)*(art.width||1672)/100,(v.y-d.y)*(art.height||941)/100)<50}),aside='junction_'+a.room;
        const handover=nearDesk(a.id)&&anchors.get(aside)?.floor===a.floor&&anchors.get(aside).type==='junction'&&!nearDesk(aside)?aside:a.id;
      errandPlaces.push({id:'errand-deliver-'+a.room,kind:'errand',errandKind:'delivery',floor:a.floor,room:a.room,slots:[handover],pose:'stand',stay:[8,25],go:name+' 가는 중',at:['서류 전달 중']});
    }
    for(const card of placeTable?.errands||[])if(card.slots.every(id=>anchors.get(id)?.floor===card.floor&&anchors.get(id)?.room===card.room))errandPlaces.push(card.hostOnly?{...card,at:[...card.at,'상담 중','면접 진행 중']}:card);
    // The existing reception counter restores a short public work stop when
    // business desk approaches cannot fit phone sprites. Same reservation gates.
    if(places.length&&anchors.has('reception'))errandPlaces.push({id:'task-reception-1f',kind:'errand',errandKind:'task',floor:'1f',room:'lobby',slots:['reception'],pose:'stand',stay:[8,25],go:'접수대로 가는 중',at:['접수대에서 전달 사항 확인 중','접수대에서 방문 일정 확인 중']});
    // The business-floor desk approaches overlap fixed homes on phones. Use
    // the existing, clear entrance nodes for short work checks; no new graph.
    for(const [target,name]of [['hall_convenience','편의점'],['hall_consult','상담실']])if(places.length&&anchors.has(target))errandPlaces.push({id:'task-'+target,kind:'errand',errandKind:'task',floor:'1f',room:anchors.get(target).room,slots:[target],pose:'stand',stay:[8,25],go:name+' 앞 전달 사항 확인하러 가는 중',at:[name+' 앞에서 전달 일정 확인 중']});
    const defaults=actions.get('base-work'),cache=new Map(),paths=new Map(),targetCache=new Map(),slotCache=new Map();
    // Voice/role grounding: existing office-tap-lines toChairman and seeded jobs.
    // No new place or chair: the existing CEO entrance is real floor, reachable
    // through the same canon edges. Near-desk junctions overlap 40px phone sprites.
    const chairmanVoice={
      hani:{greet:'회장님, 오늘 안건 정리해 뒀어요',topic:'오늘 안건',reply:'네, 핵심부터 묶어 둘게요',short:'안건 보고 중'},
      gaeun:{greet:'회장님, 다음 일정 챙겨 뒀어요',topic:'다음 일정',reply:'네, 이동 여유도 챙길게요',short:'일정 보고 중'},
      yuna:{greet:'회장님 오셨어요! 메모 모아 뒀어요!',topic:'접수 메모',reply:'네! 담당별로 정리해 둘게요!',short:'접수 보고 중'},
      jieun:{topic:'예산',reply:'네, 필요한 예산 길을 찾아볼게요',short:'예산 보고 중'},
      seoyun:{topic:'배포 일정',reply:'네, 범위와 순서를 정리할게요',short:'배포 보고 중'},
      dohyun:{topic:'구현 진행',reply:'네, 동작까지 확인해 둘게요',short:'구현 보고 중'},
      yuri:{topic:'품질 점검',reply:'네, 확인한 근거를 묶어 둘게요',short:'품질 보고 중'},
      arin:{topic:'화면 검토',reply:'네, 쓰기 편하게 다듬을게요',short:'화면 보고 중'},
      hina:{topic:'검증 결과',reply:'네, 확인된 결과로 정리할게요',short:'검증 보고 중'},
      naeun:{topic:'비용 점검',reply:'네, 비용부터 살펴둘게요',short:'비용 보고 중'}
    };
    const chairmanPoint=art.anchors['ceo-reserved'];
    const reportSlots=chairmanPoint?[...anchors.values()].filter(a=>a.floor==='4f'&&a.room==='ceo'&&['junction','door'].includes(a.type)&&a.runtimeAssignable!==false&&(()=>{const q=art.anchors[a.id],d=q&&Math.hypot((q.x-chairmanPoint.x)*(art.width||1672)/100,(q.y-chairmanPoint.y)*(art.height||941)/100);return d>=170})()).map(a=>a.id):[];
    const reportPlaces=reportSlots.length?Object.entries(chairmanVoice).map(([id,v])=>({id:'chairman-report-'+id,kind:'report',floor:'4f',room:'ceo',slots:reportSlots,pose:'stand',stay:[20,60],go:'회장님께 보고하러 가는 중',at:['회장님께 '+v.topic+' 보고 중',v.reply],atByPerson:{[id]:['회장님께 '+v.topic+' 보고 중',v.reply]}})):[];
    const chairmanShort=new Map(Object.values(chairmanVoice).flatMap(v=>[[v.greet,'회장님께 인사 중'],['회장님께 '+v.topic+' 보고 중',v.short],[v.reply,'보고 답변 중']]));
    const greetingCache=new WeakMap();
    const minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
    const imul=Math.imul;
    const seed=value=>{let n=2166136261;for(let i=0;i<value.length;i++){n^=value.charCodeAt(i);n=imul(n,16777619)}return n>>>0};
    const seedTail=(n,value)=>{for(let i=0;i<value.length;i++){n^=value.charCodeAt(i);n=imul(n,16777619)}return n>>>0};
    const unit=value=>seed(value)/4294967296;
    const overlap=(a,b)=>a.start<b.end&&b.start<a.end;
    const homeBookings=new WeakMap();
    const ledgerIndices=new WeakMap(),intervalCache=new WeakMap(),homeGeometry=new Map(),clearGeometry=new Map(),rosterKeys=new WeakMap(),staticSafe=new Set();
    function rosterKey(allowed){if(!rosterKeys.has(allowed))rosterKeys.set(allowed,allowed.map(p=>p.id).join(','));return rosterKeys.get(allowed)}
    function ledgerOverlaps(ledger,start,end){
      let index=ledgerIndices.get(ledger);if(!index){index={length:0,buckets:new Map()};ledgerIndices.set(ledger,index)}
      for(;index.length<ledger.length;index.length++){const e=ledger[index.length];for(let k=Math.floor(e.start/60);k<=Math.floor(e.end/60);k++){
        if(!index.buckets.has(k))index.buckets.set(k,[]);index.buckets.get(k).push(e);
      }}
      const first=Math.floor(start/60),last=Math.floor(end/60);
      if(first===last)return (index.buckets.get(first)||[]).filter(e=>e.start<end&&start<e.end);
      const result=new Set();for(let k=first;k<=last;k++)for(const e of index.buckets.get(k)||[])if(e.start<end&&start<e.end)result.add(e);
      return [...result];
    }
    function replaceLedgerIndex(ledger,old,event){
      const index=ledgerIndices.get(ledger);if(!index)return;
      const position=ledger.indexOf(event);if(position>=index.length)return;
      // A gathering extension only grows the end time. Replace its indexed
      // entries and insert new minutes in ledger order; retain the other 8k
      // formal entries and their already built buckets.
      for(let k=Math.floor(old.start/60);k<=Math.floor(event.end/60);k++){
        let bucket=index.buckets.get(k);if(!bucket){bucket=[];index.buckets.set(k,bucket)}
        const found=bucket.indexOf(old);
        if(found>=0)bucket[found]=event;
        else{const at=bucket.findIndex(e=>ledger.indexOf(e)>position);bucket.splice(at<0?bucket.length:at,0,event)}
      }
    }
    function path(from,to){let targets=paths.get(from);if(!targets){targets=new Map();paths.set(from,targets)}if(!targets.has(to)){const nodes=route(from,to);targets.set(to,anchors.get(from)?.floor!=='creative'&&anchors.get(to)?.floor!=='creative'?nodes.filter(a=>a.floor!=='creative'):nodes)}return targets.get(to)}
    function slot(id,pose='sit'){
      let poses=slotCache.get(id);if(poses?.has(pose))return poses.get(pose);
      const a=anchors.get(id),p=art?.anchors[id];if(!a||!p||a.runtimeAssignable===false||a.type==='core')return null;
      const value={...(a.rendererSeat||{id:a.id,zone:'lounge'}),...p,anchor:id,posture:pose==='sit'?'sitting':'standing'};if(!poses){poses=new Map();slotCache.set(id,poses)}poses.set(pose,value);return value;
    }
    const lateWorkers=new Set(['seoyun','dohyun','mir','yuna','minji']);
    const isLate=seconds=>seconds>=3600&&seconds<7*3600;
    const isEvening=seconds=>seconds>=18*3600||seconds<3600;
    const presentAt=(id,seconds)=>!isLate(seconds)||lateWorkers.has(id)||id==='seongmin';
    const displacedHomesById=new Map(['yuna','minji'].map(id=>[id,{floor:'1f',anchorId:id==='yuna'?'lobby-nw':'lobby-ne'}]));
    function homeAt(person,seconds){
      if((isLate(seconds)||isEvening(seconds))&&displacedHomesById.has(person.id))return displacedHomesById.get(person.id);
      return person.home;
    }
    // Presence-home and explicitly mapped targets do not depend on the day
    // seed. Reuse those immutable route/seat records for the prior-day envelope.
    const fixedTargetIds=new WeakMap();
    let targetCount=0;
    function targetBranch(day,action,subject){
      let byAction=targetCache.get(day);if(!byAction){byAction=new Map();targetCache.set(day,byAction)}
      let bySubject=byAction.get(action.id);if(!bySubject){bySubject=new Map();byAction.set(action.id,bySubject)}
      let phases=bySubject.get(subject);if(!phases){phases=[];bySubject.set(subject,phases)}return phases;
    }
    function targets(action,subject,day,seconds=9*3600){
      let fixed=fixedTargetIds.get(action);if(!fixed){fixed=new Set(action.participants.filter(id=>action.targetResolution==='presence_home'||id==='mir'&&action.layer===1||action.places.some(p=>p.personId===id)||action.participantSelector!=='explicit'&&action.places.length===action.participants.length));fixedTargetIds.set(action,fixed)}
      const cacheDay=(subject?fixed.has(subject):fixed.size===action.participants.length)?'':day;
      const phase=+(isLate(seconds)||isEvening(seconds)),cached=targetBranch(cacheDay,action,subject)[phase];
      if(cached)return cached;
      const ids=subject?[subject]:action.participants;
      const result=ids.map(id=>{
        const person=personById.get(id);if(!person||!action.participants.includes(id))return null;
        if(id==='seongmin'&&action.id==='base-arrive-leave')return null; // Human presence owns arrival/departure.
        let place=action.places.find(p=>p.personId===id);
        if(!place&&action.participantSelector!=='explicit'&&action.places.length===action.participants.length)place=action.places[action.participants.indexOf(id)];
        if(!place){let places=action.places.filter(p=>!p.personId);
          if(action.id==='base-walk')places=places.filter(p=>p.floor===homeAt(person,seconds).floor);
          place=places[seed(day+'|'+action.id+'|'+id+'|place')%places.length];
        }
        const home=homeAt(person,seconds);
        if(action.targetResolution==='presence_home'||nightCatalog&&home!==person.home&&place?.anchorId===person.home.anchorId)place={anchorId:home.anchorId};
        // MIR's generic props are virtual; generic human movement stays at Station.
        if(id==='mir'&&action.layer===1)place={anchorId:person.home.anchorId};
        const pose=id==='mir'?'stand':action.poseByPerson?.[id]||action.actorOverrides?.[id]?.pose||action.performance.pose;
        const seat=place&&slot(place.anchorId,pose),anchor=seat&&anchors.get(seat.anchor);
        const owner=anchor?.rendererSeat?.owner;
        if(!seat||owner&&owner!==(id==='seongmin'?'chairman':id)||anchor.occupant&&anchor.occupant!==id)return null;
        const outbound=path(home.anchorId,seat.anchor),inbound=path(seat.anchor,home.anchorId);
        if(!outbound.length||!inbound.length)return null;
        return {id,home,seat,outbound,inbound};
      });
      if(targetCount>6000){for(const cachedDay of targetCache.keys())targetCache.delete(cachedDay);targetCount=0}targetBranch(cacheDay,action,subject)[phase]=result;targetCount++;return result;
    }
    function windows(action,weekday){
      const c=action.conditions;if(c.days==='평일'&&!weekday||c.days==='주말'&&weekday)return [];
      // Wrapped ranges use the matching KST calendar day: [22,24) + [0,02).
      const ranges=(!weekday&&c.weekendTimeWindows||c.timeWindows).flatMap(([a,b])=>{const start=minute(a)*60,end=minute(b)*60;return start<end?[[start,end]]:start>end?[[0,end],[start,86400]]:[]}).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
      return ranges.reduce((merged,range)=>{const last=merged.at(-1);if(last&&range[0]<=last[1])last[1]=Math.max(last[1],range[1]);else merged.push([...range]);return merged},[]);
    }
    // Runtime catalog objects are immutable; reuse their parsed windows across
    // thousands of cadence opportunities. Public windows() still parses probes.
    const actionWindowCache=new WeakMap();
    function actionWindows(action,weekday){
      if(!actionWindowCache.has(action))actionWindowCache.set(action,{});
      const cached=actionWindowCache.get(action);return cached[weekday]??(cached[weekday]=windows(action,weekday));
    }
    // Catalog durations stay immutable. Only an actual trip away from the
    // presence home acquires the destination's real-clock minimum/maximum.
    const stayRanges={coffee:[60,180],window:[40,120],sofa:[120,300],board:[60,180],server:[45,120],garden:[90,240],terrace:[90,240],lobby:[30,90],meeting:[90,240]};
    const stayBySlot=new Map();
    function stayRange(target){
      const id=target.seat.anchor;if(stayBySlot.has(id))return stayBySlot.get(id);
      const card=places.find(c=>c.slots.includes(id)),room=anchors.get(id)?.room;
      const kind=card?.kind||(/window/.test(id)?'window':({cafe:'coffee',pantry:'coffee',platform:'sofa',mir_nook:'sofa',exec_lounge:'sofa',standup:'board',server:'server',garden:'garden',terrace:'terrace',lobby:'lobby',consult:'meeting',team_meeting:'meeting',release:'meeting',exec:'meeting'})[room]);
      // Formal catalog bounds stay fixed; the place data owns outing stays.
      const range=stayRanges[kind]||card?.stay||[45,120];stayBySlot.set(id,range);return range;
    }
    const formalStayBounds=new WeakMap();
    function formalStay(action,chosen,seconds){
      if(!formalStayBounds.has(chosen)){
        const scale=action.id.startsWith('scene-')?placeTable?.outingRules?.groupStayScale||1.2:1;
        let min=0,max=Infinity;
        for(const t of chosen)if(t&&t.seat.anchor!==t.home.anchorId){const range=stayRange(t);min=Math.max(min,range[0]*scale);max=Math.min(max,range[1]*scale)}
        formalStayBounds.set(chosen,{min,max,scale:min?scale:1});
      }
      const {min,max,scale}=formalStayBounds.get(chosen);
      return Math.min(max,Math.max(seconds*scale,min));
    }
    const targetResources=new WeakMap();
    function resourcesFor(chosen){
      if(!targetResources.has(chosen))targetResources.set(chosen,[...new Set(chosen.flatMap(t=>[...t.outbound,...t.inbound].map(a=>a.id)))]);
      return targetResources.get(chosen);
    }
    const formalCeiling=(family,action,chosen)=>Math.max(family.durationCeilingSeconds,formalStay(action,chosen,action.durationSeconds[1]));
    const homeFormalPeople=new WeakMap(),formalFloors=new WeakMap(),formalHomeKeys=new WeakMap();
    function opportunitiesFor(day,allowed,includeCadence=true){
      const present=new Set(allowed.map(p=>p.id)),weekday=![0,6].includes(new Date(day+'T00:00:00Z').getUTCDay()),opportunities=[];
      for(const family of table.families){
        const parent=family.parent;if(parent.conditions.triggerIds.length||parent.manualPreviewOnlyIn216)continue;
        const group=family.limits.scope==='scene',subjects=group?[null]:parent.participants.filter(id=>present.has(id));
        if(nightCatalog&&family.id==='sig-seongmin-1'){
          // One reserved opportunity for each existing chairman variant during
          // work hours. Keep the original three-hour cooldown and safety path.
          if(present.has('seongmin'))for(const [n,id] of family.memberActionIds.entries()){
            const start=32700+[0,14400,25200][n]+seed(day+'|chairman-work')%60;
            opportunities.push({family:{...family,limits:{...family.limits,maxPerDay:family.memberActionIds.length}},parent,subject:'seongmin',action:actions.get(id),start,base:day+'|'+family.id+'|seongmin',n,group:false,windowEnd:64800});
          }
          continue;
        }
        if(family.limits.cadenceSeconds){
          if(!includeCadence)continue;
          // Floor microexpressions share the canonical opportunity/reservation path.
          // One opportunity per floor regardless of roster size; no render catch-up.
          const cadence=weekday?family.limits.cadenceSeconds:family.limits.weekendCadenceSeconds,base=day+'|'+family.id;
          const candidatePools=new Map(),rotations=new Map();
          let n=0;
          for(const [a,b] of actionWindows(parent,weekday))for(let tick=a;tick<b;tick+=cadence){
            const index=n++,start=tick+unit(base+'|'+index)*3,period=isLate(start)?'late':isEvening(start)?'evening':'day';
            // Leave real calendar gaps for the configured workday breaks.
            // Keep night cadence, authored signatures and group scenes intact.
            const deskCadence=placeTable?.outingRules?.deskAmbientSeconds;
            if(deskCadence&&tick>=32400&&tick<64800&&tick%deskCadence>=cadence)continue;
            if(!candidatePools.has(period)){const pool=[];
              for(const id of family.memberActionIds){const action=actions.get(id);if(!action)continue;
                for(const subject of action.participants){const person=allowed.find(p=>p.id===subject);if(person&&presentAt(subject,start)&&homeAt(person,start).floor===family.limits.floor)pool.push({subject,action})}
              }
              candidatePools.set(period,pool);
            }
            const candidates=candidatePools.get(period);
            if(candidates.length){const offset=seed(base+'|variant|'+index)%candidates.length,key=period+'|'+offset;
              if(!rotations.has(key))rotations.set(key,{pool:candidates,offset});
              opportunities.push({family,parent,...candidates[offset],candidates:rotations.get(key),start,base,n:index,group:false,windowEnd:b})}
          }
          continue;
        }
        for(const subject of subjects){
          const base=day+'|'+family.sourceActionId+(subject?'|'+subject:'');
          // One daily family gate, not one gate per variant or render tick.
          if(unit(base)>=family.limits.probabilityPerDay*(weekday?1:table.rules.weekendFrequencyScale??1))continue;
          const ranges=actionWindows(parent,weekday);if(!ranges.length)continue;
          for(let n=0;n<family.limits.maxPerDay;n++){
            const timeSeed=family.limits.cooldownSeconds>=86400?family.id+'|'+subject:base;
            let range=ranges[n%ranges.length];
            if(nightCatalog){let pick=unit(base+'|window|'+n)*ranges.reduce((sum,[a,b])=>sum+b-a,0);range=ranges.find(([a,b])=>(pick-=b-a)<0)||ranges.at(-1)}
            const start=range[0]+Math.floor(unit(timeSeed+'|time|'+n)*(range[1]-range[0]));
            const id=family.memberActionIds[seed(base+'|variant|'+n)%family.memberActionIds.length],action=actions.get(id);
            if(action)opportunities.push({family,parent,subject,action,start,base,n,group,windowEnd:range[1]});
          }
        }
      }
      return opportunities;
    }
    function plan(day,{chairmanPresent=false,presentIds=null}={}){
      const allowed=persons.filter(p=>(p.id!=='seongmin'||chairmanPresent)&&(!presentIds||presentIds.includes(p.id))),present=new Set(allowed.map(p=>p.id));
      const key=day+'|'+[...present].sort().join(','),old=cache.get(key);if(old)return old;
      const weekday=![0,6].includes(new Date(day+'T00:00:00Z').getUTCDay()),events=[],opportunities=opportunitiesFor(day,allowed);
      opportunities.sort((a,b)=>a.start-b.start||b.action.layer-a.action.layer||a.base.localeCompare(b.base));
      const lastNonWork=new Map(),lastMove=new Map(),counts=new Map(),lastFamily=new Map();let groups=0,teacherCompletedAt=[];
      // Only displaced presence homes can block somebody else's destination.
      const actorUntil=new Map(),signatureUntil=new Map(),groupUntil=new Map();let latestAcceptedStart=-Infinity;
      const displacedHomes=allowed.filter(p=>homeAt(p,0)!==p.home);
      if(nightCatalog){
        // Conservative previous-day envelope keeps cooldowns across midnight without
        // replay, persistence, recursive plans, or dependence on which day was viewed.
        // A rejected prior opportunity can only reduce early-day exposure, never add it.
        const previousDay=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
        for(const o of opportunitiesFor(previousDay,allowed,false)){
          const chosen=targets(o.action,o.subject,previousDay,o.start);if(!chosen.length||chosen.some(t=>!t))continue;
          const travel=chosen.reduce((sum,t)=>sum+[t.outbound,t.inbound].reduce((total,path)=>total+path.slice(1).reduce((seconds,to,i)=>{const from=path[i];return seconds+travelSeconds(from,to)},0),0),0);
          const retryEnvelope=chosen.some(t=>places.some(p=>p.kind==='window'&&p.slots.includes(t.seat.anchor)))?60:0;
          const end=o.start+retryEnvelope+formalCeiling(o.family,o.action,chosen)+travel-86400,counter=o.family.id+'|'+(o.subject||'scene');
          lastFamily.set(counter,Math.max(lastFamily.get(counter)??-Infinity,o.start+retryEnvelope-86400));
          for(const t of chosen){
            if(o.action.personalNonWork)lastNonWork.set(t.id,Math.max(lastNonWork.get(t.id)??-Infinity,end));
            if(anchors.get(t.seat.anchor).floor!==t.home.floor)lastMove.set(t.id,Math.max(lastMove.get(t.id)??-Infinity,end));
          }
        }
      }
      function available(targets,start,end,signature=false,group=false){
        if(!targets.length||targets.some(t=>!t||!present.has(t.id)||!presentAt(t.id,start)||!presentAt(t.id,end-.001)))return false;
        if(nightCatalog){
          // Reject excursions spanning a departure or a lounge/home switch.
          if(targets.some(t=>homeAt(personById.get(t.id),start).anchorId!==homeAt(personById.get(t.id),end-.001).anchorId))return false;
          if((isLate(start)||isEvening(start))&&targets.some(t=>displacedHomes.some(p=>presentAt(p.id,start)&&p.id!==t.id&&homeAt(p,start).anchorId===t.seat.anchor&&!targets.some(q=>q.id===p.id))))return false;
        }
        // Accepted formal events start chronologically. In that case each
        // overlap predicate reduces exactly to its latest end at this start.
        // Keep the interval fallback for nonchronological or empty intervals.
        if(start>=latestAcceptedStart&&end>start){
          if(targets.some(t=>(actorUntil.get(t.id)??-Infinity)>start))return false;
          if(signature&&targets.some(t=>(signatureUntil.get(anchors.get(t.seat.anchor).floor)??-Infinity)>start))return false;
          if(group&&targets.some(t=>(groupUntil.get(anchors.get(t.seat.anchor).floor)??-Infinity)>start))return false;
          return targets.length===1||new Set(targets.map(t=>t.seat.anchor)).size===targets.length;
        }
        const solo=targets.length===1,ids=solo?null:new Set(targets.map(t=>t.id));
        if(!solo&&new Set(targets.map(t=>t.seat.anchor)).size!==targets.length)return false;
        // Actor/floor eligibility first; actual slot/door intervals are reserved below.
        return !ledgerOverlaps(events,start,end).some(e=>e.people.some(t=>solo?t.id===targets[0].id:ids.has(t.id))||signature&&e.layer===2&&e.floors.some(f=>targets.some(t=>anchors.get(t.seat.anchor).floor===f))||group&&e.layer===3&&e.floors.some(f=>targets.some(t=>anchors.get(t.seat.anchor).floor===f)));
      }
      for(const o of opportunities){
        const before=events.length;
        try{
        if(o.candidates){
          const {pool,offset}=o.candidates;let chosen;
          for(let i=0;i<pool.length;i++){const c=pool[(offset+i)%pool.length],people=targets(c.action,c.subject,day,o.start);if(available(people,o.start,o.start+formalCeiling(o.family,c.action,people))){chosen=c;break}}
          if(!chosen)continue;Object.assign(o,chosen);
        }
        const {family,parent,subject,action,start,group}=o,counter=family.id+'|'+(family.limits.cadenceSeconds?'floor':subject||'scene');
        if((counts.get(counter)||0)>=family.limits.maxPerDay||start-(lastFamily.get(counter)??-Infinity)<family.limits.cooldownSeconds||group&&groups>=table.rules.groupGlobalDailyMax)continue;
        const actionWindow=actionWindows(action,weekday).find(([a,b])=>start>=a&&start<b);if(!actionWindow)continue;
        const parentTargets=targets(parent,subject,day,start),chosen=targets(action,subject,day,start);
        if(!available(parentTargets,start,start+formalCeiling(family,parent,parentTargets),parent.layer===2,group)||!chosen.length||chosen.some(t=>!t))continue;
        const changed=chosen.filter(t=>anchors.get(t.seat.anchor).floor!==t.home.floor);
        if(changed.some(t=>start-(lastMove.get(t.id)??-Infinity)<table.rules.floorChanging.initialMinIntervalSeconds))continue;
        if(action.personalNonWork&&chosen.some(t=>start-(lastNonWork.get(t.id)??-Infinity)<table.rules.personalNonWork.initialMinIntervalSeconds))continue;
        const catalogDuration=Math.min(family.durationCeilingSeconds,action.durationSeconds[0]+Math.floor(unit(o.base+'|duration|'+o.n)*(action.durationSeconds[1]-action.durationSeconds[0]+1)));
        let duration=formalStay(action,chosen,catalogDuration);
        // One route at a time inside a group; reserve the whole excursion atomically.
        // This conservative FIFO also keeps shared doors/elevators below capacity.
        const atHome=chosen.every(t=>t.outbound.length===1&&t.inbound.length===1);
        if(atHome&&!homeFormalPeople.has(chosen))homeFormalPeople.set(chosen,chosen.map(t=>({...t,out:[],back:[]})));
        let cursor=start;const people=atHome?homeFormalPeople.get(chosen):chosen.map(t=>({...t}));
        function travel(t,p,phase){
          const legs=[];for(let i=1;i<p.length;i++){
            const from=p[i-1],to=p[i],seconds=travelSeconds(from,to);if(!seconds)continue;
            legs.push({from:from.id,to:to.id,start:cursor,end:cursor+seconds});cursor+=seconds;
          }t[phase]=legs;
        }
        if(!atHome)for(const t of travelOrder(people,'outbound'))travel(t,t.outbound,'out');
        // FIFO waiting counts as AT_PLACE too. Bound each away participant's
        // total stay, including earlier arrival and later return departure.
        const minimumStay=formalStay(action,chosen,0);
        if(!atHome&&minimumStay){
          let returnDelay=0;const scale=action.id.startsWith('scene-')?placeTable?.outingRules?.groupStayScale||1.2:1;
          for(const t of travelOrder(people,'inbound')){
            if(t.seat.anchor!==t.home.anchorId)duration=Math.min(duration,stayRange(t)[1]*scale-(cursor-(t.out.at(-1)?.end??cursor))-returnDelay);
            returnDelay+=pathDuration(t.inbound);
          }
          if(duration<minimumStay)continue;
        }
        const performStart=cursor,performEnd=cursor+duration;cursor=performEnd;
        if(!atHome)for(const t of travelOrder(people,'inbound'))travel(t,t.inbound,'back');
        const end=cursor;
        if(end>Math.min(o.windowEnd,actionWindow[1])||!available(people,start,end,action.layer===2,group))continue;
        const selfies=table.rules.hinaBalance.selfieActionIds.includes(action.id);
        if(selfies&&teacherCompletedAt.filter(t=>t<=start).length<=events.filter(e=>table.rules.hinaBalance.selfieActionIds.includes(e.actionId)).length)continue;
        const resources=resourcesFor(chosen);
        if(!formalFloors.has(chosen))formalFloors.set(chosen,[...new Set(chosen.map(t=>anchors.get(t.seat.anchor).floor))]);
        const event={id:o.base+'|'+o.n,actionId:action.id,familyId:family.id,layer:action.layer,start,end,performStart,performEnd,duration,runtimeDurationCeilingSeconds:formalCeiling(family,action,chosen),personalNonWork:action.personalNonWork,people,resources,floors:formalFloors.get(chosen)};
        // available() already proved actor/floor eligibility for this interval.
        // Accepted away routes continuously protect every allowed home, so a
        // cached home-only proof has no remaining resource or moving conflict.
        if(atHome&&!formalHomeKeys.has(chosen))formalHomeKeys.set(chosen,people.map(t=>t.id+':'+t.home.anchorId).join(','));
        const staticKey=atHome?rosterKey(allowed)+'|'+formalHomeKeys.get(chosen)+'|'+(isLate(start)||isEvening(start))+'|'+(isLate(end-.001)||isEvening(end-.001)):null;
        if(atHome&&staticSafe.has(staticKey))events.push(event);
        else if(!reserve(event,events,allowed))continue;
        latestAcceptedStart=Math.max(latestAcceptedStart,start);
        for(const t of people)actorUntil.set(t.id,Math.max(actorUntil.get(t.id)??-Infinity,end));
        const floorUntil=action.layer===2?signatureUntil:action.layer===3?groupUntil:null;
        if(floorUntil)for(const floor of event.floors)floorUntil.set(floor,Math.max(floorUntil.get(floor)??-Infinity,end));
        counts.set(counter,(counts.get(counter)||0)+1);lastFamily.set(counter,start);
        if(group)groups++;
        if(table.rules.hinaBalance.teacherActionIds.includes(action.id))teacherCompletedAt.push(performEnd);
        if(action.personalNonWork)for(const t of people)lastNonWork.set(t.id,end);
        if(changed.length)for(const t of changed)lastMove.set(t.id,end);
        }finally{
          // Keep a gated catalog opportunity alive after a transient reservation
          // refusal. Reinsert chronologically; do not reroll the action or budget.
          const counter=o.family.id+'|'+(o.subject||'scene'),nextTime=o.start+30;
          if(events.length===before&&!o.family.limits.cadenceSeconds&&o.family.limits.cooldownSeconds<86400&&(o.retry||0)<2&&nextTime<o.windowEnd&&(counts.get(counter)||0)<o.family.limits.maxPerDay&&(o.subject==='seongmin'||targets(o.action,o.subject,day,o.start).some(t=>t&&places.some(p=>p.kind==='window'&&p.slots.includes(t.seat.anchor))))&&!events.some(e=>e.actionId===o.action.id&&e.people.some(t=>t.id===o.subject))){
            const next={...o,start:nextTime,retry:(o.retry||0)+1};let lo=opportunities.indexOf(o)+1,hi=opportunities.length;
            while(lo<hi){const mid=(lo+hi)>>>1;if(opportunities[mid].start<next.start)lo=mid+1;else hi=mid}
            opportunities.splice(lo,0,next);
          }
        }
      }
      if(cache.size>=4)cache.delete(cache.keys().next().value);cache.set(key,events);return events;
    }
    // Idle liveliness: each floor rotates its people through short visible bits (a playful or
    // time-of-day line, sometimes standing, sometimes a stroll to another room through its door).
    // Each person gets at most one bit per cycle; everyone else keeps a personal base-work line.
    // Pure function of the local clock; scheduled events always win.
    const BEAT=2.4,ACTIVE_BEATS=4.5,MIN_CYCLE=12;
    const idlePools={
      day:[['키보드 두드리는 중'],['보고서 다듬는 중'],['메일함 정리 중'],['몰래 인스타 순찰 중'],['간식 서랍 점검 중'],['고양이 영상 1분만…'],['기지개 켜는 중','stand'],['옆자리랑 수다 중'],['커피 리필 고민 중','stand'],['생각 정리 중'],['스트레칭 중','stand'],['메모에 낙서 중']],
      evening:[['가방 챙기는 중','stand'],['오늘 할 일 체크 중'],['저녁 메뉴 검색 중'],['간식 서랍 점검 중'],['몰래 인스타 순찰 중'],['퇴근길 날씨 확인 중'],['옆자리랑 수다 중'],['고양이 영상 1분만…'],['기지개 켜는 중','stand'],['퇴근 시간 카운트다운 중'],['스트레칭 중','stand']],
      late:[['야식 고민 중'],['한 줄만 더 고민 중','stand'],['졸음 참는 중'],['코드 한 줄만 더'],['몰래 인스타 순찰 중'],['기지개 켜는 중','stand'],['플레이리스트 고르는 중'],['간식 서랍 점검 중']],
      lounge:[['라운지에서 간식 나누는 중'],['소파에서 수다 중'],['라운지에서 몰래 인스타 순찰 중'],['야식 메뉴 투표 중'],['라운지에서 야근 이야기 중']],
      loungeLate:[['라운지에서 야식 고민 중'],['소파에서 꾸벅꾸벅'],['라운지에서 조용히 수다 중'],['라운지에서 별 보는 중']]
    };
// Desk words never imply travel. Personal lines follow the seeded voice/quirks;
    // all original playful words remain available in their original time buckets.
    const legacyDeskVoice={
      hani:['커진 아이디어 세 줄로 줄이는 중','다음 기획 이름 혼자 지어보는 중','칭찬받은 문장 다시 읽는 중','아이디어에 별표 하나 더 치는 중'],
      yuna:['제가요?! 하고 다시 확인 중','메모를 담당자별로 나누는 중','새 요청 차근차근 읽는 중','놓친 메모 없는지 살피는 중'],
      gaeun:['일정 사이 여유 한 칸 찾는 중','체크 표시 가지런히 맞추는 중','빠진 후속 메모 챙기는 중','다음 약속 준비물 적는 중'],
      seoyun:['큰 문제를 작은 조각으로 나누는 중','설계 메모에 화살표 더하는 중','바꿀 범위 조용히 짚는 중','복잡한 흐름 한 줄로 잇는 중'],
      dohyun:['일단 재현부터 해보는 중','작은 버그 하나 끝내는 중','테스트 결과 기다리는 중','고친 부분 다시 눌러보는 중'],
      serin:['숫자 두 줄 나란히 비교 중','반복 작업 줄일 방법 찾는 중','패턴 하나 더 발견하는 중','실험 결과에 밑줄 긋는 중'],
      yuri:['확인한 것만 체크하는 중','놓친 예외 하나 더 찾는 중','미검증 메모 따로 적는 중','통과 기준 다시 읽는 중'],
      arin:['작은 화면으로 다시 보는 중','문장 한 줄 덜어내는 중','누르는 순서 따라가 보는 중','읽기 편한 간격 고민 중'],
      jieun:['안 되는 이유 차근히 적는 중','이번 달 숫자 맞춰보는 중','지출 한 줄 다시 계산 중','작은 비용도 한 번 더 보는 중'],
      haru:['장바구니 하나 빼는 중','예쁜데 꼭 필요한지 고민 중','가격표 두 개 비교 중','읽던 책 제목 메모 중'],
      naeun:['밥 먹었는지 슬쩍 묻는 중','어깨 힘 빼라고 손짓 중','오늘 운동 횟수 세는 중','무리한 계획 줄여보는 중'],
      hina:['일본어 단어 혼자 퀴즈 중','정답에 동그라미 치는 중','칭찬 한 줄 옆에 적는 중','헷갈린 한자 다시 보는 중'],
      minji:['오늘 사건 제목 뽑는 중','명장면 하나 떠올리는 중','감동 포인트 메모 중','리뷰 첫 문장 고치는 중'],
      sooyeon:['다음 여행 코스 그리는 중','경기 결과 다시 확인 중','자전거 탈 날씨 찾는 중','가보고 싶은 곳 별표 중'],
      sua:['후속 조치 빠짐없이 챙기는 중','담당자 이름 밑줄 긋는 중','칭찬받고 헤헤 웃는 중','고객 메모 한 번 더 읽는 중'],
      taeo:['요구사항 번호 붙이는 중','고객 표현 쉬운 말로 바꾸는 중','흩어진 요청 한데 묶는 중','빠진 조건 하나 찾는 중'],
      daon:['좋은 전망의 반대 근거 찾는 중','하방 시나리오 조용히 적는 중','위험 신호 한 번 더 확인 중','작은 가정부터 다시 보는 중'],
      yoonseul:['궁금한 주제 하나 더 적는 중','읽을 순서 차곡차곡 정리 중','작은 배움끼리 연결하는 중','독서 메모에 질문 더하는 중']
    };
    const deskVoice=placeTable?.behavior?.deskVoice||legacyDeskVoice;
    const extraIdle={
      day:['물 한 모금 마시는 중','지운 문장 다시 쓰는 중','오늘 날짜 한 번 더 보는 중','노래 제목 떠올리는 중','단축키 하나 외우는 중','안 읽은 알림 세는 중','펜 뚜껑 찾는 중','손목 가볍게 푸는 중','점심 후보 두 개로 줄이는 중','사진첩 잠깐 넘기는 중','책갈피 문장 다시 읽는 중','모니터 밝기 조절 중','할 일 하나 지우는 중','가사 없이 흥얼거리는 중','책상 메모 순서 바꾸는 중','충전 케이블 정리 중','물병 얼마나 남았나 보는 중','집중 음악 바꿔보는 중','작은 오타 찾는 중','메모 색깔 고르는 중','알람 소리 줄이는 중','읽던 문장에 밑줄 긋는 중','타이머 남은 시간 보는 중'],
      evening:['오늘 잘한 일 하나 적는 중','내일 첫 할 일 적는 중','이어폰 챙겼나 확인 중','휴대폰 배터리 확인 중','저녁 약속 시간 보는 중','오늘 찍은 사진 고르는 중','읽다 만 기사 마저 읽는 중','할 일 목록 접어두는 중','퇴근 음악 골라두는 중','메모 제목 날짜로 바꾸는 중','오늘의 작은 성공 체크 중','가방 속 충전기 찾는 중','집에 가서 볼 영화 고르는 중','내일 날씨 미리 보는 중','답장 한 줄 마무리 중','노트 마지막 장 넘기는 중','휴대폰 알림 정리 중','저녁 뭐 먹지 투표 중'],
      late:['눈 비비고 다시 읽는 중','물 한 모금으로 잠 깨는 중','야식 후보 두 개로 줄이는 중','소리 줄이고 음악 듣는 중','오타 하나 조용히 고치는 중','시계 보고 살짝 놀라는 중','따뜻한 차 마실까 고민 중','마지막 할 일 표시 중','눈 감고 십 초 쉬는 중','내일의 나에게 메모 중','졸린 눈으로 문장 줄이는 중','오늘은 여기까지 고민 중','아침 알람 맞추는 중','손가락 가볍게 푸는 중','조용히 하품 삼키는 중'],
      lounge:['라운지에서 오늘 이야기 듣는 중','라운지에서 내일 계획 묻는 중','소파에서 웃음 참는 중','라운지에서 노래 추천하는 중','소파에서 영화 제목 맞히는 중','라운지에서 간식 봉지 접는 중','라운지에서 사진 한 장 보여주는 중','소파에서 고개 끄덕이는 중'],
      loungeLate:['라운지에서 작은 목소리로 웃는 중','소파에서 물 한 모금 마시는 중','라운지에서 마지막 버스 확인 중','소파에서 잠깐 눈 쉬는 중','라운지에서 야식 후보 고르는 중','소파에서 조용히 음악 듣는 중','라운지에서 오늘 고생했다고 말하는 중','소파에서 내일 할 일 적는 중']
    };
    const idlePosePools=Object.fromEntries(Object.entries(idlePools).map(([kind,pool])=>[kind,[...pool]]));
    for(const [kind,lines]of Object.entries(extraIdle))idlePools[kind].push(...lines.map(line=>[line]));

    function idleRoster(day,floor,seconds){return persons.filter(p=>p.id!=='mir'&&p.id!=='seongmin'&&presentAt(p.id,seconds)&&homeAt(p,seconds).floor===floor).map(p=>p.id).sort()}
    const pickCache=new Map();
    function beatPick(day,floor,k){const key=day+'|'+floor+'|'+k;if(pickCache.has(key))return pickCache.get(key);if(pickCache.size>4000)pickCache.delete(pickCache.keys().next().value);const pick=rotationPick(day,floor,k);pickCache.set(key,pick);return pick}
    function rotationPick(day,floor,k){const roster=idleRoster(day,floor,k*BEAT);if(!roster.length)return null;
      // People sit evenly spaced in the cycle, so quiet gaps are short and nobody repeats early.
      const order=[...roster].sort((a,b)=>seed(day+'|cycle|'+floor+'|'+a)-seed(day+'|cycle|'+floor+'|'+b)),len=Math.max(MIN_CYCLE,order.length),pos=((k%len)+len)%len;
      return order.find((_,i)=>Math.floor(i*len/order.length)===pos)??null;
    }
    // Consecutive beats walk a per-floor shuffled pool, so concurrent bits never repeat a line.
    const idleOrders=new Map();
    function poolLine(day,floor,kind,pool,j){const key=day+'|'+floor+'|'+kind+'|'+pool.length;let order=idleOrders.get(key);if(!order){order=pool.map((_,i)=>i).sort((a,b)=>seed(day+floor+kind+a)-seed(day+floor+kind+b));if(idleOrders.size>=80)idleOrders.delete(idleOrders.keys().next().value);idleOrders.set(key,order)}return pool[order[((j%pool.length)+pool.length)%pool.length]]}
    function idleFlavour(day,id,floor,seconds,lounge,late,events=[]){
      const k=Math.floor(seconds/BEAT);
      for(let j=k;j>k-ACTIVE_BEATS;j--)if(beatPick(day,floor,j)===id){
        // A bit never runs into, or straight out of, the person's scheduled action.
        const from=j*BEAT,to=from+ACTIVE_BEATS*BEAT;if(ledgerOverlaps(events,from-5,to+2).some(e=>e.people.some(t=>t.id===id)))return null;
        for(const pair of placeTable?.behavior?.deskPairs||[])if(pair.people.includes(id)){
          const peers=pair.people.map(id=>personById.get(id)),homes=peers.map(p=>homeAt(p,from));
          if(peers.some(p=>!presentAt(p.id,from))||homes.some(h=>h.floor!==floor)||gap({seat:slot(homes[0].anchorId)},{seat:slot(homes[1].anchorId)})>350)continue;
          for(let q=Math.floor(from/BEAT)-6;q<=Math.floor(to/BEAT)+2;q++){
            const begin=q*BEAT,end=begin+ACTIVE_BEATS*BEAT;
            if((begin<to&&from<end||Math.abs(begin-from)<14)&&beatPick(day,floor,q)===pair.people[0]&&Math.floor(q/MIN_CYCLE)%7===seed(pair.people.join())%7&&!ledgerOverlaps(events,begin-5,end+2).some(e=>e.people.some(t=>pair.people.includes(t.id))))return null;
          }
        }
        if(seconds>=to)continue;
        const kind=lounge?late?'loungeLate':'lounge':late?'late':isEvening(seconds)?'evening':'day',cycle=Math.floor(j/MIN_CYCLE),voice=!lounge&&deskVoice[id];
        let [line]=poolLine(day,floor,kind,idlePools[kind],j+cycle*5);
        const [,pose]=poolLine(day,floor,kind,idlePosePools[kind],j+cycle*5);
        const roster=idleRoster(day,floor,from),generic=cycle%4===3;
        if(voice&&!generic)line=voice[(cycle+seed(day+'|'+id))%voice.length];
        const moment=placeTable?.behavior?.moments.find(m=>from/3600>=m.hours[0]&&from/3600<m.hours[1]);
        if(!lounge&&moment&&cycle%11===seed(id)%11&&id===roster[(cycle+seed(day+moment.id))%roster.length])line=moment.lines[(Math.floor(cycle/11)+seed(id))%moment.lines.length];
        // Text lasts 10.8s. One gentle posture change keeps a two-person floor
        // visually alive without cycling that person's words every few seconds.
        return {beat:j,line,pose:seconds-from>=5.4?(pose==='stand'?'sit':'stand'):pose};
      }
      return null;
    }
    // All trajectories use the art's foot coordinates and a fixed screen speed.
    const SCREEN_SPEED=180,BLOCK=600,blocks=new Map(),travelCache=new Map(),pathDurations=new WeakMap(),idleLedgers=new WeakMap();
    const pixels=p=>[p[0]*(art.width||1672)/100,p[1]*(art.height||941)/100];
    function travelOrder(people,phase){
      if(people.length<2)return people;
      const dependencies=new Map(people.map(t=>[t.id,new Set()]));
      for(const moving of people)for(const seated of people){if(moving===seated)continue;
        const point=pixels([seated.seat.x,seated.seat.y]),floor=anchors.get(seated.seat.anchor).floor;
        const crosses=moving[phase].slice(1).some((to,i)=>{const from=moving[phase][i];if(from.floor!==floor||to.floor!==floor)return false;
          const a=pixels(visualPoint(from)),b=pixels(visualPoint(to)),dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,u=length?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/length)):0;
          return Math.hypot(a[0]+u*dx-point[0],a[1]+u*dy-point[1])<24.01;
        });
        if(crosses)dependencies.get(phase==='outbound'?seated.id:moving.id).add(phase==='outbound'?moving.id:seated.id);
      }
      const pending=[...people],ordered=[];
      while(pending.length){const index=pending.findIndex(t=>[...dependencies.get(t.id)].every(id=>ordered.some(p=>p.id===id)));
        if(index<0)return people;ordered.push(...pending.splice(index,1));
      }
      return ordered;
    }
    function travelSeconds(a,b){let targets=travelCache.get(a.id);if(!targets){targets=new Map();travelCache.set(a.id,targets)}if(targets.has(b.id))return targets.get(b.id);const p=pixels(visualPoint(a)),q=pixels(visualPoint(b)),value=a.floor!==b.floor?1.6:Math.hypot(p[0]-q[0],p[1]-q[1])/SCREEN_SPEED;targets.set(b.id,value);return value}
    function pathDuration(nodes){if(!pathDurations.has(nodes))pathDurations.set(nodes,nodes.slice(1).reduce((sum,to,i)=>sum+travelSeconds(nodes[i],to),0));return pathDurations.get(nodes)}
    const walkRunCache=new WeakMap();
    function phaseRuns(legs){let runs=walkRunCache.get(legs);if(!runs){runs=buildWalkRuns(legs);walkRunCache.set(legs,runs)}return runs}
    function stateAt(event,t,seconds,reduced=false){
      const outEnd=t.out.at(-1)?.end??event.start,backStart=t.back[0]?.start??event.end;
      const returned=t.back.length&&seconds>=t.back.at(-1).end;
      const state=returned?'AT_HOME':seconds<outEnd?'GOING':seconds>=backStart?'RETURNING':t.seat.anchor===t.home.anchorId?'AT_HOME':'AT_PLACE';
      const leg=(seconds<outEnd||seconds>=backStart)?(seconds<outEnd?t.out:t.back).find(l=>l.start<=seconds&&seconds<l.end):null;
      if(leg&&!reduced){
        const a=anchors.get(leg.from),b=anchors.get(leg.to),pa=visualPoint(a);
        if(a.floor!==b.floor)return {state,seat:slot(a.id,'stand'),floor:a.floor,walking:false,waiting:true,position:pa};
        const phase=seconds<outEnd?t.out:t.back,run=phaseRuns(phase).find(r=>r.start<=seconds&&seconds<r.end);
        const u=run&&run.duration>0?(seconds-run.start)/run.duration:(seconds-leg.start)/(leg.end-leg.start);
        const pos=run?sampleCurve(run.curve,easeRun(u,run.duration)*run.curve.totalLen).position:pa;
        return {state,seat:slot(a.id,'stand'),floor:a.floor,walking:true,waiting:false,position:pos};
      }
      if(!reduced&&(state==='GOING'||state==='RETURNING')){
        const phase=state==='GOING'?t.out:t.back,previous=phase.filter(l=>l.end<=seconds).at(-1),next=phase.find(l=>l.start>seconds);
        if(previous&&next){const seat=slot(previous.to,'stand');return {state,seat,floor:anchors.get(previous.to).floor,walking:false,waiting:true,position:null}}
      }
      const at=seconds>=outEnd&&seconds<backStart,seat=at?t.seat:slot(t.home.anchorId,t.id==='mir'?'stand':'sit');
      return {state,seat,floor:anchors.get(seat.anchor).floor,walking:false,position:null};
    }
    function positionAt(id,seconds,ledger,reduced=false){
      const e=ledger.find(e=>e.start<=seconds&&seconds<e.end&&e.people.some(t=>t.id===id));
      if(e)return stateAt(e,e.people.find(t=>t.id===id),seconds,reduced);
      const p=personById.get(id);if(!p||!presentAt(id,seconds))return null;
      const h=homeAt(p,seconds),seat=slot(h.anchorId,id==='mir'?'stand':'sit');return {seat,floor:h.floor,walking:false,position:null};
    }
    // Compile immutable proposal geometry once. Sweep samples update two small
    // scratch points instead of allocating renderer state/position objects.
    const sweepTracks=new WeakMap(),sweepSeats=new WeakMap(),sweepEdges=new Map();
    function sweepSeat(seat){let point=sweepSeats.get(seat);if(!point){point=pixels([seat.x,seat.y]);sweepSeats.set(seat,point)}return point}
    function sweepEdge(l){
      let targets=sweepEdges.get(l.from);if(!targets){targets=new Map();sweepEdges.set(l.from,targets)}
      let g=targets.get(l.to);if(!g){const a=anchors.get(l.from),b=anchors.get(l.to);g={floor:a.floor,walking:a.floor===b.floor,pa:visualPoint(a),pb:visualPoint(b),to:sweepSeat(slot(l.to,'stand')),toFloor:b.floor};targets.set(l.to,g)}return g;
    }
    function sweepPoint(event,t,seconds,point){
      let track=sweepTracks.get(t);
      if(!track){
        const home=slot(t.home.anchorId,t.id==='mir'?'stand':'sit');
        track={out:t.out,back:t.back,outEnd:t.out.at(-1)?.end??event.start,backStart:t.back[0]?.start??event.end,home:sweepSeat(home),homeFloor:anchors.get(home.anchor).floor,stay:sweepSeat(t.seat),stayFloor:anchors.get(t.seat.anchor).floor};
        sweepTracks.set(t,track);
      }
      point.walking=false;
      if(seconds<track.outEnd||seconds>=track.backStart){
        const legs=seconds<track.outEnd?track.out:track.back;let lo=0,hi=legs.length;
        while(lo<hi){const mid=(lo+hi)>>>1;if(legs[mid].start<=seconds)lo=mid+1;else hi=mid}
        const l=legs[lo-1];
        if(l&&seconds<l.end){const g=sweepEdge(l),ratio=(seconds-l.start)/(l.end-l.start),{pa,pb}=g;
          point.floor=g.floor;point.walking=g.walking;
          point.x=(g.walking?pa[0]+(pb[0]-pa[0])*ratio:pa[0])*(art.width||1672)/100;
          point.y=(g.walking?pa[1]+(pb[1]-pa[1])*ratio:pa[1])*(art.height||941)/100;return;
        }
        if(l&&lo<legs.length){const g=sweepEdge(l);point.floor=g.toFloor;point.x=g.to[0];point.y=g.to[1];return}
      }
      const staying=seconds>=track.outEnd&&seconds<track.backStart,p=staying?track.stay:track.home;
      point.floor=staying?track.stayFloor:track.homeFloor;point.x=p[0];point.y=p[1];
    }
    function clearSweep(candidate,t,own,id,other,ticks,optionalCrossing){
      const p={},q={};let previous=false,rx=0,ry=0,previousLimit=0,previousFloor;
      const tracks=own?.map(e=>({e,t:e.people.find(t=>t.id===id)}));
      for(const seconds of ticks){
        sweepPoint(candidate,t,seconds,p);
        if(other)sweepPoint(candidate,other,seconds,q);
        else{
          let track;for(const row of tracks)if(row.e.start<=seconds&&seconds<row.e.end){track=row;break}
          if(track)sweepPoint(track.e,track.t,seconds,q);
          else{const person=personById.get(id);if(!person||!presentAt(id,seconds)){previous=false;continue}
            const home=homeAt(person,seconds),seat=slot(home.anchorId,id==='mir'?'stand':'sit');q.floor=home.floor;q.x=seat.x*(art.width||1672)/100;q.y=seat.y*(art.height||941)/100;q.walking=false;
          }
        }
        if(p.floor!==q.floor){previous=false;continue}
        const limit=optionalCrossing&&p.walking&&q.walking?30:p.walking||q.walking?24:20,x=p.x-q.x,y=p.y-q.y;
        if(Math.hypot(x,y)<limit+.01)return false;
        if(previous&&previousFloor===p.floor){const dx=x-rx,dy=y-ry,v=dx*dx+dy*dy,u=v?Math.max(0,Math.min(1,-(rx*dx+ry*dy)/v)):0;
          if(Math.hypot(rx+u*dx,ry+u*dy)<Math.max(limit,previousLimit)+.01)return false;
        }
        previous=true;rx=x;ry=y;previousFloor=p.floor;previousLimit=limit;
      }
      return true;
    }
    function gap(p,q){const a=pixels(p.position||[p.seat.x,p.seat.y]),b=pixels(q.position||[q.seat.x,q.seat.y]);return Math.hypot(a[0]-b[0],a[1]-b[1])}
    function resourceEndpoints(e){
      if(intervalCache.has(e))return intervalCache.get(e);
      const result=new Map(),add=(id,start,end)=>{
        let ranges=result.get(id);if(!ranges){ranges=[];result.set(id,ranges)}
        // Adjacent legs and the stay reserve one continuous node interval.
        // Flat endpoint pairs preserve the exact union without range objects.
        if(ranges.length&&ranges[ranges.length-1]===start)ranges[ranges.length-1]=end;
        else ranges.push(start,end);
      };
      for(const t of e.people){
        for(const l of t.out){add(l.from,l.start,l.end);add(l.to,l.start,l.end)}
        add(t.seat.anchor,t.out.at(-1)?.end??e.start,t.back[0]?.start??e.end);
        for(const l of t.back){add(l.from,l.start,l.end);add(l.to,l.start,l.end)}
      }
      // Internal cache only; do not alter the public event shape or formal ledger.
      intervalCache.set(e,result);return result;
    }
    // Keep the public inspection API's original {start,end} ranges. Runtime
    // conflict checks use the flat endpoints; views are built only on request.
    const intervalViews=new WeakMap();
    function resourceIntervals(e){
      let view=intervalViews.get(e);
      if(!view){view=new Map();for(const [id,ends]of resourceEndpoints(e)){
        const ranges=[];for(let i=0;i<ends.length;i+=2)ranges.push({start:ends[i],end:ends[i+1]});view.set(id,ranges);
      }intervalViews.set(e,view)}
      return view;
    }
    const resourceSets=new WeakMap();
    function resourceConflict(a,b){
      let ids=resourceSets.get(b.resources);if(!ids){ids=new Set(b.resources);resourceSets.set(b.resources,ids)}
      const person=a.people[0];
      if(a.resources.length===1&&a.people.length===1&&!person.out.length&&!person.back.length&&person.seat.anchor===a.resources[0]){
        if(!ids.has(a.resources[0]))return false;
        const ranges=resourceEndpoints(b).get(a.resources[0]);
        if(ranges)for(let i=0;i<ranges.length;i+=2)if(a.start<ranges[i+1]&&ranges[i]<a.end)return true;
        return false;
      }
      // Most nearby formal expressions share no route node. Build interval
      // maps lazily and inspect only shared resources, without nested callbacks.
      let x,y;
      for(const id of a.resources){
        if(!ids.has(id))continue;
        if(!x){x=resourceEndpoints(a);y=resourceEndpoints(b)}
        const left=x.get(id),right=y.get(id);if(!left||!right)continue;
        for(let i=0;i<left.length;i+=2)for(let j=0;j<right.length;j+=2)if(left[i]<right[j+1]&&right[j]<left[i+1])return true;
      }
      return false;
    }
    const eventMotion=new WeakMap(),stationaryMotion={moving:false};
    const resourceFloorCache=new WeakMap(),intermediateFloorCache=new WeakMap();
    function resourceFloors(e){
      let floors=resourceFloorCache.get(e.resources);
      if(!floors){floors=new Set(e.resources.map(id=>anchors.get(id).floor));resourceFloorCache.set(e.resources,floors)}
      return floors;
    }
    function sharesResourceFloor(e,floors){for(const floor of resourceFloors(e))if(floors.has(floor))return true;return false}
    function motion(e){
      let value=eventMotion.get(e);
      if(!value){value=e.people.some(t=>t.seat.anchor!==t.home.anchorId)?{moving:true,floors:new Set(e.people.flatMap(t=>[t.home.floor,anchors.get(t.seat.anchor).floor]))}:stationaryMotion;eventMotion.set(e,value)}
      return value;
    }
    function floorCapacity(candidate,nearby){
      const own=motion(candidate);if(!own.moving)return true;
      // A single actor with no moving neighbour fits every existing time cap.
      if(!nearby.length&&candidate.people.length===1)return true;
      const reservations=nearby.filter(e=>motion(e).moving);reservations.push(candidate);
      // Two people fit even the smallest daytime cap, on every route floor.
      if(candidate.start>=25200&&candidate.end<=86400&&reservations.reduce((n,e)=>n+e.people.length,0)<=2)return true;
      const ticks=new Set([candidate.start,candidate.end-.00001,3600,25200,41400,46800,...reservations.flatMap(e=>[e.start,e.end])].filter(s=>s>=candidate.start&&s<candidate.end));
      for(const floor of own.floors){
       const relevant=reservations.filter(e=>motion(e).floors.has(floor));
       if(relevant.length===1&&candidate.people.length===1)continue;
       for(const seconds of ticks){
        let count=0,groups=0,people=0;
        for(const e of relevant)if(e.start<=seconds&&seconds<e.end){count++;people+=e.people.length;if(e.people.length>1)groups++}
        if(isLate(seconds)){if(people>2)return false}
        else if(seconds>=41400&&seconds<46800){if(people>6)return false}
        else if(count>4||groups>2)return false;
      }
      }
      return true;
    }
    const edgeHomeBlocks=new WeakMap(),seatHomeBlocks=new WeakMap();
    function blockedByHome(homes,a,b,owner){
      let edges=edgeHomeBlocks.get(homes);if(!edges){edges=new Map();edgeHomeBlocks.set(homes,edges)}
      let targets=edges.get(a);if(!targets){targets=new Map();edges.set(a,targets)}
      let blocked=targets.get(b);
      if(!blocked){blocked=new Set();const pa=pixels(visualPoint(a)),pb=pixels(visualPoint(b)),dx=pb[0]-pa[0],dy=pb[1]-pa[1],length=dx*dx+dy*dy;
        for(const h of homes){if(h.anchor.floor!==a.floor)continue;const q=h.point,ratio=length?Math.max(0,Math.min(1,((q[0]-pa[0])*dx+(q[1]-pa[1])*dy)/length)):0;
          if(Math.hypot(pa[0]+ratio*dx-q[0],pa[1]+ratio*dy-q[1])<24.01)blocked.add(h.owner);
        }targets.set(b,blocked);
      }
      for(const id of blocked)if(id!==owner)return true;return false;
    }
    function clearHomeRoute(t,allowed,start,end){
      const geometryKey=rosterKey(allowed)+'|'+(isLate(start)||isEvening(start))+'|'+(isLate(end-.001)||isEvening(end-.001));
      if(!homeGeometry.has(geometryKey))homeGeometry.set(geometryKey,allowed.flatMap(other=>[...new Set([other.home.anchorId,homeAt(other,start).anchorId,homeAt(other,end-.001).anchorId])].map(id=>({owner:other.id,anchor:anchors.get(id),point:pixels(visualPoint(anchors.get(id)))}))));
      const homes=homeGeometry.get(geometryKey),key=geometryKey+'|'+t.id+':'+t.home.anchorId+':'+t.seat.anchor;
      if(clearGeometry.has(key))return clearGeometry.get(key);
      const a=anchors.get(t.seat.anchor);
      let seats=seatHomeBlocks.get(homes);if(!seats){seats=new Map();seatHomeBlocks.set(homes,seats)}
      let blocked=seats.get(t.seat);if(!blocked){const p=pixels([t.seat.x,t.seat.y]);blocked=new Set(homes.filter(h=>h.anchor.floor===a.floor&&Math.hypot(p[0]-h.point[0],p[1]-h.point[1])<20.01).map(h=>h.owner));seats.set(t.seat,blocked)}
      for(const id of blocked)if(id!==t.id){clearGeometry.set(key,false);return false}
      for(const nodes of [t.outbound,t.inbound])for(let i=1;i<nodes.length;i++){
        const a=nodes[i-1],b=nodes[i];if(a.floor!==b.floor||!travelSeconds(a,b))continue;
        if(blockedByHome(homes,a,b,t.id)){clearGeometry.set(key,false);return false}
      }
      clearGeometry.set(key,true);return true;
    }
    const privateHomeOwners=new Map();
    function otherHomeOwner(t,start,end){
      const key=(isLate(start)||isEvening(start))+'|'+(isLate(end-.001)||isEvening(end-.001));
      if(!privateHomeOwners.has(key)){
        const owners=new Map();for(const p of persons)for(const id of [p.home.anchorId,homeAt(p,start).anchorId,homeAt(p,end-.001).anchorId]){
          if(!owners.has(id))owners.set(id,new Set());owners.get(id).add(p.id);
        }privateHomeOwners.set(key,owners);
      }
      const owners=privateHomeOwners.get(key).get(t.seat.anchor);return owners&&[...owners].some(id=>id!==t.id);
    }
    const transitIntervals=new WeakMap();
    const physicalFloorIntervals=new WeakMap();
    function physicalFloors(e){
      if(physicalFloorIntervals.has(e))return physicalFloorIntervals.get(e);
      const intervals=[];
      for(const t of e.people){
        // A floor changes only at a leg boundary. Build those exact intervals
        // directly, including FIFO gaps, without rendering midpoint positions.
        const add=(anchor,start,end)=>{if(end<=start)return;const floor=anchors.get(anchor).floor,previous=intervals.at(-1);
          if(previous?.id===t.id&&previous.floor===floor&&previous.end===start)previous.end=end;
          else intervals.push({id:t.id,start,end,floor});
        };
        let cursor=e.start,anchor=t.home.anchorId;
        for(const l of t.out){add(anchor,cursor,l.start);add(l.from,l.start,l.end);cursor=l.end;anchor=l.to}
        const backStart=t.back[0]?.start??e.end;
        add(t.seat.anchor,cursor,backStart);cursor=backStart;anchor=t.seat.anchor;
        for(const l of t.back){add(anchor,cursor,l.start);add(l.from,l.start,l.end);cursor=l.end;anchor=l.to}
        add(t.home.anchorId,cursor,e.end);
      }
      physicalFloorIntervals.set(e,intervals);return intervals;
    }
    function transitCapacity(candidate,nearby){
      if(!nearby.length)return true;
      const all=[candidate,...nearby].filter(e=>!e.visitor&&motion(e).moving);
      // Endpoint floors already have stronger full-excursion reservations.
      // Only an intermediate floor can introduce an uncounted transit unit.
      const extra=new Set();for(const e of all){
        let floors=intermediateFloorCache.get(e.resources);
        if(!floors){const endpoints=motion(e).floors;floors=endpoints.size>1?[...resourceFloors(e)].filter(f=>!endpoints.has(f)):[];intermediateFloorCache.set(e.resources,floors)}
        for(const floor of floors)extra.add(floor);
      }
      if(!extra.size)return true;
      const relevant=all.filter(e=>sharesResourceFloor(e,extra));
      if(relevant.length<=1)return true;
      const rows=relevant.map(e=>({e,intervals:physicalFloors(e).filter(i=>extra.has(i.floor))}));
      const times=[...new Set(rows.flatMap(r=>r.intervals.flatMap(i=>[i.start,i.end])))].filter(s=>candidate.start<=s&&s<candidate.end);
      for(const seconds of times){const counts=new Map();
        for(const {e,intervals}of rows){const people=new Map();for(const i of intervals)if(i.start<=seconds&&seconds<i.end){if(!people.has(i.floor))people.set(i.floor,new Set());people.get(i.floor).add(i.id)}
          for(const [floor,ids]of people){const c=counts.get(floor)||{units:0,groups:0,people:0};c.units++;c.groups+=e.people.length>1;c.people+=ids.size;counts.set(floor,c)}
        }
        for(const c of counts.values())if(isLate(seconds)?c.people>1:seconds>=41400&&seconds<46800?c.people>4:c.units>2||c.groups>1)return false;
      }
      return true;
    }
    // Screen reservations supplement (never replace) the art-space 20/24px sweep.
    // At map width342 the existing 40px humans are 30px wide. Foot envelopes
    // (human +/-19px, visitor +/-14px, height44) include idle and partner turns.
    // Only new card-based excursions own this extra phone rule. The reviewed
    // 216/221 catalog retains its existing art-space proximity checks.
    // Include every excursion stop, including FIFO/door/elevator waiting.
    const screenStops=new WeakMap(),screenPoints=new Map(),screenHomes=new WeakMap(),screenHomeBlocks=new WeakMap(),screenFloors=new WeakMap(),screenPairs=new WeakMap();
    function screenFloor(e){
      let floor=screenFloors.get(e.resources);
      if(floor===undefined){floor=e.resources.some(id=>anchors.get(id).floor==='1f');screenFloors.set(e.resources,floor)}
      return floor;
    }
    function screenPoint(seat){
      let point=screenPoints.get(seat.anchor);
      if(!point){point=[seat.x*342/100,seat.y*(342*941/1672)/100];screenPoints.set(seat.anchor,point)}
      return point;
    }
    function screenOverlap(a,b,visitorA=false,visitorB=false){const p=screenPoint(a),q=screenPoint(b);return Math.abs(p[0]-q[0])<(visitorA?14:19)+(visitorB?14:19)&&Math.abs(p[1]-q[1])<44}
    function screenStopConflict(a,b){return a.id!==b.id&&overlap(a,b)&&!(a.seat.anchor===a.home&&b.seat.anchor===b.home)&&screenOverlap(a.seat,b.seat,a.id.startsWith('visitor'),b.id.startsWith('visitor'))}
    function deskPairScreenClear(peers,entries,events,from,to,reduced=false){
      let pairs=screenPairs.get(events);if(!pairs){pairs=new Map();screenPairs.set(events,pairs)}
      // Decide for the entire text beat. A neighbour arriving or leaving halfway
      // through must not start or clip a ten-second desk conversation.
      const key=peers.map(p=>p.id).join('|')+'|'+from+'|'+reduced+'|'+entries.map(p=>p.id).join();
      if(!pairs.has(key)){
        const near=ledgerOverlaps(events,from,to),times=new Set([from,to-.000001]);
        const boundary=s=>{for(const tick of [s-.000001,s,s+.000001])if(from<=tick&&tick<to)times.add(tick)};
        // Stationary positions change only at these exact event/leg boundaries.
        // Empty homes stay empty for the beat; arrivals and FIFO waits count.
        for(const event of near){boundary(event.start);boundary(event.end);
          for(const t of event.people)for(const l of [...t.out,...t.back]){boundary(l.start);boundary(l.end)}
        }
        const stationary=[];
        for(const other of entries)for(const seconds of times){const state=positionAt(other.id,seconds,near,reduced);if(state&&!state.walking&&state.floor===peers[0].floor)stationary.push({id:other.id,seat:state.seat})}
        if(pairs.size>=256)pairs.delete(pairs.keys().next().value);
        pairs.set(key,peers.every(p=>stationary.every(other=>other.id===p.id||!screenOverlap(p.seat,other.seat))));
      }
      return pairs.get(key);
    }
    function screenHomeClear(id,home,seat,allowed,start,end){
      if(seat.anchor===home||anchors.get(seat.anchor).floor!=='1f')return true;
      const phase=(isLate(start)||isEvening(start)?1:0)|(isLate(end-.001)||isEvening(end-.001)?2:0);
      if(!screenHomes.has(allowed))screenHomes.set(allowed,[]);
      const phases=screenHomes.get(allowed);
      if(!phases[phase])phases[phase]=allowed.flatMap(p=>[...new Set([homeAt(p,start).anchorId,homeAt(p,end-.001).anchorId])].filter(id=>anchors.get(id).floor==='1f').map(id=>({id:p.id,seat:slot(id,'sit')})));
      const homes=phases[phase],visitor=id.startsWith('visitor');
      if(!screenHomeBlocks.has(homes))screenHomeBlocks.set(homes,new Map());
      const blocks=screenHomeBlocks.get(homes),pointKey=seat.anchor+'|'+visitor;
      if(!blocks.has(pointKey))blocks.set(pointKey,homes.filter(p=>screenOverlap(seat,p.seat,visitor)).map(p=>p.id));
      return blocks.get(pointKey).every(owner=>owner===id);
    }
    function stationaryStops(e){
      if(screenStops.has(e))return screenStops.get(e);
      const stops=[];
      if(!e.card||!screenFloor(e)){screenStops.set(e,stops);return stops}
      for(const t of e.people){
        const add=(seat,start,end)=>{if(end>start&&anchors.get(seat.anchor).floor==='1f')stops.push({id:t.id,home:t.home.anchorId,seat,start,end})};
        let cursor=e.start,seat=slot(t.home.anchorId,'sit');
        for(const legs of [t.out,t.back]){
          for(const l of legs){
            add(seat,cursor,l.start);
            // Same-floor legs walk; only floor transfers are stationary.
            if(anchors.get(l.from).floor!==anchors.get(l.to).floor)add(slot(l.from,'stand'),l.start,l.end);
            cursor=l.end;seat=slot(l.to,'stand');
          }
          if(legs===t.out)seat=t.seat;
        }
        add(seat,cursor,e.end);
      }
      screenStops.set(e,stops);return stops;
    }
    function screenReservations(candidate,nearby,allowed){
      if(!candidate.card||!screenFloor(candidate))return true;
      if(!nearby.length&&candidate.people.every(t=>!t.out.length&&!t.back.length&&t.seat.anchor===t.home.anchorId))return true;
      const own=stationaryStops(candidate);
      if(!own.length)return true;
      // Reject cached home geometry before collecting overlapping trip stops.
      for(const a of own)if(!screenHomeClear(a.id,a.home,a.seat,allowed,candidate.start,candidate.end))return false;
      const other=nearby.flatMap(e=>stationaryStops(e));
      for(let i=0;i<own.length;i++){
        const a=own[i];
        // As with the existing art-space home guard, protect private homes
        // even while empty. This also makes later returns/cancellations safe.
        for(let j=i+1;j<own.length;j++)if(screenStopConflict(a,own[j]))return false;
        for(const b of other)if(screenStopConflict(a,b))return false;
      }
      return true;
    }
    const sweepKnots=new WeakMap();
    function mergeSweepTicks(a,b,start,end){
      const ticks=[];let i=0,j=0;while(j<b.length&&b[j]<=start)j++;
      while(i<a.length||j<b.length&&b[j]<end){
        const x=i<a.length?a[i]:Infinity,y=j<b.length&&b[j]<end?b[j]:Infinity;
        const s=x<=y?a[i++]:b[j++];if(!ticks.length||ticks[ticks.length-1]!==s)ticks.push(s);
      }return ticks;
    }
    function eventKnots(e){
      if(sweepKnots.has(e))return sweepKnots.get(e);
      const times=new Set([e.start,e.end-.000001,e.end]);
      for(const t of e.people)for(const legs of [t.out,t.back])for(const l of legs){
        const transfer=anchors.get(l.from).floor!==anchors.get(l.to).floor;
        for(const s of [l.start,l.end]){times.add(s);if(transfer){times.add(s-.000001);times.add(s+.000001)}}
      }
      const ticks=[...times].sort((a,b)=>a-b);sweepKnots.set(e,ticks);return ticks;
    }
    function reserve(candidate,ledger,allowed,nearby=ledgerOverlaps(ledger,candidate.start,candidate.end)){
      const homes=homeBookings.get(ledger);
      if(homes)for(const t of candidate.people){const list=homes.get(t.id)||[];let lo=0,hi=list.length;
        while(lo<hi){const mid=(lo+hi)>>>1;if(list[mid].end<=candidate.start)lo=mid+1;else hi=mid}
        if(list[lo]&&list[lo].start<candidate.end)return false;
      }
      const ids=new Set(candidate.people.map(t=>t.id));
      if(nearby.some(e=>e.people.some(t=>ids.has(t.id))))return false;
      // Actor reservations span floors; geometry/resources cannot conflict on
      // disjoint route floors. Keep intermediate/transit floors in this set.
      const candidateFloors=resourceFloors(candidate);
      nearby=nearby.filter(e=>sharesResourceFloor(e,candidateFloors));
      const pairGuest=candidate.pairGuestId;// 2.9.320: the booth host's own guest only
      if(nearby.some(e=>e.id!==pairGuest&&resourceConflict(e,candidate)))return false;
      nearby=nearby.filter(e=>motion(e).moving);
      if(!floorCapacity(candidate,nearby))return false;
      if(candidate.card&&!candidate.visitor&&!transitCapacity(candidate,nearby))return false;
      // Reserve a unit for travellers passing through this floor. Existing
      // capacity still owns home/destination floors; transit uses actual times.
      if(candidate.card?.kind==='errand'){
        const floor=candidate.card.floor;
        for(const e of nearby)if(!e.people.some(t=>t.home.floor===floor||anchors.get(t.seat.anchor).floor===floor)&&resourceFloors(e).has(floor)){
          if(!transitIntervals.has(e)){
            const intervals=[];for(const t of e.people)for(const legs of [t.out,t.back])for(let i=0;i<legs.length;i++){
              const l=legs[i];intervals.push({floor:anchors.get(l.from).floor,start:l.start,end:l.end});
              if(i&&legs[i-1].end<l.start)intervals.push({floor:anchors.get(legs[i-1].to).floor,start:legs[i-1].end,end:l.start});
            }transitIntervals.set(e,intervals);
          }
          if(transitIntervals.get(e).some(r=>r.floor===floor&&overlap(r,candidate)))return false;
        }
      }
      // Every accepted away trajectory continuously protects ALL other homes,
      // including empty/cancelled ones. A stationary home expression therefore
      // needs only the same actor/resource checks and cached home geometry, even
      // while an unrelated colleague is walking elsewhere on this floor.
      const homeOnly=candidate.people.every(t=>!t.out.length&&!t.back.length&&t.seat.anchor===t.home.anchorId);
      // Accepted away stops protect all home footprints, including empty homes;
      // home-only expressions inherit that proof and the fixed-home exemption.
      const staticKey=homeOnly?rosterKey(allowed)+'|'+candidate.people.map(t=>t.id+':'+t.home.anchorId).join(',')+'|'+(isLate(candidate.start)||isEvening(candidate.start))+'|'+(isLate(candidate.end-.001)||isEvening(candidate.end-.001)):null;
      if(homeOnly&&staticSafe.has(staticKey)){ledger.push(candidate);return true}
      // Private homes remain owned even while empty; night lounge homes are also protected.
      if(candidate.people.some(t=>otherHomeOwner(t,candidate.start,candidate.end)))return false;
      if(candidate.people.some(t=>!t.visitor&&(!presentAt(t.id,candidate.end-.001)||homeAt(personById.get(t.id),candidate.end-.001).anchorId!==t.home.anchorId)))return false;
      if(candidate.people.some(t=>!clearHomeRoute(t,allowed,candidate.start,candidate.end)))return false;
      if(!homeOnly&&!screenReservations(candidate,pairGuest?nearby.filter(e=>e.id!==pairGuest):nearby,allowed))return false;
      // Desk-only microexpressions share the already checked static home geometry.
      // No sampled state objects are needed when every overlapping actor is home.
      if(homeOnly){staticSafe.add(staticKey);ledger.push(candidate);return true}
      // Most catalog rows are stationary desk microexpressions. With no moving
      // reservation in this interval their pairwise distances are constant.
      if(candidate.people.every(t=>!t.out.length&&!t.back.length)&&nearby.every(e=>e.people.every(t=>!t.out.length&&!t.back.length))){
        for(const t of candidate.people){const p=stateAt(candidate,t,candidate.start);
          for(const other of allowed){if(other.id===t.id)continue;const own=candidate.people.find(q=>q.id===other.id);
            for(const seconds of [candidate.start,candidate.end-.001]){const q=own?stateAt(candidate,own,seconds):positionAt(other.id,seconds,nearby);
              if(q&&p.floor===q.floor&&gap(p,q)<20.01)return false;
            }
          }
        }
        ledger.push(candidate);return true;
      }
      // Exact piecewise-linear sweep at every trajectory/event boundary (both
      // sides of a floor transfer). This covers every instant, including between
      // the former 0.5s samples; 20/24px limits are unchanged.
      // Desk microexpressions never change physical position. Their homes were
      // checked continuously above; only moving/away reservations add sweep knots.
      const sweptFloors=resourceFloors(candidate);
      const movingNearby=nearby.filter(e=>e.people.some(t=>t.visitor||t.out.length||t.back.length||t.seat.anchor!==t.home.anchorId)&&sharesResourceFloor(e,sweptFloors));
      const others=[...new Set(movingNearby.flatMap(e=>e.people.filter(t=>!ids.has(t.id)&&(t.visitor||t.out.length||t.back.length||t.seat.anchor!==t.home.anchorId)).map(t=>t.id)))];
      if(candidate.people.length===1&&!others.length){ledger.push(candidate);return true}
      // Unrelated trajectory knots only subdivide a pair's linear segments.
      // Keep every boundary (including both sides of transfers) for that pair.
      const baseTicks=mergeSweepTicks([candidate.start,candidate.end-.00001],eventKnots(candidate),candidate.start,candidate.end);
      for(const id of others){
        const own=movingNearby.filter(e=>e.people.some(t=>t.id===id));let ticks=baseTicks;
        for(const e of own)ticks=mergeSweepTicks(ticks,eventKnots(e),candidate.start,candidate.end);
        const optionalCrossing=candidate.card&&own.some(e=>e.card);
        for(const t of candidate.people)if(!clearSweep(candidate,t,own,id,null,ticks,optionalCrossing))return false;
      }
      for(const t of candidate.people)for(const q of candidate.people)if(q.id<t.id&&!clearSweep(candidate,t,null,q.id,q,baseTicks,false))return false;
      ledger.push(candidate);return true;
    }
    const excursionGeometry=new WeakMap(),legGeometry=new WeakMap();
    function pathLegs(nodes){
      if(!legGeometry.has(nodes))legGeometry.set(nodes,nodes.slice(1).map((to,i)=>({from:nodes[i].id,to:to.id,duration:travelSeconds(nodes[i],to)})).filter(l=>l.duration));
      return legGeometry.get(nodes);
    }
    function excursion(id,home,card,target,start,stay,day,visitor=null,deadline=86400){
      const outbound=path(home.anchorId,target),inbound=path(target,home.anchorId),seat=slot(target,card.pose);
      if(!seat||target===home.anchorId||!outbound.length||!inbound.length)return null;
      if(start+stay+pathDuration(outbound)+pathDuration(inbound)>deadline)return null;
      let cursor=start;
      const legs=nodes=>{const result=[];for(const {from,to,duration}of pathLegs(nodes)){result.push({from,to,start:cursor,end:cursor+duration});cursor+=duration}return result};
      const out=legs(outbound),performStart=cursor;cursor+=stay;const performEnd=cursor,back=legs(inbound);
      let geometry=excursionGeometry.get(outbound);if(!geometry){geometry={resources:[...new Set([...outbound,...inbound].map(n=>n.id))],floors:[...new Set([home.floor,card.floor])]};excursionGeometry.set(outbound,geometry)}
      return {id:day+'|outing|'+id+'|'+start,actionId:'base-work',start,end:cursor,performStart,performEnd,card,visitor,
        people:[{id,home,seat,outbound,inbound,out,back,visitor:!!visitor}],resources:geometry.resources,floors:geometry.floors};
    }
    // Pure vocabulary shared by snapshots and the existing persistent label slot.
    const workLines={hyejin:'수첩 확인 중',ieum:'기록 맥락 연결 중',hani:'기획안 정리 중',yuna:'요청 분류 중',jieun:'일정 조율 중',haru:'기록 정리 중',gaeun:'일정 확인 중',seoyun:'설계 검토 중',dohyun:'코드 수정 중',serin:'수치 분석 중',yuri:'품질 점검 중',arin:'화면 검토 중',hina:'검증 기록 중',daon:'콘텐츠 구상 중',yoonseul:'문장 다듬는 중',sua:'접수 확인 중',taeo:'안내 준비 중',minji:'업무 메모 중',mir:'흐름 살피는 중',seongmin:'결재 검토 중',sooyeon:'자료 대조 중',naeun:'예산 점검 중'};
    const shortWords=[[/고민/,'잠깐 고민 중'],[/퀴즈/,'퀴즈 푸는 중'],[/비용|예산/,'비용 살피는 중'],[/고생|인사/,'인사 나누는 중'],[/웃|미소/,'살짝 웃는 중'],[/도장|결재/,'결재 확인 중'],[/메일/,'메일 확인 중'],[/일정|약속/,'일정 확인 중'],[/노래|음악|플레이리스트/,'음악 고르는 중'],[/졸음|꾸벅/,'졸음 쫓는 중'],[/커피 주문/,'커피 주문 중'],[/메뉴 고르/,'메뉴 고르는 중'],[/커피/,'커피 한 모금'],[/택배/,'택배 확인 중'],[/배달/,'배달 확인 중'],[/게시판|소식/,'소식 읽는 중'],[/검증|테스트/,'결과 확인 중'],[/수다|이야기/,'이야기 나누는 중'],[/코드|버그/,'코드 살피는 중'],[/메모/,'메모 정리 중'],[/보고서/,'보고서 다듬는 중'],[/스트레칭|기지개/,'기지개 켜는 중'],[/고양이/,'고양이 영상 중'],[/인스타/,'인스타 보는 중'],[/간식/,'간식 살피는 중'],[/생각|아이디어/,'생각 정리 중'],[/창밖|풍경|별/,'풍경 보는 중'],[/쉬는|휴식|소파/,'잠깐 쉬는 중'],[/확인|체크/,'내용 확인 중'],[/정리/,'자료 정리 중'],[/읽|책|페이지/,'읽어 보는 중']];
    function fullShortLine(line){
      if(chairmanShort.has(line))return chairmanShort.get(line);
      if(line==='급하게 인스타 끄는 중')return '인스타 끄는 중';
      if(line==='급하게 창 닫는 중')return '창 닫는 중';
      if(line==='회장님 질문 듣는 중')return '질문 듣는 중';
      if(line==='회장님께 화면 설명 중')return '화면 설명 중';
      if(line==='좋아요, 이대로 갑시다')return '좋아요, 갑시다';
      if([...line].length<=10)return line;
      if(/돌아가는 중|안녕히 계세요/.test(line))return '복귀하는 중';
      if(/가는 중/.test(line))return /커피|Coffee/.test(line)?'커피 사러 가는 중':/택배/.test(line)?'택배 찾으러 이동':'용무 보러 이동 중';
      if(/기다리는 중|대기/.test(line))return '차례 기다리는 중';
      return shortWords.find(([pattern])=>pattern.test(line))?.[1]||'업무 이어가는 중';
    }
    function shortLine(line,limit=10){
      const short=fullShortLine(line);if(limit>=10||[...short].length<=limit)return short;
      // Authored reductions, never clipping a word or hiding an ellipsis.
      const compact=short.replace('회장님께 인사 중','회장님께 인사').replace('좋아요, 갑시다','좋아요, 진행해요').replace('사러 가는 중','사러 이동').replace('찾으러 이동','찾기 이동').replace('용무 보러 이동 중','용무 보러 이동').replace('차례 기다리는 중','차례 대기 중').replace('이야기 나누는 중','대화 나누는 중').replace('업무 이어가는 중','업무 진행 중').replace('살피는 중','확인 중').replace('고르는 중','선택 중').replace('다듬는 중','수정 중');
      return [...compact].length<=limit?compact:'업무 진행 중';
    }
    const visitorKinds=[
      {kind:'client',sprite:'visitor-client',name:'방문 고객',hours:[[10,17]],target:'client_booth_slot_1',stay:[200,320],go:'상담실로 안내받아 가는 중',at:'상담 받는 중'},
      {kind:'courier',sprite:'visitor-courier',name:'택배 기사',hours:[[9,18]],target:'parcel_box',stay:[15,30],go:'택배함으로 가는 중',at:'택배 두고 갈게요'},
      {kind:'rider',sprite:'visitor-rider',name:'배달 기사',hours:[],target:'reception',stay:[15,30],go:'안내대로 배달 가는 중',at:'배달 왔습니다!'},
      {kind:'candidate',sprite:'visitor-candidate',name:'면접 지원자',hours:[[10,16]],weekdayOnly:true,target:'client_booth_slot_1',stay:[200,320],go:'면접 보러 상담실 가는 중',at:'면접 대기 중… 두근'},
      {kind:'generic',sprite:'visitor-generic',name:'테이크아웃 손님',hours:[[9,20]],target:'coffee_counter',stay:[20,40],go:'HANI Coffee 가는 중',at:'커피 받아 가는 중'}
    ];
    function blockPlan(day,index,events,options={}){
      const allowed=persons.filter(p=>(p.id!=='seongmin'||options.chairmanPresent)&&(!options.presentIds||options.presentIds.includes(p.id)));
      // Compatibility name/signature; the reservation horizon is now the whole day.
      // Adjacent blocks project the SAME ledger, including excursions crossing :00/:10.
      const key=day+'|'+allowed.map(p=>p.id).join(',');if(blocks.has(key))return blocks.get(key);
      // Home-only formal expressions reserve their actor calendar, while the
      // existing continuous home geometry already protects their seat/route.
      // Keep them in a per-actor index instead of every spatial time bucket.
      const ledger=[],homeCalendar=new Map(),result=[],consultations=[],last=new Map(),due=new Map(),visits=new Map(),slotOrders=new Map(),tripsByPerson=new Map(),visitorUntil=new Map();
      for(const e of events){
        if(e.people.every(t=>t.seat.anchor===t.home.anchorId&&!t.out.length&&!t.back.length)){for(const t of e.people){if(!homeCalendar.has(t.id))homeCalendar.set(t.id,[]);homeCalendar.get(t.id).push(e)}}
        else ledger.push(e);
      }
      homeBookings.set(ledger,homeCalendar);
      const weekday=![0,6].includes(new Date(day+'T00:00:00Z').getUTCDay());
      const rules=placeTable?.outingRules||{cooldownSeconds:600,intervalSeconds:[1500,3000],groupStayScale:1.2};
      // The present chairman uses the same affinity, reservations and proximity
      // checks as staff. Presence still owns his arrival/departure.
      const lastFloor=new Map(),physical=allowed.filter(p=>p.id!=='mir'&&(nightCatalog||p.id!=='seongmin'));
      // Presence/home changes only at 01/07/18h. Reuse the exact filtered order;
      // hundreds of invitation ticks must not rebuild identical floor rosters.
      const floorRosters=new Map();
      function rosterAt(floor,at){
        const phase=isLate(at)?'late':isEvening(at)?'evening':'day';
        let byFloor=floorRosters.get(phase);if(!byFloor){byFloor=new Map();floorRosters.set(phase,byFloor)}
        if(!byFloor.has(floor))byFloor.set(floor,physical.filter(p=>presentAt(p.id,at)&&homeAt(p,at).floor===floor));
        return byFloor.get(floor);
      }
      // Companion eligibility is membership-only; retain the catalog's order.
      const companions=placeTable?.companions||[];
      const relationshipScores=new Map();
      for(const r of companions)for(const a of r.people)for(const b of r.people)if(a!==b){const key=a+'|'+b;relationshipScores.set(key,Math.max(relationshipScores.get(key)||0,r.score))}
      const pairCounts=new Map(),preMeeting=new Set(),preMeetingEvents=events.filter(e=>e.layer===3),gathering=placeTable?.behavior?.gathering;
      const pairKeys=people=>people.flatMap((p,i)=>people.slice(i+1).map(q=>[p.id,q.id].sort().join('|')));
      const companionRows=companions.map(r=>({r,keys:pairKeys(r.people.map(id=>({id})))})),companionsByPerson=new Map();
      for(const r of companions)for(const id of r.people){if(!companionsByPerson.has(id))companionsByPerson.set(id,[]);companionsByPerson.get(id).push(r)}
      const gatheringPlace=card=>gathering&&card.slots.length>=2&&gathering.kinds.includes(card.kind);
      const floorTrips=new Map();
      for(const e of events.filter(e=>e.people.length>1))for(const t of e.people)if(anchors.get(t.seat.anchor).floor!==t.home.floor)floorTrips.set(t.id,(floorTrips.get(t.id)||0)+1);
      const commitments=new Map(allowed.map(p=>[p.id,[]]));
      for(const e of events)for(const t of e.people)commitments.get(t.id)?.push(e);
      function nextCommitment(id,at){const list=commitments.get(id)||[];let lo=0,hi=list.length;
        while(lo<hi){const mid=(lo+hi)>>>1;if(list[mid].end<=at)lo=mid+1;else hi=mid}
        return list[lo]?Math.max(at,list[lo].start):86400;
      }
      // 대공사 4-1: floor away caps raised (late 1→2, lunch 4→6, day 2→4) so staff rest more.
      const lunch=s=>s>=41400&&s<46800,cap=s=>isLate(s)?2:lunch(s)?6:4;
      // Keep one excursion unit available for staff during appointments.
      const publicSlots=s=>s>=36000&&s<61200?1:2;
      let capCache=new Map(),capLength=-1;
      // A floor with a small drawing limit keeps half for single visits and half for its own programs,
      // so nobody disappears halfway through a walk.
      function drawnFits(e){return e.floors.every(f=>{
        const max=floorRegistry.get(f)?.maxVisible??6;if(max>=6)return true;
        const near=ledgerOverlaps(result,e.start,e.end).filter(q=>q!==e&&!q.visitor&&q.floors.includes(f));
        return [e.start,...near.map(q=>q.start)].filter(s=>s>=e.start&&s<e.end).every(s=>near.reduce((n,q)=>n+(q.start<=s&&s<q.end?q.people.length:0),e.people.length)<=max/2);
      })}
      function withinCap(e,includeVisitors=false){
        if(!e.visitor&&!drawnFits(e))return false;
        if(capLength!==result.length){capCache=new Map();capLength=result.length}
        const floorKey=JSON.stringify([...new Set(e.floors)].sort()),key=e.start+'|'+e.end+'|'+e.people.length+'|'+floorKey+'|'+includeVisitors;
        if(!capCache.has(key))capCache.set(key,computeCap(e,includeVisitors));
        return capCache.get(key);
      }
      function computeCap(e,includeVisitors){
        const near=ledgerOverlaps(result,e.start,e.end).filter(q=>(includeVisitors||!q.visitor)&&q.floors.some(f=>e.floors.includes(f)));
        if((!near.length&&e.people.length===1)||(e.start>=25200&&e.end<=86400&&near.reduce((n,q)=>n+q.people.length,e.people.length)<=2))return true;
        const ticks=[e.start,e.end-.00001,41400,46800,3600,25200,...near.flatMap(q=>[q.start,q.end])].filter(s=>s>=e.start&&s<e.end);
        const reservations=[...near,e];
        return e.floors.every(f=>{const relevant=reservations.filter(q=>q.floors.includes(f));
          if((relevant.length===1&&e.people.length===1)||(e.start>=25200&&e.end<=86400&&relevant.reduce((n,q)=>n+q.people.length,0)<=2))return true;
          return ticks.every(s=>{
          let groups=0,solo=0,people=0;
          for(const q of relevant)if(q.start<=s&&s<q.end){if(q.people.length>1)groups++;else solo++;people+=q.people.length}
          return cap(s)===2?groups<=1&&solo+(groups?1:0)<=2:people<=cap(s);
        })});
      }
      const rhythms=Object.values(placeTable?.rhythm||{}),rhythmsAt=new Map();
      let gatheringWindow=null;
      function weight(card,people,at){
        let w=people.reduce((n,p)=>n*(card.affinity?.[p.id]||1),1)**(1/people.length);
        const sameFloor=people.every(p=>homeAt(p,at).floor===card.floor);
        w*=sameFloor?(people.length>1?12:5):(people.length>1?.35:1);
        // Reuse the existing gathering window for every card ranked at this
        // instant; querying the same ledger once per card adds cold-plan work.
        if(!gatheringWindow||gatheringWindow.at!==at||gatheringWindow.length!==result.length){
          const active=ledgerOverlaps(result,at,at+.001).filter(e=>!e.visitor),byCard=new Map();
          for(const e of active)if(e.performStart<=at&&at<e.performEnd){if(!byCard.has(e.card.id))byCard.set(e.card.id,[]);byCard.get(e.card.id).push(e)}
          gatheringWindow={at,length:result.length,active,byCard};
        }
        if(at>=32400&&at<64800&&(card.id==='cafe-1f'||floorRegistry.get(card.floor)?.category==='rooftop')){
          const occupied=gatheringWindow.active.filter(e=>floorRegistry.get(card.floor)?.category==='rooftop'?floorRegistry.get(e.card.floor)?.category==='rooftop':e.card.id===card.id).reduce((n,e)=>n+e.people.length,0);
          w*=card.id==='cafe-1f'?(occupied<1?1000:.05):1; // One person keeps the cafe alive; the rest go elsewhere.
        }
        let activeRhythms=rhythmsAt.get(at);if(!activeRhythms){activeRhythms=rhythms.filter(r=>at/3600>=r.hours[0]&&at/3600<r.hours[1]);rhythmsAt.set(at,activeRhythms)}
        for(const rhythm of activeRhythms)w*=rhythm.weights[card.kind]||1;
        // 5F and the evening roof used to stay empty, while most walks were for coffee.
        const roof=floorRegistry.get(card.floor)?.category==='rooftop',relaxed=card.stay[1]>=360;
        if(at>=61200&&(roof||card.floor==='creative')){const there=gatheringWindow.active.filter(e=>e.card.floor===card.floor).reduce((n,e)=>n+e.people.length,0);w*=there===0?(roof?90:25)*(relaxed?1:.2):there<3?(relaxed?5:1):.3}
        w*=(card.draw||1)*(card.kind==='coffee'&&card.id!=='cafe-1f'?.4:1);
        // Novel places get a modest boost; preferences still shape each day's mix.
        w*=people.some(p=>!visits.get(p.id)?.has(card.id))?3:1;
        if(gatheringPlace(card)){
          const staying=gatheringWindow.byCard.get(card.id)||[];
          if(staying.length){
            const friends=staying.some(e=>people.some(p=>(companionsByPerson.get(p.id)||[]).some(r=>r.people.some(id=>e.people.some(t=>t.id===id)))));
            w*=gathering.joinWeight*(friends?2:1)*(sameFloor?gathering.sameFloorWeight:1);
          }
        }
        return w;
      }
      function extendGathering(joining){
        if(!gatheringPlace(joining.card))return;
        const elders=ledgerOverlaps(result,joining.performStart,joining.performEnd).filter(e=>e!==joining&&!e.visitor&&e.card.id===joining.card.id&&e.performStart<joining.performStart&&joining.performStart<e.performEnd);
        if(!elders.length)return;
        const size=joining.people.length+elders.reduce((n,e)=>n+e.people.length,0),updates=[];
        for(const old of elders){
          // Long authored rests may exceed the social extension ceiling by
          // themselves. They must not acquire an even longer gathering tail.
          const max=size>=3?gathering.trioMaxSeconds:Math.min(gathering.trioMaxSeconds,old.card.stay[1]*gathering.maxScale);
          const shared=Math.min(old.performEnd,joining.performEnd)-joining.performStart;
          const end=Math.min(old.performEnd+shared,old.performStart+max),shift=end-old.performEnd;
          if(shift<=0)continue;
          const e={...old,people:old.people.map(t=>({...t,back:t.back.map(l=>({...l,start:l.start+shift,end:l.end+shift}))})),end:old.end+shift,performEnd:end,gatheringExtension:(old.gatheringExtension||0)+shift,gatheringChecks:[...(old.gatheringChecks||[]),{at:joining.performStart,size,until:end}]};
          if(e.people.some(t=>t.back[0].start-t.out.at(-1).end>max+1e-6))return;
          if(e.end>Math.min(...e.people.map(t=>nextCommitment(t.id,e.start)),86400-rules.cooldownSeconds))return;
          if(result.some(q=>q!==old&&!q.visitor&&q.people.some(t=>e.people.some(p=>p.id===t.id))&&q.start>=old.end&&q.start<e.end+rules.cooldownSeconds))return;
          updates.push([old,e]);
        }
        if(!updates.length)return;
        // Scratch reservations form one transaction. Never edit an indexed event
        // in place: resource/sweep caches and rejected proposals stay immutable.
        const removed=new Set(updates.map(([old])=>old)),scratch=[];
        for(const [,e]of updates){const near=ledgerOverlaps(ledger,e.start,e.end).filter(q=>!removed.has(q));near.push(...scratch.filter(q=>overlap(q,e)));if(!reserve(e,scratch,allowed,near))return}
        capLength=-1;
        for(const [old,e]of updates){
          ledger[ledger.indexOf(old)]=e;result[result.indexOf(old)]=e;
          replaceLedgerIndex(ledger,old,e);replaceLedgerIndex(result,old,e);
          for(const t of old.people){const trips=tripsByPerson.get(t.id);if(trips)trips[trips.indexOf(old)]=e;if(last.get(t.id)?.end===old.end)last.set(t.id,{end:e.end,card:e.card.id})}
        }
      }
      function blockedGeometry(person,home,target,at,end){
        const geometryKey=rosterKey(allowed)+'|'+(isLate(at)||isEvening(at))+'|'+(isLate(end-.001)||isEvening(end-.001));
        return clearGeometry.get(geometryKey+'|'+person.id+':'+home.anchorId+':'+target)===false;
      }
      const visitorCards=new Map(),visitorTargets=new Map();let visitorOpportunity=null;
      function visitorWindow(at){
        if(!visitorOpportunity||visitorOpportunity.at!==at||visitorOpportunity.length!==ledger.length){
          const active=ledgerOverlaps(ledger,at,at+.000001).filter(e=>e.start<=at&&at<e.end);
          const byFloor=new Map();
          for(const e of active)if(e.people.some(t=>t.seat.anchor!==t.home.anchorId)){
            const used=new Set();for(const t of e.people)for(const floor of [t.home.floor,anchors.get(t.seat.anchor).floor])if(!used.has(floor)){used.add(floor);if(!byFloor.has(floor))byFloor.set(floor,[]);byFloor.get(floor).push(e)}
          }
          visitorOpportunity={at,length:ledger.length,active,byFloor,floor1:byFloor.get('1f')||[]};
        }
        return visitorOpportunity;
      }
      const cadenceCache=new Map();
      function attempt(people,at,visitor=null,fill=false,joiningCard=null,formalId=null){
        if(!visitor&&people.length>1&&(at<32400||at>=70200))return false;
        // Invitations and floor repair must share the configured workday
        // cadence too. Keep the mean start interval above its existing minimum,
        // including insertion before an already reserved outing.
        if(!visitor&&at>=32400&&at<64800&&people.some(p=>{
          const trips=tripsByPerson.get(p.id)||[];
          let cadence=cadenceCache.get(p.id);
          if(!cadence||cadence.length!==trips.length){
            cadence={length:trips.length,count:0,first:Infinity,last:-Infinity};
            for(const e of trips)if(e.start>=32400&&e.start<64800){cadence.count++;cadence.first=Math.min(cadence.first,e.start);cadence.last=Math.max(cadence.last,e.start)}
            cadenceCache.set(p.id,cadence);
          }
          return cadence.count&&Math.max(at,cadence.last)-Math.min(at,cadence.first)<cadence.count*(rules.intervalByPerson?.[p.id]||rules.intervalSeconds)[0];
        }))return false;
        if(people.length>1&&pairKeys(people).some(key=>(pairCounts.get(key)||0)>=(placeTable?.behavior?.pairDailyMax||2)))return false;
        // Every candidate reserves all its actors from at. An existing actor
        // reservation covering that instant cannot be repaired by any card/FIFO.
        const activeAt=visitorWindow(at).active;
        if(activeAt.some(e=>e.people.some(t=>people.some(p=>p.id===t.id))))return false;
        // Every excursion also reserves its home floor from at. Check this
        // necessary capacity condition before card ranking or trajectory creation.
        const homeFloors=new Set(people.map(p=>visitor?'1f':homeAt(p,at).floor));
        function floorHasRoom(floor){
          const active=visitor?visitorOpportunity.floor1:visitorOpportunity.byFloor.get(floor)||[];
          // 대공사 4-1: more people may be away from one floor at once (was 1/4/2).
          return isLate(at)?active.reduce((n,e)=>n+e.people.length,people.length)<=2:lunch(at)?active.reduce((n,e)=>n+e.people.length,people.length)<=6:active.reduce((n,e)=>n+e.people.length,people.length)<=4;
        }
        if([...homeFloors].some(floor=>!floorHasRoom(floor)))return false;
        const freeFloors=visitor?null:new Set(floors.filter(f=>homeFloors.has(f.id)||floorHasRoom(f.id)).map(f=>f.id));

        const deadline=visitor?86400:Math.min(people.length>1?70200:86400-rules.cooldownSeconds,...people.map(p=>nextCommitment(p.id,at)));
        if(deadline-at<(people.length>1?60*rules.groupStayScale:30))return false;
        const neighbours=fill?(people.length===1?[...(tripsByPerson.get(people[0].id)||[])]:result.filter(e=>!e.visitor&&e.people.some(t=>people.some(p=>p.id===t.id)))).sort((a,b)=>a.start-b.start):[];
        if(visitor&&!visitorCards.has(visitor.target))visitorCards.set(visitor.target,places.filter(c=>c.slots.includes(visitor.target)));
        let cards=visitor?visitorCards.get(visitor.target):places.filter(c=>(!joiningCard||c.id===joiningCard.id)&&freeFloors.has(c.floor)&&(
          c.stay[0]*(people.length>1?rules.groupStayScale:1)<=deadline-at&&
          c.room!=='consult'&&!c.slots.includes('reception')&&
          (!(at>=25200&&at<32400)||c.kind==='coffee')&&
          (!c.from||at>=c.from)&&(!c.draw||!people.some(p=>p.id==='seongmin'))&&(at<70200||['coffee','sofa'].includes(c.kind)||at<85200&&(c.evening||floorRegistry.get(c.floor)?.category==='rooftop'))&&
          (people.length===1||people.every(p=>homeAt(p,at).floor===c.floor||(floorTrips.get(p.id)||0)<2))&&
          people.every(p=>fill?neighbours.filter(e=>e.people.some(t=>t.id===p.id)&&e.start<at).at(-1)?.card.id!==c.id&&neighbours.find(e=>e.people.some(t=>t.id===p.id)&&e.start>=at)?.card.id!==c.id:last.get(p.id)?.card!==c.id)&&(!isLate(at)||people.every(p=>homeAt(p,at).floor===c.floor))&&c.slots.length>=people.length));
        // Do not spend the strongest staff invitation on a 1F window that
        // already cannot fit its minimum stay alongside the public bookings.
        if(!visitor&&at>=32400&&at<64800)cards=cards.filter(card=>card.floor!=='1f'||withinCap({start:at,end:at+card.stay[0]*(people.length>1?rules.groupStayScale:1),people,floors:[...new Set([...homeFloors,card.floor])]},true));
        // A sofa consultation can displace a lounge break. Keep the existing
        // rest opportunity at safe same-floor seats or the rooftop, with every
        // cadence, minimum stay and reservation gate still applied below.
        const displacedLounge=!visitor&&consultations.length&&(lunch(at)||ledgerOverlaps(consultations,at,at+600).length);
        const rankBase=visitor?'':day+'|card|'+people.map(p=>p.id).join()+'|'+at+'|';
        const rankSeed=visitor?0:seed(rankBase),slotSeed=visitor?0:seed(day+'|slot|'+at);
        // Keep the lunch rest target with one fewer person when he is absent.
        const restPriority=lunch(at)?(options.chairmanPresent?16:10):null;
        if(!visitor||cards.length>1)cards=cards.map(c=>({c,rank:visitor?seed(day+at+c.id):-Math.log(Math.max(.000001,seedTail(rankSeed,c.id)/4294967296))/(weight(c,people,at)*(displacedLounge&&(floorRegistry.get(c.floor)?.category==='rooftop'||people.every(p=>homeAt(p,at).floor===c.floor))&&['coffee','sofa','garden','terrace','window'].includes(c.kind)?(restPriority??(floorRegistry.get(c.floor)?.category==='rooftop'?4:17)):1))})).sort((a,b)=>a.rank-b.rank||a.c.id.localeCompare(b.c.id)).map(r=>r.c);
        if(!visitor&&!fill&&at-(lastFloor.get(homeAt(people[0],at).floor)??-Infinity)<BLOCK)cards=cards.slice(0,3);
        // During work hours allow three ranked cards, so a busy cafe does not
        // suppress an otherwise legal rest upstairs. Other hours retain one.
        for(const card of cards.slice(0,at>=32400&&at<64800?3:1)){
          // Even without travel/FIFO the complete minimum stay consumes these
          // floor units. Reject impossible windows before building any routes.
          if(!visitor&&!withinCap({start:at,end:at+card.stay[0]*(people.length>1?rules.groupStayScale:1),people,floors:[...new Set([...homeFloors,card.floor])]},true))continue;
          const orderKey=card.id+'|'+at;
          if(!visitor&&!slotOrders.has(orderKey))slotOrders.set(orderKey,card.slots.map(id=>({id,rank:seedTail(slotSeed,id)})).sort((a,b)=>a.rank-b.rank).map(p=>p.id));
          const slots=visitor?[visitor.target]:slotOrders.get(orderKey);
          let proposals=0;
          for(let offset=0;offset<slots.length&&proposals<1;offset++){
            const range=visitor?.stay||card.stay,scale=people.length>1?rules.groupStayScale:1;
            const homes=people.map(p=>visitor?{floor:'1f',anchorId:'arrival_gate'}:homeAt(p,at));
            const destinations=people.map((p,i)=>slots[(offset+i)%slots.length]);
            // Displaced lounge groups must fit their replacement chairs on
            // phones too. FIFO cannot repair overlapping stationary partners.
            if(people.some((p,i)=>(anchors.get(destinations[i]).floor==='1f'||displacedLounge)&&people.some((q,j)=>j<i&&destinations[i]!==homes[i].anchorId&&destinations[j]!==homes[j].anchorId&&screenOverlap(slot(destinations[i],card.pose),slot(destinations[j],card.pose)))))continue;
            const sameHomePhase=![3600,25200,64800].some(s=>at<s&&s<deadline);
            // A constant home phase gives the same answer for every possible
            // stay in this window, before travel or leg allocation.
            if(sameHomePhase&&people.some((p,i)=>!screenHomeClear(p.id,homes[i].anchorId,slot(destinations[i],card.pose),allowed,at,deadline)))continue;
            if(!visitor&&![3600,25200,64800].some(s=>at<s&&s<deadline)&&people.some((p,i)=>blockedGeometry(p,homes[i],destinations[i],at,deadline)))continue;
            const travel=people.map((p,i)=>{const home=visitor?{anchorId:'arrival_gate'}:homeAt(p,at),target=slots[(offset+i)%slots.length];return pathDuration(path(home.anchorId,target))+pathDuration(path(target,home.anchorId))+i*1.5});
            // Choose a legal stay within the available formal-calendar gap. Its
            // minimum is never shortened, and a 10-minute boundary has no role.
            const ceiling=Math.min(range[1],Math.floor((deadline-at-Math.max(...travel))/scale));
            if(ceiling<range[0])continue;
            const stay=(range[0]+seed(day+'|stay|'+at+card.id)%(ceiling-range[0]+1))*scale;
            // The minimum destination stay is unavoidable even if FIFO adds
            // waits. Reject occupied phone slots before allocating trajectories.
            if(card.floor==='1f'&&people.some((p,i)=>{
              const start=at+i*1.5+pathDuration(path(homes[i].anchorId,destinations[i])),end=start+stay;
              const stop={id:p.id,home:homes[i].anchorId,seat:slot(destinations[i],card.pose),start,end};
              return ledgerOverlaps(ledger,start,end).some(e=>stationaryStops(e).some(q=>screenStopConflict(stop,q)));
            }))continue;
            // The proposal's travel/stay horizon owns this cache key. A later
            // deadline must not reserve evening lounge homes during daytime.
            // FIFO extensions still pass reserve() with their complete interval.
            if(!sameHomePhase&&people.some((p,i)=>!screenHomeClear(p.id,homes[i].anchorId,slot(destinations[i],card.pose),allowed,at,Math.min(deadline,at+Math.max(...travel)+stay))))continue;
            // Resolve static home/path geometry before allocating legs or FIFO.
            // No phase boundary may lie in the possible interval. Positive proofs
            // never bypass temporal, resource, capacity or continuous sweep checks.
            if(![3600,25200,64800].some(s=>at<s&&s<deadline)&&people.some((p,i)=>!clearHomeRoute({id:p.id,home:homes[i],seat:slot(destinations[i],card.pose),outbound:path(homes[i].anchorId,destinations[i]),inbound:path(destinations[i],homes[i].anchorId)},allowed,at,deadline)))continue;
            proposals++;
            const trips=people.map((p,i)=>excursion(p.id,visitor?{floor:'1f',anchorId:'arrival_gate'}:homeAt(p,at),card,slots[(offset+i)%slots.length],at+i*1.5,stay,day,visitor,deadline));
            if(trips.some(t=>!t))continue;
            const e=trips.length===1?trips[0]:{...trips[0],people:trips.flatMap(t=>t.people),end:Math.max(...trips.map(t=>t.end)),performStart:Math.max(...trips.map(t=>t.performStart)),performEnd:Math.min(...trips.map(t=>t.performEnd)),
              resources:[...new Set(trips.flatMap(t=>t.resources))],floors:[...new Set(trips.flatMap(t=>t.floors))]};
            if(formalId)e.preMeetingId=formalId;
            // Everyone gets the full shared stay; FIFO returns follow the common end.
            if(people.length>1){
              // Depart 1.5s apart, then queue at actual shared door/path resources.
              // Waiting is a stationary state, never a timed zero-pixel walk.
              const used=[];
              for(const t of e.people){for(let i=0;i<t.out.length;i++){const leg=t.out[i],duration=leg.end-leg.start,conflicts=used.filter(other=>leg.from===other.from||leg.from===other.to||leg.to===other.from||leg.to===other.to);let begin=leg.start,changed=true;
                  while(changed){changed=false;for(const other of conflicts)if(begin<other.end+.2&&other.start<begin+duration){begin=other.end+.2;changed=true}}
                  const shift=begin-leg.start;if(shift)for(const l of t.out.slice(i)){l.start+=shift;l.end+=shift}used.push(leg);
                }}
              e.performStart=Math.max(...e.people.map(t=>t.out.at(-1).end));const commonEnd=e.performStart+stay;e.performEnd=commonEnd;
              let cursor=commonEnd;for(const t of e.people){const shift=cursor-t.back[0].start;for(const l of t.back){l.start+=shift;l.end+=shift}cursor=t.back.at(-1).end}
              e.end=Math.max(...e.people.map(t=>t.back.at(-1).end));
              e.group=people.map(p=>p.id);e.companion=placeTable.companions.find(r=>r.people.every(id=>e.group.includes(id)));
            }
            if(e.end>deadline||!visitor&&!withinCap(e)||visitor&&ledgerOverlaps(result,e.start,e.end).filter(q=>q.visitor&&overlap(q,e)).length>=publicSlots(at))continue;
            if(fill&&neighbours.some(q=>e.start<q.end+rules.cooldownSeconds&&q.start<e.end+rules.cooldownSeconds))continue;
            if(!reserve(e,ledger,allowed))continue;
            result.push(e);if(visitor)visitorUntil.set(people[0].id,e.end);
            if(!visitor&&people.length>1)for(const key of pairKeys(people))pairCounts.set(key,(pairCounts.get(key)||0)+1);
            if(!visitor)for(const p of people){if(!tripsByPerson.has(p.id))tripsByPerson.set(p.id,[]);tripsByPerson.get(p.id).push(e)}
            if(!visitor)for(const p of people){last.set(p.id,{end:e.end,card:card.id});if(!visits.has(p.id))visits.set(p.id,new Set());visits.get(p.id).add(card.id);
              if(people.length>1&&homeAt(p,at).floor!==card.floor)floorTrips.set(p.id,(floorTrips.get(p.id)||0)+1);
              const interval=rules.intervalByPerson?.[p.id]||rules.intervalSeconds;
              const evening=at>=64800&&at<82800?.55:1;due.set(p.id,at+(interval[0]+seed(day+'|due|'+p.id+at)%(interval[1]-interval[0]+1))*evening);
              lastFloor.set(homeAt(p,at).floor,at);
            }
            if(!visitor&&!fill)extendGathering(e);
            return true;
          }
        }
        return false;
      }
      // Four KST patrol windows use the same route, seat and reservation owner.
      // Formal events win; optional reports/outings see these accepted reservations.
      if(nightCatalog&&allowed.some(p=>p.id==='seongmin')){
        const chair=personById.get('seongmin'),home=chair.home;
        const windows=weekday?[[37800,'sofa-3f'],[47400,'coffee-1f'],[54000,'garden-5f'],[60000,'pantry-seats-2f']]:[[39600,'coffee-1f'],[45000,'sofa-3f'],[50400,'garden-5f'],[57600,'pantry-seats-2f']];
        for(const [begin,place]of windows){
          const card=places.find(c=>c.id===place);if(!card)continue;
          let booked=false;
          const starts=[...Array.from({length:91},(_,i)=>begin+i*30),...Array.from({length:60},(_,i)=>begin-(i+1)*30)];
          for(const at of starts){if(booked)break;for(const target of card.slots){
            const deadline=Math.min(begin+4200,nextCommitment(chair.id,at)),travel=pathDuration(path(home.anchorId,target))+pathDuration(path(target,home.anchorId));
            const stay=Math.min(900+seed(day+'|patrol|'+begin)%301,deadline-at-travel);if(stay<900)continue;
            const e=excursion(chair.id,home,card,target,at,stay,day,null,deadline);
            if(!e||e.end-at>1500||!withinCap(e)||!reserve(e,ledger,allowed))continue;
            e.patrol={window:begin,weekend:!weekday};
            result.push(e);if(!tripsByPerson.has(chair.id))tripsByPerson.set(chair.id,[]);tripsByPerson.get(chair.id).push(e);
            booked=true;break;
          }}
        }
      }
      // At most six fixed daily slots, one report per employee. Reserve the
      // chairman at his own seat for the whole round trip, so later outings
      // cannot leave a visitor reporting to an empty chair. Formal work wins.
      if(nightCatalog&&allowed.some(p=>p.id==='seongmin')){
        const reported=new Set(),chair=personById.get('seongmin');
        const candidates=physical.filter(p=>chairmanVoice[p.id]&&reportPlaces.some(c=>c.id==='chairman-report-'+p.id));
        for(let n=0;n<6;n++){
          const begin=33600+n*4800+seed(day+'|report-phase|'+n)%120;
          const ranked=candidates.filter(p=>!reported.has(p.id)).sort((a,b)=>seed(day+'|report-person|'+n+a.id)-seed(day+'|report-person|'+n+b.id));
          let booked=false;
          for(let at=begin;at<begin+1800&&!booked;at+=15)for(const p of ranked){
            if(reported.has(p.id))continue;
            if(ledgerOverlaps(ledger,at,at+.001).some(e=>e.people.some(t=>t.id===p.id||t.id==='seongmin')))continue;
            const card=reportPlaces.find(c=>c.id==='chairman-report-'+p.id),home=homeAt(p,at);
            const stay=20+seed(day+'|report-stay|'+p.id)%41;
            const deadline=Math.min(64800,nextCommitment(p.id,at),nextCommitment('seongmin',at));
            if(deadline-at<stay)continue;
            for(const target of card.slots){
              const e=excursion(p.id,home,card,target,at,stay,day,null,deadline);if(!e)continue;
              const seat=slot(chair.home.anchorId,'sit'),nodes=path(chair.home.anchorId,chair.home.anchorId);
              e.report=p.id;e.people.push({id:chair.id,home:chair.home,seat,outbound:nodes,inbound:nodes,out:[],back:[]});
              e.resources=[...new Set([...e.resources,chair.home.anchorId])];
              if(!withinCap(e)||!reserve(e,ledger,allowed))continue;
              result.push(e);reported.add(p.id);
              for(const t of e.people){if(!tripsByPerson.has(t.id))tripsByPerson.set(t.id,[]);tripsByPerson.get(t.id).push(e);}
              booked=true;break;
            }
            if(booked)break;
          }
        }
      }
      // Book public appointments before optional staff outings. Two persistent
      // actors share one public unit at 10–17h, leaving room for staff rests.
      // Clock phases favour parcels, deliveries and appointments; reserve() owns
      // capacities, target uniqueness, gate FIFO and every swept trajectory.
      // Takeaway pairs retain the two distinct service slots, then cool down.
      const guestLast=new Map(),guestCadence={client:2700,candidate:5400,courier:1500,rider:600,generic:600};let takeaways=0;
      const guestChoices=new Map();
      for(let at=32400;at<72000;at+=20){
        // Choose the first available persistent visitor before ranking visits.
        // Both actors busy means no kind or destination can book this tick.
        const id=['visitor','visitor-2'].find(id=>(visitorUntil.get(id)||0)<=at+1);
        if(!id)continue;
        // This is the same necessary floor-capacity condition as attempt().
        // Reject a full window once, before ranking every kind and waiting seat.
        const active=visitorWindow(at+1).floor1;
        if(active.filter(e=>e.visitor).length>=publicSlots(at))continue;
        if(at+1>=41400&&at+1<46800?active.reduce((n,e)=>n+e.people.length,1)>4:active.length>=2)continue;
        const kinds=visitorKinds.filter(v=>(weekday||!v.weekdayOnly)&&at-(guestLast.get(v.kind)??-Infinity)>=(guestCadence[v.kind]||0)&&v.hours.some(([a,b])=>at/3600>=a&&at/3600<b));
        const ranked=kinds.map(v=>({v,rank:-Math.log(Math.max(.000001,unit(day+'|guest-kind|'+at+v.kind)))/(['client','candidate'].includes(v.kind)?5:v.kind==='courier'&&at<36000?4:v.kind==='rider'&&lunch(at)?5:1)})).sort((a,b)=>a.rank-b.rank);
        {
          let booked=false;
          for(const {v}of ranked){
            // Booths share the phone footprint of fixed business homes. Every
            // appointment waits on an existing lobby sofa, even with an absent
            // desk owner; reserve the same full round trip and waiting words.
            const target=anchors.get(v.target);
            if(!visitorTargets.has(v.target))visitorTargets.set(v.target,v.target==='coffee_counter'?places.find(c=>c.id==='coffee-1f').slots:target.room==='consult'?[v.target,...(places.find(c=>c.id==='cafe-1f')?.slots||[])]:[v.target]);
            const choiceKey=v.kind+'|'+(isLate(at)||isEvening(at))+'|'+(isLate(at+1)||isEvening(at+1));
            if(!guestChoices.has(choiceKey))guestChoices.set(choiceKey,visitorTargets.get(v.target).filter(destination=>screenHomeClear(id,'arrival_gate',slot(destination,'stand'),allowed,at,at+1)));
            const targets=guestChoices.get(choiceKey);
            for(const destination of targets){
              const waiting=anchors.get(destination).room==='cafe'&&target.room==='consult';
              const visit=destination===v.target?v:{...v,target:destination,...(waiting?{go:v.kind==='client'?'상담 대기석으로 가는 중':'면접 대기석으로 가는 중',at:v.kind==='client'?'상담 대기 중':'면접 대기 중… 두근'}:{})};
              if(attempt([{id}],at+1,visit)){if(v.kind!=='generic'||++takeaways%2===0)guestLast.set(v.kind,at);booked=true;break}
            }
            if(booked)break;
          }
        }
      }
      // Reserve appointments before optional staff outings and errands.
      const arrivalKeys=new Set(),arrivalKey=(anchor,time)=>anchor+'|'+Math.floor(time/600);
      for(const e of [...events,...result])for(const t of e.people)if(t.out.length)arrivalKeys.add(arrivalKey(t.seat.anchor,t.out.at(-1).end));
      // A host visits a real free approach node while the guest is stationary.
      // Both trajectories remain in the same reservation ledger; no host teleport.
      const consultHosts={client:['sua','taeo','jieun','gaeun','daon','naeun'],candidate:['gaeun','jieun','naeun','yuri','sua','hani']},consultBase=places.find(c=>c.id==='meeting-1f'),consultCards=consultBase?{client:{...consultBase,id:'visitor-host-booth-client',kind:'errand',hostOnly:true,go:'고객 맞이하러 상담실로',at:['상담 중']},candidate:{...consultBase,id:'visitor-host-booth-candidate',kind:'errand',hostOnly:true,go:'면접 보러 상담실로',at:['면접 진행 중']}}:{};// 2.9.320 booth hosting
      const hostErrands=new Map(),hostSlots=new Map(),hostChoices=new Map(),hostCards=new Map(errandPlaces.filter(c=>c.hostOnly).map(c=>[c.slots[0],c]));
      for(const id of new Set([...(placeTable?.behavior?.visitorHosts||[]),...consultHosts.client,...consultHosts.candidate]))hostErrands.set(id,result.filter(q=>q.card.kind==='errand'&&q.people.some(t=>t.id===id)).sort((a,b)=>a.start-b.start));
      function reserveHosts(guests){
      // Spread one consultation per two visits of each kind across the day,
      // carrying failed opportunities forward. Unhosted guests keep waiting.
      const seen=new Map(),served=new Map();
      for(const guest of guests){
        const kind=guest.visitor.kind,n=(seen.get(kind)||0)+1;seen.set(kind,n);
        const destination=guest.people[0].seat,point=pixels([destination.x,destination.y]);
        const consultKind=['client','candidate'].includes(guest.visitor.kind),boothSeat=consultKind&&consultCards[guest.visitor.kind]&&/^client_booth_slot_[123]$/.test(destination.anchor)?'client_booth_slot_4':null;
        const hosts=[...new Set([...(boothSeat?consultHosts[guest.visitor.kind]:[]),...(placeTable?.behavior?.visitorHosts||[])])].map(id=>personById.get(id)).filter(p=>p&&allowed.includes(p)&&(boothSeat||['1f','2f'].includes(homeAt(p,guest.performStart).floor))).sort((a,b)=>boothSeat?seed(day+'|host|'+guest.id+a.id)-seed(day+'|host|'+guest.id+b.id):0);
        // Existing host approach cards stay in the same room, but the old
        // 160-art-pixel radius was smaller than one phone sprite footprint.
        if(!hostSlots.has(destination.anchor))hostSlots.set(destination.anchor,[...anchors.values()].filter(a=>hostCards.has(a.id)&&a.floor==='1f'&&a.room===anchors.get(destination.anchor).room&&a.type==='junction'&&(()=>{const q=pixels(visualPoint(a)),d=Math.hypot(q[0]-point[0],q[1]-point[1]);return d>=170&&d<=400})()));
        const slots=hostSlots.get(destination.anchor);
        let booked=false;
        // Sofa appointments can meet a host later in their existing stay.
        // Delivery greetings retain their arrival-only opportunity.
        const consultation=['client','candidate'].includes(guest.visitor.kind);
        for(let at=guest.performStart;at<(consultation?guest.performEnd-8:Math.min(guest.performEnd-8,guest.performStart+15))&&!booked;at+=15)for(const p of hosts){
         if(consultation&&lunch(at))continue;
         const errands=hostErrands.get(p.id);
         if(errands.some(q=>Math.abs(q.start-at)<360))continue;
         const deadline=boothSeat?Math.min(nextCommitment(p.id,at),guest.performEnd+300):Math.min(guest.performEnd,nextCommitment(p.id,at),at+75);
         if(deadline-at<8)continue;
         if(ledgerOverlaps(ledger,at,at+.001).some(e=>e.people.some(t=>t.id===p.id)))continue;
         const home=homeAt(p,at),choiceKey=destination.anchor+'|'+p.id+'|'+home.anchorId+'|'+(isLate(at)||isEvening(at))+'|'+(isLate(deadline-.001)||isEvening(deadline-.001));
         if(!hostChoices.has(choiceKey))hostChoices.set(choiceKey,(boothSeat?[anchors.get(boothSeat)].filter(target=>target&&screenHomeClear(p.id,home.anchorId,slot(target.id,'sit'),allowed,at,deadline)):slots.filter(target=>screenHomeClear(p.id,home.anchorId,slot(target.id,'stand'),allowed,at,deadline))).map(target=>({target,duration:pathDuration(path(home.anchorId,target.id)),back:pathDuration(path(target.id,home.anchorId))})));
         for(const {target,duration,back} of hostChoices.get(choiceKey)){
          if(blockedGeometry(p,home,target.id,at,deadline))continue;
          const stay=boothSeat?guest.performEnd-at-duration-2:Math.min(15,guest.performEnd-at-duration);
          if(stay<(boothSeat?40:8))continue;
          if(at+stay+duration+back>deadline)continue;
          const c=boothSeat?consultCards[guest.visitor.kind]:hostCards.get(target.id),e=excursion(p.id,home,c,target.id,at,stay,day,null,deadline);
          if(!e||errands.some(q=>Math.abs(q.start-e.start)<360)||errands.filter(q=>q.start<e.start).at(-1)?.card.id===c.id||errands.find(q=>q.start>e.start)?.card.id===c.id)continue;
          if(arrivalKeys.has(arrivalKey(target.id,e.performStart)))continue;
          if(e&&boothSeat)e.pairGuestId=guest.id;
          if(!e||!reserve(e,ledger,allowed))continue;
          e.guestId=guest.id;result.push(e);if(consultation)consultations.push(e);errands.push(e);errands.sort((a,b)=>a.start-b.start);arrivalKeys.add(arrivalKey(target.id,e.performStart));served.set(kind,(served.get(kind)||0)+1);booked=true;break;
        }if(booked)break}
      }
      }
      reserveHosts(result.filter(e=>['client','candidate'].includes(e.visitor?.kind)));
      // 2.9.320: a booth guest nobody can meet is simply not invited that day (no lonely wait).
      {const met=new Set(result.filter(e=>e.pairGuestId).map(e=>e.pairGuestId));for(let i=result.length-1;i>=0;i--){const e=result[i];if(['client','candidate'].includes(e.visitor?.kind)&&/^client_booth_slot_[123]$/.test(e.people[0].seat.anchor)&&!met.has(e.id))result.splice(i,1)}}
      // Lunch has four-person capacity. Offer the same reservation path every
      // 45 seconds there; retain the 180s clock and all personal gates otherwise.
      for(let at=0;at<86400;at+=lunch(at)?45:180){
        if(at>=32400&&at<64800)for(const formal of preMeetingEvents){
          if(formal.layer!==3||preMeeting.has(formal.id)||formal.start-at<120||formal.start-at>300)continue;
          preMeeting.add(formal.id);
          const people=formal.people.map(t=>physical.find(p=>p.id===t.id)).filter(Boolean).slice(0,2);
          if(people.length!==2||people.some(p=>at-(last.get(p.id)?.end??-Infinity)<rules.cooldownSeconds))continue;
          const card=places.find(c=>c.kind==='meeting'&&formal.people.every(t=>c.slots.includes(t.seat.anchor)));
          if(card)attempt(people,at,null,false,card,formal.id);
        }
        const busy=new Set(ledgerOverlaps(events,at,at+30).flatMap(e=>e.people.map(t=>t.id)));
        for(const floor of floors){
          const roster=rosterAt(floor.id,at);
          const needsFloorVisit=at>=32400&&at<64800&&roster.length>=3&&at-(lastFloor.get(floor.id)??-Infinity)>=BLOCK;
          const overdueSparse=p=>roster.length<3&&at>=32400&&at<64800&&at-(due.get(p.id)??at)>=600;
          const available=roster.filter(p=>(!busy.has(p.id)||overdueSparse(p))&&at-(last.get(p.id)?.end??-Infinity)>=rules.cooldownSeconds&&(at>=(due.get(p.id)??0)||needsFloorVisit));
          available.sort((a,b)=>(last.get(a.id)?.end??-1)-(last.get(b.id)?.end??-1)||seed(day+at+a.id)-seed(day+at+b.id));
          if(!available.length)continue;
          if(at>=32400&&at<70200&&unit(day+'|group|'+floor.id+at)<.55){
            const invitees=roster.filter(p=>!busy.has(p.id)&&at-(last.get(p.id)?.end??-Infinity)>=rules.cooldownSeconds);
            const availableIds=new Set(available.map(p=>p.id)),inviteeIds=new Set(invitees.map(p=>p.id));
            const pairs=companionRows.filter(({r,keys})=>r.people.some(id=>availableIds.has(id))&&r.people.every(id=>inviteeIds.has(id))&&keys.every(key=>(pairCounts.get(key)||0)<(placeTable?.behavior?.pairDailyMax||2)))
              .map(({r})=>({r,rank:-Math.log(Math.max(.000001,unit(day+at+r.people.join())))/((r.score-70+1)**2*(lunch(at)&&r.people.length===3?20:1))})).sort((a,b)=>a.rank-b.rank).map(p=>p.r);
            if(pairs.slice(0,lunch(at)?3:1).some(r=>attempt(r.people.map(id=>invitees.find(p=>p.id===id)),at)))continue;
          }
          // A failed geometry/booking never teleports or partially books anyone.
          const candidates=available.slice(0,2),overdue=available.slice(2).find(p=>at-(due.get(p.id)??at)>=600);
          if(overdue)candidates.push(overdue);
          for(const p of candidates){
            let booked=attempt([p],at);
            // Sparse floors have fewer free calendar gaps. Once overdue, try
            // nearby clock phases instead of synchronizing forever with the
            // 40-second formal microexpression cadence.
            if(!booked&&overdueSparse(p))for(const delay of [15,30,45])if(attempt([p],at+delay,null,true)){booked=true;break}
            if(booked)break;
          }
        }
        if(at>=32400&&at<64800)for(const delay of [60,120]){
          const time=at+delay;
          const stays=ledgerOverlaps(result,time,time+.001).filter(e=>!e.visitor&&gatheringPlace(e.card)&&e.performStart<time&&time<e.performEnd);
          for(const stay of stays){
            if(unit(day+'|join-opportunity|'+stay.id+'|'+time)>(lunch(time)?.8:.25))continue;
            const peers=physical.filter(p=>presentAt(p.id,time)&&time-(last.get(p.id)?.end??-Infinity)>=rules.cooldownSeconds);
            peers.sort((a,b)=>{
              const score=p=>(homeAt(p,time).floor===stay.card.floor?100:0)+Math.max(0,...stay.people.map(t=>relationshipScores.get(p.id+'|'+t.id)||0));
              return score(b)-score(a)||seed(day+time+a.id)-seed(day+time+b.id);
            });
            for(const p of peers.slice(0,1))if(attempt([p],time,null,false,stay.card))break;
          }
        }
      }
      // Repair only empty work-hour windows, using the same reserve() and ledger.
      // Check both preceding and following cooldowns because this pass inserts
      // into a completed day. Never truncate a stay to satisfy the lower bound.
      for(let start=32400;start<64800;start+=BLOCK)for(const floor of floors){
        const roster=rosterAt(floor.id,start);
        if(roster.length<3||result.some(e=>!e.visitor&&e.floors.includes(floor.id)&&e.start<start+BLOCK&&start<e.end))continue;
        let filled=false;
        for(let at=start;at<start+BLOCK&&!filled;at+=30)for(const p of roster){
          if((tripsByPerson.get(p.id)||[]).some(e=>at<e.end+rules.cooldownSeconds&&e.start<at+rules.cooldownSeconds+30))continue;
          if(attempt([p],at,null,true)){filled=true;break}
        }
      }
      // Leisure is frozen first. Errands fill only legal gaps in that same ledger.
      const errandLast=new Map(),errandDue=new Map(),errandTrips=result.filter(e=>e.card.kind==='errand');
      const bookedOutings=new Map(physical.map(p=>[p.id,(tripsByPerson.get(p.id)||[]).slice().sort((a,b)=>a.start-b.start)]));
      function nextOuting(id,at){const list=bookedOutings.get(id)||[];let lo=0,hi=list.length;while(lo<hi){const mid=(lo+hi)>>>1;if(list[mid].end<=at)lo=mid+1;else hi=mid}return list[lo]?Math.max(at,list[lo].start):86400}
      for(const e of [...events,...result])for(const t of e.people)if(t.out.length)arrivalKeys.add(arrivalKey(t.seat.anchor,t.out.at(-1).end));
      const collaborative=new Set(['seoyun','yuri','gaeun','hani','yuna','sua']);
      const choices=new Map();
      for(const p of physical)choices.set(p.id,errandPlaces.filter(c=>!c.hostOnly&&c.floor===p.home.floor&&c.targetPerson!==p.id&&(c.errandKind!=='delivery'||c.room!==p.home.room)).map(c=>{
        const target=personById.get(c.targetPerson),score=target?(relationshipScores.get(p.id+'|'+target.id)||0):0;
        return {c,weight:c.errandKind==='colleague'?(target.home.room===p.home.room?4:2)*(1+score/25):1};
      }));
      const errandPhases=new Map(physical.map(p=>[p.id,seed(day+'|errand-phase|'+p.id)%90]));
      const screenErrandChoices=new Map(),screenErrandSlots=new Map();
      for(let tick=32400;tick<75600;tick+=90){
        for(const p of physical){
         // Retry scarce 1F stops and overdue displaced-rest gaps inside the
         // existing clock window; accepted errands still own their full cadence.
         for(const delay of p.home.floor==='1f'||consultations.length&&tick>(errandDue.get(p.id)??Infinity)+600?[0,30,60]:[0]){
          const at=tick+errandPhases.get(p.id)+delay;
          if(hostErrands.get(p.id)?.some(e=>Math.abs(e.start-at)<360))continue;
          if(at+60>75600)continue;
          if(at<(errandDue.get(p.id)??(32400+seed(day+'|errand-first|'+p.id)%540)))continue;
          // A future leisure booking is already frozen. Any errand extending
          // into it would fail the same actor reservation in reserve().
          const deadline=Math.min(at+60,nextCommitment(p.id,at),nextOuting(p.id,at));if(deadline-at<8)continue;
          const near=ledgerOverlaps(ledger,at,at+1);
          if(near.some(e=>e.people.some(t=>t.id===p.id)||e.card?.targetPerson===p.id))continue;
          const home=homeAt(p,at),previous=errandLast.get(p.id);
          // Every same-floor errand consumes a full excursion unit immediately.
          // A full floor cannot accept any card or target at this tick.
          const moving=near.filter(e=>motion(e).moving&&e.people.some(t=>t.home.floor===home.floor||anchors.get(t.seat.anchor).floor===home.floor));
          if(lunch(at)?moving.reduce((n,e)=>n+e.people.length,1)>4:moving.length>=2)continue;
          const sameHomePhase=![3600,25200,64800].some(s=>at<s&&s<deadline);
          const screenKey=p.id+'|'+home.anchorId+'|'+(isLate(at)||isEvening(at));
          if(sameHomePhase&&!screenErrandChoices.has(screenKey)){
            const slots=new Map();
            for(const {c} of choices.get(p.id))slots.set(c.id,c.slots.filter(target=>screenHomeClear(p.id,home.anchorId,slot(target,c.pose),allowed,at,deadline)));
            screenErrandSlots.set(screenKey,slots);
            screenErrandChoices.set(screenKey,choices.get(p.id).filter(({c})=>slots.get(c.id).length));
          }
          const errandSeed=seed(day+'|errand|'+p.id+'|'+at+'|');
          const cards=(sameHomePhase?screenErrandChoices.get(screenKey):choices.get(p.id)).filter(({c})=>c.floor===home.floor&&c.id!==previous).map(({c,weight})=>{
            return {c,rank:-Math.log(Math.max(.000001,seedTail(errandSeed,c.id)/4294967296))/weight};
          }).sort((a,b)=>a.rank-b.rank);
          let booked=false;
          // Retry on the existing next tick instead of exhausting every errand
          // destination. Rest stays and their reservation budget remain intact.
          for(const {c}of cards.slice(0,2)){
            if(c.targetPerson&&(!allowed.some(q=>q.id===c.targetPerson)||!presentAt(c.targetPerson,at)||homeAt(personById.get(c.targetPerson),at).anchorId!==personById.get(c.targetPerson).home.anchorId||near.some(e=>e.people.some(t=>t.id===c.targetPerson&&t.seat.anchor!==t.home.anchorId))))continue;
            for(const target of sameHomePhase?screenErrandSlots.get(screenKey).get(c.id):c.slots){
              const stay=8+seed(day+'|errand-stay|'+p.id+at+c.id)%18;
              if(arrivalKeys.has(arrivalKey(target,at+pathDuration(path(home.anchorId,target)))))continue;
              if(![3600,25200,64800].some(s=>at<s&&s<deadline)&&blockedGeometry(p,home,target,at,deadline))continue;
              const e=excursion(p.id,home,c,target,at,stay,day,null,deadline);
              if(!e)continue;
              if(c.targetPerson&&homeAt(personById.get(c.targetPerson),e.end-.001).anchorId!==personById.get(c.targetPerson).home.anchorId)continue;
              const occupied=ledgerOverlaps(ledger,e.start,e.end);
              if(occupied.some(q=>q.card?.targetPerson===p.id||c.targetPerson&&q.people.some(t=>t.id===c.targetPerson&&t.seat.anchor!==t.home.anchorId)))continue;
              const active=ledgerOverlaps(errandTrips,e.start,e.end);
              if(active.filter(q=>q.card.floor===c.floor).length>=(c.floor==='2f'?3:2))continue;
              if(!reserve(e,ledger,allowed,occupied))continue;
              result.push(e);errandTrips.push(e);errandLast.set(p.id,c.id);
              arrivalKeys.add(arrivalKey(target,e.performStart));
              // Seeded cadence is shorter for collaborative personalities. Failed
              // bookings retry without shortening either a rest or a work stay.
              errandDue.set(p.id,at+540+seed(day+'|errand-due|'+p.id+at)%(collaborative.has(p.id)?361:661));
              booked=true;break;
            }
            if(booked)break;
          }
          if(booked)break;
         }
        }
      }
      for(const id of hostErrands.keys())hostErrands.set(id,result.filter(q=>q.card.kind==='errand'&&q.people.some(t=>t.id===id)).sort((a,b)=>a.start-b.start));
      reserveHosts(result.filter(e=>e.visitor&&!['client','candidate'].includes(e.visitor.kind)));
      result.sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));
      if(blocks.size>=4)blocks.delete(blocks.keys().next().value);blocks.set(key,result);return result;
    }

    function speech(action,id,day){const override=action.actorOverrides?.[id],p=action.performance;
      const line=override?.speech||(Array.isArray(p.speech)?p.speech.find(s=>s.personId===id)?.line:p.speech)||action.title;
      return p.speechVariants?.length?p.speechVariants[seed(day+'|'+id+'|'+action.id+'|line')%p.speechVariants.length]:line;
    }
    function placeLine(card,id,day,event,t,seconds,firstLine){
      const pool=card.atByPerson?.[id]||card.at,key=day+'|'+id+'|'+event.start;
      const first=firstLine??pool[seed(key)%pool.length],arrival=t.out.at(-1).end,departure=t.back[0].start;
      // One switch at a deterministic midpoint, measured from this actor's
      // actual arrival (including FIFO waiting), without any timer/state.
      const switched=departure-arrival>90&&seconds>=arrival+(departure-arrival)/2;
      if(!switched)return first;
      const next=[...new Set([...pool,...card.at])].filter(line=>line!==first);
      return next.length?next[seed(key+'|next')%next.length]:first;
    }
    // Declarative programs fill safe gaps after the existing reservation ledger.
    // One cached day per presence roster; no program work in the 100ms motion tick.
    const creativePlans=new Map(),creativeOutings=new WeakMap();
    function programOutings(outings,programs){
      if(!programs.length)return outings;
      let versions=creativeOutings.get(outings);if(!versions){versions=new WeakMap();creativeOutings.set(outings,versions)}
      if(!versions.has(programs))versions.set(programs,[...outings.filter(e=>programCompatible(e,programs)),...programs]);
      return versions.get(programs);
    }
    function programCompatible(event,programs){
      if(event.creative||event.patrol||event.report||event.visitor||event.guestId)return true;
      // 대공사 4-1: a program now clears only 15 minutes around it (was 90), so rests and programs coexist.
      if(programs.some(p=>event.start<p.end&&p.start<event.end&&event.people.some(t=>p.people.some(q=>q.seat?.anchor===t.seat.anchor))))return false;
      const drawn=floorRegistry.get(event.card?.floor)?.maxVisible??6;
      if(drawn<6&&!event.creativeGroup){const there=programs.filter(p=>p!==event&&p.card?.floor===event.card.floor&&p.start<event.end&&event.start<p.end);
        if([event.start,...there.map(p=>p.start)].some(s=>there.reduce((n,p)=>n+(p.start<=s&&s<p.end?p.people.length:0),0)>drawn/2))return false}
      return !programs.some(p=>event.people.some(t=>p.people.some(q=>q.id===t.id))&&event.start<p.end+(event.card.kind==='errand'?0:900)&&p.start<event.end+(event.card.kind==='errand'?0:900));
    }
    function visitPlan(day,events,outings,options={}){
      const rules=floorRegistry.get('creative')?.visitRules||[];
      if(!rules.length||options.creativeVisits===false)return [];
      const allowed=persons.filter(p=>(p.id!=='seongmin'||options.chairmanPresent)&&(!options.presentIds||options.presentIds.includes(p.id)));
      const key=day+'|'+allowed.map(p=>p.id).join(',');if(creativePlans.has(key))return creativePlans.get(key);
      const weekend=[0,6].includes(new Date(day+'T00:00:00Z').getUTCDay()),result=[];
      // Formal group meetings/rest outrank programs; desk expressions yield.
      const locked=events.filter(e=>{const a=actions.get(e.actionId);return a?.layer>=3||a?.personalNonWork}),ledger=[...locked,...outings.filter(e=>e.patrol||e.report||e.visitor||e.guestId)];
      const allowedIds=new Set(allowed.map(p=>p.id));
      const roomPeopleCount=(start,end)=>result.reduce((n,q)=>n+(q.start<end&&start<q.end?q.people.length:0),0);
      const anchorTaken=(anchorId,start,end)=>result.some(q=>q.start<end&&start<q.end&&q.people.some(t=>t.seat.anchor===anchorId));
      // 12/1: groups occupy several sprites; keep a floor within its drawn capacity.
      const floorCap=id=>floorRegistry.get(id)?.maxVisible??6,floorPeople=(floor,start,end)=>result.reduce((n,q)=>n+(q.card.floor===floor&&q.start<end&&start<q.end?q.people.length:0),0);
      const orderedRules=[...rules].sort((a,b)=>(b.priority||0)-(a.priority||0));
      for(const rule of orderedRules){
        if((rule.when.days==='weekend')!==weekend)continue;
        // 12/3: rare scenes run only on some days (deterministic, nothing stored).
        if(rule.when.chance!=null&&seed(day+'|'+rule.id+'|chance')%1000>=rule.when.chance*1000)continue;
        const [begin,end]=rule.when.timeWindows[0].map(t=>minute(t)*60);
        if(rule.who?.required?.length||rule.beats){
          const req=rule.who.required||[];
          if(req.some(id=>!allowedIds.has(id)))continue;
          const opt=(rule.who.optional||[]).filter(id=>allowedIds.has(id)&&!req.includes(id));
          const roster=[...req,...opt].slice(0,rule.who.maxParticipants||req.length+opt.length);
          if(roster.length<(rule.who.minParticipants||1))continue;
          const targets=roster.map((id,i)=>rule.where.anchors[i%rule.where.anchors.length]);
          const stay=rule.durationSeconds[0]+seed(day+'|'+rule.id+'|stay')%(rule.durationSeconds[1]-rule.durationSeconds[0]+1);
          const span=Math.max(0,end-begin-stay),slotSpan=Math.min(960,Math.max(60,span-900));
          const baseOffset=rule.trigger?.mode==='deterministic_slot'&&span>=900?900+(seed(day+'|'+rule.id+'|slot')%slotSpan):seed(day+'|'+rule.id+'|slot')%Math.max(60,Math.floor(span/2));
          const baseStart=begin+Math.floor(baseOffset/60)*60;
          const starts=[baseStart];
          for(let d=60;baseStart+d<end||baseStart-d>=begin;d+=60){
            if(baseStart+d<end)starts.push(baseStart+d);
            if(baseStart-d>=begin)starts.push(baseStart-d);
          }
          const card={id:rule.id,kind:'program',floor:rule.floorId,room:rule.roomId,slots:rule.where.anchors,pose:'stand',go:rule.go,at:rule.lines};
          for(const start of starts){
            const trips=roster.map((id,i)=>{
              const p=personById.get(id),target=targets[i],a=anchors.get(target);
              const c={...card,pose:a.posture==='sitting'?'sit':'stand'};
              return excursion(id,homeAt(p,start),c,target,start+i*1.5,stay,day,null,end);
            });
            if(trips.some(t=>!t))continue;
            const e={...trips[0],id:day+'|'+rule.id+'|group',start,people:trips.flatMap(t=>t.people),creative:true,creativeGroup:true,personalNonWork:rule.roomId!=='studio',beats:rule.beats,beatRoster:roster,
              resources:[...new Set(trips.flatMap(t=>t.resources))],floors:[...new Set(trips.flatMap(t=>t.floors))]};
            const outOrder=travelOrder(e.people,'outbound'),usedOut=[];
            for(let idx=0;idx<outOrder.length;idx++){
              const t=outOrder[idx],tPoint=pixels([t.seat.x,t.seat.y]),tFloor=anchors.get(t.seat.anchor).floor;
              let crossArrival=-Infinity;
              for(let j=0;j<idx;j++){
                const m=outOrder[j];
                const crosses=m.outbound.slice(1).some((to,k)=>{const from=m.outbound[k];if(from.floor!==tFloor||to.floor!==tFloor)return false;
                  const a=pixels(visualPoint(from)),b=pixels(visualPoint(to)),dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy,u=len?Math.max(0,Math.min(1,((tPoint[0]-a[0])*dx+(tPoint[1]-a[1])*dy)/len)):0;
                  return Math.hypot(a[0]+u*dx-tPoint[0],a[1]+u*dy-tPoint[1])<24.01;
                });
                if(crosses)crossArrival=Math.max(crossArrival,m.out.at(-1).end+.2);
              }
              if(crossArrival>t.out.at(-1).end){const waitAtHome=crossArrival-t.out.at(-1).end;for(const l of t.out){l.start+=waitAtHome;l.end+=waitAtHome}}
              // 12/1: a member who must yield waits at the desk, never mid-route;
              // a mid-route dwell is not a leg, so it could stand on a shared node.
              for(let settled=false;!settled;){
                settled=true;
                for(const leg of t.out){
                  const duration=leg.end-leg.start;let b=leg.start;
                  for(const other of usedOut)if((leg.from===other.from||leg.from===other.to||leg.to===other.from||leg.to===other.to)&&b<other.end+.4&&other.start<b+duration)b=Math.max(b,other.end+.4);
                  if(b>leg.start){const shift=b-leg.start;for(const l of t.out){l.start+=shift;l.end+=shift}settled=false;break}
                }
              }
              usedOut.push(...t.out);
            }
            e.performStart=Math.max(...e.people.map(t=>t.out.at(-1).end));
            const commonEnd=e.performStart+stay;
            e.performEnd=commonEnd;
            let cursor=commonEnd;
            for(const t of travelOrder(e.people,'inbound')){const shift=cursor-t.back[0].start;for(const l of t.back){l.start+=shift;l.end+=shift}cursor=t.back.at(-1).end}
            e.end=Math.max(...e.people.map(t=>t.back.at(-1).end));
            if(e.end>end)continue;
            if(result.some(q=>q.people.some(t=>roster.includes(t.id))&&e.start<q.end+rule.cooldowns.crossFloorSeconds&&q.start<e.end+rule.cooldowns.crossFloorSeconds))continue;
            if(roomPeopleCount(e.start,e.end)+e.people.length>4||floorPeople(rule.floorId,e.start,e.end)+e.people.length>floorCap(rule.floorId))continue;
            if(e.people.some(t=>anchorTaken(t.seat.anchor,e.start,e.end)))continue;
            if(!reserve(e,ledger,allowed))continue;
            result.push(e);break;
          }
          continue;
        }
        const people=rule.who.optional.filter(id=>allowedIds.has(id));
        let booked=0;
        for(const id of people){
          if(booked>=rule.who.maxParticipants)break;
          // Night workers keep their existing work; visitors never enter staff rooms.
          if(begin>=18*3600&&lateWorkers.has(id))continue;
          const p=personById.get(id),offset=seed(day+'|'+id+'|'+rule.id)%60;
          // A lunch visit reuses that person's existing lunch, never a second rest.
          const lunch=rule.id.startsWith('creative-lunch-')?locked.find(q=>q.actionId==='base-lunch'&&q.people.length===1&&q.people[0].id===id&&q.start>=begin&&q.end<end):null;
          const reservations=lunch?ledger.filter(q=>q.id!==lunch.id):ledger;
          for(let start=lunch?lunch.start:begin+offset;start+100<end;start+=lunch?86400:60){
            const stay=Math.max(lunch?lunch.end-lunch.start:0,rule.durationSeconds[0]+seed(day+'|'+id+'|'+rule.id+'|stay')%(rule.durationSeconds[1]-rule.durationSeconds[0]+1));
            const target=rule.where.anchors[rule.who.optional.indexOf(id)%rule.where.anchors.length],a=anchors.get(target);
            const card={id:rule.id,kind:'program',floor:rule.floorId,room:rule.roomId,slots:rule.where.anchors,pose:a.posture==='sitting'?'sit':'stand',at:rule.lines};
            const e=excursion(id,homeAt(p,start),card,target,start,stay,day,null,end);if(!e)continue;
            const previous=result.filter(q=>q.people.some(t=>t.id===id));
            if(previous.some(q=>e.start<q.end+rule.cooldowns.crossFloorSeconds&&q.start<e.end+rule.cooldowns.crossFloorSeconds))continue;
            // Higher-priority reservations keep their original times and cooldowns.
            if(reservations.some(q=>{const t=q.people.find(t=>t.id===id);if(!t)return false;
              const away=anchors.get(t.seat.anchor)?.floor!==t.home.floor,rest=q.personalNonWork&&rule.roomId!=='studio';
              const cooldown=away?rule.cooldowns.crossFloorSeconds:rest?rule.cooldowns.personNonWorkSeconds:0;
              return e.start<q.end+cooldown&&q.start<e.end+cooldown;
            }))continue;
            if(result.some(q=>q.card.floor===e.card.floor&&q.start<e.end&&e.start<q.end)&&result.filter(q=>q.start<e.end&&e.start<q.end).length>=4)continue;
            if(result.some(q=>q.creativeGroup&&q.card.floor===e.card.floor&&q.start<e.end&&e.start<q.end)&&floorPeople(e.card.floor,e.start,e.end)+1>floorCap(e.card.floor))continue;
            e.id=day+'|'+rule.id+'|'+id;e.creative=true;e.personalNonWork=rule.roomId!=='studio';
            if(!reserve(e,reservations,allowed))continue;
            if(lunch){e.replacesFormalId=lunch.id;ledger.push(e)}
            result.push(e);booked++;break;
          }
        }
      }
      if(creativePlans.size>=4)creativePlans.delete(creativePlans.keys().next().value);creativePlans.set(key,result);return result;
    }

    function creativeGroupPhase(event,seconds){
      if(!event?.creativeGroup||!event.beats)return null;
      const roster=event.beatRoster||event.people.map(t=>t.id);
      const finishLen=roster.length*2.8,finishStart=Math.max(event.performStart,event.performEnd-finishLen);
      const gatherEnd=Math.min(event.performStart+Math.max(8,roster.length*2.5),finishStart);
      if(seconds<gatherEnd)return {beat:'gather',gatherEnd,finishStart};
      if(seconds<finishStart)return {beat:'exercise',gatherEnd,finishStart};
      if(seconds<event.performEnd){
        const idx=Math.min(roster.length-1,Math.floor((seconds-finishStart)/2.8)),speaker=roster[idx];
        return {beat:'finish',gatherEnd,finishStart,speaker,line:event.beats.finish?.[speaker]||event.card?.at?.[0]||'',key:event.id+'|finish|'+idx};
      }
      return null;
    }
    function snapshot(now,options={}){
      const kst=new Date(new Date(now).getTime()+32400000),day=kst.toISOString().slice(0,10),seconds=kst.getUTCHours()*3600+kst.getUTCMinutes()*60+kst.getUTCSeconds()+kst.getUTCMilliseconds()/1000;
      const events=plan(day,options),cancelled=options.cancelled||new Set(),blocked=new Set(options.summoned||[]);
      const late=isLate(seconds),evening=isEvening(seconds),presenceNote=late?'심야에도 함께해요 · 개발실과 라운지에 직원들이 남아 있어요':'';
      // Outings respect the complete frozen formal ledger, including suppressed events.
      const baseOutings=blockPlan(day,Math.floor(seconds/BLOCK),events,options),programs=visitPlan(day,events,baseOutings,options);
      const programmed=programOutings(baseOutings,programs),outings=options.staffChat&&programCompatible(options.staffChat,programs)?[...programmed,options.staffChat]:programmed;
      if(!idleLedgers.has(outings))idleLedgers.set(outings,[...events,...outings]);const idleLedger=idleLedgers.get(outings);
      const since=options.chairmanSince==null?-Infinity:(options.chairmanSince-Date.parse(day+'T00:00:00+09:00'))/1000;
      const visibleOutings=cancelled.size||blocked.size||since!==-Infinity?outings.filter(e=>!cancelled.has(e.id)&&!cancelled.has(e.guestId)&&!e.people.some(t=>blocked.has(t.id))&&!blocked.has(e.card?.targetPerson)&&(!e.report||e.start>=since)):outings;
      const completedTeachers=events.filter(e=>e.performEnd<=seconds&&!cancelled.has(e.id)&&table.rules.hinaBalance.teacherActionIds.includes(e.actionId)).length;
      const selfiesBefore=events.filter(e=>e.start<seconds&&!cancelled.has(e.id)&&table.rules.hinaBalance.selfieActionIds.includes(e.actionId));
      const active=events.filter(e=>e.start<=seconds&&seconds<e.end&&!cancelled.has(e.id)&&!e.people.some(p=>blocked.has(p.id))&&(!table.rules.hinaBalance.selfieActionIds.includes(e.actionId)||completedTeachers>=selfiesBefore.length));
      const render=(p,event)=>{
        const t=event?.people.find(t=>t.id===p.id),action=actions.get(event?.actionId)||defaults,home=p.visitor?{floor:'1f',anchorId:'arrival_gate'}:homeAt(p,seconds);
        const state=t?stateAt(event,t,seconds,options.reducedMotion):{state:'AT_HOME',seat:slot(home.anchorId,p.id==='mir'?'stand':'sit'),floor:home.floor,position:null,walking:false};
        if(!state.seat)return null;
        if(event?.patrol){
          const leg=[...t.out,...t.back].find(l=>l.start<=seconds&&seconds<l.end);
          if(leg){const a=visualPoint(anchors.get(leg.from)),b=visualPoint(anchors.get(leg.to));state.facing=b[0]<a[0]?'left':'right'}
        }
        const performing=event&&seconds>=event.performStart&&seconds<event.performEnd,card=event?.card;
        let plain=!event,line=p.id==='mir'||p.id==='seongmin'?speech(defaults,p.id,day):(late||evening&&lateWorkers.has(p.id))?'야근 중':evening?'퇴근 준비 중':speech(defaults,p.id,day);
        if(!event)line=workLines[p.id]||deskVoice[p.id]?.[0]||'자료 확인 중';
        const lounge=['lobby-nw','lobby-ne'].includes(home.anchorId)&&['yuna','minji'].includes(p.id);
        if(!event&&!p.visitor&&p.id!=='mir'&&p.id!=='seongmin'){
          const flavour=idleFlavour(day,p.id,home.floor,seconds,lounge,late||evening&&lateWorkers.has(p.id),idleLedger);
          if(flavour){line=flavour.line;plain=false;if(flavour.pose&&!options.reducedMotion)state.seat=slot(home.anchorId,flavour.pose)||state.seat}
          else if(lounge)line=late?'라운지에서 조용히 쉬는 중':'라운지에서 야근 이야기 중';
        }
        if(event){
          if(state.state==='GOING'){
            const destination=anchors.get(t.seat.anchor),place=places.find(c=>c.slots.includes(t.seat.anchor));
            const room=floorRegistry.get(destination.floor)?.rooms.find(r=>r.id===destination.room);
            const name=place?.kind==='window'?place.name:(room?.label||destination.label||action.title).split(' · ')[0];
            const partners=event.group?.filter(id=>id!==p.id).map(id=>persons.find(p=>p.id===id).name).join('·');
            line=p.visitor?event.visitor.go:(partners?withJosa(partners,['과','와'])+' ':'')+(card?.go||(floorRegistry.get(destination.floor)?.code||floorRegistry.get(destination.floor)?.label||'목적지')+' '+name+' 가는 중');
          }
          else if(state.state==='RETURNING'){
            const voice=placeTable?.behavior?.travelVoice[p.id];
            line=p.visitor?'안녕히 계세요~':voice?.length?voice[Math.floor(event.start/90)%voice.length]:'자리로 돌아가는 중';
          }
          else if(state.state==='AT_PLACE'||t.seat.anchor===home.anchorId){
            const groupPhase=event.creativeGroup&&state.state==='AT_PLACE'?creativeGroupPhase(event,seconds):null;
            line=event.report?(p.id==='seongmin'?'보고 기다리는 중':card.at[0]):p.visitor?event.visitor.at:event.staffChat?'잠깐 이야기 나누는 중':event.creativeGroup&&state.state==='AT_PLACE'?(groupPhase?event.beats?.[groupPhase.beat]?.[p.id]:event.beats?.finish?.[p.id])||card.at[0]:card?placeLine(card,p.id,day,event,t,seconds):speech(action,p.id,day);
            if(event.group&&state.state==='AT_PLACE'){
              const partners=event.group.filter(id=>id!==p.id).map(id=>persons.find(p=>p.id===id).name).join('·'),location=card.at[0].split('에서')[0];
              line=seconds<event.performStart?location+'에서 '+partners+' 기다리는 중':seconds>=event.performEnd?location+'에서 '+withJosa(partners,['과','와'])+' 나눈 이야기 정리 중':withJosa(partners,['과','와'])+' '+location+'에서 '+(event.companion?.topic||'잠깐 수다')+' 중';
            }
          }
        }
        if(event?.patrol){
          if(state.state==='GOING')line='사무실 순찰 가는 중';
          else if(state.state==='RETURNING')line='순찰 마치고 자리로 돌아가는 중';
          else if(state.state==='AT_PLACE')line=({'3f':'개발실 둘러보는 중','1f':'카페에서 커피 받는 중','5f':'옥상 정원 산책 중','2f':'라운지 둘러보는 중'})[state.floor]||'새 구역 둘러보는 중';
        }
        // A brief stretch uses the existing pose slot at the same reserved
        // chair. Keep the long-rest words and reduced-motion seated pose intact.
        if(card?.id==='cafe-1f'&&performing&&!options.reducedMotion&&Math.floor(seconds+seed(p.id)%30)%30===0)state.seat=slot(t.seat.anchor,'stand');
        const groupPhase=event?.creativeGroup&&state.state==='AT_PLACE'?creativeGroupPhase(event,seconds):null;
        // A standing scene booked on a sofa or chair is drawn sitting; Mir never sits.
        const onSeat=p.id!=='mir'&&state.state==='AT_PLACE'&&anchors.get(state.seat.anchor)?.type==='seat';
        return {id:p.id,...state,visitor:!!p.visitor,...(p.visitor?event.visitor:{}),idle:!event||!!card,plain,stroll:!!card&&!p.visitor&&!options.reducedMotion,home:p.home?.floor||'1f',
          // Exercise programs (11/29): mats and rooftop stretch loop the two
          // exercise frames; treadmills run in place with the walk frames.
          pose:state.walking?(Math.floor((seconds+seed(day+'|walk|'+p.id)%10/10)*5)%2?'walk-a':'walk-b'):card?.kind==='fitness'&&state.state==='AT_PLACE'?(options.reducedMotion?'standing':/treadmill/.test(state.seat.anchor||'')?(Math.floor(seconds*3)%2?'walk-a':'walk-b'):Math.floor(seconds/1.6)%2?'exercise-b':'exercise'):event?.creative&&state.state==='AT_PLACE'&&/fit|stretch|pilates/.test(event.id.split('|')[1]||'')&&(!event.creativeGroup||groupPhase?.beat==='exercise')?(/treadmill/.test(state.seat.anchor||'')?(options.reducedMotion?'standing':Math.floor((groupPhase?seconds-groupPhase.gatherEnd:seconds)*3)%2?'walk-a':'walk-b'):options.reducedMotion?'exercise':Math.floor((groupPhase?(seconds-groupPhase.gatherEnd)/1.6:seconds/1.6+seed(p.id)%2))%2?'exercise-b':'exercise'):onSeat?'sitting':state.seat.posture,activity:p.visitor?'visit':event?.creative?(event.personalNonWork?'rest':'work'):event&&!card?(action.personalNonWork?'rest':action.layer===3?'meeting':'work'):lounge||card?.id==='cafe-1f'&&state.state==='AT_PLACE'?'rest':'work',
          actionId:event&&!card&&(performing||state.state==='AT_PLACE')?action.id:'base-work',eventId:card?undefined:event?.id,outingId:card?event.id:undefined,groupIds:event?.group,placeId:card?.id,targetAnchor:t?.seat.anchor,line,...(event?.patrol?{patrol:event.patrol,patrolArrival:t.out.at(-1).end}:{}),
          emoji:performing&&!card?(action.actorOverrides?.[p.id]?.emoji||action.performance.emoji):'',personalNonWork:action?.personalNonWork};
      };
      const entries=persons.filter(p=>(p.id!=='seongmin'||options.chairmanPresent)&&(!options.presentIds||options.presentIds.includes(p.id))&&!blocked.has(p.id)&&presentAt(p.id,seconds)).map(p=>render(p,
        visibleOutings.find(e=>e.creative&&e.start<=seconds&&seconds<e.end&&e.people.some(t=>t.id===p.id))||active.find(e=>e.people.some(t=>t.id===p.id))||visibleOutings.find(e=>!e.visitor&&e.start<=seconds&&seconds<e.end&&e.people.some(t=>t.id===p.id)))).filter(Boolean);
      for(const pair of placeTable?.behavior?.deskPairs||[]){
        const peers=pair.people.map(id=>entries.find(p=>p.id===id));
        if(peers.some(p=>!p||p.eventId||p.outingId||p.state!=='AT_HOME')||peers[0].floor!==peers[1].floor||gap(peers[0],peers[1])>350)continue;
        const k=Math.floor(seconds/BEAT),j=Array.from({length:Math.ceil(ACTIVE_BEATS)},(_,i)=>k-i).find(j=>beatPick(day,peers[0].floor,j)===pair.people[0]&&Math.floor(j/MIN_CYCLE)%7===seed(pair.people.join())%7);
        if(j==null||seconds>=j*BEAT+ACTIVE_BEATS*BEAT||ledgerOverlaps(idleLedger,j*BEAT-5,j*BEAT+ACTIVE_BEATS*BEAT+2).some(e=>e.people.some(t=>pair.people.includes(t.id))))continue;
        // Homes remain untouched, including their documented overlaps. Only
        // start a NEW turning/talking gesture if its phone envelope is clear.
        if(!deskPairScreenClear(peers,entries,idleLedger,j*BEAT,j*BEAT+ACTIVE_BEATS*BEAT,options.reducedMotion))continue;
        peers.forEach((p,i)=>{p.line=pair.lines[i];p.plain=false;p.deskPartner=pair.people[1-i]});
      }
      // Reuse deskPartner for a two-line exchange, only at the actual approach
      // and the chairman's real home. No dialogue during travel or waiting.
      for(const e of visibleOutings)if(e.report&&e.performStart<=seconds&&seconds<e.performEnd){
        const staff=entries.find(p=>p.id===e.report),chair=entries.find(p=>p.id==='seongmin');
        if(!staff||!chair||staff.state!=='AT_PLACE'||chair.seat.anchor!=='ceo-reserved'||staff.outingId!==e.id||chair.outingId!==e.id)continue;
        staff.reportTopic=chairmanVoice[staff.id].topic;staff.behaviorKind='chairman-report';
        // First half names the report; second half is a short reply.
        if(seconds>=(e.performStart+e.performEnd)/2)staff.line=chairmanVoice[staff.id].reply;
        chair.line='좋아요, 이대로 갑시다';chair.plain=staff.plain=false;
        chair.deskPartner=staff.id;staff.deskPartner=chair.id;
      }
      const arrival=options.chairmanArrivalAt,arrivalSeconds=(arrival-Date.parse(day+'T00:00:00+09:00'))/1000;
      if(options.chairmanPresent&&entries.some(p=>p.id==='seongmin')&&Number.isFinite(arrivalSeconds)&&arrivalSeconds>=0&&arrivalSeconds<86400&&seconds>=arrivalSeconds&&seconds<arrivalSeconds+10){
        let cached=greetingCache.get(outings);if(!cached){cached=new Map();greetingCache.set(outings,cached)}
        const greetingKey=arrival+'|'+since;
        if(!cached.has(greetingKey)){
          const duration=5+seed(day+'|greeting|'+arrival)%6,atArrival=snapshot(new Date(arrival),{chairmanPresent:true,presentIds:options.presentIds,chairmanSince:options.chairmanSince}),chair=atArrival.entries.find(p=>p.id==='seongmin');
          const people=chair?.floor==='4f'?atArrival.entries.filter(p=>p.id!=='seongmin'&&chairmanVoice[p.id]?.greet&&p.floor==='4f'&&p.state==='AT_HOME'&&!p.eventId&&!p.outingId&&gap(p,chair)<=650&&!ledgerOverlaps(idleLedger,arrivalSeconds,arrivalSeconds+duration).some(e=>e.people.some(t=>t.id===p.id))).sort((a,b)=>gap(a,chair)-gap(b,chair)||a.id.localeCompare(b.id)).slice(0,1+seed(day+'|greeters|'+arrival)%2).map(p=>p.id):[];
          if(cached.size>=8)cached.delete(cached.keys().next().value);cached.set(greetingKey,{duration,people});
        }
        const greeting=cached.get(greetingKey);
        if(seconds<arrivalSeconds+greeting.duration)for(const id of greeting.people){const p=entries.find(p=>p.id===id);if(!p||p.eventId||p.outingId||p.state!=='AT_HOME')continue;p.line=chairmanVoice[id].greet;p.pose='standing';p.seat=slot(p.seat.anchor,'stand');p.plain=false;p.behaviorKind='chairman-greeting';p.greetingUntil=arrival+greeting.duration*1000;delete p.deskPartner;}
      }
      for(const p of entries){
        if(!p.outingId||p.state!=='AT_PLACE')continue;
        const e=visibleOutings.find(e=>e.id===p.outingId),card=e.card;
        // Arrival/return FIFO waits own their words until every partner is ready.
        if(e.creativeGroup||seconds<e.performStart||seconds>=e.performEnd)continue;
        const signatures=placeTable?.behavior?.signatures[p.id]?.filter(s=>s.place===card.id)||[];
        if(!p.groupIds&&signatures.length){const signature=signatures[seed(day+'|signature|'+p.id+e.start)%signatures.length],t=e.people.find(t=>t.id===p.id);p.line=placeLine(card,p.id,day,e,t,seconds,card.at[0].split('에서')[0]+'에서 '+signature.task);p.behaviorKind=signature.id}
        if(placeTable?.behavior?.gathering.kinds.includes(card.kind)&&card.slots.length>=2){
          const peers=entries.filter(q=>q.id!==p.id&&q.state==='AT_PLACE'&&q.placeId===card.id&&card.slots.includes(q.seat.anchor)).sort((a,b)=>a.id.localeCompare(b.id));
          if(peers.length){
            const boundaries=visibleOutings.filter(q=>!q.visitor&&q.card.id===card.id).flatMap(q=>q.people.flatMap(t=>[t.out.at(-1).end,t.back[0].start])).filter(t=>e.performStart<t&&t<=seconds).length;
            const phrase=card.gatheringPhrases?.[boundaries%card.gatheringPhrases.length]||'수다 중';
            p.gatheringIds=[p.id,...peers.map(q=>q.id)].sort();p.line=card.at[0].split('에서')[0]+'에서 '+withJosa(peers.map(q=>personById.get(q.id).name).join('·'),['이랑','랑'])+' '+phrase;p.behaviorKind='gathering';
          }
        }
        // Social words retain the actual companions, but their place phrase
        // also changes once during a long stay, using the same arrival clock.
        const t=e.people.find(t=>t.id===p.id),arrival=t.out.at(-1).end,departure=t.back[0].start;
        if((p.groupIds||p.gatheringIds)&&departure-arrival>90&&seconds>=(arrival+departure)/2&&seconds>=e.performStart&&seconds<e.performEnd){
          const ids=(p.gatheringIds||p.groupIds).filter(id=>id!==p.id);
          p.stayLine=placeLine(card,p.id,day,e,t,seconds);p.line=withJosa(ids.map(id=>personById.get(id).name).join('·'),['과','와'])+' '+p.stayLine;
        }
      }
      const shownLines=new Map();
      const claim=p=>{let lines=shownLines.get(p.floor);if(!lines){lines=new Set();shownLines.set(p.floor,lines)}lines.add(p.line);return lines};
      for(const p of entries)if(p.eventId||p.outingId)claim(p);
      for(const p of entries)if(!p.eventId&&!p.outingId){
        let lines=shownLines.get(p.floor);if(!lines){lines=new Set();shownLines.set(p.floor,lines)}
        if(lines.has(p.line)){
          const person=personById.get(p.id),home=homeAt(person,seconds),lounge=['lobby-nw','lobby-ne'].includes(home.anchorId),kind=lounge?late?'loungeLate':'lounge':late?'late':evening?'evening':'day';
          const alternatives=lounge?idlePools[kind].map(v=>v[0]):[...(deskVoice[p.id]||[]),...idlePools[kind].map(v=>v[0])];
          const offset=seed(day+'|'+p.id+'|'+Math.floor(seconds/(BEAT*MIN_CYCLE)))%alternatives.length;
          for(let n=0;n<alternatives.length;n++){const line=alternatives[(offset+n)%alternatives.length];if(!lines.has(line)){p.line=line;break}}
        }
        lines.add(p.line);
      }
      for(const p of entries)if(!p.plain&&!p.eventId&&!p.outingId&&p.behaviorKind!=='chairman-greeting'){
        const personal=deskVoice[p.id]?.indexOf(p.line);
        p.behaviorKind=p.deskPartner?'desk-pair-'+[p.id,p.deskPartner].sort().join('-'):personal>=0?'desk-'+p.id+'-'+personal:'idle-'+p.line;
      }
      // The existing colleague visit owns the reply until departure. Derive
      // a secret-play reaction from the arrival clock, never from prior reads.
      for(const e of visibleOutings)if(e.card.errandKind==='colleague'&&e.performStart<=seconds&&seconds<e.performEnd){
        const chair=entries.find(p=>p.id==='seongmin'&&p.outingId===e.id&&p.state==='AT_PLACE'),staff=entries.find(p=>p.id===e.card.targetPerson);
        if(!chair||!staff||staff.walking||staff.outingId||staff.seat.anchor!==personById.get(staff.id).home.anchorId)continue;
        const home=homeAt(personById.get(staff.id),e.performStart),own=events.find(q=>q.start<=e.performStart&&e.performStart<q.end&&!cancelled.has(q.id)&&q.people.some(t=>t.id===staff.id));
        const idle=own?speech(actions.get(own.actionId)||defaults,staff.id,day):idleFlavour(day,staff.id,home.floor,e.performStart,false,isLate(e.performStart),idleLedger)?.line||workLines[staff.id];
        const secret=/몰래|인스타|고양이 영상|사진첩|게임/.test(idle),caught=seed(day+'|'+e.id+'|caught-out')%12===0;
        staff.line=(secret||caught)&&seconds<(e.performStart+e.performEnd)/2?(/인스타/.test(idle)||caught?'급하게 인스타 끄는 중':'급하게 창 닫는 중'):chair.line.includes('화면')?'회장님께 화면 설명 중':'회장님 질문 듣는 중';
        staff.plain=false;staff.behaviorKind='chairman-desk-reply';staff.deskPartner=chair.id;chair.deskPartner=staff.id;
      }
      const guests=visibleOutings.filter(e=>e.visitor&&e.start<=seconds&&seconds<e.end);
      const visitors=guests.map(guest=>render({id:guest.people[0].id,visitor:true},guest)).filter(p=>p&&(!options.reducedMotion||p.state==='AT_PLACE'));
      for(const guest of guests){const visitor=visitors.find(v=>v.id===guest.people[0].id);if(visitor?.state==='AT_PLACE')for(const p of entries){const host=visibleOutings.find(e=>e.id===p.outingId&&e.guestId===guest.id);if(host&&p.state==='AT_PLACE'&&seconds>=host.performStart&&seconds<host.performEnd){p.visitorPartner=guest.id;visitor.hostId=p.id;const interview=guest.visitor.kind==='candidate',consultation=interview||guest.visitor.kind==='client';visitor.line=visitor.at=consultation?(interview?'면접 보는 중':'상담 받는 중'):placeTable.behavior.visitorReply;p.line=interview?'면접 진행 중':consultation?'상담 중':placeTable.behavior.visitorHostLine}}}
      for(const p of [...entries,...visitors]){p.shortLine=shortLine(p.line);if(p.deskPartner&&(p.id==='seongmin'||p.deskPartner==='seongmin')){const peer=entries.find(q=>q.id===p.deskPartner);if(peer&&peer.floor===p.floor)p.facing=peer.seat.x<p.seat.x?'left':'right';}}
      const groupEvent=visibleOutings.find(e=>e.creativeGroup&&e.start<=seconds&&seconds<e.end);
      const groupPhase=groupEvent?creativeGroupPhase(groupEvent,seconds):null;
      const groupScene=groupPhase?.beat==='finish'&&entries.some(p=>p.id===groupPhase.speaker&&p.floor===groupEvent.card.floor&&!p.walking)?{id:groupEvent.id,floor:groupEvent.card.floor,speaker:groupPhase.speaker,line:groupPhase.line,key:groupPhase.key}:null;
      return {day,minutes:seconds/60,seconds,entries,visitors,events:active,presenceNote,groupScene};
    }

    // Optional conversations reserve gaps AFTER every existing work/rest trip.
    // Their tracks, geometry gates and renderer are the scheduler's own owners.
    function createStaffChats(){
      let day='',ledger=[],allowed=[],active=null,retryAt=0,identity='';
      let due=new Map(),turns=new Map(),uses=new Map();
      const period=f=>420+seed(day+'|staff-chat-period|'+f+'|'+(turns.get(f)||0))%601;
      function reset(today,options,seconds){
        const key=Boolean(options.chairmanPresent)+'|'+(options.presentIds?.join(',')||'');
        if(day===today&&identity===key)return;
        const changedDay=day!==today;day=today;identity=key;active=null;retryAt=seconds+5;
        allowed=persons.filter(p=>(p.id!=='seongmin'||options.chairmanPresent)&&(!options.presentIds||options.presentIds.includes(p.id)));
        const formal=plan(day,options);ledger=[...formal,...blockPlan(day,0,formal,options)];
        if(changedDay){due=new Map();turns=new Map();uses=new Map();for(const f of floors){const first=(f.id==='1f'?0:32400)+seed(day+'|staff-chat-first|'+f.id)%1201;due.set(f.id,Math.max(first,Math.floor(seconds/1800)*1800+seed(day+'|staff-chat-first|'+f.id)%1201))}}
      }
      function timeMatches(pair,seconds){
        const hour=seconds/3600,night=hour>=19||hour<7;
        if(pair.time==='morning'&&(hour<9||hour>=12)||pair.time==='day'&&(hour<12||hour>=18)||pair.time==='evening'&&(hour<18||hour>=22)||pair.time==='night'&&!night)return false;
        if([pair.aId,pair.bId].includes('eunha')&&!night||[pair.aId,pair.bId].includes('iseul')&&(hour<9||hour>=19))return false;
        return pair.time==='night'||hour>=9&&hour<22;
      }
      function locations(pair,seconds){
        if(pair.place==='cafe')return places.filter(c=>c.id===([pair.aId,pair.bId].some(id=>id==='iseul'||id==='eunha')?'coffee-1f':'cafe-1f'));
        if(pair.place==='rooftop')return places.filter(c=>c.id==='terrace-5f');
        if(pair.place==='lounge')return places.filter(c=>c.id==='sofa-4f');
        if(pair.place==='pantry')return places.filter(c=>c.id==='pantry-seats-2f');
        const b=personById.get(pair.bId);if(!b)return [];
        const home=homeAt(b,seconds);
        return errandPlaces.filter(c=>c.targetPerson===b.id&&c.floor===home.floor&&home.anchorId===b.home.anchorId);
      }
      function book(pair,card,start){
        const ids=[pair.aId,pair.bId],barista=ids.find(id=>id==='iseul'||id==='eunha'),roster=ids.filter(id=>id!==barista).map(id=>personById.get(id));
        if(roster.some(p=>!p||!allowed.includes(p)||!presentAt(p.id,start)))return null;
        const stay=pair.lines.length*3.2,targets=card.slots;
        for(let offset=0;offset<targets.length;offset++){
          const tracks=[];let failed=false;
          for(const [i,p]of roster.entries()){
            const home=homeAt(p,start),atDesk=['desk','hallway'].includes(pair.place)&&p.id===pair.bId,target=atDesk?home.anchorId:targets[(offset+i)%targets.length];
            if(atDesk){const nodes=path(home.anchorId,home.anchorId);tracks.push({id:p.id,home,seat:slot(home.anchorId,p.id==='mir'?'stand':'sit'),outbound:nodes,inbound:nodes,out:[],back:[]});continue}
            const e=excursion(p.id,home,card,target,start+i*1.6,stay,day);
            if(!e){failed=true;break}tracks.push(e.people[0]);
          }
          if(failed||tracks.length!==roster.length)continue;
          const performStart=Math.max(start,...tracks.map(t=>t.out.at(-1)?.end||start)),performEnd=performStart+stay;
          for(const [i,t]of tracks.entries()){const shift=performEnd+i*1.6-(t.back[0]?.start||performEnd);t.back=t.back.map(l=>({...l,start:l.start+shift,end:l.end+shift}))}
          const end=Math.max(performEnd,...tracks.map(t=>t.back.at(-1)?.end||performEnd));
          if(!timeMatches(pair,end-.001)||roster.some(p=>!presentAt(p.id,end-.001)))continue;
          const event={id:day+'|staff-chat|'+pair.id+'|'+start,actionId:'base-work',start,end,performStart,performEnd,card:{...card,at:['잠깐 이야기 나누는 중'],go:'동료와 이야기하러 가는 중'},people:tracks,resources:[...new Set(tracks.flatMap(t=>[...t.outbound,...t.inbound].map(n=>n.id)).concat(barista?['coffee_counter']:[]))],staffChat:{...pair,floor:card.floor},floors:[...new Set(tracks.flatMap(t=>[t.home.floor,card.floor]))]};
          const near=ledgerOverlaps(ledger,start,end);
          if(near.some(e=>e.patrol||e.report||e.people.some(t=>t.id==='seongmin')&&e.card)||near.some(e=>e.card?.targetPerson&&ids.includes(e.card.targetPerson)))continue;
          // A barista owns the existing counter; reject public service overlap.
          if(barista&&near.some(e=>e.resources.includes('coffee_counter')||e.resources.includes('coffee_pickup')))continue;
          if(reserve(event,ledger,allowed,near))return event;
        }return null;
      }
      function cancel(now){
        if(!active)return;
        // Keep the proven return reservation even when a higher-priority scene
        // interrupts speech. Moving the return earlier would need a new proof.
        if(!active.staffChat.cancelled){
          due.set(active.card.floor,active.end);uses.set(active.staffChat.id,Math.max(0,(uses.get(active.staffChat.id)||1)-1));
          active={...active,staffChat:{...active.staffChat,cancelled:true}};
        }
      }
      function update(now,options={}){
        const date=new Date(now.getTime()+32400000),today=date.toISOString().slice(0,10),seconds=date.getUTCHours()*3600+date.getUTCMinutes()*60+date.getUTCSeconds()+date.getUTCMilliseconds()/1000;
        reset(today,options,seconds);
        if(active&&seconds>=active.end)active=null;
        if(active){if(options.blocked)cancel(now);return active}
        if(options.blocked||seconds<retryAt)return null;
        retryAt=seconds+15;
        const pending=[...due].filter(([,at])=>at<=seconds).sort((a,b)=>a[1]-b[1]);
        for(const [floor]of pending){
          const ranked=staffChatLines.filter(p=>p.aId&&p.bId&&timeMatches(p,seconds)).sort((a,b)=>(uses.get(a.id)||0)-(uses.get(b.id)||0)||seed(day+'|staff-chat-order|'+a.id)-seed(day+'|staff-chat-order|'+b.id));
          for(const pair of ranked)for(const card of locations(pair,seconds).filter(c=>c.floor===floor)){
            const event=book(pair,card,seconds);if(!event)continue;
            active=event;uses.set(pair.id,(uses.get(pair.id)||0)+1);turns.set(floor,(turns.get(floor)||0)+1);due.set(floor,seconds+period(floor));return active;
          }
        }return null;
      }
      return {update,cancel,current:()=>active,timeMatches};
    }

    return Object.freeze({createStaffChats,staffChatLines,plan,snapshot,seed,slot,actions,windows,presentAt,homeAt,blockPlan,visitPlan,programCompatible,programOutings,stateAt,resourceIntervals,errandPlaces,reportPlaces,shortLine,identity:table.identity});
  }
  // Read-only label geometry, shared by the persistent renderer and Node tests.
  function statusLabelPriority(data){
    if(data.partner||data.greeting==='true'||data.speaking==='true')return 3;
    if(data.walking==='true'||data.plain==='false'||data.called==='true'||data.activity==='meeting')return 2;
    return 1;
  }
  // UI-only authored actions: match the full source, never the lossy shortLine.
  // Lengths include spaces. Names (including the longest guest name) stay whole:
  // name <=9 + " · " (3) + action <=6 = at most 18 Unicode characters.
  const phoneActions=[
    [/급하게 인스타 끄는 중/,'인스타 끄기',true],[/급하게 창 닫는 중/,'창 닫기',true],
    [/회장님 질문 듣는 중/,'질문 듣기',true],[/회장님께 화면 설명 중/,'화면 설명',true],
    [/상담 중/,'상담 중',true],[/면접 진행 중/,'면접 진행',true],[/면접 보는 중/,'면접 보기',true],
    [/^상담 대기 중$/,'상담 대기',true],[/^면접 대기 중… 두근$/,'면접 대기',true],
    [/^알람 이름 짧게 바꾸는 중$/,'알람 이름|알람 정리|이름 바꾸기'],
    [/조용한 밤이라 메모가 잘 써지네요\.$/,'메모 쓰기|메모 작성|밤 메모'],[/오늘 기억할 장면을 적어둘게요\.$/,'장면 기록|장면 적기|장면 메모'],
    [/라운지에서 오늘 고생했다고 말하는 중$/,'수고 인사|격려 인사|수고 전하기'],[/소파에서 내일 할 일 적는 중$/,'내일 할일|할일 적기|내일 메모'],
    [/라운지에서 마지막 버스 확인 중$/,'막차 확인|버스 확인|막차 점검'],[/옥상 정원에서 화분 살피는 중$/,'화분 살피기|화분 관찰|화분 보기'],
    [/임원 라운지 소파에서 AI 오케스트레이션 메모 펼쳐 보는 중$/,'AI 메모|메모 펼치기|메모 살피기'],[/바뀐 범위부터 다시 확인할게요\.$/,'범위 확인|범위 점검|범위 살피기'],
    [/다음 장도 천천히 볼까요\.$/,'다음장 보기|다음장 읽기|다음장 확인'],[/자료 탭을 하나씩 맞춰볼게요\.$/,'자료 맞추기|자료 점검|자료 맞대기'],
    [/^회장님께 보고하러 가는 중$/,'보고하러 이동|보고하러 걷기|보고 이동'],
    [/회장님께 .*보고/,'회장님보고|보고 드리기|안건 보고'],[/좋아요, 이대로/,'진행 승인|안건 승인|진행 허가'],
    [/회장님.*인사|회장님.*오셨|회장님.*안녕/,'도착 인사|환영 인사|인사 건네기'],
    [/돌아가는|복귀|안녕히 계세요/,'자리 복귀|자리로 복귀|복귀 걷기'],
    [/커피 내리러/,'커피 내리러|커피준비 이동|커피준비하러'],[/커피.*(?:가[는기]|이동)/,'커피 사러감|커피점 이동|커피로 이동'],
    [/피트니스|운동 모임.*가/,'운동하러 감|운동 모임감|운동 이동'],
    [/시네마 영화|예고편|오프닝 음악|첫 장면부터|반전 있을|여운이|정주행|감상평/,'영화 보기|예고편 감상|영화 수다'],
    [/라운지 티타임|캐모마일|티타임이라니|차 향기|라벤더 쿠키|차 마시니|찻잔은|포근해요|따뜻한 공기|마음까지 따뜻/,'티타임|차 한 잔|라운지 수다'],
    [/테라스 점심|테라스 바람|햇볕 따뜻|소풍 나온|하늘 구름|산책길 하나|디저트 레시피|보드게임|낄래요|오후도 거뜬|수다 덕에|오후 일정/,'점심 수다|테라스 수다|바람 쐬기'],
    [/가는 중|이동 중|안내받아 가/,'목적지 이동|걸어서 이동|목적지 걷기'],
    [/커피.*내리/,'커피 내리기|커피 추출|커피 만들기'],[/커피.*주문/,'커피 주문|커피 고르기|커피 주문중'],
    [/커피.*(?:마시|모금|한 잔)/,'커피 마시기|커피 한모금|커피 홀짝'],[/커피.*리필/,'리필 고민|커피 더고민|리필 고르기'],
    [/택배.*(?:두고|왔|전달)/,'택배 전달|택배 놓기|택배 내려둠'],[/배달.*왔/,'음식 배달|배달 전달|음식 전달'],
    [/면접.*대기/,'면접 대기|면접 기다림|면접 준비'],[/상담.*받/,'상담 받기',true],
    [/보고.*기다/,'보고 기다림|보고 대기|보고 준비'],[/기다리|대기|기다리는/,'차례 기다림|순서 기다림|차례 대기'],
    [/퀴즈/,'퀴즈 풀기|퀴즈 풀이|문제 풀기|퀴즈 도전|문제 풀이|정답 찾기|퀴즈 맞히기|퀴즈 연습'],
    [/창밖|풍경|별빛|별 보는/,'창밖 구경|풍경 감상|창밖 바라봄|풍경 바라봄'],
    [/보고서/,'보고서 작성|보고서 정리|보고서 쓰기'],[/예산|비용|지출|금액/,'예산 검산|비용 계산|예산 점검|지출 검산'],
    [/기사.*구상|콘텐츠.*구상|콘텐츠.*제목/,'기사 구상|기사 밑그림|제목 구상'],[/기획.*정리|기획.*범위/,'기획안 정리|기획 정리|기획 다듬기'],
    [/요청.*분류/,'요청 분류|요청 나누기|요청 구분'],[/일정.*조율/,'일정 조율|일정 맞추기|일정 조정'],
    [/설계.*검토|설계.*영향/,'설계 검토|설계 살피기|설계 대조'],[/코드.*수정|버그.*끝내|오타.*고치/,'코드 수정|버그 수정|코드 고치기'],
    [/수치.*분석/,'수치 분석|숫자 분석|수치 읽기'],[/품질.*점검|예외|엣지 케이스/,'품질 점검|예외 찾기|품질 검사'],
    [/화면.*검토|작은 화면/,'화면 검토|화면 살피기|화면 점검'],[/검증.*기록/,'검증 기록|검증 적기|결과 기록'],
    [/자료.*대조/,'자료 대조|자료 비교|자료 맞추기'],[/접수.*확인/,'접수 점검|접수 읽기|접수 살피기'],
    [/안내.*준비/,'안내 준비|안내 채비|안내 챙기기'],[/결재|도장(?! 모양 낙서 중$)/,'결재 검토|결재 살피기|안건 검토'],
    [/흐름.*살피|흐름.*연결/,'흐름 검토|흐름 살피기|흐름 점검'],[/일정.*확인|일정.*겹침/,'일정 점검|일정 살피기|일정 대조'],
    [/문장.*다듬|문장.*줄이/,'문장 다듬기|문장 퇴고|문장 고치기'],[/메모.*순서|기록.*순서/,'메모 재배열|기록 재배열|메모 순서'],
    [/기록.*정리/,'기록 정리|기록 묶기|기록 나누기'],[/업무 메모|메모 중|메모만/,'메모 쓰기|메모 작성|메모 적기|기록 남기기|메모 남기기|내용 적기|메모 옮기기|노트 적기'],
    [/별.*그리|별표|동그라미|밑줄/,'메모 표시|별표 그리기|밑줄 긋기|표시 남기기'],[/아이디어|구상/,'구상 메모|아이디어 짜기|생각 적기'],
    [/음악|노래|플레이리스트|흥얼/,'음악 감상|노래 듣기|음악 듣기|노래 흥얼'],[/인스타/,'인스타 보기|피드 둘러봄|인스타 순찰'],
    [/영상|고양이/,'영상 보기|영상 감상|영상 시청'],[/간식.*가격|가격표|구독.*비교/,'가격 비교|가격 대조|가격 살피기'],
    [/기지개|스트레칭|어깨|손목|발목|손가락|몸 풀|매트|스톱워치|코어|균형|자세|호흡|가벼워|루틴/,'운동 하는중|몸 풀기|기지개 켜기|같이 운동|자세 잡기|가볍게 운동|운동 마무리|스트레칭'],
    [/물.*모금|물.*마시|차.*모금/,'물 마시기|물 한모금|목 축이기'],[/수다|이야기 나누|이야기 중|질문 나누/,'수다 나누기|대화 나누기|말 주고받기|이야기 나눔'],
    [/쉬는|휴식|눈.*쉬|눈 감고/,'눈 쉬기|잠깐 쉬기|눈 휴식|휴식 취하기'],[/졸|꾸벅|하품/,'졸음 쫓기|잠 깨기|졸음 참기'],
    [/인사|손 흔드/,'인사 건네기|작별 인사|안부 나누기'],[/테스트|검증/,'테스트 점검|결과 살피기|검증하기'],
    [/간식|야식|메뉴|식단|투표|저녁 뭐/,'메뉴 고르기|먹거리 고름|식단 구상|간식 고르기'],[/그리|낙서|스케치/,'그림 그리기|낙서 하기|스케치 하기'],
    [/읽|책갈피|페이지/,'문장 읽기|글 읽기|독서 하기|읽던글 보기'],[/웃|미소/,'미소 짓기|웃음 짓기|살짝 웃기'],
    [/조언|설명.*듣/,'설명 듣기|조언 듣기|이야기 듣기'],[/공부|단어|외우|복습/,'단어 복습|공부 하기|단어 외우기']
  ];
  function phoneStatusLine(line,used=new Set(),state='work',compact=true){
    const eventStatus={'간식 먹는 중':'간식먹기','커피 마시는 중':'커피타임','칭찬 받는 중':'칭찬받기','화이팅 외치는 중':'화이팅','생일 축하 중':'생일축하','회식 가는 중':'회식준비','야식 먹는 중':'야식타임'};
    if(eventStatus[line]){const result=compact?eventStatus[line]:line;used.add(result);return result}
    const report=line.match(/회장님께 (.+?) 보고/);
    if(report){const topic=report[1].replace(/^(오늘|다음) /,'').split(' ')[0],short=/^[가-힣A-Za-z0-9]{1,4}$/.test(topic)?topic+(compact?'':' ')+'보고':compact?'회장보고':'회장 보고';used.add(short);return short}
    const known=scheduler?.shortLine(line),action=phoneActions.find(([pattern])=>pattern.test(line)),authored=known==='회장님께 인사 중'?'도착 인사|환영 인사|인사 건네기':known==='보고 답변 중'?'보고 답변|보고 응답|답변 전하기':action?.[1];
    // Exact consultation/reply words stay exact even when another actor used them.
    if(action?.[2]){const result=compact?authored.replace(/ /g,''):authored;used.add(result);return result}
    // Future sentences use whole, state-based phrases; never slice source words.
    const fallback={work:'근무 중|일하는 중|업무 진행|근무 계속|근무 이어감|업무 이어감|업무 진행중|업무 보는중',rest:'휴식 중|쉬는 중|잠깐 휴식|휴식 취하기|잠시 쉬기|쉬어 가기|휴식 이어감|잠깐 쉬기',meeting:'회의 중|회의 참여|회의 진행|회의 참석|회의 함께|회의 나눔|회의 이어감|회의 진행중',moving:'이동 중|걸어가는 중|목적지 이동|걷는 중|이동 계속|이동 이어감|걸어서 이동|목적지 걷기',night:'야근 중|야간 근무|야근 진행|야근 계속|야근 이어감|야간 작업|밤 근무중|야근 진행중'};
    const options=(authored||fallback[state]||fallback.work).split('|');
    const choices=(compact?[...options.map(w=>w.replace(/ /g,'')),...options]:options).filter(w=>[...w].length>=2&&[...w].length<=(compact?6:8));
    const result=choices.find(w=>!used.has(w))||choices[0];used.add(result);return result;
  }
  function placeStatusLabels(floor,groups,obstacles=[]){
    const gap=groups.some(g=>g.compact)?.5:2,ordered=groups.slice().sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
    // Every sprite (including one's own face) is reserved before any label.
    // Actual sprite bounds include the partner turn; reserve idle motion too.
    const sprites=groups.map(g=>{const r=g.sprite?.width?g.sprite:g.actor,pad=Math.max(g.compact?1:2,r.height*.02);return {left:r.left-pad,right:r.right+pad,top:r.top-pad,bottom:r.bottom+pad}});
    // Floating-point edge arithmetic must not reject an exactly 2px gap.
    const overlaps=(a,b)=>a.left<b.right+gap-1e-7&&a.right+gap>b.left+1e-7&&a.top<b.bottom+gap-1e-7&&a.bottom+gap>b.top+1e-7;
    const boxGap=(a,b)=>Math.hypot(Math.max(a.left-b.right,b.left-a.right,0),Math.max(a.top-b.bottom,b.top-a.bottom,0));
    let best=null,bestScore=null;
    const fixed=[...obstacles,...sprites],pools=new Map(ordered.map(g=>[g.id,new Map()]));
    const phone=groups.some(g=>g.compact),value=s=>phone?[s[0],s[0]+s[1]+s[2],s[1],s[3]]:s;
    const compare=(a,b)=>{a=value(a);b=value(b);for(let i=0;i<4;i++)if(a[i]!==b[i])return b[i]-a[i];return 0};
    const positions=(g,b)=>{if(g.compact)return {name:{left:b.left,top:b.top},status:null};const d=floor.width<=600?0:gap;return b.inline?{name:{left:b.left,top:b.top},status:{left:b.left+g.name.width+d,top:b.top}}:{name:{left:b.left+(b.width-g.name.width)/2,top:b.top+g.status.height+d},status:{left:b.left+(b.width-g.status.width)/2,top:b.top}}};
    // One candidate path for full and name-only pills; sprites, floor bounds,
    // head reach and the top-edge exception are shared by both sizes.
    const candidatesFor=(g,reserved,nameOnly=false)=>{
      const labelName=nameOnly?g.nameOnly:g.name,candidates=[],joinGap=floor.width<=600?0:gap;
      for(const inline of (g.compact?[false]:[false,true])){
      const width=g.compact?labelName.width:inline?labelName.width+joinGap+g.status.width:Math.max(labelName.width,g.status.width),height=g.compact?labelName.height:inline?Math.max(labelName.height,g.status.height):labelName.height+joinGap+g.status.height;
      // Keep the head radius except where the floor top leaves no pill lane.
      // Only there may a pill hug the side/bottom of its uniquely nearest sprite.
      const head=g.sprite?.width?g.sprite:g.actor,headX=(head.left+head.right)/2,reach=g.priority===3?27.5:19.5,step=Math.ceil(reach);
      const topBlocked=g.compact&&head.top-floor.top<height+Math.max(1,head.height*.02)+2*gap;
      const left=Math.max(floor.left+gap,Math.min(g.actor.left+g.actor.width/2-width/2,floor.right-gap-width));
      const top=g.actor.top-gap-height;
      const reachX=Math.max(g.actor.width*1.5,floor.width<=600?96:100),reachY=Math.max(g.actor.height*2,64);
      const add=(x,y)=>{x=Math.max(floor.left+gap,Math.min(x,floor.right-gap-width));y=Math.max(floor.top+gap,Math.min(y,floor.bottom-gap-height));
        let edgeNear=false;
        if(g.compact&&Math.hypot(x+width/2-headX,y+height/2-head.top)>reach+1e-7){
          if(!topBlocked)return;
          const b={left:x,right:x+width,top:y,bottom:y+height},own=boxGap(b,head);
          const beside=(b.right<=head.left||b.left>=head.right)&&b.top<head.bottom&&b.bottom>head.top,below=b.top>=head.bottom&&b.left<head.right&&b.right>head.left;
          if(!(beside||below)||own>19.5+1e-7||groups.some(q=>q!==g&&boxGap(b,q.sprite?.width?q.sprite:q.actor)<=own+1e-7))return;
          edgeNear=true;
        }
        // Touching sprites tie on box distance, so the nearer head decides.
        if(nameOnly){const b={left:x,right:x+width,top:y,bottom:y+height},own=boxGap(b,head),toHead=s=>Math.hypot(x+width/2-(s.left+s.right)/2,y+height/2-s.top);if(groups.some(q=>{if(q===g)return false;const s=q.sprite?.width?q.sprite:q.actor,other=boxGap(b,s);return other<own-1e-7||other<=own+1e-7&&toHead(s)<=toHead(head)+1e-7}))return;}
        if(!edgeNear&&(Math.abs(x+width/2-(g.actor.left+g.actor.width/2))>reachX||y+height<g.actor.top-reachY||y>g.actor.bottom+reachY))return;
        const below=Math.max(0,y+height-g.actor.top);candidates.push({left:x,right:x+width,top:y,bottom:y+height,width,height,inline,cost:(x-left)**2+(y-top)**2+below*below*2+(inline?400:0)})};
      // Above/below and either side keep each person's two labels together.
      add(left,top);add(left,g.actor.bottom+gap);
      add(g.actor.left-gap-width,top);add(g.actor.right+gap,top);
      add(g.actor.left-gap-width,g.actor.top);add(g.actor.right+gap,g.actor.top);
      // Crowded floors: search horizontal lanes as well as vertical lanes.
      // Boundaries are candidates too, so narrow maps lose no edge space.
      const xs=[floor.right-gap-width,left],ys=[floor.bottom-gap-height,Math.max(floor.top+gap,top)];
      if(g.compact){for(let delta=-step;delta<=step;delta+=4){xs.push(headX-width/2+delta);ys.push(head.top-height/2+delta)}}
      else{for(let x=floor.left+gap;x<=floor.right-gap-width;x+=width+gap)xs.push(x);
      for(let y=floor.top+gap;y<=floor.bottom-gap-height;y+=height+gap)ys.push(y);}
      // Fit around irregular mascot/label edges instead of wasting a whole grid cell.
      for(const r of reserved){xs.push(r.right+gap,r.left-gap-width);ys.push(r.bottom+gap,r.top-gap-height)}
      for(const x of new Set(xs))for(const y of new Set(ys))add(x,y);
      }
      return candidates;
    };
    // Repacking may change priority order within nearby lanes, never send a
    // person's labels to a distant desk just to raise the visible count.
    for(let mode=0;mode<9;mode++){
    const reserved=[...obstacles,...sprites],result=new Map(),score=[0,0,0,0];
    const order=mode<5?ordered:ordered.slice().sort((a,b)=>b.priority-a.priority||(mode<7?(a.actor.left-b.actor.left)*(mode%2?1:-1):(a.actor.top-b.actor.top)*(mode%2?1:-1))||a.id.localeCompare(b.id));
    for(const g of order){
      let chosen=null,rank=Infinity;
      for(const b of candidatesFor(g,reserved)){const value=mode&&mode<5?(mode<=2?b.top:-b.bottom)*(floor.width+1)+(mode%2?b.left:-b.right):b.cost;
        if(b.left>=floor.left+gap&&b.right<=floor.right-gap&&b.top>=floor.top+gap&&b.bottom<=floor.bottom-gap&&!fixed.some(r=>overlaps(b,r)))pools.get(g.id).set([b.left,b.top,b.inline].join(','),b);
        if(value<rank&&b.left>=floor.left+gap&&b.right<=floor.right-gap&&b.top>=floor.top+gap&&b.bottom<=floor.bottom-gap&&!reserved.some(r=>overlaps(b,r))){chosen=b;rank=value}}
      if(chosen){score[3-g.priority]++;score[3]-=chosen.cost;reserved.push(chosen);result.set(g.id,positions(g,chosen))}
      else result.set(g.id,null);
    }
    const better=!bestScore||compare(score,bestScore)<0;
    if(better){best=result;bestScore=score}
    if(score[0]+score[1]+score[2]===groups.length)break;
    }
    // A bounded search repairs greedy blocking on crowded floors, using only
    // the same nearby, sprite-safe candidates. No global/remote fallback.
    if(bestScore[0]<ordered.filter(g=>g.priority===3).length||bestScore[0]+bestScore[1]+bestScore[2]<(phone?groups.length:Math.ceil(groups.length*(floor.width<=600?.7:.85)))){
      let beam=[{boxes:[],result:new Map(),score:[0,0,0,0]}];
      for(const g of ordered){
        const pool=[...pools.get(g.id).values()].sort((a,b)=>a.cost-b.cost),next=[];
        for(const state of beam){
          const legal=pool.filter(b=>!state.boxes.some(r=>overlaps(b,r)));
          const options=new Set(legal.slice(0,8));
          for(const axis of ['left','top']){const sorted=legal.slice().sort((a,b)=>a[axis]-b[axis]);for(const b of [...sorted.slice(0,2),...sorted.slice(-2)])options.add(b)}
          for(const b of [null,...options]){const score=state.score.slice(),result=new Map(state.result);result.set(g.id,b?positions(g,b):null);if(b){score[3-g.priority]++;score[3]-=b.cost}next.push({boxes:b?[...state.boxes,b]:state.boxes,result,score})}
        }
        next.sort((a,b)=>compare(a.score,b.score));beam=next.slice(0,phone?64:32);
      }
      if(beam.length&&compare(beam[0].score,bestScore)<0)best=beam[0].result;
    }
    // Reserve every full pill before name-only pills and last-resort dots.
    // Dots use the same head radius and never displace a conversation label.
    const occupied=[...fixed];
    for(const g of ordered){const p=best.get(g.id);if(!p)continue;if(g.compact)occupied.push({left:p.name.left,right:p.name.left+g.name.width,top:p.name.top,bottom:p.name.top+g.name.height})}
    // Full pills are frozen before trying names. A smaller label can never
    // evict a dialogue/full pill, and all names are reserved before any dots.
    for(const g of ordered.filter(g=>g.compact&&g.nameOnly?.width&&!best.get(g.id))){
      const b=candidatesFor(g,occupied,true).filter(b=>b.left>=floor.left+gap&&b.right<=floor.right-gap&&b.top>=floor.top+gap&&b.bottom<=floor.bottom-gap&&!occupied.some(r=>overlaps(b,r))).sort((a,b)=>a.cost-b.cost||a.top-b.top||a.left-b.left)[0];
      if(b){best.set(g.id,{name:{left:b.left,top:b.top},status:null,mode:'name'});occupied.push(b)}
    }
    // Last text option: wear the same name slot on one's own lower body.
    // Keep the top 60% clear and exempt only this actor's sprite reservation.
    // Centre on the actual sprite; a wide tag cannot slide onto a neighbour.
    for(const g of ordered.filter(g=>g.compact&&g.nameOnly?.width&&!best.get(g.id))){
      const head=g.sprite?.width?g.sprite:g.actor,{width,height}=g.nameOnly,faceBottom=head.top+head.height*.6;
      const left=(head.left+head.right-width)/2,top=Math.max(floor.top+gap,faceBottom+gap,Math.min(head.top+head.height*.8-height/2,head.bottom-height,floor.bottom-gap-height));
      const b={left,right:left+width,top,bottom:top+height},own=sprites[groups.indexOf(g)];
      if(b.left>=floor.left+gap&&b.right<=floor.right-gap&&b.top>faceBottom&&b.bottom<=Math.min(head.bottom,floor.bottom-gap)&&!occupied.some(r=>r!==own&&overlaps(b,r))){
        best.set(g.id,{name:{left,top},status:null,mode:'name',ownBody:true});occupied.push(b);
      }
    }
    for(const g of ordered.filter(g=>g.compact&&!best.get(g.id))){
      const head=g.sprite?.width?g.sprite:g.actor,x=(head.left+head.right)/2,candidates=[];
      // Obstacle edges include sub-3px lanes missed by the old fixed grid.
      // The closest point of every free rectangular cell is an edge or the
      // head projection, so this also finds tiny legal nearby dot slots.
      const xs=[x,floor.left+gap+2.5,floor.right-gap-2.5,...occupied.flatMap(r=>[r.left-gap-2.5,r.right+gap+2.5])],ys=[head.top,floor.top+gap+2.5,floor.bottom-gap-2.5,...occupied.flatMap(r=>[r.top-gap-2.5,r.bottom+gap+2.5])];
      for(const cx of new Set(xs))for(const cy of new Set(ys)){const dx=cx-x,dy=cy-head.top;if(Math.hypot(dx,dy)>27.5)continue;const b={left:cx-2.5,right:cx+2.5,top:cy-2.5,bottom:cy+2.5,cost:dx*dx+dy*dy};if(b.left>=floor.left+gap&&b.right<=floor.right-gap&&b.top>=floor.top+gap&&b.bottom<=floor.bottom-gap&&!occupied.some(r=>overlaps(b,r)))candidates.push(b)}
      candidates.sort((a,b)=>a.cost-b.cost||a.top-b.top||a.left-b.left);const dot=candidates[0];
      if(dot){best.set(g.id,{name:{left:dot.left,top:dot.top},status:null,dot:true});occupied.push(dot)}
    }
    return best;
  }
  const scheduler=canon&&actionTable?createScheduler(actionTable):null;
  function snapshot(now=new Date(),options={}){
    const scheduled=scheduler?.snapshot(now,options),date=new Date(new Date(now).getTime()+32400000),day=date.toISOString().slice(0,10),minutes=date.getUTCHours()*60+date.getUTCMinutes();
    const entries=scheduled?.entries||floors.flatMap(f=>f.residents.map(id=>({id,home:f.id,floor:f.id,activity:'work',seat:homeSeat(id),actionId:'base-work',line:'자료 확인 중'})));
    return {day,minutes,...scheduled,onBreak:false,onMeeting:false,floors:floors.map(f=>{const people=entries.filter(p=>p.floor===f.id),homes=entries.filter(p=>p.home===f.id).length; // Everyone who works on a floor stays drawn, plus four visitors; the roof draws eight.
      return {...f,people,work:people.filter(p=>p.activity!=='rest').length,rest:people.filter(p=>p.activity==='rest').length,...projection(people,floorRegistry.get(f.id).maxVisible<6?floorRegistry.get(f.id).maxVisible:Math.max(floorRegistry.get(f.id).maxVisible,homes+4,8))}})};
  }

  function profile(id){return ({daon:"./assets/profiles/thumb/hani-profile-daon-v2-256.webp",yoonseul:"./assets/profiles/thumb/hani-profile-yoonseul-v2-256.webp",sua:"./assets/profiles/thumb/hani-profile-sua-id-256.webp"})[id]||`./assets/profiles/thumb/hani-profile-${id}-256.webp`}
  // Both densities share proportional atlas/cell/pivot coordinates and one loader.
  function spriteSource(id,entry){return entry.officeCompanion?entry.file:entry.scale===3?'./assets/sprites-v3/'+entry.file:({daon:"./assets/sprites-v2/daon-v2.webp",yoonseul:"./assets/sprites-v2/yoonseul-v2.webp"})[id]||'./assets/sprites-v2/'+entry.file}
  // Residents own no staff seats, reservations, scheduler seeds or saved state.
  const residentNames=Object.freeze({cat:'치즈',dog:'크림',rabbit:'모찌',bori:'보리',cleaner:'청소 담당',gardener:'옥상 정원사',temp:'임시직'});
  const residentPeople=Object.freeze([
    {id:'pet-cat',name:residentNames.cat,sprite:'pet-cat',pet:true,hours:[[7,12,'1f'],[12,17,'5f'],[17,22,'1f'],[22,26,'1f'],[26,31,'1f']],places:{'1f':['resident_cat_lobby','resident_cat_front'],'5f':['resident_cat_roof','resident_cat_roof_front']},lines:["출근 도장은 발자국으로요.","낮잠도 일정에 넣어 주세요.","회장님, 햇볕 자리는 예약했어요.","서두를 일은 없어요.","관심은 없지만 곁에 있을게요.","키보드 위가 제 지정석인데요.","야옹 한 번이면 안건 통과죠.","택배 상자 검수는 제 소관이에요.","마우스 커서 잡기가 오늘 목표!","골골송은 유료 복지 서비스예요.","회의 길어지면 식빵 굽고 있을게요.","츄르 없이는 면담 신청 안 받아요.","복도 순찰 완료, 이상 무다옹.","쟤는 말이 없어서 괜찮네요.","박스 공급 조건은 유지됩니다."]},
    {id:'pet-dog',name:residentNames.dog,sprite:'pet-dog',pet:true,hours:[[7,9,'1f'],[9,16,'2f'],[16,22,'1f'],[22,26,'1f'],[26,31,'1f']],places:{'1f':['resident_dog_lobby','resident_dog_front'],'2f':['resident_dog_hall','resident_dog_hall_front']},lines:["회의는 산책하면서 할까요?","간식 결재는 언제 나나요?","오늘도 모두 무사 출근!","오셨어요? 같이 가요!","모두 만나니 기분이 좋아요!","문소리 나면 반기는 게 제 업무!","공 던져 주시면 바로 야근 가능!","칭찬 한 마디면 사기 충전 완료!","점심시간 알림은 제가 일등이에요!","엘리베이터 앞 마중 대기 중이에요.","발도장으로 협조전 꾹 찍었어요!","분위기 메이커 수당은 개껌으로요!","퇴근길 에스코트 예약 받습니다!"]},
    {id:'pet-rabbit',name:residentNames.rabbit,sprite:'pet-rabbit',pet:true,hours:[[7,12,'3f'],[12,17,'1f'],[17,22,'1f'],[22,26,'1f'],[26,31,'1f']],places:{'3f':['resident_rabbit_quiet_a','resident_rabbit_quiet_b'],'4f':['resident_rabbit_lounge_a','resident_rabbit_lounge_b'],'1f':['resident_rabbit_lobby_a','resident_rabbit_lobby_b']},lines:["조용한 자리가 있으면 알려주세요.","간식보다 평온이 좋아요.","작은 소리도 잘 들려요.","오늘은 여기서 지켜볼게요.","천천히 다가와 주실래요.","햇살이 머무는 자리네요.","히나 곁이면 마음이 놓여요.","잠깐 눈을 감아도 될까요.","발소리가 다정해서 알아봤어요.","말없이 함께 있어도 좋아요."]},
    {id:'pet-bori',name:residentNames.bori,sprite:'pet-bori',pet:true,hours:[[7,13,'1f'],[13,15,'2f'],[15,22,'1f'],[22,26,'1f'],[26,31,'1f']],places:{'1f':['resident_bori_lobby_a','resident_bori_lobby_b'],'2f':['resident_bori_lounge_a','resident_bori_lounge_b']},lines:["어서 와요. 큰 꼬리로 인사할게요.","로비는 제가 느긋하게 지킬게요.","옆에 기대도 괜찮아요, 멍.","햇살이 따뜻해서 눈이 감겨요.","천천히 걸어요. 같이 갈게요.","쓰다듬어 주면 꼬리가 살랑해요.","잠깐 누워서 기다릴게요.","오늘도 무사히 와 줘서 고마워요.","제 옆에서 한숨 돌려요.","졸려도 반가운 건 알아요, 멍."]},
    {id:'npc-cleaner',name:residentNames.cleaner,sprite:'npc-cleaner',hours:[[7,9,'1f'],[9,11,'2f'],[11,13,'3f'],[13,15,'4f'],[15,18,'5f']],places:{'1f':['resident_cleaner_1f'],'2f':['resident_cleaner_2f'],'3f':['resident_cleaner_3f'],'4f':['resident_cleaner_4f'],'5f':['resident_cleaner_5f']},lines:["먼지는 퇴근시켰습니다.","오늘도 바닥부터 차근차근.","커피 자국은 제가 맡을게요.","유리창 닦아 두니 햇살이 환하네.","바빠도 따뜻한 차 한 잔씩 해요.","회의실 의자도 반듯하게 맞춰 뒀어요.","탕비실 싱크대 반짝반짝해졌어요.","비 온 뒤엔 입구 매트부터 챙겨요.","파지함 비우면 마음까지 개운해요.","분리수거 잘해 줘서 늘 고마워요.","깨끗한 책상에서 좋은 생각 나지요."]},
    {id:'npc-gardener',name:residentNames.gardener,sprite:'npc-gardener',hours:[[8,18,'5f']],places:{'5f':['resident_gardener']},lines:["새싹은 결재 없이도 자라네요.","오늘 정원 회의는 맑음입니다.","물 주고 잠깐 바람 쐬는 중이에요.","허브 향이 좋으니 잠시 쉬어 가세요.","화분 흙을 갈아 주니 숨이 트이네요.","꽃망울도 자기 시간표대로 피더군요.","옥상 벤치에 내려앉은 낙엽 치웠어요.","햇살 좋은 날엔 잎사귀도 반짝입니다.","가지치기하듯 생각도 가끔 비워 봐요.","나무는 서두르지 않아도 그늘을 주죠.","비 예보가 있어 배수로를 살펴봤어요."]},
    {id:'npc-temp-a',name:residentNames.temp,sprite:'npc-temp-a',hours:[[9,13,'2f'],[13,18,'3f']],places:{'2f':['resident_temp_2f'],'3f':['resident_temp_a_3f']},lines:["복사기는 벌써 저를 알아봐요.","메모는 작아도 할 일은 확실히!","스테이플러 심 리필 완료했습니다!","라벨지 각 맞추는 데 진심인 편이에요.","회의 자료는 색깔 클립별로 묶었어요.","오늘 배운 단축키, 수첩에 적었어요!","우편물 분류는 가나다순으로 끝냈어요.","파쇄기 종이 걸림도 이제 혼자 풀어요.","비품 창고 재고 표, 새로 붙였습니다!","급한 심부름 있으면 바로 말씀하세요!"]},
    {id:'npc-temp-b',name:residentNames.temp,sprite:'npc-temp-b',hours:[[9,13,'3f'],[13,18,'2f']],places:{'2f':['resident_temp_2f'],'3f':['resident_temp_b_3f']},lines:["오늘의 첫 질문도 잘 부탁드려요.","회의실 위치는 이제 외웠어요.","내선 번호표는 모니터 옆에 붙였어요.","보드 마커는 잘 나오는 걸로 채웠어요!","방문객 명찰 줄 맞추기가 참 재밌네요.","사내 약어를 오늘 세 개나 배웠습니다!","할 일 목록 지울 때가 제일 뿌듯해요!","토너 교체도 매뉴얼 보고 해냈습니다!","인사성 밝다는 말씀에 힘이 불끈 나요!","회의록 초안, 오타 두 번 확인했어요!"]},
    {id:'npc-temp-c',name:residentNames.temp,sprite:'npc-temp-c',hours:[[9,18,'2f']],places:{'2f':['resident_temp_c_2f']},lines:["점심 메뉴 조사도 업무 맞죠?","작은 일부터 깔끔하게 해볼게요.","탕비실 원두 채우는 날이 제일 설레요.","엑셀 표 테두리 정리, 방금 끝냈어요!","간식 바구니 채우면 인기 만점이에요.","포스트잇 색상별로 우선순위 나눴어요!","영수증 풀칠은 이제 달인 수준이에요.","간식 주문 취합, 빠짐없이 적었습니다!","폴더 이름 정리하니 속이 다 시원해요.","퇴근 전 멀티탭 확인도 제가 챙길게요!"]},
    {id:'npc-clerk-day',name:'다솜',sprite:'npc-clerk-day',post:'store',postCut:1.0766,hours:[[7,19,'1f']],places:{'1f':['resident_post_store']},lines:["어서 오세요! HANI 24예요!","오늘 삼각김밥 새로 들어왔어요!","1+1 행사는 제가 제일 먼저 알아요.","회장님, 커피 우유 또 드실 거죠?","점심엔 도시락 코너가 제일 바빠요.","진열 각 맞추는 게 은근 재밌어요!","하루 대리님은 영수증을 꼭 챙기세요.","오늘 날씨엔 따뜻한 음료가 잘 나가요."]},
    {id:'npc-clerk-night',name:'나래',sprite:'npc-clerk-night',post:'store',postCut:1.0766,hours:[[19,24,'1f'],[0,7,'1f']],places:{'1f':['resident_post_store']},lines:["…어서 오세요.","컵라면 물은 제가 받아 드릴게요.","야근이면 이것도 가져가요. 서비스.","늦었네요. 따뜻한 거 데워 둘까요.","조용한 밤이 좋아요. 손님은 반갑고요.","유통기한 체크는 밤에 끝내 둬요.","…피곤해 보여요. 초콜릿 하나.","아침 교대 전까진 제가 있어요."]},
    {id:'npc-guide',name:'소담',sprite:'npc-guide',post:'reception',postCut:1.6,hours:[[9,18,'1f']],places:{'1f':['resident_post_reception']},lines:["안녕하세요, HANI 안내데스크입니다.","방문하신 분은 여기서 명찰 받아 가세요.","임원회의실은 엘리베이터로 4층이에요.","택배는 오른쪽 보관함에 넣어 두었어요.","일보 새 호가 게시판에 걸렸어요.","길을 잃으시면 언제든 불러 주세요.","유나 사원님이 인수인계를 꼼꼼히 해 줬어요.","오늘도 웃으며 맞이할게요."]},
    {id:'npc-desk-night',name:'하람',sprite:'npc-desk-night',post:'reception',postCut:1.6,hours:[[18,24,'1f'],[0,9,'1f']],places:{'1f':['resident_post_reception']},lines:["늦은 시간까지 수고 많으세요.","출입 기록은 제가 꼼꼼히 남겨 둘게요.","정문은 잠갔어요. 안심하고 일하세요.","택배는 아침까지 제가 맡아 둘게요.","새벽 순찰 한 바퀴, 이상 없어요.","졸리면 카페에 은하 씨가 있어요.","첫차 시간 알려 드릴까요?","아침에 소담 씨한테 잘 넘겨 줄게요."]},
    {id:'npc-barista-iseul',name:'이슬',sprite:'npc-barista-iseul',post:'cafe',postCut:2.6316,hours:[[7,19,'1f']],places:{'1f':['resident_post_cafe']},lines:["원두는 오늘 아침에 새로 볶았어요."]},
    {id:'npc-barista-eunha',name:'은하',sprite:'npc-barista-eunha',post:'cafe',postCut:2.6316,doze:true,hours:[[19,24,'1f'],[0,7,'1f']],places:{'1f':['resident_post_cafe']},lines:["조용한 밤엔 원두 향이 더 잘 느껴져요."]},
    {id:'npc-studio-yeonwoo',name:'연우',sprite:'npc-studio-yeonwoo',hours:[[12,21,'creative']],places:{'creative':['studio_camera','studio_4cut']},lines:["오늘 방송 조명 체크 끝났어요.","마이크 테스트, 한 번 해볼까요?","4컷 사진 구도도 맞춰 뒀어요.","긴장 풀고 편하게 이야기해요.","다음 촬영 순서도 챙겨 둘게요."]},
    {id:'npc-librarian-seoah',name:'서아',sprite:'npc-librarian-seoah',hours:[[13,23,'creative']],places:{'creative':['resident_library_shelf','resident_library_table']},lines:["조용히 책 읽을 자리 비워 뒀어요.","오늘 추천 책은 창가에 있어요.","잠깐 영화 보실 분, 환영해요.","읽던 책갈피는 제가 챙겨 뒀죠.","상영 시작 전엔 조명을 낮출게요."]},
    {id:'npc-curator',name:'학예사',sprite:'npc-curator',hours:[[9,19,'museum']],places:{'museum':['curator_desk','museum_easel_view','junction_gallery','junction_fame']},lines:["액자 각도가 1도쯤 기울었네.","유리 진열장 먼지부터 닦자.","오늘 날짜로 연표 정리 끝.","조용해서 기록 읽기 좋은 날.","이달의 퀸 액자 위치 확인.","새 마일스톤 자리가 비었네.","신문 합본 순서가 잘 맞나.","전시 불빛 밝기를 조금 낮추자."]},
    {id:'npc-trainer-danbi',name:'단비',sprite:'npc-trainer-danbi',hours:[[14,24,'creative']],places:{'creative':['fit_mat_a','fit_mat_b','junction_fitness','corridor_creative_bottom']},lines:["가벼운 스트레칭부터 시작해요!","물 한 모금 마시고 천천히 해요.","어깨 힘 빼고 숨 크게 쉬어요.","오늘 루틴도 무리하지 말아요.","운동 끝나면 매트 정리해 둘게요."]},
    {id:'npc-lounge-boram',name:'보람',sprite:'npc-lounge-boram',hours:[[13,22,'creative']],places:{'creative':['junction_kids_pet_lounge','lounge_kids_play_b']},lines:["여기 폭신한 쿠션 비어 있어요.","아이들도 동물들도 편히 쉬어요.","물그릇이랑 간식 채워 뒀어요.","장난감 정리 끝, 언제든 오세요.","잠깐 기대어 숨 돌려도 좋아요."]}
  ].map(p=>Object.freeze({...p,hours:Object.freeze(p.hours.map(Object.freeze)),places:Object.freeze(Object.fromEntries(Object.entries(p.places).map(([f,spots])=>[f,Object.freeze(spots)]))),lines:Object.freeze(p.lines)})));
  // Calendar-day companions are display-only residents; the existing 07:00 pet day is unchanged.
  const companionPeople=Object.freeze([
    {id:'companion-frog',name:'아기 개구리',pet:true,mascot:'전략기획실 마스코트',atlasRow:0,lines:['회장님, 폴짝 따라갈게요!','회장님 옆이 제 연못이에요.','회장님, 잠깐 쉬어요!']},
    {id:'companion-penguin',name:'꼬마 펭귄',pet:true,mascot:'개발실 마스코트',atlasRow:1,lines:['회장님, 순찰 완료예요!','회장님 일정은 제가 챙겨요!','회장님, 뒤뚱뒤뚱 갑니다!']},
    {id:'companion-otter',name:'아기 수달',pet:true,mascot:'기업솔루션 마스코트',atlasRow:2,lines:['회장님, 조개 선물이에요!','회장님 옆에서 냠냠해요.','회장님, 카페도 같이 가요!']},
    {id:'companion-chick',name:'병아리',pet:true,mascot:'라이프&엔터 마스코트',atlasRow:3,lines:['회장님, 삐약 출근했어요!','회장님 따라 통통통!','회장님, 제 날개도 쉬어요.']},
    {id:'companion-sikppang',name:'식빵',pet:true,mascot:'회장님 강아지',atlasRow:5,lines:['멍! 회장님 따라가요!','꼬리가 멈추질 않아요!','회장님 옆이 제일 좋아요.','산책 시간이에요? 멍!','킁킁… 간식 냄새가 나요.']},
    {id:'companion-fox',name:'아기 여우',pet:true,mascot:'재무실 마스코트',atlasRow:4,lines:['회장님, 꼬리로 인사해요!','회장님 곁은 포근하네요.','회장님, 살금살금 갈게요!']},
    {id:'kid-suhyeon',name:'수현',kid:true,atlasRow:0,lines:['…지금 말고.','가방? 그냥 들어 준 거야.','아빠, 얘 좀 떼 줘.','…거기 위험해.','옆에 있어 줄게. 책 읽으러 온 거지만.','이쪽이 조용해. 너도 와.','아빠, 물 여기 뒀어. 그냥 보이길래.','…아빠 기다린 건 아니야. 책이 덜 끝나서.','아빠, 난 한 걸음 뒤에 있을게.','수연아, 뛰지 마. 가방은 내가 들게.','하니 이모한테 인사는 하고 가야지.','보리야, 여기 조용히 앉아 있어도 돼.']},
    {id:'kid-suyeon',name:'수연',kid:true,atlasRow:1,lines:['아빠아아!','나 커서 아빠랑 결혼할 거야!','오빠는 맨날 아닌 척해!','아빠 손 꼭 잡고 갈래!','아빠랑 다니니까 제일 좋아!','아빠 여기여기! 나랑 같이 가!','아빠! 나 통통 뛰는 거 봐 봐!','저기까지 갔다가 꼭 돌아올게!','아빠 옆자리 찜! 내 자리야!','나 먼저 갈게! 아빠 오고 있지?','아빠! 오늘 학교에서 별 스티커 받았어!','아빠 보고 싶어서 발이 먼저 왔어!','아빠, 오늘도 내 옆자리 비워 뒀지?','하니 이모! 나 인사하러 왔어!','서윤 언니, 나도 축하 하트 줄게!','보리야! 아빠랑 같이 천천히 가자!']}
  ].map(p=>Object.freeze({...p,companion:true,sprite:p.id,lines:Object.freeze(p.lines)})));
  const kidsWeekdayGreetings=Object.freeze({
    'kid-suhyeon':Object.freeze(['…지나가다 들른 거야, 아빠.','아빠, 학교 끝났어. 잠깐만 있다 갈게.','…아빠, 책 읽을 데가 필요해서 온 거야.']),
    'kid-suyeon':Object.freeze(['아빠! 학교 끝나고 왔어!','아빠아! 오늘은 내가 깜짝 선물이야!','아빠! 하교하자마자 보고 싶어서 왔어!'])
  });
  const kidsSiblingLines=Object.freeze([
    Object.freeze(['…아빠 기다리는 동안만 같이 있어 줄게.','오빠, 아빠 보고 싶어서 온 거 다 알아!']),
    Object.freeze(['수연아, 아빠 일할 땐 천천히 걸어.','응! 아빠 손 잡고 살금살금 갈게!']),
    Object.freeze(['…네 가방은 내가 들게. 아빠한텐 비밀이야.','아빠! 오빠가 또 나 챙겨 줬어!'])
  ]);
  const companionReactions=Object.freeze([
    {id:'hani',line:'어머, 수연이 왔어?'},{id:'hani',line:'수현이는 오늘도 든든하네.'},
    {id:'naeun',line:'남매 간식은 제가 챙길게요.'},{id:'hina',line:'수연아, 오빠랑 천천히 와.'},{id:'hina',line:'수현아, 무슨 책 읽고 있니?'}
  ].map(Object.freeze));
  function companionAtlas(person){
    const kid=!!person.kid,poses=kid?['standing','sitting','walk-a','walk-b']:['sitting','standing','walk-a','walk-b','sleep'];
    const frames=['left','right'].flatMap((dir,row)=>poses.map((pose,col)=>({name:pose+'-'+dir,rect:[col*96,(person.atlasRow*2+row)*144,96,144],pivot:[48,135]})));
    if(kid)for(const [row,dir]of ['left','right'].entries())for(const [col,pose]of ['wave','seat-b','startled','cling'].entries())frames.push({name:pose+'-'+dir,rect:[col*96,(4+person.atlasRow*2+row)*144,96,144],pivot:[48,135]});
    return {id:person.id,officeCompanion:true,file:kid?'./assets/office-companions/kids-v2.webp':'./assets/office-companions/companions-v1.webp',scale:3,cell:[96,144],atlas:[kid?384:480,kid?1152:1728],frames};
  }
  // 12/3 회장님: mascots keep to their own department. Staff rooms stay closed to animals (residentSafe),
  // so each zone is the hall stretch right beside the team (art percent). 2F splits the hall by row:
  // finance above, 기업솔루션 (수아·채원 at the finance-row ends) in the middle, life & entertainment below.
  const companionHome=Object.freeze({
    'companion-frog':Object.freeze({floor:'4f',zone:Object.freeze([47,32,57,57])}),
    'companion-penguin':Object.freeze({floor:'3f',zone:Object.freeze([47,38,57,92])}),
    'companion-otter':Object.freeze({floor:'2f',zone:Object.freeze([47,45,57,68])}),
    'companion-chick':Object.freeze({floor:'2f',zone:Object.freeze([47,70,57,99])}),
    'companion-fox':Object.freeze({floor:'2f',zone:Object.freeze([47,18,57,44])}),
    'companion-sikppang':Object.freeze({floor:'4f',zone:Object.freeze([47,58,57,99])})
  });
  const companionStopCache=new Map();
  // Up to six furniture-safe stops spread across the zone (farthest-point order); computed once per mascot.
  function companionStops(id){
    if(companionStopCache.has(id))return companionStopCache.get(id);
    const home=companionHome[id],[x0,y0,x1,y1]=home.zone,grid=[];
    for(let y=y0+2;y<=y1-1;y+=1.5)for(let x=x0+2;x<=x1-2;x+=1.5){const v=[x,y];if(companionSafe(home.floor,v)&&residentSafe(home.floor,[500,330],v,true))grid.push(v)}
    const d=(a,b)=>Math.hypot((a[0]-b[0])*art.width/100,(a[1]-b[1])*art.height/100),mid=[(x0+x1)/2,(y0+y1)/2],picked=[];
    if(grid.length)picked.push(grid.slice().sort((a,b)=>d(a,mid)-d(b,mid))[0]);
    while(picked.length<6&&picked.length<grid.length){let best=null,score=-1;for(const v of grid){const m=Math.min(...picked.map(q=>d(v,q)));if(m>score){score=m;best=v}}if(score<60)break;picked.push(best)}
    const stops=Object.freeze(picked.map((v,i)=>Object.freeze({id:id+'-stop-'+i,floor:home.floor,x:500,y:330,visual:Object.freeze(v),pet:true})));
    if(art)companionStopCache.set(id,stops);return stops;
  }
  function companionSafe(floor,v,kid=false){
    const x=v[0]*art.width/100,y=v[1]*art.height/100,half=kid?34:38,height=kid?104:80,items=art.floors[floor];
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<half+12||x>art.width-half-12||y<height+60||y>art.height-12)return false;
    // Resident room-wide exclusions intentionally reserve the chairman room for staff.
    // His own companions use the actual desk/chair bounds, never the whole room box.
    const boxes=[...Object.values(items?.homeFurniture||{}).flatMap(item=>[item.seatBounds,item.deskBounds].filter(Boolean)),...(items?.freeDesks||[]).flatMap(item=>[item.seatBounds,item.deskBounds].filter(Boolean)),...(items?.furnitureBounds||[])];
    return !boxes.some(r=>x+half>=r[0]-8&&x-half<=r[2]+8&&y+6>=r[1]&&y-height<=r[3]+8);
  }
  // Approved hidden lines are embedded; no runtime JSON request or persistence.
  const kidsVisitLines=Object.freeze([
  {
    "staffId": "hani",
    "staffName": "하니",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "하니 이모! 아빠 옆에 앉아!"
      },
      {
        "speaker": "staff",
        "text": "오늘 작전 회의는 수연이가 대장 해!"
      },
      {
        "speaker": "suhyeon",
        "text": "…게임 전략부터 다시 짜요."
      },
      {
        "speaker": "staff",
        "text": "오케이, 간식 보급부터 완료하자!"
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "회장님, 오늘 꼬마 본부장님들 출근입니다!"
    },
    "actorId": "hani"
  },
  {
    "staffId": "naeun",
    "staffName": "나은",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "나은 이모, 나 양갈래 다시 묶어줘!"
      },
      {
        "speaker": "staff",
        "text": "그럼, 이리 와. 물도 한 모금 마시자."
      },
      {
        "speaker": "suhyeon",
        "text": "…이모 옆에 있으면 마음이 편해요."
      },
      {
        "speaker": "staff",
        "text": "수현이도 오늘 잠 잘 잤네, 기특해라."
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…나은 이모가 주는 미지근한 물이 제일 좋아요."
    },
    "actorId": "naeun"
  },
  {
    "staffId": "hina",
    "staffName": "히나",
    "lines": [
      {
        "speaker": "staff",
        "text": "자, 노래 부르면서 일본어 퀴즈 출발~!"
      },
      {
        "speaker": "suyeon",
        "text": "신난다! 내가 먼저 맞힐래!"
      },
      {
        "speaker": "suhyeon",
        "text": "…이거 결국 공부잖아요."
      },
      {
        "speaker": "staff",
        "text": "수현이 벌써 손 들었으면서~ 정답!"
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…다음 노래 율동은 딱 한 번만 따라 할게요."
    },
    "actorId": "hina"
  },
  {
    "staffId": "jieun",
    "staffName": "지은",
    "lines": [
      {
        "speaker": "staff",
        "text": "이번 주 용돈 예산이랑 이유는 적었나요?"
      },
      {
        "speaker": "suhyeon",
        "text": "네, 항목별로 정리해 왔어요."
      },
      {
        "speaker": "suyeon",
        "text": "으으… 나는 스티커 한 장만 샀어요!"
      },
      {
        "speaker": "staff",
        "text": "약속 지켰네, 수연이도 정말 잘했어요."
      }
    ],
    "rare": {
      "speaker": "suyeon",
      "text": "헤헤, 지은 이모한테 칭찬받았다! 아빠한테 말해야지!"
    },
    "actorId": "jieun"
  },
  {
    "staffId": "sua",
    "staffName": "수아",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "수아 이모는 진짜 거의 다 알아!"
      },
      {
        "speaker": "suhyeon",
        "text": "…장난감 태엽이 안 돌아가는데 봐주실래요?"
      },
      {
        "speaker": "staff",
        "text": "잠깐만 봐줄게. 자, 이제 부드럽게 돌지?"
      },
      {
        "speaker": "suyeon",
        "text": "우와! 역시 해결사 이모야!"
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "막히는 게 있으면 언제든 이모 책상으로 가져와."
    },
    "actorId": "sua"
  },
  {
    "staffId": "haru",
    "staffName": "하루",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "하루 이모! 반짝이 필통 열 개 살래!"
      },
      {
        "speaker": "staff",
        "text": "수연아, 오래 쓸 튼튼한 걸로 하나 골라볼까?"
      },
      {
        "speaker": "suhyeon",
        "text": "…내가 봐도 그게 훨씬 덜 고장 나겠어."
      },
      {
        "speaker": "suyeon",
        "text": "응! 그럼 이모가 골라준 걸로 할래!"
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "오래 아껴 쓰는 마음이 제일 멋진 보물이야."
    },
    "actorId": "haru"
  },
  {
    "staffId": "minji",
    "staffName": "민지",
    "lines": [
      {
        "speaker": "staff",
        "text": "오늘의 남매 출근 기록, 카메라 봅니다~!"
      },
      {
        "speaker": "suyeon",
        "text": "브이! 나 한 장 더 찍어줘, 민지 이모!"
      },
      {
        "speaker": "suhyeon",
        "text": "…지금 말고요. 저 찍지 마세요."
      },
      {
        "speaker": "staff",
        "text": "수현이 동생 챙기는 순간 이미 다 찍혔지~"
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…나중에 앨범에 작게만 넣어주세요."
    },
    "actorId": "minji"
  },
  {
    "staffId": "suyeon_staff",
    "staffName": "수연",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "큰 수연 이모! 우리 수연 콤비 출동하자!"
      },
      {
        "speaker": "staff",
        "text": "좋아! 복도 끝까지 자전거 타듯 달려볼까?!"
      },
      {
        "speaker": "suhyeon",
        "text": "…둘 다 뛰지 마요. 실내잖아요."
      },
      {
        "speaker": "staff",
        "text": "앗, 수현 반장님 브레이크에 급정거!"
      }
    ],
    "rare": {
      "speaker": "suyeon",
      "text": "이름이 같으니까 우리가 회사 최강 콤비야!"
    },
    "actorId": "sooyeon"
  },
  {
    "staffId": "yuna",
    "staffName": "유나",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "유나 언니! 그거 해봐, 제가요?!"
      },
      {
        "speaker": "staff",
        "text": "에엑, 제가요?! 애들까지 왜 그래요!"
      },
      {
        "speaker": "suhyeon",
        "text": "…언니, 오늘 발표도 잘할 수 있어요."
      },
      {
        "speaker": "suyeon",
        "text": "맞아! 우리가 유나 언니 일등 응원단이야!"
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "꼬마 응원단 덕분에 오늘 진짜 힘난다!"
    },
    "actorId": "yuna"
  },
  {
    "staffId": "mir",
    "staffName": "미르",
    "lines": [
      {
        "speaker": "staff",
        "text": "왜?"
      },
      {
        "speaker": "suyeon",
        "text": "그냥!"
      },
      {
        "speaker": "staff",
        "text": "이건 연결되네. 헤헤."
      },
      {
        "speaker": "suhyeon",
        "text": "…둘이 무슨 대화가 통하는 거야."
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "수연이랑 조금 더 볼게. 헤헤."
    },
    "actorId": "mir"
  },
  {
    "staffId": "seoyun",
    "staffName": "서윤",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "서윤 언니~♡ 나 왔어!"
      },
      {
        "speaker": "staff",
        "text": "수연이 왔어? 배포 멈추고 안아줄게 💜"
      },
      {
        "speaker": "suhyeon",
        "text": "…일하시는 데 방해하지 마, 수연아."
      },
      {
        "speaker": "staff",
        "text": "괜찮아요, 정리하면 휴식도 일정이에요!"
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "먼저 간식 범위부터 볼게요, 이리 와요 💜"
    },
    "actorId": "seoyun"
  },
  {
    "staffId": "gaeun",
    "staffName": "가은",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "가은 이모! 방금 그 피아노 소리 뭐야?"
      },
      {
        "speaker": "staff",
        "text": "수연이 발걸음으로 만든 새 멜로디야."
      },
      {
        "speaker": "suhyeon",
        "text": "…조용한 부분도 듣기 좋네요."
      },
      {
        "speaker": "staff",
        "text": "수현이 몫으로 차분한 화음도 넣었어."
      }
    ],
    "rare": {
      "speaker": "suyeon",
      "text": "우와, 우리 남매 주제가가 생겼다!"
    },
    "actorId": "gaeun"
  },
  {
    "staffId": "dohyun",
    "staffName": "도연",
    "lines": [
      {
        "speaker": "suhyeon",
        "text": "도연 언니, 미니카 바퀴가 자꾸 틀어져요."
      },
      {
        "speaker": "staff",
        "text": "재현했어요. 나사 2바퀴 조임, 통과요 ☕"
      },
      {
        "speaker": "suyeon",
        "text": "우와, 3초 만에 고쳤어!"
      },
      {
        "speaker": "staff",
        "text": "주행 테스트 완료. 안전 운행하세요."
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…말은 짧은데 제일 확실해요."
    },
    "actorId": "dohyun"
  },
  {
    "staffId": "serin",
    "staffName": "세린",
    "lines": [
      {
        "speaker": "staff",
        "text": "수연이 간식 취향 패턴 보여요!! ✨📊"
      },
      {
        "speaker": "suyeon",
        "text": "맞아! 나 딸기맛이랑 초코맛 다 좋아해!"
      },
      {
        "speaker": "staff",
        "text": "이거 간식 추천 자동화 각인데요?!"
      },
      {
        "speaker": "suhyeon",
        "text": "…그냥 골고루 먹게 해주세요."
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "남매 웃음 데이터, 오늘 최고치예요!! ✨"
    },
    "actorId": "serin"
  },
  {
    "staffId": "yuri",
    "staffName": "유리",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "유리 언니, 나 숙제 다 했어! 통과지?"
      },
      {
        "speaker": "staff",
        "text": "이름 칸 비었네요. 미검증은 PASS 아닙니다."
      },
      {
        "speaker": "suhyeon",
        "text": "…내가 아까 확인하라고 했잖아."
      },
      {
        "speaker": "staff",
        "text": "이름 기입 확인. 이제 깔끔합니다 ✅"
      }
    ],
    "rare": {
      "speaker": "suyeon",
      "text": "휴, 유리 언니한테 합격 도장 받았다!"
    },
    "actorId": "yuri"
  },
  {
    "staffId": "arin",
    "staffName": "아린",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "아린 언니, 내 스케치북 어때?"
      },
      {
        "speaker": "staff",
        "text": "너무 예쁜데요? 여백도 숨 쉬게 해봐요 ✨🎨"
      },
      {
        "speaker": "suhyeon",
        "text": "…구름 옆을 조금 비워두라는 뜻이지?"
      },
      {
        "speaker": "staff",
        "text": "맞아요! 구름 스티커 붙여보는 건 어때요?"
      }
    ],
    "rare": {
      "speaker": "suyeon",
      "text": "언니랑 그리니까 도화지가 살아 움직이는 것 같아!"
    },
    "actorId": "arin"
  },
  {
    "staffId": "chaewon",
    "staffName": "채원",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "아빠가 놀아주고 과자 주고 책도 읽어준댔어!"
      },
      {
        "speaker": "staff",
        "text": "정리하면 세 가지입니다. 놀이, 간식, 독서군요."
      },
      {
        "speaker": "suhyeon",
        "text": "…순서랑 완료 시간도 정해야 안 싸워요."
      },
      {
        "speaker": "staff",
        "text": "훌륭합니다. 회장님께 일정표로 전달하겠습니다."
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "꼬마 고객님들 요구사항, 명확히 접수됐습니다."
    },
    "actorId": "taeo"
  },
  {
    "staffId": "daon",
    "staffName": "다온",
    "lines": [
      {
        "speaker": "staff",
        "text": "혹시… 신발 끈이 풀리는 최악의 경우엔요… 😅"
      },
      {
        "speaker": "suhyeon",
        "text": "미리 두 번 묶어두면 안전해요."
      },
      {
        "speaker": "suyeon",
        "text": "다온 언니, 내 신발 끈도 확인해줘!"
      },
      {
        "speaker": "staff",
        "text": "네…! 양쪽 다 단단히 묶었으니 안심이에요 😅"
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…미리 걱정해 주셔서 오히려 든든해요."
    },
    "actorId": "daon"
  },
  {
    "staffId": "yunseul",
    "staffName": "윤슬",
    "lines": [
      {
        "speaker": "staff",
        "text": "이거 아세요? 동화책이랑 여기서 이어지네요! 📚"
      },
      {
        "speaker": "suhyeon",
        "text": "아, 그 별자리 이야기가 백과사전에 나오네요."
      },
      {
        "speaker": "suyeon",
        "text": "윤슬 언니, 나도 책갈피 꽂아줘!"
      },
      {
        "speaker": "staff",
        "text": "그럼요! 다음 장은 같이 펼쳐봐요 🔖"
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…언니가 골라준 책은 끝까지 읽게 돼요."
    },
    "actorId": "yoonseul"
  },
  {
    "staffId": "isle",
    "staffName": "이슬",
    "lines": [
      {
        "speaker": "staff",
        "text": "꼬마 손님들, 따뜻한 우유 거품 준비됐어요."
      },
      {
        "speaker": "suyeon",
        "text": "와아! 이슬 언니, 입술에 거품 수염 생겼어!"
      },
      {
        "speaker": "suhyeon",
        "text": "…휴지로 닦고 마셔, 수연아."
      },
      {
        "speaker": "staff",
        "text": "수현이 컵엔 코코아 가루도 살짝 올렸단다."
      }
    ],
    "rare": {
      "speaker": "suyeon",
      "text": "이슬 언니네 카페가 세상에서 제일 맛있어!"
    },
    "actorId": "iseul"
  },
  {
    "staffId": "eunha",
    "staffName": "은하",
    "lines": [
      {
        "speaker": "staff",
        "text": "짜잔, 우유 위에 개구리 라떼아트 그려봤어!"
      },
      {
        "speaker": "suyeon",
        "text": "우와, 아빠 닮은 개구리다! 은하 언니 최고!"
      },
      {
        "speaker": "suhyeon",
        "text": "…아까워서 어떻게 마셔요."
      },
      {
        "speaker": "staff",
        "text": "다 마시면 쿠키 접시에서 또 만날 수 있지~"
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…사진 한 장만 찍고 마실게요."
    },
    "actorId": "eunha"
  },
  {
    "staffId": "cheese",
    "staffName": "치즈",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "치즈야~ 이리 와, 나랑 놀자!"
      },
      {
        "speaker": "staff",
        "text": "야옹~ (식빵 자세로 꼬리만 살랑거린다)"
      },
      {
        "speaker": "suhyeon",
        "text": "…갑자기 다가가면 놀라. 손부터 내밀어 봐."
      },
      {
        "speaker": "staff",
        "text": "골골골… (수현이 손등에 머리를 비빈다)"
      }
    ],
    "rare": {
      "speaker": "suyeon",
      "text": "치즈가 내 무릎 위에서 하품했어!"
    },
    "actorId": "pet-cat"
  },
  {
    "staffId": "cream",
    "staffName": "크림",
    "lines": [
      {
        "speaker": "staff",
        "text": "멍… (조용히 다가와 수현이 발치에 앉는다)"
      },
      {
        "speaker": "suhyeon",
        "text": "…크림이 너도 조용한 데가 좋구나."
      },
      {
        "speaker": "suyeon",
        "text": "나도 조용히 쓰다듬어 줄래! 털이 솜사탕 같아!"
      },
      {
        "speaker": "staff",
        "text": "킁… (꼬리를 살랑, 눈을 반쯤 감는다)"
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…크림이 깨지 않게 책장 천천히 넘길게."
    },
    "actorId": "pet-dog"
  },
  {
    "staffId": "mochi",
    "staffName": "모찌",
    "lines": [
      {
        "speaker": "suyeon",
        "text": "모찌야! 볼살이 진짜 찹쌀떡 같아!"
      },
      {
        "speaker": "staff",
        "text": "(귀를 쫑긋, 코를 오물오물하며 다가온다)"
      },
      {
        "speaker": "suhyeon",
        "text": "…당근 달라고 애교 부리는 거잖아."
      },
      {
        "speaker": "suyeon",
        "text": "나랑 똑같네! 모찌도 애교 대장이야!"
      }
    ],
    "rare": {
      "speaker": "staff",
      "text": "(남매 사이로 쏙 파고들어 동그랗게 눕는다)"
    },
    "actorId": "pet-rabbit"
  },
  {
    "staffId": "bori",
    "staffName": "보리",
    "lines": [
      {
        "speaker": "staff",
        "text": "(쿨쿨 자다가 남매 발소리에 꼬리만 탁탁)"
      },
      {
        "speaker": "suyeon",
        "text": "보리야! 나 잡기 놀이 하자!"
      },
      {
        "speaker": "suhyeon",
        "text": "…보리야, 앉아. 기다려 먼저 해야지."
      },
      {
        "speaker": "staff",
        "text": "왕! (수현이 말에 늠름하게 앉아 앞발을 준다)"
      }
    ],
    "rare": {
      "speaker": "suhyeon",
      "text": "…착하지, 산책 갈 때 내가 줄 잡아줄게."
    },
    "actorId": "pet-bori"
  }
].map(p=>Object.freeze({...p,lines:Object.freeze(p.lines.map(Object.freeze)),rare:Object.freeze(p.rare)})));
  // A visit is part of the existing companion rhythm. Only this in-memory
  // controller remembers daily turns; the resident tick owns movement/speech.
  function createKidsVisits(){
    let day='',nextAt=0,active=null,counts=new Map(),patrolSeen=new Map(),facings=new Map();
    const position=p=>p.position||(p.seat&&[p.seat.x,p.seat.y]);
    const distance=(a,b)=>Math.hypot((a[0]-b[0])*art.width/100,(a[1]-b[1])*art.height/100);
    function reset(now){const today=koreaTime(now).toISOString().slice(0,10);if(today!==day){day=today;nextAt=now.getTime()+period()*1000;active=null;counts=new Map();patrolSeen=new Map();facings=new Map()}}
    function period(){return 30+residentSeed(day+'|kids-visit|'+[...counts.values()].reduce((a,b)=>a+b,0))%31}
    function peers(now,staff,states){
      const sister=states.find(p=>p.id==='kid-suyeon'),chair=staff?.floors?.flatMap(f=>f.people||[]).find(p=>p.id==='seongmin');
      if(!sister||!chair||chair.walking||chair.state==='ABSENT')return [];
      const hour=koreaTime(now).getUTCHours(),barista={id:hour>=19||hour<7?'eunha':'iseul',name:hour>=19||hour<7?'은하':'이슬',floor:'1f',position:[1536/art.width*100,706/art.height*100],barista:true};
      const people=[...(staff?.floors?.flatMap(f=>f.people||[])||[]),...states,barista];
      return kidsVisitLines.flatMap(pair=>{const peer=people.find(p=>p.id===pair.actorId&&p.floor===sister.floor&&!p.walking&&p.pose!=='sleep'&&p.state!=='ABSENT'&&position(p)?.every(Number.isFinite));return peer?[{pair,peer}]:[]});
    }
    function route(home,target,floor,occupied){
      const safe=v=>companionSafe(floor,v,true)&&!occupied.some(p=>{const at=position(p);return p.floor===floor&&at?.every(Number.isFinite)&&distance(v,at)<(p.id==='seongmin'?78:82)});
      const clear=(a,b)=>{const steps=Math.max(1,Math.ceil(distance(a,b)/12));for(let i=0;i<=steps;i++)if(!safe([a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps]))return false;return true};
      if(!safe(home)||!safe(target))return null;if(clear(home,target))return [home,target];
      // Find a furniture-safe route in the same visual coordinates as follow.
      // Grid edges are sampled too, so neither sibling cuts through a desk.
      const step=32,cols=Math.ceil(art.width/step),rows=Math.ceil(art.height/step),key=(x,y)=>y*cols+x,point=k=>[(k%cols+.5)*step/art.width*100,(Math.floor(k/cols)+.5)*step/art.height*100],previous=new Map(),queue=[];
      const hx=Math.floor(home[0]*art.width/100/step),hy=Math.floor(home[1]*art.height/100/step);
      for(let y=Math.max(0,hy-1);y<=Math.min(rows-1,hy+1);y++)for(let x=Math.max(0,hx-1);x<=Math.min(cols-1,hx+1);x++){const k=key(x,y);if(clear(home,point(k))){queue.push(k);previous.set(k,-1)}}
      for(let i=0;i<queue.length;i++){
        const k=queue[i],v=point(k),x=k%cols,y=Math.floor(k/cols);
        if(distance(v,target)<65&&clear(v,target)){const path=[target];let cursor=k;while(cursor!==-1){path.push(point(cursor));cursor=previous.get(cursor)}path.push(home);return path.reverse()}
        for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,n=key(xx,yy);if(xx<0||yy<0||xx>=cols||yy>=rows||previous.has(n)||!clear(v,point(n)))continue;previous.set(n,k);queue.push(n)}
      }return null;
    }
    function paths(peer,states,staff){
      const children=['kid-suyeon','kid-suhyeon'].map(id=>states.find(p=>p.id===id));if(children.some(p=>!p))return null;
      const occupied=[...(staff?.floors?.flatMap(f=>f.people||[])||[]),...states.filter(p=>!p.kid)],at=position(peer),paths=[];
      for(const [index,child]of children.entries()){
        let selected=null;
        const targets=[];for(const dx of [-100,100,-116,116,-180,180,0])for(const dy of [12,100,-70,160]){const v=[at[0]+dx/art.width*100,at[1]+dy/art.height*100];if(!index||distance(v,paths[0].at(-1))>=90)targets.push(v)}
        targets.sort((a,b)=>distance(child.position,a)-distance(child.position,b));
        for(const target of targets){selected=route(child.position,target,child.floor,occupied);if(selected)break}if(!selected)return null;paths.push(selected);
      }return paths;
    }
    function begin(now,staff,states,reduced,candidates,tapped=false){
      const chair=staff.floors.flatMap(f=>f.people||[]).find(p=>p.id==='seongmin'),patrol=chair?.patrol?day+'|'+chair.patrol.window+'|'+chair.floor:null,seen=patrolSeen.get(patrol)||new Set();
      if(!tapped)candidates.sort((a,b)=>{
        const rank=p=>p.pair.actorId==='seoyun'&&p.peer.floor==='3f'&&!counts.get('seoyun')?-1000:(patrol&&!seen.has(p.pair.actorId)?-100:0)+(counts.get(p.pair.actorId)||0)*10;
        return rank(a)-rank(b)||residentSeed(day+'|'+a.pair.actorId)-residentSeed(day+'|'+b.pair.actorId);
      });
      for(const {pair,peer}of candidates){
        const trails=paths(peer,states,staff);if(!trails)continue;
        const count=counts.get(pair.actorId)||0,rare=(residentSeed(day+'|'+pair.staffId)%10+count)%10===0;
        const lines=[...pair.lines,...(rare?[pair.rare]:[])].map(l=>({id:l.speaker==='staff'?pair.actorId:'kid-'+l.speaker,name:l.speaker==='staff'?pair.staffName:l.speaker==='suyeon'?'수연':'수현',text:l.text}));
        if(pair.actorId==='seoyun'&&count%2===1)lines.push(
          {id:'kid-suyeon',name:'수연',text:'서윤 언니~♡ 이제 M9이야? 축하해!'},
          {id:'kid-suhyeon',name:'수현',text:'…서윤 이모, 축하해요. 그냥 하는 말 아니에요.'}
        );
        const length=path=>path.slice(1).reduce((n,p,i)=>n+distance(p,path[i]),0),travel=Math.max(2,Math.min(reduced?6:4,Math.max(...trails.map(length))/(reduced?90:180)));
        active={key:day+'|kids-visit|'+pair.staffId+'|'+count,actorId:pair.actorId,staffId:pair.staffId,floor:peer.floor,started:now.getTime(),travel,lines,rare,paths:trails,patrol,index:-1,line:null};
        counts.set(pair.actorId,count+1);if(patrol){seen.add(pair.actorId);patrolSeen.set(patrol,seen)}nextAt=now.getTime()+period()*1000;return active;
      }nextAt=now.getTime()+1000;return null;
    }
    function sample(path,progress,prefix=false){
      const lengths=path.slice(1).map((p,i)=>distance(p,path[i])),total=lengths.reduce((a,b)=>a+b,0);let remaining=Math.max(0,Math.min(1,progress))*total;
      for(let i=0;i<lengths.length;i++){if(remaining<=lengths[i]){const t=lengths[i]?remaining/lengths[i]:1,point=[path[i][0]+(path[i+1][0]-path[i][0])*t,path[i][1]+(path[i+1][1]-path[i][1])*t];return prefix?[...path.slice(0,i+1),point]:point}remaining-=lengths[i]}return prefix?path:path.at(-1);
    }
    function segmentAt(path,progress){
      const lengths=path.slice(1).map((p,i)=>distance(p,path[i])),total=lengths.reduce((a,b)=>a+b,0);let remaining=Math.max(0,Math.min(1,progress))*total;
      for(let i=0;i<lengths.length;i++){if(remaining<=lengths[i]||i===lengths.length-1){const t=lengths[i]?Math.min(1,remaining/lengths[i]):1;return {point:[path[i][0]+(path[i+1][0]-path[i][0])*t,path[i][1]+(path[i+1][1]-path[i][1])*t],from:path[i],to:path[i+1]}}remaining-=lengths[i]}return {point:path.at(-1),from:path.at(-2)||path[0],to:path.at(-1)};
    }
    function cancel(now){if(active&&!active.cancelled){const elapsed=(now.getTime()-active.started)/1000;active.cancelled=true;active.returnAt=now.getTime();active.returnPaths=active.paths.map((p,i)=>sample(p,(elapsed-i*.4)/active.travel,true).slice().reverse());active.line=null}}
    function update(now,staff,states,reduced=false){
      reset(now);const kids=states.filter(p=>p.kid),chair=staff?.floors?.flatMap(f=>f.people||[]).find(p=>p.id==='seongmin');
      if(kids.length!==2||!chair){active=null;return null}
      if(active&&(active.floor!==chair.floor||chair.walking)){active=null;nextAt=now.getTime()+period()*1000}
      if(active&&!active.cancelled&&!peers(now,staff,states).some(p=>p.pair.actorId===active.actorId))cancel(now);
      if(!active&&now.getTime()>=nextAt)begin(now,staff,states,reduced,peers(now,staff,states));
      if(!active)return null;
      const elapsed=(now.getTime()-active.started)/1000,talkAt=active.travel+.4,talkEnd=talkAt+active.lines.length*2.2,returnAt=active.returnAt??active.started+talkEnd*1000;
      const returning=now.getTime()>=returnAt;
      if(returning&&(now.getTime()-returnAt)/1000>=active.travel){active=null;return null}
      active.index=active.cancelled?-1:Math.floor((elapsed-talkAt)/2.2);active.line=active.index>=0&&active.index<active.lines.length?active.lines[active.index]:null;
      active.positions=[];
      for(const [index,id]of ['kid-suyeon','kid-suhyeon'].entries()){
        const child=kids.find(p=>p.id===id),path=returning?(active.returnPaths?.[index]||active.paths[index].slice().reverse()):active.paths[index],progress=returning?(now.getTime()-returnAt)/1000/active.travel:(elapsed-index*.4)/active.travel;
        const seg=segmentAt(path,progress),segDx=(seg.to[0]-seg.from[0])*art.width/100;
        const jitter=(residentSeed('walk-phase|'+id)%100)/100,wave=(elapsed+jitter)*9;
        if(Math.abs(segDx)>=6)facings.set(id,segDx<0?'left':'right');
        child.position=seg.point;active.positions.push(child.position);child.walking=!reduced&&progress>=0&&progress<1;child.pose=child.walking?Math.floor((elapsed+jitter)*4)%2?'walk-a':'walk-b':'standing';child.facing=facings.get(id)||child.facing||'right';delete child.artPose;delete child.scene;delete child.reaction;
        child.activity={...child.activity,kind:'hidden-visit',partnerId:active.actorId};child.visit={key:active.key,actorId:active.actorId,phase:returning?'return':active.line?'talk':'approach'};
        if(reduced)delete child.motion;else child.motion={bob:child.walking?-Math.abs(Math.sin(wave))*(index===0?2.8:1.8):0,lean:child.walking?Math.sin(wave)*(index===0?1.6:1.1):0,spin:0};
      }return active;
    }
    function request(now,staff,states,id,reduced=false){
      reset(now);const child=states.find(p=>p.id===id);if(!child)return null;
      const candidates=peers(now,staff,states).filter(p=>distance(child.position,position(p.peer))<=420).sort((a,b)=>distance(child.position,position(a.peer))-distance(child.position,position(b.peer)));
      return candidates.length?begin(now,staff,states,reduced,candidates,true):null;
    }
    return {update,request,cancel,current:()=>active};
  }

  const companionPrevFacing=new Map();
  // Lounge outings share the existing lift-leg sampler. Kids/followers keep priority.
  // Weekend 09-19: two animals per 2h block (unchanged). 12/3 회장님: on weekday evenings (18-21) one
  // department mascot per hour drops by the 5F kids·pet lounge, and the weekday after-school visitor
  // slips off from the 4F to the play corner once (15 minutes between 18:40 and 20:20). Display only.
  // 12/4 회장님: on weekends each sibling sometimes plays in the lounge on their own (20 minutes,
  // once between 10:30 and 12:00, and on about two of three days again between 14:00 and 16:00).
  // 수연 uses play spot a and 수현 play spot b, so both can be there together.
  const kidWeekendTrips=(day,id)=>{const am=37800+residentSeed(day+'|kids-weekend-am|'+id)%5400;return residentSeed(day+'|kids-weekend-pm|'+id)%3?[am,50400+residentSeed(day+'|kids-weekend-pm-at|'+id)%7200]:[am]};
  const loungeMascots=Object.freeze(['companion-frog','companion-penguin','companion-otter','companion-chick','companion-fox']);
  function creativePetState(person,now,reduced,occupied,kidFrom=null){
    if(!scheduler||!floorRegistry.hasFloor('creative'))return null;
    const date=koreaTime(now),weekday=date.getUTCDay(),weekend=weekday===0||weekday===6,seconds=date.getUTCHours()*3600+date.getUTCMinutes()*60+date.getUTCSeconds()+date.getUTCMilliseconds()/1000;
    const day=date.toISOString().slice(0,10);let homeFloor,target,start,stay=1200;
    if(kidFrom){
      if(weekend){
        start=kidWeekendTrips(day,person.id).find(t=>seconds>=t&&seconds<t+1800);if(start==null)return null;
        homeFloor=kidFrom;target=person.id==='kid-suhyeon'?'lounge_kids_play_b':'lounge_kids_play_a';stay=1200;
      }else{homeFloor=kidFrom;target='lounge_kids_play_a';start=67200+residentSeed(day+'|kids-lounge')%6000;stay=900;}
    }else if(weekend){
      if(seconds<32400||seconds>=68400)return null;
      const ids=['pet-cat','pet-dog','pet-rabbit','pet-bori','companion-frog','companion-penguin','companion-otter','companion-chick','companion-fox'];
      const block=Math.floor((seconds-32400)/7200),pick=residentSeed(day+'|creative-pets|'+block)%ids.length;
      if(![ids[pick],ids[(pick+1)%ids.length]].includes(person.id))return null;
      const clock=residentClock(now),slotIndex=person.id===ids[pick]?0:1;
      homeFloor=person.companion?companionHome[person.id]?.floor:person.hours.find(([a,b])=>clock.seconds/3600>=a&&clock.seconds/3600<b)?.[2];
      target='pet_cushion_'+(slotIndex+1);start=32400+block*7200+slotIndex*4;
    }else{
      if(!person.companion||seconds<64800||seconds>=75600)return null;
      const block=Math.floor((seconds-64800)/3600);
      if(loungeMascots[residentSeed(day+'|weekday-lounge|'+block)%loungeMascots.length]!==person.id)return null;
      homeFloor=companionHome[person.id]?.floor;target='pet_cushion_3';start=64800+block*3600+600;
    }
    if(!homeFloor)return null;
    const home='elevator_'+homeFloor,seat=scheduler.slot(target,kidFrom?'stand':'sit');if(!seat)return null;
    let cursor=start;
    const legs=nodes=>nodes.slice(1).map((b,i)=>{const a=nodes[i],pa=visualPoint(a),pb=visualPoint(b),duration=a.floor!==b.floor?1.6:Math.hypot((pa[0]-pb[0])*art.width/100,(pa[1]-pb[1])*art.height/100)/180;const leg={from:a.id,to:b.id,start:cursor,end:cursor+duration};cursor=leg.end;return leg});
    const out=legs(route(home,target)),performStart=cursor;cursor+=stay;const performEnd=cursor,back=legs(route(target,home)),end=cursor;
    if(seconds<start||seconds>=end)return null;
    const event={start,end,performStart,performEnd},trip={id:person.id,home:{floor:homeFloor,anchorId:home},seat,out,back};
    const state=scheduler.stateAt(event,trip,seconds,reduced),position=state.position||[state.seat.x,state.seat.y];
    if(occupied.some(q=>{const at=q.position||[q.seat?.x,q.seat?.y];return q.floor===state.floor&&at.every(Number.isFinite)&&Math.hypot((at[0]-position[0])*art.width/100,(at[1]-position[1])*art.height/100)<96}))return null;
    return {id:person.id,name:person.name,sprite:person.sprite||person.id,pet:!kidFrom,companion:!!person.companion,kid:!!kidFrom,following:false,floor:state.floor,anchor:state.seat.anchor,position,point:[anchors.get(state.seat.anchor).x,anchors.get(state.seat.anchor).y],walking:state.walking,facing:'left',pose:state.walking?(Math.floor(seconds*4)%2?'walk-a':'walk-b'):kidFrom?'standing':state.seat.posture,creative:true,loungeArrive:now.getTime()+(performStart-seconds)*1000,loungeDay:day};
  }
  const companionHeld=new Map();function companionSnapshot(now=new Date(),staff=null,enabled=true,reduced=false,neighbors=[]){
    if(!enabled||!canon||!art)return [];
    const date=koreaTime(now),weekday=date.getUTCDay(),weekend=weekday===0||weekday===6,day=date.toISOString().slice(0,10),seconds=date.getUTCHours()*3600+date.getUTCMinutes()*60+date.getUTCSeconds()+date.getUTCMilliseconds()/1000;
    const people=[...(staff?.floors?.flatMap(f=>f.people||[])||[]),...neighbors],chair=people.find(p=>p.id==='seongmin'&&floors.some(f=>f.id===p.floor)&&p.state!=='ABSENT'),center=chair&&(chair.position||[chair.seat?.x,chair.seat?.y]),states=[],usedStops=new Set(neighbors.flatMap(p=>p.stroll?.stops||[]));
    // Calendar-date seed is independent of the resident 07:00 day and refreshes.
    // One weekday visitor replaces the one animal follower; siblings keep weekends.
    const surprise=!weekend&&seconds>=18*3600&&seconds<22*3600;
    const visitor=surprise?((residentSeed(day+'|kids-weekday-child')>>>8)%2?'kid-suyeon':'kid-suhyeon'):null;
    // 12/3 회장님: among the animals only 식빵 accompanies the chairman; department mascots stay with their teams.
    const follows=person=>person.id==='companion-sikppang'?!!staff?.manualChairman:person.kid?weekend||person.id===visitor:false;
    // Reserve the chairman's companions first, then place department pets safely.
    for(const person of companionPeople.filter(follows).concat(companionPeople.filter(p=>!follows(p)))){
      const follow=follows(person);
      if(person.kid&&(weekend||person.id===visitor)){const lounge=creativePetState(person,now,reduced,people.concat(states),'4f');if(lounge){if(!lounge.walking)lounge.scene={key:lounge.loungeDay+'|kids-lounge|'+person.id+'|'+Math.round(lounge.loungeArrive/60000),line:person.id==='kid-suyeon'?'보리야! 나랑 같이 놀자!':'…동물들 보러 온 거 아니야. 여기가 조용해서.',patrol:true,notBefore:lounge.loungeArrive+3000};states.push(lounge);continue}}
      if(person.kid&&!weekend&&person.id!==visitor||follow&&(!chair||!center?.every(Number.isFinite)))continue;
      const seed=residentSeed(day+'|'+person.id),rhythm=residentRhythm(person.id,day,seconds),free=(floor,v)=>!someOf2(people,states,p=>{const at=p.position||[p.seat?.x,p.seat?.y];return p.floor===floor&&at.every(Number.isFinite)&&(Math.hypot((v[0]-at[0])*art.width/100,(v[1]-at[1])*art.height/100)<(p.id==='seongmin'?80:p.resident||p.pet?96:person.kid?90:70)||p.id==='pet-bori'&&p.stroll?.stops?.some((id,i,ids)=>{const a=residentSpot(id),b=residentSpot(ids[(i+1)%ids.length]),x=(v[0]-a.visual[0])*art.width/100,y=(v[1]-a.visual[1])*art.height/100,dx=(b.visual[0]-a.visual[0])*art.width/100,dy=(b.visual[1]-a.visual[1])*art.height/100,t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-t*dx,y-t*dy)<108}))});
      let floor,position,point=[500,330],walking=false,facing='left',pose='standing',motion;
      if(follow){
        floor=chair.floor;facing=chair.facing==='left'?'left':'right';
        const behind=(facing==='left'?1:-1)*(person.id==='kid-suyeon'&&chair.walking?-1:1),distance=person.id==='kid-suhyeon'?148:98,candidates=[];
        // Shared furniture envelopes and distinct footprints, closest safe side first.
        for(const dx of [behind*distance,-behind*distance,behind*(distance+70),-behind*(distance+70),240,-240,0])for(const dy of [12,80,-60,140,220,-110]){
          const v=[center[0]+dx/art.width*100,center[1]+dy/art.height*100];
          if(companionSafe(floor,v,!!person.kid)&&free(floor,v))candidates.push(v);
        }
        candidates.sort((a,b)=>Math.hypot((a[0]-center[0])*art.width/100-behind*distance,(a[1]-center[1])*art.height/100-12)-Math.hypot((b[0]-center[0])*art.width/100-behind*distance,(b[1]-center[1])*art.height/100-12));
        position=candidates[0];
        // Narrow desk sides may need the nearest validated floor stop.
        if(!position)position=[...residentStops.values()].filter(a=>a.floor===floor&&residentSpot(a.id)&&free(floor,a.visual)).sort((a,b)=>Math.hypot(a.visual[0]-center[0],a.visual[1]-center[1])-Math.hypot(b.visual[0]-center[0],b.visual[1]-center[1]))[0]?.visual;
        if(!position)continue;
        const walkJitter=(residentSeed('walk-phase|'+person.id)%100)/100,walkWave=(seconds+walkJitter)*9;
        walking=!reduced&&!!chair.walking;pose=walking?(Math.floor((seconds+walkJitter)*4)%2?'walk-a':'walk-b'):chair.pose==='sitting'||chair.seat?.posture==='sitting'?'sitting':'standing';
        if(walking)motion={bob:-Math.abs(Math.sin(walkWave))*(person.id==='kid-suyeon'?2.8:person.id==='kid-suhyeon'?1.8:person.id==='companion-frog'||person.id==='companion-chick'?2.4:1.6),lean:Math.sin(walkWave)*(person.id==='kid-suyeon'?1.6:person.id==='kid-suhyeon'?1.1:1.2),spin:0};
      }else{
        // Weekend lounge visits stay (12/3 회장님: mascots may drop by the 5F kids·pet lounge).
        const visit=creativePetState({...person,companion:true},now,reduced,people.concat(states));if(visit){states.push(visit);continue}
        // Off-duty companions stay in their department, on the existing pet rhythm.
        floor=companionHome[person.id].floor;
        // Static order: a passer-by may block a stop for a moment but never reshuffles the sequence.
        // 12/3: each mascot rounds only its own team's open floor area (see companionHome).
        const stops=companionStops(person.id).filter(a=>residentSafe(floor,[a.x,a.y],a.visual));
        if(!stops.length)continue;
        const open=s=>!usedStops.has(s.id)&&free(floor,s.visual),index=reduced?seed%stops.length:(rhythm.beat+seed)%stops.length,a=stops[(index+stops.length-1)%stops.length],H=companionHeld.get(person.id),cont=!reduced&&!!H&&H.floor===floor&&H.day===day,same=cont&&H.beat===rhythm.beat,stuck=cont&&!same&&H.hold&&H.holds>=3;
        // Each beat starts where the pet actually is. A blocked stop or route means waiting in place for the beat; only 3+ blocked beats in a row re-seat once.
        const origin=same?H.origin:cont&&!stuck?{...a,id:H.id,visual:H.position,x:H.point[0],y:H.point[1]}:a;let b=stops[index],hold=same&&H.hold&&free(floor,H.position);
        if(!hold&&!open(b)){if(cont&&!stuck&&free(floor,H.position))hold=true;else{b=null;for(let k=1;k<stops.length&&!b;k++)if(open(stops[(index+k)%stops.length]))b=stops[(index+k)%stops.length];if(!b){if(cont)hold=true;else continue}}}
        if(hold){usedStops.add(H.id);position=H.position;point=H.point;pose='sitting'}
        else{usedStops.add(origin.id);usedStops.add(b.id);position=b.visual;point=[b.x,b.y];pose=rhythm.beat%3?'sitting':'standing';
          if(!reduced&&Math.hypot((origin.visual[0]-b.visual[0])*art.width/100,(origin.visual[1]-b.visual[1])*art.height/100)>.5){motion=petMotion(person.id,day,rhythm.beat,origin,b,rhythm.elapsed,v=>free(floor,v),1,companionPrevFacing.get(person.id)||null);if(motion){({position,point,walking,facing,pose}=motion);companionPrevFacing.set(person.id,facing);if(person.id==='companion-chick'&&walking)motion={...motion,bob:-Math.abs(Math.sin((seconds+(residentSeed('walk-phase|'+person.id)%100)/100)*9))*2.5}}else if(cont&&!stuck&&free(floor,H.position)){hold=true;usedStops.add(H.id);position=H.position;point=H.point;pose='sitting';walking=false;motion=undefined}}}
        companionHeld.set(person.id,{id:hold?H.id:b.id,floor,day,beat:rhythm.beat,hold:!!hold,holds:hold?(same?H.holds:(H?.holds||0)+1):0,origin,position,point});
      }
      const state={id:person.id,name:person.name,sprite:person.id,pet:!!person.pet,kid:!!person.kid,companion:true,following:follow,floor,anchor:follow?'companion-'+chair.id:person.id+'-'+floor,position,point,walking,facing,pose,...(motion?{motion}:{})};
      if(follow&&person.kid&&chair.patrol){
        const phase=chair.state==='RETURNING'?'return':chair.walking?'walk':floor;
        const line=person.id==='kid-suyeon'?(phase==='1f'?'아빠 나도 코코아!':phase==='5f'?'꽃이다!!':phase==='return'?'아빠 손 꼭 잡고 돌아가자!':'아빠 여기여기!'):(phase==='walk'?'…천천히 가.':'수연이 가방? 내가 들어 줄게.');
        state.scene={key:day+'|patrol|'+chair.patrol.window+'|'+person.id+'|'+phase,line,patrol:true,notBefore:chair.walking?0:now.getTime()+(chair.patrolArrival+(person.id==='kid-suyeon'?10:15)-seconds)*1000};
      }
      states.push(state);
    }
    // One or two present, idle staff greet arrivals through the existing bubble owner.
    if(chair?.patrol&&chair.state==='AT_PLACE'){
      const elapsed=seconds-chair.patrolArrival,index=Math.floor(elapsed/5);
      if(elapsed>=0&&elapsed<10){
        const peers=people.filter(p=>p.id!=='seongmin'&&!p.resident&&!p.pet&&!p.kid&&!p.visitor&&p.floor===chair.floor&&!p.walking&&!p.eventId&&!p.outingId).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,2),peer=peers[index],follower=states.find(p=>p.following);
        if(peer&&follower)follower.reaction={id:peer.id,line:weekend?(index?'수현이도 같이 왔구나!':'어머 수연이 왔어?'):'회장님 오셨어요!',key:day+'|patrol|'+chair.patrol.window+'|'+index};
      }
    }
    // Pure proximity window; the existing bubble owner deduplicates and displays staff reactions.
    if(weekend&&Math.floor(seconds)%180<5){
      const kids=states.filter(p=>p.kid);for(const row of companionReactions){const peer=people.find(p=>p.id===row.id&&!p.walking&&kids.some(k=>p.floor===k.floor&&Math.hypot(((p.position||[p.seat?.x,p.seat?.y])[0]-k.position[0])*art.width/100,((p.position||[p.seat?.x,p.seat?.y])[1]-k.position[1])*art.height/100)<380));if(peer){const kid=kids[0];kid.reaction={...row,key:day+'|'+Math.floor(seconds/180)};break}}
    }
    // Extend the resident rhythm on the same snapshot/tick, after pets have their
    // positions. The brother can see where his sister actually went this frame.
    for(const id of ['kid-suyeon','kid-suhyeon']){
      const child=states.find(p=>p.id===id);
      if(child&&!child.creative){
        companionActivity(child,chair,people,states,day,seconds,reduced,now);
        if(surprise)child.weekdayArrival={day,line:kidsWeekdayGreetings[child.id][(residentSeed(day+'|kids-weekday-greeting')>>>8)%3]};
      }
    }
    return states;
  }
  // Every third and second round of the six beats swaps in other small actions drawn with the same approved frames.
  const kidsExtraActions=Object.freeze({sister:[null,{2:'twirl',3:'draw',5:'hide'},{2:'dance',3:'count',5:'dance'}],brother:[null,{0:'lookout',3:'water',5:'guard'},{0:'hello',3:'lookout',5:'guard'}]});
  const kidsExtraLines=Object.freeze({twirl:'빙글빙글! 아빠, 나 잘 돌지?',draw:'아빠 그려 줄 거야! 조금만 기다려!',hide:'오빠 옆에 숨었지롱!',dance:'아빠! 나 춤추는 거 봐 줘!',count:'하나, 둘, 셋! 아빠 찾았다!',lookout:'…괜찮은지 둘러보는 거야.',water:'아빠, 물 여기 뒀어. 그냥 보이길래.',guard:'천천히 해. 옆에 있을게.',hello:'…인사는 하고 갈게.'});
  function companionActivity(child,chair,people,states,day,seconds,reduced,now){
    const sister=child.id==='kid-suyeon',rhythm=residentRhythm(child.id,day,seconds),kind=(rhythm.beat%6+6)%6,home=child.position.slice(),center=chair.position||[chair.seat?.x,chair.seat?.y],floor=child.floor;
    const at=p=>p.position||[p.seat?.x,p.seat?.y],distance=(a,b)=>Math.hypot((a[0]-b[0])*art.width/100,(a[1]-b[1])*art.height/100);
    const safe=v=>companionSafe(floor,v,true)&&!someOf2(people,states,p=>p.id!==child.id&&p.floor===floor&&at(p).every(Number.isFinite)&&distance(v,at(p))<(p.id==='seongmin'?80:p.id==='pet-bori'?96:86));
    const clear=(a,b)=>{const steps=Math.max(1,Math.ceil(distance(a,b)/12));for(let i=0;i<=steps;i++)if(!safe([a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps]))return false;return true};
    let route=[home],partner,line,action=sister?['orbit','explore','bounce','wave','visit','wave'][kind]:['book','check','beside','book','check','beside'][kind];
    const extra=!chair.walking&&!reduced&&kidsExtraActions[sister?'sister':'brother'][((Math.floor(rhythm.beat/6)%3)+3)%3]?.[kind];if(extra)action=extra;
    const offset=(x,y)=>[home[0]+x/art.width*100,home[1]+y/art.height*100];
    const excursion=target=>{if(target&&distance(home,target)>12&&clear(home,target)){route=[home,target,home];return true}return false};
    if(chair.walking){
      action=sister?'lead-look':'follow';
      if(sister){
        const ahead=(chair.facing==='left'?-1:1)*48;
        excursion(offset(ahead,0));
        // Keep following the chairman's live path; a brief glance uses idle,
        // then walk resumes. No travel or event handler is installed on him.
        if(rhythm.elapsed>rhythm.period*.72){child.facing=chair.facing==='left'?'right':'left';child.pose='standing';child.walking=false;}
      }
    }else if(extra){
      const near=(target,gap)=>{const d=target&&distance(home,target);return d>gap+12&&d<420&&clear(home,[target[0]+(home[0]-target[0])*gap/d,target[1]+(home[1]-target[1])*gap/d])?[target[0]+(home[0]-target[0])*gap/d,target[1]+(home[1]-target[1])*gap/d]:null};
      const other=states.find(p=>p.kid&&p.id!==child.id&&p.floor===floor);
      if(extra==='hide'||extra==='guard'){const target=other&&near(other.position,94);if(target)route=[home,target];else if(!other||distance(home,other.position)>130)action=sister?'dance':'lookout'}
      else if(extra==='water'){const target=near(center,96);if(target)route=[home,target,home];else if(distance(home,center)>150)action='lookout'}
    }else if(sister&&kind===0){
      const angle=Math.atan2((home[1]-center[1])*art.height,(home[0]-center[0])*art.width),rx=Math.max(100,Math.abs((home[0]-center[0])*art.width/100)),ry=Math.max(100,Math.abs((home[1]-center[1])*art.height/100)),circle=[home];
      for(let i=1;i<=16;i++){const t=angle+i*Math.PI/8;circle.push([center[0]+Math.cos(t)*rx/art.width*100,center[1]+Math.sin(t)*ry/art.height*100]);}circle.push(home);
      if(circle.every((v,i)=>!i||clear(circle[i-1],v)))route=circle;else action='bounce';
    }else if(sister&&kind===1){
      const stops=[...residentStops.values()].filter(p=>p.floor===floor&&/lounge|roof|front|quiet|garden/.test(p.id)&&distance(home,p.visual)<380).sort((a,b)=>distance(home,a.visual)-distance(home,b.visual));
      if(!stops.some(p=>excursion(p.visual))){action='explore';[offset(110,20),offset(-110,20),offset(-40,100),offset(-60,80),offset(0,30)].some(excursion);}
    }else if(sister&&kind===4){
      const peers=people.concat(states).filter(p=>p.id!==child.id&&p.id!=='seongmin'&&!p.kid&&p.floor===floor&&!p.walking&&at(p).every(Number.isFinite)&&distance(home,at(p))<420).sort((a,b)=>distance(home,at(a))-distance(home,at(b)));
      for(const peer of peers){const pos=at(peer),d=distance(home,pos),target=[pos[0]+(home[0]-pos[0])*110/Math.max(110,d),pos[1]+(home[1]-pos[1])*110/Math.max(110,d)];if(excursion(target)){partner=peer;break}}
      if(!partner)action='wave';
    }else if(!sister){
      const other=states.find(p=>p.id==='kid-suyeon');
      if(action==='check'&&other&&distance(home,other.position)>180){const d=distance(home,other.position);excursion([home[0]+(other.position[0]-home[0])*60/d,home[1]+(other.position[1]-home[1])*60/d]);line='…거기 위험해.';}
      else [offset(kind%2?50:-50,20),offset(0,45),offset(0,-45)].some(excursion);
    }
    // B poses reuse this clock and route owner. Approach an idle chairman only
    // through the same furniture/footprint checks; never attach to a moving one.
    let cling=false;
    if(sister&&!chair.walking&&kind===0){
      const side=home[0]<center[0]?-1:1,start=Math.atan2((home[1]-center[1])*art.height,(home[0]-center[0])*art.width),radius=Math.max(86,distance(home,center));
      for(const direction of [side,-side]){
        const target=[center[0]+direction*84/art.width*100,center[1]+12/art.height*100],end=Math.atan2(12,direction*84),delta=Math.atan2(Math.sin(end-start),Math.cos(end-start));
        if(clear(home,target)){route=[home,target];cling=true;break}
        const approach=[home,...Array.from({length:13},(_,i)=>{const angle=start+delta*i/12;return [center[0]+Math.cos(angle)*radius/art.width*100,center[1]+Math.sin(angle)*radius/art.height*100]}),target];
        if(approach.every((v,i)=>!i||clear(approach[i-1],v))){route=approach;cling=true;break}
      }
    }
    const duration=reduced?rhythm.period:Math.min(rhythm.period*.8,sister?6:9),progress=Math.min(1,rhythm.elapsed/duration),easedProgress=reduced?progress:petEase(progress),lengths=route.slice(1).map((v,i)=>distance(route[i],v)),length=lengths.reduce((a,b)=>a+b,0);
    let cursor=easedProgress*length,position=home,from=home,to=home;
    for(let i=0;i<lengths.length;i++){if(cursor<=lengths[i]||i===lengths.length-1){from=route[i];to=route[i+1];const t=lengths[i]?Math.min(1,cursor/lengths[i]):1;position=[from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t];break}cursor-=lengths[i];}
    if(safe(position))child.position=position;
    const moving=length>0&&progress<1&&!(chair.walking&&rhythm.elapsed>rhythm.period*.72),walkJitter=(residentSeed('walk-phase|'+child.id)%100)/100,walkWave=(seconds+walkJitter)*9,segDx=(to[0]-from[0])*art.width/100;
    if(moving){child.walking=!reduced;child.pose=reduced?'standing':Math.floor((seconds+walkJitter)*4)%2?'walk-a':'walk-b';if(Math.abs(segDx)>=6)child.facing=segDx<0?'left':'right';}
    if(!chair.walking&&!moving){child.walking=false;child.pose=['wave','draw'].includes(action)&&sister?'sitting':sister||['beside','lookout','water','guard','hello'].includes(action)?'standing':'sitting';
      const turnEvery={twirl:.45,dance:1.1,lookout:3.2}[action];if(turnEvery&&!reduced)child.facing=Math.floor(rhythm.elapsed/turnEvery)%2?'left':'right';}
    if(!reduced){
      if(sister)child.motion={bob:['bounce','twirl','dance'].includes(action)||moving?-Math.abs(Math.sin(walkWave))*2.8:0,lean:moving?Math.sin(walkWave)*1.6:action==='wave'||action==='dance'?Math.sin(walkWave*.7)*2.5:action==='draw'?Math.sin(walkWave*.3)*1.4:0,spin:0};
      else child.motion={bob:moving?-Math.abs(Math.sin(walkWave))*1.8:0,lean:moving?Math.sin(walkWave)*1.1:0,spin:0};
    }
    if(reduced)delete child.motion;
    child.activity={key:day+'|kids|'+child.id+'|'+rhythm.beat,kind:action,period:rhythm.period,elapsed:rhythm.elapsed,partnerId:partner?.id};
    // Preserve the logical walk/stop states; only the existing atlas selection
    // varies during rests. Reduced motion uses quiet seats, never a cling jump.
    if(!chair.walking&&!moving){
      if(reduced)child.artPose='seat-b';
      else if(cling){child.artPose='cling';child.facing=child.position[0]<center[0]?'right':'left';delete child.motion;}
      else if(extra&&action!=='bounce')child.artPose=action==='draw'?'seat-b':action==='count'?(rhythm.elapsed%2.4<1.2?'wave':undefined):action==='hide'?'cling':action==='hello'&&rhythm.elapsed<6?'wave':undefined;
      else if(sister)child.artPose=action==='wave'?(rhythm.beat%2?'wave':'seat-b'):action==='bounce'&&rhythm.elapsed>rhythm.period-2?'startled':undefined;
      else child.artPose=action==='book'?'seat-b':action==='check'&&rhythm.elapsed>rhythm.period-2?'startled':action==='beside'?'cling':undefined;
    }
    // Preserve patrol arrival greetings/cocoa/flowers first, then use the same
    // pending bubble slot and tap cooldown for the children's short activities.
    if(!chair.patrol||!chair.walking&&seconds-chair.patrolArrival>=25){
      const animal={'companion-penguin':'펭귄','companion-frog':'개구리','companion-otter':'수달','companion-chick':'병아리','companion-fox':'여우','pet-cat':'치즈','pet-dog':'크림','pet-rabbit':'모찌','pet-bori':'보리'}[partner?.id];
      line=line||(extra?kidsExtraLines[action]:'')||(animal?animal+(/[가-힣]/.test(animal)&&((animal.charCodeAt(animal.length-1)-44032)%28)?'이다!!':'다!!'):sister?['아빠! 나 통통 뛰는 거 봐 봐!','저기까지 갔다가 꼭 돌아올게!','아빠 옆자리 찜! 내 자리야!','아빠! 손 흔드는 거 보여?','나 왔어! 같이 놀자!','아빠 오고 있지?'][kind]:['이쪽이 조용해. 너도 와.','…거기 위험해.','옆에 있어 줄게. 책 읽으러 온 거지만.'][kind%3]);
      child.scene={key:child.activity.key,line,patrol:true,notBefore:now.getTime()-rhythm.elapsed*1000+1000};
      const sibling=states.find(p=>p.kid&&p.id!==child.id),turn=Math.floor(seconds/180),elapsed=seconds%180;
      if(sibling&&sibling.floor===floor&&!chair.walking&&distance(home,sibling.position)<300&&elapsed>=150&&elapsed<174){
        const exchange=kidsSiblingLines[residentSeed(day+'|siblings|'+turn)%kidsSiblingLines.length];
        child.scene={key:day+'|siblings|'+turn+'|'+child.id,line:exchange[sister?1:0],patrol:true,sibling:true,notBefore:now.getTime()+(150+(sister?4:1)-elapsed)*1000};
      }
    }
    if(partner&&!partner.pet&&!partner.resident&&!partner.companion&&!partner.visitor&&progress>.25)child.reaction={id:partner.id,line:'수연아, 반가워! 천천히 다녀와.',key:child.activity.key+'|hello'};
  }
  function residentSeed(value){let n=2166136261;for(const ch of value)n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0}
  // The pets' day starts at 07:00. 22:00..26:00 is one continuous 1F window.
  function residentClock(now){const time=koreaTime(now),seconds=time.getUTCHours()*3600+time.getUTCMinutes()*60+time.getUTCSeconds()+time.getUTCMilliseconds()/1000;return {day:new Date(time.getTime()-7*3600000).toISOString().slice(0,10),seconds:seconds+(seconds<7*3600?86400:0),hour:seconds/3600,sleeping:seconds>=2*3600&&seconds<7*3600,night:seconds>=22*3600||seconds<2*3600}}
  const residentNightSpots=Object.freeze({'pet-cat':['resident_cat_night_a','resident_cat_night_b'],'pet-dog':['resident_dog_night_a','resident_dog_night_b'],'pet-rabbit':['resident_rabbit_night_a','resident_rabbit_night_b'],'pet-bori':['resident_bori_night_a','resident_bori_night_b']});
  const residentVoice=Object.freeze({
    cat:Object.freeze(['쉬는 김에 옆에 있을게요.','따라온 건 아니에요.','모니터보다 여기가 좋네요.','관심은 없어요. 조금만 앉죠.','먼저 가세요. 전 좀 더요.']),
    dog:Object.freeze(['같이 쉬니까 더 좋아요!','옆자리 비었죠? 왔어요!','회장님, 같이 걸어요!','여기서 기다리고 있을게요!','오늘도 만나서 반가워요!']),
    bori:Object.freeze(['천천히 와요. 옆자리 비워 뒀어요.','쓰담 한 번이면 마음이 포근해요.','여기 누워서 함께 쉴까요, 멍.']),
    rabbit:Object.freeze(['히나 곁에서 조용히 쉴래요.','여기선 귀도 쉬어 가네요.','조용히 기다리고 있었어요.']),
    staff:Object.freeze({hani:'잠깐 함께 쉬고 다시 정리하죠.',taeo:'오늘 반가운 소식이 왔네!',yuri:'발밑 여유 공간 확인했어요.',naeun:'오늘 마음도 포근해지네요.',seoyun:'잠깐 쉬고 오류 다시 볼게.',dohyun:'이 조합, 꽤 좋은데요?',hina:'쉬는 시간도 점검 완료예요.',arin:'옆에 앉으니 분위기 좋다.',gaeun:'쉬는 시간, 일정에 남겨 둘게요.',yuna:'왔어? 여기는 늘 네 자리야.',minji:'간식 소식은 내가 알려 줄게!',jieun:'같이 쉬면 마음이 정돈돼요.',sua:'조용히 곁에 있어 줘서 고마워.',haru:'간식 예산도 확인해 볼게.',sooyeon:'같이 쉬니 하루가 든든하네요.',serin:'잠깐 충전하고 다시 시작하자.',mir:'동행 감지. 경계 유지할게요.',daon:'작은 발걸음도 반가운 변화죠.',yoonseul:'햇살처럼 살며시 왔네요.',seongmin:'크림, 잠깐 같이 쉬자.'})
  });
  // Stable, staggered pet cycles; NPC quarters and the 07:00 day stay unchanged.
  function residentRhythm(id,day,seconds){
    // Bori keeps short wakeful shuffles; fractional seconds avoid a fixed pose
    // when the existing renderer is sampled at whole-minute intervals.
    const seed=residentSeed('pet-rhythm|'+day+'|'+id),rabbit=id==='pet-rabbit',bori=id==='pet-bori',period=bori?26+seed%8+(1+seed%7)/10:id==='kid-suyeon'?6+seed%7:id==='kid-suhyeon'?20+seed%21:rabbit?25+seed%21:15+seed%16,phase=seed%period;
    const time=seconds+phase;return {period,beat:Math.floor(time/period),elapsed:time%period,rest:bori?10+seed%5:rabbit?3+seed%3:seed%3};
  }
  // One clock-derived outing every 30..45 minutes; no saved day or timer.
  function boriStroll(day,seconds){
    const seed=residentSeed('bori-stroll|'+day),period=(34+seed%8)*60,first=9*3600+seed%900,index=Math.floor((seconds-first)/period);
    // Move a boundary-crossing outing slightly earlier, keeping the same floor
    // and all actual departure intervals within 30..45 minutes.
    for(const beat of [index,index+1]){
      if(beat<0)continue;
      let start=first+beat*period;const duration=120+residentSeed(day+'|bori-stroll|'+beat)%121;
      for(const hour of [13,15,21])if(start<hour*3600&&start+duration>hour*3600)start=hour*3600-duration;
      if(start>=21*3600||seconds<start||seconds>=start+duration)continue;
      return {key:day+'|bori-stroll|'+beat,beat,start,duration,elapsed:seconds-start};
    }
    return null;
  }
  function boriStrollSample(person,day,stroll,spots,free){
    const home=residentSpot(spots[0]),other=residentSpot(spots[1]),extra=residentSpot(home.floor==='1f'?'resident_bori_stroll_lobby':'resident_bori_stroll_lounge');
    // A blocked optional stop shortens the route, never relaxes free()/safe().
    const stops=[home,other];if(extra&&free(extra.visual)&&residentPath(other.id,extra.id).length&&residentPath(extra.id,home.id).length)stops.push(extra);
    if(!stops.every(a=>free(a.visual)))return null;
    const route=[...stops,home],stage=(stroll.duration-8)/(route.length-1),legs=[];
    for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],sample=petMotion(person.id,day,stroll.beat+i,a,b,0,free);if(!sample||sample.duration>stage)return null;legs.push({a,b,sample})}
    const time=stroll.elapsed-4,index=Math.min(legs.length-1,Math.max(0,Math.floor(time/stage))),leg=legs[index],elapsed=Math.max(0,time-index*stage),sample=petMotion(person.id,day,stroll.beat+index+1,leg.a,leg.b,elapsed,free);
    if(!sample)return null;
    let {position,point,walking,facing,pose}=sample;
    if(time<0){position=home.visual;point=[home.x,home.y];walking=false;pose='standing'}
    if(stroll.elapsed>=stroll.duration-4){position=home.visual;point=[home.x,home.y];walking=false;pose='sleep'}
    const scene=stroll.beat%3===0&&index===0&&elapsed>=leg.sample.duration+8&&elapsed<leg.sample.duration+13?{key:stroll.key,line:person.lines[(stroll.beat+3)%person.lines.length],patrol:true,notBefore:0}:null;
    return {position,point,walking,facing,pose,scene,motion:sample,stroll:{...stroll,stops:stops.map(a=>a.id)},...(time<0?{life:{key:stroll.key,kind:'sit-stand'}}:{})};
  }
  const residentAffectionVoice=Object.freeze({
    cat:Object.freeze({hani:'후후, 확인 도장은 발로 받았네요.',yuri:'살짝만요. 발밑은 비워 뒀어요.',seoyun:'한 번 쓰다듬고 다시 볼게.',arin:'슬쩍 기대는 거, 다 봤어.',sua:'치즈, 조용히 와 줘서 고마워.',haru:'간식 말고 쓰담으로 정산할게.'}),
    dog:Object.freeze({seongmin:'크림, 하하. 한 번 더 쓰다듬자.',taeo:'하하, 오늘 인사는 아주 힘차네!',naeun:'크림 덕분에 마음이 환해져요.',dohyun:'이 환영 인사, 매일 받고 싶네요.',yuna:'왔어, 크림? 실컷 쓰담받고 가.',minji:'잠깐, 두 손 다 비워 줄게!',serin:'좋아, 충전은 쓰담 두 번이야.',sooyeon:'꼬리 인사 덕분에 힘이 나네요.'}),
    bori:Object.freeze({yuna:'보리, 천천히 기대도 돼.',sua:'포근한 로비 지킴이, 고마워.',taeo:'보리랑 쉬니 마음이 든든해.',naeun:'큰 온기가 곁에 와 줬네요.',seongmin:'보리, 편히 누워서 쉬자.'}),
    rabbit:Object.freeze({hina:'모찌, 편히 기대. 내가 지킬게.',gaeun:'조용한 쓰담 시간, 비워 둘게요.',jieun:'천천히 와도 돼. 기다릴게요.',mir:'작은 온기 확인. 곁을 지킬게요.',daon:'가만히 곁에 있어도 반갑죠.',yoonseul:'살며시 왔구나. 토닥여 줄게.'})
  });
  // Each pet owns its brief greeting window; stationary staff only.
  function residentAffection(now,states,staff){
    const clock=residentClock(now);if(clock.sleeping)return states;
    for(const pet of states.filter(p=>p.pet&&!p.stroll&&!p.walking&&!p.motion?.active&&p.pose!=='sleep')){
      const kind=pet.id==='pet-cat'?'cat':pet.id==='pet-dog'?'dog':pet.id==='pet-bori'?'bori':'rabbit',seed=residentSeed('pet-affection|'+clock.day+'|'+pet.id),period=kind==='cat'?100+seed%21:kind==='dog'?60+seed%21:80+seed%21,time=clock.seconds+seed%period,beat=Math.floor(time/period),elapsed=time%period,duration=kind==='cat'?3:kind==='dog'?6:7;
      if(elapsed<30||elapsed>=30+duration)continue;
      const peers=staff.filter(q=>q.floor===pet.floor&&!q.visitor&&!q.resident&&!q.walking&&residentVoice.staff[q.id]&&['rest','work'].includes(q.activity)&&(!q.state||q.state==='AT_HOME'||q.state==='AT_PLACE')).filter(q=>{const v=q.position||[q.seat?.x,q.seat?.y],d=Math.hypot((pet.position[0]-v[0])*art.width/100,(pet.position[1]-v[1])*art.height/100);return v.every(Number.isFinite)&&d>=100&&d<=320});
      peers.sort((a,b)=>(kind==='dog'?(a.id==='seongmin'?-1:b.id==='seongmin'?1:0):kind==='rabbit'?(a.id==='hina'?-1:b.id==='hina'?1:0):0)||residentSeed(seed+'|'+beat+'|'+a.id)-residentSeed(seed+'|'+beat+'|'+b.id));
      const peer=peers[0];if(!peer)continue;
      const name=peer.id==='seongmin'?'회장님':actionTable?.people.find(p=>p.id===peer.id)?.name||canon?.people.find(p=>p.id===peer.id)?.name.split('/')[0]||peer.id,petLine=kind==='bori'&&peer.id==='seoyun'&&beat%2?'…멍. (꼬리를 툭 한 번)':kind==='cat'?'딱 한 번만 기대는 거예요.':kind==='dog'?'좋아해요! 한 번 더요!':kind==='bori'?'큰 머리 살짝 기대도 될까요, 멍.':'조용히 곁에 앉아도 될까요.',staffLine=residentAffectionVoice[kind][peer.id]||residentVoice.staff[peer.id],v=peer.position||[peer.seat.x,peer.seat.y];
      if(kind==='rabbit')pet.pose='sitting';
      pet.affection={key:clock.day+'|'+pet.floor+'|'+beat+'|'+pet.id+'|'+peer.id,partnerId:peer.id,partnerName:name,petLine,staffLine,line:petLine+' · '+name+' · '+staffLine,kind,heart:kind==='dog'?'💕':'♥',lean:v[0]<pet.position[0]?-1:1,bubble:(seed+beat)%3===0};
    }
    return states;
  }
  // Pure clock samples on persistent sprites, consumed by the existing 100ms tick.
  function residentLife(now,states,reduced){
    const clock=residentClock(now);if(clock.sleeping||reduced)return states;
    for(const pet of states.filter(p=>p.pet&&!p.stroll&&!p.walking&&!p.motion?.active&&!p.affection&&(p.id!=='pet-bori'||p.pose!=='sleep'))){
      // A shared six-second beat with two-second pet offsets and per-pet jitter prevents a chorus.
      const seed=residentSeed('pet-life|'+clock.day+'|'+pet.id),slot=['pet-cat','pet-dog','pet-rabbit','pet-bori'].indexOf(pet.id),period=pet.id==='pet-bori'?12:6,time=clock.seconds+residentSeed('pet-life|'+clock.day)%period-slot*2+(seed%11)/10,beat=Math.floor(time/period),elapsed=time%period;
      pet.facing=(seed+beat)%2?'left':'right';
      if(elapsed>=1.2)continue;
      const kind=['hop','turn','sit-stand','wag'][(seed+beat)%4];
      pet.life={key:clock.day+'|'+pet.id+'|'+beat,kind};
      if(kind==='turn'&&elapsed<.35)pet.facing=pet.facing==='left'?'right':'left';
      if(kind==='sit-stand')pet.pose=pet.pose==='sitting'?'standing':'sitting';
    }
    return states;
  }
  // Pet-only, bounded route cache. Validate the entire curved body corridor once;
  // occupied floor is checked separately on each sample by the existing owner.
  const petRoutes=new Map();
  const petEase=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  function petFacing(a,b,fallback){const dx=(b.visual[0]-a.visual[0])*art.width/100;return Math.abs(dx)<12?fallback:dx<0?'left':'right'}
  function petRoute(a,b,seed){
    const key=[a.floor,a.x,a.y,...a.visual,b.x,b.y,...b.visual,seed%2].join('|');if(petRoutes.has(key))return petRoutes.get(key);
    const dx=(b.visual[0]-a.visual[0])*art.width/100,dy=(b.visual[1]-a.visual[1])*art.height/100,length=Math.hypot(dx,dy);
    let nodes=[];
    for(const bend of length>=24?[Math.min(12,length*.12)*(seed%2?1:-1),-Math.min(12,length*.12)*(seed%2?1:-1),0]:[0]){
      nodes=[];let safe=true,total=0;const steps=Math.max(1,Math.ceil((length+4*Math.abs(bend))*2));
      for(let i=0;i<=steps;i++){
        const t=i/steps,offset=4*t*(1-t)*bend,visual=[a.visual[0]+dx*t/art.width*100-(length?dy/length:0)*offset/art.width*100,a.visual[1]+dy*t/art.height*100+(length?dx/length:0)*offset/art.height*100],point=[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t];
        if(!residentSafe(a.floor,point,visual)){safe=false;break}
        const prior=nodes.at(-1);if(prior)total+=Math.hypot((visual[0]-prior.visual[0])*art.width/100,(visual[1]-prior.visual[1])*art.height/100);
        nodes.push({visual,point,distance:total});
      }
      if(safe)break;nodes=[];
    }
    const route={nodes,length:nodes.at(-1)?.distance||0};if(petRoutes.size>=256)petRoutes.delete(petRoutes.keys().next().value);petRoutes.set(key,route);return route;
  }
  function petMotion(id,day,beat,a,b,elapsed,free=()=>true,pace=1,prevFacing=null){
    const seed=residentSeed('pet-leg|'+day+'|'+id+'|'+beat),rabbit=id==='pet-rabbit',dog=id==='pet-dog',base=id==='pet-bori'?18:rabbit?18:dog?48:40,speed=base*pace*(.9+seed%21/100),route=petRoute(a,b,seed),fallback=prevFacing||(residentSeed('pet-facing|'+day+'|'+id)%2?'left':'right');
    if(!route.nodes.length||!route.nodes.every(n=>free(n.visual)))return null;
    const length=route.length,travel=length/speed,pause=length>=24&&seed%3===0?1+seed%201/100:0,split=.35+(seed%21)/100;
    // Mochi advances two 18px hops, then holds an ears-up rest before the next pair.
    const pairs=rabbit?Math.max(1,Math.ceil(length/36)):1,rest=rabbit?.8+seed%51/100:0,duration=travel+pause+(pairs-1)*rest;
    let time=Math.max(0,elapsed),distance=length,paused=false,progress=0,kind='',cursor=0;
    for(let pair=0;pair<pairs;pair++){
      const part=rabbit?Math.min(36,length-cursor):length,move=part/speed,hold=pair===0?pause:0,first=move*split;
      if(time<move+hold){
        if(hold&&time>=first&&time<first+hold){distance=cursor+part*split;paused=true;progress=(time-first)/hold;kind=dog&&seed%5===0?'spin':seed%2?'sniff':'look'}
        else if(hold){const after=time>=first+hold;distance=cursor+part*(after?split+(1-split)*petEase((time-first-hold)/(move-first)):split*petEase(time/first))}
        else distance=cursor+part*petEase(move?time/move:1);
        break;
      }
      time-=move+hold;cursor+=part;
      if(pair<pairs-1){if(time<rest){distance=cursor;paused=true;progress=time/rest;kind='ears';break}time-=rest}
    }
    const active=elapsed<duration,walking=active&&!paused&&length>.01;
    let lo=0,hi=route.nodes.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(route.nodes[mid].distance<distance)lo=mid+1;else hi=mid}
    const right=route.nodes[lo],left=route.nodes[Math.max(0,lo-1)],span=right.distance-left.distance,t=span?(distance-left.distance)/span:0;
    const position=left.visual.map((v,i)=>v+(right.visual[i]-v)*t),point=left.point.map((v,i)=>v+(right.point[i]-v)*t);
    // Keep the original collision/walkability guard at the actual interpolated point.
    if(!residentSafe(a.floor,point,position)||!free(position))return null;
    let facing=petFacing(a,b,fallback);if(paused&&kind==='look'&&length>=12&&progress>=.5)facing=facing==='left'?'right':'left';
    const stride=id==='pet-bori'?12:rabbit?18:dog?24:30,phase=distance/stride,frame=Math.floor(phase)%2?'b':'a',bob=walking?-Math.sin(Math.PI*(phase%1))*(rabbit?2.4:dog?1.8:id==='pet-bori'?1.5:id==='companion-frog'||id==='companion-chick'?2.4:1.2):0;
    const lean=paused?(kind==='sniff'?3*Math.sin(Math.PI*progress):id==='pet-cat'?2*Math.sin(progress*Math.PI*4):0):0,spin=paused&&kind==='spin'?360*petEase(progress):0;
    return {position,point,walking,facing,pose:walking?(rabbit?'hop-':'walk-')+frame:rabbit&&paused?'standing':'sitting',distance,duration,speed,pause,paused,kind,active,bob,lean,spin};
  }
  // Native-pixel visual exclusions, checked against each art-map background.
  // Include whole furniture groups, counters, cabinets, plants and partitions;
  // logical walkability alone cannot describe the painted furniture footprint.
  const residentFurniture=Object.freeze({
    '1f':[[0,0,445,290],[610,235,990,410],[1035,245,1245,420],[1140,0,1672,275],[1220,295,1520,520],[0,435,455,815],[650,485,1000,580],[1440,555,1672,815],[0,815,615,941],[1050,815,1672,941]],
    '2f':[[0,0,780,360],[0,400,780,635],[0,645,780,941],[930,0,1672,395],[980,385,1672,941],[0,0,1672,110]],
    '3f':[[0,0,805,360],[0,395,805,615],[0,615,805,941],[990,0,1672,941],[0,0,1672,260]],
    '4f':[[0,0,780,500],[0,500,760,941],[920,0,1672,445],[970,435,1672,941],[0,0,1672,200]],
    '5f':[[0,0,775,485],[0,455,745,941],[935,0,1672,485],[970,415,1672,941],[0,0,1672,200]]
  });
  // Resident-only stops never enter the shared staff anchor/edge maps. Logical
  // corridor points and visual floor points are both checked, including travel.
  const residentStops=new Map([
    ['resident_cat_lobby','1f',33,55,true],['resident_cat_front','1f',37,57,true],
    ['resident_dog_lobby','1f',63,55,true],['resident_dog_front','1f',67,57,true],
    ['resident_cleaner_1f','1f',32.9,68],['resident_dog_hall','2f',51,44,true],['resident_dog_hall_front','2f',51,46,true],
    ['resident_cleaner_2f','2f',51,72],['resident_temp_2f','2f',51,98],['resident_temp_c_2f','2f',51,30],
    ['resident_cleaner_3f','3f',52,52],['resident_temp_a_3f','3f',52,76],['resident_temp_b_3f','3f',52,94],
    ['resident_cleaner_4f','4f',51,66],['resident_cat_roof','5f',51,38,true],['resident_cat_roof_front','5f',51,44,true],
    ['resident_cleaner_5f','5f',51,70],['resident_gardener','5f',51,96],
    // Clear strip in the 1F south-central lobby; separate walking ranges for 22:00..02:00.
    ['resident_cat_night_a','1f',33,57,true],['resident_cat_night_b','1f',35,57,true],
    ['resident_dog_night_a','1f',63,57,true],['resident_dog_night_b','1f',65,57,true],
    ['resident_rabbit_quiet_a','3f',52,38.5,true],['resident_rabbit_quiet_b','3f',52,40.5,true],
    ['resident_rabbit_lounge_a','4f',51,66,true],['resident_rabbit_lounge_b','4f',51,70,true],
    ['resident_rabbit_lobby_a','1f',74,60,true],['resident_rabbit_lobby_b','1f',76,60,true],
    ['resident_rabbit_night_a','1f',74,62,true],['resident_rabbit_night_b','1f',75.5,62,true],
    ['resident_rabbit_sleep_spare','1f',74,64,true],
    // Clear right lobby aisle: beyond the lounge, left of the cafe and barista.
    ['resident_bori_lobby_a','1f',79.5,72,true],['resident_bori_lobby_b','1f',81,72,true],
    ['resident_bori_night_a','1f',79.5,72,true],['resident_bori_night_b','1f',81,72,true],
    ['resident_bori_lounge_a','2f',51,57,true],['resident_bori_lounge_b','2f',51,59,true],
    ['resident_bori_stroll_lobby','1f',79.5,81,true],['resident_bori_stroll_lounge','2f',51,71,true]
  ].map(([id,floor,vx,vy,pet],i)=>[id,Object.freeze({id,floor,x:/^resident_(rabbit|bori)_/.test(id)?500:100+i*40,y:330,visual:[vx,vy],pet:!!pet})]));for(const id of ['corridor_creative_top','corridor_creative_bottom','junction_studio','studio_camera','studio_4cut','junction_fitness','fit_mat_a','fit_mat_b','junction_kids_pet_lounge','lounge_kids_play_b']){const a=anchors.get(id),v=art?.anchors?.[id];if(a?.floor==='creative'&&v&&!residentStops.has(id))residentStops.set(id,Object.freeze({id,floor:'creative',x:a.x,y:a.y,visual:[v.x,v.y],pet:false}))}for(const id of ['curator_desk','museum_easel_view','junction_gallery','junction_fame']){const a=anchors.get(id),v=art?.anchors?.[id];if(a?.floor==='museum'&&v&&!residentStops.has(id))residentStops.set(id,Object.freeze({id,floor:'museum',x:a.x,y:a.y,visual:[v.x,v.y],pet:false}))}for(const [id,vx,vy] of [['resident_library_shelf',78.7,35.5],['resident_library_table',79.3,44.3]])residentStops.set(id,Object.freeze({id,floor:'creative',x:500,y:330,visual:[vx,vy],pet:false}));const residentPosts=new Map([['resident_post_store','1f',20,67.5],['resident_post_reception','1f',50.19,33.4],['resident_post_cafe','1f',92.823,79.4899]].map(([id,floor,vx,vy])=>[id,Object.freeze({id,floor,x:500,y:330,visual:[vx,vy],pet:false,post:true,art:'floor-1f-v2'})]));// 2.9.315 counter posts: fixed spots behind painted counters, only on the new 1F art; never in residentStops/routes.
  function residentBounds(id,pose){if(id.startsWith('companion-'))return [12,60,84,135];if(id.startsWith('kid-'))return ['wave','seat-b','startled','cling'].includes(pose)?[12,31,84,135]:[18,35,78,135];const pet=id.startsWith('pet-');if(id==='pet-bori')return [2,({sitting:52,standing:53,'walk-a':63,'walk-b':65,sleep:89})[pose]??52,94,135];if(id==='pet-rabbit')return [11,({sitting:61,standing:63,'hop-a':74,'hop-b':70,sleep:100})[pose]??61,85,135];const top=pet?(pose==='sleep'?102:({sitting: id==='pet-cat'?81:76,standing:id==='pet-cat'?83:75,'walk-a':id==='pet-cat'?87:82,'walk-b':id==='pet-cat'?90:83})[pose]):({standing:15,sitting:30,'walk-a':24,'walk-b':24})[pose];return [pet?13:9,top??15,pet?82:87,135]}
  const residentPaths=new Map();
  // Smooth walk 2 (12/4): residentSafe only reads this scene's frozen art, seat maps and obstacle tables,
  // so the same (floor, point, visual, pet) always gives the same answer. Remember answers in memory
  // (bounded, display-only, dropped if the floor registry is rebuilt); path sampling re-asked the same
  // points hundreds of times per 100ms tick on busy floors.
  // Same answer as a.concat(b).some(f), without building a new array for every sampled point.
  function someOf2(a,b,f){return a.some(f)||b.some(f)}
  const residentSafeMemo=new Map();let residentSafeRegistry=null;
  function residentSafe(floorId,point,visual,pet=true){
    if(!point||!visual)return false;
    if(residentSafeRegistry!==floorRegistry){residentSafeMemo.clear();residentSafeRegistry=floorRegistry}
    const key=floorId+'|'+point[0]+','+point[1]+'|'+visual[0]+','+visual[1]+(pet?'|p':'|s');
    let safe=residentSafeMemo.get(key);
    if(safe===undefined){safe=residentSafeCheck(floorId,point,visual,pet);if(residentSafeMemo.size>=20000)residentSafeMemo.clear();residentSafeMemo.set(key,safe)}
    return safe;
  }
  function residentSafeCheck(floorId,point,visual,pet){
    const floor=floorRegistry.get(floorId);if(!floor||!point||!visual)return false;
    if([...(floorObstacles[floorId]||[]),...(pet?petOnlyObstacles[floorId]||[]:[])].some(r=>visual[0]>=r[0]&&visual[0]<=r[2]&&visual[1]>=r[1]&&visual[1]<=r[3]))return false;// 2.9.321 painted furniture
    const inside=(p,r)=>p[0]>=r.x&&p[0]<=r.x+r.w&&p[1]>=r.y&&p[1]<=r.y+r.h;
    if(!floor.walkable.some(r=>inside(point,r))||floor.noWalk.some(r=>inside(point,r)))return false;
    const px=[visual[0]*(art?.width||1672)/100,visual[1]*(art?.height||941)/100];
    // Reserve the visible body at a 360px map (40px minimum cell), plus room
    // for idle motion. Pets keep their smaller, pose-independent envelope.
    const half=pet?46:56,height=pet?88:164,items=art?.floors[floorId];
    const boxes=[...(residentFurniture[floorId]||[]),...(items?.furnitureBounds||[]),...Object.values(items?.homeFurniture||{}).flatMap(item=>[item.seatBounds,item.deskBounds].filter(Boolean)),...(items?.freeDesks||[]).flatMap(item=>[item.seatBounds,item.deskBounds].filter(Boolean))];
    if(boxes.some(r=>px[0]+half>=r[0]-8&&px[0]-half<=r[2]+8&&px[1]+8>=r[1]&&px[1]-height<=r[3]+8))return false;
    return !(seatMaps[floorId]||[]).some(s=>(s.posture==='sitting'||s.owner)&&Math.hypot((visual[0]-s.x)*(art?.width||1672)/100,(visual[1]-s.y)*(art?.height||941)/100)<24);
  }
  function residentSpot(id){const post=residentPosts.get(id);if(post)return String(art?.floors?.[post.floor]?.background||'').includes(post.art)?post:null;const a=residentStops.get(id);return a&&residentSafe(a.floor,[a.x,a.y],a.visual,a.pet)?a:null}
  function residentPath(from,to){
    const key=from+'|'+to;if(residentPaths.has(key))return residentPaths.get(key);
    const a=residentSpot(from),b=residentSpot(to);let safe=!!a&&!!b&&a.floor===b.floor;
    if(safe){
      const va=a.visual,vb=b.visual,steps=Math.max(1,Math.ceil(Math.max(Math.hypot(a.x-b.x,a.y-b.y),Math.hypot((va[0]-vb[0])*art.width/100,(va[1]-vb[1])*art.height/100))));
      // At most one native pixel / logical unit per sample; the 8px safety
      // border also prevents a thin furniture corner slipping between samples.
      for(let k=0;k<=steps;k++){const t=k/steps;if(!residentSafe(a.floor,[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t],[va[0]+(vb[0]-va[0])*t,va[1]+(vb[1]-va[1])*t],a.pet&&b.pet)){safe=false;break}}
    }
    const path=safe?(from===to?[a]:[a,b]):[];
    residentPaths.set(key,path);return path;
  }
  const residentVisits=new Map();
  function residentVisit(person,floor,staff,seed,beat,free,motionBeat){
    const chairman=person.id==='pet-dog'&&staff.find(p=>p.id==='seongmin'&&p.floor===floor&&(p.walking||p.pose==='sitting'||p.seat?.posture==='sitting'));
    const peers=chairman?[chairman]:staff.filter(p=>p.floor===floor&&!p.visitor&&p.id!=='seongmin'&&residentVoice.staff[p.id]&&p.activity==='rest'&&!p.walking&&(!p.state||p.state==='AT_HOME'||p.state==='AT_PLACE'));
    peers.sort((a,b)=>(person.id==='pet-rabbit'?(a.id==='hina'?-1:b.id==='hina'?1:0):0)||residentSeed(seed+'|'+beat+'|'+a.id)-residentSeed(seed+'|'+beat+'|'+b.id));
    for(const peer of peers){
      const center=peer.position||[peer.seat?.x,peer.seat?.y];if(!center.every(Number.isFinite))continue;
      const monitor=person.id==='pet-cat'&&beat%3===0&&monitorScreens[peer.seat?.anchor]&&art.floors[floor]?.homeFurniture?.[peer.seat.anchor];
      const key=[person.id,floor,peer.id,center.join(','),!!monitor].join('|');let choices=residentVisits.get(key);
      if(!choices){
        choices=[];
        // Only clear floor beside the actor: no shared anchors, seats or desk surfaces.
        const columns=new Set([-280,-220,-160,-100,0,100,160,220,280,...[...residentStops.values()].filter(a=>!a.id.startsWith('resident_bori_')&&a.floor===floor&&(person.id==='pet-rabbit'||!a.id.startsWith('resident_rabbit_'))).map(a=>(a.visual[0]-center[0])*art.width/100)]);
        for(const dx of columns)for(const dy of [0,100,-100,180,-180,260,-260]){
          if(Math.hypot(dx,dy)<100||Math.hypot(dx,dy)>320)continue;
          const visual=[center[0]+dx/art.width*100,center[1]+dy/art.height*100],point=[500,330];
          if(!residentSafe(floor,point,visual))continue;
          if(monitor){const box=monitor.deskBounds,px=visual[0]*art.width/100,py=visual[1]*art.height/100;if(Math.hypot(px-Math.max(box[0],Math.min(box[2],px)),py-Math.max(box[1],Math.min(box[3],py)))>180)continue}
          choices.push({id:'resident-visit-'+peer.id+'-'+dx+'-'+dy,floor,x:point[0],y:point[1],visual,pet:true});
        }
        choices.sort((a,b)=>Math.hypot((a.visual[0]-center[0])*art.width/100,(a.visual[1]-center[1])*art.height/100)-Math.hypot((b.visual[0]-center[0])*art.width/100,(b.visual[1]-center[1])*art.height/100));
        if(residentVisits.size>=64)residentVisits.delete(residentVisits.keys().next().value);residentVisits.set(key,choices);
      }
      const available=choices.filter(a=>free(a.visual)),first=available[0];if(!first)continue;
      const second=available.find(a=>a!==first&&residentVisitPath(first,a,free).length),stops=second?[first,second]:[first],index=motionBeat%stops.length,anchor=stops[index],previous=stops[(index+stops.length-1)%stops.length];
      const name=peer.id==='seongmin'?'회장님':actionTable?.people.find(p=>p.id===peer.id)?.name||canon?.people.find(p=>p.id===peer.id)?.name.split('/')[0]||peer.id,bank=person.id==='pet-bori'?residentVoice.bori:person.id==='pet-cat'?residentVoice.cat:person.id==='pet-rabbit'?residentVoice.rabbit:residentVoice.dog;
      const petLine=monitor?residentVoice.cat[2]:bank[(seed+beat)%bank.length],staffLine=person.id==='pet-rabbit'&&peer.id==='hina'?'모찌, 편히 쉬어. 내가 지킬게.':residentVoice.staff[peer.id];
      return {anchor,previous,scene:{key:seed+'|'+beat+'|'+peer.id,partnerId:peer.id,partnerName:name,kind:chairman?'chairman':monitor?'monitor':'rest',petLine,staffLine,line:petLine+' · '+name+' · '+staffLine}};
    }
    return null;
  }
  function residentVisitPath(a,b,free){
    if(!a||a.floor!==b.floor)return [];
    const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(b.x-a.x,b.y-a.y),Math.hypot((b.visual[0]-a.visual[0])*art.width/100,(b.visual[1]-a.visual[1])*art.height/100))));
    for(let i=0;i<=steps;i++){const t=i/steps,point=[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t],visual=[a.visual[0]+(b.visual[0]-a.visual[0])*t,a.visual[1]+(b.visual[1]-a.visual[1])*t];if(!residentSafe(a.floor,point,visual)||!free(visual))return []}
    return [a,b];
  }
  // In-memory, display-only quarter-hour scene; no scheduler or saved state.
  let residentTrioHold=null;
  const residentTrioLines=Object.freeze([{id:'pet-dog',line:'같이 놀자!!'},{id:'pet-cat',line:'싫어요.'},{id:'pet-rabbit',line:'……조용히 놀면요.'},{id:'pet-bori',line:'천천히 놀아요. 난 여기 있을게요, 멍.'}].map(Object.freeze));
  function residentTrioKey(now){const c=residentClock(now);return c.day+'|'+Math.floor(c.seconds/900)}
  function residentTrio(now,states,staff){
    const available=residentTrioLines.filter(p=>states.some(s=>s.id===p.id&&s.pose!=='sleep')),offset=available.length>3?Math.floor(residentClock(now).seconds/900)%available.length:0;
    const lines=[...available.slice(offset),...available.slice(0,offset)].slice(0,3),pets=lines.map(p=>states.find(s=>s.id===p.id));
    if(pets.length!==3||pets.some(p=>p.floor!==pets[0].floor))return null;
    const floor=pets[0].floor,key=residentTrioKey(now),occupied=staff?.floors?.flatMap(f=>f.people||[])||[];
    // All three share 1F in the evening/night; these stops keep full body clearance.
    const spots=lines.map(p=>residentSpot(residentNightSpots[p.id][0]));
    if(spots.some(a=>!a||a.floor!==floor||occupied.some(p=>{const v=p.position||(p.seat&&[p.seat.x,p.seat.y]);return p.floor===floor&&v&&Math.hypot((a.visual[0]-v[0])*art.width/100,(a.visual[1]-v[1])*art.height/100)<100})))return null;
    if(!residentTrioHold||residentTrioHold.key!==key)residentTrioHold={key,floor,until:Number(now)+12000,spots:Object.fromEntries(lines.map((p,i)=>[p.id,spots[i]]))};
    return {key,lines};
  }
  // Select exactly three nearby awake pets; a fourth resident never silences the trio.
  function residentTrioChat(states){
    const awake=residentTrioLines.filter(p=>states.some(s=>s.id===p.id&&!s.walking&&s.pose!=='sleep'&&!s.affection));
    for(let a=0;a<awake.length;a++)for(let b=a+1;b<awake.length;b++)for(let c=b+1;c<awake.length;c++){
      const lines=[awake[a],awake[b],awake[c]],pets=lines.map(p=>states.find(s=>s.id===p.id));
      if(pets.every(p=>pets.every(q=>p.floor===q.floor&&Math.hypot((p.position[0]-q.position[0])*art.width/100,(p.position[1]-q.position[1])*art.height/100)<280)))return lines;
    }
    return null;
  }
  const petPrev=new Map();
  // Grid detour for companions: 24 art-px cells, 8-neighbour A*, start/goal cells always allowed. Cached; no storage.
  const companionCells=new Map(),companionPaths=new Map();
  function companionPath(floor,from,to,kid=false){
    const w=art?.width||1672,h=art?.height||941,C=24,cols=Math.ceil(w/C),rows=Math.ceil(h/C),cell=v=>[Math.min(cols-1,Math.max(0,Math.floor(v[0]*w/100/C))),Math.min(rows-1,Math.max(0,Math.floor(v[1]*h/100/C)))];
    const [sx,sy]=cell(from),[gx,gy]=cell(to),key=floor+'|'+(kid?1:0)+'|'+sx+','+sy+'|'+gx+','+gy;if(companionPaths.has(key))return companionPaths.get(key);
    const center=(x,y)=>[(x+.5)*C/w*100,(y+.5)*C/h*100],ok=(x,y)=>{if(x===gx&&y===gy||x===sx&&y===sy)return true;const k=floor+'|'+(kid?1:0)+'|'+x+','+y;if(!companionCells.has(k))companionCells.set(k,companionSafe(floor,center(x,y),kid));return companionCells.get(k)};
    const id=(x,y)=>y*cols+x,g=new Map([[id(sx,sy),0]]),came=new Map(),open=[[Math.hypot(gx-sx,gy-sy),sx,sy]],done=new Set();let found=sx===gx&&sy===gy,guard=0;
    while(!found&&open.length&&guard++<6000){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const [,x,y]=open.splice(bi,1)[0],here=id(x,y);if(done.has(here))continue;done.add(here);if(x===gx&&y===gy){found=true;break}
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=cols||ny>=rows||!ok(nx,ny)||dx&&dy&&(!ok(x+dx,y)||!ok(x,y+dy)))continue;const ng=g.get(here)+(dx&&dy?1.414:1),there=id(nx,ny);if(ng<(g.get(there)??Infinity)){g.set(there,ng);came.set(there,here);open.push([ng+Math.hypot(gx-nx,gy-ny),nx,ny])}}}
    let route=null;if(found){route=[];for(let c=id(gx,gy);c!==id(sx,sy);c=came.get(c))route.push(center(c%cols,Math.floor(c/cols)));route.reverse();if(route.length)route[route.length-1]=to;else route=[to]}
    if(companionPaths.size>=256)companionPaths.delete(companionPaths.keys().next().value);companionPaths.set(key,route);return route;
  }
  function slewCompanion(floor,from,to,dt,kid=false){
    const w=art?.width||1672,h=art?.height||941,dx=(to[0]-from[0])*w/100,dy=(to[1]-from[1])*h/100,dist=Math.hypot(dx,dy);
    if(dist<=.5)return {position:to,moved:false,dx:0};if(dt<=0)return {position:from,moved:false,dx:0};
    const step=Math.min(dist,240*dt);
    if(step>=dist-.5)return {position:to,moved:false,dx};
    const ratio=step/dist,cand=[from[0]+(to[0]-from[0])*ratio,from[1]+(to[1]-from[1])*ratio];
    if(companionSafe(floor,cand,kid))return {position:cand,moved:true,dx:dx*ratio};
    const altX=[cand[0],from[1]],altY=[from[0],cand[1]];
    if(Math.abs(dx)>=Math.abs(dy)&&companionSafe(floor,altX,kid))return {position:altX,moved:true,dx:dx*ratio};
    if(companionSafe(floor,altY,kid))return {position:altY,moved:true,dx:0};
    if(companionSafe(floor,altX,kid))return {position:altX,moved:true,dx:dx*ratio};
    const route=companionPath(floor,from,to,kid);
    if(route){let rest=step,cur=from;for(const p of route){const d=Math.hypot((p[0]-cur[0])*w/100,(p[1]-cur[1])*h/100);if(d>=rest&&d>0){const r=rest/d,pos=[cur[0]+(p[0]-cur[0])*r,cur[1]+(p[1]-cur[1])*r];return {position:pos,moved:true,dx:(pos[0]-from[0])*w/100}}rest-=d;cur=p}return {position:cur,moved:true,dx:(cur[0]-from[0])*w/100}}
    return {position:from,moved:false,dx:0,blocked:true};
  }
  const shiftHandoverPairs=Object.freeze([
    {post:'store',postId:'resident_post_store',waitId:'post_shift_wait_store',wait:Object.freeze([16,70.8]),waitAlt:Object.freeze([25.2,69.5]),enterClear:Object.freeze([[27.2,56.5],[27.2,64],[26.5,78.5],[16,78.5]]),altEnterClear:Object.freeze([[27.2,56.5],[27.2,64]]),postClear:Object.freeze([[16,78.5],[26.5,78.5],[26.5,65]]),altPostClear:Object.freeze([[26.5,65]]),exitClear:Object.freeze([[27.2,64],[27.2,56.5]]),arriveRel:-180,exitStartRel:6,shifts:Object.freeze([
      {time:25200,inId:'npc-clerk-day',outId:'npc-clerk-night',lines:Object.freeze(['밤새 수고했어요!','오전 물품 다 왔어요','삼각김밥 채울게요','오늘도 힘내요!'])},
      {time:68400,inId:'npc-clerk-night',outId:'npc-clerk-day',lines:Object.freeze(['교대하러 왔어요.','삼각김밥 두 줄 남았어요','유통기한 확인해 둘게요','수고해요. 내일 봐요!'])}
    ])},
    {post:'reception',postId:'resident_post_reception',waitId:'post_shift_wait_reception',wait:Object.freeze([45.8,49]),waitAlt:Object.freeze([54.2,49]),enterClear:Object.freeze([]),postClear:Object.freeze([[50.2,44]]),exitClear:Object.freeze([[52,46.5]]),arriveRel:-180,exitStartRel:6,shifts:Object.freeze([
      {time:32400,inId:'npc-guide',outId:'npc-desk-night',lines:Object.freeze(['좋은 아침! 교대 왔어요','출입증 두 개 남았어요','택배함도 확인했어요','오늘도 잘 부탁해요'])},
      {time:64800,inId:'npc-desk-night',outId:'npc-guide',lines:Object.freeze(['교대 시간이에요.','오늘 방문 3건 있어요','야간 순찰 챙길게요','네, 조심히 가세요!'])}
    ])},
    {post:'cafe',postId:'resident_post_cafe',waitId:'post_shift_wait_cafe',wait:Object.freeze([96,84.3]),waitAlt:Object.freeze([89.5,84.3]),enterClear:Object.freeze([[85.5,84.2]]),postClear:Object.freeze([[86.5,84.2],[86.5,79.5]]),exitClear:Object.freeze([[85.5,68]]),arriveRel:-170,exitStartRel:18,shifts:Object.freeze([
      {time:25200,inId:'npc-barista-iseul',outId:'npc-barista-eunha',lines:Object.freeze(['좋은 아침! 교대 왔어요','원두 새로 채워 뒀어요','바로 추출 준비할게요','잘 부탁해요, 이슬 씨'])},
      {time:68400,inId:'npc-barista-eunha',outId:'npc-barista-iseul',lines:Object.freeze(['저녁 교대 왔어요.','우유 한 통 남았어요','원두 갈아 둘게요.','따뜻한 밤 되세요.'])}
    ])}
  ]);
  const shiftCurveCache=new Map();
  function shiftCurve(waypoints){
    const w=art?.width||1672,h=art?.height||941,key=w+'x'+h+'|'+waypoints.map(p=>p.join(',')).join(';');
    if(shiftCurveCache.has(key))return shiftCurveCache.get(key);
    const curve=compileCurve(detourRun('1f',waypoints),w,h);
    if(shiftCurveCache.size>=64)shiftCurveCache.delete(shiftCurveCache.keys().next().value);
    shiftCurveCache.set(key,curve);return curve;
  }
  // The waiting side is chosen once per post and kept while the handover plays, so a passer-by cannot move the waiting NPC back and forth.
  const shiftSides=new Map();
  function residentShiftHandover(person,day,wallSeconds,clock,occupied=[]){
    if(!person.post)return null;
    const pair=shiftHandoverPairs.find(p=>p.post===person.post);if(!pair)return null;
    const post=residentSpot(pair.postId);if(!post)return null;
    const shift=pair.shifts.find(s=>(s.inId===person.id||s.outId===person.id)&&wallSeconds>=s.time+pair.arriveRel&&wallSeconds<s.time+180);
    if(!shift)return null;
    const isOccupied=pt=>occupied.some(q=>{
      if(q.floor!=='1f'||q.handover||q.id===shift.outId||q.id===shift.inId)return false;
      const at=q.position||(q.seat&&[q.seat.x,q.seat.y]);
      return at&&Number.isFinite(at[0])&&Number.isFinite(at[1])&&Math.hypot((pt[0]-at[0])*(art?.width||1672)/100,(pt[1]-at[1])*(art?.height||941)/100)<90;
    });
    const sideKey=day+'|'+shift.time,side=shiftSides.get(pair.post),same=side?.key===sideKey,prior=same&&wallSeconds===side.at?side.prior:same&&Math.abs(wallSeconds-side.at)<=3?side.useAlt:null;
    const useAlt=prior??(isOccupied(pair.wait)&&!isOccupied(pair.waitAlt));
    shiftSides.set(pair.post,{key:sideKey,at:wallSeconds,useAlt,prior});
    const wait=useAlt?pair.waitAlt:pair.wait;
    const enterClear=useAlt&&pair.altEnterClear?pair.altEnterClear:pair.enterClear;
    const postClear=useAlt&&pair.altPostClear?pair.altPostClear:pair.postClear;
    const gateArt=art?.anchors?.arrival_gate,gateNode=anchors.get('arrival_gate');
    const gate=gateArt?[gateArt.x,gateArt.y]:gateNode?visualPoint(gateNode):[50,86.6];
    const rel=wallSeconds-shift.time,isIn=shift.inId===person.id,seed=residentSeed('shift-handover|'+day+'|'+pair.post+'|'+shift.time),talkOffset=seed%5;
    const speed=140,enterCurve=shiftCurve([gate,...enterClear,wait]),enterDur=Math.max(1,enterCurve.totalLen/speed);
    const exitCurve=shiftCurve([post.visual,...pair.exitClear,gate]),exitDur=Math.max(1,exitCurve.totalLen/speed);
    const postCurve=shiftCurve([wait,...postClear,post.visual]),enterPostDur=Math.max(1,postCurve.totalLen/speed);
    const inFacing=post.visual[0]>=wait[0]?'right':'left',outFacing=inFacing==='right'?'left':'right',talkStart=-135+talkOffset,exitStart=pair.exitStartRel;
    const talkBeat=Math.floor((rel-talkStart+(pair.post==='cafe'?4:0))/(pair.post==='reception'?5:8));
    const mkScene=(tag,line)=>({key:day+'|'+shift.time+'|'+pair.post+'|'+tag+'|'+talkBeat,line,patrol:true,notBefore:0,handover:true});
    const walkAt=(curve,dur,elapsed,fallback)=>{const u=Math.max(0,Math.min(1,elapsed/dur)),dist=easeRun(u,dur)*curve.totalLen,sample=sampleCurve(curve,dist);return {position:sample.position,walking:true,facing:Math.abs(sample.dx)>=1?(sample.dx<0?'left':'right'):fallback,pose:distanceGait(dist,sample.dx).pose,u}};
    let anchor=pair.postId,position=post.visual,point=[post.x,post.y],walking=false,facing=outFacing,pose='standing',scene=null,phase='face';
    if(isIn){
      if(rel<pair.arriveRel+enterDur){const ws=walkAt(enterCurve,enterDur,rel-pair.arriveRel,inFacing);position=ws.position;point=ws.u<.5?(gateNode?[gateNode.x,gateNode.y]:[500,330]):[500,330];walking=true;facing=ws.facing;pose=ws.pose;anchor=ws.u<.4?'arrival_gate':pair.waitId;phase='approach';}
      else if(rel<exitStart+2.5){anchor=pair.waitId;position=wait;point=[500,330];facing=inFacing;
        if(rel<talkStart)phase='face';
        else if(rel<-100+talkOffset){phase='talk';scene=mkScene('talk0',shift.lines[0]);}
        else if(rel<-65)phase='talk';
        else if(rel<-35+talkOffset){phase='talk';scene=mkScene('talk2',shift.lines[2]);}
        else if(rel<exitStart)phase='reaction';
        else phase='disperse';
      }else if(rel<exitStart+2.5+enterPostDur){const ws=walkAt(postCurve,enterPostDur,rel-(exitStart+2.5),inFacing);position=ws.position;point=[500,330];walking=true;facing=ws.facing;pose=ws.pose;anchor=ws.u<.5?pair.waitId:pair.postId;phase='disperse';}
      else{anchor=pair.postId;position=post.visual;point=[post.x,post.y];facing=outFacing;pose=person.doze&&clock.sleeping?'sitting':'standing';phase='disperse';}
    }else{
      if(rel<exitStart){anchor=pair.postId;position=post.visual;point=[post.x,post.y];facing=outFacing;
        if(rel<pair.arriveRel+enterDur)phase='approach';
        else if(rel<talkStart)phase='face';
        else if(rel<-100+talkOffset)phase='talk';
        else if(rel<-65){phase='talk';scene=mkScene('talk1',shift.lines[1]);}
        else if(rel<-35+talkOffset)phase='talk';
        else{phase='reaction';scene=mkScene('react',shift.lines[3]);}
      }else if(rel<exitStart+exitDur){const ws=walkAt(exitCurve,exitDur,rel-exitStart,outFacing);position=ws.position;point=ws.u>.5?(gateNode?[gateNode.x,gateNode.y]:[500,330]):[500,330];walking=true;facing=ws.facing;pose=ws.pose;anchor=ws.u<.5?pair.waitId:'arrival_gate';phase='disperse';}
      else return {absent:true};
    }
    return {id:person.id,name:person.name,sprite:person.sprite,pet:false,floor:'1f',anchor,position,point,walking,facing,pose,scene,handover:{key:day+'|'+shift.time+'|'+pair.post,role:isIn?'in':'out',phase}};
  }
  // Short NPC rounds: rest, walk to a nearby clear spot, look around, walk back.
  // Memory only. A blocked NPC waits where it is, so nobody jumps; after a short stall the walk continues, and after a minute away it starts again at the post.
  const npcRounds=new Map(),npcTargets=new Map();
  function npcReach(anchor,post,id){
    const key=id+'|'+anchor.id+'|'+anchor.floor;if(npcTargets.has(key))return npcTargets.get(key);
    const w=art.width/100,h=art.height/100,found=[];
    // Leave room around every other NPC's own spots.
    const homes=residentPeople.filter(p=>!p.pet&&p.id!==id).flatMap(p=>p.places[anchor.floor]||[]).map(residentSpot).filter(a=>a&&a.id!==anchor.id).map(a=>a.visual);
    // Counter staff stay behind their counter and only take a few side steps.
    if(post)found.push([-20,0],[20,0]);
    else for(const r of [230,180,140,100,70])for(const [x,y]of [[0,-1],[0,1],[-1,0],[1,0],[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]]){
      const dx=x*r,dy=y*r;if(found.some(p=>Math.hypot(p[0]-dx,p[1]-dy)<60))continue;
      let ok=true;for(let d=0;ok&&d<=r;d+=4)ok=residentSafe(anchor.floor,[anchor.x,anchor.y],[anchor.visual[0]+x*d/w,anchor.visual[1]+y*d/h],false);
      if(ok&&homes.every(p=>Math.hypot((anchor.visual[0]-p[0])*w+dx,(anchor.visual[1]-p[1])*h+dy)>=130))found.push([dx,dy]);
    }
    npcTargets.set(key,found);return found;
  }
  function npcRound(person,day,nowMs,wallSeconds,floor,anchor,occupied){
    // Stops, floors and shifts change on the quarter hour (a shift handover starts 3 minutes early), so be home before it and settle after it.
    const hour=wallSeconds/3600,beatLeft=900-wallSeconds%900,goHome=beatLeft<(person.post?215:80),settle=beatLeft>860;
    const key=day+'|'+floor+'|'+anchor.id,post=!!person.post,w=art.width/100,h=art.height/100,targets=npcReach(anchor,post,person.id);
    if(!targets.length||hour>=1&&hour<7)return npcRounds.delete(person.id),null;
    let s=npcRounds.get(person.id);
    const pick=n=>residentSeed('npc-round|'+person.id+'|'+key+'|'+n);
    if(!s||s.key!==key||nowMs<s.at-1000||nowMs-s.at>60000)npcRounds.set(person.id,s={key,at:nowMs,turn:pick(Math.floor(nowMs/60000))%1000,phase:'rest',until:nowMs+(6+pick('first')%25)*1000,x:0,y:0,dist:0,moving:false,facing:null});
    const gap=Math.max(0,nowMs-s.at),dt=gap>3000?0:gap/1000;s.at=Math.max(s.at,nowMs);
    if(dt>0){
      s.moving=false;
      if(goHome&&(s.phase==='go'||s.phase==='stay')){s.to=[0,0];s.phase='back'}
      if(s.phase==='rest'&&nowMs>=s.until&&!goHome&&!settle){s.turn++;s.to=targets[pick(s.turn)%targets.length];s.phase='go'}
      else if(s.phase==='stay'&&nowMs>=s.until){s.to=[0,0];s.phase='back'}
      if(s.phase==='go'||s.phase==='back'){
        const dx=s.to[0]-s.x,dy=s.to[1]-s.y,left=Math.hypot(dx,dy),step=Math.min(left,dt*(post?18:40)),nx=left?s.x+dx/left*step:s.x,ny=left?s.y+dy/left*step:s.y;
        const at=[anchor.visual[0]+nx/w,anchor.visual[1]+ny/h],gap=(x,y,q)=>{const p=q.position||(q.seat&&[q.seat.x,q.seat.y]);return p&&q.floor===floor?Math.hypot((x-p[0])*w,(y-p[1])*h):Infinity};
        const cur=[anchor.visual[0]+s.x/w,anchor.visual[1]+s.y/h];
        // Moving away from someone is always allowed; moving closer inside the usual gap is not.
        const clear=post||occupied.every(q=>{const d=gap(at[0],at[1],q);return d>=(q.resident?96:100)||d>=gap(cur[0],cur[1],q)});
        if(left<.5){s.x=s.to[0];s.y=s.to[1];if(s.phase==='go'){s.phase='stay';s.until=nowMs+(post?4+pick(s.turn+'|s')%6:8+pick(s.turn+'|s')%13)*1000}else{s.phase='rest';s.until=nowMs+(post?100+pick(s.turn+'|r')%81:75+pick(s.turn+'|r')%76)*1000}}
        else if(clear){s.x=nx;s.y=ny;s.dist+=step;s.moving=true;if(Math.abs(dx)>=4)s.facing=dx<0?'left':'right'}
        // Someone is standing on the way out: give this walk up and go home later.
        else if(s.phase==='go'){s.wait=(s.wait||0)+dt;if(s.wait>6){s.wait=0;s.phase='stay';s.until=nowMs+3000}}
        if(s.moving)s.wait=0;
      }
    }
    if(s.phase==='rest')return null;
    return {position:[anchor.visual[0]+s.x/w,anchor.visual[1]+s.y/h],walking:s.moving,facing:s.facing,pose:s.moving?'walk-'+(Math.floor(s.dist/(post?14:30))%2?'b':'a'):'standing'};
  }
  // When an NPC gives way or is sent to another spot on the same floor, it walks there instead of jumping.
  const npcShown=new Map();
  function npcGlide(id,nowMs,floor,point,target){
    const w=art.width/100,h=art.height/100,old=npcShown.get(id),size=(a,b)=>Math.hypot((a[0]-b[0])*w,(a[1]-b[1])*h);
    // One page tick can ask twice, the second time with a clock that is a few milliseconds earlier.
    const keep=old&&old.floor===floor&&nowMs>=old.at-1000&&nowMs-old.at<=3000,dt=keep?Math.max(0,nowMs-old.at)/1000:0;
    const s=keep?old:{floor,at:nowMs,position:target,point,gliding:false,dist:0,facing:null,pose:'walk-a'};s.at=keep?Math.max(s.at,nowMs):nowMs;npcShown.set(id,s);
    const left=size(s.position,target);
    if(left<=(s.gliding?Math.max(1,90*dt):Math.max(12,60*dt))){s.gliding=false;s.position=target;s.point=point;return null}
    const started=s.gliding;s.gliding=true;if(dt<=0)return {position:s.position,point:s.point,walking:started,facing:s.facing,pose:started?s.pose:'standing'};
    const straight=Array.from({length:Math.ceil(left/8)},(_,i)=>(i+1)/Math.ceil(left/8)).every(k=>residentSafe(floor,point,[s.position[0]+(target[0]-s.position[0])*k,s.position[1]+(target[1]-s.position[1])*k],false));
    const route=straight?[target]:companionPath(floor,s.position,target);
    if(!route){s.gliding=false;s.position=target;s.point=point;return null}
    let rest=90*dt,cur=s.position;
    for(const p of route){const d=size(cur,p);if(d>rest){cur=[cur[0]+(p[0]-cur[0])*rest/d,cur[1]+(p[1]-cur[1])*rest/d];rest=0;break}rest-=d;cur=p}
    const dx=(cur[0]-s.position[0])*w;s.dist+=size(s.position,cur);if(Math.abs(dx)>=1)s.facing=dx<0?'left':'right';s.position=cur;if(residentSafe(floor,point,cur,false))s.point=point;
    s.pose='walk-'+(Math.floor(s.dist/30)%2?'b':'a');
    return {position:cur,point:s.point,walking:true,facing:s.facing,pose:s.pose};
  }
  function residentSnapshot(now=new Date(),staff=null,enabled=true,reduced=false,interactions=true){
    if(!enabled||!canon||!art)return [];
    const time=koreaTime(now),clock=residentClock(now),hour=clock.hour,nowMs=now.getTime();
    const wallDay=time.toISOString().slice(0,10),wallSeconds=time.getUTCHours()*3600+time.getUTCMinutes()*60+time.getUTCSeconds()+time.getUTCMilliseconds()/1000;
    const occupied=staff?.floors?.flatMap(f=>f.people||[])||[];
    if(residentTrioHold&&(residentTrioHold.key!==residentTrioKey(now)||Number(now)>=residentTrioHold.until))residentTrioHold=null;
    const states=[...residentPeople.filter(p=>p.id!=='pet-rabbit'),...residentPeople.filter(p=>p.id==='pet-rabbit')].flatMap(person=>{
      const handover=!reduced?residentShiftHandover(person,wallDay,wallSeconds,clock,occupied):null;
      if(handover){if(handover.absent)return [];const hPrev=petPrev.get(person.id);if(!hPrev||nowMs!==hPrev.at)petPrev.set(person.id,{at:nowMs,day:wallDay,floor:'1f',anchor:{id:handover.anchor,floor:'1f',visual:handover.position},position:handover.position,point:handover.point,facing:handover.facing,holdStart:null});occupied.push({id:handover.id,floor:'1f',resident:true,handover:true,seat:{x:handover.position[0],y:handover.position[1]}});return [handover];}
      const creativeVisit=person.pet&&creativePetState(person,now,reduced,occupied);if(creativeVisit){occupied.push(creativeVisit);return [creativeVisit]}
      const scheduleHour=person.pet?clock.seconds/3600:hour,window=person.hours.find(([start,end])=>scheduleHour>=start&&scheduleHour<end);if(!window)return [];
      const seconds=person.pet?clock.seconds:clock.seconds%86400,day=person.pet?clock.day:time.toISOString().slice(0,10),stroll=person.id==='pet-bori'&&!reduced?boriStroll(day,seconds):null,sleeping=person.pet&&(clock.sleeping||person.id==='pet-bori'&&!stroll&&(reduced||clock.hour<9||clock.hour>=21||(seconds+residentSeed('bori-nap|'+day)%300)%900<360));
      const chairman=interactions&&person.id==='pet-dog'&&!sleeping&&occupied.find(p=>p.id==='seongmin'&&p.seat&&(p.walking||p.pose==='sitting'||p.seat.posture==='sitting'));
      const floor=chairman&&(!clock.night||chairman.floor==='1f')?chairman.floor:window[2];let spots=(person.pet&&clock.night?residentNightSpots[person.id]:person.places[floor]||[...residentStops.values()].filter(a=>a.floor===floor&&(person.id==='pet-rabbit'||!a.id.startsWith('resident_rabbit_'))).map(a=>a.id)).filter(residentSpot);
      const yieldIds=floor!=='creative'||person.pet?null:person.id==='npc-librarian-seoah'&&occupied.some(q=>q.placeId==='group-evening-cinema'||['cinema_sofa_a','cinema_sofa_b','lib_study_a','lib_study_b'].includes(q.targetAnchor))?['resident_library_shelf','corridor_creative_top']:person.id==='npc-trainer-danbi'&&occupied.some(q=>q.placeId==='group-naeun-fitness'||['fit_mat_a','fit_mat_b'].includes(q.targetAnchor))?['corridor_creative_bottom','junction_fitness']:person.id==='npc-studio-yeonwoo'&&['studio_camera','studio_4cut'].every(id=>occupied.some(q=>q.targetAnchor===id))?['corridor_creative_top']:null;
      // The camera side stays clear of the way to the studio seats, and the first mat clear of the way to the treadmills.
    const keepOut=yieldIds||person.pet||floor!=='creative'?null:{'npc-studio-yeonwoo':[['studio_anchor_a','studio_anchor_b'],'studio_camera'],'npc-trainer-danbi':[['fit_treadmill_a','fit_treadmill_b'],'fit_mat_a']}[person.id];
    if(keepOut&&residentSpot(keepOut[1])&&occupied.some(q=>keepOut[0].includes(q.targetAnchor))&&!occupied.some(q=>q.targetAnchor===keepOut[1]))spots=[keepOut[1]];
    if(yieldIds){const safeYield=yieldIds.filter(residentSpot);if(safeYield.length)spots=safeYield}
      if(!spots.length)return [];
      const seed=residentSeed('office-residents|'+day+'|'+person.id),beat=Math.floor(seconds/900),rhythm=person.pet?residentRhythm(person.id,day,seconds):{beat,elapsed:seconds%900,rest:0},index=sleeping||reduced||stroll||yieldIds?0:(rhythm.beat+(person.pet?seed%spots.length:0))%spots.length;
      const free=p=>!occupied.some(q=>{const at=q.position||(q.seat&&[q.seat.x,q.seat.y]);return q.floor===floor&&at&&Math.hypot((p[0]-at[0])*art.width/100,(p[1]-at[1])*art.height/100)<(q.resident?96:100)});
      const residentFree=p=>!occupied.some(q=>{const at=q.position||(q.seat&&[q.seat.x,q.seat.y]);return q.resident&&q.floor===floor&&at&&Math.hypot((p[0]-at[0])*art.width/100,(p[1]-at[1])*art.height/100)<96});
      // A person passing by no longer makes a standing NPC vanish; only someone almost on top of them does.
      const npcCovered=p=>occupied.some(q=>{const at=q.position||(q.seat&&[q.seat.x,q.seat.y]);return q.floor===floor&&at&&Math.hypot((p[0]-at[0])*art.width/100,(p[1]-at[1])*art.height/100)<40});
      const prev=petPrev.get(person.id),validPrev=prev&&prev.day===day&&prev.floor===floor&&nowMs>prev.at&&nowMs-prev.at<=3000;
      const holdStart=validPrev&&!reduced&&!sleeping&&residentSafe(floor,prev.point,prev.position,!!person.pet)&&residentFree(prev.position)?(prev.holdStart??nowMs):null;
      const canHold=holdStart!==null&&nowMs-holdStart<=2500;
      const companions=interactions&&person.pet&&person.id!=='pet-bori'&&!sleeping&&!clock.night&&floor==='1f'&&residentPeople.some(q=>q.pet&&q.id!==person.id&&q.hours.some(([a,b,f])=>clock.seconds/3600>=a&&clock.seconds/3600<b&&f===floor));
      const group=companions&&residentSpot(residentNightSpots[person.id][0]);
      if(group&&residentVisitPath(residentSpot(spots[0]),group,canHold?residentFree:free).length)spots.splice(1,spots.length-1,group.id);
      const trio=interactions&&!reduced&&!sleeping&&residentTrioHold?.floor===floor?residentTrioHold.spots[person.id]:null;
      let anchor=trio||residentSpot(spots[index]),path=yieldIds?[anchor]:residentPath(spots[(index+spots.length-1)%spots.length],spots[index]),scene=null;
      // A social visit yields to the other pet's usual stops, including pets
      // evaluated later; neither late-night companion gets pushed offscreen.
      const visitFree=p=>free(p)&&!residentPeople.some(other=>other.pet&&other.id!==person.id&&other.id!=='pet-rabbit'&&(other.id!=='pet-bori'||other.hours.some(([a,b,f])=>clock.seconds/3600>=a&&clock.seconds/3600<b&&f===floor))&&(clock.night?residentNightSpots[other.id]:other.places[floor]||[]).some(id=>{const a=residentSpot(id);return a&&Math.hypot((p[0]-a.visual[0])*art.width/100,(p[1]-a.visual[1])*art.height/100)<96}));
      const visit=interactions&&!reduced&&person.pet&&person.id!=='pet-bori'&&!sleeping&&!trio?residentVisit(person,floor,occupied,seed,beat,visitFree,rhythm.beat):null;
      if(visit){const approach=residentVisitPath({...anchor,pet:true},visit.anchor,free);if(approach.length||!person.places[floor]||visit.scene.kind==='chairman'){anchor=visit.anchor;path=residentVisitPath(visit.previous,anchor,free);scene=visit.scene}}
      let position=anchor.visual,point=[anchor.x,anchor.y],walking=false,facing=validPrev?prev.facing:(seed%2?'left':'right'),pose=person.pet?(sleeping?'sleep':scene?'sitting':beat%3?'sitting':'standing'):person.doze&&clock.sleeping?'sitting':'standing',distance=0,motion,heldSince=null;
      const holdPrev=()=>{anchor=prev.anchor||anchor;position=prev.position;point=prev.point;walking=false;facing=prev.facing;pose=person.pet?'sitting':'standing';scene=null;motion=undefined;heldSince=holdStart};
      // Same validated routes: 15..30s cat/dog cycles, 25..45s rabbit cycles.
      // No lifts, shared reservations, layout reads or persistent state.
      let elapsed=rhythm.elapsed;
      const rabbit=person.id==='pet-rabbit';
      if(!reduced&&!trio&&!sleeping&&elapsed<rhythm.rest){anchor=path[0]||anchor;position=anchor.visual;point=[anchor.x,anchor.y];path=[anchor]}
      else elapsed-=rhythm.rest;
      if(trio)path=[anchor];
      if(person.pet&&!stroll&&!reduced&&path.length>1&&!sleeping){
        // A sleepy shuffle between nearby home stops stays visible for seconds;
        // scheduled outings use the same motion owner at its normal pace.
        const a=path[0],b=path.at(-1),sample=petMotion(person.id,day,rhythm.beat,a,b,elapsed,free,person.id==='pet-bori'?.55:1,validPrev?prev.facing:null);
        if(sample){motion=sample;({position,point,walking,facing,pose}=sample);if(sample.active)anchor=a;else {position=b.visual;point=[b.x,b.y];pose=scene?'sitting':beat%3?'sitting':'standing'}}else if(canHold)holdPrev();
      }else if(!stroll&&!reduced&&path.length>1&&!sleeping)for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],va=a.visual,vb=b.visual,length=Math.hypot((vb[0]-va[0])*art.width/100,(vb[1]-va[1])*art.height/100),duration=length/(rabbit?18:person.id==='pet-dog'?48:40);
        if(elapsed<duration){const t=duration?elapsed/duration:1;anchor=a;position=[va[0]+(vb[0]-va[0])*t,va[1]+(vb[1]-va[1])*t];point=[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t];distance+=length*t;walking=true;const fdx=(vb[0]-va[0])*art.width/100;if(Math.abs(fdx)>=12)facing=fdx<0?'left':'right';pose=(rabbit?'hop-':'walk-')+(Math.floor(distance/(rabbit?18:30))%2?'b':'a');break}
        elapsed-=duration;distance+=length;
      }
      const outing=stroll&&boriStrollSample(person,day,stroll,spots,free);
      const round=!person.pet&&!reduced&&interactions&&!walking&&!yieldIds&&!(person.doze&&clock.sleeping)?npcRound(person,day,nowMs,wallSeconds,floor,anchor,occupied):null;
      if(round){position=round.position;walking=round.walking;pose=round.pose;if(round.facing)facing=round.facing}
      else if(!person.pet&&(reduced||walking||yieldIds))npcRounds.delete(person.id);
      if(stroll){if(outing)({position,point,walking,facing,pose,scene,motion}=outing);else {position=anchor.visual;point=[anchor.x,anchor.y];walking=false;pose='sleep';motion=undefined;scene=null}}
      if(person.pet&&!stroll&&canHold&&!free(prev.position)||!anchor.post&&!round&&(person.pet||walking||yieldIds?!free(position):npcCovered(position))){
        if(canHold){
          holdPrev();
        }else{
          const alternatives=sleeping?[...spots.map(residentSpot),...[...residentStops.values()].filter(a=>a.floor===floor&&(person.id==='pet-rabbit'||!a.id.startsWith('resident_rabbit_'))&&residentSpot(a.id))]:spots.map(residentSpot),fallback=alternatives.find(a=>free(a.visual));if(!fallback)return [];anchor=fallback;position=anchor.visual;point=[anchor.x,anchor.y];walking=false;pose=person.pet?(sleeping?'sleep':'sitting'):'standing';scene=null;motion=undefined;heldSince=null;
        }
      }
      if(!person.pet&&!person.post){const glide=reduced?(npcShown.delete(person.id),null):npcGlide(person.id,nowMs,floor,point,position);if(glide){({position,point,walking,pose}=glide);if(glide.facing)facing=glide.facing}}
    if(!prev||nowMs!==prev.at)petPrev.set(person.id,{at:nowMs,day,floor,anchor,position,point,facing,holdStart:heldSince});
      occupied.push({floor,resident:true,seat:{x:position[0],y:position[1]}});
      if(walking)scene=null;
      return [{id:person.id,name:person.name,sprite:person.sprite,pet:!!person.pet,floor,anchor:anchor.id,position,point,walking,facing,pose,scene,...(motion?{motion}:{}),...(outing?{stroll:outing.stroll,...(outing.life?{life:outing.life}:{})}:{})}];
    });
    return residentLife(now,interactions?residentAffection(now,states,occupied):states,reduced);
  }
  // Compact atlas fallback also works with a cached, pre-resident manifest.
  // The approved entries in manifest-v3.json remain the asset source of truth.
  function residentAtlas(person){const poses=person.pet?['sitting','standing',...(person.id==='pet-rabbit'?['hop-a','hop-b']:['walk-a','walk-b']),'sleep']:['standing','sitting','walk-a','walk-b'];return {id:person.id,file:person.sprite+'.webp',scale:3,cell:[96,144],atlas:person.pet?[480,288]:[768,768],frames:(person.pet?['left','right']:['']).flatMap((direction,row)=>poses.map((pose,col)=>({name:pose+(direction?'-'+direction:''),rect:[col*96,row*144,96,144],pivot:[48,135]})))}}
  const residents=Object.freeze({names:residentNames,people:residentPeople,companions:companionPeople,kidsVisitLines,createKidsVisits,companionSnapshot,companionAtlas,companionReactions,companionSafe,slew:slewCompanion,seed:residentSeed,clock:residentClock,rhythm:residentRhythm,motion:petMotion,route:petRoute,ease:petEase,facing:petFacing,life:residentLife,affection:residentAffection,affectionVoice:residentAffectionVoice,voice:residentVoice,snapshot:residentSnapshot,safe:residentSafe,spot:residentSpot,path:residentPath,atlas:residentAtlas,bounds:residentBounds,trio:residentTrio,trioLines:residentTrioLines,trioChat:residentTrioChat,furniture:residentFurniture});
  // Read-only app signals; the caller installs one shared passive input callback
  // and reuses the office update/visibility cycle. No persistence or timer.
  function createPresence({now,locked,visible,override}){
    const grace=600000;let lastInteraction=now(),hiddenSince=null,present=!locked()&&visible(),previous=false,absentSince=null,chairmanSince=null,chairmanArrivalAt=null,greetedDay='';
    return {interact(){lastInteraction=now()},read(){
      const time=now(),external=override(),shown=visible();
      if(shown)hiddenSince=null;else if(hiddenSince===null)hiddenSince=time;
      if(external!==undefined&&external!==null)present=external.chairman==='active';
      // A login lock is an immediate exclusion; inactivity/hidden use 10 minutes.
      else if(locked())present=false;
      else if(shown)present=time-lastInteraction<grace;
      else if(time-hiddenSince>=grace)present=false;
      const day=new Date(time+32400000).toISOString().slice(0,10);
      if(present&&!previous){chairmanSince=time;if(greetedDay!==day||absentSince!==null&&time-absentSince>=grace){chairmanArrivalAt=time;greetedDay=day;}else chairmanArrivalAt=null;}
      if(!present&&previous){absentSince=time;chairmanArrivalAt=null;}
      previous=present;
      return present?{chairmanPresent:true,chairmanSince,chairmanArrivalAt}:{chairmanPresent:false};
    }};
  }
  // Visual projection only. The scheduler still owns every leg and deadline.
  function distanceGait(distance,dx,reduced=false){
    const step=45,phase=Math.max(0,distance)/step;
    return {pose:Math.floor(phase)%2?'walk-b':'walk-a',bounce:reduced?0:-Math.abs(Math.sin(phase*Math.PI))*2.4,lean:reduced?0:(dx<0?-1:1)*Math.sin(phase*Math.PI)*1.35};
  }
  const motionRunCache=new WeakMap();
  function sampleMotion(event,person,seconds,reduced=false){
    const state=scheduler.stateAt(event,person,seconds,reduced),outEnd=person.out.at(-1)?.end??event.start;
    const legs=seconds<outEnd?person.out:person.back;let runs=motionRunCache.get(legs);
    if(!runs){runs=buildWalkRuns(legs);motionRunCache.set(legs,runs)}
    let distance=0,dx=0;
    for(const run of runs){
      if(seconds<=run.start)break;
      if(seconds>=run.end){distance+=run.curve.totalLen;continue}
      const u=run.duration>0?(seconds-run.start)/run.duration:1,dist=easeRun(u,run.duration)*run.curve.totalLen;
      distance+=dist;dx=sampleCurve(run.curve,dist).dx;break;
    }
    return {...state,...distanceGait(distance,dx,reduced),distance};
  }
  const effectDurations=Object.freeze({stand:480,sit:520,nod:460,lean:620,tap:440,wiggle:720,hop:480});
  function createReactions(){
    let active=null,queue=[],last={};
    function request(kind,at,priority=false){
      if(!effectDurations[kind]||active?.kind===kind||queue.some(q=>q.kind===kind))return;
      const next={kind,at};if(priority){active=null;queue.unshift(next)}else queue.push(next);
      queue=queue.slice(0,3);
    }
    return {request,observe(data,now){
      if(data.greeting==='true'&&last.greeting!=='true')request('nod',now);
      if(data.partner&&(last.partner!==data.partner||data.speaking==='true'&&last.speaking!=='true'))request('lean',now+(data.person<data.partner?0:320));
      last={greeting:data.greeting,partner:data.partner,speaking:data.speaking};
    },tick(now,reduced=false,walking=false){
      if(reduced){active=null;queue=[];return null}
      if(active&&now>=active.end)active=null;
      if(walking){if(active){if(['nod','lean','tap'].includes(active.kind))queue.unshift({kind:active.kind,at:now});active=null}return null}
      if(!active&&queue.length&&now>=queue[0].at){const next=queue.shift();active={kind:next.kind,end:now+effectDurations[next.kind]}}
      return active;
    },reset(){active=null;queue=[]}};
  }
  // Small shows: emotes and gestures beside people on the floor being watched.
  // Display only. It never moves anyone, reserves a seat, saves or calls a server.
  // Nothing here knows a floor number, so a new floor works as soon as it has people.
  const showMoves=Object.freeze(['none','nod','hop','sway','shake','lean','stretch','shiver','puff']);
  const showPaths=Object.freeze({'left-right':9000,'right-left':9000,rise:8000,fall:8000,float:6000});
  const showStep=1700;
  function validShows(table){
    const text=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max;
    const emote=v=>text(v,8)&&/^\p{Extended_Pictographic}️?$/u.test(v);
    const list=v=>Array.isArray(v)&&v.length>0&&v.length<=30&&v.every(x=>text(x,40));
    const move=v=>showMoves.includes(v);
    const seen=new Set(),fresh=r=>text(r?.id,40)&&!seen.has(r.id)&&seen.add(r.id);
    const steps=(v,ok)=>Array.isArray(v)&&v.length>=2&&v.length<=4&&v.every(ok);
    const when=r=>(r.months===undefined||Array.isArray(r.months)&&r.months.length>0&&r.months.every(m=>Number.isInteger(m)&&m>=1&&m<=12))&&list(r.floors)&&list(r.time)&&r.time.every(x=>['morning','day','evening','night','any'].includes(x));
    // One bad row is dropped on its own; the rest of the list still works.
    const rows=(v,ok)=>(Array.isArray(v)?v:[]).filter(r=>r&&typeof r==='object'&&ok(r)&&fresh(r));
    if(table?.schemaVersion!=='office-acts-v1')return null;
    const solo=rows(table.solo,r=>list(r.who)&&list(r.state)&&r.state.every(x=>['desk','place','walk','any'].includes(x))&&when(r)&&steps(r.steps,s=>emote(s?.emote)&&move(s.move)));
    const pair=rows(table.pair,r=>list(r.a)&&list(r.b)&&when(r)&&steps(r.steps,s=>s&&(s.a===''||emote(s.a))&&(s.b===''||emote(s.b))&&!!(s.a||s.b)&&move(s.moveA)&&move(s.moveB)));
    // 12/3 회장님: passing props are off; staff emotes and acts stay.
    const special=[];
    return solo.length?Object.freeze({solo,pair,special}):null;
  }
  function createShow(table){
    let at=0,floor='',salt='',month=0,turn=0,next=0,nextSpecial=0,acts=[],special=null,reacts=[],order=0;
    // Remembered only while the page is open: what was shown lately, and who was in it.
    const used=new Map(),lastCast=new Map(),lastEmotes=[];
    const roll=(name,size)=>size>0?residentSeed('office-show|'+salt+'|'+turn+'|'+name)%size:0;
    const span=hour=>hour<7?'night':hour<9?'morning':hour<18?'day':'evening';
    const fits=(list,a)=>list.includes(a.id)||list.includes(a.kind);
    function begin(now,nextFloor){
      floor=nextFloor;salt=nextFloor+'|'+Math.floor(now/60000);acts=[];special=null;reacts=[];
      next=now+1200+roll('first',2400);nextSpecial=now+18000+roll('special',24000);
    }
    const open=(r,hour)=>(!r.months||r.months.includes(month))&&(r.floors.includes(floor)||r.floors.includes('any'))&&(r.time.includes(span(hour))||r.time.includes('any'));
    // Never seen first, then the one shown longest ago. Personal and floor-only rows win over general ones.
    function choose(rows,score,name){
      if(!rows.length)return null;
      const oldest=Math.min(...rows.map(r=>used.get(r.id)??-1)),cut=oldest<0?-1:oldest+Math.ceil(rows.length/3),pool=rows.filter(r=>(used.get(r.id)??-1)<=cut);
      const total=pool.reduce((n,r)=>n+score(r),0);let pick=roll(name,1000000)/1000000*total;
      for(const r of pool){pick-=score(r);if(pick<0)return r}return pool[pool.length-1];
    }
    // The clock decides which quarter of the list comes first, so the next visit looks different without saving anything.
    const shelves=new Map(),shelf=r=>{if(!shelves.has(r.id))shelves.set(r.id,residentSeed('office-show-shelf|'+r.id)%4);return shelves.get(r.id)};
    const local=r=>(r.floors.includes(floor)?2:1)*(shelf(r)===Math.floor(at/500000)%4?10:1);
    function remember(row,cast,first,now,end){
      used.set(row.id,order++);for(const a of cast)lastCast.set(a.id,end);
      lastEmotes.push(first);if(lastEmotes.length>3)lastEmotes.shift();
    }
    function startPair(free,hour,now){
      const still=free.filter(a=>!a.walking&&a.at),options=[];
      for(let i=0;i<still.length;i++)for(let j=i+1;j<still.length;j++){
        const x=still[i],y=still[j];if(Math.hypot(x.at[0]-y.at[0],x.at[1]-y.at[1])>300)continue;
        for(const r of table.pair)if(open(r,hour)&&!lastEmotes.includes(r.steps[0].a||r.steps[0].b)){
          if(fits(r.a,x)&&fits(r.b,y))options.push({id:r.id,r,cast:[x,y]});
          else if(fits(r.a,y)&&fits(r.b,x))options.push({id:r.id,r,cast:[y,x]});
        }
      }
      const pick=choose(options,o=>local(o.r)*(o.r.a.includes(o.cast[0].id)&&o.r.b.includes(o.cast[1].id)?6:o.r.a.includes(o.cast[0].id)||o.r.b.includes(o.cast[1].id)?3:1),'pair');
      if(!pick)return false;
      const end=now+pick.r.steps.length*showStep;
      acts.push({key:pick.id+'|'+order,start:now,end,cast:pick.cast.map(a=>a.id),pair:true,steps:pick.r.steps});
      remember(pick.r,pick.cast,pick.r.steps[0].a||pick.r.steps[0].b,now,end);return true;
    }
    function startSolo(free,hour,now){
      // Whoever has waited longest goes first, so the same face is not picked again and again.
      const people=[...free].sort((x,y)=>(lastCast.get(x.id)||0)-(lastCast.get(y.id)||0)||x.id.localeCompare(y.id)).slice(0,Math.max(3,Math.ceil(free.length/2)));
      const from=roll('who',people.length);
      for(let i=0;i<people.length;i++){
        const a=people[(from+i)%people.length],state=a.walking?'walk':a.state;
        const rows=table.solo.filter(r=>fits(r.who,a)&&open(r,hour)&&!lastEmotes.includes(r.steps[0].emote)&&(r.state.includes('any')||r.state.includes(state)||!a.walking&&a.state==='both'&&!r.state.every(x=>x==='walk')));
        const r=choose(rows,x=>local(x)*(x.who.includes(a.id)?3:1)*(x.state.includes('any')?1:2)*(x.time.includes('any')?1:1.5),'solo');
        if(!r)continue;
        const end=now+r.steps.length*showStep;
        acts.push({key:r.id+'|'+order,start:now,end,cast:[a.id],walk:a.walking,steps:r.steps});
        remember(r,[a],r.steps[0].emote,now,end);return true;
      }
      return false;
    }
    // ctx: {floor, hour, month, blocked, actors:[{id,kind,at:[x,y] in art pixels,walking,state,busy}]}
    function update(now,ctx){
      if(now<at-1000||now-at>3000||ctx.floor!==floor){begin(now,ctx.floor);at=now}
      else now=at=Math.max(at,now);month=ctx.month;
      const byId=new Map(ctx.actors.map(a=>[a.id,a])),ready=id=>{const a=byId.get(id);return !!a&&!a.busy};
      // A show ends early when someone leaves, gets busy, or a still scene starts walking.
      acts=acts.filter(s=>now<s.end&&s.cast.every(id=>ready(id)&&(s.walk||!byId.get(id).walking))&&(!s.pair||!byId.get(s.cast[0]).at||!byId.get(s.cast[1]).at||Math.hypot(byId.get(s.cast[0]).at[0]-byId.get(s.cast[1]).at[0],byId.get(s.cast[0]).at[1]-byId.get(s.cast[1]).at[1])<=380));
      if(special&&now>=special.end)special=null;
      reacts=reacts.filter(r=>now<r.end&&ready(r.id));
      const quiet=ctx.hour>=1&&ctx.hour<7;
      if(!ctx.blocked&&now>=next){
        turn++;
        const inShow=new Set([...acts.flatMap(s=>s.cast),...reacts.map(r=>r.id)]);
        const free=ctx.actors.filter(a=>!a.busy&&!inShow.has(a.id)&&now-(lastCast.get(a.id)??-Infinity)>=(ctx.actors.length>6?25000:12000));
        let ok=false;
        if(acts.length<3&&free.length){const first=roll('kind',100)<45;ok=first&&startPair(free,ctx.hour,now)||startSolo(free,ctx.hour,now)||!first&&startPair(free,ctx.hour,now)}
        // 9-16s by day and evening, much calmer from 1am to 7am.
        next=now+(ok?(quiet?45000+roll('gap',30000):9000+roll('gap',7000)):3000);
      }
      if(!ctx.blocked&&!quiet&&!special&&now>=nextSpecial){
        turn++;
        const r=choose(table.special.filter(x=>open(x,ctx.hour)),local,'special');
        if(r){
          const time=showPaths[r.path];special={key:r.id+'|'+order,prop:r.prop,path:r.path,top:18+roll('top',50),left:15+roll('left',70),start:now,end:now+time};used.set(r.id,order++);
          const inShow=new Set(acts.flatMap(s=>s.cast)),near=ctx.actors.filter(a=>!a.busy&&!inShow.has(a.id)&&!a.walking&&a.at).sort((x,y)=>residentSeed(salt+turn+x.id)-residentSeed(salt+turn+y.id)).slice(0,3);
          near.forEach((a,i)=>{const share=r.path==='left-right'?a.at[0]/1672:r.path==='right-left'?1-a.at[0]/1672:.35+i*.12,begins=now+Math.max(.1,Math.min(.85,share))*time;reacts.push({id:a.id,emote:r.react,start:begins,end:begins+1900,key:special.key+'|'+a.id})});
        }
        // With nobody around, passing props keep the floor alive.
        nextSpecial=now+(ctx.actors.length<2?20000+roll('nextSpecial',14000):55000+roll('nextSpecial',40000));
      }
      const view=[];
      for(const s of acts){
        const i=Math.min(s.steps.length-1,Math.floor((now-s.start)/showStep)),step=s.steps[i];
        if(s.pair){if(step.a)view.push({id:s.cast[0],emote:step.a,move:step.moveA,key:s.key+'|'+i+'a'});if(step.b)view.push({id:s.cast[1],emote:step.b,move:step.moveB,key:s.key+'|'+i+'b'})}
        else view.push({id:s.cast[0],emote:step.emote,move:step.move,key:s.key+'|'+i});
      }
      for(const r of reacts)if(now>=r.start&&!view.some(v=>v.id===r.id))view.push({id:r.id,emote:r.emote,move:'nod',key:r.key});
      return {acts:view,special};
    }
    return {update};
  }
  // Stable geometry never samples the sprite's animated transform.
  function stableActorBox(actor){
    const r=actor.getBoundingClientRect();
    return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
  }
  function stableSpriteBox(actor,box,reduced=false){
    const cell=box,bounds=actor.dataset.resident&&actor.officeArtBounds;
    if(bounds){const [l,t,r,b]=bounds;box={left:cell.left+cell.width*l,right:cell.left+cell.width*r,top:cell.top+cell.height*t,bottom:cell.top+cell.height*b,width:cell.width*(r-l),height:cell.height*(b-t)}}
    // Retain the existing static partner turn in the reservation, without
    // reading the animated sprite rectangle or fitting again during an effect.
    const angle=reduced||actor.dataset.resident||actor.dataset.walking==='true'?0:actor.dataset.facing==='left'?-4:actor.dataset.facing==='right'?4:0;
    if(!angle)return box;
    const pivot=actor.officePivot||[.5,.953125],x=cell.left+cell.width*pivot[0],y=cell.top+cell.height*pivot[1],c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
    const points=[[box.left,box.top],[box.right,box.top],[box.right,box.bottom],[box.left,box.bottom]].map(([a,b])=>[x+(a-x)*c-(b-y)*s,y+(a-x)*s+(b-y)*c]);
    const left=Math.min(...points.map(p=>p[0])),right=Math.max(...points.map(p=>p[0])),top=Math.min(...points.map(p=>p[1])),bottom=Math.max(...points.map(p=>p[1]));
    return {left,right,top,bottom,width:right-left,height:bottom-top};
  }
  function stableMascotBox(node,floor){
    const width=node.offsetWidth,height=node.offsetHeight,parent=node.offsetParent?.parentElement;
    const left=floor.left+(parent?.clientLeft||0)+node.offsetLeft-width/2,top=floor.top+(parent?.clientTop||0)+node.offsetTop-height;
    return {left,right:left+width,top,bottom:top+height,width,height};
  }
  globalThis.HaniBuildingScene=Object.freeze({show:Object.freeze({validate:validShows,create:createShow,moves:showMoves,paths:showPaths}),floorRegistry,getFloor:id=>floorIndex.get(id),buildFloorRegistry,validateSpatial,floors,snapshot,projection,profile,spriteSource,residents,seatMaps,deskSurfaces,homeSeat,assignSeats,actionPool,bubble,canon,art,visualPoint,anchors,route,deskPropArt:DESK_PROP_ART,legacySeatMaps,legacySurfaces,scheduler,createScheduler,createPresence,motion:Object.freeze({detour:detourLeg,obstacles:floorObstacles,gait:distanceGait,sample:sampleMotion,ease:easeRun,curve:compileCurve,sampleCurve,createReactions,stableActorBox,stableSpriteBox,stableMascotBox,effectDurations}),atmosphere:Object.freeze({light:officeLight,background:officeBackground,monitors:workingMonitors,opacity:monitorOpacity}),labels:Object.freeze({priority:statusLabelPriority,place:placeStatusLabels,short:phoneStatusLine}),places:Object.freeze([...places,...(scheduler?.errandPlaces||[]),...(scheduler?.reportPlaces||[])]),tapLines:Object.freeze({bucket:tapBucket,validate:validTapBank,create:createTapLines,dramaDate,validateDrama:validDramaBank})});
})();
/* Read-only Living Office. The Agent Case renderer remains the sole owner of requests, answers and decisions. */
(() => {
  "use strict";
  const root=document.getElementById("haniOfficeLive"),map=document.getElementById("haniOfficeMap");
  if(!root||!map)return;
  const officePresence=HaniBuildingScene.createPresence({now:()=>Date.now(),locked:()=>!document.getElementById('app')||document.getElementById('app').classList.contains('login-locked'),visible:()=>document.visibilityState==='visible',override:()=>window.HaniOfficePresence});
  for(const type of ['pointerdown','keydown','wheel','touchstart'])document.addEventListener(type,event=>{officePresence.interact(event);if(type==='pointerdown'&&event?.target)activateActor(event,true);else if(type==='keydown'&&event?.key==='Escape')closeBubble(true,true)},{passive:true,capture:type==='pointerdown'});
  const people=[
    ["hani","하니","a",0],
    ["jieun","지은","a",1],
    ["naeun","나은","a",2],
    ["hina","히나","b",0],
    ["sua","수아","b",1],
    ["haru","하루","b",2],
    ["minji","민지","c",0],
    ["sooyeon","수연","c",1],
    ["yuna","유나","c",2]
  ];
  for(const key of HaniBuildingScene.floors.flatMap(f=>f.residents))if(!people.some(p=>p[0]===key)){const member=window.HaniOrganizationRoster?.people.find(p=>p.id===key);people.push([key,member?.name||key,null,0])}
  function personKey(value){const raw=String(value||"").trim().toLowerCase();return raw==="suyeon"?"sooyeon":raw==="nauen"?"naeun":raw}
  const actorLayer=document.getElementById("haniOfficeActors"),conversation=document.getElementById("haniOfficeConversation"),meetingBox=document.getElementById("haniOfficeMeeting"),participantBar=document.getElementById("haniOfficeParticipants"),questionSlot=document.getElementById("haniOfficeQuestions"),openButton=document.getElementById("haniOfficeMeetingOpen"),returnButton=document.getElementById("haniOfficeReturn"),caseState=document.getElementById("haniOfficeCaseState");
  const actors=new Map();let caseData=null,meeting=false,travelId=0,liveStage="",liveAgents=null,liveCross=null;
  let mapOnScreen=true,sceneActive=false,lastProjection=0;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');let reduced=motion.matches;
  motion.addEventListener?.('change',event=>{reduced=event.matches;if(reduced)for(const actor of actors.values()){finishTravel(actor);clearMotion(actor)}if(sceneVisible())updateBuilding(true,false)});
  const spriteEntries=new Map((assets?.sprites.entries||[]).map(e=>[e.id,e])),spriteCache=new Map();
  // 11/29: sheets gained exercise poses (6 frames); accept 4+ so HD-only staff (ieum, hyejin) keep their sprite
  const hdEntries=new Map((assets?.spritesV3?.entries||[]).filter(e=>e.scale===3&&(e.frames?.length>=4||['pet-cat','pet-dog'].includes(e.id)&&e.frames?.length===10)&&e.cell?.length===2&&e.atlas?.length===2).map(e=>[e.id,e]));
  // Seed newly registered HD-only colleagues in the existing sprite registry.
  for(const [id]of people)if(!spriteEntries.has(id)&&hdEntries.has(id))spriteEntries.set(id,hdEntries.get(id));
  const residentSlots=assets?.spritesV3?[...HaniBuildingScene.residents.people,...HaniBuildingScene.residents.companions]:[];
  for(const person of residentSlots)if(!spriteEntries.has(person.id))spriteEntries.set(person.id,(person.companion?HaniBuildingScene.residents.companionAtlas(person):HaniBuildingScene.residents.atlas(person)));
  const visualIdentity=HaniBuildingScene.scheduler?.identity||{seongmin:{entity:'human_user',role:'chairman',officeVisual:'ceo_frog',spriteId:'seongmin'}};
  function spriteId(actor){return actor.dataset.sprite||visualIdentity[actor.dataset.person]?.spriteId||actor.dataset.person}
  function pose(actor,name){
    const previous=actor.dataset.pose;
    if(!reduced&&previous&&previous!==name&&['sitting','standing'].includes(name)&&(previous==='sitting'||previous==='standing'||name==='sitting'&&previous.startsWith('walk-'))){
      actor.officeReactions.request(name==='sitting'?'sit':'stand',Date.now(),true);
    }
    // Logical pose and atlas always follow the scheduler immediately. The dip
    // is a one-shot transform, never a delayed scheduler or data-pose change.
    applyPose(actor,name);
  }
  function applyPose(actor,name){
    const sprite=actor.querySelector('.hani-office-sprite'),entry=spriteEntries.get(spriteId(actor));
    actor.dataset.pose=name;
    if(actor.dataset.avatar!=='v2'||!entry)return;
    const drawn=actor.officeShowPose&&!actor.dataset.resident&&(name==='standing'||name==='sitting')?actor.officeShowPose:name;
    const f=entry.frames.find(f=>f.name===((actor.dataset.resident==='pet'||entry.officeCompanion)?drawn+'-'+(actor.dataset.facing||'left'):drawn))||entry.frames.find(f=>f.name===name)||entry.frames[0];
    actor.officePivot=[f.pivot[0]/entry.cell[0],f.pivot[1]/entry.cell[1]];
    if(actor.dataset.resident){const bounds=HaniBuildingScene.residents.bounds(actor.dataset.person,name);actor.officeArtBounds=bounds.map((v,i)=>v/entry.cell[i%2]);actor.style.setProperty('--resident-top',String(bounds[1]/entry.cell[1]))}
    sprite.style.backgroundPosition=(f.rect[0]/(entry.atlas[0]-entry.cell[0])*100)+'% '+(f.rect[1]/(entry.atlas[1]-entry.cell[1])*100)+'%';
    actor.style.setProperty('--actor-pivot-x',String(-f.pivot[0]/entry.cell[0]));actor.style.setProperty('--actor-pivot-y',String(-f.pivot[1]/entry.cell[1]));
    actor.style.setProperty('--idle-pivot-x',(f.pivot[0]/entry.cell[0]*100)+'%');actor.style.setProperty('--idle-pivot-y',(f.pivot[1]/entry.cell[1]*100)+'%');
  }
  function loadSprite(actor,onLoad){
    const id=spriteId(actor),entry=spriteEntries.get(id),sprite=actor.querySelector('.hani-office-sprite');if(!entry)return;
    if(actor.officeSpriteRequest===id)return;actor.officeSpriteRequest=id;
    if(!spriteCache.has(id))spriteCache.set(id,(async()=>{
      for(const candidate of [hdEntries.get(id),entry].filter(Boolean)){
        const ok=await new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=HaniBuildingScene.spriteSource(id,candidate)});
        if(ok)return candidate;
      }
      return null;
    })());
    spriteCache.get(id).then(loaded=>{if(!loaded)return;spriteEntries.set(id,loaded);actor.style.setProperty('--idle-pivot-x',(loaded.frames[0].pivot[0]/loaded.cell[0]*100)+'%');actor.style.setProperty('--idle-pivot-y',(loaded.frames[0].pivot[1]/loaded.cell[1]*100)+'%');actor.dataset.avatar='v2';actor.dataset.spriteScale=String(loaded.scale||1);actor.style.setProperty('--sprite-ratio',String(loaded.cell[0]/loaded.cell[1]));sprite.className='hani-office-sprite';sprite.style.backgroundImage='url("'+HaniBuildingScene.spriteSource(id,loaded)+'")';sprite.style.backgroundSize=(loaded.atlas[0]/loaded.cell[0]*100)+'% '+(loaded.atlas[1]/loaded.cell[1]*100)+'%';pose(actor,actor.dataset.pose||'sitting');onLoad?.()});
  }
  function finishTravel(actor){if(!actor.officeTravel)return;const {seat}=actor.officeTravel;actor.officeTravel=null;actor.officeAnchor=seat.anchor||seat.id;place(actor,[seat.x,seat.y]);pose(actor,seat.posture||'sitting')}
  function place(actor,position){moveActor(actor,position)}
  function moveActor(actor,position){
    actor.officePosition=position;
    actor.style.left=position[0]+'%';actor.style.top=position[1]+'%';
  }
  function clearMotion(actor){actor.officeReactions.reset();delete actor.dataset.motion;actor.style.setProperty('--step-bounce','0px');actor.style.setProperty('--step-lean','0deg')}
  function activityStatus(actor,full){
    if(actor.dataset.visitor==='true'&&!actor.officeTravel&&actor.dataset.walking!=='true'&&!['GOING','RETURNING'].includes(actor.dataset.behavior)&&/^(?:상담 대기 중|면접 대기 중… 두근)$/.test(full))return 'waiting';
    const leisure=/물 한 모금|쉬|휴식|수다|간식|커피|야식|메뉴|투표|저녁 뭐|인스타|음악|영화|산책|졸|약속|휴대폰|고양이 영상|기지개|스트레칭|하품|노래|플레이리스트|흥얼|사진첩|(?:오늘 찍은|여행) 사진|날씨|퇴근 시간|알람|물병|점심 후보|단백질 식단|잠깐 몸 풀기/;
    const workPhrase=/(?:고객 표현 쉬운 말로 바꾸는 중|어려운 용어 쉬운 말 퀴즈 중|다음 약속 준비물 적는 중|졸린 눈으로 문장 줄이는 중)$/;
    const deskNote=/^(?:영화 메모에 작은 별 그리는 중|알람 이름 짧게 바꾸는 중)$/.test(full);
    const everydayScene=/^scene-(?:meme|coffee-menu|snack-budget|watch-pick|travel-talk|roof-selfie)$/.test(actor.dataset.action||'');
    return actor.officeTravel||actor.dataset.walking==='true'||['GOING','RETURNING'].includes(actor.dataset.behavior)||full==='이동 중'?'moving':actor.dataset.called==='true'||actor.dataset.activity==='meeting'&&!everydayScene||/(?:상담(?: 받는)?|면접 (?:진행|보는)) 중$/.test(full)?'meeting':/^(?:visitor-host|report)-/.test(actor.dataset.place||'')||actor.dataset.activity==='visit'&&/택배|배달/.test(full)||/(?:급하게 (?:인스타 끄는|창 닫는)|회장님 질문 듣는|회장님께 화면 설명) 중$/.test(full)?'work':everydayScene||['rest','play'].includes(actor.dataset.activity)||/^(?:coffee|cafe|pantry|sofa|garden|terrace|window)-/.test(actor.dataset.place||'')||actor.dataset.zone==='lounge'&&!/^(?:task|errand)-/.test(actor.dataset.place||'')||!workPhrase.test(full)&&!deskNote&&leisure.test(full)?'rest':/야근/.test(full)?'night':'work';
  }
  const statusNames={work:'근무 중',rest:'휴식 중',waiting:'대기 중',meeting:'회의 중',moving:'이동 중',night:'야근 중'};
  const statusIcons={work:'💻',rest:'☕',waiting:'💬',meeting:'💬',moving:'🚶',night:'🌙'};
  function statusDot(actor){if(actor.dataset.resident){actor.dataset.status='resident';actor.setAttribute('aria-label',actor.dataset.name);return}const dot=actor.querySelector('.hani-office-status-dot'),full=actor.querySelector('.hani-office-status').dataset.full||'';actor.dataset.status=activityStatus(actor,full);dot.title=statusNames[actor.dataset.status];dot.setAttribute('aria-label',dot.title);actor.setAttribute('aria-label',`${actor.dataset.name}: ${dot.title} · ${full}`)}
  function label(actor,value,mood=false){
    const status=actor.querySelector('.hani-office-status'),icon=actor.querySelector('.hani-office-activity-icon'),compact=matchMedia('(max-width:600px)').matches;
    status.dataset.full=value;status.title=value;status.setAttribute('aria-label',value);actor.dataset.mood=String(mood);statusDot(actor);
    icon.textContent=actor.dataset.emoji||statusIcons[actor.dataset.status];icon.hidden=false;icon.title=value;
    status.textContent=icon.textContent+' '+HaniBuildingScene.labels.short(value,new Set(),actor.dataset.status,compact);
    if(actor.officeText)actor.officeText.textContent=value;
  }
  function headIcon(actor){
    const data=actor.dataset,line=data.line||'';
    if(actor.officeTravel||data.walking==='true'||['GOING','RETURNING'].includes(data.behavior))return '';
    if(data.emoji)return data.emoji;
    if(/(?:상담(?: 받는)? 중|상담 대기|면접)/.test(line))return '💬';
    if(/급하게 창 닫는 중|인스타/.test(line))return '📱';
    if(/커피|카페|Coffee/i.test(line))return '☕';
    if(/점심|식사|도시락|밥 먹|아침 먹|저녁 먹/.test(line))return '🍱';
    if(/옥상|정원|테라스/.test(line))return '🌿';
    if(/소파/.test(line))return '🛋️';
    if(data.called==='true'||data.activity==='meeting'&&activityStatus(actor,line)==='meeting'||/^meeting-/.test(data.place||'')||/회의(?:실| 중|하는| 참여| 진행)/.test(line))return '📋';
    if(/택배|배달/.test(line))return '📦';
    return '';
  }
  // Batch reset -> one geometry read per node -> pure packing -> batch commit.
  // Name and status travel together; actor coordinates and foot pivots never move.
  // 12/3 perf: the label packer measures every pill; skip it when none of its inputs changed since the last fit.
  // Positions count in half-percent steps so a small step does not repack every pill. Resize, font load and sprite load pass force=true.
  let labelSignature='';
  function labelInputs(){
    let s=(matchMedia('(max-width:600px)').matches?'c':'w')+(reduced?'r':'')+'|'+actorBubble.hidden+'|'+bubblePerson+'|'+!!(bubbleSelection?.kidsVisit||bubbleSelection?.staffChat||bubbleSelection?.groupScene);
    for(const [key,a]of actors)if(!a.hidden)s+='|'+key+':'+Math.round(parseFloat(a.style.left)*2)+','+Math.round(parseFloat(a.style.top)*2)+','+a.dataset.pose+','+a.dataset.status+','+a.dataset.name+','+a.dataset.avatar+','+a.dataset.sprite+','+a.dataset.speaking+','+(a.officeResidentState?.following?1:0)+','+(a.querySelector('.hani-office-status')?.dataset.full||'')+','+(a.querySelector('.hani-office-activity-icon')?.textContent||'');
    for(const node of root.querySelectorAll('.hani-desk-mascots:not([hidden]) .hani-desk-mascot[data-ready="true"]'))s+='|m'+node.style.cssText;
    return s;
  }
  function fitStatusLabels(force=false){
    const signature=labelInputs();if(force!==true&&signature===labelSignature)return;labelSignature=signature;
    const floor=map.getBoundingClientRect?.();if(!floor?.width){labelSignature='';return}
    const visible=[...actors.values()].filter(a=>!a.hidden),compact=matchMedia('(max-width:600px)').matches;
    const rows=visible.map(actor=>({actor,name:actor.querySelector('.hani-office-name'),status:actor.querySelector('.hani-office-status')}));
    const used=new Set();
    for(const {actor,name,status}of rows){
      if(actor.dataset.resident){
        const mascot=residentSlots.find(p=>p.id===actor.dataset.person)?.mascot,following=actor.officeResidentState?.following;
        const full=mascot?(following?'오늘의 동행 · ':'')+mascot:'',short=mascot?(following?(compact?'동행 · ':'오늘의 동행 · '):'')+mascot:'';
        actor.dataset.labelMode='name';actor.officeCompact.textContent=short;actor.officeCompact.style.display=mascot?'block':'';
        name.title=actor.dataset.name+(full?' · '+full:'');name.setAttribute('aria-label',name.title);if(mascot)actor.setAttribute('aria-label',name.title);
        name.hidden=false;name.style.visibility='';name.style.setProperty('--name-x','0px');name.style.setProperty('--name-y','0px');status.hidden=true;status.style.visibility='hidden';continue
      }
      statusDot(actor);
      actor.dataset.labelMode=compact?'pill':'separate';
      status.textContent=actor.querySelector('.hani-office-activity-icon').textContent+' '+HaniBuildingScene.labels.short(status.dataset.full,used,actor.dataset.status,compact);
      actor.officeCompact.textContent=compact?' · '+status.textContent:'';
      name.title=actor.dataset.name+' · '+status.dataset.full;name.setAttribute('aria-label',name.title);
      for(const [kind,node]of [['name',name],['status',status]]){node.style.setProperty('--'+kind+'-x','0px');node.style.setProperty('--'+kind+'-y','0px');node.style.visibility='';node.hidden=false;}
      status.hidden=compact;
    }
    // Reserve the full pet gesture envelope before the existing label packer runs.
    const groups=rows.map(({actor,name,status})=>{const box=HaniBuildingScene.motion.stableActorBox(actor),sprite=HaniBuildingScene.motion.stableSpriteBox(actor,box,reduced);if(actor.dataset.resident==='pet'&&!reduced){const pad=Math.max(4,sprite.height*.14);sprite.left-=pad;sprite.right+=pad;sprite.top-=pad;sprite.bottom+=pad;sprite.width+=pad*2;sprite.height+=pad*2}return {id:actor.dataset.person,compact,priority:HaniBuildingScene.labels.priority(actor.dataset),actor:actor.dataset.resident?sprite:box,sprite,name:name.getBoundingClientRect(),status:status.getBoundingClientRect()}});
    // Measure the same persistent slot without activity text, in one batch.
    // Keep full text in the slot/title/aria; CSS only hides the short activity.
    if(compact){
      for(const {actor}of rows)actor.dataset.labelMode='name';
      for(let i=0;i<rows.length;i++)groups[i].nameOnly=rows[i].name.getBoundingClientRect();
    }
    for(let i=0;i<rows.length;i++)if(rows[i].actor.dataset.resident)groups[i].nameOnly=groups[i].name;
    // Reserve the separate mascot owner's actual visible sprite boxes.
    const obstacles=[];
    if(compact&&!actorBubble.hidden&&(actors.get(bubblePerson)?.dataset.companion==='true'||bubbleSelection?.kidsVisit||bubbleSelection?.staffChat||bubbleSelection?.groupScene)){const b=actorBubble.getBoundingClientRect();if(b.width&&b.height)obstacles.push(b)}
    for(const node of root.querySelectorAll('.hani-desk-mascots:not([hidden]) .hani-desk-mascot[data-ready="true"]')){const r=HaniBuildingScene.motion.stableMascotBox(node,floor);if(r.width&&r.height)obstacles.push(r)}
    const placements=HaniBuildingScene.labels.place(floor,groups,obstacles);
    for(const {actor}of rows)if(compact||actor.dataset.resident)actor.dataset.labelMode=actor.dataset.resident?'name':placements.get(actor.dataset.person)?.dot?'dot':placements.get(actor.dataset.person)?.mode||'pill';
    for(let i=0;i<rows.length;i++)for(const kind of ['name','status']){
      if(rows[i].actor.dataset.resident&&kind==='status'){rows[i][kind].officeLabelPlacement=null;continue}
      const node=rows[i][kind],base=compact&&placements.get(groups[i].id)?.dot?node.getBoundingClientRect():compact&&placements.get(groups[i].id)?.mode==='name'&&kind==='name'?groups[i].nameOnly:groups[i][kind],p=rows[i].actor.dataset.resident&&placements.get(groups[i].id)?.dot?null:placements.get(groups[i].id)?.[kind];
      node.officeLabelPlacement=p?{dx:p.left-base.left,dy:p.top-base.top}:null;node.style.visibility=p?'':'hidden';
      if(p){node.style.setProperty('--'+kind+'-x',(p.left-base.left)+'px');node.style.setProperty('--'+kind+'-y',(p.top-base.top)+'px')}
    }
    // PC bubble exclusion reuses this batch's sprite and final label boxes; zero extra layout reads.
    if(!compact)for(let i=0;i<rows.length;i++){
      const group=groups[i],p=placements.get(group.id),boxes=[group.actor,group.sprite,p?.name?{...p.name,width:group.name.width,height:group.name.height}:null,p?.status?{...p.status,width:group.status.width,height:group.status.height}:null].filter(Boolean);
      rows[i].actor.officeBubbleBox={left:Math.min(...boxes.map(b=>b.left))-floor.left,right:Math.max(...boxes.map(b=>b.left+b.width))-floor.left,top:Math.min(...boxes.map(b=>b.top))-floor.top,bottom:Math.max(...boxes.map(b=>b.top+b.height))-floor.top};
      const cached=actorBubble.officeFollow;
      if(!actorBubble.hidden&&cached?.person===group.id){cached.pcBox=rows[i].actor.officeBubbleBox;cached.position=rows[i].actor.officePosition?.slice()||[0,0];cached.left=group.actor.left-floor.left+group.actor.width/2-cached.bw/2;fitBubble(true)}
    }
    // Readiness is committed only after every label's offset and visibility.
    map.dataset.labelsReady=map.dataset.floor;map.dataset.labelsAt=String(Date.now());
  }
  if(buildingChairmanSlot())people.push(['seongmin','회장님',null,0]);
  // Two persistent 1F guest slots, never recreated during a visit.
  if(HaniBuildingScene.scheduler)people.push(['visitor','방문객',null,0],['visitor-2','방문객',null,0]);
  function buildingChairmanSlot(){return HaniBuildingScene.scheduler?.slot('ceo-reserved')}
  for(const [key,name,group,row] of [...people,...residentSlots.map(p=>[p.id,p.name,null,0])]){
    const actor=document.createElement("div");actor.className="hani-office-actor";actor.dataset.person=key;actor.dataset.name=name;actor.dataset.seat=residentSlots.some(p=>p.id===key)?'':(HaniBuildingScene.homeSeat(key)||buildingChairmanSlot()).id;actor.dataset.spot="seat";actor.officeReactions=HaniBuildingScene.motion.createReactions();
    const resident=residentSlots.find(p=>p.id===key);if(resident){actor.dataset.resident=resident.pet?'pet':resident.kid?'kid':'npc';if(resident.post){actor.dataset.post=resident.post;actor.style.setProperty('--post-cut',resident.postCut+'cqw')}if(resident.companion)actor.dataset.companion='true';actor.dataset.sprite=resident.sprite;actor.hidden=true}
    if(resident?.pet){const heart=document.createElement('span');heart.className='hani-office-pet-heart';heart.setAttribute('aria-hidden','true');heart.hidden=true;actor.append(heart);actor.officeHeart=heart}
    const emote=document.createElement('span');emote.className='hani-office-emote';emote.setAttribute('aria-hidden','true');emote.hidden=true;actor.append(emote);actor.officeEmote=emote;
    const sprite=document.createElement('div');sprite.className='hani-office-sprite';sprite.dataset.row=String(row);actor.officeLegacy={group,row};
    const status=document.createElement('span');status.className='hani-office-status';const tag=document.createElement('small');tag.className='hani-office-name';
    const dot=document.createElement('span'),icon=document.createElement('span'),tagName=document.createElement('span'),compactLine=document.createElement('span');dot.className='hani-office-status-dot';dot.setAttribute('role','img');icon.className='hani-office-activity-icon';icon.setAttribute('aria-hidden','true');icon.hidden=true;compactLine.className='hani-office-compact-line';tagName.textContent=name.split(' · ').at(-1);tag.append(dot,icon,tagName,compactLine);actor.officeName=tagName;actor.officeCompact=compactLine;
    const member=key==='seongmin'?window.HaniOrganizationRoster?.chairman:window.HaniOrganizationRoster?.people.find(p=>p.id===key),team=window.HaniOrganizationRoster?.teams.find(t=>t.id===member?.team);
    actor.dataset.team=member?.team||'';
    if(team){tag.style.setProperty('--office-team',team.color);tag.style.setProperty('--office-team-tint',team.tint)}
    const rank=document.createElement('span');rank.className='hani-office-rank';rank.textContent=key==='seongmin'?'':member?.rank?' '+member.rank:'';tagName.after(rank);
    const prop=document.createElement('span');prop.className='hani-office-prop';prop.setAttribute('aria-hidden','true');actor.append(sprite,tag,status,prop);actor.setAttribute('role','button');actor.tabIndex=0;actor.dataset.avatar='pending';actorLayer.append(actor);actors.set(key,actor);
    let idleHash=2166136261;for(const ch of 'idle-motion|'+key)idleHash=Math.imul(idleHash^ch.charCodeAt(0),16777619);const rhythm=idleHash>>>0;actor.style.setProperty('--idle-duration',(3.4+rhythm%29/10)+'s');actor.style.setProperty('--idle-delay',(-(1+rhythm%66)/10)+'s');
  }
  // One scene host; actors remain mounted and only their floor/position changes.
  const building=HaniBuildingScene,tabs=root.querySelector(".hani-building-tabs"),floorLabel=document.createElement("span"),overflowChip=document.createElement("span"),floorButtons=new Map(),backgroundCache=new Map();
  tabs.style.setProperty('--hani-floor-cols',String(building.floors.length));
  const roster=document.createElement("ul");roster.className="hani-building-roster";roster.setAttribute("aria-label","현재 층 직원과 활동");root.querySelector(".hani-office-scroll").after(roster);for(const actor of actors.values()){const row=document.createElement("li"),name=document.createElement("b"),text=document.createElement("span");name.textContent=actor.dataset.name;row.append(name,text);if(!actor.dataset.resident)roster.append(row);actor.officeRow=row;actor.officeRowName=name;actor.officeText=text}
  const BUBBLE_AVATAR_IDS=Object.freeze(['hani','yuna','mir','seoyun','dohyun','serin','yuri','arin','gaeun','jieun','haru','naeun','hina','minji','sooyeon','sua','taeo','hyejin','ieum','daon','yoonseul']);
  const actorBubble=document.createElement('div'),bubbleHead=document.createElement('div'),bubbleAvatar=document.createElement('span'),bubbleName=document.createElement('b'),bubbleRole=document.createElement('small'),bubblePlace=document.createElement('span'),bubbleLine=document.createElement('p'),bubbleSay=document.createElement('span'),bubbleQuote=document.createElement('small'),profileLink=document.createElement('a'),bubbleSprite=document.createElement('div'),bubbleClose=document.createElement('button');
  actorBubble.className='hani-office-character-bubble';actorBubble.hidden=true;actorBubble.setAttribute('aria-live','polite');actorBubble.setAttribute('aria-atomic','false');
  bubbleHead.className='hani-office-bubble-head';bubbleAvatar.className='hani-office-bubble-avatar';bubbleAvatar.setAttribute('aria-hidden','true');bubbleAvatar.hidden=true;bubbleName.className='hani-office-bubble-name';bubbleRole.className='hani-office-bubble-role';bubbleRole.hidden=true;bubblePlace.className='hani-office-bubble-place';bubblePlace.hidden=true;bubbleHead.append(bubbleAvatar,bubbleName,bubbleRole,bubblePlace);
  bubbleLine.setAttribute('aria-atomic','true');bubbleSay.className='hani-office-bubble-say';bubbleQuote.className='hani-office-bubble-quote';bubbleQuote.hidden=true;bubbleLine.append(bubbleSay,bubbleQuote);
  profileLink.setAttribute('aria-live','off');profileLink.textContent='프로필 보기';profileLink.href='#organization/people';bubbleSprite.className='hani-office-bubble-sprite';bubbleSprite.hidden=true;bubbleSprite.setAttribute('aria-hidden','true');bubbleClose.type='button';bubbleClose.className='hani-office-bubble-close';bubbleClose.textContent='✕';bubbleClose.setAttribute('aria-label','말풍선 닫기');actorBubble.append(bubbleHead,bubbleLine,profileLink,bubbleSprite,bubbleClose);actorBubble.onclick=event=>{if(!profileLink.contains(event.target))closeBubble(true,true)};map.append(actorBubble);
  function syncBubbleHead(){bubbleHead.hidden=bubbleAvatar.hidden&&bubbleName.hidden&&bubbleRole.hidden&&bubblePlace.hidden}
  function setBubbleText(text){
    const full=String(text??'');
    bubbleLine.dataset.full=full;
    const parts=full.split(' · ');
    if(parts.length>=3){
      bubbleName.textContent=parts[0];bubbleName.hidden=false;
      bubbleSay.textContent=parts.slice(1,-1).join(' · ');
      bubbleQuote.textContent='"'+parts[parts.length-1]+'"';bubbleQuote.hidden=false;
    }else if(parts.length===2){
      bubbleName.textContent=parts[0];bubbleName.hidden=false;
      bubbleSay.textContent=parts[1];
      bubbleQuote.textContent='';bubbleQuote.hidden=true;
    }else{
      bubbleName.textContent='';bubbleName.hidden=true;
      bubbleSay.textContent=full;
      bubbleQuote.textContent='';bubbleQuote.hidden=true;
    }
    syncBubbleHead();
  }
  function bubblePlaceEmoji(kind,placeId,roomId,label){
    const k=String(kind||''),pid=String(placeId||''),rm=String(roomId||''),txt=String(label||'');
    if(k==='coffee'||k==='cafe'||/카페|커피/.test(txt))return '☕';
    if(k==='garden'||k==='terrace'||/옥상|정원|테라스/.test(txt))return '🌿';
    if(k==='sofa'||/소파/.test(txt))return '🛋️';
    if(k==='window'||/창가/.test(txt))return '🪟';
    if(k==='fitness'||rm==='fitness'||/fit/.test(pid)||/피트니스|운동/.test(txt))return '🏃';
    if(k==='cinema'||/cinema/.test(pid)||/시네마/.test(txt))return '🍿';
    if(k==='library'||/read|study|book|library/.test(pid)||rm==='library_cinema'||/도서관/.test(txt))return '📚';
    return '';
  }
  function syncBubbleMeta(id){
    const hasAvatar=!!id&&BUBBLE_AVATAR_IDS.includes(id);
    bubbleAvatar.hidden=!hasAvatar;
    if(hasAvatar){const bgUrl=`url("assets/profiles/thumb/hani-profile-${id}-128.webp")`;if(bubbleAvatar.style.backgroundImage!==bgUrl)bubbleAvatar.style.backgroundImage=bgUrl}
    const role=id?window.HaniOrganizationRoster?.people?.find(p=>p.id===id)?.rank||'':'';
    bubbleRole.textContent=role;bubbleRole.hidden=!role;
    const entry=id?(floorSnapshot?.entries||floorSnapshot?.floors?.flatMap(f=>f.people)||[]).find(p=>p.id===id):null;
    if(entry?.state==='AT_PLACE'){
      const place=(entry.placeId&&building.places.find(c=>c.id===entry.placeId))||(entry.targetAnchor&&building.places.find(c=>c.slots?.includes(entry.targetAnchor)))||null;
      const anchor=entry.targetAnchor?building.anchors.get(entry.targetAnchor):null;
      const room=building.floorRegistry.get(entry.floor||anchor?.floor)?.rooms?.find(r=>r.id===(place?.room||anchor?.room));
      const pid=entry.placeId||place?.id||'';
      const label=(place?.name||'').replace(/(으)?로$/,'')||(/cinema/.test(pid)?'시네마':/read|study|book|library/.test(pid)?'도서관':(room?.label||anchor?.label||'').split(' · ')[0]);
      if(label){
        const icon=bubblePlaceEmoji(place?.kind,pid,place?.room||anchor?.room,label);
        bubblePlace.textContent=icon&&!label.startsWith(icon)?icon+' '+label:label;
        bubblePlace.hidden=false;
      }else{bubblePlace.textContent='';bubblePlace.hidden=true}
    }else{bubblePlace.textContent='';bubblePlace.hidden=true}
    syncBubbleHead();
  }
  const affinity=createOfficeAffinity();window.HaniOfficeAffinity=Object.freeze({get:affinity.get});
  const affinityRow=document.createElement('small'),affinityFloat=document.createElement('span');
  affinityRow.className='hani-office-affinity';affinityRow.hidden=true;
  affinityFloat.className='hani-office-affinity-float';affinityFloat.setAttribute('aria-hidden','true');affinityFloat.textContent='+1 ♡';affinityFloat.hidden=true;
  actorBubble.append(affinityRow,affinityFloat);
  function showAffinity(id,result=null){
    const info=affinity.get(id),actor=actors.get(id),known=actor?actor.dataset.companion!=='true'&&(actor.dataset.resident==='pet'||(!actor.dataset.resident&&actor.dataset.visitor!=='true'&&id!=='seongmin')):id==='iseul'||id==='eunha';
    affinityRow.hidden=!known;affinityFloat.hidden=!result?.added;actorBubble.dataset.vip=String(known&&info.level>=4);
    if(!known)return;
    affinityRow.textContent=(actor?.dataset.name||(id==='eunha'?'은하':'이슬'))+' · Lv'+info.level+' '+info.name+' '+info.hearts;
    affinityFloat.dataset.beat=affinityFloat.dataset.beat==='a'?'b':'a';
  }
  // S2 (12/6): staff at affinity Lv4+ get a starred bubble, greet the walking chairman first, and once a KST day may whisper one harmless line about a colleague. Reads affinity only; nothing stored.
  const VIP_WHISPERS=Object.freeze({hani:Object.freeze(["서윤이는 설계가 막히면 보라색 펜을 굴려요♡","가은 비서님은 빈 회의실 의자 각도까지 맞춰둬요♡","나은이는 책상 위 꽃병 물을 갈며 혼잣말을 해요♡","미르는 조용할 때 유리구슬을 손바닥에 굴려 보더라♡"]),gaeun:Object.freeze(["하니 전무님은 좋은 생각이 나면 메모지부터 뜯어요.","이음 사원님은 파일철 색인을 자로 잰 듯이 맞춰요.","유나 사원님은 긴장하면 클립보드를 꼭 안고 있어요.","민지 대리님은 복도 빛이 좋으면 카메라부터 꺼내요."]),yuna:Object.freeze(["가은 비서님은 메모지 모서리가 접히면 바로 펴셔요!","지은 부장님은 서랍 속에 달콤한 귤을 몰래 챙겨두셔요!","도연 선임님 머그컵 받침엔 귀여운 버그 그림 있어요!","이슬 바리스타님 앞치마 주머니엔 하트 메모가 있어요!"]),jieun:Object.freeze(["하루 대리님 서랍엔 예쁜 포장지가 반듯하게 모여요.","다온 사원님은 메모지 끝을 꼭 조금 접어두더라고요.","수아 과장님은 문서 끝에 작은 꽃 낙서를 남긴대요.","채원 매니저님은 볼펜 뚜껑을 딸깍이며 정리한대요."]),haru:Object.freeze(["지은 부장님 책상 화분 이름은 꾸준함이라고 하더군요.","나은 차장님은 찻잔을 따뜻하게 데우고 나서 차를 우리세요.","민지 대리님은 책상에 좋아하는 영화 엽서를 꽂아둬요.","은하 바리스타님은 카페 조명을 은은하게 낮추는 걸 좋아한대요."]),naeun:Object.freeze(["히나 과장님 필통 속엔 반짝이는 별 스티커가 가득해요!","수아 과장님은 집중할수록 의자 끝에 살짝 당겨 앉아요.","수연 주임님은 운동화 끈을 아주 단단히 매고 다녀요~","윤슬 사원님은 책갈피마다 작은 별자리 그림을 그려둬요."]),hina:Object.freeze(["윤슬 사원님은 책방에 가면 표지 색깔부터 구경한대용♡","세린 연구원님은 신나면 손뼉을 살짝 치면서 메모해용!","아린 선임님 스케치북엔 귀여운 말풍선 그림이 가득해용♡","하니 전무님은 기분 좋으면 펜을 톡톡 두드리셔용♡"]),minji:Object.freeze(["수연 주임님은 영화 볼 때 맘에 든 대사를 수첩에 적어요!","유나 사원님은 몰래 거울을 보며 인사 연습을 하더라고요!","아린 선임님은 예쁜 색연필을 무지개 순서로 꽂아둬요.","이음 사원님은 기록장 맨 뒷장에 비밀 스티커를 붙여요."]),sooyeon:Object.freeze(["민지 대리님은 답사 가면 풍경 소리까지 녹음해 두더라고요!","하루 대리님은 컵 손잡이 각도까지 편한 걸로 고른대요!","미르님은 창가에 서서 먼 풍경을 가만히 바라보더라고요!","이슬님은 라떼 위에 하트를 그리며 환하게 웃으시더라고요!"]),sua:Object.freeze(["채원 매니저님 메모지엔 은근히 귀여운 농담이 숨어 있어요ㅎㅎ","지은 부장님은 서류 모서리를 손끝으로 반듯하게 맞춰요ㅎㅎ","다온 사원님은 태블릿 뒤에 작은 클로버 스티커를 붙였대요.","가은 비서님은 로비 꽃병 방향을 슬쩍 바꿔 놓으시더라고요ㅎㅎ"]),taeo:Object.freeze(["수아 과장님은 중요한 서류를 묶을 때 예쁜 집게를 고릅니다.","다온 사원님은 반대 근거를 꼭 다른 색 펜으로 적더군요.","서윤 리드님은 키보드 치기 전에 손목을 가볍게 풉니다.","유리 책임님은 사소한 메모도 체크박스를 그려서 지웁니다."]),seoyun:Object.freeze(["도연 선임님은 집중할 때 모니터 앞에 커피잔을 딱 맞춰둬요💜","세린 연구원님은 좋은 가설이 뜨면 포스트잇을 잔뜩 붙여요💜","유리 책임님은 몰래 책상 위에 귀여운 지우개를 모아둬요.","아린 선임님이 제 모니터 옆에 작은 별을 붙여줬어요💜"]),dohyun:Object.freeze(["서윤 리드님은 조용할 때 키보드 타건음이 참 일정해요☕","유리 책임님은 검수 끝난 메모를 반듯하게 접어 두더군요.","세린 연구원님 노트 여백엔 귀여운 그래프 낙서가 많아요.","채원 매니저님은 농담할 때도 표정이 아주 진지하시더군요☕"]),serin:Object.freeze(["도연 선임님은 테스트 통과하면 혼자 작게 주먹을 쥐어요!!✨","유리 책임님은 본인 책상 낙서엔 검사표를 안 붙인대요!!✨","윤슬 사원님은 책 속 재밌는 구절마다 색깔 탭을 붙여요!!📊","이음 사원님은 서류 철마다 파스텔 색인표를 예쁘게 달아둬요!"]),yuri:Object.freeze(["아린 선임님은 여백을 살리려고 책상도 비워 두고 씁니다.","서윤 리드님은 작은 수정도 노트에 손글씨로 먼저 적습니다.","도연 선임님은 배포가 끝나면 열려 있던 창부터 닫습니다.","세린 연구원님은 표가 완성되면 형광펜으로 밑줄을 긋습니다✅"]),arin:Object.freeze(["유리 책임님은 책상 위 펜을 간격 맞춰 나란히 둬요✨","서윤 리드님은 연한 보라색 포스트잇만 골라 써요🎨","은하 바리스타님 앞치마엔 작은 별 자수가 반짝거려요✨","히나 과장님은 귀여운 도장을 보물처럼 모아 두시더라고요🎨"]),daon:Object.freeze(["하루 대리님은 물건 고를 때 마감 상태부터 꼼꼼히 살피세요…","채원 매니저님은 긴 메모도 줄 맞춰 반듯하게 적어두셔요.","윤슬 사원님은 책 냄새를 맡으며 기분 좋게 웃곤 해요…","지은 부장님은 결론 없는 잡담도 끝까지 들어주시더라고요😅"]),yoonseul:Object.freeze(["히나 과장님은 단어장 모서리에 작은 리본을 그리시더라고요📚","하루 대리님은 책 읽을 때 가죽 책갈피를 꼭 챙기시네요🔖","다온 사원님은 필기할 때 노트를 반듯하게 각 맞춰 써요📚","은하 바리스타님은 조용히 책 읽는 손님을 반기시더라고요🔖"]),mir:Object.freeze(["하니는 아이디어가 떠오르면 창가에서 혼자 고개를 끄덕이더라.","유나는 복도 걸을 때 혼자 작게 구호를 외치나 봐, 헤헤.","이음은 흩어진 쪽지를 보면 기어코 짝을 맞춰 이어 주더라.","수연은 지도를 펼치면 답사 루트부터 쓱 그리더라, 헤헤."]),ieum:Object.freeze(["하니 전무님은 완료된 안건 옆에 작은 하트를 그려 넣어요.","서윤 선배는 제 기록장 앞표지 안에 응원 문구를 적어줬어요.","가은 비서님은 수첩 가름끈 색깔을 일정 종류별로 꽂아둬요.","미르님은 복도 끝 전구 빛을 가만히 올려다보더라고요."]),iseul:Object.freeze(["나은 차장님은 텀블러에 예쁜 꽃 스티커를 붙여 오셨어요.","하루 대리님은 원두 봉투 클립을 아주 야무지게 접어 꽂아요.","은하 바리스타님은 교대할 때 원두 통을 꼭 꽉 채워 두고 가요.","민지 대리님은 카페 조명이 예쁠 때마다 머그잔을 찍어가요."]),eunha:Object.freeze(["이슬 바리스타님은 원두를 볶을 때마다 콧노래를 흥얼거려요.","미르님은 조용한 카페 카운터 앞에서 멍하니 잔을 바라봐요…","도연 선임님은 커피를 받고 나면 고개를 끄덕이며 인사해요.","유나 사원님은 카페에 오면 메뉴판을 끝까지 정독하더라고요."])});
  function vipWhisperFor(id,now,seen){
    const day=new Date(now+32400000).toISOString().slice(0,10),key=day+'|'+id,list=VIP_WHISPERS[id];
    if(!list?.length||seen.has(key))return null;
    for(const k of seen)if(!k.startsWith(day+'|'))seen.delete(k);
    seen.add(key);
    let seed=2166136261;for(const c of key+'|whisper')seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
    return seed%3===0?null:list[(seed>>>8)%list.length];
  }
  const vipWhispered=new Set();
  function vipLine(id,result){const whisper=result.added&&!result.up&&result.level>=4?vipWhisperFor(id,Date.now(),vipWhispered):null;return whisper?'🤫 회장님한테만 말하는데요… '+whisper:result.line}
  function tapActor(actor,event){
    if(actor.hidden||!sceneVisible()||document.getElementById('app')?.classList.contains('login-locked'))return;
    openBubble(actor,false,event);
  }
  const tapLines=building.tapLines.create(building.canon?.people||window.HaniOrganizationRoster?.people||[]);
  let bubblePerson=null,bubbleSerial=0,bubbleSelection=null,pendingTap=null,cancelled=new Set(),cancelledDay='',meetingStartedAt=0;
  let bubbleTimer=null,lastBubbleTap=-Infinity,autoBubbleEntry=true;
  const autoBubbleFloors=new Map();
  function clearBubbleTimer(){if(bubbleTimer!==null)globalThis.clearTimeout?.(bubbleTimer);bubbleTimer=null}
  function queueBubbleTimer(fn,ms){clearBubbleTimer();bubbleTimer=setTimeout(fn,ms)}
  function bubbleDuration(ms=3000){return globalThis.innerWidth<=480?Math.max(5000,ms):ms}
  function autoBubbleQuiet(){return reduced||document.hidden||!sceneVisible()||!actorBubble.hidden||Date.now()-lastBubbleTap<5000||!document.getElementById('app')||document.getElementById('app').classList.contains('login-locked')}
  function scheduleFloorBubble(){
    if(staffChats?.current()||floorSnapshot?.groupScene)return;
    if(!autoBubbleEntry||map.dataset.art==='loading'||!sceneVisible())return;
    autoBubbleEntry=false;
    if(autoBubbleQuiet()||Date.now()-(autoBubbleFloors.get(activeFloor)??-Infinity)<60000&&!recordNote())return;
    const floor=activeFloor,serial=bubbleSerial;
    queueBubbleTimer(()=>{
      if(serial!==bubbleSerial||floor!==activeFloor)return;
      bubbleTimer=null;
      const note=recordNote();
      if(autoBubbleQuiet()||Date.now()-(autoBubbleFloors.get(floor)??-Infinity)<60000&&!note)return;
      if(note){copierNoted.set(floor,note.key);autoBubbleFloors.set(floor,Date.now());showBubble(note.actor,{speaker:note.actor.dataset.person,line:note.line,record:true},4500,true);return}
      const eligible=[...actors.values()].filter(actor=>!actor.hidden&&!actor.officeTravel&&actor.dataset.walking!=='true'&&!actor.dataset.pose?.startsWith('walk')&&actor.querySelector('.hani-office-prop').textContent.trim());
      const preferred=eligible.filter(actor=>['💬','📱'].includes(actor.querySelector('.hani-office-prop').textContent.trim()));
      const pool=(preferred.length?preferred:eligible).sort((a,b)=>a.dataset.person.localeCompare(b.dataset.person));
      if(!pool.length)return;
      const day=new Date(Date.now()+32400000).toISOString().slice(0,10);
      let seed=0;for(const char of day+'|'+floor)seed=(seed*31+char.charCodeAt(0))>>>0;
      autoBubbleFloors.set(floor,Date.now());openBubble(pool[seed%pool.length],true);
    },450);
  }
  function cancelScheduledDuringMeeting(now=new Date()){
    if(!meeting||!building.scheduler)return;
    const day=new Date(now.getTime()+32400000).toISOString().slice(0,10),midnight=Date.parse(day+'T00:00:00+09:00');
    const presence=officePresence.read();
    for(const event of building.scheduler.plan(day,presence))if(midnight+event.start*1000<=now.getTime()&&midnight+event.end*1000>=meetingStartedAt)cancelled.add(event.id);
  }
  function actionRunning(actor){return meeting||!!actor.officeTravel||actor.dataset.walking==='true'||!!actor.dataset.event||actor.dataset.action&&actor.dataset.action!=='base-work'}
  function bubbleText(actor){
    if(bubbleSelection?.kidsVisit||bubbleSelection?.staffChat||bubbleSelection?.groupScene)return bubbleSelection.name+' · '+bubbleSelection.line;
    if(bubbleSelection?.affinity||bubbleSelection?.record)return actor.dataset.name+' · '+bubbleSelection.line;
    if(actor.dataset.resident)return actor.dataset.name+' · '+(bubbleSelection?.line||actor.dataset.line);
    if(bubbleSelection&&(bubbleSelection.drama||bubbleSelection.ownerEvent||!actionRunning(actor))){const speaker=actors.get(bubbleSelection.speaker);return (speaker?.dataset.name||actor.dataset.name)+' · '+actor.querySelector('.hani-office-status').dataset.full+' · '+bubbleSelection.line}
    return actor.dataset.name+' · '+statusNames[actor.dataset.status]+' · '+actor.querySelector('.hani-office-status').dataset.full;
  }
  // A bubble without a staff owner (barista counter, queen frame) sits above this element.
  let bubbleAnchor=null;
  function baristaSpot(id){const npc=actors.get('npc-barista-'+id);return npc&&!npc.hidden?npc:baristaButton}
  function anchorBubble(element){bubbleAnchor=element;actorBubble.hidden=false;fitBubble()}
  // Keep the tail under the speaker when the bubble is pushed in from the map edge.
  function tailBubble(center,width){actorBubble.style.setProperty('--bubble-tail',Math.round(Math.max(16,Math.min(width-34,center-8)))+'px')}
  function fitBubble(follow=false){
    const cached=actorBubble.officeFollow,personNow=actors.get(bubblePerson);
    if(follow){
      if(actorBubble.hidden||!cached||cached.person!==bubblePerson||!personNow?.officePosition)return;
      const [x,y]=personNow.officePosition,dy=(y-cached.position[1])*cached.height/100,left=Math.max(4,Math.min(cached.width-cached.bw-(cached.pcBox?6:4),cached.left+(x-cached.position[0])*cached.width/100)),above=(cached.pcBox?.top??0)+dy-cached.bh-6,top=cached.pcBox?(above>=4?above:cached.pcBox.bottom+dy+6):Math.max(4,Math.min(cached.height-cached.bh-4,cached.top+dy));
      if(actorBubble.style.left!==left+'px'){actorBubble.style.left=left+'px';tailBubble(cached.left+(x-cached.position[0])*cached.width/100+cached.bw/2-left,cached.bw)}if(actorBubble.style.top!==top+'px')actorBubble.style.top=top+'px';return;
    }
    if(actorBubble.hidden)return;
    // Fix PC shrink-to-fit width before the existing read batch; moving the slot must not rewrap its text.
    const compact=matchMedia('(max-width:600px)').matches;actorBubble.style.width=compact?'':'max-content';
    const person=bubblePerson===null?bubbleAnchor:actors.get(bubblePerson),floor=map.getBoundingClientRect?.();
    if(actorBubble.dataset.zoom==='true'&&floor?.height)actorBubble.style.setProperty('--bubble-max-height',Math.max(0,floor.height-8)+'px');
    const bubble=actorBubble.getBoundingClientRect?.(),actor=person?.getBoundingClientRect?person.dataset.person?building.motion.stableActorBox(person):person.getBoundingClientRect():null;
    if(!floor?.width||!bubble?.width||!actor)return;
    const left=Math.max(4,Math.min(floor.width-bubble.width-(compact?4:6),actor.left-floor.left+actor.width/2-bubble.width/2));
    const pcBox=compact?null:person.officeBubbleBox,above=(pcBox?.top??actor.top-floor.top)-bubble.height-6;
    const top=pcBox?(above>=4?above:pcBox.bottom+6):Math.max(4,Math.min(floor.height-bubble.height-4,actor.top-floor.top-bubble.height-6));
    actorBubble.officeFollow={person:bubblePerson,position:person.officePosition?.slice()||[0,0],left:actor.left-floor.left+actor.width/2-bubble.width/2,top:actor.top-floor.top-bubble.height-6,width:floor.width,height:floor.height,bw:bubble.width,bh:bubble.height,pcBox};
    actorBubble.style.left=left+'px';actorBubble.style.top=top+'px';tailBubble(actor.left-floor.left+actor.width/2-left,bubble.width);
  }
  function closeBubble(clearPending=true,explicit=false){
    if(explicit){
      kidsVisits.cancel(new Date());staffChats?.cancel(new Date());
      lastBubbleTap=Date.now();autoBubbleEntry=false;
      // A viewer dismissal also consumes this automatic trio window. Otherwise
      // the next 100ms resident sample can immediately reopen the same bubble.
      const clock=building.residents.clock(new Date());root.officeTrioBeat=clock.day+'|'+Math.floor(clock.seconds/120);
    }
    clearBubbleTimer();affinityRow.hidden=true;affinityFloat.hidden=true;actorBubble.dataset.vip='false';bubbleSerial++;bubblePerson=null;bubbleAnchor=null;bubbleSelection=null;if(clearPending)pendingTap=null;actorBubble.hidden=true;for(const actor of actors.values())actor.dataset.speaking='false';fitStatusLabels();
    if(baristaAwake){baristaAwake=false;updateBarista()}
  }
  function updateBubbleSprite(actor,automatic){
    const sprite=actor.querySelector('.hani-office-sprite'),entry=spriteEntries.get(spriteId(actor));
    const ready=!automatic&&actor.dataset.avatar==='v2'&&entry&&sprite?.style.backgroundImage&&sprite.style.backgroundImage!=='none';
    bubbleSprite.hidden=!ready;actorBubble.dataset.zoom=String(!!ready);
    if(!ready)return;
    // Copy the loaded atlas and its current frame; never load or advance a sprite here.
    for(const property of ['backgroundImage','backgroundSize','backgroundPosition'])bubbleSprite.style[property]=sprite.style[property];
    bubbleSprite.style.setProperty('--bubble-sprite-ratio',String(entry.cell[0]/entry.cell[1]));
    bubbleSprite.dataset.pose=actor.dataset.pose;
  }
  function showBubble(actor,selection,duration=3000,automatic=false){showAffinity(actor.dataset.person,selection?.affinity||(!automatic?actor.officeAffinityTap:null));actor.officeAffinityTap=null;bubblePerson=actor.dataset.person;bubbleSelection=selection;updateBubbleSprite(actor,automatic);actorBubble.hidden=false;setBubbleText(bubbleText(actor));syncBubbleMeta(bubblePerson);profileLink.href='#organization/people/'+bubblePerson;profileLink.hidden=!!actor.dataset.resident||actors.get(bubblePerson)?.dataset.visitor==='true';for(const a of actors.values())a.dataset.speaking=String(a===actor);if(actor.dataset.companion==='true'&&matchMedia('(max-width:600px)').matches){fitBubble();fitStatusLabels()}else{fitStatusLabels();fitBubble()}const serial=++bubbleSerial;queueBubbleTimer(()=>{if(serial===bubbleSerial){bubbleTimer=null;const next=selection?.residentTrio?.lines[selection.trioIndex+1],speaker=next&&actors.get(next.id);if(speaker&&!speaker.hidden&&selection.residentTrio.key===building.residents.clock(new Date()).day+'|'+Math.floor(building.residents.clock(new Date()).seconds/900))showBubble(speaker,{speaker:next.id,line:next.line,resident:true,residentTrio:selection.residentTrio,trioIndex:selection.trioIndex+1},duration,automatic);else closeBubble(globalThis.innerWidth<=480)}},selection?.kidsVisit||selection?.staffChat||selection?.groupScene?duration:bubbleDuration(duration))}
  // Office idea ② (12/5): one mood per mascot per KST day, seven moods rotating through the week. Display only, never stored.
  const companionMoods=Object.freeze({
    'companion-frog':Object.freeze([{mood:'신나요',emoji:'🐸',react:'hop',line:'회장님, 오늘은 아이디어가 폴짝!'},{mood:'궁금해요',emoji:'🔍',react:'lean',line:'회장님, 오늘 계획은 뭔가요?'},{mood:'느긋해요',emoji:'🪷',react:'wiggle',line:'회장님, 연못가처럼 평온해요.'},{mood:'기운차요',emoji:'✨',react:'stand',line:'회장님, 첫 안건부터 힘차게 가요!'},{mood:'뿌듯해요',emoji:'📝',react:'nod',line:'회장님, 전략 메모 다 적었어요!'},{mood:'나른해요',emoji:'🌞',react:'tap',line:'회장님, 연잎 위 햇살이 따뜻해요.'},{mood:'설레요',emoji:'🌱',react:'hop',line:'회장님, 새 기획이 싹트고 있어요!'}].map(Object.freeze)),
    'companion-penguin':Object.freeze([{mood:'든든해요',emoji:'💻',react:'stand',line:'회장님, 오늘도 버그 순찰 중이에요!'},{mood:'집중해요',emoji:'🧐',react:'lean',line:'회장님, 코드 한 줄씩 보고 있어요.'},{mood:'뿌듯해요',emoji:'✅',react:'nod',line:'회장님, 오늘 테스트도 말끔해요!'},{mood:'신나요',emoji:'🐧',react:'hop',line:'회장님, 배포 날개 파닥거려요!'},{mood:'상쾌해요',emoji:'🧊',react:'wiggle',line:'회장님, 서버실 공기가 시원해요!'},{mood:'부지런해요',emoji:'🔧',react:'tap',line:'회장님, 타닥타닥 작업 시작해요!'},{mood:'반가워요',emoji:'👋',react:'wiggle',line:'회장님, 개발실에 어서 오세요!'}].map(Object.freeze)),
    'companion-otter':Object.freeze([{mood:'반짝여요',emoji:'🐚',react:'hop',line:'회장님, 예쁜 조개 찾았어요!'},{mood:'출출해요',emoji:'🍪',react:'tap',line:'회장님, 오늘은 간식 뭐 드세요?'},{mood:'다정해요',emoji:'🦦',react:'lean',line:'회장님, 고객님 이야기도 잘 들어요.'},{mood:'똑똑해요',emoji:'💡',react:'nod',line:'회장님, 좋은 해결책이 떠올랐어요!'},{mood:'들떠요',emoji:'🫧',react:'wiggle',line:'회장님, 둥실둥실 기분 최고예요!'},{mood:'포근해요',emoji:'☕',react:'lean',line:'회장님, 따뜻한 차 한 잔 어때요?'},{mood:'씩씩해요',emoji:'🤝',react:'stand',line:'회장님, 오늘 요청도 거뜬해요!'}].map(Object.freeze)),
    'companion-chick':Object.freeze([{mood:'명랑해요',emoji:'🐥',react:'hop',line:'회장님, 오늘도 삐약 신나게 놀아요!'},{mood:'흥겨워요',emoji:'🎵',react:'wiggle',line:'회장님, 콧노래가 절로 나와요!'},{mood:'졸려요',emoji:'😴',react:'nod',line:'회장님, 잠깐 꾸벅해도 될까요?'},{mood:'상큼해요',emoji:'🌼',react:'stand',line:'회장님, 기분 좋은 햇살이에요!'},{mood:'달콤해요',emoji:'🍓',react:'tap',line:'회장님, 간식 시간이 기다려져요!'},{mood:'재밌어요',emoji:'🎬',react:'hop',line:'회장님, 오늘은 볼거리 가득해요!'},{mood:'따뜻해요',emoji:'🐣',react:'lean',line:'회장님, 오늘 하루도 포근해요.'}].map(Object.freeze)),
    'companion-fox':Object.freeze([{mood:'꼼꼼해요',emoji:'📒',react:'lean',line:'회장님, 오늘 장부도 꼼꼼히 봤어요.'},{mood:'만족해요',emoji:'🧮',react:'nod',line:'회장님, 숫자가 딱 맞아떨어졌어요!'},{mood:'똑부러져요',emoji:'🦊',react:'stand',line:'회장님, 영수증 정리 끝냈어요!'},{mood:'호기심',emoji:'🔎',react:'tap',line:'회장님, 이건 어디에 적을까요?'},{mood:'차분해요',emoji:'🍵',react:'lean',line:'회장님, 차 마시며 계산해 봐요.'},{mood:'산뜻해요',emoji:'🍀',react:'wiggle',line:'회장님, 오늘 기운이 참 좋네요.'},{mood:'기대돼요',emoji:'🌟',react:'hop',line:'회장님, 반짝이는 하루 보내세요!'}].map(Object.freeze)),
    'companion-sikppang':Object.freeze([{mood:'행복해요',emoji:'🐶',react:'wiggle',line:'회장님, 오늘도 꼬리가 빙글빙글 멍!'},{mood:'신나요',emoji:'🐾',react:'hop',line:'회장님, 발바닥이 근질근질해요!'},{mood:'기다려요',emoji:'🦴',react:'stand',line:'회장님, 간식 시간 언제예요? 멍!'},{mood:'졸려요',emoji:'💤',react:'lean',line:'회장님, 발치에서 잠깐 쉬어요.'},{mood:'반가워요',emoji:'💛',react:'tap',line:'회장님, 마중 나오길 잘했어요! 멍!'},{mood:'듬직해요',emoji:'🏅',react:'stand',line:'회장님 곁은 제가 지킬게요, 멍!'},{mood:'장난꾸러기',emoji:'🎾',react:'nod',line:'회장님, 공 던져 주실 거죠?'}].map(Object.freeze))
  });
  function companionMood(id,now){
    const list=companionMoods[id];if(!list?.length)return null;
    const day=new Date(now+32400000).toISOString().slice(0,10);let seed=0;for(const c of id)seed=(seed*31+c.charCodeAt(0))>>>0;
    return {...list[(Math.floor(Date.parse(day+'T00:00:00Z')/86400000)+seed)%list.length],day};
  }
  function openBubble(actor,automatic=false,event=null){
    if(!automatic){lastBubbleTap=Date.now();autoBubbleEntry=false;clearBubbleTimer()}
    if(actor.hidden)return;
    if(!automatic){
      const now=new Date();
      if(actor.dataset.person?.startsWith('kid-')){
        const states=residentSlots.map(p=>actors.get(p.id)).filter(a=>!a.hidden).map(a=>a.officeResidentState).filter(Boolean);
        const visit=kidsVisits.request(now,floorSnapshot,states,actor.dataset.person,reduced);
        if(visit){pendingTap=null;closeBubble();updateResidents(now);return}
      }
      kidsVisits.cancel(now);staffChats?.cancel(now);
    }
    const result=automatic||actor.dataset.companion==='true'?null:affinity.tap(actor.dataset.person,event);
    if(result?.line){
      pendingTap=null;const person=residentSlots.find(p=>p.id===actor.dataset.person);
      if(!reduced){if(person?.pet)actor.officeReactions.reset();actor.officeReactions.request(person?.pet?'hop':'tap',Date.now(),true)}
      showBubble(actor,{speaker:actor.dataset.person,line:vipLine(actor.dataset.person,result),affinity:result,resident:!!person},3000,false);return;
    }
    actor.officeAffinityTap=result;
    if(actor.dataset.resident){
      const affection=actor.officeResidentState?.affection;
      if(affection){pendingTap=null;showBubble(actor,{speaker:actor.dataset.person,line:affection.line,resident:true},3000,automatic);return}
      if(!automatic&&actor.dataset.resident==='pet'&&actor.dataset.companion!=='true'){const now=new Date(),trio=building.residents.trio(now,residentSlots.map(p=>actors.get(p.id)).filter(a=>!a.hidden).map(a=>a.officeResidentState).filter(Boolean),floorSnapshot);if(trio){pendingTap=null;updateResidents(now);const first=trio.lines[0];showBubble(actors.get(first.id),{speaker:first.id,line:first.line,resident:true,residentTrio:trio,trioIndex:0});return}}
      const person=residentSlots.find(p=>p.id===actor.dataset.person),mood=automatic?null:companionMood(person.id,Date.now());if(mood&&actor.officeMoodDay!==mood.day){actor.officeMoodDay=mood.day;actor.officeResidentTap=0}const index=actor.officeResidentTap||0,turn=mood?index%(person.lines.length+1):-1;actor.officeResidentTap=index+1;pendingTap=null;if(!reduced){if(person.pet&&!automatic)actor.officeReactions.reset();actor.officeReactions.request(mood?mood.react:person.pet?'hop':'tap',Date.now(),true)}showBubble(actor,{speaker:person.id,line:turn===0?mood.emoji+' '+mood.mood+' · '+mood.line:mood?person.lines[turn-1]:!automatic&&person.companion?person.lines[index%person.lines.length]:actor.officeResidentState?.scene?.line||person.lines[index%person.lines.length],resident:true},3000,automatic);return}
    if(!reduced)actor.officeReactions.request('tap',Date.now());
    pendingTap=null;const now=new Date(),floor=activeFloor,options={floor,chairmanPresent:officePresence.read().chairmanPresent},selection=tapLines.tap(actor.dataset.person,now,options);
    if(!automatic&&selection&&!selection.drama&&actionRunning(actor))pendingTap={actor,selection,floor:activeFloor};
    showBubble(actor,selection||null,automatic?4000:3000,automatic);
    const serial=bubbleSerial;
    void tapLines.load().then(()=>{
      // Replay taps in order even if the first view is still fetching the seed.
      if(floor!==activeFloor||actor.hidden||!sceneVisible()||building.tapLines.dramaDate(now)?.date!==building.tapLines.dramaDate(new Date())?.date)return;
      const loaded=selection?null:tapLines.tap(actor.dataset.person,now,{floor,chairmanPresent:officePresence.read().chairmanPresent});
      if(serial!==bubbleSerial||!loaded||actor.hidden||!sceneVisible())return;
      bubbleSelection=loaded;if(!automatic&&!loaded.drama&&actionRunning(actor))pendingTap={actor,selection:loaded,floor:activeFloor};
      setBubbleText(bubbleText(actor));syncBubbleMeta(bubblePerson);fitBubble();
    });
  }
  function activateActor(event,dismissOnly=false){
    if(!dismissOnly&&ctlToggle.contains(event.target)){if(ctl.on)ctlReturn();else ctlStart();return}
    if(!dismissOnly&&treasureButton.contains(event.target)){openTreasure();return}
    if(!dismissOnly&&nearBar.contains(event.target)){const b=event.target.closest?.('[data-near]');if(b)ctlNearAction(b.dataset.near,event);return}
    if(!dismissOnly&&liftPicker.contains(event.target)){const b=event.target.closest?.('[data-lift-floor]');if(b&&!b.disabled)ctlRide(b.dataset.liftFloor);return}
    if(toyCard.contains(event.target)){if(!dismissOnly)toyClick(event);return}
    if(boothCard.contains(event.target)){if(!dismissOnly&&(event.target===boothCard||event.target.closest?.('.hani-office-photobooth-close')===boothClose))closePhotobooth();return}
    if(treasureCard.contains(event.target)){if(!dismissOnly){if(event.target.closest?.('.hani-office-treasure-go')===treasureGo)goTreasure();else if(event.target===treasureCard||event.target.closest?.('.hani-office-treasure-close')===treasureClose)closeTreasure()}return}
    if(pollCard.contains(event.target)){if(!dismissOnly){const pick=event.target.closest?.('[data-poll-side]');if(pick&&pollChoices.contains(pick))voteDailyPoll(pick.dataset.pollSide);else if(event.target===pollCard||event.target.closest?.('.hani-office-poll-close')===pollClose)closeDailyPoll()}return}
    if(!eventPanel.hidden&&!eventPanel.contains(event.target)&&!eventButton.contains(event.target))closeEventPanel();
    if(eventPanel.contains(event.target)||eventButton.contains(event.target)){if(dismissOnly&&!actorBubble.hidden)closeBubble(true,true);return}
    if(ctl.on&&!dismissOnly&&event.type==='click'&&ctl.floor===activeFloor&&map.contains(event.target)){
      if(liftButton.contains(event.target)){const lift=ctlLiftPoint(ctl.floor);if(lift&&ctlDist(lift,ctl.pos)<=40)ctlOpenPicker();else if(lift&&ctlWalk(lift)){ctl.lift=true;ctl.talk=null}return}
      if(liftPicker.contains(event.target))return;
      const who=event.target.closest?.('.hani-office-actor');
      if(who&&actorLayer.contains(who)&&who.dataset.person!=='seongmin'&&who.officePosition){
        if(ctlDist(who.officePosition,ctl.pos)<=120){ctl.last=Date.now();tapActor(who,event);return}
        const side=who.officePosition[0]<ctl.pos[0]?1:-1;if(ctlWalk([who.officePosition[0]+side*3.6,who.officePosition[1]+1.5])){ctl.talk={actor:who,event};ctl.lift=false;liftPicker.hidden=true;closeBubble()}return;
      }
      if(!who&&!event.target.closest?.('button,a,[data-room-view],.hani-office-character-bubble,.hani-museum-slot')){
        const box=map.getBoundingClientRect();if(box.width&&box.height){closeBubble();ctl.talk=null;ctl.lift=false;liftPicker.hidden=true;ctlWalk([(event.clientX-box.left)/box.width*100,(event.clientY-box.top)/box.height*100])}return;
      }
    }
    const actor=event.target.closest?.('.hani-office-actor');
    if(actor&&actorLayer.contains(actor)){if(!dismissOnly)tapActor(actor,event);return}
    const link=event.target.closest?.('[data-room-view]');
    if(link&&root.contains(link)){if(!dismissOnly){const room=building.floorRegistry.get(activeFloor)?.rooms.find(r=>r.id===link.dataset.room);if(link.dataset.roomFloor===activeFloor&&room?.menuLink.choices.some(c=>c.view===link.dataset.roomView)&&typeof showView==='function'){event.preventDefault?.();closeBubble();showView(link.dataset.roomView)}}return}
    if(event.target.closest?.('.hani-office-copier')===copier){if(!dismissOnly)openCopier();return}
    if(event.target.closest?.('.hani-office-court')===courtScreen){if(!dismissOnly)openCourt();return}
    if(event.target.closest?.('.hani-office-photobooth')===booth){if(!dismissOnly)openPhotobooth();return}
    if(event.target.closest?.('.hani-office-desk-gift')===deskGift){if(!dismissOnly)openDeskGift();return}
    if(event.target.closest?.('.hani-office-barista')===baristaButton){if(!dismissOnly)openBaristaBubble(event);return}
    if(event.target.closest?.('.hani-office-poll')===pollBoard){if(!dismissOnly)openDailyPoll();return}
    if(event.target.closest?.('.hani-office-treasure-spot')===treasureSpot){if(!dismissOnly)findTreasure();return}
    if(!dismissOnly||actorBubble.contains(event.target)||[...actors.values()].some(a=>a.officeRow.contains(event.target)))return;
    if(!actorBubble.hidden||kidsVisits.current()||staffChats?.current())closeBubble(true,true);
  }
  root.addEventListener('click',activateActor);
  root.addEventListener('keydown',event=>{if(event.target.closest?.('[data-room-view]'))return;if(event.key==='Enter'||event.key===' '){event.preventDefault();activateActor(event)}else if(event.key==='Escape'){closeTreasure();closeDailyPoll();closePhotobooth();closeBubble(true,true)}if(event.key==='Escape')closeToy()});
  profileLink.addEventListener('click',event=>{if(typeof showView==='function'){event.preventDefault();showView('organization/people/'+bubblePerson)}});
  // The existing roster is also a touch-sized entry to the same bubble.
  for(const actor of actors.values()){actor.officeRow.setAttribute('role','button');actor.officeRow.tabIndex=0;actor.officeRow.addEventListener('click',event=>tapActor(actor,event));actor.officeRow.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();tapActor(actor,event)}})}
  const plannedRows=(building.canon?.people||window.HaniOrganizationRoster?.people||[]).filter(p=>p.status==='planned').map(p=>{
    const row=document.createElement('li'),name=document.createElement('b'),badge=document.createElement('span'),info=document.createElement('span');
    row.dataset.plannedPerson=p.id;name.textContent=p.name;badge.className='hani-office-planned-badge';badge.textContent='입사 예정';
    const floor=building.anchors.get(p.homeAnchor)?.floor||p.floor?.toLowerCase()||'2f',note=building.art?.floors[floor]?.homeFurniture?.[p.homeAnchor]?.seatNote;
    info.textContent='사원 · '+(p.team==='finance'?'재무자산관리실 · 리스크 애널리스트':'라이프&엔터테인먼트 · 러닝 리서처')+(note?' · '+note:'');
    row.append(name,badge,info);roster.append(row);return {row,floor};
  });
  const plates=[];
const roomPlateTones=Object.freeze({"convenience":["green","🏪"],"lobby|INFO DESK":["blue","💁"],"lobby|LOBBY":["sand","🏢"],"cafe":["amber","☕"],"finance":["teal","💰"],"finance|Director":["teal","💼"],"life":["pink","🎬"],"pantry":["amber","🍪"],"team_meeting":["purple","👥"],"platform":["purple","💻"],"server":["blue","🖥️"],"standup":["coral","🗣️"],"release":["green","🚀"],"ceo":["amber","👑"],"secretariat":["pink","📋"],"hani_office":["purple","⭐"],"exec":["blue","🤝"],"mir_nook":["teal","🤖"],"garden":["green","🌿"],"terrace":["amber","☀️"],"event_roof":["coral","🍖"],"quiet_roof":["teal","🍃"],"studio":["coral","🎙️"],"library_cinema":["purple","🎞️"],"fitness":["green","💪"],"kids_pet_lounge":["pink","🐾"],"milestone_gallery":["amber","🏆"],"company_chronicle":["blue","📜"],"hall_of_fame":["coral","🏅"],"archive_library":["purple","📚"]});// 2.9.319 room plate design B: tone + icon per room, visual only.
  for(const floor of building.floors)for(const entry of building.floorRegistry.get(floor.id).art.plates){
    const room=building.floorRegistry.get(floor.id).rooms.find(r=>r.id===entry.room),menu=room?.menuLink;
    const plate=document.createElement(menu?'button':'span');if(menu){plate.type='button';plate.dataset.roomView=menu.primaryView;plate.dataset.roomFloor=floor.id}plate.className='hani-office-room-plate';plate.dataset.room=entry.room;
    plate.dataset.material=entry.material;plate.dataset.label=entry.label;plate.title=entry.fullLabel||entry.label;
    plate.dataset.mount=entry.mount||'wall';
    {const tone=roomPlateTones[entry.room+'|'+entry.english]||roomPlateTones[entry.room];if(tone){plate.dataset.tone=tone[0];plate.dataset.icon=tone[1]}}
    const english=document.createElement('b'),korean=document.createElement('small');
    english.textContent=entry.english;korean.textContent=entry.label;plate.append(english,korean);
    plate.setAttribute('aria-label',entry.english+' · '+entry.label);
    if(entry.logo){
      plate.dataset.brand='true';plate.replaceChildren();
      const logo=document.createElement('span');logo.className='hani-office-brand';
      const image=document.createElement('img');image.className='hani-office-brand-mark';image.src=entry.logo;image.alt='';
      const word=document.createElement('b');word.textContent='HANI GROUP';logo.append(image,word);plate.append(logo);
      plate.setAttribute('aria-label','HANI GROUP');
    }
    plate.style.left=entry.x+'%';plate.style.top=entry.y+'%';plate.style.width=entry.width+'%';
    plate.style.transform='rotate('+entry.rotate+'deg) skewX('+entry.skew+'deg)';
    map.append(plate);plates.push({plate,floor:floor.id});
  }
  // Measured purple left-wall canvas in art-map 1F floor-1f-v2.webp (1672 x 941).
  const queenFrame=document.createElement('button');queenFrame.type='button';queenFrame.className='hani-office-queen-frame';queenFrame.hidden=true;
  const queenImage=document.createElement('img'),queenCaption=document.createElement('span');
  queenImage.alt='';queenImage.draggable=false;queenCaption.className='hani-office-queen-caption';queenCaption.setAttribute('aria-hidden','true');queenFrame.append(queenImage,queenCaption);
  queenFrame.style.left=(497/(building.art?.width||1672)*100)+'%';queenFrame.style.top=(70/(building.art?.height||941)*100)+'%';queenFrame.style.width=(46/(building.art?.width||1672)*100)+'%';queenFrame.style.height=(72/(building.art?.height||941)*100)+'%';
  map.append(queenFrame);
  function updateQueenFrame(now=Date.now()){
    const award=activeFloor==='1f'&&map.dataset.art==='floor'?window.HaniBoard?.queenWinner?.(now):null;
    const image=award&&window.HaniBoard?.queenImages?.[award.month];
    const hidden=!image;if(queenFrame.hidden!==hidden)queenFrame.hidden=hidden;if(hidden)return;
    const caption='👑 지난달('+Number(award.month.slice(5))+'월)의 퀸',title=caption+' · '+award.name;
    if(queenFrame.dataset.month!==award.month){queenFrame.dataset.month=award.month;queenImage.src=image;queenCaption.textContent=caption}
    if(queenFrame.title!==title){queenFrame.title=title;queenFrame.setAttribute('aria-label',title)}
  }
  queenFrame.onclick=()=>{
    updateQueenFrame();if(queenFrame.hidden)return;
    closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;
    bubbleSprite.hidden=true;actorBubble.dataset.zoom='false';actorBubble.officeFollow=null;
    syncBubbleMeta(null);setBubbleText(queenFrame.title);profileLink.hidden=true;anchorBubble(queenFrame);
    const serial=++bubbleSerial;queueBubbleTimer(()=>{if(serial===bubbleSerial){bubbleTimer=null;closeBubble()}},bubbleDuration());
  };
  queenFrame.onkeydown=event=>{if(event.key==='Escape')closeBubble()};
  // Museum exhibits (6F): real milestone cards in the gallery cases and past queens in the hall of fame.
  // Persistent slots, display only. Reads HaniMilestones, HaniBoard and HaniOrganizationHub; never stores anything.
  const museumSlots=[];
  function museumSlot(kind,i,[x0,y0,x1,y1]){
    const b=document.createElement('button');b.type='button';b.className='hani-museum-slot';b.dataset.kind=kind;b.dataset.slot=String(i);b.hidden=true;
    const face=document.createElement(kind==='queen'?'img':'span');if(kind==='queen'){face.alt='';face.draggable=false}else face.className=kind==='info'?'hani-museum-spark':'hani-museum-card';b.append(face);
    b.style.left=x0+'%';b.style.top=y0+'%';b.style.width=(x1-x0)+'%';b.style.height=(y1-y0)+'%';
    b.onclick=()=>{if(b.hidden||!b.title)return;closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;bubbleSprite.hidden=true;actorBubble.dataset.zoom='false';actorBubble.officeFollow=null;
      const list=kind==='info'&&i===0?museumChronicle():'';actorBubble.dataset.list=String(!!list);
      syncBubbleMeta(null);setBubbleText(list||b.title);profileLink.hidden=true;anchorBubble(b);const serial=++bubbleSerial;queueBubbleTimer(()=>{if(serial===bubbleSerial){bubbleTimer=null;closeBubble()}},bubbleDuration(list?7000:3000))};
    b.onkeydown=event=>{if(event.key==='Escape')closeBubble()};map.append(b);museumSlots.push({b,face,kind,key:''});
  }
  // Measured on floor-museum-v1.webp (percent): four wall cases, two low plinths, four portrait canvases.
  [[13.6,17.2,17.4,24.6],[19.8,17.2,23.6,24.6],[26.3,17.2,30.1,24.6],[32.6,17.2,36.4,24.6],[17.4,33.0,19.6,38.6],[29.1,33.0,31.4,38.6]].forEach((r,i)=>museumSlot('milestone',i,r));
  [[9.7,64.9,12.6,75.4],[15.1,64.9,17.9,75.4],[20.4,64.9,23.2,75.4],[25.6,64.9,28.4,75.4]].forEach((r,i)=>museumSlot('queen',i,r));
  // Chronicle rail, the two newspaper stands, and the two archive bookshelves (percent, measured on the art).
  [[61.3,22.4,81.6,26.4],[61.6,27.6,68.8,34.5],[73.0,27.6,81.0,34.5],[61.5,61.8,70.4,76.5],[80.6,61.8,89.2,76.5]].forEach((r,i)=>museumSlot('info',i,r));
  let museumReleases=null,museumReleasesAsked=false;
  // Release catalog read once for the museum and the weekly card; a late answer refreshes the shown floor once.
  function askReleases(){if(!museumReleasesAsked&&window.HaniReleaseCatalog?.load){museumReleasesAsked=true;window.HaniReleaseCatalog.load().then(v=>{museumReleases=Array.isArray(v)?v:Array.isArray(v?.entries)?v.entries:null;if(museumReleases&&sceneVisible())updateBuilding(true,false)}).catch(()=>{museumReleases=null})}return museumReleases}
  function museumInfo(i){
    if(i===0){
      askReleases();
      const list=museumReleases,last=list?.[0];
      return list?.length?'📜 회사 연표 · 지금까지 배포 '+list.length+'번 · 최근 '+String(last.id||'').replace(/^v/,'v')+' '+(last.title||''):'📜 회사 연표 · 첫 배포부터 오늘까지의 기록';
    }
    if(i===1)return '📰 하니 일보 합본 · 매주 나온 사내 신문이에요';
    if(i===2)return '🗞️ 시황 4컷 · 금요일마다 모은 시장 이야기';
    const people=window.HaniOrganizationRoster?.people?.filter(p=>p.status!=='planned').length;
    return i===3?'📚 직원 기록 서가 · '+(people?'HANI 식구 '+people+'명의 이야기':'HANI 식구들의 이야기'):'📚 치비툰·화보 서가 · 입사 이야기와 기념 화보';
  }
  // Newest five releases, one per line: "v2.9.347 12/3 회장님 직접 걷기".
  function museumChronicle(){
    const list=museumReleases;if(!list?.length)return '';
    const rows=list.slice(0,5).map(r=>String(r.id||'')+' '+Number(String(r.date).slice(5,7))+'/'+Number(String(r.date).slice(8,10))+' '+String(r.title||'').replaceAll(' · ','·'));
    return '📜 회사 연표 · 최근 배포 '+rows.length+'개 (기록 '+list.length+'번)\n'+rows.join('\n');
  }
  const museumHash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h};
  function museumMilestones(day){
    const M=window.HaniMilestones;let items=[];try{items=M?.merged?.().items||[]}catch(_){items=[]}
    if(!M||!items.length)return [];
    const done=items.filter(m=>!M.isPending(m)),pending=items.filter(m=>M.isPending(m)),byDate=[...done].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const legend=byDate.filter(m=>m.importance==='HISTORIC'||m.grade==='LEGENDARY'),out=[],add=m=>{if(m&&!out.includes(m))out.push(m)};
    // Two showpieces (rotating weekly when there are more), the newest one, then two that change every day.
    const week=Math.floor(Date.parse(day+'T00:00:00Z')/604800000);for(let k=0;k<Math.min(2,legend.length);k++)add(legend[(week+k)%legend.length]);
    add(byDate[0]);const pool=done.filter(m=>!out.includes(m)).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const start=pool.length?museumHash(day+'|museum-ms')%pool.length:0;for(let k=0;k<Math.min(2,pool.length);k++)add(pool[(start+k)%pool.length]);
    while(out.length<5&&out.length<done.length)add(byDate.find(m=>!out.includes(m)));
    const slots=out.slice(0,5);while(slots.length<5)slots.push(null);slots.push(pending[0]||pool[(start+2)%Math.max(1,pool.length)]||null);return slots;
  }
  function museumQueens(now){
    const B=window.HaniBoard,H=window.HaniOrganizationHub,out=[];if(!B?.queenWinner)return out;
    const kst=new Date(now+32400000);
    for(let k=0;k<6&&out.length<4;k++){const y=kst.getUTCFullYear(),m=kst.getUTCMonth()-k,at=Date.UTC(y,m,15,3);let w=null;try{w=B.queenWinner(at)}catch(_){w=null}
      if(w?.month&&!out.some(q=>q.month===w.month))out.push({...w,banner:!!B.queenImages?.[w.month],image:B.queenImages?.[w.month]||H?.portraitSource?.(w.id)||''})}
    return out;
  }
  function updateMuseum(now=Date.now()){
    const on=activeFloor==='museum'&&map.dataset.art==='floor';
    if(!on){for(const s of museumSlots)if(!s.b.hidden)s.b.hidden=true;return}
    const M=window.HaniMilestones,day=new Date(now+32400000).toISOString().slice(0,10),cards=museumMilestones(day),queens=museumQueens(now);
    let ci=0,qi=0;
    for(const s of museumSlots){
      if(s.kind==='milestone'){const m=cards[ci++];if(!m){if(!s.b.hidden)s.b.hidden=true;continue}
        const pending=M.isPending(m),key=m.id+'|'+m.title+'|'+m.date+'|'+pending;
        if(s.key!==key){s.key=key;const cell=Math.max(0,M.ART.cells.indexOf(M.artKey(m)));
          s.face.style.backgroundImage='url("'+M.ART.sheet+'")';s.face.style.backgroundPosition=(cell%4*100/3)+'% '+(Math.floor(cell/4)*50)+'%';
          s.b.dataset.pending=String(pending);const title='🏆 '+m.title+' · '+(pending?'달성 대기':String(m.date||'').replace(/-/g,'.'))+(m.grade?' · '+'★'.repeat(M.starCount(m.grade)):'');s.b.title=title;s.b.setAttribute('aria-label',title)}
        if(s.b.hidden)s.b.hidden=false;
      }else if(s.kind==='info'){const title=museumInfo(Number(s.b.dataset.slot));if(s.b.title!==title){s.b.title=title;s.b.setAttribute('aria-label',title)}if(s.b.hidden)s.b.hidden=false;
      }else{const q=queens[qi++];if(!q?.image){if(!s.b.hidden)s.b.hidden=true;continue}
        const key=q.month+'|'+q.id+'|'+q.image;
        if(s.key!==key){s.key=key;s.face.src=q.image;s.b.dataset.banner=String(q.banner);const title='👑 '+Number(q.month.slice(5))+'월의 퀸 · '+q.name;s.b.title=title;s.b.setAttribute('aria-label',title)}
        if(s.b.hidden)s.b.hidden=false;
      }
    }
  }
  // Visible barista pixels only: (1536,650)..(1581,706) in floor-1f-217.webp.
  // Below staff/visitor sprites; no enlarged invisible touch area over the counter.
  const baristaButton=document.createElement('button');baristaButton.type='button';baristaButton.id='haniOfficeBarista';baristaButton.className='hani-office-barista';baristaButton.hidden=true;baristaButton.onclick=activateActor;baristaButton.onkeydown=event=>{if(event.key==='Escape')closeBubble()};baristaButton.setAttribute('aria-label','바리스타 이슬 · 카페 운영 중');
  baristaButton.style.left=(1536/(building.art?.width||1672)*100)+'%';baristaButton.style.top=(650/(building.art?.height||941)*100)+'%';baristaButton.style.width=(45/(building.art?.width||1672)*100)+'%';baristaButton.style.height=(56/(building.art?.height||941)*100)+'%';map.append(baristaButton);
  const baristaLines=['회장님, 오늘도 늘 드시던 걸로요?','원두는 오늘 아침에 새로 볶았어요.','라떼 아트는 하트가 제일 자신 있어요.','직원분들 주문 순서, 다 외웠답니다.','크림이가 또 쿠키 냄새 맡고 왔네요.','치즈는 창가 자리 단골손님이에요.','바쁜 날엔 샷 하나 추가해 드릴게요.','디카페인도 맛있게 내려 드려요.'];
  const baristaNightLines=['야근이세요? 따뜻한 걸로 드릴게요.','보리가 문 앞에서 지켜 줘서 든든해요.','조용한 밤엔 원두 향이 더 잘 느껴져요.','급하지 않아요. 잠깐 쉬었다 가세요.','디카페인도 따뜻하게 준비해 둘게요.','창밖 달빛이 오늘은 참 포근하네요.','늦은 시간까지 수고 많으셨어요.','아침까지 카페는 제가 지킬게요.'];
  let baristaTap=0,baristaNightTap=0,baristaAwake=false;
  function baristaClock(now=new Date()){const hour=koreaTime(now).getUTCHours();return {night:hour>=19||hour<7,dozing:hour>=2&&hour<7}}
  function updateBarista(now=new Date()){
    const clock=baristaClock(now),hidden=activeFloor!=='1f'||map.dataset.art!=='floor';baristaButton.hidden=hidden;
    const label=clock.night?'은하 · 야간 카페':'바리스타 이슬 · 카페 운영 중';if(baristaButton.getAttribute('aria-label')!==label)baristaButton.setAttribute('aria-label',label);
    baristaNight.hidden=hidden||!clock.night||/floor-1f-v2/.test(building.art?.floors?.['1f']?.background||'');
    const frame=clock.dozing?(baristaAwake?3:2):1;if(baristaNight.dataset.frame!==String(frame)){baristaNight.dataset.frame=String(frame);baristaNight.style.backgroundPosition=((frame-1)*50)+'% 0'}
  }
  function openBaristaBubble(event){
    updateBarista();if(baristaButton.hidden||!sceneVisible()||document.getElementById('app')?.classList.contains('login-locked'))return;
    const clock=baristaClock(),waking=clock.dozing&&!baristaAwake;
    closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;
    baristaAwake=clock.dozing;updateBarista();
    bubbleSprite.hidden=true;actorBubble.dataset.zoom='false';actorBubble.officeFollow=null;
    syncBubbleMeta(null);setBubbleText(clock.night?'은하 · 야간 카페 · '+(waking?'앗, 회장님! 졸지 않았어요… 커피 드릴게요.':baristaNightLines[baristaNightTap++%baristaNightLines.length]):'바리스타 이슬 · '+(matchMedia('(max-width:600px)').matches?'카페운영':'카페 운영 중')+' · '+baristaLines[baristaTap++%baristaLines.length]);
    const id=clock.night?'eunha':'iseul',result=affinity.tap(id,event);
    showAffinity(id,result);if(result?.line)setBubbleText((clock.night?'은하 · 야간 카페':'바리스타 이슬 · 카페 운영 중')+' · '+vipLine(id,result));
    profileLink.hidden=true;anchorBubble(baristaSpot(id));
    const serial=++bubbleSerial,duration=bubbleDuration();queueBubbleTimer(()=>{
      if(serial!==bubbleSerial)return;
      bubbleTimer=null;
      if(baristaAwake){baristaAwake=false;updateBarista();if(duration>3000){queueBubbleTimer(()=>{if(serial===bubbleSerial){bubbleTimer=null;closeBubble()}},duration-3000);return}}
      closeBubble();
    },baristaAwake?3000:duration);
  }
  // S1 (12/6): a small gift left on the 4F chairman desk once or twice a day. Picked from the KST date and hour only;
  // nothing is stored, and "already read" lives in memory until the page closes. Notes: 세린 연구원님 (artifacts/desk-gift/notes.json).
  const DESK_GIFTS=Object.freeze({staff:Object.freeze([Object.freeze({giver:"hyejin",name:"혜진",emoji:"🍵",gift:"캐모마일 티백",line:"회장님, 자리 비우신 사이 차 올려뒀어요."}),Object.freeze({giver:"ieum",name:"이음",emoji:"🔖",gift:"가죽 책갈피",line:"회장님, 아까 책상 모서리에 살짝 뒀어요."}),Object.freeze({giver:"hani",name:"하니",emoji:"🍓",gift:"딸기 마카롱",line:"회장님, 아까 당 충전용으로 몰래 뒀어요♡"}),Object.freeze({giver:"gaeun",name:"가은",emoji:"🫖",gift:"따뜻한 보리차",line:"회장님, 회의실 가신 사이 슬쩍 놔뒀어요."}),Object.freeze({giver:"yuna",name:"유나",emoji:"🍬",gift:"레몬 사탕",line:"회장님! 로비에서 받아서 몰래 올려뒀어요!"}),Object.freeze({giver:"mir",name:"미르",emoji:"🔮",gift:"작은 유리구슬",line:"회장님, 반짝여서 책상에 살짝 뒀어. 헤헤."}),Object.freeze({giver:"seoyun",name:"서윤",emoji:"🍫",gift:"다크 초콜릿",line:"회장님, 아까 당 보충하시라고 놔뒀어요 💜"}),Object.freeze({giver:"dohyun",name:"도연",emoji:"☕",gift:"드립 커피백",line:"회장님, 자리 비우신 사이 배치 완료. 통과요."}),Object.freeze({giver:"serin",name:"세린",emoji:"🥜",gift:"고소한 견과류",line:"회장님!! 아까 집중력 간식 몰래 뒀어요!"}),Object.freeze({giver:"yuri",name:"유리",emoji:"📌",gift:"메모 포스트잇",line:"회장님, 품질 확인 후 몰래 두었습니다."}),Object.freeze({giver:"arin",name:"아린",emoji:"🌷",gift:"작은 튤립",line:"회장님, 색감이 예뻐서 몰래 올려뒀어요 ✨"}),Object.freeze({giver:"jieun",name:"지은",emoji:"🍊",gift:"달콤한 귤",line:"회장님, 사기 진작 예산으로 몰래 놔뒀어요."}),Object.freeze({giver:"haru",name:"하루",emoji:"🥐",gift:"버터 크루아상",line:"회장님, 후회 없는 간식 픽이라 살짝 뒀어요."}),Object.freeze({giver:"daon",name:"다온",emoji:"🧣",gift:"포근한 손수건",line:"회장님… 자리 비우신 사이 조심스레 뒀어요."}),Object.freeze({giver:"naeun",name:"나은",emoji:"🍎",gift:"세척 사과",line:"회장님, 아까 건강 간식 챙겨서 올려뒀어요!"}),Object.freeze({giver:"hina",name:"히나",emoji:"🍰",gift:"작은 롤케이크",line:"회장님! 아까 몰래 달달한 거 놔뒀어용♡"}),Object.freeze({giver:"minji",name:"민지",emoji:"📸",gift:"즉석 사진",line:"회장님, 예쁜 소품처럼 몰래 두고 갈게요!"}),Object.freeze({giver:"sooyeon",name:"수연",emoji:"🧃",gift:"비타민 음료",line:"회장님! 책상에 에너지 보급 몰래 뒀어요!"}),Object.freeze({giver:"yoonseul",name:"윤슬",emoji:"📚",gift:"짧은 시집",line:"회장님, 아세요? 잠깐 쉬기 좋은 책 뒀어요."}),Object.freeze({giver:"sua",name:"수아",emoji:"🍯",gift:"꿀스틱 꾸러미",line:"회장님, 아까 책상에 빈틈없이 챙겨뒀어요!"}),Object.freeze({giver:"taeo",name:"채원",emoji:"📝",gift:"튼튼한 수첩",line:"회장님, 아까 책상 정리 후 살짝 두었습니다."}),Object.freeze({giver:"iseul",name:"이슬",emoji:"🍪",gift:"갓 구운 쿠키",line:"회장님, 방금 구운 쿠키 몰래 놓고 가요!"}),Object.freeze({giver:"eunha",name:"은하",emoji:"🥛",gift:"따뜻한 코코아",line:"회장님, 조금 졸려서 코코아만 몰래 뒀어요…"})]),kids:Object.freeze([Object.freeze({giver:"kid-suyeon",name:"수연이",emoji:"⭐",gift:"별 스티커",line:"아빠! 자리 없길래 몰래 별 붙여 놨어!"}),Object.freeze({giver:"kid-suyeon",name:"수연이",emoji:"🖍️",gift:"아빠 초상화",line:"아빠! 아까 직접 그린 그림 몰래 두고 가!"}),Object.freeze({giver:"kid-suyeon",name:"수연이",emoji:"🍭",gift:"딸기 막대사탕",line:"아빠 힘내라고 몰래 사탕 숨겨 두고 가!"}),Object.freeze({giver:"kid-suyeon",name:"수연이",emoji:"🎀",gift:"반짝이 리본",line:"아빠! 내 보물 몰래 책상 위에 올려뒀어!"}),Object.freeze({giver:"kid-suyeon",name:"수연이",emoji:"🧁",gift:"미니 컵케이크",line:"아빠 자리 비웠길래 몰래 빵 놓고 간다!"}),Object.freeze({giver:"kid-suyeon",name:"수연이",emoji:"🌸",gift:"예쁜 종이꽃",line:"아빠! 아까 고사리손으로 접어서 두고 갔어!"}),Object.freeze({giver:"kid-suhyeon",name:"수현이",emoji:"💧",gift:"시원한 물병",line:"…아빠 없길래 물만 놓고 가. 그냥 지나가다."}),Object.freeze({giver:"kid-suhyeon",name:"수현이",emoji:"🍫",gift:"아몬드 초코",line:"…아빠 먹으라고 몰래 두고 가는 거 아니야."}),Object.freeze({giver:"kid-suhyeon",name:"수현이",emoji:"🥨",gift:"소금 프레첼",line:"아빠… 배고플까 봐 아까 슬쩍 두고 갔어."}),Object.freeze({giver:"kid-suhyeon",name:"수현이",emoji:"✏️",gift:"깎아둔 연필",line:"…아빠 연필 뭉툭하길래 아까 깎아 뒀어."}),Object.freeze({giver:"kid-suhyeon",name:"수현이",emoji:"🍀",gift:"행운의 클로버",line:"…아빠 책상 옆에 몰래 놓고 가는 거야."}),Object.freeze({giver:"kid-suhyeon",name:"수현이",emoji:"🍞",gift:"식빵 지우개",line:"…아빠 쓰라고 몰래 놔두고 가. 그냥 책상에."})])});
  function deskGiftFor(now,catalog){
    const k=new Date(new Date(now).getTime()+32400000),day=k.toISOString().slice(0,10),h=k.getUTCHours(),dow=k.getUTCDay(),weekend=dow===0||dow===6;
    const slot=h>=8&&h<13?'am':h>=15&&h<21?'pm':'';if(!slot||!catalog)return null;
    let seed=2166136261;for(const c of day+'|'+slot)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
    // About three evenings in five; weekends belong to the kids, weekday mornings to the staff, weekday evenings are shared.
    if(slot==='pm'&&(seed>>>3)%5>=3)return null;
    const kids=weekend||slot==='pm'&&(seed>>>11)%2===0,list=kids?catalog.kids:catalog.staff,note=list[(seed>>>16)%list.length];
    return note?{key:day+'|'+slot,slot,...note}:null;
  }
  const deskGiftRead=new Set(),deskGift=document.createElement('button'),deskGiftEmoji=document.createElement('span');
  deskGift.type='button';deskGift.className='hani-office-desk-gift';deskGift.hidden=true;deskGift.dataset.opened='false';
  deskGiftEmoji.className='hani-office-desk-gift-emoji';deskGiftEmoji.setAttribute('aria-hidden','true');deskGift.append(deskGiftEmoji);
  // Free desk top between the monitor and the books (4F art 1672x941), 76px touch box centred at (382,290).
  deskGift.style.left=(344/(building.art?.width||1672)*100)+'%';deskGift.style.top=(252/(building.art?.height||941)*100)+'%';deskGift.style.width=(76/(building.art?.width||1672)*100)+'%';deskGift.style.height=(76/(building.art?.height||941)*100)+'%';map.append(deskGift);
  function updateDeskGift(now=new Date()){
    const gift=deskGiftFor(now,DESK_GIFTS),hidden=!gift||activeFloor!=='4f'||map.dataset.art!=='floor';
    if(deskGift.hidden!==hidden)deskGift.hidden=hidden;if(!gift)return null;
    if(deskGift.dataset.key!==gift.key){deskGift.dataset.key=gift.key;deskGiftEmoji.textContent=gift.emoji;deskGift.setAttribute('aria-label','회장님 책상 위 '+gift.gift+' · '+gift.name+'의 쪽지')}
    const opened=String(deskGiftRead.has(gift.key));if(deskGift.dataset.opened!==opened)deskGift.dataset.opened=opened;
    return gift;
  }
  function openDeskGift(){
    const gift=updateDeskGift();if(!gift||deskGift.hidden||!sceneVisible()||document.getElementById('app')?.classList.contains('login-locked'))return;
    closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;
    bubbleSprite.hidden=true;actorBubble.dataset.zoom='false';actorBubble.officeFollow=null;
    syncBubbleMeta(gift.giver.startsWith('kid-')?null:gift.giver);bubblePlace.textContent='';bubblePlace.hidden=true;
    setBubbleText(gift.name+' · '+gift.emoji+' 몰래 두고 간 '+gift.gift+' · '+gift.line);
    profileLink.hidden=true;anchorBubble(deskGift);
    deskGiftRead.add(gift.key);deskGift.dataset.opened='true';
    const serial=++bubbleSerial;queueBubbleTimer(()=>{if(serial===bubbleSerial){bubbleTimer=null;closeBubble()}},bubbleDuration(4500));
  }
  // S3 (12/6): the 5F studio photobooth. A 📸 sign on the green screen opens today's four cuts, picked from the KST date only. Nothing stored.
  const photoFreeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(photoFreeze);Object.freeze(o)}return o},PHOTO_CUTS=photoFreeze({hani:[{pose:"✌️",line:"우리 팀 추억 남기자♡"},{pose:"🫶",line:"회장님도 꼭 보세요♡"},{pose:"✨",line:"이 컷은 Scope 안이네요♡"}],yuna:[{pose:"👋",line:"사진 접수는 제 담당이에요!"},{pose:"🙌",line:"제가요?! 웃어볼게요!"},{pose:"✌️",line:"포즈도 씩씩하게 브이!"}],mir:[{pose:"🤳",line:"왜 찍으면 웃음이 나지? 헤헤."},{pose:"✌️",line:"이 표정 잘 연결되네. 헤헤."},{pose:"👀",line:"카메라 렌즈, 조금 더 볼게."}],seoyun:[{pose:"💜",line:"정리하면 베스트 컷이네요 💜"},{pose:"👍",line:"카메라 범위 딱 맞아요"},{pose:"😊",line:"같이 찍으니 든든하네요 💜"}],dohyun:[{pose:"☕",line:"촬영 테스트 통과요 ☕"},{pose:"👍",line:"초점 재현 완료. 깔끔해요."},{pose:"😎",line:"표정 커밋 완료입니다."}],serin:[{pose:"📊",line:"웃음 패턴이 딱 보여요!!"},{pose:"✨",line:"이 컷 저장 자동화 각인데요?!"},{pose:"✌️",line:"새 그래프보다 신나요!! ✨"}],yuri:[{pose:"✅",line:"구도 품질 확인. PASS입니다."},{pose:"🧐",line:"표정 검수 완료, 깔끔합니다."},{pose:"👍",line:"흔들림 없음. 통과입니다 ✅"}],arin:[{pose:"🎨",line:"색감이 너무 예쁜데요? ✨"},{pose:"✌️",line:"프레임 여백까지 완벽해요 🎨"},{pose:"✨",line:"스티커 붙일 자리 남겼어요!"}],gaeun:[{pose:"📋",line:"촬영 일정도 깔끔히 맞췄어요."},{pose:"😊",line:"함께 남기는 컷이라 반갑네요."},{pose:"👍",line:"여유 공간까지 챙겨뒀습니다."}],jieun:[{pose:"👍",line:"이번 촬영 건은 즉시 승인해요."},{pose:"☕",line:"추억 적립 예산으로 처리할게요."},{pose:"😌",line:"웃는 지표가 참 든든하네요."}],haru:[{pose:"😎",line:"이 포즈, 후회 없는 픽이네요."},{pose:"👍",line:"구도 큐레이션 아주 좋네요."},{pose:"☕",line:"인화지 고르면 딱 예쁘겠어요."}],naeun:[{pose:"💪",line:"기분 좋은 활력 루틴이네요!"},{pose:"😊",line:"다 같이 웃으니 포근해져요."},{pose:"🫶",line:"어깨 펴고 밝게 찍어봐요!"}],hina:[{pose:"🐰",line:"토끼 귀 포즈 잘 나왔나용?♡"},{pose:"✌️",line:"사진 찍기 진짜 신나용, 헤헤♡"},{pose:"🎀",line:"이 컷은 완전 최고예용♡"}],minji:[{pose:"📸",line:"컷! 이 표정 그대로 저장해요!"},{pose:"🎞️",line:"영화 포스터 같은 장면이네요!"},{pose:"✌️",line:"자연스러운 연출 아주 완벽해요!"}],sooyeon:[{pose:"🏃",line:"이 컷 에너지 완전 넘쳐요!"},{pose:"✌️",line:"낭만 가득한 포즈로 출발!"},{pose:"🙌",line:"활기찬 표정, 페이스 최고예요!"}],sua:[{pose:"🌺",line:"빈틈없이 예쁘게 찍을게요ㅎㅎ"},{pose:"✌️",line:"헤헤ㅎㅎ 웃는 컷 잘 나왔나요?"},{pose:"👍",line:"모서리까지 깔끔히 맞췄어요ㅎㅎ"}],taeo:[{pose:"🫡",line:"정리하면 최고의 구도입니다."},{pose:"👍",line:"촬영 안건 즉시 수용합니다."},{pose:"😎",line:"진지한 표정도 성과로 칩니다."}],hyejin:[{pose:"📓",line:"수첩 덮고 밝게 웃어볼게요!"},{pose:"😊",line:"소중한 기억 꼼꼼히 챙길게요."},{pose:"👍",line:"포즈도 빈틈없이 준비 완료예요!"}],ieum:[{pose:"🔖",line:"이 장면도 기록장에 엮어둘게요."},{pose:"😊",line:"파일철 덮고 미소 지어봐요."},{pose:"🫶",line:"소중한 기억 잘 이어둘게요."}],daon:[{pose:"😅",line:"혹시… 눈 감진 않았겠죠? 😅"},{pose:"✌️",line:"사진 찍기는… 위험이 없네요!"},{pose:"🙈",line:"조금 쑥스럽지만… 웃어볼게요!"}],yoonseul:[{pose:"📚",line:"이 장면, 책 표지 같지 않나요?"},{pose:"🔖",line:"책갈피처럼 꺼내 볼 컷이에요!"},{pose:"😊",line:"글과 사진이 여기서 이어지네요!"}],iseul:[{pose:"☕",line:"라떼 거품처럼 부드럽게 웃어요."},{pose:"🫶",line:"하트 라떼아트 같은 미소예요!"},{pose:"🧁",line:"향긋한 원두 향이 느껴지네요."}],eunha:[{pose:"🌟",line:"앞치마 별 자수랑 잘 어울려요."},{pose:"☕",line:"은은한 조명 아래 잔잔히 웃어요."},{pose:"😌",line:"조용한 음악처럼 포근한 컷이네요."}],"kid-suyeon":[{pose:"✌️",line:"아빠한테 자랑할 거라 브이!"},{pose:"🌟",line:"반짝반짝 별처럼 크게 웃을래!"},{pose:"🙌",line:"아빠아! 나 점프하는 거 봐 봐!"},{pose:"🎀",line:"양갈래 머리 예쁘게 나왔지?"},{pose:"🫶",line:"아빠랑 같이 찍으면 제일 좋아!"},{pose:"😜",line:"오빠 몰래 장난꾸러기 표정!"}],"kid-suhyeon":[{pose:"😎",line:"…굳이 찍자면 서 있을게."},{pose:"📚",line:"…책 살짝 덮고 서 있을게."},{pose:"😒",line:"수연아, 렌즈 앞에서 뛰지 마."},{pose:"🫡",line:"…아빠, 옆에 가만히 서 있어."},{pose:"😌",line:"…웃는 거 아니야. 원래 이래."},{pose:"👍",line:"찍고 싶어서 온 건 아니지만…"}],"pet-cat":[{pose:"🐱",line:"찍으려면 빨리 찍으라옹."},{pose:"🍞",line:"식빵 자세가 제일 완벽하다옹."},{pose:"🙈",line:"관심 없는 척 살짝 고개 돌린다옹."}],"pet-dog":[{pose:"🐶",line:"꼬리가 먼저 브이 흔들어요!"},{pose:"🐾",line:"카메라 앞에 발도장 꾹 찍어요!"},{pose:"🎾",line:"찍고 나서 공 던져 주실 거죠?!"}],"pet-rabbit":[{pose:"🐰",line:"귀를 쫑긋 세우고 가만히 있어요."},{pose:"🥕",line:"당근처럼 달콤한 미소 지을래요."},{pose:"🌸",line:"조용히 곁에 앉아 찍을게요."}],"pet-bori":[{pose:"🐾",line:"듬직하게 자리 잡고 앉았어요, 멍."},{pose:"🦴",line:"큰 꼬리 살랑이며 웃어볼게요, 멍."},{pose:"💛",line:"제 옆에서 천천히 찍어요, 멍."}]});
  const PHOTO_NAMES=Object.freeze({hani:'하니',yuna:'유나',mir:'미르',seoyun:'서윤',dohyun:'도연',serin:'세린',yuri:'유리',arin:'아린',gaeun:'가은',jieun:'지은',haru:'하루',naeun:'나은',hina:'히나',minji:'민지',sooyeon:'수연',sua:'수아',taeo:'채원',hyejin:'혜진',ieum:'이음',daon:'다온',yoonseul:'윤슬',iseul:'이슬',eunha:'은하','kid-suyeon':'수연이','kid-suhyeon':'수현이','pet-cat':'치즈','pet-dog':'크림','pet-rabbit':'모찌','pet-bori':'보리'});
  const PHOTO_IMAGES=Object.freeze({'pet-cat':'cheese','pet-dog':'cream','pet-rabbit':'mochi','pet-bori':'bori','kid-suyeon':'','kid-suhyeon':''});
  function photoboothFor(now,catalog){
    const k=new Date(new Date(now).getTime()+32400000),day=k.toISOString().slice(0,10),dow=k.getUTCDay(),weekend=dow===0||dow===6;
    let seed=2166136261;for(const c of day+'|photobooth')seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
    const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8),ids=Object.keys(catalog);
    const staff=ids.filter(id=>!id.startsWith('kid-')&&!id.startsWith('pet-')),pets=ids.filter(id=>id.startsWith('pet-')),pick=list=>list.splice(next()%list.length,1)[0];
    const fourth=next()%4===0?['kid-suyeon','kid-suhyeon'][next()%2]:pick(pets);
    const people=weekend?['kid-suyeon','kid-suhyeon',pick(staff),pick(pets)]:[pick(staff),pick(staff),pick(staff),fourth];
    return {day,weekend,month:k.getUTCMonth()+1,date:k.getUTCDate(),cuts:people.map(id=>{const list=catalog[id];return {id,...list[next()%list.length]}})};
  }
  // 365 (12/6): each cut is a chibi pose cut from the office sprite already in the package; the line picks the pose. No new art files.
  const PHOTO_SPRITES=Object.freeze({iseul:'npc-barista-iseul',eunha:'npc-barista-eunha'});
  const PHOTO_POSES=Object.freeze({staff:Object.freeze(['wave','cheer','cup','bow','point','kneel-pet','exercise','walk-a','standing']),kid:Object.freeze(['wave','standing','startled','cling','walk-a','wave']),pet:Object.freeze(['sitting','standing','sleep'])});
  function photoFrameFor(id,line,slot,entry){
    if(!entry?.frames?.length||!entry.cell||!entry.atlas)return null;
    const names=new Set(entry.frames.map(f=>f.name)),index=Math.max(0,(PHOTO_CUTS[id]||[]).findIndex(c=>c.line===line)),side=slot%2?'left':'right';
    const kind=id.startsWith('kid-')?'kid':id.startsWith('pet-')?'pet':'staff',choices=PHOTO_POSES[kind].map(n=>kind==='staff'?n:n+'-'+side).filter(n=>names.has(n));
    const wanted=choices.length?choices[index%choices.length]:null;
    return entry.frames.find(f=>f.name===wanted)||entry.frames.find(f=>f.name==='standing'||f.name==='standing-'+side)||entry.frames[0];
  }
  const booth=document.createElement('button'),boothEmoji=document.createElement('span');
  booth.type='button';booth.className='hani-office-photobooth';booth.hidden=true;booth.setAttribute('aria-label','5층 스튜디오 · 오늘의 4컷 포토부스');
  boothEmoji.className='hani-office-photobooth-emoji';boothEmoji.setAttribute('aria-hidden','true');boothEmoji.textContent='📸';booth.append(boothEmoji);
  // Upper-left of the studio green screen (5F art 1672x941), 64px touch box centred at (318,132); staff heads and the 4-cut spot stay clear.
  booth.style.left=(286/(building.art?.width||1672)*100)+'%';booth.style.top=(100/(building.art?.height||941)*100)+'%';booth.style.width=(64/(building.art?.width||1672)*100)+'%';booth.style.height=(64/(building.art?.height||941)*100)+'%';map.append(booth);
  const boothCard=document.createElement('div'),boothSheet=document.createElement('div'),boothTitle=document.createElement('b'),boothDate=document.createElement('small'),boothClose=document.createElement('button'),boothGrid=document.createElement('div'),boothNote=document.createElement('small');
  boothCard.className='hani-office-photobooth-card';boothCard.hidden=true;boothCard.setAttribute('role','dialog');boothCard.setAttribute('aria-modal','true');boothCard.setAttribute('aria-label','오늘의 4컷');
  boothSheet.className='hani-office-photobooth-sheet';boothTitle.textContent='📸 오늘의 4컷';boothDate.className='hani-office-photobooth-date';boothClose.type='button';boothClose.className='hani-office-photobooth-close';boothClose.textContent='✕';boothClose.setAttribute('aria-label','닫기');
  boothGrid.className='hani-office-photobooth-grid';boothNote.className='hani-office-photobooth-note';boothNote.textContent='HANI STUDIO · 오늘 하루만 걸려 있는 사진이에요';
  const boothCuts=[0,1,2,3].map(()=>{const cut=document.createElement('figure'),photo=document.createElement('span'),chibi=document.createElement('span'),pose=document.createElement('span'),name=document.createElement('b'),line=document.createElement('small');cut.className='hani-office-photobooth-cut';photo.className='hani-office-photobooth-photo';pose.className='hani-office-photobooth-pose';name.className='hani-office-photobooth-name';line.className='hani-office-photobooth-line';chibi.className='hani-office-photobooth-chibi';chibi.hidden=true;chibi.setAttribute('aria-hidden','true');photo.append(chibi,pose);cut.append(photo,name,line);boothGrid.append(cut);return {photo,chibi,pose,name,line}});
  boothSheet.append(boothTitle,boothDate,boothClose,boothGrid,boothNote);boothCard.append(boothSheet);root.append(boothCard);
  function updatePhotobooth(){
    const hidden=activeFloor!=='creative'||map.dataset.art!=='floor';
    if(booth.hidden!==hidden)booth.hidden=hidden;if(hidden)closePhotobooth(false);
  }
  function openPhotobooth(){
    if(booth.hidden||!sceneVisible()||document.getElementById('app')?.classList.contains('login-locked'))return;
    const shot=photoboothFor(Date.now(),PHOTO_CUTS);closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;
    boothDate.textContent=shot.month+'월 '+shot.date+'일 · '+(shot.weekend?'주말 가족 촬영':'오늘 스튜디오 손님');
    shot.cuts.forEach((c,i)=>{const s=boothCuts[i],img=Object.hasOwn(PHOTO_IMAGES,c.id)?PHOTO_IMAGES[c.id]:c.id,sid=PHOTO_SPRITES[c.id]||c.id,entry=hdEntries.get(sid)||spriteEntries.get(sid),frame=photoFrameFor(c.id,c.line,i,entry);s.photo.dataset.chibi=String(!!frame);s.chibi.hidden=!frame;s.chibi.dataset.kind=c.id.startsWith('kid-')?'kid':c.id.startsWith('pet-')?'pet':'staff';if(frame){const [aw,ah]=entry.atlas,[cw,ch]=entry.cell;s.chibi.style.backgroundImage='url("'+HaniBuildingScene.spriteSource(sid,entry)+'")';s.chibi.style.backgroundSize=(aw/cw*100)+'% '+(ah/ch*100)+'%';s.chibi.style.backgroundPosition=(frame.rect[0]/((aw-cw)||1)*100)+'% '+(frame.rect[1]/((ah-ch)||1)*100)+'%';s.chibi.style.setProperty('--chibi-ratio',String(cw/ch));s.photo.style.backgroundImage='';s.photo.dataset.kid='false';s.photo.dataset.emoji=''}else{s.photo.style.backgroundImage=img?`url("assets/profiles/thumb/hani-profile-${img}-128.webp")`:'';s.photo.dataset.kid=String(!img);s.photo.dataset.emoji=img?'':c.id==='kid-suyeon'?'👧':'👦'}s.pose.textContent=c.pose;s.name.textContent=PHOTO_NAMES[c.id];s.line.textContent=c.line});
    boothCard.hidden=false;boothClose.focus?.();
  }
  function closePhotobooth(refocus=true){if(boothCard.hidden)return;boothCard.hidden=true;if(refocus&&!booth.hidden)booth.focus?.()}
  // S4 (12/6): the 2F lounge daily poll. One light question per KST day from the date only; six staff already voted with a reason. The chairman's pick lives in memory only and is gone on reload. Nothing stored.
  const pollFreeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(pollFreeze);Object.freeze(o)}return o},DAILY_POLLS=pollFreeze([{id:"snack-bungeoppang",q:"오늘 탕비실 간식은?",a:{label:"붕어빵",emoji:"🐟",cheer:"회장님도 붕어빵파! 팥 넉넉히 데울게요♡",votes:["hani|바삭한 꼬리부터 먹는 게 정석이죠♡","hina|따끈한 팥 앙금이 진짜 최고예용♡","daon|한 입 크기라… 먹기 편하더라고요 😅"]},b:{label:"호떡",emoji:"🥞",cheer:"회장님과 같은 편! 달달함 지수 최고예요!!✨",votes:["serin|꿀 시럽이 기분 곡선을 올려줘요!! ✨","dohyun|갓 구운 호떡이 역시 진리죠 ☕","sua|노릇하게 구워진 겉면이 좋아요ㅎㅎ"]}},{id:"coffee-temp",q:"오후 커피는 어떤 걸로?",a:{label:"아이스",emoji:"🧊",cheer:"시원하게 가시죠! 오후 페이스 바로 올라가요!",votes:["sooyeon|시원하게 한 모금 마셔야 정신이 번쩍!","serin|얼음 소리만 들어도 집중력 급상승!!","yuna|시원한 커피 마시고 씩씩하게 일해요!","minji|투명한 얼음 컵이 보기만 해도 상쾌해요!"]},b:{label:"따뜻하게",emoji:"☕",cheer:"향긋하게 내려드릴게요! 마음까지 포근해요.",votes:["iseul|따뜻해야 원두 향이 깊게 느껴져요.","dohyun|식후엔 따뜻한 한 잔이 깔끔해요 ☕"]}},{id:"lunch-soup",q:"오늘 점심 국물 메뉴는?",a:{label:"김치찌개",emoji:"🍲",cheer:"오늘 점심 안건 통과! 든든히 먹고 옵시다.",votes:["taeo|점심엔 역시 든든한 한 그릇입니다.","jieun|오후 집중을 위한 필수 에너지예요."]},b:{label:"칼국수",emoji:"🍜",cheer:"딱 좋네요! 근처 맛집 자리 먼저 볼게요.",votes:["gaeun|부담 없이 깔끔하게 먹기 참 좋아요.","naeun|따뜻한 면 요리 먹으면 속이 편해요!","mir|하얀 김이 피어오르는 게 포근해. 헤헤.","hyejin|쫄깃한 면발에 국물까지 완벽해요!"]}},{id:"work-music",q:"집중할 때 듣는 음악은?",a:{label:"잔잔한 연주",emoji:"🎹",cheer:"차분한 선율이 딱이죠! 편안히 들으세요.",votes:["eunha|은은한 연주가 카페 조명 같아 좋아요.","yoonseul|책장 넘기는 소리처럼 포근한 선율이에요.","seoyun|흐름 안 깨고 집중하기 딱 좋아요 💜"]},b:{label:"신나는 리듬",emoji:"🎧",cheer:"리듬 맞춰 힘내봐요! 색감처럼 산뜻해요 ✨",votes:["arin|경쾌한 박자가 기분을 밝게 채워줘요 ✨","sooyeon|신나는 비트 들으면 속도가 빨라져요!","hina|통통 튀는 리듬이 진짜 신나용♡"]}},{id:"desk-note",q:"회의 메모는 어디에 적나요?",a:{label:"종이 수첩",emoji:"📓",cheer:"역시 손글씨죠! 오늘도 꼼꼼히 챙길게요!",votes:["hyejin|직접 손으로 적어야 기억에 남아요!","ieum|생각의 흐름을 펜으로 엮기 좋아요.","yoonseul|사각거리는 종이 감촉이 참 따뜻해요.","gaeun|중요한 일정을 한눈에 보기 편해요."]},b:{label:"노트북",emoji:"💻",cheer:"정리가 한결 빠르죠! 바로 공유할게요 💜",votes:["seoyun|바로 정리하고 찾기 쉬워서 편해요 💜","yuri|기록 검색과 정돈 품질이 PASS입니다 ✅"]}},{id:"early-night",q:"일할 때 더 잘 되는 시간은?",a:{label:"아침형",emoji:"🌅",cheer:"상쾌한 아침 편이시네요! 활기차게 시작해요!",votes:["naeun|아침 햇살 받으며 시작하면 상쾌해요!","yuna|오전에 머리 맑을 때 제일 잘 풀려요!","jieun|아침 루틴이 잡히면 하루가 든든해요."]},b:{label:"올빼미형",emoji:"🦉",cheer:"고요한 밤이 잘 맞죠. 천천히 몰입해요, 헤헤.",votes:["mir|다들 잠든 고요한 밤이 참 좋아. 헤헤.","haru|방해 없는 밤 시간이 몰입엔 최고죠.","dohyun|조용할수록 집중이 잘 됩니다 ☕"]}},{id:"elevator-stairs",q:"이층 오갈 때 주로 어느 쪽?",a:{label:"걸어서 계단",emoji:"🪜",cheer:"같이 걸어 올라가요! 다리가 가벼워져요!",votes:["sooyeon|가볍게 계단 오르면 몸이 확 풀려요!","naeun|틈틈이 움직이는 좋은 활력 루틴이죠!"]},b:{label:"엘리베이터",emoji:"🛗",cheer:"잠깐 숨 돌리며 타는 게… 마음이 편해요 😅",votes:["daon|커피 들고 이동할 땐… 안전이 제일이죠 😅","taeo|체력 안배 차원에서 합리적 선택입니다.","sua|서류 들고 오갈 땐 편한 게 최고예요ㅎㅎ","ieum|조용히 생각 정리하며 이동하기 좋아요."]}},{id:"weekend-home-out",q:"주말 하루는 어떻게 보내요?",a:{label:"집콕 휴식",emoji:"🏠",cheer:"집에서 푹 쉬는 게 최고의 충전이죠 ☕",votes:["dohyun|조용히 집에서 쉬어야 재충전되죠 ☕","daon|이불 속에서… 느긋하게 쉬는 게 좋아요.","eunha|따뜻한 차 마시며 잔잔히 쉬고 싶어요.","yuri|휴식 효율과 회복도 모두 PASS입니다."]},b:{label:"바깥 나들이",emoji:"🌳",cheer:"역시 바깥 바람이 최고죠! 좋은 풍경 찍어요!",votes:["minji|햇살 좋은 날엔 카메라 들고 나가야죠!","hani|바람 쐬고 오면 새 아이디어가 샘솟아요♡"]}},{id:"screen-movie-drama",q:"퇴근 후 한 편 본다면?",a:{label:"영화 한 편",emoji:"🎬",cheer:"오늘 밤 상영 확정! 멋진 장면 기다려져요!",votes:["minji|두 시간 안에 꽉 찬 여운이 남잖아요!","haru|깔끔하게 기승전결 즐기기에 딱이죠.","arin|큰 화면의 예쁜 색감이 참 멋있어요 🎨"]},b:{label:"드라마 정주행",emoji:"📺",cheer:"회장님도 정주행파! 간식 챙겨 같이 봐요♡",votes:["hani|다음 화가 궁금해서 계속 보게 되죠♡","sua|인물들 이야기 따라가는 재미가 커요ㅎㅎ","hina|주인공 응원하면서 보면 시간 순삭이예용♡"]}},{id:"pet-cat-dog",q:"마음이 더 끌리는 동물은?",a:{label:"고양이",emoji:"🐱",cheer:"조용한 매력이 참 좋죠. 같이 미소 짓네, 헤헤.",votes:["mir|식빵 굽고 조용히 앉아 있는 게 좋아. 헤헤.","eunha|고요하게 곁에 머무는 온기가 포근해요."]},b:{label:"강아지",emoji:"🐶",cheer:"반갑게 꼬리 흔드는 모습만 봐도 행복해요!",votes:["yuna|씩씩하게 달려오는 모습이 너무 귀여워요!","iseul|해맑게 웃는 얼굴 보면 마음이 녹아요.","naeun|같이 산책 나가면 기분이 확 밝아져요!","ieum|눈 마주치면 다정하게 마음을 이어줘요."]}},{id:"snack-sweet-salty",q:"오후 당 충전 간식 취향은?",a:{label:"달콤한 쿠키",emoji:"🍪",cheer:"달콤한 쿠키 드릴게용! 기분 완전 좋아져용♡",votes:["hina|바삭 달콤한 버터 향이 진짜 최고예용♡","iseul|따뜻한 라떼랑 곁들이면 찰떡이에요.","arin|예쁜 모양 쿠키는 보기만 해도 설레요 ✨"]},b:{label:"짭짤한 과자",emoji:"🥨",cheer:"바삭한 식감 기준 PASS! 깔끔한 선택입니다 ✅",votes:["yuri|질리지 않는 담백함이 통과 기준이에요 ✅","taeo|단맛보다 담백한 쪽이 오래 먹기 좋습니다.","serin|바삭한 리듬에 손이 계속 가요!! ✨"]}},{id:"dinner-chicken-pizza",q:"금요일 저녁 야식 메뉴는?",a:{label:"바삭 치킨",emoji:"🍗",cheer:"금요일엔 역시 치킨이죠! 기분 최고예요!",votes:["yuna|바삭한 소리만 들어도 피로가 날아가요!","sooyeon|한 주 마무리엔 화끈한 치킨이 정석!","serin|행복 지수가 수직 상승하는 메뉴예요!!","hani|다 같이 나눠 먹기 제일 좋은 메뉴죠♡"]},b:{label:"따끈 피자",emoji:"🍕",cheer:"치즈 쭉 늘어나는 피자! 후회 없는 픽이에요.",votes:["haru|취향껏 골라 먹는 토핑 구성이 좋아요.","gaeun|한 조각씩 깔끔히 나누어 먹기 편해요."]}},{id:"tea-or-coffee",q:"회의 중 마실 따뜻한 음료는?",a:{label:"향긋한 차",emoji:"🍵",cheer:"따뜻한 차 한 잔으로 편안히 대화해요!",votes:["naeun|은은한 차 향이 긴장을 부드럽게 풀어줘요.","yoonseul|잔을 감싸 쥐면 마음이 차분히 가라앉아요."]},b:{label:"진한 커피",emoji:"☕",cheer:"깔끔한 커피로 회의 집중력 올려봐요 ☕",votes:["dohyun|회의 전엔 진한 커피 한 잔이 기본이죠 ☕","iseul|고소한 원두 향이 생각을 또렷하게 해요.","seoyun|메모하면서 마시기 딱 좋은 짝꿍이에요 💜","jieun|회의 집중력을 지키는 든든한 지원군이에요."]}},{id:"break-walk-desk",q:"점심 먹고 남은 시간에는?",a:{label:"잠깐 산책",emoji:"🚶",cheer:"가볍게 걸으며 바람 쐬고 와요, 헤헤.",votes:["mir|하늘 한 번 올려다보면 기분이 맑아져. 헤헤.","sooyeon|햇볕 쬐며 걸어야 오후도 가뿐하죠!","minji|골목 풍경 구경하다 보면 영감이 떠올라요!"]},b:{label:"책상 휴식",emoji:"🪴",cheer:"잠깐 눈 감고 쉬는 여유, 아주 현명한 선택이에요.",votes:["jieun|짧은 휴식을 적립해 둬야 오후가 든든하죠.","hyejin|자리에서 물 한 잔 마시며 차분히 쉬어요.","daon|조용히 숨 고르고… 오후 준비하는 게 좋아요."]}},{id:"desk-light",q:"책상 위 조명은 어떤 느낌?",a:{label:"환한 조명",emoji:"🌞",cheer:"선명한 조도 확인 완료! 눈도 편하고 PASS입니다 ✅",votes:["yuri|글자가 또렷하게 보여야 실수가 없어요 ✅","gaeun|일정표 볼 때도 환한 빛이 훨씬 깔끔해요.","hyejin|수첩 글씨까지 밝고 선명하게 잘 보여요!","taeo|집중 환경은 밝고 명료한 쪽이 좋습니다."]},b:{label:"은은한 스탠드",emoji:"💡",cheer:"아늑한 불빛 아래서 차분히 함께해요.",votes:["eunha|별빛처럼 은은해야 마음이 편안해져요.","arin|따뜻한 색감이 작업 공간 분위기를 살려줘요 ✨"]}},{id:"read-paper-ebook",q:"책 읽을 때 더 좋은 방식은?",a:{label:"종이책",emoji:"📚",cheer:"종이 내음과 책갈피 감성, 정말 반갑네요!",votes:["yoonseul|문장 옆에 작은 책갈피 꽂는 재미가 있어요.","haru|손끝에 닿는 종이 질감이 참 고급스럽죠."]},b:{label:"전자책",emoji:"📱",cheer:"원하는 구절 바로 찾아서 이어 보기 좋아요!",votes:["ieum|어디서든 기록을 바로 엮어 두기 편해요.","seoyun|가볍게 여러 권 들고 다닐 수 있어요 💜","serin|밑줄 모으기 기능이 진짜 편리해요!! ✨","sua|어두운 밤에도 편하게 읽을 수 있어요ㅎㅎ"]}},{id:"breakfast-menu",q:"바쁜 아침 간단 한 끼는?",a:{label:"따끈 토스트",emoji:"🍞",cheer:"노릇하게 구운 빵과 커피, 향긋한 아침이에요!",votes:["iseul|고소한 빵 냄새가 라떼랑 너무 잘 맞아요.","arin|노릇한 색감에 잼 바르면 그림 같아져요 🎨","haru|가볍지만 기분 좋게 시작할 수 있는 픽이죠."]},b:{label:"든든 주먹밥",emoji:"🍙",cheer:"든든한 아침 한 끼로 오전 일정도 거뜬해요.",votes:["gaeun|한 손에 깔끔히 들고 먹기 참 좋아요.","taeo|아침엔 역시 밥이 들어가야 든든합니다.","yuna|하나만 먹어도 힘이 불끈 솟아나요!"]}},{id:"lunch-pasta-curry",q:"점심 양식 고른다면 어느 쪽?",a:{label:"크림 파스타",emoji:"🍝",cheer:"부드러운 파스타로 예쁜 점심 즐겨요 ✨",votes:["arin|담음새가 예뻐서 기분까지 환해져요 🎨","hina|꾸덕하고 고소한 소스가 완전 제 취향이에용♡","sua|접시까지 깔끔히 비우게 되는 맛이에요ㅎㅎ","hani|부드러운 한 입에 마음이 사르르 녹아요♡"]},b:{label:"따끈한 카레",emoji:"🍛",cheer:"속까지 따뜻해지는 카레, 기분 좋은 승인이에요.",votes:["jieun|풍미가 깊어서 오후까지 에너지가 남아요.","dohyun|깔끔하게 한 그릇 비우기 딱 좋습니다 ☕"]}},{id:"bakery-pick",q:"빵집 가면 꼭 담는 빵은?",a:{label:"바삭 크루아상",emoji:"🥐",cheer:"겹겹이 바삭한 결! 역시 안목이 남다르세요.",votes:["haru|결마다 살아 있는 버터 풍미가 훌륭하죠.","seoyun|커피랑 곁들이면 오전이 든든해져요 💜"]},b:{label:"달콤 도넛",emoji:"🍩",cheer:"폭신폭신 달콤 도넛! 간식 시간 기대돼용♡",votes:["hina|동그란 모양부터 너무 귀엽고 달콤해용♡","yuna|한 입 베어 물면 웃음이 절로 나와요!","daon|달콤한 걸 먹으면… 긴장이 풀리더라고요 😅","minji|알록달록한 색감이 영화 소품 같잖아요!"]}},{id:"dessert-cake-icecream",q:"기념일 디저트로 딱인 건?",a:{label:"생크림 케이크",emoji:"🍰",cheer:"예쁘게 나눠 먹기 좋게 준비할게요ㅎㅎ",votes:["sua|기념일엔 역시 케이크가 가장 잘 어울려요ㅎㅎ","hani|모두 함께 초 불며 축하하기 좋잖아요♡","iseul|부드러운 크림이 커피랑 참 잘 어울려요."]},b:{label:"아이스크림",emoji:"🍨",cheer:"달콤 시원한 조합! 행복 지수 최고점이에요!! ✨",votes:["serin|한 스푼 뜨는 순간 기분이 확 올라가요!! ✨","mir|입안에서 사르르 녹는 느낌이 좋아. 헤헤.","yuri|깔끔한 뒷맛까지 완성도 PASS입니다 ✅"]}},{id:"travel-sea-forest",q:"휴가 떠나면 가고 싶은 곳은?",a:{label:"탁 트인 바다",emoji:"🌊",cheer:"시원한 파도 보러 출발! 기분 확 트여요!",votes:["sooyeon|시원한 바닷바람 맞으면 낭만 가득해요!","minji|수평선 담으면 그 자체로 명장면이에요!","eunha|잔잔한 파도 소리가 밤하늘처럼 포근해요.","hyejin|넓은 바다 보면 머릿속이 맑게 비워져요!"]},b:{label:"푸른 숲속",emoji:"🌲",cheer:"나무 그늘 아래서 쉬는 고요함, 참 좋지요.",votes:["yoonseul|초록빛 나무 사이를 걷는 기분이 좋아요.","mir|조용한 숲 바람 소리가 마음을 감싸줘요."]}},{id:"winter-warm-gear",q:"겨울 출근길 필수 방한템은?",a:{label:"포근 목도리",emoji:"🧣",cheer:"목이 따뜻해야 하루가 포근히 이어지죠.",votes:["ieum|부드럽게 감싸주면 찬 바람도 끄떡없어요.","yoonseul|코트 위에 두르면 겨울 시 한 편 같죠."]},b:{label:"따뜻한 장갑",emoji:"🧤",cheer:"손끝부터 따뜻하게 챙기시죠! 든든합니다.",votes:["taeo|손이 따뜻해야 업무 준비도 원활합니다.","naeun|손끝이 포근해야 발걸음도 가벼워져요!","daon|주머니에 안 넣어도 돼서… 안전하더라고요 😅","yuri|보온성과 활동성 기준 모두 통과입니다."]}},{id:"winter-fruit",q:"겨울 간식 과일 원픽은?",a:{label:"달콤한 귤",emoji:"🍊",cheer:"달콤한 귤 넉넉히 챙겨둘게요, 든든한 비타민!",votes:["jieun|서랍 속에 두면 간식 예산으로 최고예요.","sua|하나씩 까먹다 보면 금세 기분 좋아져요ㅎㅎ","eunha|은은하고 상큼한 향이 겨울밤과 어울려요."]},b:{label:"새콤한 딸기",emoji:"🍓",cheer:"회장님도 딸기파! 향긋한 걸로 골라올게요♡",votes:["hani|한 입 베어 물면 상큼함이 퍼지잖아요♡","arin|선명한 빨간 색감이 너무 사랑스러워요 🎨","hina|달콤새콤해서 진짜 멈출 수가 없어용♡"]}},{id:"afternoon-drink",q:"나른한 오후 상큼한 한 잔은?",a:{label:"달달 밀크티",emoji:"🧋",cheer:"부드럽고 달콤하게 정성껏 타드릴게요!",votes:["iseul|우유 거품처럼 부드러운 단맛이 매력적이에요.","hina|달달하고 고소해서 기분이 몽글해져용♡","daon|너무 쓰지 않고… 은근히 기운이 나더라고요.","ieum|오후의 나른함을 기분 좋게 달래줘요."]},b:{label:"상큼 주스",emoji:"🧃",cheer:"상큼한 비타민 한 잔으로 활력 충전해요!",votes:["naeun|비타민 채우면 오후 루틴이 훨씬 가벼워져요!","sooyeon|새콤달콤한 한 모금에 에너지가 살아나요!"]}},{id:"movie-snack",q:"영화 볼 때 꼭 챙기는 간식은?",a:{label:"고소한 팝콘",emoji:"🍿",cheer:"고소한 팝콘 준비 완료! 바로 상영 시작해요!",votes:["minji|극장 분위기 내는 데는 팝콘이 최고예요!","yuna|바삭바삭 집어 먹는 재미가 쏠쏠해요!"]},b:{label:"달콤 초콜릿",emoji:"🍫",cheer:"조용히 당 충전하며 보기 딱 좋죠 💜",votes:["seoyun|소리 안 나고 조용히 즐기기 좋아요 💜","hyejin|한 조각씩 천천히 녹여 먹으면 집중돼요!","jieun|적은 양으로도 당 충전 효율이 높아요.","haru|깊고 진한 여운이 영화와 잘 어울립니다."]}},{id:"weekend-hobby",q:"주말 오후 느긋한 취미는?",a:{label:"퍼즐 맞추기",emoji:"🧩",cheer:"빈틈없는 한 조각까지 완성도 PASS입니다 ✅",votes:["yuri|마지막 조각이 맞을 때 쾌감이 통과예요 ✅","ieum|흩어진 조각을 하나로 잇는 과정이 좋아요.","gaeun|차분히 정돈되어 가는 모습을 보면 편해요."]},b:{label:"보드게임",emoji:"🎲",cheer:"전략 대결 가시죠! 승률 패턴 분석 완료!! ✨",votes:["serin|수 싸움하며 웃는 재미가 최고예요!! ✨","taeo|규칙 안에서 치열하게 겨루는 맛이 있습니다.","sua|다 같이 둘러앉아 웃는 시간이 즐거워요ㅎㅎ"]}},{id:"commute-mode",q:"가까운 거리 이동할 때는?",a:{label:"자전거 타기",emoji:"🚲",cheer:"상쾌한 바람 가르며 씩씩하게 달려봐요!",votes:["sooyeon|페달 밟으며 바람 맞으면 기분 최고예요!","mir|동네 풍경이 천천히 스쳐 지나가, 헤헤.","arin|길가 예쁜 가게들 구경하기가 좋아요 ✨","naeun|기분 좋은 운동까지 겸할 수 있어서 좋아요!"]},b:{label:"지하철 타기",emoji:"🚆",cheer:"정시 도착이라… 마음 놓이고 편하더라고요 😅",votes:["daon|시간이 딱 맞춰져 있어서… 안심이 돼요 😅","dohyun|정확한 시간표대로 움직여 깔끔해요 ☕"]}},{id:"light-lunch",q:"가볍게 먹는 점심 한 끼는?",a:{label:"신선 샐러드",emoji:"🥗",cheer:"깔끔하고 가뿐한 오후 일정 준비 완료예요.",votes:["gaeun|점심 먹고 나서도 몸이 가벼워서 좋아요.","seoyun|오후에 식곤증 없이 집중 잘 돼요 💜","hyejin|싱싱한 채소가 깔끔히 정리된 느낌이에요!"]},b:{label:"든든 샌드위치",emoji:"🥪",cheer:"간편하면서도 포만감 지표가 아주 든든해요.",votes:["jieun|한 끼로 영양 균형과 효율을 다 잡아요.","yoonseul|책 읽으며 한 손으로 먹기에도 괜찮아요.","eunha|고소한 빵과 속 재료 조화가 참 포근해요."]}}].map(p=>{for(const k of ['a','b'])p[k].votes=p[k].votes.map(v=>{const i=v.indexOf('|');return {id:v.slice(0,i),line:v.slice(i+1)}});return p}));
  function dailyPollFor(now,polls){
    const k=new Date(new Date(now).getTime()+32400000),n=Math.floor(k.getTime()/86400000);
    return {day:k.toISOString().slice(0,10),poll:polls[(n*11)%polls.length]};
  }
  function dailyPollTally(poll,side){const a=poll.a.votes.length+(side==='a'?1:0),b=poll.b.votes.length+(side==='b'?1:0);return {a,b,percentA:Math.round(a/(a+b)*100)}}
  let pollPick=null;
  const pollBoard=document.createElement('button'),pollEmoji=document.createElement('span');
  pollBoard.type='button';pollBoard.className='hani-office-poll';pollBoard.hidden=true;pollBoard.setAttribute('aria-label','2층 휴게실 · 오늘의 사내 투표');
  pollEmoji.className='hani-office-poll-emoji';pollEmoji.setAttribute('aria-hidden','true');pollEmoji.textContent='🗳️';pollBoard.append(pollEmoji);
  // On the framed picture above the 2F lounge (art 1672x941), 64px touch box centred at (1005,62); the sofa seats below stay clear.
  pollBoard.style.left=(973/(building.art?.width||1672)*100)+'%';pollBoard.style.top=(30/(building.art?.height||941)*100)+'%';pollBoard.style.width=(64/(building.art?.width||1672)*100)+'%';pollBoard.style.height=(64/(building.art?.height||941)*100)+'%';map.append(pollBoard);
  const pollCard=document.createElement('div'),pollSheet=document.createElement('div'),pollTitle=document.createElement('b'),pollQuestion=document.createElement('p'),pollClose=document.createElement('button'),pollChoices=document.createElement('div'),pollBar=document.createElement('div'),pollFill=document.createElement('span'),pollHint=document.createElement('small'),pollCheer=document.createElement('p'),pollList=document.createElement('ol'),pollNote=document.createElement('small');
  pollCard.className='hani-office-poll-card';pollCard.hidden=true;pollCard.setAttribute('role','dialog');pollCard.setAttribute('aria-modal','true');pollCard.setAttribute('aria-label','오늘의 사내 투표');
  pollSheet.className='hani-office-poll-sheet';pollTitle.textContent='🗳️ 오늘의 사내 투표';pollQuestion.className='hani-office-poll-q';pollClose.type='button';pollClose.className='hani-office-poll-close';pollClose.textContent='✕';pollClose.setAttribute('aria-label','닫기');
  pollChoices.className='hani-office-poll-choices';pollBar.className='hani-office-poll-bar';pollBar.hidden=true;pollFill.className='hani-office-poll-fill';pollBar.append(pollFill);pollHint.className='hani-office-poll-hint';pollCheer.className='hani-office-poll-cheer';pollCheer.hidden=true;pollList.className='hani-office-poll-list';pollList.hidden=true;pollNote.className='hani-office-poll-note';pollNote.textContent='HANI 휴게실 · 고른 표는 저장하지 않아요';
  const pollSides=['a','b'].map(side=>{const button=document.createElement('button'),emoji=document.createElement('span'),label=document.createElement('span'),count=document.createElement('span');button.type='button';button.className='hani-office-poll-choice';button.dataset.pollSide=side;button.setAttribute('aria-pressed','false');emoji.className='hani-office-poll-choice-emoji';emoji.setAttribute('aria-hidden','true');label.className='hani-office-poll-choice-label';count.className='hani-office-poll-choice-count';button.append(emoji,label,count);pollChoices.append(button);return {button,emoji,label,count}});
  const pollVoters=[0,1,2,3,4,5].map(()=>{const item=document.createElement('li'),avatar=document.createElement('span'),mark=document.createElement('span'),name=document.createElement('b'),line=document.createElement('span');item.className='hani-office-poll-voter';avatar.className='hani-office-poll-avatar';mark.className='hani-office-poll-side';mark.setAttribute('aria-hidden','true');name.className='hani-office-poll-name';line.className='hani-office-poll-line';avatar.append(mark);item.append(avatar,name,line);pollList.append(item);return {item,avatar,mark,name,line}});
  pollSheet.append(pollTitle,pollQuestion,pollClose,pollChoices,pollBar,pollHint,pollCheer,pollList,pollNote);pollCard.append(pollSheet);root.append(pollCard);
  function updateDailyPoll(){
    const hidden=activeFloor!=='2f'||map.dataset.art!=='floor';
    if(pollBoard.hidden!==hidden)pollBoard.hidden=hidden;if(hidden)closeDailyPoll(false);
  }
  function renderDailyPoll(){
    const {day,poll}=dailyPollFor(Date.now(),DAILY_POLLS),side=pollPick?.day===day&&pollPick.id===poll.id?pollPick.side:null,tally=dailyPollTally(poll,side);
    pollQuestion.textContent=poll.q;
    pollSides.forEach((s,i)=>{const option=poll[i?'b':'a'];s.emoji.textContent=option.emoji;s.label.textContent=option.label;s.count.textContent=side?tally[i?'b':'a']+'표':'';s.button.setAttribute('aria-pressed',String(side===(i?'b':'a')))});
    pollBar.hidden=!side;pollList.hidden=!side;pollCheer.hidden=!side;
    pollHint.textContent=side?'회장님 한 표까지 '+(tally.a+tally.b)+'표 · 다른 쪽을 눌러 바꿀 수 있어요':'직원 '+(poll.a.votes.length+poll.b.votes.length)+'명이 먼저 골랐어요 · 회장님 한 표를 눌러 보세요';
    if(!side)return;
    pollFill.style.width=tally.percentA+'%';
    const chosen=poll[side],first=chosen.votes[0];pollCheer.textContent=(PHOTO_NAMES[first.id]||first.id)+' · '+chosen.cheer;
    const votes=[...poll[side].votes.map(v=>[side,v]),...poll[side==='a'?'b':'a'].votes.map(v=>[side==='a'?'b':'a',v])];
    pollVoters.forEach((s,i)=>{const entry=votes[i];s.item.hidden=!entry;if(!entry)return;const [k,v]=entry;s.avatar.style.backgroundImage=`url("assets/profiles/thumb/hani-profile-${v.id}-128.webp")`;s.mark.textContent=poll[k].emoji;s.name.textContent=PHOTO_NAMES[v.id]||v.id;s.line.textContent=v.line;s.item.dataset.side=k;s.item.dataset.chosen=String(k===side)});
  }
  function voteDailyPoll(side){const {day,poll}=dailyPollFor(Date.now(),DAILY_POLLS);pollPick={day,id:poll.id,side};renderDailyPoll()}
  function openDailyPoll(){
    if(pollBoard.hidden||!sceneVisible()||document.getElementById('app')?.classList.contains('login-locked'))return;
    closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;renderDailyPoll();pollCard.hidden=false;pollClose.focus?.();
  }
  function closeDailyPoll(refocus=true){if(pollCard.hidden)return;pollCard.hidden=true;if(refocus&&!pollBoard.hidden)pollBoard.focus?.()}
  // S5 (12/8): the kids' treasure hunt. One hiding spot per KST day from the date only; weekends 9-21 and weekday evenings 18-21 KST. The teller alternates by day. Found state lives in memory only and is gone on reload. Nothing stored.
  const TREASURE_SPOTS=Object.freeze([Object.freeze({id:"lobby-lounge",floor:"1f",label:"1층",place:"1층 로비 라운지 동그란 탁자",emoji:"🍪",item:"이슬 언니가 구운 쿠키",x:1390,y:385,hint:Object.freeze({"kid-suyeon":"아빠아! 1층 로비 동그란 탁자에 달콤한 거 놨어!","kid-suhyeon":"…1층 로비 라운지 동그란 탁자 쪽, 가 봐."}),found:Object.freeze({"kid-suyeon":"이슬 언니가 구워 준 쿠키야! 아빠랑 같이 먹을래🍪","kid-suhyeon":"…바삭한 쿠키야. 아빠 먹으라고 둔 거야."})}),Object.freeze({id:"store-shelf",floor:"1f",label:"1층",place:"1층 편의점 과자 선반",emoji:"🍬",item:"딸기 사탕 한 봉지",x:275,y:530,hint:Object.freeze({"kid-suyeon":"아빠! 1층 편의점 과자 선반 사이를 잘 봐 봐!","kid-suhyeon":"…1층 편의점 과자 선반에 몰래 숨겼대."}),found:Object.freeze({"kid-suyeon":"달콤한 딸기 사탕 찾았다! 하나씩 나눠 먹자🍬","kid-suhyeon":"…딸기 맛 사탕이야. 수연이가 고른 거야."})}),Object.freeze({id:"notice-board",floor:"1f",label:"1층",place:"1층 로비 게시판",emoji:"💌",item:"아빠한테 쓴 쪽지",x:1258,y:118,hint:Object.freeze({"kid-suyeon":"아빠! 1층 로비 게시판에 꼭 봐야 할 거 붙여 놨어!","kid-suhyeon":"…1층 로비 게시판 구석, 아빠 거 있어."}),found:Object.freeze({"kid-suyeon":"아빠한테 쓴 비밀 쪽지야! 오빠도 같이 썼어💌","kid-suhyeon":"…아빠한테 쓴 쪽지야. 별일 아니야, 그냥."})}),Object.freeze({id:"lounge-2f",floor:"2f",label:"2층",place:"2층 휴게실 소파 앞 탁자",emoji:"🧸",item:"작은 곰 인형",x:1250,y:300,hint:Object.freeze({"kid-suyeon":"아빠아! 2층 휴게실 소파 앞 탁자에 귀여운 친구 있어!","kid-suhyeon":"…2층 휴게실 소파 앞 탁자 위에 두고 왔어."}),found:Object.freeze({"kid-suyeon":"우와, 작은 곰 인형이다! 아빠 닮아서 포근해🧸","kid-suhyeon":"…작은 곰 인형이야. 수연이가 아빠 준대."})}),Object.freeze({id:"lounge-4f",floor:"4f",label:"4층",place:"4층 라운지 소파 앞 탁자",emoji:"🎁",item:"리본 묶은 선물 상자",x:340,y:815,hint:Object.freeze({"kid-suyeon":"아빠! 4층 라운지 소파 앞 탁자 위에 반짝이는 거!","kid-suhyeon":"…4층 라운지 소파 앞 탁자. 수연이가 숨겼어."}),found:Object.freeze({"kid-suyeon":"예쁜 리본 묶은 선물 상자야! 아빠 얼른 열어 봐🎁","kid-suhyeon":"…리본 묶은 선물 상자야. 매듭은 내가 묶었어."})}),Object.freeze({id:"globe-4f",floor:"4f",label:"4층",place:"4층 회장실 지구본 옆",emoji:"⭐",item:"반짝이 별 스티커",x:555,y:175,hint:Object.freeze({"kid-suyeon":"아빠아! 4층 회장실 지구본 옆을 살짝 들여다봐!","kid-suhyeon":"…4층 회장실 지구본 옆에 작은 거 붙여 뒀어."}),found:Object.freeze({"kid-suyeon":"아빠 칭찬하는 반짝이 별 스티커야! 제일 큰 거⭐","kid-suhyeon":"…반짝이 별 스티커. 아빠 수첩에 붙이래."})}),Object.freeze({id:"library-5f",floor:"creative",label:"5층",place:"5층 서재 책장",emoji:"📕",item:"아빠가 찾던 책",x:1190,y:150,hint:Object.freeze({"kid-suyeon":"아빠! 5층 서재 책장 앞에 보물 숨겨 놨어!","kid-suhyeon":"…5층 서재 책장 가운데 칸, 아빠가 찾던 거."}),found:Object.freeze({"kid-suyeon":"아빠가 찾던 책 여기 있지롱! 윤슬 언니가 도와줬어📕","kid-suhyeon":"…아빠가 찾던 책, 내가 먼저 꽂아 뒀어."})}),Object.freeze({id:"kids-tent-5f",floor:"creative",label:"5층",place:"5층 키즈룸 텐트",emoji:"🖍️",item:"크레파스로 그린 가족 그림",x:1460,y:640,hint:Object.freeze({"kid-suyeon":"아빠아! 5층 키즈룸 텐트 안에 우리 비밀 보물 있어!","kid-suhyeon":"…5층 키즈룸 텐트 안. 수연이가 깔아 놨어."}),found:Object.freeze({"kid-suyeon":"크레파스로 그린 가족 그림이야! 아빠 멋있지?🖍️","kid-suhyeon":"…가족 그림이야. 테두리는 내가 그려 줬어."})}),Object.freeze({id:"gym-5f",floor:"creative",label:"5층",place:"5층 헬스장 짐볼 옆",emoji:"🏀",item:"말랑한 공",x:612,y:690,hint:Object.freeze({"kid-suyeon":"아빠! 5층 헬스장 짐볼 옆에서 통통 튀는 거 찾아봐!","kid-suhyeon":"…5층 헬스장 짐볼 옆 구석에 굴러갔어."}),found:Object.freeze({"kid-suyeon":"말랑한 공이다! 아빠랑 나랑 이따 같이 굴리자🏀","kid-suhyeon":"…말랑한 공이야. 아빠한테 안 아픈 걸로 골랐어."})})]);
  function treasureFor(now,spots){
    const k=new Date(new Date(now).getTime()+32400000),n=Math.floor(k.getTime()/86400000),dow=k.getUTCDay(),hour=k.getUTCHours(),weekend=dow===0||dow===6;
    return {day:k.toISOString().slice(0,10),active:weekend?hour>=9&&hour<21:hour>=18&&hour<21,spot:spots[(n*4)%spots.length],teller:n%2?'kid-suyeon':'kid-suhyeon'};
  }
  let treasureFound=null;
  const treasureButton=document.createElement('button');treasureButton.type='button';treasureButton.id='haniOfficeTreasure';treasureButton.className='btn hani-office-treasure';treasureButton.textContent='🗺️ 보물찾기';treasureButton.hidden=true;
  const treasureSpot=document.createElement('button'),treasureSpark=document.createElement('span');
  treasureSpot.type='button';treasureSpot.className='hani-office-treasure-spot';treasureSpot.hidden=true;treasureSpark.className='hani-office-treasure-spark';treasureSpark.setAttribute('aria-hidden','true');treasureSpark.textContent='✨';treasureSpot.append(treasureSpark);
  treasureSpot.style.width=(64/(building.art?.width||1672)*100)+'%';treasureSpot.style.height=(64/(building.art?.height||941)*100)+'%';map.append(treasureSpot);
  const treasureCard=document.createElement('div'),treasureSheet=document.createElement('div'),treasureTitle=document.createElement('b'),treasureClose=document.createElement('button'),treasurePrize=document.createElement('p'),treasureList=document.createElement('div'),treasureGo=document.createElement('button'),treasureNote=document.createElement('small');
  treasureCard.className='hani-office-treasure-card';treasureCard.hidden=true;treasureCard.setAttribute('role','dialog');treasureCard.setAttribute('aria-modal','true');treasureCard.setAttribute('aria-label','아이들 보물찾기');
  treasureSheet.className='hani-office-treasure-sheet';treasureClose.type='button';treasureClose.className='hani-office-treasure-close';treasureClose.textContent='✕';treasureClose.setAttribute('aria-label','닫기');treasurePrize.className='hani-office-treasure-prize';treasureList.className='hani-office-treasure-list';treasureGo.type='button';treasureGo.className='hani-office-treasure-go';treasureNote.className='hani-office-treasure-note';
  const treasureKids=[0,1].map(()=>{const row=document.createElement('div'),chibi=document.createElement('span'),talk=document.createElement('p'),name=document.createElement('b'),line=document.createElement('span');row.className='hani-office-treasure-kid';chibi.className='hani-office-treasure-chibi';chibi.setAttribute('aria-hidden','true');talk.className='hani-office-treasure-talk';name.className='hani-office-treasure-name';line.className='hani-office-treasure-line';talk.append(name,line);row.append(chibi,talk);treasureList.append(row);return {row,chibi,name,line}});
  treasureSheet.append(treasureTitle,treasureClose,treasurePrize,treasureList,treasureGo,treasureNote);treasureCard.append(treasureSheet);root.append(treasureCard);
  function treasureChibi(el,id,pose,side){
    const entry=hdEntries.get(id)||spriteEntries.get(id),frame=entry?.frames?.length&&entry.cell&&entry.atlas?entry.frames.find(f=>f.name===pose+'-'+side)||entry.frames.find(f=>f.name==='standing-'+side)||entry.frames.find(f=>f.name===pose)||entry.frames[0]:null;
    el.hidden=!frame;if(!frame)return;
    const [aw,ah]=entry.atlas,[cw,ch]=entry.cell;el.style.backgroundImage='url("'+HaniBuildingScene.spriteSource(id,entry)+'")';el.style.backgroundSize=(aw/cw*100)+'% '+(ah/ch*100)+'%';el.style.backgroundPosition=(frame.rect[0]/((aw-cw)||1)*100)+'% '+(frame.rect[1]/((ah-ch)||1)*100)+'%';el.style.setProperty('--chibi-ratio',String(cw/ch));
  }
  function updateTreasure(){
    const t=treasureFor(Date.now(),TREASURE_SPOTS),found=treasureFound?.day===t.day&&treasureFound.id===t.spot.id,locked=!document.getElementById('app')||document.getElementById('app').classList.contains('login-locked');
    const buttonHidden=locked||!t.active&&!found,label=found?'🗺️ 보물 찾음 ✓':'🗺️ 보물찾기';
    if(treasureButton.hidden!==buttonHidden)treasureButton.hidden=buttonHidden;if(treasureButton.textContent!==label)treasureButton.textContent=label;
    const spotHidden=locked||!t.active||found||activeFloor!==t.spot.floor||map.dataset.art!=='floor';
    if(!spotHidden&&treasureSpot.dataset.spot!==t.spot.id){treasureSpot.dataset.spot=t.spot.id;treasureSpot.setAttribute('aria-label',t.spot.place+' · 반짝이는 보물');treasureSpot.style.left=((t.spot.x-32)/(building.art?.width||1672)*100)+'%';treasureSpot.style.top=((t.spot.y-32)/(building.art?.height||941)*100)+'%'}
    if(treasureSpot.hidden!==spotHidden)treasureSpot.hidden=spotHidden;
    if(buttonHidden)closeTreasure(false);
  }
  function openTreasure(){
    updateTreasure();if(treasureButton.hidden||!sceneVisible())return;
    const t=treasureFor(Date.now(),TREASURE_SPOTS),found=treasureFound?.day===t.day&&treasureFound.id===t.spot.id,other=t.teller==='kid-suyeon'?'kid-suhyeon':'kid-suyeon';
    closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;treasureCard.dataset.mode=found?'found':'hint';
    treasureTitle.textContent=found?'🎉 보물 찾았다!':'🗺️ 오늘의 보물찾기';
    treasurePrize.hidden=!found;treasurePrize.textContent=found?t.spot.emoji+' '+t.spot.item:'';
    [t.teller,other].forEach((id,i)=>{const s=treasureKids[i],show=found||i===0;s.row.hidden=!show;if(!show)return;treasureChibi(s.chibi,id,found&&i===1?'standing':'wave',i?'left':'right');s.name.textContent=PHOTO_NAMES[id];s.line.textContent=(found?t.spot.found:t.spot.hint)[id]});
    const here=activeFloor===t.spot.floor&&map.dataset.art==='floor';
    treasureGo.hidden=found;treasureGo.textContent=here?'✨ 여기 '+t.spot.label+'에서 찾아볼게':'👣 '+t.spot.label+'으로 가기';
    treasureNote.textContent=found?'HANI 보물찾기 · 내일 또 숨겨 둘게요 · 기록은 저장하지 않아요':t.spot.label+' 어딘가 ✨ 반짝이를 눌러 보세요';
    treasureCard.hidden=false;(found?treasureClose:treasureGo).focus?.();
  }
  function goTreasure(){const t=treasureFor(Date.now(),TREASURE_SPOTS);closeTreasure(false);if(activeFloor!==t.spot.floor)selectFloor(t.spot.floor,true);else updateTreasure()}
  function findTreasure(){if(treasureSpot.hidden)return;const t=treasureFor(Date.now(),TREASURE_SPOTS);treasureFound={day:t.day,id:t.spot.id};updateTreasure();openTreasure()}
  function closeTreasure(refocus=true){if(treasureCard.hidden)return;treasureCard.hidden=true;if(refocus&&!treasureButton.hidden)treasureButton.focus?.()}
  // Each floor owns persistent decorative slots; positions are desk anchor + art offset.
  const deskProps=[];
  for(const floor of building.floors)for(const entry of building.art?.floors[floor.id].deskProps||[]){
    const anchor=building.art.anchors[entry.anchor];if(!anchor)continue;
    const prop=document.createElement('img');prop.className='hani-office-desk-props';prop.dataset.person=entry.id;
    prop.dataset.planned=String(Boolean(entry.planned));prop.setAttribute('aria-hidden','true');prop.alt='';prop.hidden=true;
    prop.style.left=(anchor.x+entry.offset[0]/building.art.width*100)+'%';
    prop.style.top=(anchor.y+entry.offset[1]/building.art.height*100)+'%';
    prop.style.width=entry.width/building.art.width*100+'%';
    prop.onload=()=>{prop.dataset.loaded='true'};prop.onerror=()=>{prop.dataset.loaded='false'};
    map.append(prop);deskProps.push({prop,floor:floor.id,src:building.deskPropArt[entry.id]});
  }
  // 12/23: two toys on 4F. The copier prints a silly page from what the chairman recorded today; the meeting-room screen opens the star-rating trial.
  // Both read HaniProcrastination.today() and HaniInsight.court(). Score, page number and "already seen" live in memory only. Nothing stored.
  const toyEsc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const COPIER_SVG='<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M34 6h48l4 20H30z" fill="#fff" stroke="#8c7fa6" stroke-width="2"/><rect x="10" y="24" width="100" height="26" rx="6" fill="#efeaf7" stroke="#6f6190" stroke-width="2.5"/><rect x="16" y="50" width="88" height="42" rx="6" fill="#d9cfeb" stroke="#6f6190" stroke-width="2.5"/><rect x="78" y="30" width="24" height="13" rx="3" fill="#3f3558"/><circle cx="85" cy="36.5" r="2.6" fill="#8ff0c4"/><circle cx="95" cy="36.5" r="2.6" fill="#8ff0c4"/><path d="M84 41q6 4 12 0" stroke="#ffc9e3" stroke-width="1.8" fill="none" stroke-linecap="round"/><rect x="26" y="58" width="68" height="7" rx="3.5" fill="#4b3f68"/><path class="toy-out" d="M34 61h52v24H34z" fill="#fff" stroke="#8c7fa6" stroke-width="2"/></svg>';
  const copier=document.createElement('button'),courtScreen=document.createElement('button'),toyCard=document.createElement('div'),toySheet=document.createElement('div'),toyClose=document.createElement('button'),toyBody=document.createElement('div');
  copier.type='button';copier.className='hani-office-copier';copier.hidden=true;copier.innerHTML=COPIER_SVG;
  courtScreen.type='button';courtScreen.className='hani-office-court';courtScreen.hidden=true;courtScreen.innerHTML='<span>⚖️ 별점 재판</span>';courtScreen.setAttribute('aria-label','4층 회의실 화면 · 회장님의 별점 재판');
  // Measured on floor-4f-217.webp (1672x941): on top of the low cabinet at the lower right, and the black meeting-room screen.
  for(const [el,x,y,w,h] of [[copier,1424,772,112,90],[courtScreen,1240,470,168,46]]){el.style.left=(x/(building.art?.width||1672)*100)+'%';el.style.top=(y/(building.art?.height||941)*100)+'%';el.style.width=(w/(building.art?.width||1672)*100)+'%';el.style.height=(h/(building.art?.height||941)*100)+'%';map.append(el)}
  toyCard.className='hani-office-toy-card';toyCard.hidden=true;toyCard.setAttribute('role','dialog');toyCard.setAttribute('aria-modal','true');toySheet.className='hani-office-toy-sheet';toyClose.type='button';toyClose.className='hani-office-toy-close';toyClose.textContent='✕';toyClose.setAttribute('aria-label','닫기');toyBody.className='hani-office-toy-body';toySheet.append(toyClose,toyBody);toyCard.append(toySheet);root.append(toyCard);
  let copierSeen='',copierPage=0,toyFrom=null,trial=null;
  const copierNoted=new Map(),copierToday=()=>{try{return window.HaniProcrastination?.today?.()||null}catch(_){return null}};
  function updateToys(){
    const hidden=activeFloor!=='4f'||map.dataset.art!=='floor';if(courtScreen.hidden!==hidden)courtScreen.hidden=hidden;if(copier.hidden!==hidden)copier.hidden=hidden;if(hidden)return;
    const feed=copierToday(),n=feed?.items.length||0,paper=!n?'none':feed.key===copierSeen?'read':'new';
    if(copier.dataset.paper!==paper){copier.dataset.paper=paper;copier.setAttribute('aria-label','미룬 일 먹는 복사기 · '+(paper==='new'?'새 종이가 나왔어요':paper==='read'?'오늘 종이 다시 보기':'오늘은 아직 배고파요'))}
  }
  const toyTalk=(name,line)=>'<div class="hani-office-toy-talk"><span class="hani-office-treasure-chibi" data-toy-chibi aria-hidden="true"></span><p><b>'+toyEsc(name)+'</b><span>'+toyEsc(line)+'</span></p></div>';
  const toyFace=(who,pose)=>{const el=toyBody.querySelector('[data-toy-chibi]');if(el)treasureChibi(el,who,pose,'right')};
  function openToy(from){closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;toyFrom=from;toyCard.hidden=false;toyClose.focus?.()}
  function closeToy(refocus=true){if(toyCard.hidden)return;toyCard.hidden=true;if(refocus&&toyFrom&&!toyFrom.hidden)toyFrom.focus?.()}
  function renderCopier(again=false){
    const feed=copierToday(),items=feed?.items||[],pages=feed?.pages||[];toyCard.setAttribute('aria-label','미룬 일 먹는 복사기');toyCard.dataset.toy='copier';
    if(!pages.length){
      toyBody.innerHTML='<b class="hani-office-toy-title">🖨️ 미룬 일 먹는 복사기</b><div class="hani-office-toy-machine" data-hungry="true">'+COPIER_SVG+'</div><p class="hani-office-toy-lead">꼬르륵… 오늘은 아직 빈속이에요.</p>'+toyTalk('유나','아무 기록이나 하나 넣어 주시면 이상한 종이가 나와요!')+'<button type="button" class="hani-office-treasure-go" data-toy="feed">미룬 일 하나 먹이러 가기</button>'+courtDoor();
      toyFace('yuna','wave');return;
    }
    const page=pages[copierPage%pages.length],number=copierPage%pages.length+1;
    toyBody.innerHTML='<b class="hani-office-toy-title">🖨️ 미룬 일 먹는 복사기</b><div class="hani-office-toy-chips">'+items.map(x=>'<span data-used="'+page.need.includes(x.id)+'">'+x.icon+' '+toyEsc(x.text)+'</span>').join('')+'</div><div class="hani-office-toy-machine" data-run="'+(again?'again':'first')+'">'+COPIER_SVG+'</div><article class="hani-office-toy-page"><small>HANI GROUP 복사실 · 분류 불가 문서</small><h3>'+toyEsc(page.title)+'</h3><p>'+toyEsc(page.body)+'</p><i>'+toyEsc(feed.stamps[(number-1)%feed.stamps.length])+'</i></article>'+toyTalk(PHOTO_NAMES[page.who]||page.who,page.say)+(pages.length>1?'<button type="button" class="hani-office-treasure-go" data-toy="page">한 장 더 뽑기 ('+number+'/'+pages.length+')</button>':'')+'<small class="hani-office-treasure-note">기록을 더 넣으면 다른 종이도 나와요</small>'+courtDoor();
    toyFace(page.who,number%2?'cheer':'wave');copierSeen=feed.key;updateToys();
  }
  function openCopier(){if(document.getElementById('app')?.classList.contains('login-locked'))return;copierPage=0;openToy(copier);renderCopier()}
  function trialToday(){
    const day=new Date(Date.now()+32400000).toISOString().slice(0,10);
    // Records may arrive after the first look, so an empty docket is asked again.
    if(trial?.day!==day||!trial.cases.length){let cases=[];try{cases=window.HaniInsight?.court?.(day)||[]}catch(_){cases=[]}trial={day,cases,round:0,wins:0,pick:null}}
    return trial;
  }
  function trialPics(){
    const c=trial?.cases[trial.round];if(toyCard.hidden||toyCard.dataset.toy!=='court'||!c)return;
    toyBody.querySelectorAll('.hani-office-toy-pic').forEach((el,i)=>{const src=c.sides[i]?.image();if(!src||el.querySelector('img[data-cover]'))return;const img=document.createElement('img');img.dataset.cover='true';img.alt='';img.onerror=()=>img.remove();img.src=src;el.append(img)});
  }
  globalThis.addEventListener?.('hani-media-ready',trialPics);
  function renderTrial(){
    const t=trialToday(),c=t.cases[t.round],title='<b class="hani-office-toy-title">⚖️ 회장님의 별점 재판</b>';toyCard.setAttribute('aria-label','회장님의 별점 재판');toyCard.dataset.toy='court';
    if(!t.cases.length){toyBody.innerHTML=title+'<p class="hani-office-toy-lead">아직 재판할 사건이 없어요.</p>'+toyTalk('채원','책·영화·맛집·소비 후기에 서로 다른 별점이 두 개만 있으면 바로 열겠습니다.');toyFace('taeo','standing');return}
    if(!c){const all=t.wins===t.cases.length;toyBody.innerHTML=title+'<p class="hani-office-toy-score">'+t.cases.length+'건 중 <b>'+t.wins+'건</b> 정답</p>'+toyTalk('채원',all?'기억력이 증거로 채택됐습니다. 회장님, 전부 맞히셨습니다!':t.wins*2>=t.cases.length?'과거의 회장님도 꽤 믿을 만한 증인이었습니다.':'취향이 그만큼 새로워지셨다는 뜻입니다. 무죄입니다.')+'<small class="hani-office-treasure-note">내일 새 사건이 접수돼요 · 결과는 저장하지 않아요</small>';toyFace('taeo',all?'cheer':'bow');return}
    const done=t.pick!==null,right=t.pick===c.answer,stars=v=>'★ '+(Math.round(v*10)/10);
    toyBody.innerHTML=title+'<small class="hani-office-toy-count">사건 '+(t.round+1)+'/'+t.cases.length+' · '+c.icon+' '+c.kind+'</small><p class="hani-office-toy-lead">'+toyEsc(c.question)+'</p><div class="hani-office-toy-sides">'+c.sides.map((s,i)=>'<button type="button" data-toy="pick" data-side="'+i+'"'+(done?' disabled data-win="'+(i===c.answer)+'"':'')+' data-mine="'+(t.pick===i)+'"><span class="hani-office-toy-pic">'+c.icon+'</span><b>'+toyEsc(s.name)+'</b>'+(done?'<em>'+stars(s.score)+'</em><small>'+s.date.replaceAll('-','.')+(s.first?'<br>처음엔 '+stars(s.first).replace(' ',''):'')+'</small>':'<small>이쪽이요!</small>')+'</button>').join('')+'</div>'+(done?toyTalk(PHOTO_NAMES[c.who]||c.who,right?(c.gap>=2?'정답! 이건 헷갈릴 수가 없죠.':'정답! 이 작은 차이를 기억하시네요!'):c.gap>=2?'이의 있습니다! 과거의 회장님은 정반대였어요.':'아깝다! 정말 조금 차이였어요.')+'<button type="button" class="hani-office-treasure-go" data-toy="next">'+(t.round+1<t.cases.length?'다음 사건':'판결 듣기')+'</button>':'');
    trialPics();
    if(done)toyFace(c.who,right?'cheer':'point');
  }
  function openCourt(){if(courtScreen.hidden||!sceneVisible()||document.getElementById('app')?.classList.contains('login-locked'))return;openToy(courtScreen);renderTrial()}
  const toyFocus=what=>(toyBody.querySelector('[data-toy="'+what+'"]')||toyClose).focus?.();
  const courtReady=()=>{try{return !!window.HaniInsight?.court?.(new Date(Date.now()+32400000).toISOString().slice(0,10)).length}catch(_){return false}};
  const courtDoor=()=>courtReady()?'<button type="button" class="hani-office-toy-link" data-toy="court">⚖️ 별점 재판도 열려 있어요</button>':'';
  function toyClick(event){
    const b=event.target.closest?.('[data-toy]'),what=b&&toyBody.contains(b)?b.dataset.toy:'';
    if(event.target===toyCard||event.target.closest?.('.hani-office-toy-close')===toyClose)closeToy();
    else if(what==='feed'){closeToy(false);if(typeof showView==='function')showView('procrastination')}
    else if(what==='page'){copierPage++;renderCopier(true);toyFocus('page')}
    else if(what==='pick'&&trial&&trial.pick===null){trial.pick=Number(b.dataset.side);if(trial.pick===trial.cases[trial.round].answer)trial.wins++;renderTrial();toyFocus('next')}
    else if(what==='next'&&trial){trial.round++;trial.pick=null;renderTrial();toyFocus('pick')}
    else if(what==='court'){renderTrial();toyFocus('pick')}
  }
  // Once per floor and per set of today's records, someone on the floor mentions it first. The owner speaks when present.
  function recordNote(){
    const feed=copierToday();if(!feed?.items.length||copierNoted.get(activeFloor)===feed.key)return null;
    const here=[...actors.values()].filter(a=>!a.hidden&&!a.dataset.resident&&!['seongmin','mir'].includes(a.dataset.person)&&a.dataset.visitor!=='true'&&!a.officeTravel&&a.dataset.walking!=='true');if(!here.length)return null;
    for(const item of feed.items){const actor=here.find(a=>a.dataset.person===item.who);if(actor)return {key:feed.key,actor,line:item.icon+' '+item.line}}
    // 히나는 자기 말투가 따로 있어서 남의 기록 이야기는 다른 직원이 해요
    const others=here.filter(a=>a.dataset.person!=='hina');if(!others.length)return null;
    const item=feed.items[Math.floor(Date.now()/60000)%feed.items.length],actor=others.sort((a,b)=>a.dataset.person.localeCompare(b.dataset.person))[Math.floor(Date.now()/60000)%others.length];
    return {key:feed.key,actor,line:item.icon+' 회장님, 오늘 '+item.label+' 기록하셨죠? 복사기가 신났어요!'};
  }
  window.haniOfficeCopier=openCopier;if(window.haniOfficeCopierWanted){window.haniOfficeCopierWanted=false;queueMicrotask(openCopier)}
  // Annual KST windows are read-only; the exclusive end includes Dec 26 23:59.
  // Future events add a row/atlas using the five shared CSS atlas rectangle presets.
  const officeEventCalendar=Object.freeze([
    Object.freeze({id:'christmas',atlas:'./assets/office-season/xmas.webp',startKst:'12-01T00:00',endKstExclusive:'12-27T00:00',decorations:Object.freeze([
      ['xmas-tree','event-tall','1f',493,435,112,136,'bottom-center',false],
      ['xmas-snow','event-window','1f',1580,230,160,204,'center',false],
      ['xmas-wreath','event-wall','1f',832,196,76,76,'center',false],
      ['xmas-gifts','event-floor','1f',520,443,48,36,'bottom-center',false],
      ['xmas-lights','event-wide','5f',1344,565,384,64,'bottom-center',true],
      // Office idea ⑤ (12/5): rooftop snowman on open tiles, chalk winter menu over the 1F cafe wall screen.
      ['xmas-snowman','event-snowman','5f',975,640,96,128,'bottom-center',false],
      ['xmas-menu','event-menu','1f',1603,615,104,60,'center',false]
    ].map(Object.freeze))})
  ]);
  // Opaque 120x110 patch in the same art coordinates; below props and actors.
  const baristaNight=document.createElement('span');baristaNight.className='hani-office-barista-night';baristaNight.setAttribute('aria-hidden','true');baristaNight.hidden=true;
  baristaNight.style.left=(1500/(building.art?.width||1672)*100)+'%';baristaNight.style.top=(610/(building.art?.height||941)*100)+'%';baristaNight.style.width=(120/(building.art?.width||1672)*100)+'%';baristaNight.style.height=(110/(building.art?.height||941)*100)+'%';map.append(baristaNight);
  // Approved four-frame art: one map-owned layer and persistent prop/event slots.
  const livePropLayer=document.createElement('div');livePropLayer.className='hani-office-live-props';livePropLayer.setAttribute('aria-hidden','true');livePropLayer.hidden=true;map.append(livePropLayer);
  const liveProps=[
    ['coffee-desk','coffee-steam','1f',115,745,32,48,'bottom-center'],
    ['coffee-counter','coffee-steam','1f',1530,720,32,48,'bottom-center'],
    ['plant','plant-sway','2f',1197,314,48,64,'bottom-center'],
    ['monitor','monitor-glow','3f',466,480,64,40,'center'],
    ['lantern','lantern-flicker','5f',1380,738,40,56,'bottom-center'],
    ['stamp','stamp-sparkle','3f',213,676,32,32,'center'],
    ['paper','paper-flutter','1f',1605,520,40,48,'center'],
    ...officeEventCalendar.flatMap(event=>event.decorations.map(decoration=>[...decoration,event]))
  ].map(([id,art,floor,x,y,width,height,anchor,nightOnly=false,event=null])=>{
    const prop=document.createElement('span');prop.className='hani-office-live-prop';prop.dataset.prop=id;prop.dataset.sprite=art;prop.dataset.anchor=anchor;prop.hidden=true;
    if(event){prop.dataset.event=event.id;prop.style.backgroundImage='url("'+event.atlas+'")'}
    prop.style.left=x/(building.art?.width||1672)*100+'%';prop.style.top=y/(building.art?.height||941)*100+'%';prop.style.width=width/(building.art?.width||1672)*100+'%';prop.style.height=height/(building.art?.height||941)*100+'%';
    livePropLayer.append(prop);return {prop,floor,nightOnly:nightOnly||id==='lantern',event};
  });
  function updateLiveProps(floor,background,isFloor,now=new Date()){
    const date=koreaTime(now).toISOString().slice(5,16);
    const activeEvents=new Set(officeEventCalendar.filter(event=>event.startKst<event.endKstExclusive
      ?date>=event.startKst&&date<event.endKstExclusive:date>=event.startKst||date<event.endKstExclusive));
    livePropLayer.hidden=!isFloor;
    for(const entry of liveProps)entry.prop.hidden=!isFloor||entry.floor!==floor.id||(entry.nightOnly&&background!==floor.nightBackground)||(!!entry.event&&!activeEvents.has(entry.event));
  }
  let activeFloor=building.floorRegistry.defaultFloorId,floorSnapshot=null,layoutKey="",backgroundToken=0,returnFloor=building.floorRegistry.defaultFloorId,displayedFloor=null;
  floorLabel.className="hani-building-floor-label";overflowChip.className="hani-building-overflow";const caption=document.createElement('div');caption.className='hani-building-floor-caption';const presenceNote=document.createElement('small');presenceNote.className='hani-building-presence-note';presenceNote.setAttribute('role','status');presenceNote.hidden=true;const nowLine=document.createElement('small');nowLine.className='hani-building-now-line';nowLine.hidden=true;caption.append(floorLabel,overflowChip,nowLine,presenceNote);root.querySelector('.hani-office-scroll').after(caption);
  const dramaCaption=document.createElement('small'),dramaTitle=document.createElement('b'),dramaSummary=document.createElement('span');dramaCaption.className='hani-building-drama-caption';dramaCaption.hidden=true;dramaCaption.append(dramaTitle,dramaSummary);caption.append(dramaCaption);const weeklyCard=document.createElement('section'),weeklyHead=document.createElement('b'),weeklyList=document.createElement('ul');weeklyCard.className='hani-building-weekly';weeklyCard.hidden=true;weeklyCard.setAttribute('aria-label','이번 주 사무실 하이라이트');weeklyCard.append(weeklyHead,weeklyList);caption.append(weeklyCard);let tapCatalogStarted=false;
  // View-only snack overlay. The table is the sole copy-edit point (up to 3 lines per staff id).
  const snackLines={
    hyejin:["회장님, 간식 감사합니다!","잠깐 수첩 덮고 맛있게 먹을게요.","가은님 몫도 살짝 나눠뒀어요."],
    ieum:["회장님, 간식 받았다고 적어둘게요.","파일철은 잠깐 덮고 잘 먹겠습니다.","회장님, 따뜻한 간식 감사해요."],
    hani:["회장님, 간식은 이번 Scope 안이네요♡","회장님, 당 충전 끝! 전략부터 잡을게요.","회장님 간식이라니, 헤헤 힘이 나네요♡"],
    gaeun:["회장님, 간식 타임도 일정에 넣어둘게요.","회장님 감사해요, 회의 준비도 마쳤어요.","회장님 덕분에 다음 일정도 든든하겠어요."],
    yuna:["회장님! 간식 접수는 제가 먼저 할게요!","감사합니다 회장님, 기운 내서 안내할게요!","회장님, 이 간식은 제 자리로 분류할게요!"],
    mir:["회장님, 간식 주시는 거예요? 헤헤.","회장님, 다들 좋아하네. 헤헤, 고마워요.","왜 기분이 좋지? 조금 더 볼게, 회장님."],
    seoyun:["회장님, 먼저 간식 범위부터 살펴볼게요.","회장님, 정리하면 맛있고 든든하네요 💜","회장님 덕분에 설계가 한결 잘 풀리네요."],
    dohyun:["회장님, 당 충전 완료. 테스트 통과요.","회장님, 간식 수령 완료. 구현 갑니다.","회장님, 간식 재현 완료. 바로 통과요 ☕"],
    serin:["회장님!! 간식 보급도 자동화 각인데요?!","회장님! 집중력 오르는 패턴이 보여요!!","회장님 감사해요!! 리서치 속도 올라가요!"],
    yuri:["회장님, 간식 품질 확인. 깔끔합니다.","회장님, 직접 먹어보니 PASS입니다.","회장님, 감사히 먹되 검수는 공정합니다."],
    arin:["회장님, 간식 색감까지 너무 예쁜데요? ✨","회장님, 잠깐 숨 쉬게 간식 타임 어때요?","회장님 고마워요, 마음까지 말랑해지네요!"],
    jieun:["회장님, 예산 밖이지만 이번만 승인할게요.","회장님, 사기 진작 예산으로 처리할게요.","회장님, 계획소비 맞죠? 감사히 먹을게요."],
    haru:["회장님, 오늘 간식 큐레이션 아주 좋네요.","회장님, 다들 좋아할 맛이에요. 고마워요.","회장님, 후회 없는 픽이네요. 고마워요."],
    daon:["회장님… 혹시 제 몫까지 주시는 건가요?","회장님 감사합니다… 아껴서 먹을게요.","회장님, 간식은 하방 위험이 전혀 없네요…"],
    naeun:["회장님, 칼로리는 제가 살짝 확인했어요!","회장님도 드셨어요? 같이 맛있게 먹어요!","회장님 고마워요! 기분 좋게 충전할게요."],
    hina:["회장님! 오늘 간식 센스 백점이에용♡","회장님 고마워용♡ 먹고 열심히 검수할게요!","와아 간식이다! 회장님 최고예용, 헤헤♡"],
    minji:["회장님, 간식 주시는 장면 바로 찍었어요!","컷! 회장님 미담 장면 하나 기록했어요.","회장님, 오늘 간식 연출 아주 완벽해요!"],
    sooyeon:["회장님! 간식 보급이라니 낭만상 가능해요!","회장님, 에너지 충전 끝! 힘내서 뛸게요!","회장님, 현장 보급 최고! 잘 먹을게요!"],
    yoonseul:["회장님, 이거 아세요? 책이랑 딱 맞아요!","회장님, 간식과 책이 여기서 이어지네요!","회장님 감사해요! 책갈피 꽂고 먹을게요."],
    sua:["회장님, 간식 기한 내 빈틈없이 먹을게요!","회장님이 챙겨주시다니, 헤헤ㅎㅎ 고마워요!","회장님, 잘 먹고 오후 제안서도 끝낼게요!"],
    taeo:["회장님, 정리하면 세 가지로 완벽합니다.","회장님, 간식 지원 건은 즉시 수용합니다.","회장님, 감사히 먹고 후속 실행 갈게요."]
  };
  // One event/staff table; birthday pairs are [own thanks, colleague congratulations].
  const eventLines={snack:snackLines,
    coffee:{
      hyejin:["회장님, 커피 한 잔 감사해요!","따뜻한 한 모금에 힘이 나네요.","숨 돌리고 바로 이어서 챙길게요."],
      ieum:["회장님, 커피와 함께 기록을 펼칠게요.","한 모금 쉬고 마지막 확인할게요.","회장님, 커피 감사해요."],
      hani:["회장님 커피라니, 오후 전략도 문제없어요♡","회장님, 커피로 팀 정렬 완료예요♡","회장님 센스 최고! 헤헤, 잘 마실게요♡"],
      gaeun:["회장님, 커피 타임도 일정에 반영해둘게요.","회장님 감사해요, 브리핑 준비도 마쳤어요.","회장님 덕분에 회의실 공기가 향긋해졌어요."],
      yuna:["회장님! 커피 배부는 제가 먼저 안내할게요!","감사합니다 회장님, 자리마다 잘 전달할게요!","회장님 커피 덕분에 안내 목소리가 밝아져요!"],
      mir:["회장님, 커피 향이 좋네. 헤헤, 고마워요.","왜 다들 웃지? 커피랑 연결되네, 회장님.","회장님, 따뜻한 잔이네. 조금 더 볼게."],
      seoyun:["회장님, 먼저 커피부터 마시고 설계 볼게요.","회장님, 정리하면 향도 좋고 든든해요 💜","회장님 커피 덕분에 구조가 깔끔히 잡혀요."],
      dohyun:["회장님, 커피 수령 완료. 빌드 통과요 ☕","회장님, 커피 패치 적용. 버그 0건요.","회장님, 커피 충전 완료. 바로 구현해요."],
      serin:["회장님!! 커피 보급도 자동화 각인데요?!","회장님! 커피 마시니 분석 패턴 보여요!!","회장님 감사해요!! 데이터 정리가 빨라져요!"],
      yuri:["회장님, 커피 온도·향 검수 깔끔합니다.","회장님, 직접 마셔보니 커피 PASS입니다.","회장님 감사해요. 오후 검증도 빈틈없습니다."],
      arin:["회장님, 커피잔 색감까지 너무 예쁜데요? ✨","회장님, 커피로 잠깐 숨 쉬는 건 어때요?","회장님 고마워요, 오후 여백이 따뜻해지네요!"],
      jieun:["회장님, 오늘 커피 건은 즉시 결재할게요.","회장님 덕분에 오후 집중도 지표가 올라가요.","회장님 감사해요, 마감 검토도 여유롭겠어요."],
      haru:["회장님, 오늘 원두 큐레이션 아주 좋네요.","회장님, 호불호 없는 깔끔한 픽이네요!","회장님, 다들 만족할 커피예요. 고마워요."],
      daon:["회장님… 혹시 제 커피도 챙겨주신 건가요?","회장님 감사합니다… 천천히 아껴 마실게요.","회장님, 이 커피는 졸음 위험이 없네요…"],
      naeun:["회장님, 기분 좋은 오후 루틴이 되겠어요!","회장님도 한 잔 드셨죠? 같이 잠깐 쉬어요!","회장님 고마워요! 산뜻한 리듬으로 갈게요."],
      hina:["회장님! 오늘 커피 센스도 백점이에용♡","회장님 고마워용♡ 마시고 꼼꼼히 볼게요!","와아 커피다! 회장님 최고예용, 헤헤♡"],
      minji:["회장님, 커피 돌리시는 훈훈한 컷 찍었어요!","회장님, 오후 카페 분위기 연출 완벽해요!","컷! 회장님 커피 미담도 한 장면 남겼어요."],
      sooyeon:["회장님! 커피 타임이라니 낭만상 최고예요!","회장님, 커피 보급 완료! 후반전도 뛸게요!","회장님 덕분에 여행지 카페 온 기분이에요!"],
      yoonseul:["회장님, 이거 아세요? 커피가 딱 맞아요!","회장님, 커피와 책이 여기서 이어지네요!","회장님 감사해요! 마시며 책장 넘길게요."],
      sua:["회장님, 식기 전에 빈틈없이 잘 마실게요!","회장님 커피라니, 헤헤ㅎㅎ 힘나네요!","회장님, 잘 마시고 오후 제안도 끝낼게요!"],
      taeo:["회장님, 정리하면 향·온도 모두 완벽합니다.","회장님, 커피 지원은 즉시 반영하겠습니다.","회장님, 잘 마시고 후속 미팅 정리할게요."]
    },
    applause:{
      hyejin:["회장님, 봐주셔서 감사합니다!","다음 실행도 빈틈없이 챙길게요.","가은님이랑 호흡 더 맞춰볼게요."],
      ieum:["회장님, 꼼꼼히 봐주셔서 감사해요.","열린 건 끝까지 챙겨볼게요.","완료 근거도 차근차근 확인할게요."],
      hani:["회장님 칭찬이라니, 헤헤 더 힘이 나네요♡","회장님, 우리 팀 호흡이 딱 맞아떨어졌어요♡","회장님 박수 덕분에 다음 전략도 든든해요♡"],
      gaeun:["회장님 칭찬 말씀도 회의록에 남겨둘게요.","회장님 감사해요, 후속 일정도 잘 챙길게요.","회장님 격려 덕분에 준비한 보람이 있어요."],
      yuna:["회장님! 칭찬 접수도 제가 일등으로 할게요!","회장님 박수 소리, 온 층에 안내할래요!","감사합니다 회장님! 더 밝게 연결해볼게요!"],
      mir:["회장님, 박수 쳐주시는 거예요? 헤헤.","회장님, 칭찬은 기분 좋네. 이건 연결되네.","왜 따뜻하지? 조금 더 볼게, 회장님."],
      seoyun:["회장님, 정리하면 함께 만든 결과예요 💜","회장님 칭찬 덕분에 다음 설계도 든든해요.","회장님, 먼저 팀원들 공부터 챙겨볼게요."],
      dohyun:["회장님, 칭찬 수신 완료. 다음 구현 가요.","회장님, 이번 릴리스도 깔끔히 통과요 ☕","회장님, 결과로 답할게요. 통과요."],
      serin:["회장님!! 사기 오르는 패턴이 보여요!!","회장님 박수에 자동화 영감이 솟아요!!","회장님 감사해요!! 이 기세로 더 파볼게요!"],
      yuri:["회장님, 근거 있는 칭찬 PASS입니다.","회장님, 다음 검수도 깔끔히 보겠습니다.","회장님, 칭찬은 기쁘되 기준은 유지합니다."],
      arin:["회장님, 칭찬 결이 너무 예쁜데요? ✨","회장님 고마워요, 디테일 챙긴 보람 있네요!","회장님, 기분 좋게 화면도 더 다듬을게요!"],
      jieun:["회장님, 오늘 성과는 만장일치 승인이네요.","회장님 덕분에 팀 사기 지표가 든든해요.","회장님 감사해요, 다음 마감도 잘 챙길게요."],
      haru:["회장님, 칭찬 타이밍도 베스트 픽이네요.","회장님 박수 덕분에 팀 만족도가 최고예요.","회장님, 더 좋은 큐레이션으로 답할게요."],
      daon:["회장님… 혹시 저도 칭찬에 포함인가요?","회장님 감사합니다… 더 꼼꼼히 살펴볼게요.","회장님 격려라면… 실수 확률도 줄어들겠어요."],
      naeun:["회장님 박수 소리에 어깨가 절로 펴지네요!","회장님 고마워요! 좋은 루틴으로 이어갈게요.","회장님 덕분에 오늘 리듬이 참 경쾌해요!"],
      hina:["회장님 칭찬이라니! 기분 백점 만점이에용♡","헤헤♡ 회장님 박수 받고 더 꼼꼼히 볼게용!","와아 신난다! 회장님 칭찬 최고예용, 헤헤♡"],
      minji:["회장님, 박수 치시는 명장면 바로 남겼어요!","컷! 오늘 하이라이트는 회장님 칭찬이에요.","회장님 덕분에 멋진 에피소드가 늘었어요!"],
      sooyeon:["회장님 박수, 경기장 함성보다 짜릿해요!","회장님! 칭찬 받고 낭만 있게 달려볼게요!","회장님 감사해요! 좋은 페이스로 뛸게요!"],
      yoonseul:["회장님, 이거 아세요? 칭찬은 큰 힘이에요!","회장님, 노력과 칭찬이 여기서 이어지네요!","회장님 감사해요! 기쁘게 다음 장 펼칠게요."],
      sua:["회장님 칭찬에 헤헤ㅎㅎ 더 빈틈없이 할게요!","회장님, 후속 실행까지 깔끔히 마무리할게요!","회장님 덕분에 다음 제안도 자신 있어요!"],
      taeo:["회장님, 정리하면 팀워크의 결과입니다.","회장님, 격려 말씀은 실행으로 잇겠습니다.","회장님, 긍정 피드백 확인. 후속 진행해요."]
    },
    cheer:{
      hyejin:["회장님 응원 덕에 힘이 불끈 나요!","오늘도 4층 비서실은 준비 완료예요.","개인 용무까지 꼼꼼히 챙길게요."],
      ieum:["회장님, 오늘도 함께 화이팅이에요.","4층 비서실 자리에서 열심히 배울게요.","서윤 선배께 질문할 용기가 나요."],
      hani:["회장님도 오늘 하루 화이팅이에요, 헤헤♡","네 회장님! 오늘 우선순위도 힘차게 갈게요♡","회장님 응원 받고 전 부서 화이팅할게요♡"],
      gaeun:["회장님 화이팅이에요, 오늘 일정 시작할게요.","네 회장님, 오늘 요청도 잘 정리할게요.","회장님 응원 덕분에 오늘 브리핑도 힘나네요."],
      yuna:["회장님도 오늘 하루 활기차게 화이팅이에요!","네 회장님! 작은 요청도 씩씩하게 챙길게요!","회장님 화이팅! 오늘 안내도 기운 넘쳐요!"],
      mir:["회장님, 화이팅! 헤헤, 기운이 연결되네.","왜 힘이 나지? 회장님도 오늘 화이팅이에요.","회장님 응원 좋네. 조금 더 볼게, 헤헤."],
      seoyun:["회장님 화이팅! 먼저 범위부터 살펴볼게요.","회장님, 정리하면 오늘도 힘차게 갑니다 💜","회장님 응원 덕분에 오늘 설계도 든든해요."],
      dohyun:["회장님, 화이팅 수신. 오늘 코드도 통과요.","회장님도 화이팅요. 바로 구현 들어갑니다 ☕","회장님, 오늘 목표 재현 완료. 화이팅요."],
      serin:["회장님 화이팅!! 오늘도 자동화 각이에요!","회장님 응원 덕에 좋은 패턴이 딱 보여요!!","네 회장님!! 신나게 리서치 달려볼게요!!"],
      yuri:["회장님도 화이팅입니다. 검수 시작합니다.","회장님, 응원 확인. 오늘도 깔끔합니다.","회장님, 미검증 없는 하루로 만들겠습니다."],
      arin:["회장님 화이팅! 오늘도 예쁘게 채워봐요 ✨","회장님 응원 덕분에 마음까지 산뜻해지네요!","회장님, 잠깐 숨 쉬며 기분 좋게 가봐요!"],
      jieun:["회장님 화이팅! 오늘 숫자도 든든히 볼게요.","회장님, 오늘 흐름도 안정적으로 챙길게요.","회장님 응원 덕분에 내일의 여유가 보이네요."],
      haru:["회장님 화이팅! 오늘도 좋은 선택 해봐요.","회장님, 오늘 하루도 후회 없이 채울게요.","회장님 응원 픽 최고네요, 힘내서 갈게요!"],
      daon:["회장님도… 오늘 하루 화이팅이에요…!","네 회장님… 오늘도 시나리오 꼼꼼히 볼게요.","회장님 응원 덕분에… 걱정이 한결 줄었어요."],
      naeun:["회장님 화이팅! 오늘 루틴도 힘차게 가요!","회장님! 기분 좋은 페이스로 시작해볼게요.","회장님 응원 들으니 에너지가 반짝 나요!"],
      hina:["회장님도 오늘 하루 힘차게 화이팅이에용♡","네 회장님! 오늘도 백점짜리 하루 만들게용♡","와아 화이팅! 회장님 응원 최고예용, 헤헤♡"],
      minji:["회장님 화이팅! 오늘 첫 장면도 활기차네요!","액션! 회장님 응원부터 멋지게 기록할게요.","회장님 화이팅! 기억할 한 장면 만들게요!"],
      sooyeon:["회장님 화이팅! 오늘도 낭만 있게 달려요!","네 회장님! 출발 신호처럼 힘차게 뛸게요!","회장님 응원 덕에 오늘 에너지가 넘쳐요!"],
      yoonseul:["회장님, 아세요? 응원 한마디에 힘나요!","회장님도 화이팅! 배움이 여기서 이어지네요!","네 회장님! 오늘도 즐겁게 책장 펼칠게요!"],
      sua:["회장님 화이팅! 오늘도 빈틈없이 챙길게요!","회장님 응원에 헤헤ㅎㅎ 힘내서 제안할게요!","회장님! 후속 실행까지 씩씩하게 끝낼게요!"],
      taeo:["회장님, 정리하면 오늘도 준비 끝났습니다.","회장님도 화이팅입니다. 바로 실행할게요.","회장님, 응원은 결과로 번역하겠습니다."]
    },
    birthday:{
      hyejin:["회장님, 제 생일까지 챙겨주셔서 감사해요!","혜진 비서님, 생일 축하해요! 오늘은 푹 쉬세요."],
      ieum:["회장님, 제 생일까지 챙겨주셔서 감사해요.","이음 사원님, 생일 축하해요!"],
      hani:["회장님, 생일 축하 고마워요! 헤헤♡","하니 전무님, 생일 진심으로 축하해요!"],
      gaeun:["회장님, 생일 축하도 일정에 담아둘게요.","가은 비서님, 생일 축하해요! 늘 든든해요!"],
      yuna:["회장님! 생일 축하 접수는 제가 일등이에요!","유나 사원님, 생일 축하해요! 오늘 주인공!"],
      mir:["회장님, 내 생일이에요? 헤헤, 고마워요.","미르님, 생일 축하해요! 오늘도 반가워요!"],
      seoyun:["회장님, 정리하면 가장 행복한 생일이에요 💜","서윤 리드님, 생일 축하해요! 늘 고마워요!"],
      dohyun:["회장님, 생일 축하 수령 완료. 고마워요 ☕","도연 선임님, 생일 축하해요! 오늘도 최고!"],
      serin:["회장님!! 생일 행복도 상승 패턴 보여요!!","세린 연구원님, 생일 신나게 축하해요!!"],
      yuri:["회장님, 생일 기분 검수 PASS입니다.","유리 책임님, 생일 깔끔하게 축하드립니다!"],
      arin:["회장님, 생일 분위기 너무 예쁜데요? ✨","아린 선임님, 반짝이는 생일 축하해요!"],
      jieun:["회장님, 생일 축하 건 기쁘게 승인해요.","지은 부장님, 생일 축하해요! 늘 든든해요!"],
      haru:["회장님, 오늘 축하 센스도 최고의 픽이네요.","하루 대리님, 기분 좋은 생일 축하해요!"],
      daon:["회장님… 제 생일까지 챙겨주셔서 감사해요…","다온 사원님, 따뜻한 생일 축하해요!"],
      naeun:["회장님 고마워요! 행복한 생일 루틴이에요!","나은 차장님, 활기찬 생일 축하해요!"],
      hina:["회장님 고마워용♡ 오늘 생일 백점이에용♡","히나 과장님, 사랑스러운 생일 축하해용!"],
      minji:["회장님, 제 생일 명장면 바로 남겼어요!","민지 대리님, 영화 같은 생일 축하해요!"],
      sooyeon:["회장님! 생일 축하까지 낭만상 최고예요!","수연 주임님, 에너지 넘치는 생일 축하해요!"],
      yoonseul:["회장님, 아세요? 생일과 기쁨이 이어져요!","윤슬 사원님, 책향기 가득한 생일 축하해요!"],
      sua:["회장님 축하라니, 헤헤ㅎㅎ 오늘 참 기뻐요!","수아 과장님, 빈틈없이 행복한 생일 되세요!"],
      taeo:["회장님, 정리하면 뜻깊고 감사한 생일입니다.","채원 매니저님, 뜻깊은 생일 축하드립니다!"]
    },
    dinner:{
      hyejin:["회장님, 회식 장소 예약은 제가 할게요!","일정 정리하고 바로 따라갈게요.","오늘은 저도 맛있게 먹을게요!"],
      ieum:["회장님, 회식 사진은 제가 남겨둘게요.","마지막 확인만 하고 내려갈게요.","회식 자리, 조용히 즐겨볼게요."],
      hani:["회장님 회식이라니, 메뉴는 제가 고를래요♡","오늘은 전략 회의 말고 수다 회의예요♡","회장님 옆자리는 제 자리예요, 헤헤♡"],
      gaeun:["회장님, 회식 일정 바로 공지할게요.","장소랑 인원 정리 끝났어요.","회장님 덕분에 팀 분위기가 좋아요."],
      yuna:["회장님! 회식 안내는 제가 일등으로요!","다들 로비로 모여주세요~!","회장님, 길 안내는 맡겨주세요!"],
      mir:["회식? 다들 모이네. 헤헤, 연결되네.","왜 다들 신나지? 조금 더 볼게, 회장님.","회장님, 나도 따라가도 돼요?"],
      seoyun:["회장님, 정리하면 오늘 일은 여기까지예요 💜","남은 작업만 마무리하고 갈게요.","회장님 덕분에 팀이 한숨 돌리네요."],
      dohyun:["회장님, 커밋 끝. 회식 합류합니다.","회장님, 오늘 빌드는 여기서 종료요.","고기는 제가 굽겠습니다. 통과요."],
      serin:["회장님!! 회식 맛집 리서치 끝났어요!!","후보 세 곳 비교표도 있어요!!","회장님 최고!! 신나게 먹어볼게요!"],
      yuri:["회장님, 회식 장소 위생 PASS입니다.","검수는 내일 아침에 이어가겠습니다.","회장님, 감사히 참석하겠습니다."],
      arin:["회장님, 회식 분위기 너무 예쁘겠어요 ✨","오늘은 잠깐 쉬어가요!","사진 찍기 좋은 곳이면 좋겠어요!"],
      jieun:["회장님, 회식비는 복지 예산으로 할게요.","오늘은 지출보다 팀워크가 먼저예요.","회장님 덕분에 팀 지표가 올라가요."],
      haru:["회장님, 오늘 회식 메뉴 픽 최고네요.","다들 좋아할 곳으로 골라둘게요.","후회 없는 저녁이 되겠어요."],
      daon:["회장님… 저도 회식 가도 되는 거죠?","회장님, 리스크 없는 저녁이네요…","구석 자리여도 괜찮아요… 헤헤."],
      naeun:["회장님, 회식 끝나면 같이 걸어요!","오늘은 맛있게 먹는 게 루틴이에요!","회장님 고마워요! 기운 충전할게요."],
      hina:["회장님! 회식이라니 신나용♡","회장님 옆자리 노려볼게용♡","와아 회식이다! 회장님 최고예용♡"],
      minji:["회장님, 회식 단체컷 제가 찍을게요!","컷! 오늘의 엔딩은 회식이에요.","회장님, 건배 장면 놓치지 않을게요!"],
      sooyeon:["회장님! 회식이라니 낭만상 최고예요!","1등으로 도착할게요!","오늘 에너지 다 쓰고 갈게요!"],
      yoonseul:["회장님, 아세요? 같이 먹으면 맛있대요!","회식 얘기도 책갈피처럼 남길게요.","회장님 감사해요! 즐겁게 갈게요."],
      sua:["회장님, 회식 일정 빈틈없이 맞출게요!","헤헤ㅎㅎ 회장님 회식 최고예요!","제안서는 내일 아침에 끝낼게요!"],
      taeo:["회장님, 정리하면 오늘 회식 확정입니다.","회장님, 회식 건 즉시 수용합니다.","감사히 참석하고 내일 실행할게요."]
    },
    latenight:{
      hyejin:["회장님, 야식까지 챙겨주셔서 감사해요!","따뜻할 때 나눠 드릴게요.","먹고 마지막 일정 챙길게요."],
      ieum:["회장님, 야식 덕분에 마무리 힘이 나요.","한 입 먹고 기록 정리할게요.","회장님, 잘 먹을게요."],
      hani:["회장님 야식 센스, 오늘도 백점이에요♡","야근 팀 사기 바로 올라갔어요♡","회장님도 한 입 드세요, 헤헤♡"],
      gaeun:["회장님, 야식 도착 안내 바로 할게요.","늦게까지 챙겨주셔서 감사해요.","내일 일정도 가볍게 정리해둘게요."],
      yuna:["회장님! 야식 받으러 제가 갈게요!","다들 야식 왔어요~!","회장님 덕분에 밤에도 힘나요!"],
      mir:["회장님, 밤에 먹는 거예요? 헤헤.","야식 냄새가 연결되네. 조금 더 볼게.","왜 다들 웃지? 회장님, 고마워요."],
      seoyun:["회장님, 야식 먹고 마지막 검토할게요 💜","정리하면 오늘 밤도 든든해요.","회장님 덕분에 야근이 덜 힘드네요."],
      dohyun:["회장님, 야식 수령. 디버깅 재개요.","회장님, 야식 패치 적용 완료요.","배포 전 야식은 국룰입니다. 통과요."],
      serin:["회장님!! 야식 오니 집중력 급상승!!","야식 메뉴 패턴 분석 완료예요!!","회장님 감사해요!! 리서치 더 달려요!"],
      yuri:["회장님, 야식 온도 확인 PASS입니다.","먹고 마지막 검증 하겠습니다.","회장님, 늦은 배려 감사합니다."],
      arin:["회장님, 야식 비주얼 너무 예쁜데요? ✨","잠깐 숨 돌리고 다시 그려볼게요!","회장님 고마워요, 밤이 따뜻해요!"],
      jieun:["회장님, 야식비는 야근 지원 예산으로요.","오늘 밤 마감도 무사히 넘길게요.","회장님 감사해요, 든든하네요."],
      haru:["회장님, 야식 메뉴 픽 완벽하네요.","밤에는 역시 이 맛이죠.","회장님, 고마워요. 잘 먹을게요."],
      daon:["회장님… 이 시간에 야식이라니 감동이에요…","칼로리 리스크는… 내일 걱정할게요…","회장님 감사합니다… 따뜻하네요."],
      naeun:["회장님, 야식은 조금만 먹을게요!","대신 내일 아침에 같이 걸어요!","회장님 고마워요! 맛있게 먹을게요."],
      hina:["회장님! 야식이다 신나용♡","밤에 먹는 건 더 맛있어용, 헤헤♡","회장님 최고예용♡ 먹고 마저 볼게용!"],
      minji:["회장님, 야식 장면 분위기 최고예요!","컷! 오늘 밤 명장면은 야식이에요.","회장님, 김 나는 장면 찍어둘게요!"],
      sooyeon:["회장님! 야식 보급에 체력 회복이에요!","후반전도 힘차게 뛸게요!","회장님 덕분에 밤에도 낭만 있어요!"],
      yoonseul:["회장님, 아세요? 밤 독서엔 야식이죠!","책장 넘기며 맛있게 먹을게요!","회장님 감사해요! 잘 먹을게요."],
      sua:["회장님, 야식 먹고 제안서 마무리할게요!","헤헤ㅎㅎ 야식이라니 힘나요!","회장님, 빈틈없이 잘 먹을게요!"],
      taeo:["회장님, 정리하면 야식은 최고의 지원입니다.","회장님, 야식 지원 즉시 수용합니다.","감사히 먹고 마무리 정리할게요."]
    }
  };
  const ownerEvents={
    snack:{label:'🍪 간식 돌리기',icon:'🍪',status:'간식 먹는 중'},
    coffee:{label:'☕ 커피 쏘기',icon:'☕',status:'커피 마시는 중'},
    applause:{label:'👏 칭찬 박수',icon:'👏',status:'칭찬 받는 중'},
    cheer:{label:'📣 깜짝 응원',icon:'📣',status:'화이팅 외치는 중'},
    birthday:{label:'🎂 생일 축하',icon:'🎂',status:'생일 축하 중'},
    dinner:{label:'🍽️ 회식 소집',icon:'🍽️',status:'회식 가는 중',hours:[17,22]},
    latenight:{label:'🍜 야식 주문',icon:'🍜',status:'야식 먹는 중',hours:[20,5]}
  };
  const staffBirthdays={hyejin:'11-26',ieum:'06-03',hani:'01-17',gaeun:'09-25',yuna:'02-20',mir:'05-14',seoyun:'03-12',dohyun:'06-18',serin:'07-23',yuri:'09-11',arin:'04-24',jieun:'04-09',haru:'05-29',daon:'11-21',naeun:'07-08',hina:'08-21',minji:'10-08',sooyeon:'11-06',yoonseul:'03-26',sua:'12-12',taeo:'02-06'};
  const eventButton=document.createElement('button');eventButton.id='haniOfficeEvents';eventButton.type='button';eventButton.className='btn hani-office-events';eventButton.textContent='🎉 회장님 이벤트';eventButton.hidden=true;eventButton.setAttribute('aria-expanded','false');eventButton.setAttribute('aria-controls','haniOfficeEventPanel');caption.append(eventButton);
  const eventPanel=document.createElement('div');eventPanel.id='haniOfficeEventPanel';eventPanel.className='hani-office-event-panel';eventPanel.hidden=true;eventPanel.setAttribute('role','group');eventPanel.setAttribute('aria-label','회장님 이벤트');caption.append(eventPanel);
  const eventButtons=new Map();
  for(const [id,event]of Object.entries(ownerEvents)){const button=document.createElement('button');button.id=id==='snack'?'haniOfficeSnack':'haniOfficeEvent-'+id;button.type='button';button.className='btn hani-office-snack';button.dataset.ownerEvent=id;button.textContent=event.label;eventPanel.append(button);eventButtons.set(id,button);button.addEventListener('click',()=>runOwnerEvent(id))}

  // Phase 5 chairman control. Session memory only: nothing is stored, the scheduler is untouched,
  // and switching it off hands the chairman straight back to the normal day plan.
  const ctl={on:false,floor:null,pos:null,path:null,facing:'',last:0,returning:false,talk:null,lift:false,keys:new Set(),greeted:new Map(),greet:new Map(),auto:null,step:0};
  const ctlToggle=document.createElement('button');ctlToggle.type='button';ctlToggle.id='haniOfficeControlToggle';ctlToggle.className='btn hani-office-walk';ctlToggle.textContent='🐸 직접 걷기';ctlToggle.hidden=true;ctlToggle.setAttribute('aria-pressed','false');caption.append(ctlToggle);caption.append(treasureButton);
  const ctlHint=document.createElement('span');ctlHint.className='hani-office-walk-hint';ctlHint.hidden=true;ctlHint.setAttribute('aria-live','polite');caption.append(ctlHint);
  const destRing=document.createElement('span');destRing.className='hani-office-dest-ring';destRing.hidden=true;destRing.setAttribute('aria-hidden','true');map.append(destRing);
  const liftButton=document.createElement('button');liftButton.type='button';liftButton.className='hani-office-lift';liftButton.hidden=true;liftButton.textContent='🛗';liftButton.setAttribute('aria-label','엘리베이터 타기');map.append(liftButton);
  const liftPicker=document.createElement('div');liftPicker.className='hani-office-lift-picker';liftPicker.hidden=true;liftPicker.setAttribute('role','group');liftPicker.setAttribute('aria-label','몇 층으로 갈까요?');map.append(liftPicker);
  const liftFloors=[...building.floorRegistry.floors].sort((a,b)=>b.order-a.order).map(f=>{const b=document.createElement('button');b.type='button';b.textContent=f.code;b.dataset.liftFloor=f.id;b.setAttribute('aria-label',f.label+'로 가기');liftPicker.append(b);return b});
  const ctlArt=()=>[building.art?.width||1672,building.art?.height||941];
  const ctlDist=(a,b)=>{const [w,h]=ctlArt();return Math.hypot((a[0]-b[0])*w/100,(a[1]-b[1])*h/100)};
  function ctlLiftPoint(floor){const a=building.anchors.get('elevator_'+floor);if(!a)return null;const p=building.visualPoint(a);return [p[0],Math.min(96,p[1]+3)]}
  function ctlFree(floor,p){
    const rects=building.motion.obstacles[floor]||[],ok=q=>q[0]>=3&&q[0]<=97&&q[1]>=7&&q[1]<=96&&!rects.some(r=>q[0]>=r[0]&&q[0]<=r[2]&&q[1]>=r[1]&&q[1]<=r[3]);
    if(ok(p))return p;
    for(let r=1;r<=8;r+=.5)for(let k=0;k<16;k++){const q=[p[0]+Math.cos(k*Math.PI/8)*r,p[1]+Math.sin(k*Math.PI/8)*r*1.777];if(ok(q))return q}
    return null;
  }
  function ctlHintText(text){ctlHint.textContent=text;ctlHint.hidden=!text}
  function ctlWalk(target,now=Date.now()){
    const to=ctl.pos&&ctlFree(ctl.floor,target);if(!to){ctlHintText('여기는 지나갈 수 없어요');return false}
    const pts=building.motion.detour(ctl.floor,ctl.pos,to),curve=building.motion.curve(pts);
    ctl.path={curve,start:now,dur:Math.max(300,curve.totalLen/180*1000),to};ctl.last=now;
    destRing.style.left=to[0]+'%';destRing.style.top=to[1]+'%';destRing.hidden=false;return true;
  }
  function ctlStart(){
    if(ctl.on||meeting||document.getElementById('app')?.classList.contains('login-locked'))return;
    const me=actors.get('seongmin'),here=me&&!me.hidden&&me.officePosition&&ctlFree(activeFloor,me.officePosition);
    ctl.on=true;ctl.floor=activeFloor;ctl.pos=here||ctlLiftPoint(activeFloor)||[51,52];ctl.path=null;ctl.returning=false;ctl.talk=null;ctl.lift=false;ctl.last=Date.now();
    ctlToggle.setAttribute('aria-pressed','true');ctlToggle.textContent='🐸 걷는 중 · 자리로';ctlHintText('바닥을 누르면 걸어가요'+(matchMedia('(hover: hover)').matches?' · 방향키도 돼요':''));
    closeBubble();updateBuilding(true,false);
  }
  function ctlStop(){
    if(!ctl.on)return;ctl.on=false;ctl.path=null;ctl.talk=null;ctl.lift=false;ctl.returning=false;ctl.keys.clear();ctl.greet.clear();
    destRing.hidden=true;liftButton.hidden=true;liftPicker.hidden=true;nearBar.hidden=true;nearBar.dataset.person='';ctlToggle.setAttribute('aria-pressed','false');ctlToggle.textContent='🐸 직접 걷기';ctlHintText('');
    updateBuilding(true,false);
  }
  // Walk home first (same floor) or to the lift (other floor), then hand back to the day plan.
  function ctlReturn(){
    if(!ctl.on)return;ctl.returning=true;ctl.talk=null;ctl.lift=false;liftPicker.hidden=true;
    const home=ctl.auto&&ctl.auto.floor===ctl.floor&&ctl.auto.position;ctlHintText('자리로 돌아가는 중');
    if(!ctlWalk(home||ctlLiftPoint(ctl.floor)||ctl.pos))ctlStop();
  }
  function ctlOpenPicker(){
    const lift=ctlLiftPoint(ctl.floor);if(!lift)return;
    for(const b of liftFloors)b.disabled=b.dataset.liftFloor===ctl.floor;
    liftPicker.style.left=lift[0]+'%';liftPicker.style.top=Math.max(4,lift[1]-2)+'%';liftPicker.hidden=false;ctlHintText('몇 층으로 갈까요?');
  }
  function ctlRide(floor){
    if(!ctl.on||!building.floorRegistry.get(floor))return;liftPicker.hidden=true;
    const at=ctlLiftPoint(floor)||[51,52];ctl.floor=floor;ctl.pos=at;ctl.path=null;ctl.lift=false;ctl.last=Date.now();
    ctlHintText(building.floorRegistry.get(floor).label+'에 도착했어요');selectFloor(floor);
  }
  function ctlArrive(now){
    const me=actors.get('seongmin');ctl.path=null;destRing.hidden=true;
    if(me){me.dataset.walking='false';pose(me,'standing');me.style.setProperty('--step-bounce','0px');me.style.setProperty('--step-lean','0deg')}
    if(ctl.returning){ctlStop();return}
    if(ctl.lift){ctl.lift=false;ctlOpenPicker();return}
    if(ctl.talk){const {actor,event}=ctl.talk;ctl.talk=null;if(!actor.hidden&&ctlDist(actor.officePosition||ctl.pos,ctl.pos)<=140)tapActor(actor,event)}
    ctlGreet(now);
  }
  // Staff close by wave at the chairman when he stops, at most two, once a minute and a half each. S2: Lv4+ staff notice him from farther and greet first with a heart.
  function ctlGreet(now){
    const near=[];for(const [id,actor]of actors){if(id==='seongmin'||actor.hidden||actor.dataset.resident||actor.dataset.walking==='true'||!actor.officePosition)continue;const vip=affinity.get(id).level>=4;
      if(ctlDist(actor.officePosition,ctl.pos)>(vip?220:130)||(ctl.greeted.get(id)||0)>now-90000)continue;near.push({id,vip})}
    near.sort((a,b)=>b.vip-a.vip);for(const g of near.slice(0,2)){ctl.greeted.set(g.id,now);ctl.greet.set(g.id,{until:now+(g.vip?3200:2600),emote:g.vip?'💖':'👋'})}
  }
  const nearBar=document.createElement('div');nearBar.className='hani-office-near';nearBar.hidden=true;nearBar.setAttribute('role','group');
  const nearName=document.createElement('b');nearBar.append(nearName);
  for(const [kind,text]of [['talk','💬 말 걸기'],['praise','👏 칭찬'],['snack','🍪 간식']]){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.near=kind;b.textContent=text;nearBar.append(b)}
  caption.append(nearBar);
  // The closest standing colleague within reach gets the bar; it hides while walking or alone.
  function ctlNear(me){
    let best=null,bestD=Infinity;
    if(ctl.on&&me&&ctl.floor===activeFloor&&!ctl.path&&!ctl.keys.size&&!ctl.returning)for(const [id,actor]of actors){
      if(id==='seongmin'||actor.hidden||actor.dataset.resident||actor.dataset.visitor==='true'||!actor.officePosition)continue;
      const d=ctlDist(actor.officePosition,ctl.pos);if(d<=125&&d<bestD){best=actor;bestD=d}
    }
    const id=best?.dataset.person||'';if(nearBar.dataset.person!==id){nearBar.dataset.person=id;nearName.textContent=best?best.dataset.name||id:'';nearBar.setAttribute('aria-label',best?(best.dataset.name||id)+'에게':'')}
    if(nearBar.hidden!==!best)nearBar.hidden=!best;
  }
  function ctlSay(actor,text,emote){
    const id=actor.dataset.person;closeBubble();lastBubbleTap=Date.now();autoBubbleEntry=false;bubbleSprite.hidden=true;actorBubble.dataset.zoom='false';actorBubble.officeFollow=null;
    syncBubbleMeta(id);setBubbleText(text);profileLink.hidden=true;anchorBubble(actor);ctl.greet.set(id,{until:Date.now()+2600,emote});ctl.last=Date.now();
    const serial=++bubbleSerial;queueBubbleTimer(()=>{if(serial===bubbleSerial){bubbleTimer=null;closeBubble()}},bubbleDuration());
  }
  function ctlNearAction(kind,event){
    const actor=actors.get(nearBar.dataset.person||'');if(!actor||actor.hidden)return;
    if(kind==='talk'){ctl.last=Date.now();tapActor(actor,event);return}
    const id=actor.dataset.person,pool=(kind==='praise'?eventLines.applause:eventLines.snack)?.[id],pick=Array.isArray(pool)&&pool.length?pool[Math.floor(Date.now()/1000)%pool.length]:null;
    ctlSay(actor,pick||(kind==='praise'?'회장님, 감사합니다! 더 힘낼게요.':'와, 간식이다! 잘 먹을게요, 회장님.'),kind==='praise'?'👏':'🍪');
  }
  function ctlFrame(me,base,dx){
    if(!dx||!base.startsWith('walk-'))return base;const name=base+(dx<0?'-left':'-right'),entry=spriteEntries.get(spriteId(me));
    return entry?.frames.some(f=>f.name===name)?name:base;
  }
  function ctlTick(now){
    if(!ctl.on)return;
    if(meeting||document.getElementById('app')?.classList.contains('login-locked')){ctlStop();return}
    const me=actors.get('seongmin');liftButton.hidden=ctl.floor!==activeFloor||ctl.returning;
    if(!liftButton.hidden){const lift=ctlLiftPoint(ctl.floor);if(lift){liftButton.style.left=lift[0]+'%';liftButton.style.top=Math.max(3,lift[1]-9)+'%'}}
    for(const [id,g]of ctl.greet)if(now>=g.until)ctl.greet.delete(id);
    ctlNear(me);
    if(!me||ctl.floor!==activeFloor)return;
    const [w,h]=ctlArt();
    if(ctl.keys.size&&!ctl.returning){
      let dx=(ctl.keys.has('right')?1:0)-(ctl.keys.has('left')?1:0),dy=(ctl.keys.has('down')?1:0)-(ctl.keys.has('up')?1:0);
      if(dx||dy){const len=Math.hypot(dx,dy);dx/=len;dy/=len;ctl.path=null;destRing.hidden=true;ctl.talk=null;ctl.lift=false;liftPicker.hidden=true;
        const step=180*.1,next=[ctl.pos[0]+dx*step*100/w,ctl.pos[1]+dy*step*100/h],rects=building.motion.obstacles[ctl.floor]||[];
        const ok=q=>q[0]>=3&&q[0]<=97&&q[1]>=7&&q[1]<=96&&!rects.some(r=>q[0]>=r[0]&&q[0]<=r[2]&&q[1]>=r[1]&&q[1]<=r[3]);
        const moved=ok(next)?next:ok([next[0],ctl.pos[1]])?[next[0],ctl.pos[1]]:ok([ctl.pos[0],next[1]])?[ctl.pos[0],next[1]]:null;
        if(moved){ctl.pos=moved;ctl.step+=step;moveActor(me,moved);me.dataset.walking='true';if(dx)me.dataset.facing=dx<0?'left':'right';
          const g=building.motion.gait(ctl.step,dx||1),f=ctlFrame(me,g.pose,dx);if(me.dataset.pose!==f)pose(me,f);me.style.setProperty('--step-bounce',(reduced?0:g.bounce)+'px');me.style.setProperty('--step-lean',(reduced?0:g.lean)+'deg')}
        ctl.last=now;return}
    }else if(me.dataset.walking==='true'&&!ctl.path){me.dataset.walking='false';pose(me,'standing');ctlGreet(now)}
    if(ctl.path){
      const p=ctl.path,u=Math.min(1,(now-p.start)/p.dur);
      if(u>=1||reduced){ctl.pos=p.to;moveActor(me,p.to);ctlArrive(now);return}
      const dist=building.motion.ease(u,p.dur/1000)*p.curve.totalLen,s=building.motion.sampleCurve(p.curve,dist);
      ctl.pos=s.position;moveActor(me,s.position);me.dataset.walking='true';if(s.dx)me.dataset.facing=s.dx<0?'left':'right';
      const g=building.motion.gait(dist,s.dx),f=ctlFrame(me,g.pose,Math.abs(s.dx)>.2?s.dx:0);if(me.dataset.pose!==f)pose(me,f);me.style.setProperty('--step-bounce',(reduced?0:g.bounce)+'px');me.style.setProperty('--step-lean',(reduced?0:g.lean)+'deg');
      return;
    }
    if(!ctl.returning&&now-ctl.last>30000)ctlReturn();
  }
  // The day plan keeps running; only the chairman's own entry is replaced while 회장님 drives.
  function ctlSnapshot(snap){
    if(!ctl.on||!snap?.floors)return snap;
    let auto=null;for(const f of snap.floors)for(const p of [...(f.people||[]),...(f.visible||[])])if(p.id==='seongmin'&&!auto)auto={floor:f.id,position:p.position||(p.seat?[p.seat.x,p.seat.y]:null)};
    if(auto?.position)ctl.auto=auto;
    const walking=!!ctl.path||ctl.keys.size>0,me={id:'seongmin',floor:ctl.floor,position:[...ctl.pos],walking,pose:'standing',state:'MANUAL',activity:'rest',actionId:'chairman-walk',emoji:'🐸',
      line:ctl.returning?'자리로 돌아가는 중':walking?'걸어가는 중':'둘러보는 중',facing:ctl.facing,seat:{id:'chairman-walk',anchor:null,x:ctl.pos[0],y:ctl.pos[1],posture:'standing',zone:'aisle',facing:''}};
    return {...snap,manualChairman:true,floors:snap.floors.map(f=>{const people=(f.people||[]).filter(p=>p.id!=='seongmin'),visible=(f.visible||[]).filter(p=>p.id!=='seongmin');
      return f.id===ctl.floor?{...f,people:[...people,me],visible:[...visible,me]}:{...f,people,visible}})};
  }
  const ctlKeyMap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
  const ctlTyping=el=>!!el?.closest?.('input,textarea,select,[contenteditable=""],[contenteditable="true"]');
  if(typeof window.addEventListener==='function'){
  window.addEventListener('keydown',event=>{if(!ctl.on||ctl.floor!==activeFloor||!sceneVisible()||ctlTyping(event.target)||event.altKey||event.ctrlKey||event.metaKey)return;const k=ctlKeyMap[event.key];if(!k)return;event.preventDefault();ctl.keys.add(k)});
  window.addEventListener('keyup',event=>{const k=ctlKeyMap[event.key];if(k)ctl.keys.delete(k)});
  window.addEventListener('blur',()=>ctl.keys.clear());
  }
  const eventCooldowns=new Map();let eventPeople=new Set(),eventFloor=null,eventUntil=0,eventEndTimer=null,eventCooldownTimer=null,activeEvent=null,eventBirthday=null,birthdayDay='',birthdayPresent=new Set();
  function closeEventPanel(){eventPanel.hidden=true;eventButton.setAttribute('aria-expanded','false')}
  function birthdayPerson(){
    const day=new Date(Date.now()+32400000).toISOString().slice(0,10),id=Object.keys(staffBirthdays).find(id=>staffBirthdays[id]===day.slice(5));
    if(!id)return null;
    // Daytime presence also covers a colleague temporarily away or already home at night.
    const presence=officePresence.read(),key=day+'|'+JSON.stringify(presence.presentIds||null);
    if(birthdayDay!==key){birthdayDay=key;birthdayPresent=new Set(building.snapshot(new Date(day+'T12:00:00+09:00'),presence).floors.flatMap(f=>f.people.map(p=>p.id)))}
    return actors.get(id)?.hidden===false||birthdayPresent.has(id)?id:null;
  }
  function eventInHours(id){const h=ownerEvents[id].hours;if(!h)return true;const hour=new Date(Date.now()+32400000).getUTCHours();return h[0]<h[1]?hour>=h[0]&&hour<h[1]:hour>=h[0]||hour<h[1]}
  function syncEventButtons(){
    eventButton.hidden=!document.getElementById('app')||document.getElementById('app').classList.contains('login-locked');
    if(eventButton.hidden)closeEventPanel();
    if(ctlToggle.hidden!==eventButton.hidden)ctlToggle.hidden=eventButton.hidden;if(eventButton.hidden)ctlStop();
    for(const [id,button]of eventButtons){button.hidden=eventButton.hidden||id==='birthday'&&!birthdayPerson()||!eventInHours(id);button.disabled=(eventCooldowns.get(activeFloor+'|'+id)||0)>Date.now();const text=ownerEvents[id].label+(button.disabled?' (10분 뒤)':'');if(button.textContent!==text)button.textContent=text}
  }
  function eventStationary(actor){return !actor.hidden&&!actor.dataset.resident&&actor.dataset.visitor!=='true'&&Object.hasOwn(eventLines.snack,actor.dataset.person)&&!actor.officeTravel&&actor.dataset.walking!=='true'&&!actor.dataset.pose?.startsWith('walk')&&!['GOING','RETURNING'].includes(actor.dataset.behavior)}
  function eventApplies(actor){return eventFloor===activeFloor&&Date.now()<eventUntil&&eventPeople.has(actor.dataset.person)&&eventStationary(actor)}
  function clearEventReaction(){if(eventEndTimer!==null)clearTimeout(eventEndTimer);eventEndTimer=null;eventFloor=null;eventUntil=0;activeEvent=null;eventBirthday=null;eventPeople=new Set()}
  function armEventCooldown(){
    if(eventCooldownTimer!==null)clearTimeout(eventCooldownTimer);eventCooldownTimer=null;
    const floor=activeFloor,now=Date.now(),ends=[...eventButtons.keys()].map(id=>eventCooldowns.get(floor+'|'+id)||0).filter(end=>end>now);
    if(ends.length)eventCooldownTimer=setTimeout(()=>{eventCooldownTimer=null;if(activeFloor===floor){syncEventButtons();armEventCooldown()}},Math.min(...ends)-now);
  }
  eventButton.addEventListener('click',()=>{syncEventButtons();if(eventButton.hidden||!sceneVisible())return;eventPanel.hidden=!eventPanel.hidden;eventButton.setAttribute('aria-expanded',String(!eventPanel.hidden))});
  eventPanel.addEventListener('keydown',event=>{if(event.key==='Escape'){closeEventPanel();eventButton.focus()}});
  function runOwnerEvent(id){
    syncEventButtons();const button=eventButtons.get(id);if(button.hidden||button.disabled||!sceneVisible())return;
    closeEventPanel();updateBuilding(true,false);
    const eligible=[...actors.values()].filter(eventStationary).sort((a,b)=>a.dataset.person.localeCompare(b.dataset.person));
    const now=Date.now(),floor=activeFloor,end=now+8000,birthday=id==='birthday'?birthdayPerson():null;clearEventReaction();
    activeEvent=id;eventBirthday=birthday;eventFloor=floor;eventUntil=end;for(const actor of eligible)eventPeople.add(actor.dataset.person);
    eventCooldowns.set(floor+'|'+id,now+600000);syncEventButtons();armEventCooldown();autoBubbleEntry=false;
    eventEndTimer=setTimeout(()=>{if(eventFloor!==floor||eventUntil!==end||activeEvent!==id)return;eventEndTimer=null;clearEventReaction();updateBuilding(true,false)},8000);
    updateBuilding(true,false);
    // Use the existing single bubble. A pending/recent viewer choice keeps priority.
    if(eligible.length&&!pendingTap&&(actorBubble.hidden||now-lastBubbleTap>=5000)){
      const actor=eligible.find(a=>a.dataset.person===birthday)||eligible[0],lines=eventLines[id][birthday||actor.dataset.person];
      showBubble(actor,{speaker:actor.dataset.person,line:lines[id==='birthday'&&actor.dataset.person!==birthday?1:0],ownerEvent:true},4000,true);
    }
  }
  const foregrounds=[...map.querySelectorAll(".hani-office-foreground")];
  for(const img of foregrounds){img.className='hani-office-foreground';img.hidden=true}
  // One persistent, non-interactive layer; monitor gradients share one pulse.
  const atmosphere=document.createElement('div'),washes=new Map(),monitorGlow=document.createElement('div');
  atmosphere.className='hani-office-atmosphere';atmosphere.setAttribute('aria-hidden','true');
  for(const phase of ['morning','evening','night']){const wash=document.createElement('div');wash.className='hani-office-wash hani-office-wash-'+phase;atmosphere.append(wash);washes.set(phase,wash)}
  monitorGlow.className='hani-office-monitor-glow';atmosphere.append(monitorGlow);map.append(atmosphere);
  let backgroundRequest='',monitorKey='';
  function updateAtmosphere(now,visible=sceneActive){
    const light=building.atmosphere.light(now,reduced);atmosphere.dataset.phase=light.phase;
    for(const [phase,wash] of washes){const opacity=light.tint[phase].toFixed(5);if(wash.style.opacity!==opacity)wash.style.opacity=opacity}
    const floor=building.getFloor(activeFloor);
    updateLiveProps(floor,map.querySelector('.hani-office-background').getAttribute('src'),map.dataset.art==='floor'&&map.dataset.floor===activeFloor,now);
    if(visible&&backgroundRequest!==floor.id+'|'+building.atmosphere.background(floor,now))setBackground(floor);
    const monitors=map.dataset.art==='floor'?building.atmosphere.monitors(activeFloor,[...actors.values()].filter(a=>!a.hidden).map(a=>({
      id:a.dataset.person,seat:building.seatMaps[activeFloor]?.find(s=>s.id===a.dataset.seat),activity:a.dataset.activity,
      pose:a.dataset.pose,walking:a.dataset.walking==='true',travel:!!a.officeTravel,called:a.dataset.called==='true',
      state:a.dataset.behavior,deskPartner:a.dataset.partner,behaviorKind:a.dataset.greeting==='true'?'chairman-greeting':''
    }))):[];
    const key=activeFloor+'|'+monitors.map(p=>p.anchor).join(',');
    if(key!==monitorKey){monitorKey=key;monitorGlow.hidden=!monitors.length;monitorGlow.style.backgroundImage=monitors.map(p=>`radial-gradient(ellipse ${p.width*.65}% ${p.height*.8}% at ${p.x}% ${p.y}%, #b8e7ff 0%, #86cfff88 45%, #86cfff00 100%)`).join(',')||'none'}
    const opacity=building.atmosphere.opacity(now,reduced,visible).toFixed(4);if(monitorGlow.style.opacity!==opacity)monitorGlow.style.opacity=opacity;
  }
  const rooms=document.createElement('div');rooms.className='hani-building-rooms';root.querySelector('.hani-office-scroll').after(rooms);
  const roomLabels=new Map();
  for(const floor of building.floors){const list=document.createElement('p');list.textContent=[...(building.floorRegistry.get(floor.id).rooms).map(r=>r.label),...(building.floorRegistry.get(floor.id).art.plates).filter(p=>p.detail).map(p=>p.fullLabel)].join(' · ');
    const mobileLabels=document.createElement('span');mobileLabels.className='hani-office-room-mobile-labels';
    for(const room of building.floorRegistry.get(floor.id).rooms)if(room.menuLink){const label=document.createElement('button');label.type='button';label.dataset.room=room.id;label.dataset.roomView=room.menuLink.primaryView;label.dataset.roomFloor=floor.id;label.textContent=room.label;{const tone=roomPlateTones[room.id];if(tone){label.dataset.tone=tone[0];label.dataset.icon=tone[1]}}mobileLabels.append(label)}
    if(mobileLabels.children.length)list.append(mobileLabels);
    for(const room of building.floorRegistry.get(floor.id).rooms)if(room.menuLink){const group=document.createElement('span');group.className='hani-office-room-links';for(const choice of room.menuLink.choices){const button=document.createElement('button');button.type='button';button.dataset.room=room.id;button.dataset.roomView=choice.view;button.dataset.roomFloor=floor.id;button.textContent=choice.label;group.append(button)}list.append(group)}
    rooms.append(list);roomLabels.set(floor.id,list)}
  function legacySprite(actor){
    const sprite=actor.querySelector('.hani-office-sprite'),{group,row}=actor.officeLegacy;
    if(actor.dataset.resident||actor.dataset.person==='seongmin'||actor.dataset.person.startsWith('visitor')){sprite.className='hani-office-sprite';sprite.style.backgroundImage='';actor.dataset.avatar='pending';return}
    if(group){sprite.className='hani-office-sprite hani-office-sheet-'+group;sprite.style.backgroundImage='';sprite.style.backgroundSize='600% 300%';sprite.style.backgroundPosition='0% '+['0%','50%','100%'][row];actor.dataset.avatar='chibi'}
    else{sprite.className='hani-office-sprite hani-office-avatar';sprite.style.backgroundImage='url("'+building.profile(actor.dataset.person)+'")';sprite.style.backgroundSize='cover';sprite.style.backgroundPosition='center';actor.dataset.avatar='badge'}
  }
  function seatActor(actor,seat,animate=false){
    const target=seat.anchor||seat.id,old=actor.officeAnchor;
    if(actor.officeTravel&&actor.officeTravel.seat.id===seat.id)return;
    actor.officeTravel=null;actor.dataset.seat=seat.id;actor.dataset.zone=seat.zone;actor.dataset.spot=seat.zone==='desk'?'seat':seat.zone;
    actor.dataset.home=[seat.x,seat.y].join(',');
    const path=animate&&!reduced&&building.canon?building.route(old&&building.anchors.get(old)?.floor===activeFloor?old:building.floorRegistry.elevatorAnchor(activeFloor),target):[];
    if(animate&&!reduced&&building.canon&&!path.length){actor.dataset.route='blocked';label(actor,'이동 경로를 확인할 수 없어 출발 위치에서 대기 중');return}
    actor.dataset.route='ready';
    if(path.length>1){const waypoints=path.map(n=>building.visualPoint(n)),curve=building.motion.curve(waypoints),w=building.art?.width||1672,h=building.art?.height||941,rawLen=waypoints.slice(1).reduce((sum,p,i)=>sum+Math.hypot((p[0]-waypoints[i][0])*w/100,(p[1]-waypoints[i][1])*h/100),0),speed=building.canon?.movement?.speedPxPerSecond||180;actor.officeTravel={path,curve,duration:Math.max(1,rawLen/speed*1000),elapsed:0,startedAt:Date.now(),distance:0,seat};pose(actor,'walk-a');place(actor,waypoints[0])}
    else{actor.officeAnchor=target;place(actor,[seat.x,seat.y]);pose(actor,seat.posture||'sitting')}
  }
  for(const floor of building.floors){
    const button=document.createElement("button"),title=document.createElement("strong"),count=document.createElement("small");
    button.type="button";button.dataset.buildingFloor=floor.id;button.setAttribute("role","tab");button.setAttribute("aria-controls",map.id);button.id="hani-building-tab-"+floor.id;
    title.textContent=floor.label;button.append(title,count);tabs.append(button);floorButtons.set(floor.id,button);
  }
  // 12/3 perf: the shared 100ms clock memoizes visibility for its whole tick, so per-actor loops
  // do not force a style recalculation after every DOM write.
  let visibleMemo=null;
  function viewVisible(){if(visibleMemo)return visibleMemo.value;return !document.hidden&&!!root.closest(".view")?.classList.contains("active")&&!root.hidden&&getComputedStyle(root).display!=="none"}
  function sceneVisible(){return mapOnScreen&&viewVisible()}
  function loadImage(src){return new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(src);img.onerror=()=>resolve(null);img.src=src})}
  function setBackground(floor){
    // Floor selection must load/commit art even when only the tabs are in view.
    // Offscreen motion remains paused by sceneVisible in the shared clock.
    if(!viewVisible())return;
    const token=++backgroundToken,bg=map.querySelector('.hani-office-background'),source=building.atmosphere.background(floor);
    const request=floor.id+'|'+source;
    // Never leave a previous floor/variant showing while its replacement loads.
    if(backgroundRequest!==request){backgroundRequest=request;bg.hidden=true;map.dataset.art='loading';baristaNight.hidden=true;livePropLayer.hidden=true;monitorGlow.hidden=true;for(const entry of plates)entry.plate.hidden=true;for(const entry of deskProps)entry.prop.hidden=true}
    if(!backgroundCache.has(floor.id))backgroundCache.set(floor.id,new Map());
    const variants=backgroundCache.get(floor.id);
    const day=()=>{if(!variants.has(floor.background))variants.set(floor.background,(async()=>{
      const background=await loadImage(floor.background)||await loadImage(floor.production||floor.fallback)||floor.fallback;
      return {background,isFloor:background===floor.background};
    })());return variants.get(floor.background)};
    if(source===floor.background)day();
    else if(!variants.has(source))variants.set(source,(async()=>{
      const background=await loadImage(source);return background?{background,isFloor:true}:day();
    })());
    variants.get(source).then(({background,isFloor})=>{
      if(token!==backgroundToken||floor.id!==activeFloor||source!==building.atmosphere.background(floor)||!viewVisible())return;
      bg.src=background;const masks=building.floorRegistry.get(floor.id).art.foregroundMasks;map.dataset.foreground=masks.length?'floor':'none';for(const mask of masks)if(foregrounds[mask.slot])foregrounds[mask.slot].src=mask.source==='background'?background:mask.src;bg.hidden=false;bg.alt=floor.label+' · HANI GROUP';map.dataset.art=isFloor?'floor':'fallback';
      foregrounds.forEach(img=>{img.hidden=true});
      map.dataset.mask='none';
      for(const entry of plates)entry.plate.hidden=entry.floor!==floor.id||!isFloor;
      for(const entry of deskProps){entry.prop.hidden=entry.floor!==floor.id||!isFloor;if(!entry.prop.hidden&&!entry.prop.src)entry.prop.src=entry.src}
      updatePhotobooth();updateDailyPoll();updateTreasure();updateLiveProps(floor,background,isFloor);updateQueenFrame();updateToys();updateMuseum();updateBarista();updateDeskGift();
      updateAtmosphere(Date.now());
      scheduleFloorBubble();
    });
  }
  function updateGroupSceneBubble(){
    const scene=floorSnapshot?.groupScene;
    if(scene&&scene.floor===activeFloor&&!meeting&&!activeEvent&&!kidsVisits.current()&&!staffChats?.current()&&sceneVisible()&&!document.hidden){
      if(root.officeGroupSceneLine!==scene.key&&(actorBubble.hidden||bubbleSelection?.groupScene)&&(bubbleSelection?.groupScene||Date.now()-lastBubbleTap>=5000)){
        const speaker=actors.get(scene.speaker);
        if(speaker&&!speaker.hidden){
          root.officeGroupSceneLine=scene.key;
          showBubble(speaker,{speaker:scene.speaker,name:speaker.dataset.name,line:scene.line,groupScene:true,ownerEvent:true},2800,true);
        }
      }
    }else if(bubbleSelection?.groupScene)closeBubble();
  }
  // Office idea ① (12/4): one read-only line for the shown floor, built from the snapshot already in hand.
  // Visitors from other floors first, then staff doing something other than plain desk work; at most two names.
  const nowGeneric=new Set(['업무 이어가는 중','근무 중','휴식 중','대기 중','야근 중','회의 중','']);
  function floorNowText(floor,entries){
    const staff=entries.filter(p=>p&&p.id&&p.id!=='seongmin'&&!p.visitor&&!/^(pet|kid|companion|npc)-/.test(p.id)&&actors.get(p.id)?.dataset.name);
    if(!staff.length)return '조용한 시간이에요';
    // Same short words as the map's status pill (labels.short over actor.dataset.line, set just above in this pass).
    const label=p=>{const a=actors.get(p.id);return p.walking||a.officeTravel?'이동 중':String(HaniBuildingScene.labels.short(a.dataset.line||'',new Set(),a.dataset.status,false)||'').trim()};
    const guest=p=>p.home&&p.home!==floor.id;
    // Roster names like "뮤즈 · 가은" read as just "가은" in this short line.
    const nm=p=>String(actors.get(p.id).dataset.name).split(' · ').pop();
    const notable=staff.filter(p=>guest(p)||(!p.plain||label(p)==='이동 중')&&!nowGeneric.has(label(p))).sort((a,b)=>Number(guest(b))-Number(guest(a))||String(a.id).localeCompare(String(b.id)));
    if(!notable.length)return staff.length===1?nm(staff[0])+' 혼자 집중하는 중':'모두 자리에서 일하는 중';
    // Same doing -> one group ("서윤·유리 이야기 나누는 중"); at most two groups and two names per group.
    const groups=new Map();for(const p of notable){const what=guest(p)&&nowGeneric.has(label(p))?'놀러 옴':label(p);if(!groups.has(what))groups.set(what,[]);groups.get(what).push(nm(p))}
    const shown=[...groups].slice(0,2),rest=notable.length-shown.reduce((n,[,names])=>n+Math.min(2,names.length),0);
    return shown.map(([what,names])=>names.slice(0,2).join('·')+' '+what).join(', ')+(rest>0?' 외 '+rest+'명':'');
  }
  // Office idea ④ (12/5): Friday to Sunday, a short look back at the week. Rows appear only when their data is in hand.
  function weeklyHighlight(now){
    const kst=new Date(now.getTime()+32400000),dow=kst.getUTCDay();if(dow!==5&&dow!==6&&dow!==0)return null;
    const mon=Date.UTC(kst.getUTCFullYear(),kst.getUTCMonth(),kst.getUTCDate()-(dow===0?6:dow-1)),noon=d=>new Date(mon+d*86400000+3*3600000),md=d=>{const t=new Date(mon+d*86400000);return (t.getUTCMonth()+1)+'/'+t.getUTCDate()};
    const from=new Date(mon).toISOString().slice(0,10),today=kst.toISOString().slice(0,10),rows=[];
    const episode=tapLines.episode(noon(4));if(episode)rows.push('🎬 이번 주 연속극 「'+episode.title+'」 완결');
    let best=null;try{best=window.HaniBoard?.weeklyBest?.(now.getTime())?.[0]||null}catch(_){best=null}
    if(best?.title)rows.push('📝 라운지 인기글 · '+String(best.title).trim());
    const list=askReleases(),week=Array.isArray(list)?list.filter(r=>r&&String(r.date)>=from&&String(r.date)<=today):[];
    if(week.length)rows.push('🚀 이번 주 배포 '+week.length+'번 · 최근 '+String(week[0].title||'').trim());
    const next=tapLines.episode(noon(7));if(next)rows.push('🔜 다음 주 연속극 「'+next.title+'」');
    return rows.length?{head:'📰 이번 주 사무실 하이라이트 · '+md(0)+'~'+md(4),rows}:null;
  }
  function updateBuilding(force=false,animate=true){
    syncEventButtons();
    if(sceneVisible()&&!tapCatalogStarted){tapCatalogStarted=true;void tapLines.load().then(()=>{if(sceneVisible())updateBuilding(true,false)})}
    const now=new Date(),day=new Date(now.getTime()+32400000).toISOString().slice(0,10);
    const episode=tapLines.episode(now),dramaText=episode?episode.title+' · '+episode.summary:'';
    if(dramaCaption.title!==dramaText){dramaTitle.textContent=episode?episode.title+' · ':'';dramaSummary.textContent=episode?.summary||'';dramaCaption.title=dramaText}dramaCaption.hidden=!episode;
    {const weekly=weeklyHighlight(now),key=weekly?weekly.head+'|'+weekly.rows.join('|'):'';if(weeklyCard.dataset.key!==key){weeklyCard.dataset.key=key;weeklyHead.textContent=weekly?.head||'';weeklyList.replaceChildren(...(weekly?.rows||[]).map(text=>{const li=document.createElement('li');li.textContent=text;return li}))}weeklyCard.hidden=!weekly}
    if(bubbleSelection?.drama&&bubbleSelection.day!==day)closeBubble();
    if(day!==cancelledDay){cancelled=new Set();cancelledDay=day}
    const presence=officePresence.read();
    cancelScheduledDuringMeeting(now);
    const staffChat=staffChats?.update(now,{...presence,blocked:!!meeting||!!activeEvent||!!kidsVisits.current()||!sceneVisible()||document.hidden||Date.now()-lastBubbleTap<5000||!actorBubble.hidden&&!bubbleSelection?.staffChat});
    floorSnapshot=ctlSnapshot(building.snapshot(now,{...presence,reducedMotion:reduced,cancelled,summoned:meeting?selectedAgents():[],staffChat}));
    presenceNote.textContent=floorSnapshot.presenceNote||'';presenceNote.hidden=!floorSnapshot.presenceNote;
    for(const floor of floorSnapshot.floors){const button=floorButtons.get(floor.id),selected=floor.id===activeFloor;button.setAttribute("aria-selected",String(selected));button.tabIndex=selected?0:-1;button.querySelector("small").textContent=`근무 ${floor.work} · 휴식 ${floor.rest}`}
    const floor=floorSnapshot.floors.find(f=>f.id===activeFloor),selected=meeting&&activeFloor==="2f"?selectedAgents():null;
    const entries=selected?building.assignSeats(activeFloor,selected.map(id=>({id,activity:"meeting"}))):meeting&&activeFloor==='4f'&&selectedAgents().includes('mir')?building.assignSeats(activeFloor,[...floor.visible.filter(p=>p.id!=='mir'),{id:'mir',activity:'meeting'}]):[...floor.visible,...(meeting?[]:(floorSnapshot.visitors||[]).filter(v=>v.floor===activeFloor))];
    const nextKey=floorSnapshot.day+":"+activeFloor+":"+entries.map(p=>p.id+"/"+p.activity+"/"+p.seat?.id+"/"+p.actionId+"/"+p.eventId+"/"+p.outingId+"/"+p.line+"/"+p.state+"/"+(p.walking?'walk':p.pose)).join(",")+":"+Boolean(selected)+":"+Math.floor(floorSnapshot.minutes/5);
    updateQueenFrame(now.getTime());updateMuseum(now.getTime());updateBarista();updateToys();
    updateDeskGift(now);updatePhotobooth();updateDailyPoll();updateTreasure();if(!force&&nextKey===layoutKey){updateGroupSceneBubble();return}
    const sameFloor=displayedFloor===activeFloor;displayedFloor=activeFloor;
    for(const [id,list] of roomLabels)list.hidden=id!==activeFloor;
    layoutKey=nextKey;map.dataset.floor=activeFloor;map.style.setProperty("--floor-tint",floor.tint);map.setAttribute("aria-labelledby",floorButtons.get(activeFloor).id);map.setAttribute("aria-label",floor.label);floorLabel.textContent=floor.label;
    const overflow=selected?0:floor.overflow;overflowChip.hidden=!overflow;overflowChip.textContent="+"+overflow;overflowChip.setAttribute("aria-label",`이 층의 다른 직원 ${overflow}명`);
    for(const entry of plates)entry.plate.hidden=entry.floor!==activeFloor||map.dataset.art!=='floor';
    if(!sameFloor)for(const entry of deskProps)entry.prop.hidden=true;
    if(!sameFloor)foregrounds.forEach(img=>{img.hidden=true});
    setBackground(floor);updatePhotobooth();updateDailyPoll();updateTreasure();updateQueenFrame(now.getTime());updateMuseum(now.getTime());updateBarista();updateDeskGift(now);updateToys();
    for(const entry of plannedRows)entry.row.hidden=entry.floor!==activeFloor;
    // Reuse the scheduler's exact formal/outing legs; never predict a route.
    const formal=building.scheduler&&!meeting?building.scheduler.plan(day,presence):[];
    const baseOutings=building.scheduler&&!meeting?building.scheduler.blockPlan(day,Math.floor(floorSnapshot.seconds/600),formal,presence):[];
    const programs=building.scheduler&&!meeting?building.scheduler.visitPlan(day,formal,baseOutings,presence):[];
    const scheduled=building.scheduler&&!meeting?[...formal,...baseOutings.filter(e=>building.scheduler.programCompatible(e,programs)),...programs,...(staffChat&&building.scheduler.programCompatible(staffChat,programs)?[staffChat]:[])]:[];
    const midnight=Date.parse(day+'T00:00:00+09:00');
    for(const actor of actors.values()){if(actor.dataset.resident)continue;actor.officeWasVisible=!actor.hidden;actor.hidden=true;actor.officeRow.hidden=true;actor.dataset.called="false"}
    for(const p of entries){const actor=actors.get(p.id);if(!actor||!p.seat)continue;actor.hidden=false;actor.officeRow.hidden=false;actor.dataset.activity=p.activity;actor.dataset.plain=String(Boolean(p.plain&&!selected&&!meeting));
      if(p.visitor){actor.dataset.visitor='true';actor.dataset.name=p.name;actor.officeName.textContent=p.name;actor.officeRowName.textContent=p.name;if(actor.dataset.sprite!==p.sprite){actor.dataset.sprite=p.sprite;actor.dataset.avatar='pending'}}
      if(actor.dataset.avatar==='pending')legacySprite(actor);if(sceneVisible())loadSprite(actor,()=>fitStatusLabels(true));
      if(!actor.officeWasVisible||!sameFloor){clearMotion(actor);applyPose(actor,reduced&&p.walking?'standing':p.pose||p.seat.posture)}
      const event=scheduled.find(e=>e.id===(p.eventId||p.outingId));actor.officeSchedule=event?{event,person:event.people.find(t=>t.id===p.id),midnight}:null;
      // Prepare the existing sitting sprite before a scheduled departure. This
      // never delays the leg, its coordinates, or its arrival deadline.
      let departure=Infinity;
      if(!p.walking)for(const trip of scheduled){
        if(cancelled.has(trip.id)||cancelled.has(trip.guestId))continue;
        const person=trip.people.find(t=>t.id===p.id);if(!person)continue;
        for(const leg of [...person.out,...person.back])if(leg.from===p.seat.anchor&&leg.start>=floorSnapshot.seconds&&leg.start<departure&&building.anchors.get(leg.from).floor===building.anchors.get(leg.to).floor)departure=leg.start;
      }
      actor.officeDepartureAt=Number.isFinite(departure)?midnight+departure*1000:null;
      if(building.scheduler&&!meeting){actor.officeTravel=null;actor.officeAnchor=p.seat.anchor;actor.dataset.seat=p.seat.id;actor.dataset.zone=p.seat.zone;actor.dataset.spot=p.seat.zone==='desk'?'seat':p.seat.zone;actor.dataset.home=[p.seat.x,p.seat.y].join(',');place(actor,p.position||[p.seat.x,p.seat.y]);if(!p.walking)pose(actor,p.pose);else if(reduced)pose(actor,'standing')}
      else seatActor(actor,p.seat,animate&&(sameFloor||meeting));
      actor.dataset.behavior=p.state||'AT_HOME';actor.dataset.place=p.placeId||'';actor.dataset.slot=p.targetAnchor||'';
      actor.dataset.partner=p.deskPartner||'';actor.dataset.greeting=String(p.behaviorKind==='chairman-greeting'||p.id==='seongmin'&&entries.some(q=>q.behaviorKind==='chairman-greeting'));actor.dataset.facing=p.facing||p.seat.facing||'';
      const peer=entries.find(q=>q.id===p.deskPartner);actor.style.setProperty('--response-lean',peer&&peer.seat.x<p.seat.x?'-1deg':'1deg');
      actor.dataset.action=selected?'agent-case':p.actionId||'base-work';actor.dataset.event=p.eventId||'';actor.dataset.line=selected?'실제 안건 검토 중':p.line||'자료 확인 중';
      actor.dataset.emoji=selected||actor.dataset.action==='base-work'?'':p.emoji||'';actor.dataset.walking=String(Boolean(p.walking||actor.officeTravel));
      actor.dataset.ownerEvent=eventApplies(actor)?activeEvent:'';actor.dataset.snack=String(actor.dataset.ownerEvent==='snack');if(actor.dataset.ownerEvent){actor.dataset.line=ownerEvents[activeEvent].status;actor.dataset.emoji=activeEvent==='birthday'&&p.id!==eventBirthday?'🎉':ownerEvents[activeEvent].icon}
      actor.officeReactions.observe(actor.dataset,now.getTime());
      const prop=actor.querySelector('.hani-office-prop'),emoji=headIcon(actor);if(prop.textContent!==emoji)prop.textContent=emoji;
      if(selected)actor.dataset.called='true';
      label(actor,actor.dataset.ownerEvent?actor.dataset.line:(actor.dataset.emoji?actor.dataset.emoji+' ':'')+actor.dataset.line);
      if(bubblePerson===p.id){setBubbleText(bubbleText(actor));syncBubbleMeta(bubblePerson)}
    }
    for(const actor of actors.values())if(actor.hidden){clearMotion(actor);actor.officeSchedule=null;actor.dataset.partner='';actor.dataset.greeting='false'}
    updateResidents(now);
    if(pendingTap){const {actor,selection,floor}=pendingTap;if(floor!==activeFloor||actor.hidden)pendingTap=null;else if(!actionRunning(actor)&&sceneVisible()){pendingTap=null;showBubble(actor,selection)}}
    if(bubblePerson&&actors.get(bubblePerson)?.hidden)closeBubble();
    updateAtmosphere(now);
    {const text=selected?'':'지금 · '+floorNowText(floor,entries);if(nowLine.textContent!==text)nowLine.textContent=text;nowLine.hidden=!text}
    fitStatusLabels();fitBubble();updateGroupSceneBubble();
    scheduleFloorBubble();
  }
  const kidsVisits=building.residents.createKidsVisits();
  const staffChats=building.scheduler?.createStaffChats();
  const weekdayGreetings=new Set();
  function updateResidents(now){
    if(!residentSlots.length)return;
    const existing=building.residents.snapshot(now,floorSnapshot,true,reduced),states=[...existing,...building.residents.companionSnapshot(now,floorSnapshot,true,reduced,existing)],nowMs=now.getTime();let changed=false;
    const visit=kidsVisits.update(now,floorSnapshot,states,reduced);
    for(const person of residentSlots){
      const actor=actors.get(person.id),state=states.find(p=>p.id===person.id&&p.floor===activeFloor),wasVisible=!actor.hidden;
      if(!state){delete actor.officePetFloor;delete actor.officeKidReaction;delete actor.officeCompanionAt;if(wasVisible){actor.hidden=true;clearMotion(actor);if(bubblePerson===person.id)closeBubble();changed=true}continue}
      const prior=actor.officeResidentState;
      let targetPos=state.position,effectiveWalking=state.walking,effectiveFacing=state.facing,effectivePose=state.artPose||state.pose,effectiveMotion=state.motion;
      // The kids also walk to where their next pose starts; the pose itself shows once they arrive.
      if(person.companion&&wasVisible&&!reduced&&actor.officePosition&&actor.officeCompanionAt!=null&&(person.kid||!state.artPose)){
        // One page tick can ask twice, the second time with a clock that is a few milliseconds earlier.
        const elapsed=(nowMs-actor.officeCompanionAt)/1000,dt=Math.max(0,elapsed);
        if(elapsed>=-1&&elapsed<=1){
          const slewed=building.residents.slew(activeFloor,actor.officePosition,state.position,dt,!!person.kid);
          // No time has passed: someone on the way keeps the walk that is already showing.
          const onTheWay=dt<=0&&actor.dataset.walking==='true'&&slewed.position!==state.position;
          if(slewed.blocked){actor.officeSlewBlocked??=nowMs;if(nowMs-actor.officeSlewBlocked<4000)targetPos=actor.officePosition;else{targetPos=state.position;delete actor.officeSlewBlocked}}else{delete actor.officeSlewBlocked;targetPos=slewed.position}
          if(slewed.moved||onTheWay){
            if(!effectiveWalking){
              effectiveWalking=true;
              const jitter=(building.residents.seed('walk-phase|'+person.id)%100)/100,wave=(nowMs/1000+jitter)*9;
              effectivePose=Math.floor((nowMs/1000+jitter)*4)%2?'walk-a':'walk-b';
              effectiveMotion={bob:-Math.abs(Math.sin(wave))*(person.id==='kid-suyeon'?2.8:person.id==='kid-suhyeon'?1.8:2),lean:Math.sin(wave)*1.2,spin:0};
            }
            if(onTheWay)effectiveFacing=actor.dataset.facing||effectiveFacing;
            else if(Math.abs(slewed.dx)>=4)effectiveFacing=slewed.dx<0?'left':'right';
          }
        }
      }
      // Resident pets: a far target that flickers (blocked stop, on/off visit) is ignored; a target that stays 1.5s is walked to.
      if(person.pet&&!person.companion&&wasVisible&&!reduced&&actor.officePosition&&!state.artPose){
        const w=building.art?.width||1672,h=building.art?.height||941,far=Math.hypot((state.position[0]-actor.officePosition[0])*w/100,(state.position[1]-actor.officePosition[1])*h/100)>40;
        if(far){
          const key=state.anchor+'|'+state.position.map(v=>v.toFixed(1)).join(',');if(actor.officePetTarget!==key){actor.officePetTarget=key;actor.officePetSince=nowMs}
          if(nowMs-actor.officePetSince<1500){targetPos=actor.officePosition;effectiveWalking=false;effectiveMotion=undefined;if(effectivePose!=='sleep'&&/walk|hop/.test(effectivePose))effectivePose='sitting'}
          else{const dt=Math.min(1,Math.max(0,(nowMs-(actor.officePetAt??nowMs))/1000)),slewed=building.residents.slew(activeFloor,actor.officePosition,state.position,dt,false);targetPos=slewed.position;
            if(slewed.moved){effectiveWalking=true;effectiveMotion=undefined;effectivePose=(person.id==='pet-rabbit'?'hop-':'walk-')+(Math.floor(nowMs/250)%2?'b':'a');if(Math.abs(slewed.dx)>=4)effectiveFacing=slewed.dx<0?'left':'right'}}
        }else delete actor.officePetTarget;
      }
      if(person.pet)actor.officePetAt=nowMs;
      if(person.companion)actor.officeCompanionAt=nowMs<actor.officeCompanionAt&&actor.officeCompanionAt-nowMs<=1000?actor.officeCompanionAt:nowMs;
      const walking=String(effectiveWalking),moved=!actor.officePosition||actor.officePosition[0]!==targetPos[0]||actor.officePosition[1]!==targetPos[1],turned=!prior||actor.dataset.facing!==effectiveFacing,posed=!prior||actor.dataset.pose!==effectivePose;
      if(person.pet&&effectivePose==='sleep'&&(!wasVisible||prior?.pose!=='sleep'))clearMotion(actor);
      if(!wasVisible){actor.hidden=false;changed=true}
      if(!prior||prior.walking!==state.walking||prior.anchor!==state.anchor||prior.following!==state.following)changed=true;
      if(sceneVisible())loadSprite(actor,()=>fitStatusLabels(true));
      if(!prior){actor.officeRow.hidden=true;actor.dataset.activity='resident';actor.dataset.status='resident';actor.dataset.line=person.lines[0];const status=actor.querySelector('.hani-office-status');status.dataset.full=actor.dataset.line;status.hidden=true;actor.setAttribute('aria-label',actor.dataset.name)}
      if(turned)actor.dataset.facing=effectiveFacing;
      if(!prior||actor.dataset.walking!==walking)actor.dataset.walking=walking;
      if(!prior||prior.anchor!==state.anchor)actor.officeAnchor=state.anchor;
      if(person.post){const atPost=state.anchor==='resident_post_'+person.post;if(atPost){if(actor.dataset.post!==person.post)actor.dataset.post=person.post}else if(actor.dataset.post)delete actor.dataset.post}
      if(moved)place(actor,targetPos);
      if(posed||turned)applyPose(actor,effectivePose);
      if(person.pet||person.kid){
        // One entrance greeting uses the existing reaction queue and clock.
        // Walking defers it until arrival; hidden floors never consume it.
        if(person.pet&&!person.companion&&actor.officePetFloor!==activeFloor){actor.officePetFloor=activeFloor;if(!reduced&&effectivePose!=='sleep'&&sceneVisible())actor.officeReactions.request('hop',now.getTime()+1000*(1+['pet-cat','pet-dog','pet-rabbit','pet-bori'].indexOf(person.id)))}
        const values=effectiveMotion&&!reduced?[effectiveMotion.bob.toFixed(3)+'px',effectiveMotion.lean.toFixed(3)+'deg',effectiveMotion.spin.toFixed(3)+'deg']:['0px','0deg','0deg'];
        for(const [i,key]of ['--pet-bob','--pet-lean','--pet-spin'].entries())if((actor.style.getPropertyValue?.(key)??actor.style[key])!==values[i])actor.style.setProperty(key,values[i]);
        const gesture=state.motion?.paused?state.motion.kind:'';if((actor.dataset.petPause||'')!==gesture){if(gesture)actor.dataset.petPause=gesture;else delete actor.dataset.petPause}
      }
      actor.officeResidentState=state;
      if(prior?.life?.kind!==state.life?.kind){if(state.life)actor.dataset.life=state.life.kind;else delete actor.dataset.life;}
      if(state.life&&state.life.key!==prior?.life?.key&&!reduced&&sceneVisible())actor.officeReactions.request(({hop:'hop',turn:'nod','sit-stand':'stand',wag:'wiggle'})[state.life.kind],now.getTime());
      const affection=state.affection;
      if(actor.officeHeart&&prior?.affection?.key!==affection?.key){
        actor.officeHeart.hidden=!affection;
        if(affection){actor.officeHeart.textContent=affection.heart;actor.dataset.affection=affection.kind;actor.style.setProperty('--affection-lean',affection.lean+'deg')}
        else delete actor.dataset.affection;
        if(affection?.bubble&&!staffChats?.current()&&actorBubble.hidden&&Date.now()-lastBubbleTap>=5000)showBubble(actor,{speaker:person.id,line:affection.line,resident:true},3000,true);
      }
      // Consume only a visible, actually shown arrival. Floor changes, other
      // speech and user taps leave it pending; memory alone remembers the day.
      const arrival=state.weekdayArrival;
      if(arrival&&!weekdayGreetings.has(arrival.day)&&sceneVisible()&&!document.hidden&&!meeting&&!activeEvent&&!visit&&!staffChats?.current()&&actorBubble.hidden&&Date.now()-lastBubbleTap>=5000){
        weekdayGreetings.add(arrival.day);
        showBubble(actor,{speaker:person.id,line:arrival.line,resident:true,weekdayArrival:true},3000,true);
      }
      const line=affection?.line||state.scene?.line||person.lines[0];
      if(actor.dataset.line!==line){actor.dataset.line=line;actor.querySelector('.hani-office-status').dataset.full=line;if(bubblePerson===person.id&&!bubbleSelection?.affinity&&!bubbleSelection?.kidsVisit&&!bubbleSelection?.staffChat&&!bubbleSelection?.weekdayArrival&&(!person.companion||autoBubbleEntry)){bubbleSelection={speaker:person.id,line,resident:true};setBubbleText(bubbleText(actor));syncBubbleMeta(bubblePerson)}}
      // Patrol greetings and siblings take turns on this same slot; a busy bubble
      // leaves each child's line pending instead of consuming it unseen.
      if(person.kid&&state.reaction?.key.includes('|kids|')&&root.officeCompanionReaction!==state.reaction.key&&actor.officeKidReaction?.key!==state.reaction.key)actor.officeKidReaction={...state.reaction,floor:activeFloor,expires:now.getTime()+20000};
      if(actor.officeKidReaction&&(actor.officeKidReaction.floor!==activeFloor||now.getTime()>actor.officeKidReaction.expires))delete actor.officeKidReaction;
      if(person.kid&&visit){delete actor.officeKidReaction;if(moved&&bubblePerson===person.id)fitBubble(true);if(moved&&matchMedia('(max-width:600px)').matches)changed=true;continue}
      const reaction=actor.officeKidReaction||state.reaction;
      if(reaction&&root.officeCompanionReaction!==reaction.key&&actorBubble.hidden&&Date.now()-lastBubbleTap>=5000){const speaker=actors.get(reaction.id);if(speaker&&!speaker.hidden){root.officeCompanionReaction=reaction.key;delete actor.officeKidReaction;showBubble(speaker,{speaker:reaction.id,line:reaction.line},3000,true)}}
      const chatBlocked=staffChats?.current()&&(!state.scene?.handover||staffChats.current().staffChat?.floor===activeFloor);
      if(!chatBlocked&&state.scene&&actor.officeResidentScene!==state.scene.key&&(!state.scene.patrol||Date.now()>=state.scene.notBefore&&actorBubble.hidden&&Date.now()-lastBubbleTap>=5000)){actor.officeResidentScene=state.scene.key;if(actorBubble.hidden&&Date.now()-lastBubbleTap>=5000)showBubble(actor,{speaker:person.id,line:state.scene.line,resident:true},state.scene.handover?3600:3000,!!state.scene.patrol)}
      if(moved&&bubblePerson===person.id){fitBubble(true);if(person.companion&&matchMedia('(max-width:600px)').matches)changed=true}
    }
    if(visit?.line&&visit.floor===activeFloor&&sceneVisible()&&!document.hidden){
      const key=visit.key+'|'+visit.index;
      if(root.officeKidsVisitLine!==key){
        const speaker=actors.get(visit.line.id),barista=visit.line.id===visit.actorId&&['iseul','eunha'].includes(visit.actorId);
        if(speaker&&!speaker.hidden||barista&&!baristaButton.hidden){
          root.officeKidsVisitLine=key;
          const selection={speaker:visit.line.id,name:visit.line.name,line:visit.line.text,kidsVisit:true,ownerEvent:true};
          if(barista){closeBubble();bubbleSelection=selection;syncBubbleMeta(null);setBubbleText(visit.line.name+' · '+visit.line.text);bubbleSprite.hidden=true;actorBubble.dataset.zoom='false';actorBubble.officeFollow=null;profileLink.hidden=true;anchorBubble(baristaSpot(visit.line.id));const serial=++bubbleSerial;queueBubbleTimer(()=>{if(serial===bubbleSerial)closeBubble()},2200)}
          else showBubble(speaker,selection,2200,true);
        }
      }
    }
    const chat=staffChats?.current(),seconds=(now.getTime()-Date.parse(floorSnapshot.day+'T00:00:00+09:00'))/1000;
    if(chat&&chat.staffChat.floor===activeFloor&&seconds>=chat.performStart&&seconds<chat.performEnd&&!chat.staffChat.cancelled&&!visit&&!activeEvent&&sceneVisible()&&!document.hidden){
      const index=Math.floor((seconds-chat.performStart)/2.2),line=chat.staffChat.lines[index],key=chat.id+'|'+index;
      if(line&&root.officeStaffChatLine!==key&&(actorBubble.hidden||bubbleSelection?.staffChat)){
        const id=chat.staffChat[line.speaker+'Id'],speaker=actors.get(id),barista=['iseul','eunha'].includes(id);
        if(speaker&&!speaker.hidden||barista&&!baristaButton.hidden){
          root.officeStaffChatLine=key;const selection={speaker:id,name:chat.staffChat[line.speaker],line:line.text,staffChat:true,ownerEvent:true};
          if(barista){closeBubble();bubbleSelection=selection;syncBubbleMeta(null);setBubbleText(selection.name+' · '+line.text);bubbleSprite.hidden=true;actorBubble.dataset.zoom='false';actorBubble.officeFollow=null;profileLink.hidden=true;anchorBubble(baristaSpot(id));const serial=++bubbleSerial;queueBubbleTimer(()=>{if(serial===bubbleSerial)closeBubble()},2200);fitStatusLabels()}
          else showBubble(speaker,selection,2200,true);
        }
      }
    }else if(bubbleSelection?.staffChat)closeBubble();
    const pets=states.filter(p=>p.pet&&p.floor===activeFloor),clock=building.residents.clock(now),trioBeat=clock.day+'|'+Math.floor(clock.seconds/120);
    const trioLines=building.residents.trioChat(pets);
    if(!visit&&!chat&&trioLines&&actorBubble.hidden&&Date.now()-lastBubbleTap>=5000&&root.officeTrioBeat!==trioBeat){
      root.officeTrioBeat=trioBeat;const trio={key:clock.day+'|'+Math.floor(clock.seconds/900),lines:trioLines},first=trio.lines[0];
      showBubble(actors.get(first.id),{speaker:first.id,line:first.line,resident:true,residentTrio:trio,trioIndex:0},3000,true);
    }
    if(changed)fitStatusLabels();
  }
  function selectFloor(id,animate=false){closeEventPanel();closeBubble();if(!floorButtons.has(id))return;autoBubbleEntry=true;for(const actor of actors.values())finishTravel(actor);if(id!==activeFloor)clearEventReaction();activeFloor=id;armEventCooldown();updateBuilding(true,animate)}
  tabs.addEventListener("click",event=>{const button=event.target.closest("[data-building-floor]");if(button&&tabs.contains(button))selectFloor(button.dataset.buildingFloor)});
  tabs.addEventListener("keydown",event=>{const keys=[...floorButtons.keys()],index=keys.indexOf(activeFloor);let next;if(event.key==="ArrowRight")next=(index+1)%keys.length;else if(event.key==="ArrowLeft")next=(index+keys.length-1)%keys.length;else if(event.key==="Home")next=0;else if(event.key==="End")next=keys.length-1;else return;event.preventDefault();selectFloor(keys[next]);floorButtons.get(keys[next]).focus()});
  function syncVisibility(){officePresence.read();const visible=sceneVisible();if(visible&&!sceneActive)autoBubbleEntry=true;sceneActive=visible;root.dataset.paused=String(!visible);if(visible)updateBuilding(true,false);else{closeEventPanel();autoBubbleEntry=false;for(const actor of actors.values())clearMotion(actor);closeBubble()}map.officeMascotMotion?.({now:Date.now(),reduced,visible,actors})}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)affinity.flush(true);syncVisibility()});
  // Exactly one new listener: a visible unload may have no visibilitychange.
  globalThis.addEventListener?.('pagehide',()=>affinity.flush(true));
  new MutationObserver(syncVisibility).observe(root.closest(".view"),{attributes:true,attributeFilter:["class","hidden","style"]});
  if(typeof IntersectionObserver==='function')new IntersectionObserver(entries=>{mapOnScreen=entries[entries.length-1].isIntersecting;syncVisibility()}).observe(map);
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{fitStatusLabels(true);fitBubble()}).observe(map);
  document.fonts?.ready.then(()=>{fitStatusLabels(true);fitBubble()});
  updateBuilding(true);syncVisibility();
  function changeOne(){officePresence.read();if(sceneVisible()&&!meeting)updateBuilding()}
  function homeAll(){updateBuilding(true)}
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function walk(selected,returning=false){
    const token=++travelId;map.dataset.state=returning?"return":"summon";
    if(!returning)selected.forEach(key=>{const actor=actors.get(key);if(actor){actor.dataset.called="true";label(actor,"📣 회의 소집")}});
    if(returning&&building.canon)for(const key of selected){const actor=actors.get(key),elevator=building.anchors.get(building.floorRegistry.elevatorAnchor(activeFloor));if(actor&&!actor.hidden&&elevator)seatActor(actor,{id:elevator.id,anchor:elevator.id,zone:'meeting',x:building.visualPoint(elevator)[0],y:building.visualPoint(elevator)[1],posture:'standing'},true)}
    // The same named meeting chairs own summon/return placement; no legacy waypoints.
    while(!sceneVisible()){await sleep(200);if(token!==travelId)return false}
    await sleep(reduced?25:100);if(token!==travelId)return false;
    while(!reduced&&selected.some(id=>actors.get(id)?.officeTravel)){await sleep(100);if(token!==travelId)return false}
    while(!sceneVisible()){await sleep(200);if(token!==travelId)return false}
    if(!returning)updateBuilding(true,false);
    return true;
  }
  function textLine(name,text,key,summary=false){const row=document.createElement("div");row.className="hani-office-line"+(summary?" hani-office-line-summary":"");const img=document.createElement("img");img.src=building.profile(personKey(key||"hani"));img.alt="";img.loading="lazy";const body=document.createElement("div");body.className="hani-office-line-body";const title=document.createElement("b");title.textContent=name;const para=document.createElement("p");para.textContent=text;body.append(title,para);row.append(img,body);conversation.append(row)}
  const stageLabels={INTAKE:"하니가 안건을 접수했습니다.",ROUTING:"담당 Agent를 배정하고 있습니다.",SUMMONING:"선택된 Agent가 회의실로 이동 중입니다.",MEETING_ROUND_1:"1차 검토 중 · 실제 의견을 기다리고 있습니다.",REVIEW_COMPLETE:"저장된 Agent 의견을 확인했습니다.",CROSS_REVIEW:"Agent들이 서로의 실제 의견을 검토하고 있습니다.",PREFLIGHT:"하니가 빠진 조건을 확인하고 있습니다.",NEED_USER_INFO:"대표님의 추가 답변을 기다리고 있습니다.",RESEARCH:"필요한 자료를 조사하고 있습니다.",MEETING_ROUND_2:"조사 결과를 반영해 2차 검토 중입니다.",SYNTHESIZING:"하니가 실제 검토 결과를 종합 중입니다.",READY:"결정 준비가 완료됐습니다.",HELD:"안건이 보류되었습니다. 같은 Case에서 이어갈 수 있습니다.",UNRESOLVED:"중요 이견이 남아 재검토가 필요합니다.",NEED_RESEARCH:"추가 자료 확인이 필요합니다.",ERROR:"진행 중 문제가 발생했습니다. 저장된 Case 상태를 확인해 주세요."};
  function stageText(){return stageLabels[liveStage]||"실제 검토 의견 보기"}
  function syncQuestions(freshDetail=false){
    if(!questionSlot)return;
    const detail=document.getElementById("agentCaseDetail"),source=detail?.querySelector(".agent-readiness-questions");
    if(!meeting||meetingBox.hidden){
      if(questionSlot.firstElementChild&&detail){const dock=detail.querySelector("#agentDecisionDock");detail.insertBefore(questionSlot.firstElementChild,dock||null)}
      questionSlot.hidden=true;return;
    }
    if(source&&source!==questionSlot.firstElementChild)questionSlot.replaceChildren(source);
    else if(!source&&freshDetail)questionSlot.replaceChildren();
    questionSlot.hidden=!questionSlot.firstElementChild;
  }
  function renderParticipants(){if(!participantBar)return;participantBar.hidden=!liveStage||!liveAgents?.length;if(participantBar.hidden)return;participantBar.replaceChildren();for(const key of liveAgents){const member=people.find(person=>person[0]===key),chip=document.createElement("span"),actualReview=caseData?.reviews?.some(review=>personKey(review.agent_key)===key);let state="대기";if(liveStage==="SUMMONING")state="이동 중";else if(key==="hani"&&liveStage==="SYNTHESIZING")state="종합 중";else if(key==="hani"&&liveStage==="READY"&&caseData?.case?.hani_final?.executive_summary)state="결론 정리됨";else if(key!=="hani"&&["MEETING_ROUND_1","MEETING_ROUND_2"].includes(liveStage))state="검토 중";else if(liveStage==="CROSS_REVIEW")state=key==="hani"?"쟁점 정리":"교차 검토 중";else if(actualReview)state="의견 저장됨";chip.textContent=`${member?.[1]||key} · ${state}`;participantBar.append(chip)}}
  function renderMeeting(){
    conversation.replaceChildren();const detail=caseData;if(!detail)return;renderParticipants();
    const c=detail.case||{},h=c.hani_final&&typeof c.hani_final==="object"?c.hani_final:{};
    document.getElementById("haniOfficeMeetingTitle").textContent=c.title||"선택한 안건";
    const reviews=Array.isArray(detail.reviews)?detail.reviews:[],round=Math.max(0,...reviews.map(r=>Number(r.review_round)||0));
    document.getElementById("haniOfficeMeetingMeta").textContent=`${c.case_code||"CASE"} · ${round?`${round}차 검토`+" · ":""}저장된 실제 의견만 표시`;
    const latest=reviews.filter(r=>(Number(r.review_round)||0)===round);
    if(liveStage){const status=document.createElement("div");status.className="hani-office-empty";status.setAttribute("role","status");status.textContent=stageText();conversation.append(status)}
    if(!latest.length){const empty=document.createElement("div");empty.className="hani-office-empty";empty.textContent=liveStage?"Agent 의견은 실제 검토가 완료되고 저장되면 표시됩니다.":"아직 저장된 Agent 검토 의견이 없습니다. 아래 안건 상태와 질문을 확인해 주세요.";conversation.append(empty)}
    latest.forEach(r=>{const key=personKey(r.agent_key),person=people.find(p=>p[0]===key),name=person?.[1]||String(r.agent_key||"Agent");textLine(`${name} · ${r.verdict||"검토"}`,r.summary||r.key_point||"검토 내용이 비어 있습니다.",person?.[0]||"hani")});
    const stored=Array.isArray(detail.events)?detail.events.filter(event=>event.event_type==="CROSS_REVIEW_COMPLETED"&&Number(event.payload?.review_round)===round).at(-1)?.payload:null;
    const cross=stored||((Number(liveCross?.review_round)===round)?liveCross:null);
    if(cross){const stanceLabels={AGREE:"동의",QUALIFY:"보완",DISAGREE:"반론",QUESTION:"질문"};for(const turn of Array.isArray(cross.turns)?cross.turns:[]){const key=personKey(turn.speaker),person=people.find(p=>p[0]===key);textLine(`${person?.[1]||turn.speaker} · ${stanceLabels[turn.stance]||"답변"}`,turn.content||"",key)}const issue=cross.hani_issue_summary||{},parts=[["합의",issue.agreement],["이견",issue.disagreement],["남은 조건",issue.missing_condition],["다음 판단",issue.next_decision]].filter(([,value])=>value);if(parts.length)textLine("하니 · 쟁점 정리",parts.map(([label,value])=>`${label}: ${value}`).join("\n"),"hani",true)}
    if(h.executive_summary&&(!liveStage||["READY","HELD","UNRESOLVED","NEED_RESEARCH","NEED_USER_INFO"].includes(liveStage)))textLine("하니 · 종합",h.executive_summary,"hani",true);
    else if(latest.length&&!liveStage){const empty=document.createElement("div");empty.className="hani-office-empty";empty.textContent="하니의 종합 결론은 아직 준비 중입니다. 결정 가능 여부는 아래 원본 검토서에서 확인하세요.";conversation.append(empty)}
  }
  function selectedAgents(){if(liveAgents?.length)return liveAgents;const reviews=Array.isArray(caseData?.reviews)?caseData.reviews:[],round=Math.max(0,...reviews.map(r=>Number(r.review_round)||0));const keys=["hani"];for(const r of reviews.filter(r=>(Number(r.review_round)||0)===round)){const key=personKey(r.agent_key),person=people.find(p=>p[0]===key||p[1]===key);if(person&&!keys.includes(person[0]))keys.push(person[0])}return keys.slice(0,6)}
  async function openMeeting(){if(!caseData||meeting)return;returnFloor=activeFloor;meetingStartedAt=Date.now();meeting=true;selectFloor("2f",true);openButton.disabled=true;caseState.textContent="회의실로 이동 중";const selected=selectedAgents();if(!await walk(selected)||!meeting||!caseData)return;meetingBox.hidden=false;returnButton.hidden=false;map.dataset.state="meeting";caseState.textContent=stageText();renderMeeting();syncQuestions();meetingBox.scrollIntoView({behavior:reduced?"instant":"smooth",block:"nearest"})}
  async function returnOffice(){if(!meeting)return;meetingBox.hidden=true;returnButton.hidden=true;syncQuestions();caseState.textContent="자리로 복귀 중";const selected=selectedAgents();await walk(selected,true);cancelScheduledDuringMeeting();meeting=false;selectFloor(returnFloor,true);homeAll();map.dataset.state="idle";openButton.disabled=!caseData;caseState.textContent=caseData?"안건 선택됨 · 회의실 준비":"평상시 근무 중"}
  openButton.addEventListener("click",openMeeting);returnButton.addEventListener("click",returnOffice);
  document.getElementById("haniOfficeReportLink").addEventListener("click",()=>document.getElementById("agentCaseDetail")?.scrollIntoView({behavior:reduced?"instant":"smooth",block:"start"}));
  window.haniOfficeLiveUpdate=detail=>{if(caseData?.case?.id!==detail?.case?.id){liveStage="";liveAgents=null;liveCross=null}caseData=detail?.case?detail:null;openButton.disabled=!caseData||meeting;caseState.textContent=caseData?stageText():"평상시 근무 중";if(meeting){if(caseData){renderMeeting();syncQuestions(true)}else void returnOffice()}};
  window.haniOfficeLiveStage=({stage,case:activeCase,selected_agents,reviews,cross_review}={})=>{if(activeCase){if(caseData?.case?.id!==activeCase.id){liveAgents=null;liveCross=null;caseData={case:activeCase,reviews:[]}}else caseData.case={...caseData.case,...activeCase}}if(Array.isArray(selected_agents)){liveAgents=["hani"];for(const member of selected_agents){const key=personKey(member?.agent_key);if(people.some(person=>person[0]===key)&&!liveAgents.includes(key))liveAgents.push(key)}liveAgents=liveAgents.slice(0,6)}if(Array.isArray(reviews)&&caseData)caseData.reviews=reviews;if(cross_review)liveCross=cross_review;if(stage)liveStage=stage;openButton.disabled=!caseData||meeting;caseState.textContent=stageText();if(stage==="SUMMONING"&&liveAgents?.length&&!meeting)void openMeeting();else if(meeting&&!meetingBox.hidden)renderMeeting()};
  if(typeof agentDetailCache!=="undefined"&&agentDetailCache?.case)window.haniOfficeLiveUpdate(agentDetailCache);
  // Screen side of the small shows. One emote slot per person and one passing prop, created once and only updated.
  const showProp=document.createElement('span');showProp.className='hani-office-show-prop';showProp.setAttribute('aria-hidden','true');showProp.hidden=true;map.append(showProp);
  let show=null,showLoading=false,showAt=0;
  // Asked for only after the office is on screen. If it cannot be read, the office simply has no shows.
  async function loadShow(){
    if(show||showLoading)return;showLoading=true;
    try{const response=await fetch('./assets/data/office-acts-v1.json');const table=response.ok?building.show.validate(await response.json()):null;if(table)show=building.show.create(table)}catch(_){/* No shows this time. */}
  }
  function showKind(id,actor){
    const kind=actor.dataset.resident;
    return kind==='npc'?'npc':kind==='kid'?'kid':kind==='pet'?'pet':id==='mir'?'mir':'all';
  }
  // Quiet activity marks: while someone stays at a place, the place's emoji (or the one at the end of
  // their status line) floats above them; sleeping pets get 💤. Display only, at most four per floor.
  const placeKinds=new Map(building.places.map(p=>[p.id,p.kind]));
  const quietIcons=Object.freeze({coffee:'☕',sofa:'☁️',library:'📖',cinema:'🍿',fitness:'💪',studio:'🎬',garden:'🌿',terrace:'🌇',playroom:'🧸',board:'💡',museum:'🖼️'});
  const lineEmoji=/(\p{Extended_Pictographic}\uFE0F?)\s*$/u;
  function quietMark(id,actor){
    if(actor.dataset.resident)return actor.dataset.resident==='pet'&&actor.dataset.pose==='sleep'?'💤':'';
    if(id==='seongmin'||id.startsWith('visitor')||actor.dataset.walking==='true'||actor.officeTravel||actor.dataset.speaking==='true'||actor.dataset.behavior==='AT_HOME'||!actor.dataset.place)return '';
    return (actor.dataset.line||'').match(lineEmoji)?.[1]||quietIcons[placeKinds.get(actor.dataset.place)]||'';
  }
  // A few emotes borrow a pose frame for one step, only for people standing still whose sheet has it.
  const showPoses=Object.freeze({'👋':'wave','🙌':'cheer','🥳':'cheer','🎉':'cheer','🙇':'bow','👉':'point','☕':'cup','🍵':'cup'}),petEmotes=new Set(['🐾','🐶','🐕','🐱','🐰','🦊','🦦','🐧','🐸']);
  function showPose(id,actor,emote){
    const entry=spriteEntries.get(spriteId(actor));if(!entry||actor.dataset.avatar!=='v2'||actor.dataset.resident||!['standing','sitting'].includes(actor.dataset.pose)||actor.dataset.walking==='true'||actor.officeTravel)return '';
    let name=showPoses[emote]||'';if(actor.dataset.pose!=='standing'&&!['wave','cheer','bow','point'].includes(name))return '';
    if(!name&&petEmotes.has(emote)&&actor.officePosition){const [x,y]=actor.officePosition;for(const other of actors.values())if(other!==actor&&!other.hidden&&(other.dataset.resident==='pet'||other.dataset.companion==='true')&&other.officePosition&&Math.hypot((other.officePosition[0]-x)*16.72,(other.officePosition[1]-y)*9.41)<90){name='kneel-pet';break}}
    return name&&entry.frames.some(x=>x.name===name)?name:'';
  }
  function endShowPose(actor){if(actor.officeShowPose){actor.officeShowPose='';applyPose(actor,actor.dataset.pose)}}
  function updateShow(now){
    if(now-showAt<200&&now>=showAt)return;showAt=now;
    if(!show){void loadShow();return}
    const artWidth=building.art?.width||1672,artHeight=building.art?.height||941,cast=[];
    for(const [id,actor]of actors){
      if(actor.hidden||id==='seongmin'||id.startsWith('visitor'))continue;
      const p=actor.officePosition,walking=actor.dataset.walking==='true'||!!actor.officeTravel;
      cast.push({id,kind:showKind(id,actor),at:p?[p[0]*artWidth/100,p[1]*artHeight/100]:null,walking,
        state:actor.dataset.resident||id==='mir'?'both':actor.dataset.behavior==='AT_HOME'?'desk':'place',
        busy:actor.dataset.speaking==='true'||actor.dataset.pose==='sleep'||actor.dataset.called==='true'||!!actor.dataset.affection||eventPeople.has(id)});
    }
    const blocked=!!meeting||!!activeEvent||!eventPanel.hidden||!!kidsVisits.current();
    const time=koreaTime(new Date(now)),view=show.update(now,{floor:activeFloor,hour:time.getUTCHours(),month:time.getUTCMonth()+1,blocked,actors:cast});
    const shown=new Map(view.acts.map(v=>[v.id,v]));
    for(const [id,g]of ctl.greet)if(now<g.until)shown.set(id,{id,emote:g.emote,move:'nod',key:'greet|'+id+'|'+g.until});
    if(!blocked){let quiet=0;for(const [id,actor]of actors){if(quiet>=4)break;if(shown.has(id)||actor.hidden||!actor.officeEmote)continue;const mark=quietMark(id,actor);if(mark){shown.set(id,{id,emote:mark,move:'none',key:'quiet|'+mark,quiet:true});quiet++}}}
    for(const [id,actor]of actors){
      const slot=actor.officeEmote,v=shown.get(id);
      if(!slot)continue;
      if(!v){if(!slot.hidden){slot.hidden=true;delete actor.dataset.act;actor.officeShowKey=null}endShowPose(actor);continue}
      if(actor.officeShowKey===v.key){if(actor.officeShowPose&&(actor.dataset.walking==='true'||actor.officeTravel))endShowPose(actor);continue}
      endShowPose(actor);actor.officeShowPose=showPose(id,actor,v.emote);if(actor.officeShowPose)applyPose(actor,actor.dataset.pose);
      actor.officeShowKey=v.key;slot.hidden=false;slot.dataset.quiet=String(!!v.quiet);
      if(slot.textContent!==v.emote)slot.textContent=v.emote;
      // Two names for one animation, so the same gesture can start again on the next step.
      slot.dataset.turn=slot.dataset.turn==='a'?'b':'a';
      if(v.move==='none')delete actor.dataset.act;else actor.dataset.act=v.move+(actor.dataset.act===v.move+'-a'?'-b':'-a');
    }
    const s=view.special;
    if(!s){if(!showProp.hidden){showProp.hidden=true;delete showProp.dataset.path}}
    else if(showProp.dataset.key!==s.key||showProp.hidden){
      showProp.dataset.key=s.key;showProp.textContent=s.prop;showProp.style.setProperty('--show-top',s.top+'%');showProp.style.setProperty('--show-left',s.left+'%');showProp.dataset.path=s.path;showProp.hidden=false;
    }
  }
  // One existing 100ms movement clock. Sample the reserved route at wall time;
  // persistent actor left/top remain the canonical coordinates for all readers.
  setInterval(()=>{affinity.flush();const now=Date.now();if(!sceneActive||document.hidden)return;
    visibleMemo={value:viewVisible()};try{
    if(building.scheduler&&!meeting&&now-lastProjection>=200){lastProjection=now;updateBuilding(false,false)}
    updateResidents(new Date(now));
    for(const actor of actors.values()){
      if(actor.hidden)continue;
      if(actor.dataset.resident){const effect=actor.officeReactions.tick(now,reduced,actor.dataset.walking==='true');if(effect){if(actor.dataset.motion!==effect.kind)actor.dataset.motion=effect.kind}else if(actor.dataset.motion!==undefined)delete actor.dataset.motion;continue}
      if(!reduced&&actor.dataset.walking!=='true'&&actor.dataset.pose==='sitting'&&actor.officeDepartureAt&&actor.officeAnticipatedDeparture!==actor.officeDepartureAt&&now>=actor.officeDepartureAt-200&&now<actor.officeDepartureAt){actor.officeAnticipatedDeparture=actor.officeDepartureAt;actor.officeReactions.request('stand',now,true)}
      if(!reduced&&actor.officeDepartureAt&&now>=actor.officeDepartureAt){actor.officeDepartureAt=null;updateBuilding(false,false)}
      const track=actor.officeSchedule;let gait=null;
      if(track&&!reduced){
        const seconds=(now-track.midnight)/1000,state=building.motion.sample(track.event,track.person,seconds);
        if(state.floor!==activeFloor||state.state!==actor.dataset.behavior||String(state.walking)!==actor.dataset.walking||seconds>=track.event.end){updateBuilding(false,false)}
        else if(state.walking){moveActor(actor,state.position);gait=state}
      }
      const travel=actor.officeTravel;
      if(travel&&!reduced){travel.elapsed=now-travel.startedAt;
        if(travel.elapsed>=travel.duration){finishTravel(actor);actor.dataset.walking='false'}
        else{
          const durationSec=travel.duration/1000,u=Math.max(0,Math.min(1,travel.elapsed/travel.duration)),s=building.motion.ease(u,durationSec);
          const dist=s*travel.curve.totalLen,sample=building.motion.sampleCurve(travel.curve,dist);
          moveActor(actor,sample.position);gait=building.motion.gait(dist,sample.dx);
        }
      }
      if(gait){if(actor.dataset.pose!==gait.pose)pose(actor,gait.pose);actor.style.setProperty('--step-bounce',gait.bounce+'px');actor.style.setProperty('--step-lean',gait.lean+'deg')}
      else{actor.style.setProperty('--step-bounce','0px');actor.style.setProperty('--step-lean','0deg')}
      actor.officeReactions.observe(actor.dataset,now);
      const effect=actor.officeReactions.tick(now,reduced,actor.dataset.walking==='true'||!!actor.officeTravel);
      if(effect){if(actor.dataset.motion!==effect.kind)actor.dataset.motion=effect.kind}else delete actor.dataset.motion;
    }
    ctlTick(now);
    updateAtmosphere(now,true);
    updateShow(now);
    map.officeMascotMotion?.({now,reduced,visible:true,actors});
    }finally{visibleMemo=null}
  },100);
  setInterval(changeOne,4200);
})();

})();
