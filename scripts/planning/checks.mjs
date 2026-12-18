import { duplicateIds } from './catalogs.mjs';

export function checkCatalog(entries, requiredFields = []) {
  const findings = duplicateIds(entries).map(({ id, line }) => ({
    id, line, message: 'Duplicate ID.',
  }));
  for (const entry of entries) {
    for (const field of requiredFields) {
      if (entry[field] === '' || entry[field] == null)
        findings.push({ id: entry.id, line: entry.line, message: 'Missing ' + field + '.' });
    }
  }
  return findings;
}

export function checkStoryClauses(stories) {
  return stories.filter(({ clauses }) =>
    !clauses.given || clauses.given !== clauses.when || clauses.when !== clauses.then
  ).map(({ id, line, clauses }) => ({
    id, line, message: 'Unequal or absent Given/When/Then counts.', clauses,
  }));
}
