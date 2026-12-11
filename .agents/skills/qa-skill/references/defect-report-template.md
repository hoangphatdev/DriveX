# Defect Log & Report: DriveX `[Version / Release Candidate]`

## 1. Document Control

- **Target Version:** `[v1.0 / v1.1 / slice]`
- **Target Commit:** `[branch @ SHA]`
- **Environment:** `[local Docker / approved fallback / CI / staging]`
- **QA Run ID:** `[YYYYMMDD-HHMM]`
- **Status:** `OPEN | IN PROGRESS | FIXED — PENDING RETEST | VERIFIED | WAIVED | CLOSED`
- **Last Updated:** `[YYYY-MM-DD]`

---

## 2. Defect Summary

| ID | Title | Severity | Priority | Component / Screen | Requirements | Status | Owner | Regression Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `DEF-001` | `[short title]` | `[Blocker/Critical/High/Medium/Low]` | `[P0/P1/P2/P3]` | `[module/route]` | `[FR/BR/NFR/SCR]` | `[Open]` | `[Dev/QA/PO]` | `[required/file]` |

### Severity & Release Effect

| Severity | Release Rule |
| :--- | :--- |
| `Blocker` | Automatic FAIL |
| `Critical` | Automatic FAIL unless formally waived |
| `High` | Conditional PASS only with written waiver |
| `Medium` | May be accepted conditionally when tracked |
| `Low` | Does not block alone |

---

## 3. Defect Detail Template

Copy this section once per defect. Keep one defect per root cause; do not combine unrelated symptoms.

### `[DEF-ID] — [Defect Title]`

- **Severity:** `[Blocker/Critical/High/Medium/Low]`
- **Priority:** `[P0/P1/P2/P3]`
- **Status:** `[Open/In Progress/Fixed — Pending Retest/Verified/Waived/Closed]`
- **Component:** `[API module / web feature / screen / modal]`
- **Affected Requirements:** `[FR/BR/NFR/SCR/MODAL]`
- **Found By:** `[QA / user / exploratory]`
- **Found On:** `[YYYY-MM-DD]`
- **Environment:** `[OS, Node, pnpm, browser/viewport, DB mode]`
- **Build / Commit:** `[branch @ SHA]`
- **Test Data:** `[seed/fixture/account role; never real credentials or PII]`

#### Reproduction Steps

1. `[step]`
2. `[step]`
3. `[step]`

#### Expected Result

`[Contract, HTTP status/error code, UI state, and database postcondition]`

#### Actual Result

`[Observed behavior]`

#### Evidence

- Request/response or UI action: `[safe summary; redact tokens/cookies/PII]`
- Logs / `requestId`: `[link or excerpt]`
- Screenshot/trace/query plan: `[link]`
- Database assertion: `[counts/statuses before and after]`
- Automated/manual test: `[case ID/file or NOT RUN]`

#### Impact Analysis

- User impact: `[who is affected and how]`
- Data/security impact: `[corruption, exposure, none]`
- Workaround: `[available workaround or none]`
- Related defects/changes: `[IDs]`

#### Resolution

- **Root cause:** `[to be completed by Dev]`
- **Fix commit:** `[SHA or pending]`
- **Regression test:** `[file/case or required]`
- **Retest result:** `[PASS/FAIL/BLOCKED/NOT RUN + evidence]`
- **Waiver:** `[approver, expiry, mitigation, target fix version]` 

#### Status History

| Date | Actor | Status | Note |
| :--- | :--- | :--- | :--- |
| `[YYYY-MM-DD]` | `[name/role]` | `[Open]` | `[created]` |

---

## 4. Flaky / Blocked Test Register

| ID | Test File / Case | Outcome | Frequency / Environment | Suspected Cause | Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `[FLAKE-001]` | `[file]` | `[intermittent fail]` | `[evidence]` | `[timing/data/env]` | `[quarantine only with approval and expiry]` |

> A flaky critical test is not a PASS. Quarantine requires a defect, owner, expiry, and replacement coverage plan.

---

## 5. Waiver Register

| ID | Defect | Business/Release Risk | Approver | Mitigation | Target Fix | Expiry |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `[W-001]` | `[DEF-ID]` | `[risk]` | `[name/role/date]` | `[mitigation]` | `[version/date]` | `[date]` |
