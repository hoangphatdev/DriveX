/**
 * Manual, read-only audit of DriveX BA document references.
 * Run: node scripts/ba-audit.mjs
 * Uses only Node.js built-ins; never changes documents or application state.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const invalidArgs = args.filter((arg) => arg !== '--strict' && arg !== '--help');
if (invalidArgs.length > 0) {
  console.error(`Unknown option(s): ${invalidArgs.join(', ')}`);
  process.exit(1);
}
if (args.includes('--help')) {
  console.log('Usage: node scripts/ba-audit.mjs [--strict] [--help]');
  console.log('Checks requirement, screen, component, and modal IDs referenced by the BA RTM.');
  console.log(
    'Exit codes: 0 = no errors; 1 = errors/invalid input; 2 = warnings in --strict mode.',
  );
  console.log('Read-only; --strict changes only the exit code and is not enabled in CI.');
  process.exit(0);
}

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const documents = new Map();
let errors = 0;
let warnings = 0;

function report(level, location, message) {
  if (level === 'ERROR') errors += 1;
  if (level === 'WARN') warnings += 1;
  console.log(`[${level}] ${location}: ${message}`);
}

function readDocument(path) {
  if (documents.has(path)) return documents.get(path);
  try {
    const content = readFileSync(resolve(projectRoot, path), 'utf8');
    documents.set(path, content);
    return content;
  } catch (error) {
    report('ERROR', path, `Cannot read document (${error.code ?? error.message}).`);
    documents.set(path, null);
    return null;
  }
}

const topics = [
  ['Problem Statement', 'docs/product/product-vision.md'],
  ['Business Goals & Expected Outcomes', 'docs/product/product-goals-scope.md'],
  ['PRD', 'docs/planning/prd.md'],
  ['User Journey Map', 'docs/planning/user-journey-map.md'],
  ['Product Backlog', 'docs/product/product-backlog.md'],
  ['User Stories & Acceptance Criteria', 'docs/product/user-stories.md'],
  ['Requirements Traceability Matrix', 'docs/planning/traceability-matrix.md'],
];

// Match definition rows/headings, rather than counting incidental references.
const catalogs = [
  ['FT', 'docs/product/feature-list.md', /^\|\s*\*\*`?(FT-\d{2})`?\*\*\s*\|/gm],
  ['BL', 'docs/product/product-backlog.md', /^\|\s*\*\*`?(BL-\d{2})`?\*\*\s*\|/gm],
  ['US', 'docs/product/user-stories.md', /^###\s+(US-\d{2}):/gm],
  ['FR', 'docs/planning/prd.md', /^-\s+\*\*`(FR-\d{2})`:/gm],
  ['BR', 'docs/planning/prd.md', /^\|\s*\*\*`?(BR-\d{2})`?\*\*\s*\|/gm],
  ['NFR', 'docs/planning/prd.md', /^\|\s*\*\*`?(NFR-\d{2})`?\*\*\s*\|/gm],
  ['SCR', 'docs/design/screen-spec.md', /^#{2,3}\s+`(SCR-\d{2})`:/gm],
  ['COMP', 'docs/design/component-library.md', /^###\s+`(COMP-\d{2})`:/gm],
  ['MODAL', 'docs/design/screen-spec.md', /^(?:#{2,3}\s+|\*\s+\*\*)`(MODAL-\d{2})`:/gm],
];

console.log('DriveX BA document audit (read-only)\n');
console.log('BA presentation topics:');
for (const [topic, path] of topics) {
  if (readDocument(path) !== null) console.log(`  ${topic} -> ${path}`);
}

console.log('\nDefined IDs (including historical/deferred items):');
const definitions = new Map();
for (const [prefix, path, pattern] of catalogs) {
  const content = readDocument(path);
  const ids = new Set();
  if (content !== null) {
    for (const match of content.matchAll(pattern)) {
      if (ids.has(match[1])) report('ERROR', path, `Duplicate definition: ${match[1]}.`);
      ids.add(match[1]);
    }
    if (ids.size === 0) {
      report('ERROR', path, `No ${prefix} definitions found; check the document format.`);
    }
  }
  definitions.set(prefix, ids);
  console.log(`  ${prefix}: ${ids.size} (${path})`);
}

const matrixPath = 'docs/planning/traceability-matrix.md';
const matrix = readDocument(matrixPath);
const rtmIds = new Set();
console.log('\nRTM reference checks:');
if (matrix !== null) {
  for (const [index, line] of matrix.split(/\r?\n/).entries()) {
    const row = line.match(/^\|\s*\*\*(RTM-\d{2})\*\*\s*\|/);
    if (!row) continue;
    const id = row[1];
    const location = `${matrixPath}:${index + 1} (${id})`;
    if (rtmIds.has(id)) report('ERROR', location, 'Duplicate RTM ID.');
    rtmIds.add(id);

    const references = new Set(
      line.match(/\b(?:FT|BL|US|FR|BR|NFR|SCR|COMP|MODAL)-\d{2}\b/g) ?? [],
    );
    for (const reference of references) {
      const prefix = reference.split('-')[0];
      if (!definitions.get(prefix).has(reference)) {
        report('ERROR', location, `${reference} has no definition in its source catalog.`);
      }
    }
    if (/\bpending\b|\bTBD\b/i.test(line)) {
      report(
        'WARN',
        location,
        'Unresolved design marker; review against the current screen specification.',
      );
    }
  }
  if (rtmIds.size === 0)
    report('ERROR', matrixPath, 'No RTM rows found; check the document format.');
}

console.log(`\nSummary: ${rtmIds.size} RTM rows, ${errors} error(s), ${warnings} warning(s).`);
console.log(
  'ID existence does not prove semantic alignment, implementation, test coverage, or achieved KPIs.',
);
process.exitCode = errors > 0 ? 1 : args.includes('--strict') && warnings > 0 ? 2 : 0;
