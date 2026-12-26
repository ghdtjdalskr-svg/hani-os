// The read memo may only save time: every answer must equal what the layers would say without it.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),fs=require('node:fs'),crypto=require('node:crypto');
const plainHash=crypto.createHash,sha=b=>plainHash('sha256').update(b).digest('hex');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'hani-memo-')),at=n=>path.join(root,n),plainRead=fs.readFileSync;
test.after(()=>fs.rmSync(root,{recursive:true,force:true}));
fs.writeFileSync(at('a.txt'),'one 하니');fs.writeFileSync(at('b.txt'),'other');
require('./hani-test-read-memo.cjs').install(fs,root);
let calls=0;const below=fs.readFileSync;
fs.readFileSync=function(file,...args){calls++;if(String(file).endsWith('bad.txt'))throw Error('layer refused');const bytes=below.call(this,file,...args);return String(file).endsWith('a.txt')?(Buffer.isBuffer(bytes)?Buffer.from('L:'+bytes):'L:'+bytes):bytes};

test('an unchanged file runs a layer once per way of reading and gives the same answer',()=>{
 calls=0;for(let i=0;i<3;i++){assert.equal(fs.readFileSync(at('a.txt'),'utf8'),'L:one 하니');assert.deepEqual(fs.readFileSync(at('a.txt')),Buffer.from('L:one 하니'));assert.deepEqual(fs.readFileSync(at('b.txt')),Buffer.from('other'))}
 assert.equal(calls,3);
});
test('a changed, replaced, deleted or restored file is always read again',()=>{
 fs.readFileSync(at('a.txt'));fs.writeFileSync(at('a.txt'),'two 하니');assert.equal(fs.readFileSync(at('a.txt'),'utf8'),'L:two 하니','same size');
 const {atime,mtime}=fs.statSync(at('a.txt'));fs.writeFileSync(at('a.txt'),'six 하니');fs.utimesSync(at('a.txt'),atime,mtime);assert.equal(fs.readFileSync(at('a.txt'),'utf8'),'L:six 하니','modified time put back');
 fs.writeFileSync(at('new'),'ten 하니');fs.renameSync(at('new'),at('a.txt'));assert.equal(fs.readFileSync(at('a.txt'),'utf8'),'L:ten 하니','replaced');
 fs.rmSync(at('a.txt'));assert.throws(()=>fs.readFileSync(at('a.txt')),{code:'ENOENT'});fs.writeFileSync(at('a.txt'),'one 하니');assert.equal(fs.readFileSync(at('a.txt'),'utf8'),'L:one 하니');
});
test('errors are never kept and a caller cannot change what others get',()=>{
 calls=0;fs.writeFileSync(at('bad.txt'),'x');for(let i=0;i<2;i++)assert.throws(()=>fs.readFileSync(at('bad.txt')),/layer refused/);assert.equal(calls,2);
 const mine=fs.readFileSync(at('b.txt'));mine[0]=0;assert.equal(fs.readFileSync(at('b.txt')).toString(),'other');
});
test('a looked-up hash equals the real one, also after the bytes were changed',()=>{
 const {createHash}=crypto;assert.notEqual(createHash,plainHash);
 for(const name of ['a.txt','b.txt']){
  const bytes=fs.readFileSync(at(name)),want=sha(bytes);for(let i=0;i<2;i++)assert.equal(createHash('sha256').update(bytes).digest('hex'),want);
  assert.equal(createHash('sha256').update(bytes).update('more').digest('hex'),sha(Buffer.concat([bytes,Buffer.from('more')])));
  assert.equal(createHash('sha256').update('more').update(bytes).digest('hex'),sha(Buffer.concat([Buffer.from('more'),bytes])));
  assert.equal(createHash('sha256').update(bytes).digest('base64'),plainHash('sha256').update(bytes).digest('base64'));
  assert.deepEqual(createHash('sha256').update(bytes).digest(),plainHash('sha256').update(bytes).digest());
  assert.equal(createHash('sha1').update(bytes).digest('hex'),plainHash('sha1').update(bytes).digest('hex'));
  assert.equal(createHash('sha256').update(bytes).copy().digest('hex'),want);
  const once=createHash('sha256').update(bytes);once.digest('hex');assert.throws(()=>once.digest('hex'));assert.throws(()=>once.update('x'));
  bytes[0]^=1;assert.equal(createHash('sha256').update(bytes).digest('hex'),sha(bytes));assert.notEqual(sha(bytes),want);
 }
});
test('files outside the project and other options go straight through',()=>{
 calls=0;const outside=path.join(os.tmpdir(),path.basename(root)+'-outside.txt');fs.writeFileSync(outside,'x');
 try{for(let i=0;i<2;i++)fs.readFileSync(outside);assert.equal(calls,2);const fd=fs.openSync(at('b.txt'),'r');assert.equal(fs.readFileSync(fd,'utf8'),'other');fs.closeSync(fd);
  for(let i=0;i<2;i++)assert.equal(fs.readFileSync(at('b.txt'),{encoding:'utf8',flag:'r'}),'other');assert.equal(calls,5)}finally{fs.rmSync(outside)}
 assert.throws(()=>fs.readFileSync(root));assert.equal(plainRead(at('b.txt'),'utf8'),'other');
});
