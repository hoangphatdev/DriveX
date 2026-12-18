/**
 * DriveX BA reference lookup — manual and read-only, Node.js 20 built-ins only.
 *
 * Usage:
 *   node scripts/ba-find-references.mjs US-11
 *   node scripts/ba-find-references.mjs FT-10 BL-09 FR-09 BR-07
 *   node scripts/ba-find-references.mjs BR-07 --scope=tests
 *   node scripts/ba-find-references.mjs --help
 *
 * Prints file:line references to help follow requirements into code and tests.
 * A textual match is not proof of implementation, test coverage, or acceptance.
 * Does not write files, load application modules, use the network, or access DBs.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const searchRoots = [
  'docs',
  'apps/api/src',
  'apps/api/test',
  'apps/api/prisma',
  'apps/web/src',
  'packages/shared/src',
  'e2e',
];
const scopeRoots = {
  all: searchRoots,
  docs: ['docs'],
  code: ['apps/api/src', 'apps/api/prisma', 'apps/web/src', 'packages/shared/src'],
  tests: ['apps/api/test', 'e2e'],
};
const extensions = new Set(['.md', '.ts', '.tsx', '.js', '.mjs', '.prisma', '.sql']);
const skippedDirectories = new Set(['node_modules', 'dist', 'coverage', '.git']);
const idPattern = /^(?:EP|FT|BL|US|FR|BR|NFR|SCR|COMP|MODAL|RTM|OBJ|DEC)-\d{2,3}$/;
const displayLimit = 100;

function printHelp() {
  console.log('DriveX BA reference lookup (read-only)');
  console.log(
    'Usage: node scripts/ba-find-references.mjs <ID> [ID ...] [--scope=all|docs|code|tests]',
  );
  console.log('Example: node scripts/ba-find-references.mjs US-11 BR-07');
  console.log('IDs: EP, FT, BL, US, FR, BR, NFR, SCR, COMP, MODAL, RTM, OBJ, DEC + number.');
  console.log(`Search roots: ${searchRoots.join(', ')}`);
  console.log('Scope: all (default), docs (documents), code (source/schema), tests (API/browser).');
  console.log(
    'Test scope excludes colocated unit tests; use --scope=code or all to include those.',
  );
  console.log('Templates, prototype, generated builds, and environment files are excluded.');
  console.log(
    `Displays at most ${displayLimit} matched lines; total counts include remaining matches.`,
  );
  console.log(
    'Exit codes: 0 = search/help completed (including no matches); 1 = invalid input/read error.',
  );
}

function* sourceFiles(directory) {
  const entries = readdirSync(resolve(projectRoot, directory), { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of entries) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory() && !skippedDirectories.has(entry.name)) {
      yield* sourceFiles(path);
    } else if (entry.isFile() && extensions.has(extname(entry.name))) {
      yield path;
    }
  }
}

function findReferences(ids, scope) {
  // IDs have passed the allowlist, so they cannot inject regular expressions or paths.
  const pattern = new RegExp(`\\b(?:${ids.join('|')})\\b`, 'gi');
  const counts = new Map(ids.map((id) => [id, 0]));
  let matchedLines = 0;
  let scannedFiles = 0;

  console.log(`DriveX BA references: ${ids.join(', ')} (scope: ${scope})\n`);
  for (const root of scopeRoots[scope]) {
    for (const path of sourceFiles(root)) {
      scannedFiles += 1;
      const lines = readFileSync(resolve(projectRoot, path), 'utf8').split(/\r?\n/);
      for (const [index, line] of lines.entries()) {
        const found = new Set(
          Array.from(line.matchAll(pattern), (match) => match[0].toUpperCase()),
        );
        if (found.size === 0) continue;
        for (const id of found) counts.set(id, counts.get(id) + 1);
        matchedLines += 1;
        if (matchedLines <= displayLimit) {
          console.log(`${path}:${index + 1} ${line.trim()}`);
        }
      }
    }
  }

  console.log(`\nScanned ${scannedFiles} files; found ${matchedLines} matched lines.`);
  for (const [id, count] of counts) console.log(`  ${id}: ${count} matched line(s)`);
  if (matchedLines > displayLimit) {
    console.log(
      `${matchedLines - displayLimit} additional matched lines omitted; search fewer IDs for detail.`,
    );
  }
  console.log('Ranges are not expanded: BR-01–BR-12 does not create a match for BR-07.');
  console.log(
    'Review source context and actual assertions; match counts are not coverage metrics.',
  );
}

const args = process.argv.slice(2);
if (args.length === 0 || (args.length === 1 && args[0] === '--help')) {
  printHelp();
} else {
  const scopeOptions = args.filter((arg) => arg.startsWith('--scope='));
  const scope = scopeOptions[0]?.slice('--scope='.length) ?? 'all';
  if (scopeOptions.length > 1 || !Object.hasOwn(scopeRoots, scope)) {
    console.error('Provide at most one --scope=all|docs|code|tests option.');
    process.exit(1);
  }
  const ids = [
    ...new Set(args.filter((arg) => !arg.startsWith('--scope=')).map((arg) => arg.toUpperCase())),
  ];
  const invalid = ids.filter((id) => !idPattern.test(id));
  if (invalid.length > 0 || ids.length === 0) {
    console.error(
      ids.length === 0
        ? 'Provide at least one requirement ID.'
        : `Invalid requirement ID(s): ${invalid.join(', ')}`,
    );
    printHelp();
    process.exitCode = 1;
  } else {
    try {
      findReferences(ids, scope);
    } catch (error) {
      console.error(`Reference lookup failed: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
