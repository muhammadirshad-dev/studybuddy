'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { sentences, chunk, analyse, coverage, buildPrompt, readAnswer } = require('../study.js');

test('joins printed lines but keeps headings and abbreviations', () => {
  const text = 'Cells\nAll living things are made of cells, e.g. plants and ani-\nmals. See Fig. 2 for more.';
  assert.deepStrictEqual(sentences(text), ['Cells', 'All living things are made of cells, e.g. plants and animals.', 'See Fig. 2 for more.']);
});

test('chunks long text without losing any of it', () => {
  const text = `${'One two three. '.repeat(40)}${'x'.repeat(250)}`;
  const chunks = chunk(text, 100);
  assert.ok(chunks.every((c) => c.length <= 100));
  assert.strictEqual(chunks.join('').replace(/\s/g, ''), text.replace(/\s/g, ''));
});

test('finds key words, simpler words and long sentences', () => {
  const result = analyse(`Plants utilise light. A leaf traps light. And ${'and '.repeat(30)}chlorophyll.`);
  assert.ok(result.keyWords.includes('light') && result.keyWords.includes('chlorophyll'));
  assert.deepStrictEqual(result.swaps, [['utilise', 'use']]);
  assert.deepStrictEqual(result.sentences.map((s) => s.long), [false, false, true]);
});

test('checks which key words a reader used', () => {
  assert.deepStrictEqual(coverage('A cell has a nucleus', ['cells', 'membrane']), { used: ['cells'], missing: ['membrane'] });
});

test('sends the passage as data and checks the answer', () => {
  assert.ok(buildPrompt('a\n"b"', 'child').includes('"a\\n\\"b\\""'));
  const result = readAnswer(
    { explanation: 'There are 5 parts.', terms: [{ term: 'Cells', meaning: 'tiny units' }, { term: 'Atom', meaning: 'small' }, { term: 3 }], question: 7 },
    'A cell has 4 parts.',
  );
  assert.deepStrictEqual(result.terms.map((t) => t.inPassage), [true, false]);
  assert.strictEqual(result.question, '');
  assert.match(result.warnings.join('\n'), /not in the passage: 5[\s\S]*leaves out: 4/);
  assert.throws(() => readAnswer({ explanation: '' }, 'x'));
});
