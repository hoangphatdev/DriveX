import { readSource } from './source.mjs';
import { parseBacklog } from './backlog.mjs';
import { parseDecisions } from './decisions.mjs';
import { parseMatrix } from './matrix.mjs';
import { parseStories } from './stories.mjs';
import { tableCatalog } from './catalogs.mjs';

const parsers = {
  backlog: parseBacklog, decisions: parseDecisions, matrix: parseMatrix, stories: parseStories,
  features: (text) => tableCatalog(text, 'FT'),
};

export function loadCatalog(name) {
  if (!Object.hasOwn(parsers, name)) throw new Error('Unknown catalog: ' + name);
  const entries = parsers[name](readSource(name));
  if (!entries.length) throw new Error('No records found in ' + name + '; check the document format.');
  return entries;
}

export const catalogNames = Object.keys(parsers);
