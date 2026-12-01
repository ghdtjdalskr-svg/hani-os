// Renews the one release-span layer in place, for the files that are committed in HEAD.
// Run in a clean tree: node scripts/hani-release-span-update.cjs   (writes the fixture, the helper block and the bootstrap line)
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const git=require('./hani-test-repository-evidence.cjs'),root=path.resolve(__dirname,'..'),hash=b=>createHash('sha256').update(b).digest('hex');
const at=f=>path.join(root,f),disk=f=>fs.readFileSync(at(f)),P='scripts/',fixtureFile=P+'fixtures/release-span-layer.json',helperFile=P+'hani-menu-badges-historical-input.cjs';
const old=JSON.parse(disk(P+'fixtures/release-328-layer.json')),pins=old.head,base=old.release;
const outer=['source.cjs','preload.cjs','reviewed-input.cjs','update.cjs'].map(x=>P+'hani-release-span-'+x).concat(P+'hani-release-span.test.mjs',fixtureFile);
// Files the owner asked to delete. Any other missing file still stops the update.
const approvedRemovals=['scripts/hani-asset-update-browser-smoke.js'];
const boot={file:P+'hani-release-328-source.cjs',line:"require('./hani-release-span-preload.cjs'); // Later releases are read as their 328-era bytes first.\n"};
const merge=git.history('origin/main').find(c=>/^Merge pull request #\d+ from \S+\/hani\/release-\d+$/.test(c.subject));
if(!merge)throw Error('no release merge on origin/main');
function files(ref){
 const out=new Map();(function walk(sha,prefix){for(const r of git.tree(sha)){const name=prefix+r.name;/^0?40000$/.test(r.mode)?walk(r.sha,name+'/'):out.set(name,r.sha)}})(git.commit(ref).tree,'');return out;
}
const blob=sha=>{const o=git.object(sha);if(o.type!==3)throw Error('not a file '+sha);return o.data};
const before=files(pins),now=files(git.reference('HEAD')),skip=f=>/^(docs|artifacts|qa-evidence|content|output)\//.test(f)||outer.includes(f)||f===helperFile||f===boot.file;
const layer={schema:1,layer:'release-span',pins,base,release:merge.sha,files:{},added:{},removed:{}};
for(const [f,sha]of [...now].sort(([a],[b])=>a<b?-1:1)){
 if(skip(f)||before.get(f)===sha)continue;
 const bytes=blob(sha);
 if(hash(disk(f))!==hash(bytes))throw Error('commit or restore this file first: '+f);
 if((old.owners[f]??old.files[f]?.afterSha256)===hash(bytes))continue; // already what release-328 expects
 if(before.has(f))layer.files[f]={afterSha256:hash(bytes),beforeSha256:hash(blob(before.get(f)))};
 else if(/^scripts\/(fixtures\/)?[^/]+$/.test(f)&&!/release-328/.test(f))layer.added[f]=hash(bytes);
}
for(const f of before.keys())if(!now.has(f)&&!skip(f)){
 if(!approvedRemovals.includes(f)||fs.existsSync(at(f)))throw Error('a pinned file was removed, decide by hand: '+f);
 layer.removed[f]=hash(blob(before.get(f)));
}
let source=disk(boot.file).toString('utf8');if(source.startsWith(boot.line))source=source.slice(boot.line.length);
layer.bootstrap=boot;layer.files[boot.file]={afterSha256:hash(boot.line+source),beforeSha256:hash(source)};
const start=' // release-span outer boundaries\n',end=' // release-span outer boundaries end\n',anchor=' // tooling328 outer boundaries\n';
let helper=disk(helperFile).toString('utf8');const i=helper.indexOf(start);if(i>=0)helper=helper.slice(0,i)+helper.slice(helper.indexOf(end)+end.length);
if(helper.split(anchor).length!==2)throw Error('helper anchor');
layer.helper={file:helperFile,beforeSha256:hash(helper)};
fs.writeFileSync(at(fixtureFile),JSON.stringify(layer,null,1)+'\n');
fs.writeFileSync(at(boot.file),boot.line+source);
const block=start+outer.map(f=>" ['"+f+"','"+hash(disk(f))+"'],\n").join('')+end;
fs.writeFileSync(at(helperFile),helper.replace(anchor,()=>block+anchor));
console.log('release',merge.sha.slice(0,7),merge.subject,'| changed',Object.keys(layer.files).length,'| added',Object.keys(layer.added).length);
