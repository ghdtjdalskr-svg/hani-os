import test from 'node:test';
import qaSupport from './qa-1st-test-support.cjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const main = read('hani-main.js');
function fn(name) {
  const start = main.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name);
  let source = '';
  for (const line of main.slice(start).split(/(?<=\n)/)) {
    source += line;
    try {
      new vm.Script(source);
      return source;
    } catch {}
  }
  throw Error(name + ' boundary');
}

const intake = vm.createContext({
  Date,
  Intl,
  structuredClone,
  today: () => '2026-10-12',
  normalizeDateFlexDate: x => x,
  uid: () => 'fixture',
  window: {},
  document: { getElementById: () => null },
  console
});
qaSupport.loadInputHelpers(intake);
for (const name of [
  'intakeText',
  'intakeNormText',
  'intakeDate',
  'intakeNumber',
  'intakeRating',
  'intakeKv',
  'intakePick',
  'intakeFirstContentLine',
  'intakeDayOffset',
  'intakeDateFromWeekday',
  'intakeNaturalRating',
  'intakeNaturalReview',
  'intakeNaturalAuthor',
  'intakeNaturalDate',
  'intakeNaturalMovie',
  'intakeReadingToday',
  'intakeNaturalBook',
  'intakeBuildOne',
  'intakeRequestedTargets',
  'intakeTargetAlias',
  'intakeInferTarget',
  'intakeOverlayUserInstruction',
  'intakeRowsFromVision'
]) vm.runInContext(fn(name), intake);
intake.agentObj = x => x;
intake.agentApi = async () => null;
vm.runInContext(read('hani-yuna-helpdesk.js'), intake);

const helpdesk = intake.window.HANI_YUNA_HELPDESK;
const plain = x => JSON.parse(JSON.stringify(x));

test('aiTextDraft splits mixed book sentence into parseBook draft shape', async () => {
  const sentence = '오늘 반도체 삼국지라는 책 읽었고, 권석준 작가가 쓴 책이야. 평점 3.5 한줄평은 반도체 패권 경쟁이 잘 정리돼 있다';
  let calledWith = null;
  intake.agentApi = async (action, params) => {
    calledWith = { action, params: plain(params) };
    return {
      extraction: {
        confidence: 0.92,
        warnings: [],
        structured_json: JSON.stringify([{
          target: 'book',
          data: {
            title: '반도체 삼국지',
            author: '권석준',
            status: 'read',
            rating: 3.5,
            completedDate: '2026-12-13',
            readingDate: '',
            review: '반도체 패권 경쟁이 잘 정리돼 있다'
          }
        }])
      }
    };
  };

  const draft = plain(await helpdesk.aiTextDraft(sentence, 'book'));
  const regexShape = plain(helpdesk.parse(sentence, 'book'));
  assert.deepEqual(calledWith, {
    action: 'extract_intake_text',
    params: { source_text: sentence, target_hint: 'book' }
  });
  assert.deepEqual(Object.keys(draft).sort(), Object.keys(regexShape).sort());
  assert.deepEqual(Object.keys(draft.data).sort(), Object.keys(regexShape.data).sort());
  assert.equal(draft.mode, 'draft');
  assert.equal(draft.source, 'AI_TEXT');
  assert.equal(draft.target, 'book');
  assert.deepEqual(draft.data, {
    status: 'read',
    title: '반도체 삼국지',
    author: '권석준',
    topic: '교양',
    rating: 3.5,
    completedDate: '2026-12-13',
    review: '반도체 패권 경쟁이 잘 정리돼 있다'
  });
  assert.deepEqual(draft.entities, { readingDate: '' });
  assert.deepEqual(draft.missing, []);
  assert.deepEqual(plain(helpdesk.saveData(draft)), draft.data);
});

test('aiTextDraft splits mixed movie sentence keeping season, episode, and rating', async () => {
  const sentence = '어제 넷플릭스로 흑백요리사 시즌2 3화까지 봤고 평점 4.5 재밌었어';
  intake.agentApi = async () => ({
    extraction: {
      confidence: 0.9,
      warnings: [],
      structured_json: JSON.stringify([{
        target: 'movie',
        data: {
          title: '흑백요리사',
          contentType: '시리즈',
          season: 2,
          episode: 3,
          status: 'watched',
          rating: 4.5,
          watchedDate: '2026-12-12',
          review: '재밌었어',
          platform: '넷플릭스'
        }
      }])
    }
  });

  const draft = plain(await helpdesk.aiTextDraft(sentence, 'movie'));
  const regexShape = plain(helpdesk.parse(sentence, 'movie'));
  assert.deepEqual(Object.keys(draft).sort(), Object.keys(regexShape).sort());
  assert.deepEqual(Object.keys(draft.data).sort(), Object.keys(regexShape.data).sort());
  assert.equal(draft.mode, 'draft');
  assert.equal(draft.source, 'AI_TEXT');
  assert.equal(draft.target, 'movie');
  assert.deepEqual(draft.data, {
    status: 'watched',
    contentType: '시리즈',
    origin: '',
    title: '흑백요리사',
    director: '',
    actors: '',
    rating: 4.5,
    watchedDate: '2026-12-12',
    review: '시즌 2 · 3화까지 · 재밌었어'
  });
  assert.deepEqual(draft.entities, { season: '2', episode: '3' });
  assert.deepEqual(draft.missing, []);
});

test('aiTextDraft extracts task text and due date', async () => {
  const sentence = '다음주 화요일까지 보고서 제출';
  intake.agentApi = async () => ({
    extraction: {
      confidence: 0.88,
      warnings: [],
      structured_json: JSON.stringify([{
        target: 'task',
        data: {
          text: '보고서 제출',
          due: '2026-12-15'
        }
      }])
    }
  });

  const draft = plain(await helpdesk.aiTextDraft(sentence, 'task'));
  const regexShape = plain(helpdesk.parse(sentence, 'task'));
  assert.deepEqual(Object.keys(draft).sort(), Object.keys(regexShape).sort());
  assert.deepEqual(Object.keys(draft.data).sort(), Object.keys(regexShape.data).sort());
  assert.equal(draft.mode, 'draft');
  assert.equal(draft.source, 'AI_TEXT');
  assert.equal(draft.target, 'task');
  assert.deepEqual(draft.data, {
    text: '보고서 제출',
    due: '2026-12-15',
    done: false
  });
  assert.deepEqual(draft.entities, { daypart: '' });
  assert.deepEqual(draft.missing, []);
});

test('aiTextDraft returns null when AI call throws', async () => {
  intake.agentApi = async () => {
    throw new Error('edge function error');
  };
  const draft = await helpdesk.aiTextDraft('다음주 화요일까지 보고서 제출', 'task');
  assert.equal(draft, null);
});

test('aiTextDraft returns null when AI returns the whole sentence as title', async () => {
  const sentence = '오늘 반도체 삼국지라는 책 읽었고, 권석준 작가가 쓴 책이야';
  intake.agentApi = async () => ({
    extraction: {
      confidence: 0.9,
      warnings: [],
      structured_json: JSON.stringify([{
        target: 'book',
        data: {
          title: sentence,
          author: '',
          status: 'read',
          rating: null,
          completedDate: '2026-12-13',
          readingDate: '',
          review: ''
        }
      }])
    }
  });
  const draft = await helpdesk.aiTextDraft(sentence, 'book');
  assert.equal(draft, null);
});

test('aiTextDraft returns null when confidence is below 0.6', async () => {
  intake.agentApi = async () => ({
    extraction: {
      confidence: 0.3,
      warnings: [],
      structured_json: JSON.stringify([{
        target: 'book',
        data: {
          title: '반도체 삼국지',
          author: '권석준',
          status: 'read',
          rating: 3.5,
          completedDate: '2026-12-13',
          readingDate: '',
          review: ''
        }
      }])
    }
  });
  const draft = await helpdesk.aiTextDraft('오늘 반도체 삼국지라는 책 읽었어', 'book');
  assert.equal(draft, null);
});

test('aiTextDraft normalizes reading book status, clamps rating, and rejects >60 char titles', async () => {
  intake.agentApi = async () => ({
    extraction: {
      confidence: 0.85,
      warnings: [],
      structured_json: JSON.stringify([{
        target: 'book',
        data: {
          title: '반도체 삼국지',
          author: '권석준',
          status: 'reading',
          rating: 6,
          completedDate: '2026-12-13',
          readingDate: '2026-12-10',
          review: ''
        }
      }])
    }
  });
  const readingDraft = plain(await helpdesk.aiTextDraft('반도체 삼국지 읽는 중', 'book'));
  assert.equal(readingDraft.data.status, 'wish');
  assert.equal(readingDraft.data.completedDate, '');
  assert.equal(readingDraft.data.rating, 5);
  assert.equal(readingDraft.data.review, '읽는 중');
  assert.deepEqual(readingDraft.entities, { readingDate: '2026-12-10' });
  assert.deepEqual(readingDraft.missing, []);

  intake.agentApi = async () => ({
    extraction: {
      confidence: 0.9,
      warnings: [],
      structured_json: JSON.stringify([{
        target: 'book',
        data: { title: '가'.repeat(61), status: 'read', completedDate: '2026-12-13' }
      }])
    }
  });
  assert.equal(await helpdesk.aiTextDraft('긴 제목 책 읽었어', 'book'), null);
});

test('aiTextDraft accepts a wishlist-shaped reply (name) as the book title', async () => {
  intake.agentApi = async () => ({ extraction: { confidence: 0.9, structured_json: JSON.stringify([{ target: 'wishlist', data: { name: '반도체 삼국지', author: '권석준', rating: 3.5, status: 'read', completedDate: '2026-10-12' } }]) } });
  const d = JSON.parse(JSON.stringify(await intake.window.HANI_YUNA_HELPDESK.aiTextDraft('오늘 반도체 삼국지라는 책 읽었고, 권석준 작가가 쓴 책이야. 평점 3.5', 'book')));
  assert.equal(d.data.title, '반도체 삼국지');
  assert.equal(d.data.rating, 3.5);
});

test('send path: a full new record sentence is not eaten as the answer to a pending question', () => {
  const src = read('hani-yuna-helpdesk.js');
  assert.match(src, /newRecord=text\.length>20&&\["book","movie","task"\]\.includes\(kindAuto\)/);
  assert.match(src, /const pendingMissing=!newRecord&&/);
  assert.match(src, /const pendingEdit=!newRecord&&/);
  assert.match(src, /if\(newRecord&&model\.draft\?\.mode==="draft"\)\{model\.draft=null;model\.editing=false\}processText/);
});

test('fallback tells the owner why AI splitting was skipped', async () => {
  intake.agentApi = async () => ({ extraction: { confidence: 0.2, structured_json: '[]' } });
  assert.equal(await intake.window.HANI_YUNA_HELPDESK.aiTextDraft('반도체 삼국지 다 읽었어 평점 4', 'book'), null);
  assert.match(read('hani-yuna-helpdesk.js'), /AI 문장 나누기가 이번엔 안 돼서 기본 방식으로 읽었어요/);
});