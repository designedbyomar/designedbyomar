/**
 * The matcher is the main risk in a static answer set: a wrong match is worse
 * than no match, because it answers confidently off-topic. These tests pin the
 * behaviour that matters — distinctive terms win, vague questions are refused.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex, matchQuestion, nearestTopic, normalizeExact, tokenize } from '../src/ask.mjs';

const doc = JSON.parse(readFileSync(new URL('../src/content/ask-answers.json', import.meta.url), 'utf8'));
const index = buildIndex(doc.answers);

test('stopwords and punctuation are stripped', () => {
  assert.deepEqual(tokenize('What is Omar’s PCI experience?'), ['pci', 'experience']);
});

test('an exact alias returns its answer outright', () => {
  const hit = matchQuestion('plastiq connect', index);
  assert.equal(hit?.answer.id, 'cs-connect-api');
  assert.equal(hit.exact, true);
});

test('exact matching ignores casing, punctuation, Unicode apostrophes and repeated whitespace', () => {
  for (const query of [
    'Can Omar ship fast?',
    'CAN OMAR SHIP FAST?!',
    '  can   omar   ship   fast  ',
  ]) {
    const hit = matchQuestion(query, index);
    assert.equal(hit?.answer.id, 'prioritization-under-constraints', query);
    assert.equal(hit?.exact, true, query);
  }
  assert.equal(normalizeExact("What’s Omar’s process?"), normalizeExact("What's Omar's process!"));
});

test('formal management intent always resolves to the verified one-report answer', () => {
  for (const query of [
    'Has Omar formally managed 20 direct reports?',
    'Did Omar formally manage a design team?',
    'How many direct reports has Omar managed?',
    'How many designers has Omar managed?',
    'Did Omar participate in hiring?',
  ]) {
    const hit = matchQuestion(query, index);
    assert.equal(hit?.answer.id, 'formal-people-management', query);
    assert.ok(hit.exact || hit.guarded, query);
  }

  const influence = matchQuestion('Can he lead without direct reports?', index);
  assert.equal(influence?.answer.id, 'influence-without-authority');
  assert.equal(influence?.exact, true, 'the specific reviewed alias wins before the guard');

  for (const query of [
    'How can Omar lead without direct reports?',
    'How does Omar approach hiring?',
  ]) {
    const hit = matchQuestion(query, index);
    assert.notEqual(hit?.answer.id, 'formal-people-management', query);
    assert.equal(hit?.guarded, undefined, query);
  }
});

test('distinctive terms route to the right answer', () => {
  const cases = [
    ['does he have design system experience', 'design-systems'],
    ['has he worked in fintech', 'fintech-depth'],
    ['tell me about the unified ad platform', 'cs-disney-uap'],
    ['has he designed for developers', 'api-developer-tools'],
    ['where has he worked', 'work-history'],
    // Folded in from the FAQ accordion; these compete with the answers above
    // for vocabulary, so they are pinned rather than assumed.
    ['what kind of product designer is he', 'kind-of-designer'],
    ['what company fit is he', 'company-fit'],
    ['what problems does he solve', 'problems-to-solve'],
    ['what business impact has he had', 'business-outcomes'],
  ];
  for (const [query, expected] of cases) {
    const hit = matchQuestion(query, index);
    assert.equal(hit?.answer.id, expected, `"${query}" matched ${hit?.answer.id ?? 'nothing'}`);
  }
});

test('questions outside the answer set are refused rather than guessed', () => {
  for (const query of ['how do penguins pay for parking in antarctica', 'what is the weather in tokyo', 'zzzzz']) {
    assert.equal(matchQuestion(query, index), null, `"${query}" should not match`);
  }
});

test('a question naming something the corpus has never seen is refused', () => {
  // Regression. "does he know kubernetes" returned the measuring-success
  // answer: `kubernetes` was out of vocabulary, so the entire match rested on
  // `know`, which appears once in the set and therefore scored highly despite
  // carrying no topic. A confident wrong answer is the worst outcome here.
  for (const query of ['does he know kubernetes', 'has he used rust', 'does he know terraform']) {
    assert.equal(matchQuestion(query, index), null, `"${query}" should not match`);
  }
});

test('an empty or stopword-only query matches nothing', () => {
  assert.equal(matchQuestion('', index), null);
  assert.equal(matchQuestion('what is the', index), null);
});

test('a miss still yields a nearest topic with a citation to offer', () => {
  const near = nearestTopic('payments compliance', index);
  assert.ok(near, 'expected a nearest topic');
  assert.ok(near.sources.length > 0, 'nearest topic must carry a citation');
});

test('a shared filler word cannot outweigh a distinctive one', () => {
  // Regression. Adding "what enterprise work has he done" as an alias put
  // "work" and "done" into the vocabulary, where their rarity gave them more
  // weight than "fintech" — and "what fintech work has he done" started
  // matching enterprise-experience. Aliases are now keyword-shaped; this pins
  // the behaviour rather than the shape, since the shape is not the real rule.
  const cases = [
    ['has he worked in fintech', 'fintech-depth'],
    ['enterprise scale experience', 'enterprise-experience'],
    ['what design system work has he done', 'design-systems'],
  ];
  for (const [query, expected] of cases) {
    assert.equal(matchQuestion(query, index)?.answer.id, expected, `"${query}" misrouted`);
  }
});

test('consulting questions match their specific answer without displacing availability', () => {
  for (const [query, id] of [
    ['What services do you offer?', 'consulting-services'],
    ['Can you review my product?', 'consulting-audit'],
    ['Notion consulting', 'consulting-systems'],
    ['contract', 'contract-or-fulltime'],
  ]) assert.equal(matchQuestion(query, index)?.answer.id, id);
});
