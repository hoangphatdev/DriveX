import { loadCatalog, catalogNames } from './planning/load.mjs';
import { readSource, sources } from './planning/source.mjs';
import { filterBacklog } from './planning/backlog.mjs';
import { backlogOverview } from './planning/overview.mjs';
import { parseMatrix, rowsForId } from './planning/matrix.mjs';
import { checkCatalog, checkStoryClauses } from './planning/checks.mjs';
import { sectionOutline, sectionText } from './planning/sections.mjs';
import { releaseBrief } from './planning/releases.mjs';
import { referenceCoverage } from './planning/coverage.mjs';
import { rankReview } from './planning/ranking.mjs';
import { lookupRecords } from './planning/lookup.mjs';
import { normalizeId } from './planning/ids.mjs';
import { makeSnapshot, readSnapshot, compareSnapshots } from './planning/snapshot-file.mjs';
import { renderText } from './planning/render.mjs';

const help = `DriveX planning reports (read-only)
Usage: node scripts/plan.mjs <command> [arguments] [--json]
  overview                         Backlog counts by priority and release
  backlog [--release=v2.0] [--priority=Must-Have]
  lookup <catalog> <ID> [...]       Find records by ID
  trace <ID>                       Primary matrix rows referencing an ID
  release <release>                Backlog and linked matrix rows
  ranking                          Review backlog ranks
  coverage <catalog> <catalog>      Compare references with target IDs
  check <catalog>                  Check duplicate IDs and story clause counts
  outline <source> [--level=3]     List Markdown headings
  section <source> <heading>       Read a section by its exact heading
  export <catalog>                Print a JSON snapshot
  compare <before.json> <after.json> Compare two snapshots
Catalogs: ${catalogNames.join(', ')}
Sources: ${Object.keys(sources).join(', ')}
Exit 1 on invalid input, read errors or check findings.`;

function main(args) {
  if (!args.length || args[0] === '--help') { console.log(help); return; }
  const [command, ...rest] = args;
  const options = new Map();
  const positional = [];
  for (const arg of rest) {
    if (!arg.startsWith('--')) { positional.push(arg); continue; }
    const [key, ...parts] = arg.slice(2).split('=');
    if (options.has(key)) throw new Error('Duplicate option: ' + key);
    options.set(key, parts.length ? parts.join('=') : true);
  }
  const allowed = {
    overview: [], backlog: ['release', 'priority'], lookup: [], trace: [], release: [],
    ranking: [], coverage: [], check: [], outline: ['level'], section: [], export: [], compare: [],
  };
  if (!Object.hasOwn(allowed, command)) throw new Error('Unknown command: ' + command);
  for (const [key, value] of options) {
    if (key === 'json' && value === true) continue;
    if (!allowed[command].includes(key) || typeof value !== 'string' || !value)
      throw new Error('Invalid option: --' + key);
  }
  const arity = { overview: [0,0], backlog: [0,0], lookup: [2,Infinity], trace: [1,1],
    release: [1,1], ranking: [0,0], coverage: [2,2], check: [1,1], outline: [1,1],
    section: [2,2], export: [1,1], compare: [2,2] };
  const [min, max] = arity[command];
  if (positional.length < min || positional.length > max) throw new Error('See --help for arguments.');
  const [first, second] = positional;
  let result;
  switch (command) {
    case 'overview': result = backlogOverview(loadCatalog('backlog')); break;
    case 'backlog': result = filterBacklog(loadCatalog('backlog'), Object.fromEntries(options)); break;
    case 'lookup': result = lookupRecords(loadCatalog(first), positional.slice(1)); break;
    case 'trace': result = rowsForId(parseMatrix(readSource('matrix')), normalizeId(first)); break;
    case 'release': result = releaseBrief(loadCatalog('backlog'), loadCatalog('matrix'), first); break;
    case 'ranking': result = rankReview(loadCatalog('backlog')); break;
    case 'coverage': result = referenceCoverage(loadCatalog(first), loadCatalog(second)); break;
    case 'check': {
      const records = loadCatalog(first);
      result = { catalog: first, findings: checkCatalog(records,
        first === 'backlog' ? ['title', 'priority', 'release'] : []) };
      if (first === 'stories') result.findings.push(...checkStoryClauses(records));
      if (result.findings.length) process.exitCode = 1;
      break;
    }
    case 'outline': {
      const level = Number(options.get('level') ?? 3);
      if (!Number.isInteger(level) || level < 1 || level > 6) throw new Error('Level must be 1–6.');
      result = sectionOutline(readSource(first), level);
      break;
    }
    case 'section':
      result = sectionText(readSource(first), second);
      if (result === null) throw new Error('Heading not found: ' + second);
      break;
    case 'export': result = makeSnapshot(first, loadCatalog(first)); break;
    case 'compare': result = compareSnapshots(readSnapshot(first), readSnapshot(second)); break;
  }
  console.log(options.has('json') || command === 'export'
    ? JSON.stringify(result, null, 2) : renderText(result));
}

try { main(process.argv.slice(2)); }
catch (error) { console.error('Planning report failed: ' + error.message); process.exitCode = 1; }
