# Deployment Runbook: DriveX `[Release]`

## 1. Document Control

- **Release:** `[vX.Y.Z]`
- **Target Commit / Artifact:** `[SHA / image digest]`
- **Target Environment:** `[staging / production]`
- **QA Verdict:** `[PASS / CONDITIONAL PASS + waiver IDs]`
- **Operator:** `[name]` · **Approver:** `[name — required for production]`
- **Date:** `[YYYY-MM-DD]`

---

## 2. Pre-Deployment Checklist

- [ ] QA release gate verdict recorded for this exact commit (`docs/quality/release-gate.md`).
- [ ] CI pipeline green on the commit (typecheck, lint, build, unit, API e2e, browser e2e).
- [ ] Migration list reviewed (new files under `apps/api/prisma/migrations/`); expand/contract safety checked.
- [ ] Backup/snapshot taken or scheduled and verified restorable (see `backup-restore.md`).
- [ ] Secrets present in the target secret store (names checked, values never printed).
- [ ] Rollback artifact from the previous release identified and deployable.

---

## 3. Deployment Steps

1. Announce deployment window and freeze unrelated changes.
2. Promote the exact artifact/commit (build once; do not rebuild differently per environment).
3. Apply migrations with `pnpm db:deploy` (`prisma migrate deploy`). **Never** `db push` on shared environments.
4. Seed **only** if the environment policy allows it (staging/dev). Production: `SEED_DEMO=false`; bootstrap admin via secret-managed procedure if first deploy.
5. Start/restart API and web; confirm the process reports the expected version/commit.
6. Point/verify the public origin(s); confirm cookie/CORS topology (`ADR-13`) for the target domain.
7. Run smoke checks (§4). On failure: stop, capture logs, execute rollback (§5). Do not improvise fixes in production.

---

## 4. Smoke Checks

| Check | Command / URL | Expected |
| :--- | :--- | :--- |
| API health | `GET /api/v1/health` | `200`, `database: "up"` |
| Catalog bootstrap | `GET /api/v1/catalog/bootstrap` | `200`, makes/bodyTypes/provinces present |
| Web shell | `GET /` (web origin) | `200`, app HTML loads |
| Auth smoke | Login with a staging-only test account | `200` + `HttpOnly` cookies |
| Media smoke | `GET /uploads/<known-key>` (if object/persistent storage configured) | `200` image content type |

---

## 5. Rollback

**Rollback triggers:** health check failing after deploy, `5xx` spike on core routes, failed migrations with incompatible schema, smoke auth/catalog failures.

1. Stop promotion; preserve logs and the failed artifact digest.
2. Redeploy the previous artifact/commit.
3. Database: prefer forward-fix migrations. Only roll back schema if the migration is proven backward-compatible or a restore from the pre-deploy backup is formally approved.
4. Re-run smoke checks (§4) and confirm listings/appointments read/write on a staging-grade path.
5. Record the incident in `docs/devops/incident-response.md` style notes with timeline and follow-ups.

---

## 6. Execution Log

| Time (ICT) | Step | Actor | Result | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `[ ]` | Backup | `[ ]` | `[ ]` | `[snapshot/backup ID]` |
| `[ ]` | Migrate deploy | `[ ]` | `[ ]` | `[migration list]` |
| `[ ]` | Deploy artifact | `[ ]` | `[ ]` | `[digest]` |
| `[ ]` | Smoke checks | `[ ]` | `[ ]` | `[results]` |
| `[ ]` | Rollback (if any) | `[ ]` | `[n/a]` | `[reason]` |
