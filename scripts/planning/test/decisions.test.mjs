import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDecisions } from '../decisions.mjs';
import { readSource } from '../source.mjs';

test('decision log retains final decisions and linked IDs', () => {
  const records = parseDecisions(readSource('decisions'));
  const decision = records.find((item) => item.id === 'DEC-06');
  assert.ok(decision.topic && decision.decision && decision.rationale);
  assert.ok(decision.references.includes('BL-12'));
  assert.ok(!decision.references.includes(decision.id));
});
