// Test-only boundary. Actual refs and verified Git objects stay accessible.
const repository=require('./hani-test-repository-evidence.cjs'),span=require('./hani-release-span-source.cjs'),path=require('node:path');
const actualReadOnly=repository.readOnly,actualReference=repository.reference,{layer,hash,root,readRawFileSync:read}=span;
// True only for commits whose first-parent history contains the fixture's newest release.
function acceptsRemote(ref,commit=repository.commit){
 const seen=new Set();
 for(let at=ref;/^[a-f0-9]{40}$/.test(at||'')&&!/^0{40}$/.test(at)&&!seen.has(at);at=commit(at).parents[0]){if(at===layer.release)return true;seen.add(at)}
 return false;
}
function selectBase(base,reader=read,remote=actualReference('origin/main')){
 if(!acceptsRemote(base)||!acceptsRemote(remote))return base;
 for(const [file,row]of Object.entries(layer.files))if(hash(reader(path.join(root,file)))!==row.afterSha256)return base;
 for(const file of Object.keys(layer.removed||{}))if(span.removedBytes(file)===null)return base;
 const helper=reader(path.join(root,layer.helper.file)),before=span.projectHelper(helper,reader);
 return before!==helper&&hash(before)===layer.helper.beforeSha256?layer.base:base;
}
function authorized(){const base=actualReadOnly(['merge-base','HEAD','origin/main']).trim();return acceptsRemote(base)&&selectBase(base)===layer.base}
function readOnly(args){
 args=Array.from(args);const value=actualReadOnly(args),query=args.join(' ');
 if(query==='merge-base HEAD origin/main')return selectBase(value.trim());
 return query==='rev-parse origin/main'&&authorized()?layer.base:value;
}
function reference(name){return name==='origin/main'&&authorized()?layer.base:actualReference(name)}
function installHistoricalInputs(){repository.readOnly=readOnly;repository.reference=reference}
module.exports={actualReadOnly,actualReference,readOnly,reference,selectBase,installHistoricalInputs,acceptsRemote};
