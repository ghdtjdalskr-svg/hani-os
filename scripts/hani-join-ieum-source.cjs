require('./hani-audit-1-preload.cjs'); // First raw owner read must already expose exact main299.
// Explicit test-only inverse. Runtime and the old preservation oracles stay intact.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const frozen='0498b1b8c2afb7ba0f5cd1e92f5185ae277092755ebb4a74132a1f0b101f315f';
let bytes=fs.readFileSync(path.join(__dirname,'fixtures/join-ieum-delta.json'));
// 보관본은 예시 값으로 맞춘 자리가 있어요. 기록 속 원본과 그 자리만 다른지 확인한 뒤 원본을 써요.
if(hash(bytes)!==frozen){
 const original=require('./hani-test-repository-evidence.cjs').read('a607de48c6731e49189d09decf34fea6960e43d5','scripts/fixtures/join-ieum-delta.json');
 assert.equal(bytes.toString('utf8'),require('./hani-personal-mask.cjs').maskPersonal(original.toString('utf8')),'only masked places differ');
 bytes=original;
}
assert.equal(hash(bytes),frozen,'frozen Ieum delta');
const delta=JSON.parse(bytes);
function restore(source,file){
 const row=delta.files.find(r=>r.file===file);assert.ok(row,'known Ieum owner');
 assert.equal(hash(source),row.afterSha256,'exact Ieum input '+file);
 const buffer=Buffer.isBuffer(source);let text=buffer?source.toString('utf8'):source;
 for(const edit of row.edits.toReversed()){
  assert.equal(text.split(edit.after).length,2,'one exact Ieum fragment '+file);
  text=text.replace(edit.after,edit.before);
 }
 assert.equal(hash(text),row.beforeSha256,'exact pre-Ieum bytes '+file);
 return buffer?Buffer.from(text):text;
}
// Deployed 290 versions/history wrap the frozen feature delta. Keep restore
// strict: callers testing the feature must explicitly peel that version first.
function project(source,file){
 source=require('./hani-release-version-layers.cjs').projectPreRelease290Source(source,file);
 const row=delta.files.find(r=>r.file===file);
 return row&&hash(source)===row.afterSha256?restore(source,file):source;
}
module.exports={delta,hash,restore,project};
