'use strict';
// 공개 보관본에서 가린 두 자리(파일 주소 속 컴퓨터 이름, 기본 계좌 번호)만 똑같이 가려요. 나머지 글자는 그대로 비교해요.
const mask = text => text
  .replace(/(C:\/Users\/)[가-힣]+(?=\/)/g, '$1홍길동')
  .replace(/const seedAccounts=\[[\s\S]*?\];/, list => list.replace(/number:"[^"]*"/g, v => v.replace(/\d/g, '0')));
module.exports = {maskPersonal: value => Buffer.isBuffer(value) ? Buffer.from(mask(value.toString('utf8'))) : mask(value)};
