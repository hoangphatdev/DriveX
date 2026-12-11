# Backup & Restore: DriveX

## 1. Document Control

- **Owner:** DevOps
- **Database:** PostgreSQL 16 (`drivex`)
- **Last Drill:** `[YYYY-MM-DD — or NOT RUN with scheduled date]`
- **Status:** `DRAFT | DRILLED | VERIFIED`

---

## 2. Backup Scope

| Asset | Method | Schedule / Trigger | Retention | Notes |
| :--- | :--- | :--- | :--- | :--- |
| PostgreSQL data | Managed snapshots/PITR (prod) or `pg_dump` (self-hosted) | `[daily + pre-deploy]` | `[policy]` | Primary recovery source |
| Uploaded media | Object-storage versioning or volume snapshot | `[policy]` | `[policy]` | `storage_key` rows are useless without objects |
| App artifacts | Immutable release artifacts/images | per release | keep last `N` releases | Enables rollback without rebuild |
| Config | Secret-store export procedure (names + rotation notes, **not values in git**) | per change | — | `.env.example` documents shape only |

Local dev embedded PostgreSQL (`.data/postgres`) is **not** a backup strategy; it is disposable development state.

---

## 3. Pre-Deploy Backup (required gate)

- [ ] Snapshot/backup ID recorded: `[ ]`
- [ ] Backup completed successfully at: `[time ICT]`
- [ ] Restore target identified (isolated database/host): `[ ]`
- [ ] Migration list for this release reviewed against the backup point: `[ ]`

---

## 4. Restore Drill Procedure

1. Provision an isolated PostgreSQL 16 database (never overwrite the source during a drill).
2. Restore the backup (`pg_restore` / snapshot clone / PITR to a timestamp).
3. Point a staging API instance at the restored DB with staging secrets.
4. Verify:
   - [ ] `GET /api/v1/health` → `200`, `database: "up"`.
   - [ ] Row counts for `users`, `car_listings`, `test_drive_appointments` match the backup point (record counts).
   - [ ] Catalog bootstrap returns master data.
   - [ ] A known listing detail and (if media is in scope) an uploaded image load correctly.
5. Record drill duration, data volume, and any procedure defects found.

---

## 5. Drill Log

| Date | Backup Point | Restore Target | Duration | Integrity Checks | Result | Operator |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `[ ]` | `[ID/time]` | `[host/db]` | `[ ]` | `[counts + smoke]` | `[PASS/FAIL/NOT RUN]` | `[ ]` |

---

## 6. Recovery Decision Guide

| Situation | Preferred Recovery |
| :--- | :--- |
| Bad deploy, schema compatible | Roll back artifact only (see deployment runbook §5) |
| Bad migration, data intact | Forward-fix migration; restore only if forward-fix is unsafe |
| Data corruption/loss | Restore pre-deploy backup/PITR, then replay-safe operations with PO approval |
| Media objects missing but DB rows present | Restore objects from versioning/snapshot; DB rows alone cannot reconstruct files |
