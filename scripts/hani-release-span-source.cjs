// Test input only. One layer for every release after 328: a file that changed since then is read as its
// 328-era bytes, taken from verified Git objects. Only bytes listed in the fixture are replaced; anything
// else is returned unchanged, so the pin tests still see real drift. Renew: node scripts/hani-release-span-update.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{fileURLToPath}=require('node:url');
const repository=require('./hani-test-repository-evidence.cjs'),{commit,tree,object}=repository;
// Raw bytes (repository.read returns text, which breaks images). object() checks the Git identity.
function readObject(ref,file){
 let sha=commit(ref).tree;for(const name of file.split('/')){const row=tree(sha).find(r=>r.name===name);assert.ok(row,'file unavailable '+file);sha=row.sha;}
 const blob=object(sha);assert.equal(blob.type,3);return blob.data;
}
const readRawFileSync=fs.readFileSync.bind(fs),root=path.resolve(__dirname,'..'),hash=s=>createHash('sha256').update(s).digest('hex');
const fixtureFile='scripts/fixtures/release-span-layer.json',layer=JSON.parse(readRawFileSync(path.join(root,fixtureFile)));
assert.equal(layer.schema,1);assert.equal(layer.layer,'release-span');
const outerFiles=['source.cjs','preload.cjs','reviewed-input.cjs','update.cjs'].map(x=>'scripts/hani-release-span-'+x).concat('scripts/hani-release-span.test.mjs',fixtureFile);
function restore(source,file){
 const row=Object.hasOwn(layer.files,file)?layer.files[file]:null;assert.ok(row,'known release-span file');
 assert.equal(hash(source),row.afterSha256,'exact release-span input '+file);
 let before;
 if(file===layer.bootstrap.file){
  const text=source.toString('utf8');assert.ok(text.startsWith(layer.bootstrap.line),'release-span bootstrap line');
  before=Buffer.from(text.slice(layer.bootstrap.line.length));
 }else before=readObject(layer.pins,file);
 assert.equal(hash(before),row.beforeSha256,'exact release-span output '+file);
 return Buffer.isBuffer(source)?Buffer.from(before):before.toString('utf8');
}
function project(source,file){return Object.hasOwn(layer.files,file)&&hash(source)===layer.files[file].afterSha256?restore(source,file):source;}
// Only a listed deletion that is really gone from the disk reads its exact 328-era bytes; anything else stays missing.
function removedBytes(file){
 if(file===null||!Object.hasOwn(layer.removed||{},file)||fs.existsSync(path.join(root,file)))return null;
 const bytes=readObject(layer.pins,file);assert.equal(hash(bytes),layer.removed[file],'exact removed file '+file);return bytes;
}
function outerBlock(read=readRawFileSync){
 return ' // release-span outer boundaries\n'+outerFiles.map(file=>" ['"+file+"','"+hash(read(path.join(root,file)))+"'],\n").join('')+' // release-span outer boundaries end\n';
}
function projectHelper(source,read=readRawFileSync){
 const buffer=Buffer.isBuffer(source),text=buffer?source.toString('utf8'):source,block=outerBlock(read);
 if(!text.includes(block))return source;
 const before=text.replace(block,'');
 if(hash(before)!==layer.helper.beforeSha256)return source;
 return buffer?Buffer.from(before):before;
}
function relative(file){return typeof file==='string'||file instanceof URL?path.relative(root,file instanceof URL?fileURLToPath(file):path.resolve(file)).replaceAll('\\','/'):null;}
// Only listed additions with their exact bytes are hidden from the two old directory listings.
function directory(file,entries,read=readRawFileSync){
 const dir=relative(file);
 if(!['scripts','scripts/fixtures'].includes(dir))return entries;
 const helper=read(path.join(root,layer.helper.file));
 if(projectHelper(helper)===helper)return entries;
 const kept=entries.filter(entry=>{
  const owner=dir+'/'+(typeof entry==='string'?entry:entry.name);
  if(outerFiles.includes(owner))return false;
  return !Object.hasOwn(layer.added,owner)||hash(read(path.join(root,owner)))!==layer.added[owner];
 });
 if(kept.some(entry=>typeof entry!=='string'))return kept;
 const back=Object.keys(layer.removed||{}).filter(f=>path.posix.dirname(f)===dir&&removedBytes(f)!==null).map(f=>path.posix.basename(f)).filter(n=>!kept.includes(n));
 return back.length?[...kept,...back].sort():kept;
}
module.exports={removedBytes,readObject,layer,hash,restore,project,readRawFileSync,outerFiles,outerBlock,projectHelper,directory,relative,root};
