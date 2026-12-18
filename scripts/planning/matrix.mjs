import { tableCatalog } from './catalogs.mjs';
import { extractIds } from './ids.mjs';

export function parseMatrix(text) {
  return tableCatalog(text, 'RTM').map(({ id, line, fields }) => ({
    id, line, status: fields['MVP Status'] ?? '',
    references: extractIds(Object.values(fields).join(' '), { expandRanges: true })
      .filter((ref) => ref !== id),
    fields,
  }));
}

export function rowsForId(rows, id) {
  return rows.filter((row) => row.id === id || row.references.includes(id));
}
