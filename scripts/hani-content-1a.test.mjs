// 11/29 content split 1-a: AI work status reads content/ first, falls back to the old feed,
// keeps the all-or-nothing member check, and never writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('hani-main.js'),loaderCode=read('hani-content-loader.js'),html=read('index.html');
const oldFeed=JSON.parse(read('assets/data/ai-team-status.json'));
const CONTENT='./content/status/ai-team-status.json',OLD='./assets/data/ai-team-status.json';
const contentFeed=fs.existsSync(path.join(root,'content/status/ai-team-status.json'))?JSON.parse(read('content/status/ai-team-status.json')):{...structuredClone(oldFeed),updatedAt:'2026-11-29'};

const loaderAt=html.indexOf('hani-content-loader.js'),mainAt=html.indexOf('src="./hani-main.js');
assert.ok(loaderAt>0&&loaderAt<mainAt,'loader script tag comes before hani-main.js');
assert.doesNotMatch(html.slice(html.lastIndexOf('<script',loaderAt),html.indexOf('</script>',loaderAt)),/\b(?:defer|async)\b/,'loader loads synchronously');

function fixture(responses,{withLoader=true}={}){
  const calls=[],nodes=new Map(),node=id=>nodes.get(id)||nodes.set(id,{innerHTML:'',textContent:'',querySelectorAll:()=>[]}).get(id);
  const fetch=async(url,options)=>{calls.push({url,options});const r=responses[url];if(!r)return {ok:false,status:404,json:async()=>({})};if(r==='offline')throw Error('offline');return {ok:true,status:200,json:async()=>structuredClone(r)}};
  const ctx=vm.createContext({$:node,team:[{key:'hani'}],agentImages:{},sidebarAgentImages:{},activeTeamProfileKey:'',document:{querySelectorAll:()=>[]},AbortController,setTimeout,clearTimeout,fetch,console:{warn(){}},
    esc:s=>String(s),showView(){},localStorage:{setItem(){throw Error('write')},removeItem(){throw Error('remove')},clear(){throw Error('clear')}},commit(){throw Error('commit')}});
  ctx.globalThis=ctx;
  if(withLoader)vm.runInContext(loaderCode,ctx);
  vm.runInContext(source.slice(source.indexOf('const developmentTeam='),source.indexOf('// ===== v2.9.0 Campus MVP'))+'\nrenderTeam=()=>{};',ctx);
  return {ctx,calls,node,status:()=>vm.runInContext('aiTeamStatus',ctx)};
}

// 1. content/ ok -> content used, old feed never requested
{const f=fixture({[CONTENT]:contentFeed,[OLD]:oldFeed});await f.ctx.loadAiTeamStatus();await f.ctx.loadAiTeamStatus();
 assert.deepEqual(f.calls.map(c=>c.url),[CONTENT]);assert.equal(f.status().updatedAt,contentFeed.updatedAt);
 assert.equal(f.calls[0].options.cache,'no-store');assert.equal(f.calls[0].options.credentials,'omit');assert.ok(f.calls[0].options.signal,'8s timeout signal passed');}
// 2. content 404 / offline / broken member / duplicate -> old feed shown
for(const bad of ['missing','offline','member','duplicate']){
  let c=structuredClone(contentFeed);if(bad==='member')c.members[2].now=[];if(bad==='duplicate')c.members.push(c.members[0]);
  const f=fixture({...(bad==='missing'?{}:{[CONTENT]:bad==='offline'?'offline':c}),[OLD]:oldFeed});await f.ctx.loadAiTeamStatus();
  assert.deepEqual(f.calls.map(x=>x.url),[CONTENT,OLD],bad);assert.equal(f.status().updatedAt,oldFeed.updatedAt,bad);
}
// 3. both bad -> neutral state, no stale content
{const broken=structuredClone(oldFeed);broken.members.pop();const f=fixture({[CONTENT]:{},[OLD]:broken});await f.ctx.loadAiTeamStatus();
 assert.equal(f.status(),null);assert.equal(f.node('aiTeamStatusSummary').textContent,'현황을 불러오지 못했어요');}
// 4. no loader (script failed to load) -> old direct fetch path still works
{const f=fixture({[OLD]:oldFeed},{withLoader:false});await f.ctx.loadAiTeamStatus();assert.deepEqual(f.calls.map(c=>c.url),[OLD]);assert.equal(f.status().updatedAt,oldFeed.updatedAt);}
// 5. content feed itself passes the same check the app uses
{const f=fixture({});assert.equal(vm.runInContext('validAiTeamStatus',f.ctx)(structuredClone(contentFeed)),true,'content feed valid');}
// 6. the old feed stays in the runtime closure (literal fetch kept); content path is not literal-fetched
assert.match(source,/fetch\('\.\/assets\/data\/ai-team-status\.json'/);assert.doesNotMatch(source,/fetch\(\s*['"][^'"]*content\//);
console.log('PASS content 1-a: content first, old-feed fallback (404/offline/bad/duplicate), neutral when both bad, no-loader path, closure kept');
