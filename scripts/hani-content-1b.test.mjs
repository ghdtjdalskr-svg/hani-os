// 11/29 content split 1-b: release history reads content/releases first, falls back to the old feed,
// keeps the existing row/schema checks, and the helper bot uses the same feed order.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const hub=read('hani-organization-hub.js'),ui=read('hani-ui-v02992.js'),loaderCode=read('hani-content-loader.js');
const oldFeed=JSON.parse(read('assets/data/hani-history-releases-v1.json'));
const CONTENT='./content/releases/history-v1.json',OLD='./assets/data/hani-history-releases-v1.json';
const contentFeed=fs.existsSync(path.join(root,'content/releases/history-v1.json'))?JSON.parse(read('content/releases/history-v1.json')):structuredClone(oldFeed);
const start=hub.indexOf('  function loadHistoryReleases('),end=hub.indexOf('  // The literal catalog fetch',start);
assert.ok(start>0&&end>start,'hub loader slice boundaries kept');

function fixture(responses,{withLoader=true}={}){
  const calls=[];let painted=0;
  const fetch=async(url,options)=>{calls.push({url,options});const r=responses[url];if(!r)return {ok:false,status:404,json:async()=>({})};if(r==='offline')throw Error('offline');return {ok:true,status:200,json:async()=>structuredClone(r)}};
  const c=vm.createContext({fetch,AbortController,setTimeout,clearTimeout,console:{warn(){}},renderOverview:()=>painted++});
  c.globalThis=c;if(withLoader)vm.runInContext(loaderCode,c);
  vm.runInContext('let historyReleases=null,historyReleasesRequested=false,historyReleasesFailed=false,historyReleasesPromise=null;\n'+hub.slice(start,end)+'\nglobalThis.failed=()=>historyReleasesFailed;',c);
  return {c,calls,painted:()=>painted};
}
const tagged=structuredClone(contentFeed);tagged.entries[0]={...tagged.entries[0],title:'콘텐츠 쪽 기록'};
// 1. content ok -> used, one request, no-store/omit, one paint, shared promise
{const f=fixture({[CONTENT]:tagged,[OLD]:oldFeed});const p=f.c.loadHistoryReleases();assert.equal(f.c.loadHistoryReleases(),p);const rows=await p;
 assert.deepEqual(f.calls.map(x=>x.url),[CONTENT]);assert.equal(rows[0].title,'콘텐츠 쪽 기록');assert.equal(f.calls[0].options.cache,'no-store');assert.equal(f.calls[0].options.credentials,'omit');assert.equal(f.painted(),1);assert.equal(f.c.failed(),false);}
// 2. content missing / offline / wrong schema -> old feed
for(const bad of ['missing','offline','schema']){
  const f=fixture({...(bad==='missing'?{}:{[CONTENT]:bad==='offline'?'offline':{...tagged,schema:2}}),[OLD]:oldFeed});const rows=await f.c.loadHistoryReleases();
  assert.deepEqual(f.calls.map(x=>x.url),[CONTENT,OLD],bad);assert.equal(rows.length,oldFeed.entries.length,bad);assert.notEqual(rows[0].title,'콘텐츠 쪽 기록');
}
// 3. existing row check unchanged: bad rows skipped, good rows kept
{const mixed={...tagged,entries:[...tagged.entries,null,{...tagged.entries[0],title:'가'.repeat(25)}]};const f=fixture({[CONTENT]:mixed});const rows=await f.c.loadHistoryReleases();assert.equal(rows.length,tagged.entries.length);}
// 4. both bad -> same failure state as before
{const f=fixture({[CONTENT]:{schema:2,entries:[]},[OLD]:{schema:1,entries:{}}});assert.equal(await f.c.loadHistoryReleases(),null);assert.equal(f.c.failed(),true);assert.equal(f.painted(),1);}
// 5. no loader -> old literal fetch path
{const f=fixture({[OLD]:oldFeed},{withLoader:false});const rows=await f.c.loadHistoryReleases();assert.deepEqual(f.calls.map(x=>x.url),[OLD]);assert.equal(rows.length,oldFeed.entries.length);}
// 6. closure + helper bot source contract
assert.match(hub,/fetch\('\.\/assets\/data\/hani-history-releases-v1\.json'/,'old feed stays in runtime closure');
assert.doesNotMatch(hub+ui,/fetch\(\s*['"][^'"]*content\//,'content path never literal-fetched');
const helper=ui.slice(ui.indexOf('// BEGIN HANI HELPER BOT'));
assert.match(helper,/contentLoader\.fetchJson\('releases\/history-v1\.json', \{fallbackUrl: '\.\/assets\/data\/hani-history-releases-v1\.json'/);
assert.match(helper,/: read\('\.\/assets\/data\/hani-history-releases-v1\.json'\)/,'helper keeps old path without loader');
const added=helper.split('\n').filter(l=>/contentLoader|content split 1-b|releases\.then/.test(l)).join('\n');
assert.equal(added.split('\n').length,3,'exactly the 3 new helper lines');
assert.doesNotMatch(added,/localStorage|sessionStorage|setInterval|setTimeout/,'new helper lines add no storage or timers');
console.log('PASS content 1-b: content first, fallback (missing/offline/schema), row checks unchanged, failure state kept, no-loader path, helper uses same feed');
