// Compare parsed records by stable ID. Source line movement is ignored.
export function compareRecords(before, after) {
  function byId(items) {
    const map = new Map();
    for (const item of items) {
      if (map.has(item.id)) throw new Error('Duplicate ID: ' + item.id);
      map.set(item.id, item);
    }
    return map;
  }
  const old = byId(before);
  const current = byId(after);
  const changed = [];
  for (const [id, item] of current) {
    if (!old.has(id)) continue;
    const previous = old.get(id);
    const fields = [...new Set([...Object.keys(previous), ...Object.keys(item)])]
      .filter((key) => key !== 'line' && key !== 'id')
      .filter((key) => JSON.stringify(previous[key]) !== JSON.stringify(item[key]));
    if (fields.length) changed.push({ id, fields, before: previous, after: item });
  }
  return {
    added: [...current.values()].filter((item) => !old.has(item.id)),
    removed: [...old.values()].filter((item) => !current.has(item.id)),
    changed,
  };
}
