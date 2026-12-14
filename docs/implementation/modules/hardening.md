# Module Delivery: V4 Hardening & Release

## 1. Document Control

- **Module:** `hardening` (cross-cutting release quality, no new domain table/endpoint)
- **Delivery Wave:** `V4`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-14`
- **Related Requirements:** `BL-19`, `NFR-03`, `NFR-07`, `NFR-08`, `NFR-09`, `NFR-10`
- **Upstream Contract:** `docs/quality/defect-log.md` residuals, `docs/devops/infrastructure-baseline.md` §8, `docs/implementation/implementation-plan.md` Part II

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- Auth `429` rate-limit assertion in API e2e (`NFR-03`).
- Browser-driven seller status mutation and admin report-triage/approval journeys.
- Automated accessibility/overflow sweep at `375×812` across guest and authenticated screens (`NFR-09`).
- Container image-size budget documented and enforced in the CI Docker deploy drill (`NFR-10`).
- Vite `manualChunks` so no JS chunk exceeds the 500 kB warning threshold.
- Full release gate re-run and v1.1 implementation report/sign-off.

### 2.2. Explicit Non-Goals

- No new product feature, endpoint, table, or role.
- No manual WCAG 2.2 AA audit with external tooling (documented residual).
- No production deployment; canonical Docker verify remains a hosted-CI signal.
- No `apps/prototype/` edits.

---

## 3. Changes Delivered

| Item | Implementation | Evidence |
| :--- | :--- | :--- |
| Auth `429` | `apps/api/test/v4-rate-limit.e2e-spec.ts` overrides `AUTH_RATE_LIMIT=3` before importing `AppModule`, sends 4 bad logins, asserts `429 RATE_LIMITED` | API e2e PASS |
| Seller browser journey | `e2e/hardening.spec.ts` logs in dealer, clicks `Giữ chỗ` → `Bỏ giữ chỗ` and asserts both states | Playwright PASS |
| Admin browser journey | Same spec creates an OPEN report, logs in Admin, clicks `Gửi lại duyệt` then `Duyệt tin` through the UI | Playwright PASS (twice, fixture-independent) |
| A11y/overflow sweep | Same spec checks every visible control has an accessible name (including nested `img[alt]`), every visible `img` has `alt`, and no horizontal overflow at `375px` on `/`, `/auth`, `/compare`, detail, `/buyer`, `/admin`, `/admin/reports` | Playwright PASS |
| CarCard label fix | Added `aria-label="Xem chi tiết …"` to thumbnail link (placeholder has no image alt) | Sweep passed after fix |
| Image budget | `docs/devops/infrastructure-baseline.md` §8 (api ≤600 MiB, web ≤150 MiB) + CI step using `docker compose images -q` / `docker image inspect` | CI-enforced; local daemon unavailable |
| JS chunk split | `apps/web/vite.config.ts` `manualChunks`: react-vendor 312.26 kB, index 175.19 kB, icons 15.22 kB, vendor 3.61 kB — no >500 kB warning | `pnpm build` PASS |

---

## 4. Quality Gates (final release run)

| Gate | Result |
| :--- | :--- |
| `pnpm typecheck` | PASS (shared + api + web) |
| `pnpm lint` | PASS |
| `pnpm build` | PASS — 1626 modules; largest JS chunk 312.26 kB / gzip 99.44 kB |
| `pnpm test` | PASS — API 7 suites / 23 tests, web 3 files / 5 tests |
| `pnpm --filter @drivex/api test:e2e` | PASS — 9 suites / 47 tests |
| `pnpm test:e2e` | PASS — 29 Playwright tests (run twice consecutively) |
| `NFR-07` comparison latency | 21 ms (< 500 ms) |
| `NFR-08` alert latency | 41 ms (≤ 60 s) |
| Docker image budget | CI-enforced; hosted deploy drill is release evidence (local daemon unavailable) |

---

## 5. Residual / Follow-ups

- Full WCAG 2.2 AA manual audit (colour contrast, screen-reader walkthrough) remains a pre-public-launch task; the automated sweep covers names, alt text and overflow only.
- Hosted CI run after these changes must pass the new image-size step; no Docker daemon locally.
- `ts-jest` emits non-fatal `allowJs` warnings for compiled `@drivex/shared/dist/*.js`; kept as-is to avoid unrelated config churn.

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-14`
