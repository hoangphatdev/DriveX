# Release Gate: DriveX `[Version / Release Candidate]`

## 1. Document Control

- **Release Candidate:** `[version]`
- **Branch / Commit:** `[branch @ SHA]`
- **QA Mode:** `BASELINE_AUDIT | SLICE_VERIFICATION | REGRESSION | RELEASE_GATE`
- **Gate Date:** `[YYYY-MM-DD]`
- **Prepared By:** Senior QA Engineer & Test Lead
- **Status:** `PENDING | PASS | CONDITIONAL PASS | FAIL`
- **Environment:** `[canonical Docker / CI / approved local fallback]`

---

## 2. Entry Criteria

- [ ] Scope and target commit recorded.
- [ ] Test strategy and traceability matrix approved.
- [ ] Contracts under test are signed/locked.
- [ ] Migrations deploy and seed succeed on an isolated PostgreSQL 16 database.
- [ ] Test accounts and fixtures cover every required role/status.
- [ ] Known blockers and owners recorded.

---

## 3. Mandatory Quality Gates

| Gate | Command / Method | Result | Evidence |
| :--- | :--- | :--- | :--- |
| Type safety | `pnpm typecheck` | `[PASS/FAIL/BLOCKED/NOT RUN]` | `[log/link]` |
| Lint | `pnpm lint` | `[ ]` | `[ ]` |
| Build | `pnpm build` | `[ ]` | `[ ]` |
| Unit/component | `pnpm test` | `[ ]` | `[suite/count]` |
| API integration/E2E | `pnpm --filter @drivex/api test:e2e` | `[ ]` | `[suite/count + DB evidence]` |
| Browser E2E | `pnpm test:e2e` | `[ ]` | `[scenario/count/trace]` |
| RBAC/ownership matrix | `[method]` | `[ ]` | `[matrix]` |
| Critical concurrency | `BR-03`, `BR-07`, `BR-08` scenarios | `[ ]` | `[counts/final DB state]` |
| Search performance | 10,000 listings + `EXPLAIN (ANALYZE, BUFFERS)` | `[ ]` | `[p95 method + plan]` |
| Responsive | `1440×900`, `375×812` | `[ ]` | `[screenshots/findings]` |
| Accessibility | Keyboard/focus/labels/modals | `[ ]` | `[findings]` |
| Clean runtime | Documented install → DB → migrate → seed → dev | `[ ]` | `[environment/log]` |
| Scope audit | No out-of-scope endpoint/table/feature | `[ ]` | `[audit]` |

> `BLOCKED`, `SKIPPED`, and `NOT RUN` never count as PASS for a mandatory gate.

---

## 4. Business-Rule Gate

| Rule | Result | Evidence / Defect |
| :--- | :--- | :--- |
| `BR-01` Public visibility | `[ ]` | `[ ]` |
| `BR-02` Listing/media validation | `[ ]` | `[ ]` |
| `BR-03` Individual quota/concurrency | `[ ]` | `[ ]` |
| `BR-04` Moderation/critical edits | `[ ]` | `[ ]` |
| `BR-05` Mandatory reasons | `[ ]` | `[ ]` |
| `BR-06` On-road estimator | `[ ]` | `[ ]` |
| `BR-07` Booking guard/concurrency | `[ ]` | `[ ]` |
| `BR-08` Atomic sale cascade | `[ ]` | `[ ]` |
| `BR-09` Auth/role separation | `[ ]` | `[ ]` |
| `BR-10` Soft deactivation | `[ ]` | `[ ]` |
| `BR-11` Wishlist | `[ ]` | `[ ]` |
| `BR-12` Formatting/localization | `[ ]` | `[ ]` |

---

## 5. Defect & Waiver Summary

| Severity | Open | Fixed—Pending Retest | Verified | Waived |
| :--- | ---: | ---: | ---: | ---: |
| Blocker | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| Critical | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| High | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| Medium | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| Low | `[ ]` | `[ ]` | `[ ]` | `[ ]` |

| Waiver ID | Defect | Risk Accepted | Approver | Mitigation | Target Fix | Expiry |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `[W-001]` | `[DEF-ID]` | `[risk]` | `[name/date]` | `[mitigation]` | `[version/date]` | `[date]` |

---

## 6. Verdict Rules

- `PASS`: all mandatory gates pass; no open Blocker/Critical; no unwaived High; evidence complete.
- `CONDITIONAL PASS`: no Blocker/Critical; remaining High/Medium issues are waived with owner, mitigation, target version, and expiry.
- `FAIL`: any Blocker/Critical remains; a critical contract/security/transaction rule fails; mandatory evidence is missing; or results are not reproducible.

**QA Verdict:** `[PASS | CONDITIONAL PASS | FAIL]`  
**Residual Risks:** `[summary]`  
**Required Follow-ups:** `[owner + target]`

---

## 7. Sign-off

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| QA / Test Lead | `[ ]` | `[ ]` | `[ ]` |
| Product Owner / Release Approver | `[ ]` | `[ ]` | `[ ]` |
| Tech Lead (acknowledgement) | `[ ]` | `[ ]` | `[ ]` |
