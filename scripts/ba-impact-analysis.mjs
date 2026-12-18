/**
 * DriveX BA — direct change-impact candidates from the primary RTM.
 * Manual, read-only; Node.js built-ins only (Node 20+).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = 'docs/planning/traceability-matrix.md';
const validId = /^(?:FT|BL|BR|FR|US|NFR|SCR|COMP|MODAL|RTM)-\d{2,3}$/;

function help() {
  console.log('Usage: node scripts/ba-impact-analysis.mjs <ID> [ID ...] [--json]');
  console.log('Example: node scripts/ba-impact-analysis.mjs BR-07 FR-09');
  console.log('Exit: 0 = query completed (possibly no matching rows); 1 = invalid input/read/format error.');
}

function extractIds(text) {
  const ids = new Set(text.match(/\b(?:FT|BL|BR|FR|US|NFR|SCR|COMP|MODAL|RTM)-\d{2,3}\b/g) ?? []);
  // Expand explicit same-prefix ranges, e.g. BR-01–BR-12 or SCR-01–SCR-09.
  const clean = text.replace(/[`*]/g, '');
  for (const match of clean.matchAll(/\b(FT|BL|BR|FR|US|NFR|SCR|COMP|MODAL|RTM)-(\d{2,3})\s*[-–—]\s*\1-(\d{2,3})\b/g)) {
    const start = Number(match[2]);
    const end = Number(match[3]);
    if (start > end) continue;
    for (let value = start; value <= end; value += 1) {
      ids.add(`${match[1]}-${String(value).padStart(match[2].length, '0')}`);
    }
  }
  return [...ids].sort();
}

function parseMatrix(content) {
  const rows = [];
  const seen = new Set();
  for (const [index, line] of content.split(/\r?\n/).entries()) {
    const match = line.match(/^\|\s*\*\*(RTM-\d{2,3})\*\*\s*\|/);
    if (!match) continue;
    const cells = line.trim().slice(1, -1).split(/(?<!\\)\|/).map((cell) => cell.trim());
    if (cells.length !== 8) throw new Error(`Unexpected RTM column count at line ${index + 1}.`);
    if (seen.has(match[1])) throw new Error(`Duplicate RTM row ${match[1]}.`);
    seen.add(match[1]);
    const [id, goal, feature, backlog, rules, requirements, design, status] = cells;
    const references = extractIds([id, feature, backlog, rules, requirements, design].join(' '));
    rows.push({ id: match[1], line: index + 1, goal, feature, backlog, rules, requirements, design, status, references });
  }
  if (!rows.length) throw new Error('No primary RTM rows found; check Markdown format.');
  return rows;
}

function main(args) {
  if (!args.length || (args.length === 1 && args[0] === '--help')) return help();
  const json = args.includes('--json');
  const queries = [...new Set(args.filter((arg) => arg !== '--json').map((arg) => arg.toUpperCase()))];
  if (!queries.length || queries.some((id) => !validId.test(id))) {
    throw new Error('Supply one or more valid requirement IDs, e.g. BR-07, US-11.');
  }
  const rows = parseMatrix(readFileSync(resolve(root, source), 'utf8'));
  const matchedRows = rows
    .filter((row) => queries.some((id) => row.references.includes(id)))
    .map((row) => ({ ...row, matched: queries.filter((id) => row.references.includes(id)) }));
  const unmatched = queries.filter((id) => !matchedRows.some((row) => row.matched.includes(id)));
  const candidates = [...new Set(matchedRows.flatMap((row) => row.references))]
    .filter((id) => !queries.includes(id) && !id.startsWith('RTM-')).sort();
  const report = {
    source, queries, matchedRows, unmatched, candidates,
    limitation: 'Direct RTM co-references only, including historical/deferred rows. Not a confirmed dependency or implementation/test coverage.',
  };
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`DriveX BA — Change impact candidates for ${queries.join(', ')}`);
    for (const row of matchedRows) {
      console.log(`\n${row.id} (${source}:${row.line}) | matched: ${row.matched.join(', ')}`);
      console.log(`  Goal: ${row.goal}\n  Feature: ${row.feature}\n  Backlog: ${row.backlog}\n  Business rules: ${row.rules}\n  Requirements / stories: ${row.requirements}\n  Design: ${row.design}\n  Scope/status: ${row.status}`);
    }
    console.log(`\nMatched ${matchedRows.length}/${rows.length} RTM rows.`);
    if (unmatched.length) console.log(`No primary RTM match: ${unmatched.join(', ')} (manual review needed).`);
    console.log(`Related IDs to review: ${candidates.join(', ') || '(none)'}`);
    console.log(report.limitation);
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`Impact analysis failed: ${error.message}`);
  process.exitCode = 1;
}
