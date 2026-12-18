import { headings, tables } from './markdown.mjs';
import { extractIds } from './ids.mjs';

export function tableCatalog(text, prefix) {
  const entries = [];
  for (const table of tables(text)) {
    for (const row of table.rows) {
      const first = row.cells[0].replace(/[*\x60]/g, '');
      if (!new RegExp('^' + prefix + '-\\d{2,3}$').test(first)) continue;
      entries.push({ id: first, line: row.line, fields: Object.fromEntries(
        table.header.map((name, index) => [name, row.cells[index] ?? ''])
      ) });
    }
  }
  return entries;
}

export function headingCatalog(text, prefix) {
  return headings(text).flatMap((heading) => {
    const id = extractIds(heading.title).find((id) => id.startsWith(prefix + '-'));
    return id?.startsWith(prefix + '-') ? [{ id, line: heading.line, title: heading.title }] : [];
  });
}

export function duplicateIds(entries) {
  const seen = new Set();
  const duplicates = [];
  for (const entry of entries) {
    if (seen.has(entry.id)) duplicates.push({ id: entry.id, line: entry.line });
    seen.add(entry.id);
  }
  return duplicates;
}
