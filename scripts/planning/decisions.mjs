import { tableCatalog } from './catalogs.mjs';
import { extractIds } from './ids.mjs';

export function parseDecisions(text) {
  return tableCatalog(text, 'DEC').map(({ id, line, fields }) => ({
    id, line, topic: fields['Topic / Feature'] ?? '',
    decision: fields['Final Decision'] ?? '', rationale: fields['Rationale & Human Input'] ?? '',
    references: extractIds(Object.values(fields).join(' ')).filter((ref) => ref !== id),
  }));
}
