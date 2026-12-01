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
fs.readFileSync=function(file,...args){return apply(file,sync.call(this,file,...args))};
fs.readFile=function(file,...args){const done=args.pop();return callback.call(this,file,...args,(error,bytes)=>{if(error)return done(error);let projected;try{projected=apply(file,bytes)}catch(e){return done(e)}done(null,projected)})};
fs.promises.readFile=async function(file,...args){return apply(file,await promise.call(this,file,...args))};
if(['hani-helper-bubble-layer.test.mjs','hani-release-306.test.mjs'].includes(path.basename(process.argv[1]||''))){
 const readdir=fs.readdirSync;
 fs.readdirSync=function(file,...args){return directory(file,readdir.call(this,file,...args))};
}
reviewed.installHistoricalInputs();
require('node:module').syncBuiltinESMExports();
}
