# DriveX planning reports

The planning CLI reads the product and planning Markdown documents and prints
reports for manual BA review. It uses Node.js built-ins and the repository's
Node.js 20 toolchain. It does not change documents or application state.

## Commands

Run from the repository root.

~~~sh
node scripts/plan.mjs --help
node scripts/plan.mjs overview --json
node scripts/plan.mjs backlog --release=v2.0 --priority=Must-Have
node scripts/plan.mjs lookup decisions DEC-06
node scripts/plan.mjs lookup stories US-01 US-02 --json
node scripts/plan.mjs trace BR-07 --json
node scripts/plan.mjs release v2.0
node scripts/plan.mjs ranking
node scripts/plan.mjs coverage backlog stories
node scripts/plan.mjs check stories --json
node scripts/plan.mjs outline roadmap --level=2
~~~

Use the exact heading from an outline with the section command. Quote headings
that contain spaces.

~~~sh
node scripts/plan.mjs section roadmap "Product Roadmap & Product Validation: DriveX"
~~~

Catalogs are backlog, decisions, matrix, stories and features. The outline and
section commands also accept roadmap. Use --json for machine-readable output.
The export command always prints JSON.

## Compare revisions

Export a catalog before and after a document change, then compare the saved
snapshots. Redirect output to a location of your choice.

~~~sh
node scripts/plan.mjs export backlog > before.json
# After the document changes:
node scripts/plan.mjs export backlog > after.json
node scripts/plan.mjs compare before.json after.json --json
~~~

Comparison matches stable IDs and ignores source line movement. It reports
added, removed and changed records. Snapshots must use the same catalog.
Formatting changes inside record fields can appear as changes.

## Interpretation

- Release and priority filters use case-insensitive substring matching.
  Historical and superseded rows are retained.
- Trace and coverage reports use textual ID references. Explicit same-prefix
  ranges are expanded in matrix records. Links do not establish dependencies,
  implementation status or test coverage.
- The story check compares counts of bold Given, When and Then clauses. Equal
  counts do not establish correct ordering or semantic completeness. The
  existing ba-ac-review.mjs provides a more detailed structural review.
- Rank review lists unranked and repeated ranks for discussion. Superseded
  items may intentionally have no rank.
- The Markdown reader follows the repository's pipe-table and heading
  conventions. Review parser behavior if the source format changes.
- Invalid input, unreadable documents and check findings return exit code 1.
  A successful report can still contain unlinked records requiring review.

## Tests

~~~sh
node --test scripts/planning/test
~~~

Tests cover parsing, ID ranges, report calculations, snapshot comparison and
CLI behavior. Some tests also read the current planning documents.
