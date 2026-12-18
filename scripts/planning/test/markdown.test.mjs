import test from 'node:test';
import assert from 'node:assert/strict';
import { linesOf, headings, splitTableRow, tables } from '../markdown.mjs';

test('line numbers survive BOM and CRLF', () => {
  assert.deepEqual(linesOf('\uFEFFone\r\ntwo'), [
    { text: 'one', line: 1 }, { text: 'two', line: 2 },
  ]);
});

test('headings ignore fenced examples', () => {
  const text = '# Title\n~~~md\n## Example\n~~~\n### Actual';
  assert.deepEqual(headings(text).map((h) => h.title), ['Title', 'Actual']);
});

test('table rows preserve escaped pipes and reject ordinary text', () => {
  assert.deepEqual(splitTableRow('| a\\|b | c |'), ['a|b', 'c']);
  assert.equal(splitTableRow('ordinary text'), null);
});

test('tables retain source lines and ignore fenced tables', () => {
  const text = '| A | B |\n| :--- | ---: |\n| 1 | 2 |\n\n~~~\n| X |\n| --- |\n| y |\n~~~';
  assert.deepEqual(tables(text), [{
    line: 1, header: ['A', 'B'], rows: [{ line: 3, cells: ['1', '2'] }],
  }]);
});
