import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),span=require('./hani-release-span-source.cjs'),reviewed=require('./hani-release-span-reviewed-input.cjs');
const {layer,hash,root,project,restore}=span,raw=f=>span.readRawFileSync(path.join(root,f));
const old=JSON.parse(raw('scripts/fixtures/release-328-layer.json')),moved=Object.keys(layer.files).filter(f=>hash(raw(f))!==layer.files[f].afterSha256);
// After the next release the layer is simply out of date. Say so instead of hiding it.
const current=moved.length?{skip:'renew with hani-release-span-update.cjs: '+moved.slice(0,3).join(', ')}:{};

test('the layer starts exactly where release-328 ends',()=>{
 assert.equal(layer.pins,old.head);assert.equal(layer.base,old.release);
 for(const [f,row]of Object.entries(layer.files)){
  const pin=old.owners[f]??old.files[f]?.afterSha256;
  if(pin)assert.equal(row.beforeSha256,pin,f);
 }
});
test('every changed file returns its exact 328-era bytes, as a buffer and as text',current,()=>{
 for(const [f,row]of Object.entries(layer.files)){
  const now=raw(f);assert.equal(hash(project(now,f)),row.beforeSha256,f);
  if(/\.(js|cjs|mjs|css|html|json|toml|yml)$/.test(f))assert.equal(hash(project(now.toString('utf8'),f)),row.beforeSha256,f);
 }
});
test('every 328 pin holds again once the layer is applied',current,()=>{
 for(const [f,pin]of [...Object.entries(old.owners),...Object.entries(old.files).map(([f,row])=>[f,row.afterSha256])])assert.equal(hash(span.removedBytes(f)??project(raw(f),f)),pin,f);
});
test('unknown bytes and unknown files are never replaced',()=>{
 for(const f of ['index.html','hani-main.js']){
  const changed=Buffer.concat([raw(f),Buffer.from(' ')]);
  assert.equal(project(changed,f),changed);assert.throws(()=>restore(changed,f),/exact release-span input/);
 }
 assert.equal(project('x','toString'),'x');assert.throws(()=>restore('x','toString'),/known release-span file/);
});
test('old tests read 328-era files, and a test that asks for current files reads the disk',current,()=>{
 const read=flag=>spawnSync(process.execPath,['-e',flag+"require('./scripts/hani-release-span-preload.cjs');process.stdout.write(require('crypto').createHash('sha256').update(require('fs').readFileSync('index.html')).digest('hex'))"],{cwd:root,encoding:'utf8',timeout:60000}).stdout;
 assert.equal(read(''),layer.files['index.html'].beforeSha256);
 assert.equal(read('globalThis.HANI_TEST_CURRENT_FILES=true;'),layer.files['index.html'].afterSha256);
 const users=fs.readdirSync(path.join(root,'scripts')).filter(f=>/\.test\.mjs$/.test(f)&&/^import '\.\/hani-test-current-files\.mjs';/m.test(raw('scripts/'+f).toString()));
 assert.deepEqual(users,['hani-life-badges.test.mjs','hani-npc-5f.test.mjs','hani-office-daily-poll.test.mjs','hani-office-desk-gift.test.mjs','hani-office-mascot-mood.test.mjs','hani-office-photobooth.test.mjs','hani-office-treasure-hunt.test.mjs','hani-office-vip-whisper.test.mjs','hani-office-walk-nowline.test.mjs','hani-office-weekly-card.test.mjs','hani-office-winter-props.test.mjs','hani-queen-11-props-sheet.test.mjs'],'only tests of newer features may opt out; review every addition');
});
test('an image read as text also gives its 328-era bytes, through all three read calls',current,()=>{
 const f=Object.keys(layer.files).find(x=>x.endsWith('.webp'));assert.ok(f);
 const want=hash(Buffer.from(span.readObject(layer.pins,f).toString('utf8')));
 const code="require('./scripts/hani-release-span-preload.cjs');const fs=require('fs'),h=s=>require('crypto').createHash('sha256').update(s).digest('hex'),f="+JSON.stringify(f)+";"+
  "fs.readFile(f,{encoding:'utf8'},async(e,c)=>{console.log([h(fs.readFileSync(f,'utf8')),h(c),h(await fs.promises.readFile(f,'utf8')),h(fs.readFileSync(f)),typeof fs.readFileSync('AGENTS.md','utf8')].join())})";
 const out=spawnSync(process.execPath,['-e',code],{cwd:root,encoding:'utf8',timeout:60000});
 assert.deepEqual(out.stdout.trim().split(','),[want,want,want,layer.files[f].beforeSha256,'string'],out.stderr.slice(0,300));
});
test('the helper block pins every layer file, and any change to one is refused',()=>{
 const helper=raw(layer.helper.file);assert.notEqual(span.projectHelper(helper),helper);assert.equal(hash(span.projectHelper(helper)),layer.helper.beforeSha256);
 for(const f of span.outerFiles){
  const drift=file=>path.resolve(file)===path.join(root,f)?Buffer.concat([span.readRawFileSync(file),Buffer.from('\n')]):span.readRawFileSync(file);
  assert.equal(span.projectHelper(helper,drift),helper,f);
 }
});
test('only listed additions with their exact bytes leave the old directory listings',()=>{
 const dir=path.join(root,'scripts'),names=fs.readdirSync(dir),seen=span.directory(dir,names),f=Object.keys(layer.added).find(x=>/^scripts\/[^/]+$/.test(x)&&hash(raw(x))===layer.added[x]);
 assert.ok(f);assert.ok(!seen.includes(path.basename(f)));assert.ok(seen.includes('hani-test-repository-evidence.cjs'));
 const read=file=>path.resolve(file)===path.join(root,f)?Buffer.from('changed'):span.readRawFileSync(file);
 assert.ok(span.directory(dir,[path.basename(f),'new-unknown.test.mjs'],read).length===2);
 assert.equal(span.directory(root,names),names);
});
test('only a file the owner asked to delete still reads its 328-era bytes; any other missing file is an error',()=>{
 const list=Object.keys(layer.removed||{});assert.deepEqual(list,['scripts/hani-asset-update-browser-smoke.js'],'review every deletion');
 for(const f of list){assert.equal(fs.existsSync(path.join(root,f)),false);assert.equal(hash(span.removedBytes(f)),old.owners[f]??old.files[f]?.afterSha256,f)}
 for(const f of ['index.html','scripts/no-such-file.js','toString',null])assert.equal(span.removedBytes(f),null);
 const f=list[0],code="require('./scripts/hani-release-span-preload.cjs');const fs=require('fs'),h=s=>require('crypto').createHash('sha256').update(s).digest('hex'),f="+JSON.stringify(f)+";let miss='';try{fs.readFileSync('scripts/no-such-file.js')}catch(e){miss=e.code}try{fs.statSync('scripts/no-such-file.js');miss='found'}catch(e){miss+=e.code}if(!fs.statSync(f).isFile())miss='no stat';fs.readFile(f,async(e,c)=>{let m2='';try{await fs.promises.readFile('scripts/no-such-file.js')}catch(x){m2=x.code}console.log([h(fs.readFileSync(f)),h(c),h(await fs.promises.readFile(f)),typeof fs.readFileSync(f,'utf8'),miss,m2].join())})";
 const out=spawnSync(process.execPath,['-e',code],{cwd:root,encoding:'utf8',timeout:60000});
 assert.deepEqual(out.stdout.trim().split(','),[layer.removed[f],layer.removed[f],layer.removed[f],'string','ENOENTENOENT','ENOENT'],out.stderr.slice(0,300));
});
test('the 328 base is used only for the exact files and real release history',current,()=>{
 const good=layer.release;
 assert.equal(reviewed.selectBase(good,undefined,good),layer.base);
 assert.equal(reviewed.selectBase(layer.base,undefined,good),layer.base);
 const drift=file=>path.basename(file)==='index.html'?Buffer.from('changed'):span.readRawFileSync(file);
 assert.equal(reviewed.selectBase(good,drift,good),good);
 for(const bad of ['',null,'0'.repeat(40),layer.pins,layer.base])assert.equal(reviewed.acceptsRemote(bad),false,String(bad));
 const loop='a'.repeat(40);assert.equal(reviewed.acceptsRemote(loop,()=>({parents:[loop]})),false);
});
