import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMatrix, rowsForId } from '../matrix.mjs';
import { readSource } from '../source.mjs';

test('primary matrix supports direct lookup and explicit ranges', () => {
  const rows = parseMatrix(readSource('matrix'));
  assert.ok(rows.some((row) => row.id === 'RTM-01'));
  assert.ok(rowsForId(rows, 'BR-07').some((row) => row.id === 'RTM-09'));
  assert.ok(rowsForId(rows, 'BR-07').some((row) => row.id === 'RTM-18'));
  assert.deepEqual(rowsForId(rows, 'US-999'), []);
});
