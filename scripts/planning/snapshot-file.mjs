import { readFileSync } from 'node:fs';
import { compareRecords } from './snapshot.mjs';

export function makeSnapshot(catalog, records) {
  return { version: 1, catalog, records };
}

export function readSnapshot(path) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (data?.version !== 1 || typeof data.catalog !== 'string' ||
      !Array.isArray(data.records) || data.records.some((item) => typeof item?.id !== 'string'))
    throw new Error('Invalid planning snapshot: ' + path);
  return data;
}

export function compareSnapshots(before, after) {
  if (before.catalog !== after.catalog) throw new Error('Snapshot catalogs must match.');
  return compareRecords(before.records, after.records);
}
