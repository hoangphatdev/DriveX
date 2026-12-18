import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStories } from '../stories.mjs';
import { checkStoryClauses } from '../checks.mjs';
import { readSource } from '../source.mjs';

test('story summaries retain clause counts and linked features', () => {
  const stories = parseStories(readSource('stories'));
  const first = stories.find((story) => story.id === 'US-01');
  assert.ok(first.references.includes('FT-01'));
  assert.ok(first.clauses.given > 0);
  assert.deepEqual(checkStoryClauses([{ id: 'US-01', line: 1,
    clauses: { given: 1, when: 1, then: 0 } }]).map((f) => f.id), ['US-01']);
});
