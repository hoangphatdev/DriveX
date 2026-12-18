import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const sources = Object.freeze({
  features: 'docs/product/feature-list.md',
  backlog: 'docs/product/product-backlog.md',
  decisions: 'docs/product/decision-log.md',
  stories: 'docs/product/user-stories.md',
  matrix: 'docs/planning/traceability-matrix.md',
  roadmap: 'docs/product/roadmap.md',
});

export function readSource(name) {
  if (!Object.hasOwn(sources, name)) throw new Error('Unknown source: ' + name);
  return readFileSync(resolve(root, sources[name]), 'utf8');
}
