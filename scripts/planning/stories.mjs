import { headings } from './markdown.mjs';
import { headingCatalog } from './catalogs.mjs';
import { extractIds } from './ids.mjs';

export function parseStories(text) {
  const all = headings(text);
  const lines = text.split(/\r?\n/);
  return headingCatalog(text, 'US').map((story) => {
    const next = all.find((h) => h.line > story.line && h.level <= 3);
    const body = lines.slice(story.line, next ? next.line - 1 : lines.length).join('\n');
    const given = [...body.matchAll(/\*\*Given\*\*/gi)].length;
    const when = [...body.matchAll(/\*\*When\*\*/gi)].length;
    const then = [...body.matchAll(/\*\*Then\*\*/gi)].length;
    return { ...story, references: extractIds(story.title + '\n' + body).filter((id) => id !== story.id),
      clauses: { given, when, then } };
  });
}
