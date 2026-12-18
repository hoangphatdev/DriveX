import test from 'node:test';
import assert from 'node:assert/strict';
import { sectionOutline, sectionText } from '../sections.mjs';
import { renderText } from '../render.mjs';

test('section extraction includes child headings and stops at the next peer', () => {
  const text = '# A\nintro\n## B\nbody\n# C\nend';
  assert.equal(sectionText(text, 'A'), 'intro\n## B\nbody');
  assert.equal(sectionText(text, 'Missing'), null);
  assert.equal(sectionOutline(text, 1).length, 2);
});

test('text reports handle empty collections and nested values', () => {
  assert.equal(renderText([]), '(none)');
  assert.equal(renderText({ count: 2, ids: ['A'] }), 'count: 2\nids\n  - A');
});
