export const prefixes = ['EP', 'FT', 'BL', 'US', 'FR', 'BR', 'NFR', 'SCR', 'COMP', 'MODAL', 'RTM', 'OBJ', 'DEC'];
const idExpression = new RegExp('\\b(?:' + prefixes.join('|') + ')-\\d{2,3}\\b', 'g');

export function extractIds(text, { expandRanges = false } = {}) {
  const clean = text.replace(/[`*]/g, '');
  const ids = new Set(clean.match(idExpression) ?? []);
  if (expandRanges) {
    const ranges = new RegExp('\\b(' + prefixes.join('|') + ')-(\\d{2,3})\\s*[-–—]\\s*\\1-(\\d{2,3})\\b', 'g');
    for (const [, prefix, first, last] of clean.matchAll(ranges)) {
      if (first.length !== last.length) continue;
      for (let n = Number(first); n <= Number(last); n++)
        ids.add(prefix + '-' + String(n).padStart(first.length, '0'));
    }
  }
  return [...ids].sort();
}

export function normalizeId(value) {
  const id = value.trim().toUpperCase();
  if (!(new RegExp('^(?:' + prefixes.join('|') + ')-\\d{2,3}$')).test(id))
    throw new Error('Invalid ID: ' + value);
  return id;
}
