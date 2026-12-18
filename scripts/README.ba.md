# DriveX BA document audit

## Purpose

`ba-audit.mjs` supports a Business Analyst's document review and presentation preparation. It lists the source files for the seven BA presentation topics, inventories requirement IDs, and checks references in the requirements traceability matrix (RTM).

The script is standalone and manual. It uses Node.js built-ins, adds no dependencies, and is not connected to application startup, database migrations, package scripts, or CI. It only reads documents and prints results to the terminal; it does not write files, access the network, or connect to a database.

## Run

Use the project's Node.js 20 toolchain from the repository root:

```sh
node scripts/ba-audit.mjs
node scripts/ba-audit.mjs --help
node scripts/ba-audit.mjs --strict
```

Document paths are resolved relative to the script, so it also works when invoked from another directory using its absolute path.

## Checks and interpretation

| Check                           | Source                                  | Meaning                                                                          |
| ------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------- |
| Seven presentation topics       | `docs/product/`, `docs/planning/`       | Confirms that the listed source files can be read.                               |
| Feature and backlog definitions | `feature-list.md`, `product-backlog.md` | Counts unique `FT-*` and `BL-*` definition rows.                                 |
| Stories and requirements        | `user-stories.md`, `prd.md`             | Counts `US-*`, `FR-*`, `BR-*`, and `NFR-*` definitions.                          |
| Screen definitions              | `docs/design/screen-spec.md`            | Counts `SCR-*` screen headings.                                                  |
| RTM references                  | `docs/planning/traceability-matrix.md`  | Checks that explicitly referenced IDs exist in the corresponding source catalog. |
| Unresolved design markers       | RTM rows containing `pending` or `TBD`  | Reports rows that need a human review against the current design specification.  |

- **ERROR:** unreadable document, missing/duplicate definition, undefined RTM reference, or unrecognized catalog/table format. Exit code `1`.
- **WARN:** an unresolved design marker is present. Warnings alone leave the exit code at `0`.
- **Counts:** include historical, superseded, and deferred items. They are not counts of completed features.

The audit also checks `COMP-*` references against `docs/design/component-library.md` and `MODAL-*` references against the modal definitions in `docs/design/screen-spec.md`. This catches a missing component/modal definition even when a referenced screen exists.

Optional `--strict` returns exit code `2` when there are warnings but no errors. Default mode still returns `0` for warnings; errors and unknown options return `1`. Strict mode is for a manual review session and does not change existing CI or release gates.

The parser follows the current Markdown table/heading conventions. If those conventions change, review the patterns in the script. Numeric ranges are not expanded: for example, `BR-01`–`BR-12` checks the two explicit endpoints, not every ID between them.

## BA review workflow

1. Run the audit and inspect the reported file locations.
2. Follow Goal → Feature → Backlog → User Story → FR/BR/NFR → UI in the source documents.
3. Check implementation evidence in `docs/implementation/` and test evidence in `docs/quality/test-traceability-matrix.md`, then inspect the referenced code/tests when needed.
4. Review warnings manually. A stale `pending` marker does not prove that a screen is missing.
5. Keep review conclusions separate from automated ID checks. A successful audit does not prove business-rule correctness, complete test coverage, release readiness, or achieved business KPIs.

Use `docs/planning/prd.md` for the project's locked requirement IDs. Files under `.agents/skills/ba-skill/references/` are templates and may contain older example IDs or workflows.

## Suggested commit

Work on a feature branch and stage only the five BA supporting files being reviewed:

```sh
git switch -c docs/ba-follow-up
git add scripts/ba-audit.mjs scripts/README.ba.md scripts/ba-defense-guide.md scripts/ba-review-checklist.md scripts/ba-find-references.mjs
git diff --cached --stat
git diff --cached --check
git commit -m "chore(ba): improve requirements review tools and guides"
git push -u origin docs/ba-follow-up
```

If already working on the intended feature branch, skip `git switch -c`. Open a pull request targeting `main` and leave the merge decision to the leader. Files already present on `main` need a substantive update to produce a reviewable diff; creating another branch alone does not create new changes.

Run Git commands in your actual Git checkout. This guide does not initialize a repository, change a remote, commit files, or push automatically.

## Focused reference lookup

Use the companion script to separate document references from implementation and API/browser test references:

```sh
node scripts/ba-find-references.mjs BR-07 --scope=docs
node scripts/ba-find-references.mjs BR-07 --scope=code
node scripts/ba-find-references.mjs BR-07 --scope=tests
```

`--scope=all` is the default. `code` includes source, Prisma schema/migrations, and colocated unit tests; `tests` searches only `apps/api/test` and `e2e`. Missing textual references do not prove that a requirement is unimplemented or untested: inspect service behavior and assertions.

Presentation notes: [BA defense guide](ba-defense-guide.md). Manual review steps: [BA review checklist](ba-review-checklist.md).
