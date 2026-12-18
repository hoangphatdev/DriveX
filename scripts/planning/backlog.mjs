import { tableCatalog } from './catalogs.mjs';
import { extractIds } from './ids.mjs';

export function parseBacklog(text) {
  return tableCatalog(text, 'BL').map(({ id, line, fields }) => ({
    id, line, title: fields['Backlog Item'] ?? '',
    priority: (fields.MoSCoW ?? '').replace(/\*/g, ''),
    value: fields['Business Value'] ?? '', effort: fields.Effort ?? '',
    rank: /^\d+$/.test(fields['Priority Rank'] ?? '') ? Number(fields['Priority Rank']) : null,
    release: fields['Target Release'] ?? '',
    references: extractIds(fields['Story / Feature ID'] ?? ''),
  }));
}

export function filterBacklog(items, { release = '', priority = '' } = {}) {
  return items.filter((item) =>
    item.release.toLowerCase().includes(release.toLowerCase()) &&
    item.priority.toLowerCase().includes(priority.toLowerCase()));
}
