import { countBy } from './overview.mjs';

export function releaseBrief(backlog, matrix, release) {
  const items = backlog.filter((item) => item.release.toLowerCase().includes(release.toLowerCase()));
  const ids = new Set(items.map((item) => item.id));
  const rows = matrix.filter((row) => row.references.some((ref) => ids.has(ref)));
  return {
    release, backlog: items.map(({ id, title, priority, rank }) => ({ id, title, priority, rank })),
    priorities: countBy(items, 'priority'),
    matrixRows: rows.map(({ id, status }) => ({ id, status })),
    unlinkedBacklog: items.filter((item) => !rows.some((row) => row.references.includes(item.id)))
      .map((item) => item.id),
    limitation: 'Links are textual references in the primary matrix, including historical rows.',
  };
}
