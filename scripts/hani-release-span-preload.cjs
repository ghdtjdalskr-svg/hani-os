// Node tests only: releases after 328 -> release-328 -> the older layers.
// A test that imports hani-test-current-files.mjs first reads the files as they are on disk.
if(!globalThis.HANI_TEST_CURRENT_FILES){
const fs=require('node:fs'),path=require('node:path');
const {project,projectHelper,directory,relative,layer}=require('./hani-release-span-source.cjs');
const reviewed=require('./hani-release-span-reviewed-input.cjs');
const sync=fs.readFileSync,callback=fs.readFile,promise=fs.promises.readFile;
function apply(file,bytes){
 const name=relative(file);
 return name===null?bytes:name===layer.helper.file?projectHelper(bytes):project(bytes,name);
}
// Compare raw bytes first and decode afterwards: an image read as text no longer matches its hash.
function plan(file,options){
 const name=relative(file),encoding=typeof options==='string'?options:options?.encoding;
 if(name===null||!encoding||encoding==='buffer'||!Object.hasOwn(layer.files,name))return {options,decode:x=>x};
 return {options:typeof options==='string'?undefined:{...options,encoding:null},decode:x=>x.toString(encoding)};
}
fs.readFileSync=function(file,options){const p=plan(file,options);return p.decode(apply(file,sync.call(this,file,p.options)))};
fs.readFile=function(file,...args){const done=args.pop(),p=plan(file,args[0]);return callback.call(this,file,p.options,(error,bytes)=>{if(error)return done(error);let projected;try{projected=p.decode(apply(file,bytes))}catch(e){return done(e)}done(null,projected)})};
fs.promises.readFile=async function(file,options){const p=plan(file,options);return p.decode(apply(file,await promise.call(this,file,p.options)))};
if(['hani-helper-bubble-layer.test.mjs','hani-release-306.test.mjs'].includes(path.basename(process.argv[1]||''))){
 const readdir=fs.readdirSync;
 fs.readdirSync=function(file,...args){return directory(file,readdir.call(this,file,...args))};
}
reviewed.installHistoricalInputs();
require('node:module').syncBuiltinESMExports();
}
