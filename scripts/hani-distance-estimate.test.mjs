import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source=fs.readFileSync(new URL("../hani-main.js",import.meta.url),"utf8").replace(/\r/g,"");
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const c=vm.createContext({n:v=>Number(v)||0,state:{exercise:[]},esc:String});
vm.runInContext(cut("function exerciseWithDistance(","function renderExercise(")+cut("const STEP_JOURNEY_STOPS","function drawExercise("),c);
const run=(rows,all)=>JSON.parse(JSON.stringify(c.exerciseWithDistance(rows,all)));
const day=i=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
const typed=(count,step=.0008,from=0)=>Array.from({length:count},(_,i)=>({id:"t"+(from+i),date:day(from+i),steps:5000+i*10,distance:(5000+i*10)*step}));

test("a blank distance is worked out from his own step length, typed ones stay",()=>{
  const all=[...typed(20),{id:"b",date:day(30),steps:7000,distance:0}],before=JSON.stringify(all),out=run(all,all);
  assert.deepEqual([out[20].distance,out[20].about],[5.6,true]);
  assert.deepEqual(out.slice(0,20),all.slice(0,20));
  assert.equal(JSON.stringify(all),before,"records are never changed");
});
test("nothing is made up without enough typed days or without steps",()=>{
  const few=[...typed(9),{date:day(30),steps:7000,distance:0}];assert.deepEqual(run(few,few),few);
  const rest=[...typed(20),{date:day(30),steps:0,distance:0}];assert.deepEqual(run(rest,rest),rest);
});
test("one odd record does not bend the estimate, and it follows the recent days",()=>{
  const odd=[...typed(20),{date:day(25),steps:100,distance:9},{date:day(26),steps:9000,distance:11},{date:day(30),steps:10000,distance:0}];
  assert.equal(run(odd,odd).at(-1).distance,8);
  const moved=[...typed(40,.0008),...typed(30,.0007,40),{date:day(80),steps:10000,distance:0},{date:day(35),steps:10000,distance:0}];
  assert.deepEqual(run(moved,moved).slice(-2).map(r=>r.distance),[7,8]);
});
test("the walking trip says which part is worked out",()=>{
  const all=[...typed(20),{date:day(30),steps:7000,distance:0}],html=c.stepJourneyMarkup(c.stepJourney(c.exerciseWithDistance(all,all)));
  assert.match(html,/약 [\d.]+km<\/h4>/);assert.match(html,/안 적은 1일은 걸음 수로 계산/);
  const own=c.stepJourneyMarkup(c.stepJourney(typed(20)));assert.match(own,/적은 날만 더해요/);assert.doesNotMatch(own,/약 [\d.]+km<\/h4>/);
});
