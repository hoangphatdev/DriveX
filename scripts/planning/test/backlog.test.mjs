import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBacklog, filterBacklog } from '../backlog.mjs';
import { readSource } from '../source.mjs';

test('reads the current backlog and filters by release and priority', () => {
  const items = parseBacklog(readSource('backlog'));
  assert.ok(items.length > 0);
  assert.ok(items.some((item) => item.id === 'BL-01' && item.references.includes('US-01')));
  const filtered = filterBacklog(items, { release: 'v2.0', priority: 'Must-Have' });
  assert.ok(filtered.length > 0);
  assert.ok(filtered.every((item) => item.release.includes('v2.0') && item.priority === 'Must-Have'));
});

test('unranked entries retain a null rank', () => {
  const text = '| Backlog ID | Priority Rank |\n| --- | --- |\n| **BL-01** | — |';
  assert.equal(parseBacklog(text)[0].rank, null);
});
