# Incident Response: DriveX

## 1. Document Control

- **Owner:** DevOps (coordination) · QA (verification) · Dev (fixes) · PO (release decisions)
- **Status:** `DRAFT | APPROVED`
- **Last Reviewed:** `[YYYY-MM-DD]`

---

## 2. Severity Levels

| Severity | Definition | Examples | Response Target |
| :--- | :--- | :--- | :--- |
| `SEV1` | Service down or data loss/corruption risk | API `5xx` everywhere, DB unavailable, failed migration leaving schema inconsistent | Immediate; stop releases |
| `SEV2` | Core journey broken | Login fails, bookings fail, uploads fail, admin cannot moderate | Same-day mitigation |
| `SEV3` | Degraded but usable | Slow search, cosmetic UI defects, non-critical listing issues | Scheduled fix |

---

## 3. First-Response Checklist (15 minutes)

1. Confirm scope: `GET /api/v1/health`, web origin load, catalog bootstrap. Record exact responses and timestamps (ICT).
2. Check the last deployment/migration: commit, artifact digest, migration list, deploy log.
3. Check secrets presence **by name** only (JWT secrets, `DATABASE_URL`) — never print values.
4. Check database: connectivity, disk/volume health, recent migration state (`prisma migrate status` on shared envs is read-only).
5. Capture logs with `requestId`s; redact tokens/cookies/PII before sharing.
6. Decide: rollback (artifact) vs forward-fix vs restore (see `backup-restore-template.md` §6). Record the decision and approver.

---

## 4. Communication Template

```text
[SEV-2] DriveX <environment> incident — <started ICT>
Impact: <what users cannot do>
Status: investigating / mitigating / monitoring
Next update: <time>
Decision owner: <name>
```

Post-incident note must include: timeline, root cause, user/data impact, mitigation, preventive actions with owners and dates.

---

## 5. Rollback vs Forward-Fix Criteria

| Prefer Rollback When | Prefer Forward-Fix When |
| :--- | :--- |
| New artifact is unhealthy and previous artifact is compatible with current schema | Schema/data fix is small, tested, and safer than schema rollback |
| Migration was additive/backward-compatible | Migration already applied irreversible data changes |
| Smoke checks fail on core journeys | Defect is config-only (env/secret/CORS) and fixable without redeploy |

---

## 6. Post-Incident Log

| Date | Severity | Summary | Root Cause | Mitigation | Preventive Actions | Owner |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `[ ]` | `[SEV-x]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
