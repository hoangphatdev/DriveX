import { headings, linesOf } from './markdown.mjs';

export function sectionOutline(text, maxLevel = 3) {
  return headings(text).filter((heading) => heading.level <= maxLevel);
}

export function sectionText(text, title) {
  const all = headings(text);
  const start = all.find((heading) => heading.title === title);
  if (!start) return null;
  const end = all.find((heading) => heading.line > start.line && heading.level <= start.level);
  return linesOf(text).slice(start.line, end ? end.line - 1 : undefined)
    .map((row) => row.text).join('\n').trim();
}
