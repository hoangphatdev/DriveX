# Module Delivery: `users`

## 1. Document Control

- **Module:** `users` (profile)
- **Delivery Wave:** `M1`
- **Status:** `DONE — Awaiting Phase 3 review`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-02`, `BR-09`
- **Related Screens / Modals:** `SCR-04` (profile view)
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.2, §3.3, §4; `database-schema.md` §4

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /me` — current user, province, and seller profile (never `password_hash`).
- `PATCH /me` — `fullName`, `phone`, `provinceId`; unique-phone enforcement.
- `PATCH /me/password` — current-password confirmation and minimum length 8.

### 2.2. Explicit Non-Goals

- Role changes, account deletion, admin user management, and email changes are not in the locked catalog.
- Province creation/flags belong to the admin module (`M4`); this module only validates an active province.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 5 | `GET` | `/api/v1/me` | Any authenticated | `200` | `401 UNAUTHENTICATED` | Includes `province` and `sellerProfile` |
| 6 | `PATCH` | `/api/v1/me` | Any authenticated | `200` | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `404 MASTER_DATA_NOT_FOUND`, `409 PHONE_ALREADY_EXISTS` | At least one field required |
| 7 | `PATCH` | `/api/v1/me/password` | Any authenticated | `200` | `400 VALIDATION_ERROR`, `401 INVALID_CURRENT_PASSWORD`, `401 UNAUTHENTICATED` | Revokes other sessions |

### 3.1. Response Shape (`GET /me`)

```json
{
  "id": "uuid",
  "fullName": "Minh Tuan Nguyen",
  "email": "tuan.nguyen@drivex.vn",
  "phone": "0908456789",
  "role": "BUYER",
  "province": { "id": "uuid", "name": "TP. Hồ Chí Minh" },
  "sellerProfile": null
}
```

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `users` | select/update | `phone` uniqueness enforced; `role` is never written by profile updates. |
| `provinces` | select | Must exist and be active for `provinceId`. |
| `refresh_tokens` | update | Password change revokes every active token except the caller’s current one. |

- Password hashing uses Argon2id.
- The `role` field is exposed only to reject requests that attempt to change it (`400 VALIDATION_ERROR`).

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-09` Role immutability | `UpdateProfileDto` rejects a non-empty `role`; service never updates it | API e2e `roleChange` |
| `BR-09` Unique phone / valid VN phone | DTO regex + `users.phone` unique constraint (`P2002` → `PHONE_ALREADY_EXISTS`) | API e2e `duplicatePhone` |
| `BR-09` Password strength | `newPassword` `@MinLength(8)`; current password verified with Argon2id | API e2e password tests |
| Province validity | Active province lookup; unknown → `404 MASTER_DATA_NOT_FOUND` | Covered by service guard |

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-04` profile view | `/profile` → `features/auth/ProfilePage.tsx` | `GET /me`, `PATCH /me`, `PATCH /me/password`, `GET /catalog/bootstrap` | loading / guest redirect / saving / success / error |
| Header identity | `components/layout/AppHeader.tsx` | auth context | role badge, profile link, logout, storefront link for sellers |

- The profile form pre-fills from `GET /me` and refreshes the auth context after saving.
- The password form requires confirmation and reports `INVALID_CURRENT_PASSWORD` verbatim.

---

## 7. Test Plan & Evidence

| Scenario | Expected | Evidence |
| :--- | :--- | :--- |
| Unauthenticated `/me` | `401 UNAUTHENTICATED` | API e2e |
| Profile update | `200`, updated full name/phone | API e2e |
| Attempt to change role | `400 VALIDATION_ERROR` | API e2e |
| Duplicate phone | `409 PHONE_ALREADY_EXISTS` | API e2e |
| Wrong current password | `401 INVALID_CURRENT_PASSWORD` | API e2e |
| New password required after change | Old password `401`; new password `200` | API e2e |
| Browser profile view + logout | Profile fields rendered; logout returns home | Playwright |

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `U-01` | Email change | Not exposed; changing the login identifier requires a future security workflow. |
| `U-02` | Password change keeps current session | Other refresh tokens are revoked; the caller’s refresh cookie stays valid. |
