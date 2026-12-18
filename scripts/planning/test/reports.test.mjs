import test from 'node:test';
import assert from 'node:assert/strict';
import { backlogOverview } from '../overview.mjs';
import { rankReview } from '../ranking.mjs';
import { referenceCoverage } from '../coverage.mjs';
import { referenceIndex } from '../trace.mjs';
import { releaseBrief } from '../releases.mjs';
import { checkCatalog } from '../checks.mjs';

test('summary and rank review retain unranked and repeated ranks', () => {
  const items = [
    { id: 'BL-01', rank: 1, priority: 'Must', release: 'v1' },
    { id: 'BL-02', rank: 1, priority: 'Must', release: 'v1' },
    { id: 'BL-03', rank: null, priority: 'Should', release: 'v2' },
  ];
  assert.equal(backlogOverview(items).priorities.Must, 2);
  assert.deepEqual(rankReview(items).repeatedRanks, [{ rank: 1, ids: ['BL-01', 'BL-02'] }]);
  assert.deepEqual(releaseBrief(items, [{ id: 'RTM-01', references: ['BL-01'] }], 'v1')
    .unlinkedBacklog, ['BL-02']);
});

test('reference reports deduplicate links and identify unknown IDs', () => {
  const entries = [{ id: 'BL-01', references: ['US-01', 'US-01', 'US-02'] }];
  assert.deepEqual(referenceIndex(entries).get('US-01'), ['BL-01']);
  assert.deepEqual(referenceCoverage(entries, [{ id: 'US-01' }, { id: 'US-03' }]), {
    linked: ['US-01'], unlinked: ['US-03'], unknown: [{ source: 'BL-01', reference: 'US-02' }],
  });
  assert.equal(checkCatalog([{ id: 'BL-01', line: 1 }], ['title']).length, 1);
});
