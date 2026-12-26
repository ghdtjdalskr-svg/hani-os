// Node tests only. Every release layer wraps fs.readFileSync, so one read of a runtime file ran through all
// of them again, each time hashing the whole file. Each layer's answer is kept while the file on disk is the
// same (nanosecond modified/changed time, size, identity). Nothing is skipped: the first read through a layer
// runs that layer's checks in full, errors are never kept, and callers always get their own copy of the bytes.
const path=require('node:path'),crypto=require('node:crypto'),{fileURLToPath}=require('node:url');
const MB=1024*1024,LOADING=400*MB,RUNNING=96*MB; // bytes kept while the layers load, and afterwards; the least recently used go first
function install(fs,root){
 const stat=fs.statSync.bind(fs),kept=new Map(),inside=root.endsWith(path.sep)?root:root+path.sep;
 let held=0,active=null,layers=0,limit=LOADING;
 const size=value=>typeof value==='string'?value.length*2:value.length;
 // A layer that changes nothing returns the very object it received, so those bytes are counted once.
 const shared=new Map();
 function drop(key,row){kept.delete(key);const left=shared.get(row.value)-1;if(left)shared.set(row.value,left);else{shared.delete(row.value);held-=size(row.value)}}
 function keep(key,stamp,value){
  if(size(value)>limit/8)return;
  if(kept.has(key))drop(key,kept.get(key));
  const users=shared.get(value)||0;shared.set(value,users+1);if(!users)held+=size(value);
  kept.set(key,{stamp,value});if(Buffer.isBuffer(value)&&!digests.has(value))digests.set(value,null);
  trim();
 }
 function trim(){for(const [name,row]of kept){if(held<=limit)break;drop(name,row)}}
 // Loading reads every pinned file once per layer. The tests themselves need far less.
 setImmediate(()=>{limit=RUNNING;trim()}).unref();
 function encodingOf(options){
  if(options===undefined||options===null)return '';
  if(typeof options==='string')return options;
  const names=Object.keys(options);return names.length===0?'':names.length===1&&names[0]==='encoding'&&(options.encoding===null||typeof options.encoding==='string')?options.encoding||'':null;
 }
 function stampOf(file){try{const s=stat(file,{bigint:true});return s.isFile()?[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':'):null}catch{return null}}
 // A caller's copy remembers which kept bytes it came from, so its SHA-256 can be looked up again. The copy is
 // compared byte for byte first: changed bytes are always hashed for real.
 const origin=new WeakMap(),digests=new WeakMap(),createHash=crypto.createHash;
 const own=value=>{if(!Buffer.isBuffer(value))return value;const copy=Buffer.from(value);if(digests.has(value))origin.set(copy,value);return copy};
 function known(data){
  if(!Buffer.isBuffer(data))return null;
  const source=digests.has(data)?data:origin.get(data);if(!source||source!==data&&!source.equals(data))return null;
  let hex=digests.get(source);if(hex===null)digests.set(source,hex=createHash('sha256').update(source).digest('hex'));return hex;
 }
 crypto.createHash=function(algorithm,options){
  const h=createHash.apply(this,arguments);if(algorithm!=='sha256'||options!==undefined)return h;
  const {update,digest,copy}=h;let answer=null,first=null;
  const real=()=>{if(first){const data=first;first=answer=null;update.call(h,data)}};
  let used=false;
  h.update=function(data,encoding){if(!used&&encoding===undefined&&(answer=known(data))!==null){used=true;first=Buffer.isBuffer(data)&&origin.get(data)||data;return h}real();used=true;return update.apply(h,arguments)};
  h.digest=function(encoding){if(answer!==null&&encoding==='hex'){const hex=answer;first=answer=null;digest.call(h);return hex}real();return digest.apply(h,arguments)};
  h.copy=function(){real();return copy.apply(h,arguments)};
  return h;
 };
 function memoized(fn){
  const layer=++layers;
  return function readFileSync(file,options){
   const plain=arguments.length<=2&&(typeof file==='string'||file instanceof URL),encoding=plain?encodingOf(options):null;
   if(encoding===null)return fn.apply(this,arguments);
   let name;try{name=file instanceof URL?fileURLToPath(file):path.resolve(file)}catch{return fn.apply(this,arguments)}
   if(!name.startsWith(inside))return fn.apply(this,arguments);
   const outer=active,nested=outer!==null&&outer.name===name,stamp=nested?outer.stamp:stampOf(name);
   if(stamp===null)return fn.apply(this,arguments); // missing file or directory: the layers decide
   const key=layer+'|'+encoding+'|'+name,row=kept.get(key);
   if(row&&row.stamp===stamp){kept.delete(key);kept.set(key,row);return nested?row.value:own(row.value)}
   active={name,stamp};let value;
   try{value=fn.apply(this,arguments)}finally{active=outer}
   if((typeof value==='string'||Buffer.isBuffer(value))&&(nested||stampOf(name)===stamp)){keep(key,stamp,value);return nested?value:own(value)}
   return value;
  };
 }
 // Later layers assign fs.readFileSync as before; the accessor gives each of them its own memory.
 let installed=memoized(fs.readFileSync);
 Object.defineProperty(fs,'readFileSync',{enumerable:true,configurable:true,get:()=>installed,set:fn=>{installed=memoized(fn)}});
 return {kept:()=>kept.size,held:()=>held};
}
module.exports={install};
