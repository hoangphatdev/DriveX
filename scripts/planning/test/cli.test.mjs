import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../../plan.mjs', import.meta.url));
function run(...args) {
  return spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
}

test('CLI produces JSON reports and snapshots', () => {
  const overview = run('overview', '--json');
  assert.equal(overview.status, 0);
  assert.ok(JSON.parse(overview.stdout).total > 0);
  const snapshot = JSON.parse(run('export', 'backlog').stdout);
  assert.equal(snapshot.version, 1);
  assert.equal(snapshot.catalog, 'backlog');
  assert.ok(snapshot.records.length > 0);
});

test('CLI rejects invalid options and unknown catalogs', () => {
  assert.equal(run('overview', '--bad').status, 1);
  assert.equal(run('check', 'missing').status, 1);
  assert.equal(run('trace', 'invalid').status, 1);
  assert.equal(run('outline', 'stories', '--level=7').status, 1);
});
