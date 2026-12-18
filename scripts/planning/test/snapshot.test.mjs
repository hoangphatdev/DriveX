import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRecords } from '../snapshot.mjs';
import { makeSnapshot, compareSnapshots } from '../snapshot-file.mjs';

test('comparison reports additions, removals and field changes while ignoring line moves', () => {
  const result = compareRecords(
    [{ id: 'BL-01', line: 1, title: 'Old' }, { id: 'BL-02', line: 2 }],
    [{ id: 'BL-01', line: 4, title: 'New' }, { id: 'BL-03', line: 5 }],
  );
  assert.deepEqual(result.changed[0].fields, ['title']);
  assert.equal(result.added[0].id, 'BL-03');
  assert.equal(result.removed[0].id, 'BL-02');
  assert.deepEqual(compareRecords([{ id: 'A', line: 1 }], [{ id: 'A', line: 2 }]).changed, []);
});

test('comparison rejects duplicate IDs and mismatched catalogs', () => {
  assert.throws(() => compareRecords([{ id: 'A' }, { id: 'A' }], []));
  assert.throws(() => compareSnapshots(makeSnapshot('backlog', []), makeSnapshot('stories', [])));
});
