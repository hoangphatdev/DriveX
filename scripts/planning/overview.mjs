export function countBy(items, key) {
  const counts = {};
  for (const item of items) {
    const value = item[key] || '(unspecified)';
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

export function backlogOverview(items) {
  return {
    total: items.length,
    priorities: countBy(items, 'priority'),
    releases: countBy(items, 'release'),
    unranked: items.filter((item) => item.rank === null).map((item) => item.id),
  };
}
