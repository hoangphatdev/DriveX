export function referenceIndex(entries) {
  const index = new Map();
  for (const entry of entries) {
    for (const ref of new Set(entry.references)) {
      if (!index.has(ref)) index.set(ref, []);
      index.get(ref).push(entry.id);
    }
  }
  return index;
}

export function traceReport(entries, id) {
  const index = referenceIndex(entries);
  return entries.filter((entry) => entry.id === id || index.get(id)?.includes(entry.id))
    .map(({ id, line, status, references }) => ({ id, line, status, references }));
}
