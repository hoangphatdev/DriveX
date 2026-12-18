import { normalizeId } from './ids.mjs';

export function lookupRecords(entries, ids) {
  const queries = [...new Set(ids.map(normalizeId))];
  const found = entries.filter((entry) => queries.includes(entry.id));
  return { found, missing: queries.filter((id) => !found.some((entry) => entry.id === id)) };
}
