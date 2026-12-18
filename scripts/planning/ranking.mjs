export function rankReview(backlog) {
  const ranks = new Map();
  for (const item of backlog) {
    if (item.rank === null) continue;
    if (!ranks.has(item.rank)) ranks.set(item.rank, []);
    ranks.get(item.rank).push(item.id);
  }
  return {
    ranked: backlog.filter((item) => item.rank !== null)
      .sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id)),
    unranked: backlog.filter((item) => item.rank === null).map((item) => item.id),
    repeatedRanks: [...ranks].filter(([, ids]) => ids.length > 1)
      .map(([rank, ids]) => ({ rank, ids })),
  };
}
