# DriveX — BA Acceptance Criteria & Change Impact Tools

These optional utilities complement the existing `ba-audit.mjs` (ID/reference
audit) and `ba-find-references.mjs` (text lookup). They do not replace the approved
PRD, the BA sign-off process, or QA evidence.

## Requirements

- Node.js 20 (the project's supported runtime).
- A local copy of the DriveX repository with the source documents below.
- No npm packages, database, credentials, or running application are required.

Both scripts are manual and read-only. They resolve documents relative to their
own location. They do not write files, edit requirements, create issues, start
the application, or change CI.

## 1. Acceptance Criteria structural review

```sh
node scripts/ba-ac-review.mjs
node scripts/ba-ac-review.mjs US-11 US-20
node scripts/ba-ac-review.mjs --json
```

Source: [User Stories](../docs/product/user-stories.md).

The utility recognizes the current DriveX Markdown convention:

- Story headings (`### US-XX: ...`).
- The **As a / I want to / so that** structure.
- The **Given / When / Then** structure for each AC scenario.
- Missing or empty scenario clauses, duplicate story IDs, and missing scenarios.
- Source line numbers to support manual review.

Exit codes: `0` = review completed without structural findings;
`1` = findings, invalid arguments, or a read/format error.

An AC can be perfectly formatted but still ambiguous, incomplete, or inconsistent
with the PRD. The script does not judge semantic quality, edge-case completeness,
implementation, or test coverage. It assumes the current one-Given/one-When/one-Then
format; alternative Gherkin syntax or multiline clauses may need manual review.

## 2. Direct change-impact analysis

```sh
node scripts/ba-impact-analysis.mjs BR-07
node scripts/ba-impact-analysis.mjs BR-18 FR-19
node scripts/ba-impact-analysis.mjs US-11 --json
```

Source: [Primary RTM](../docs/planning/traceability-matrix.md).

The tool accepts FT, BL, BR, FR, US, NFR, SCR, COMP, MODAL and RTM IDs. It lists
primary RTM rows that explicitly mention the requested IDs (including explicit
same-prefix ID ranges), their goal, linked artifacts, source line, and original
scope/status. Queries are combined with OR; each row identifies which IDs matched.

Example: reviewing a proposed change to `BR-07` identifies `RTM-09` (booking)
and `RTM-18` (regression guard). A BA can review the linked story, functional
requirements, UI, and QA scope before asking the relevant owners for approval.

Exit codes: `0` = query completed, including no matching rows;
`1` = invalid input, read error, or unrecognized RTM format.

Co-references are investigation candidates, not proven dependencies. Historical,
deferred and superseded rows are retained with their original status. The tool
does not infer transitive impacts, validate code, or claim coverage. No match in
the primary RTM does not prove a requirement is absent from other documents.

## Suggested manual workflow

1. Run the existing BA audit for missing and undefined IDs.
2. Run the AC review to detect structural issues.
3. When a change is proposed, run impact analysis for the affected IDs.
4. Inspect source documents, actual screens and implementation/test evidence.
5. Record a proposed change and obtain the applicable PO/BA/Architect approvals.
   Do not alter the locked baseline solely because a script reports a finding.

Both new utilities support `--help` and `--json` for machine-readable output
(when the query/review is valid).
