// Synthetic observations only. No OCR/network or real user storage.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import qaSupport from './qa-1st-test-support.cjs';
const source=fs.readFileSync(new URL('../hani-asset-update-v1.js',import.meta.url),'utf8');
const main=fs.readFileSync(new URL('../hani-main.js',import.meta.url),'utf8');
function fixture(){let writes=0;const ctx={window:{},document:{getElementById:()=>null},console,structuredClone,today:()=> '2026-10-24',uid:()=> 'synthetic',nullableNum:v=>v==null||v===''?null:Number(v),inferMarket:(t,m)=>m||'KR',localStorage:{setItem(){writes++},removeItem(){writes++},clear(){writes++}}};vm.createContext(ctx);qaSupport.loadInputHelpers(ctx);vm.runInContext(main.split(/\r?\n/).find(l=>l.startsWith('function normalizeBrokerHolding(')),ctx);vm.runInContext(source,ctx);return {...ctx.window.HANI_ASSET_UPDATE_V1,writes:()=>writes};}
const account={id:'synthetic',type:'위탁'};
test('known stock matches Korean-named US holding via verified catalog lookup',async()=>{
  const api=fixture(),d=api.normalize({financialInstitution:'토스증권',layout:'toss_app',amountCurrency:'KRW',currentAsset:700,holdings:[{name:'애플',market:'US',quantity:2}]});
  const calls=[];
  const lookup=async(q,m)=>{calls.push([q,m]);return q==='AAPL'?[{symbol:'AAPL',name:'Apple Inc',market:'NASDAQ',currency:'USD'}]:[];};
  await api.resolveIntakeHoldings(d.holdings,lookup,[{ticker:'AAPL',name:'애플',market:'US'}]);
  const h=d.holdings[0],meta=api.holdingCheck(h);
  assert.equal(h.ticker,'AAPL');
  assert.equal(h.market,'US');
  assert.equal(meta.knownMatch,true);
  assert.equal(meta.autoMatched,true);
  assert.equal(meta.resolution.status,'matched');
  assert.equal(api.exceptionReview(d,account).autoMatched,1);
  assert.equal(api.exceptionReview(d,account).count,0);
  assert.deepEqual(calls,[['AAPL','US']]);
  assert.equal(api.writes(),0);
});
test('known stock matches truncated KR ETF name',async()=>{
  const api=fixture(),d=api.normalize({financialInstitution:'토스증권',layout:'toss_app',amountCurrency:'KRW',currentAsset:700,holdings:[{name:'TIGER 미국S&P…',market:'KR',quantity:3}]});
  const lookup=async(q,m)=>q==='360750'?[{symbol:'360750',name:'TIGER 미국S&P500',market:'KOSPI',currency:'KRW'}]:[];
  await api.resolveIntakeHoldings(d.holdings,lookup,[{ticker:'360750',name:'TIGER 미국S&P500',market:'KR'}]);
  const h=d.holdings[0],meta=api.holdingCheck(h);
  assert.equal(h.ticker,'360750');
  assert.equal(h.market,'KR');
  assert.equal(meta.knownMatch,true);
  assert.equal(meta.resolution.status,'matched');
});
test('two known stocks sharing prefix are not auto-matched and normal flow uses de-truncated query',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'TIGER 미국S&P…',market:'KR',quantity:3}]});
  const queries=[];
  const lookup=async(q,m)=>{queries.push([q,m]);return [{symbol:'360750',name:'TIGER 미국S&P500',market:'KOSPI',currency:'KRW'},{symbol:'143850',name:'TIGER 미국S&P500선물(H)',market:'KOSPI',currency:'KRW'}];};
  await api.resolveIntakeHoldings(d.holdings,lookup,[{ticker:'360750',name:'TIGER 미국S&P500',market:'KR'},{ticker:'143850',name:'TIGER 미국S&P500선물(H)',market:'KR'}]);
  const h=d.holdings[0],meta=api.holdingCheck(h);
  assert.equal(h.ticker,'');
  assert.notEqual(meta.resolution.status,'matched');
  assert.equal(meta.knownMatch,undefined);
  assert.deepEqual(queries,[['TIGER 미국S&P','KR']]);
  assert.equal(api.exceptionReview(d,account).autoMatched,0);
});
test('known match with empty catalog is not applied and puts known stock first in candidates',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'애플',market:'US',quantity:2}]});
  await api.resolveIntakeHoldings(d.holdings,async()=>[],[{ticker:'AAPL',name:'애플',market:'US'}]);
  const h=d.holdings[0],meta=api.holdingCheck(h);
  assert.equal(h.ticker,'');
  assert.equal(meta.knownMatch,undefined);
  assert.equal(meta.autoMatched,undefined);
  assert.equal(meta.resolution.status,'unresolved');
  assert.deepEqual({...meta.resolution.candidates[0]},{symbol:'AAPL',name:'애플',market:'US'});
  assert.match(api.exceptionSummary(d,account),/애플 · AAPL · US 맞아요/);
});
test('tickerHint promotes single verified catalog row first without auto-applying or polluting holding',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'테슬라',market:'US',tickerHint:'TSLA',quantity:1}]});
  const h=d.holdings[0];
  assert.equal(Object.hasOwn(h,'tickerHint'),false);
  assert.equal('tickerHint' in h,false);
  const tsla={symbol:'TSLA',name:'Tesla Inc',market:'NASDAQ',currency:'USD'};
  const other={symbol:'TSLL',name:'Direxion TSLA Bull',market:'NASDAQ',currency:'USD'};
  const lookup=async(q,m)=>q==='TSLA'?[other,tsla]:[other];
  await api.resolveIntakeHoldings(d.holdings,lookup,[]);
  const meta=api.holdingCheck(h);
  assert.equal(h.ticker,'');
  assert.equal(Object.hasOwn(h,'tickerHint'),false);
  assert.equal(meta.tickerHint,'TSLA');
  assert.equal(meta.autoMatched,undefined);
  assert.equal(meta.resolution.status,'unresolved');
  assert.deepEqual(meta.resolution.candidates[0],tsla);
  assert.equal(meta.resolution.candidates.length,2);
  assert.match(api.exceptionSummary(d,account),/Tesla Inc · TSLA · NASDAQ 맞아요/);
});
test('holding that already has a ticker skips known-stock pass and keeps existing behaviour',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'애플',ticker:'MSFT',market:'US',quantity:2}]});
  const calls=[];
  const lookup=async(q,m)=>{calls.push([q,m]);return q==='애플'||q==='MSFT'?[{symbol:'MSFT',name:'Microsoft Corp',market:'NASDAQ',currency:'USD'}]:[];};
  await api.resolveIntakeHoldings(d.holdings,lookup,[{ticker:'AAPL',name:'애플',market:'US'}]);
  const h=d.holdings[0],meta=api.holdingCheck(h);
  assert.equal(h.ticker,'MSFT');
  assert.equal(meta.knownMatch,undefined);
  assert.equal(meta.autoMatched,true);
  assert.equal(meta.resolution.status,'matched');
  assert.deepEqual(calls,[['애플','US']]);
  assert.equal(api.detruncateName('TIGER 미국S&P...'),'TIGER 미국S&P');
  assert.deepEqual({...api.parseIntakeName('TIGER 미국S&P..')},{name:'tiger미국s&p',truncated:true});
  assert.equal(api.matchKnownHoldings({name:'애플',market:'US'},[{ticker:'AAPL',name:'애플',market:'US'},{ticker:'APLE',name:'애플인컴',market:'US'}]).length,1);
});
test('a new stock whose full name is a prefix of a known stock is never auto-matched to it',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'삼성전자',market:'KR',quantity:1}]});
  const pref={symbol:'005935',name:'삼성전자우',market:'KOSPI',currency:'KRW'};
  await api.resolveIntakeHoldings(d.holdings,async q=>q==='005935'?[pref]:[],[{ticker:'005935',name:'삼성전자우',market:'KR'}]);
  const h=d.holdings[0],meta=api.holdingCheck(h);
  assert.equal(h.ticker,'');
  assert.equal(meta.knownMatch,undefined);
  assert.equal(api.matchKnownHoldings({name:'삼성전자',market:'KR'},[{ticker:'005935',name:'삼성전자우',market:'KR'}]).length,0);
});
const ev=(field,raw,label,visible=true)=>({field,visible,raw,label,confidence:.97,alternatives:[]});
const tossAccount=(extra=[])=>['balance','withdrawable','purchase','pnl','returnRate'].map(k=>ev(k,null,'',false)).concat(extra);
test('Toss "내 투자 ⓘ" label is accepted as the investment total',async()=>{
  const api=fixture(),d=api.normalize({financialInstitution:'토스증권',layout:'toss_pc',amountCurrency:'KRW',section:'all',holdingsComplete:true,valuationAmount:1000,accountEvidence:tossAccount([ev('currentAsset',null,'',false),ev('evaluation','1,000원','내 투자 ⓘ')]),holdings:[]});
  assert.equal(d.evaluation,1000);
  assert.equal(api.exceptionReview(d,account).fields.some(f=>f.key==='evaluation'),false);
});
test('the same "내 투자" number reported as both total and evaluation is one reading, not a conflict',async()=>{
  const api=fixture(),d=api.normalize({financialInstitution:'토스증권',layout:'toss_pc',amountCurrency:'KRW',section:'all',holdingsComplete:true,currentAsset:1000,valuationAmount:1000,accountEvidence:tossAccount([ev('currentAsset','1,000원','내 투자'),ev('evaluation','1,000원','내 투자')]),holdings:[]});
  assert.equal(d.evaluation,1000);
  assert.equal(api.exceptionReview(d,account).fields.some(f=>f.key==='evaluation'),false);
});
test('two different numbers for one field stay unresolved (strict on real conflicts)',async()=>{
  const api=fixture(),d=api.normalize({financialInstitution:'토스증권',layout:'toss_pc',amountCurrency:'KRW',section:'all',holdingsComplete:true,currentAsset:1000,valuationAmount:900,accountEvidence:tossAccount([ev('currentAsset','1,000원','내 투자'),ev('evaluation','900원','내 투자')]),holdings:[]});
  assert.equal(d.evaluation,null);
});
test('alias stocks are searched by code because catalog names are Korean',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'아마존',market:'US',quantity:1}]});
  const calls=[],row={symbol:'AMZN',name:'아마존닷컴',market:'NASDAQ',currency:'USD'};
  await api.resolveIntakeHoldings(d.holdings,async(q,m)=>{calls.push(q);return q==='AMZN'?[row]:[];},[]);
  assert.equal(d.holdings[0].ticker,'AMZN');
  assert.equal(calls[0],'AMZN');
});
test('a tickerHint whose catalog row carries the screen name is applied; others stay one tap',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'팔란티어',market:'US',tickerHint:'PLTR',quantity:1},{name:'테슬라',market:'US',tickerHint:'TSLL',quantity:1}]});
  const rows={PLTR:{symbol:'PLTR',name:'팔란티어 테크',market:'NASDAQ',currency:'USD'},TSLL:{symbol:'TSLL',name:'디렉시온 테슬라 2배',market:'NASDAQ',currency:'USD'}};
  await api.resolveIntakeHoldings(d.holdings,async q=>rows[q]?[rows[q]]:[],[]);
  assert.equal(d.holdings[0].ticker,'PLTR');
  assert.equal(d.holdings[1].ticker,'');
  assert.equal(api.holdingCheck(d.holdings[1]).resolution.candidates[0].symbol,'TSLL');
});test('one misread syllable gets one-tap candidates, never an automatic match',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'엔트로픽',market:'US',quantity:1}]});
  const row={symbol:'ANTH',name:'앤트로픽',market:'NASDAQ',currency:'USD'},queries=[];
  await api.resolveIntakeHoldings(d.holdings,async q=>{queries.push(q);return q==='트로픽'?[row]:[];},[]);
  const h=d.holdings[0],meta=api.holdingCheck(h);
  assert.equal(h.ticker,'');
  assert.equal(meta.resolution.status,'unresolved');
  assert.equal(meta.resolution.candidates[0].symbol,'ANTH');
  assert.ok(queries.includes('트로픽'));
  assert.match(api.exceptionSummary(d,account),/앤트로픽 · ANTH · NASDAQ 맞아요/);
});
test('typo retry does not run when the name already has candidates or a match',async()=>{
  const api=fixture(),d=api.normalize({currentAsset:700,holdings:[{name:'삼성전자',market:'KR',quantity:1}]});
  const queries=[];
  await api.resolveIntakeHoldings(d.holdings,async q=>{queries.push(q);return q==='삼성전자'?[{symbol:'005930',name:'삼성전자',market:'KOSPI',currency:'KRW'}]:[];},[]);
  assert.equal(d.holdings[0].ticker,'005930');
  assert.deepEqual([...queries],['삼성전자']);
});