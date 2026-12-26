import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source=fs.readFileSync(new URL("../hani-main.js",import.meta.url),"utf8").replace(/\r/g,"");
const part=source.slice(source.indexOf("let syncAlert={"),source.indexOf("function cloudBindLifecycle("));
function world({sync="STOP",dirty=true,remote=5,applied=5,fail=false,after=true}={}){
  const log=[],slot={dataset:{},style:{setProperty(){}},setAttribute(){},hidden:true,innerHTML:"",previousElementSibling:{offsetHeight:48}};let made=false;
  const c=vm.createContext({cloudUser:{id:"u"},loginGateUnlocked:true,cloudAutoSyncReady:false,cloudOutage:{active:false},loadRecovery:{active:false},importSyncHold:false,cloudRecoveryMode:false,lastSaveResult:{ok:true},cloudRuntime:{sync},state:{},
    cloudStateHash:async()=>dirty?"new":"old",cloudComparableState:x=>x,cloudMeta:()=>({lastSyncedHash:"old",appliedRevision:applied}),cloudRevisionNumber:Number,
    cloudFetchMeta:async()=>{if(fail)throw Error("offline");return {revision:remote}},
    cloudManualSync:async()=>{log.push("sync");if(after){c.cloudAutoSyncReady=true;c.cloudRuntime={sync:"ON"}}},cloudNavigateToRecovery:()=>log.push("open"),cloudCompare:async()=>log.push("compare"),toast:t=>log.push(t),
    $:()=>made?slot:null,document:{querySelector:()=>({after(){made=true}}),createElement:()=>slot}});
  vm.runInContext(part,c);return {c,slot,log,shown:()=>made&&!slot.hidden};
}
test("a stopped upload is shown, a working one is not",async()=>{
  const w=world();await w.c.syncAlertCheck();assert.ok(w.shown());assert.match(w.slot.innerHTML,/아직 Cloud에 안 올라갔어요/);
  w.c.cloudAutoSyncReady=true;await w.c.syncAlertCheck();assert.equal(w.shown(),false);
});
test("a lost connection is shown only when something is waiting",async()=>{
  const idle=world({sync:"OFFLINE",dirty:false});await idle.c.syncAlertCheck();assert.equal(idle.shown(),false);
  const wait=world({sync:"OFFLINE"});await wait.c.syncAlertCheck();assert.ok(wait.shown());
});
test("signed out, locked, recovering or a failed device save never shows it",async()=>{
  for(const change of [{cloudUser:null},{loginGateUnlocked:false},{loadRecovery:{active:true}},{importSyncHold:true},{cloudOutage:{active:true}},{lastSaveResult:{ok:false}}]){
    const w=world();Object.assign(w.c,change);await w.c.syncAlertCheck();assert.equal(w.shown(),false,JSON.stringify(change));
  }
});
test("the button uploads when Cloud has not moved",async()=>{
  const w=world();await w.c.syncAlertCheck();await w.c.syncAlertRetry();
  assert.equal(w.log[0],"sync");assert.match(w.log[1],/다 올렸어요/);assert.equal(w.shown(),false);
});
test("when another device changed Cloud it compares and never syncs over the new record",async()=>{
  const w=world({remote:6});await w.c.syncAlertCheck();await w.c.syncAlertRetry();
  assert.deepEqual(w.log,["open","compare"]);assert.ok(w.shown());assert.match(w.slot.innerHTML,/비교하기/);
});
test("a failed try keeps the notice and says so",async()=>{
  for(const o of [{fail:true},{after:false}]){const w=world(o);await w.c.syncAlertCheck();await w.c.syncAlertRetry();assert.match(w.log.at(-1),/아직 못 올렸어요/);assert.ok(w.shown());assert.doesNotMatch(w.slot.innerHTML,/disabled/)}
});
