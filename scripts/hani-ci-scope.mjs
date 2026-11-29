import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Deliberately narrow: unknown paths and deletions retain full preflight.
const docs = new Set(['AGENTS.md', 'dev-center/one-pass-release.md']);
const isDocumentation = file => docs.has(file) || /^docs\/development-history\/[A-Za-z0-9._/-]+\.md$/.test(file);
function classify(records) {
  const docsOnly = records.length > 0 && records.every(([status, file]) =>
    ['A', 'M'].includes(status) && isDocumentation(file));
  return {
    docs_only: docsOnly,
    tooling: records.some(([, file]) => !isDocumentation(file) &&
      /^(scripts\/|dev-center\/|\.github\/workflows\/)/.test(file)),
  };
}
const isContentFile = file => typeof file === 'string' && file.startsWith('content/') && file.length > 'content/'.length && !file.split('/').includes('..');
function isContentOnly(records) {
  return records.length > 0 && records.every(([status, file]) =>
    ['A', 'M'].includes(status) && isContentFile(file));
}
if (process.argv.includes('--self-test')) {
  assert.deepEqual(classify([['M', 'AGENTS.md']]), { docs_only: true, tooling: false });
  assert.equal(classify([['D', 'AGENTS.md']]).docs_only, false);
  assert.equal(classify([['M', 'index.html']]).docs_only, false);
  assert.equal(classify([['M', 'AGENTS.md'], ['A', 'new.js']]).docs_only, false);
  assert.equal(classify([['M', 'scripts/hani-one-pass-rules.mjs']]).tooling, true);
  assert.equal(classify([['M', '.github/workflows/hani-dev-center-gate.yml']]).tooling, true);
  assert.equal(classify([['D', 'dev-center/one-pass-gate-contract.json']]).tooling, true);
  assert.equal(classify([]).docs_only, false);
  assert.equal(classify([['A', 'docs/unknown.md']]).docs_only, false);
  assert.equal(classify([['A', 'docs/development-history/INDEX.md']]).docs_only, true);
  assert.equal(classify([['D', 'docs/development-history/INDEX.md']]).docs_only, false);
  assert.equal(classify([['A', 'docs/development-history/tool.js']]).docs_only, false);
  assert.equal(classify([['A', 'docs/development-history/INDEX.md'], ['M', 'index.html']]).docs_only, false);
  console.log('scope self-test: 13/13 PASS');
  assert.equal(isContentOnly([['A', 'content/README.md']]), true);
  assert.equal(isContentOnly([['M', 'content/ilbo/001.json']]), true);
  assert.equal(isContentOnly([['D', 'content/ilbo/001.json']]), false);
  assert.equal(isContentOnly([['A', 'content/README.md'], ['M', 'index.html']]), false);
  assert.equal(isContentOnly([]), false);
  console.log('content scope self-test: 5/5 PASS');
} else {
  const [base, head] = process.argv.slice(2);
  if (![base, head].every(sha => /^[a-f0-9]{40}$/.test(sha || ''))) throw new Error('Exact base/head SHA required');
  const parts = execFileSync('git', ['diff', '--no-renames', '--name-status', '-z', base, head],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).split('\0');
  if (parts.pop() !== '' || parts.length % 2) throw new Error('Invalid diff records');
  const records = [];
  for (let i = 0; i < parts.length; i += 2) records.push([parts[i], parts[i + 1]]);
  const result = classify(records);
  result.content_only = isContentOnly(records);
  if (!process.env.GITHUB_OUTPUT) throw new Error('GITHUB_OUTPUT missing');
  appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(result).map(([key, value]) => `${key}=${value}\n`).join(''));
  console.log(JSON.stringify({ base_sha: base, candidate_sha: head, ...result }));
}
