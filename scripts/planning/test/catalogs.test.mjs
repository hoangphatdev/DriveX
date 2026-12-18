import test from 'node:test';
import assert from 'node:assert/strict';
import { tableCatalog, headingCatalog, duplicateIds } from '../catalogs.mjs';

test('catalogs distinguish definitions from references', () => {
  const text = '| ID | Title |\n| --- | --- |\n| **BL-01** | FT-01 |\n| **BL-02** | Second |';
  assert.deepEqual(tableCatalog(text, 'BL').map((r) => r.id), ['BL-01', 'BL-02']);
  assert.deepEqual(tableCatalog(text, 'FT'), []);
});

test('heading catalog finds the requested ID even with linked IDs', () => {
  assert.equal(headingCatalog('### US-01: Story (FT-01)', 'US')[0].id, 'US-01');
  assert.deepEqual(duplicateIds([{ id: 'US-01', line: 1 }, { id: 'US-01', line: 4 }]),
    [{ id: 'US-01', line: 4 }]);
});
