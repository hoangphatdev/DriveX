export function referenceCoverage(entries, targets) {
  const known = new Set(targets.map((item) => item.id));
  const linked = new Set();
  const unknown = [];
  for (const entry of entries) {
    for (const ref of new Set(entry.references)) {
      if (known.has(ref)) linked.add(ref);
      else unknown.push({ source: entry.id, reference: ref });
    }
  }
  return {
    linked: [...linked].sort(),
    unlinked: [...known].filter((id) => !linked.has(id)).sort(),
    unknown,
  };
}
