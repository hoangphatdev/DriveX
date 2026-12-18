import test from 'node:test';
import assert from 'node:assert/strict';
import { extractIds, normalizeId } from '../ids.mjs';

test('normalizes valid IDs and rejects malformed values', () => {
  assert.equal(normalizeId(' us-01 '), 'US-01');
  assert.throws(() => normalizeId('US-1'));
  assert.throws(() => normalizeId('OTHER-01'));
});

test('deduplicates references and optionally expands same-prefix ranges', () => {
  const input = 'BR-01–BR-03, BR-01 and US-02';
  assert.deepEqual(extractIds(input), ['BR-01', 'BR-03', 'US-02']);
  assert.deepEqual(extractIds(input, { expandRanges: true }), ['BR-01', 'BR-02', 'BR-03', 'US-02']);
  assert.deepEqual(extractIds('BR-03–BR-01', { expandRanges: true }), ['BR-01', 'BR-03']);
});
