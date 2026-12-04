// Lounge render memo: one render pass reuses the visible comment list + postId index; nothing is cached outside render().
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const board = fs.readFileSync(new URL('../hani-board.js', import.meta.url), 'utf8');

function memoContext() {
  const start = board.indexOf('  const visibleCommentRows=');
  const end = board.indexOf('\n', board.indexOf('  const commentsOf='));
  assert.ok(start > 0 && end > start, 'memo block present');
  let projections = 0;
  const c = {
    state: { boardPosts: [], boardComments: [] },
    queenCommentProjection: row => { projections++; return row.hide ? null : row; }
  };
  vm.createContext(c);
  vm.runInContext('const posts=()=>state.boardPosts||[],comments=()=>state.boardComments||[];\n' + board.slice(start, end) +
    '\nglobalThis.enter=()=>{commentMemoDepth++};globalThis.leave=()=>{if(!--commentMemoDepth)commentMemo=null};globalThis.api={visibleComments,commentsOf,visibleCommentRows};', c);
  return { c, get projections() { return projections; }, reset() { projections = 0; } };
}

function sample(seed = 7, posts = 12, comments = 90) {
  let s = seed; const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648) % n;
  const P = Array.from({ length: posts }, (_, i) => ({ id: 'p' + i }));
  const C = Array.from({ length: comments }, (_, i) => ({ id: 'c' + i, postId: 'p' + rnd(posts + 2), authorId: 'a' + rnd(5),
    pending: rnd(13) === 0, draft: rnd(17) === 0, disposition: rnd(19) === 0 ? 'hidden' : undefined, hide: rnd(23) === 0 }));
  return { P, C };
}

test('render() is the only entry that opens the memo, closes it in finally, and per-post filters use commentsOf', () => {
  assert.equal((board.match(/\n  function render\(\)\{/g) || []).length, 1);
  assert.match(board, /function render\(\)\{\n    commentMemoDepth\+\+;\n    try\{return renderPass\(\)\}finally\{if\(!--commentMemoDepth\)commentMemo=null\}\n  \}\n  function renderPass\(\)\{/);
  assert.equal((board.match(/commentMemoDepth\+\+/g) || []).length, 1, 'no other place opens the memo');
  assert.doesNotMatch(board, /visibleComments\(\)\.filter\(c=>c\.postId===/);
  assert.doesNotMatch(board.slice(board.indexOf('const visibleCommentRows='), board.indexOf('\n', board.indexOf('const commentsOf='))), /localStorage|sessionStorage|save\(|setTimeout|setInterval/);
});

test('outside render nothing is cached: every call recomputes the projection', () => {
  const m = memoContext(); const { P, C } = sample();
  m.c.state.boardPosts = P; m.c.state.boardComments = C;
  m.c.api.visibleComments(); m.c.api.visibleComments();
  assert.equal(m.projections, 2 * C.filter(r => !r.pending && !r.draft && !r.disposition).length);
  m.reset(); m.c.api.commentsOf('p1');
  assert.ok(m.projections > 0, 'commentsOf outside render also recomputes');
});

test('inside one render pass the projection runs once, results equal the old per-post filter, order kept', () => {
  const m = memoContext(); const { P, C } = sample(11, 30, 400);
  m.c.state.boardPosts = P; m.c.state.boardComments = C;
  const expected = m.c.api.visibleCommentRows();
  const once = m.projections; m.reset();
  m.c.enter();
  assert.deepEqual(m.c.api.visibleComments(), expected);
  for (const p of [...P, { id: 'missing' }]) {
    // spread: the memo index arrays come from the vm realm, the reference filter from the host realm
    assert.deepEqual([...m.c.api.commentsOf(p.id)], [...expected.filter(r => r.postId === p.id)], 'same rows and order for ' + p.id);
  }
  assert.equal(m.projections, once, 'projection ran once for the whole pass');
  m.c.leave();
  m.reset(); m.c.api.visibleComments();
  assert.equal(m.projections, once, 'memo dropped after the pass');
});

test('a replaced comments or posts array inside a pass rebuilds the memo (no stale rows after a save)', () => {
  const m = memoContext(); const { P, C } = sample(3);
  m.c.state.boardPosts = P; m.c.state.boardComments = C;
  m.c.enter();
  const before = m.c.api.commentsOf('p2').length;
  m.c.state.boardComments = [...C, { id: 'new', postId: 'p2', authorId: 'a1' }];
  assert.equal(m.c.api.commentsOf('p2').length, before + 1);
  m.c.state.boardPosts = [...P];
  m.reset(); m.c.api.visibleComments();
  assert.ok(m.projections > 0, 'posts replacement rebuilds too');
  m.c.enter(); m.c.leave(); // nested pass keeps the outer memo
  m.reset(); m.c.api.visibleComments();
  assert.equal(m.projections, 0, 'nested pass did not drop the outer memo');
  m.c.leave();
});
