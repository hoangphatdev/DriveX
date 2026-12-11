# Module Delivery: `auth`

## 1. Document Control

- **Module:** `auth`
- **Delivery Wave:** `M1`
- **Status:** `DONE — Awaiting Phase 3 review`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-01`, `BR-09`, `NFR-03`
- **Related Screens / Modals:** `SCR-04` (auth view), `COMP-01` (header session state)
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.1, §3.1–3.2, §4, §5; `system-architecture.md` §5, §7.1; `database-schema.md` §4 (`users`, `seller_profiles`, `refresh_tokens`)

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `POST /auth/register` for `BUYER`, `INDIVIDUAL_SELLER`, `DEALER`; `ADMIN` is not self-registrable.
- `POST /auth/login`, `POST /auth/refresh` (rotation), `POST /auth/logout`.
- Argon2id password hashing, SHA-256 refresh-token hashing, HTTP-only cookie issuance.
- Refresh-token reuse detection with family revocation (`REFRESH_TOKEN_REUSED`).
- Dealership seller-profile creation in the same transaction as the user.
- Auth rate limiting (10 requests/min/IP by default; env-overridable for tests only).

### 2.2. Explicit Non-Goals

- No OAuth/social login, email verification, password reset email, or admin user management (not in the locked catalog).
- No `RESCHEDULED`-style token families beyond the documented rotation/reuse rule.
- No client-side storage of JWTs; cookies remain `HttpOnly`.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/api/v1/auth/register` | Public | `201` | `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`, `409 PHONE_ALREADY_EXISTS` | Sets access + refresh cookies |
| 2 | `POST` | `/api/v1/auth/login` | Public | `200` | `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`, `429 RATE_LIMITED` | Updates `last_login_at` |
| 3 | `POST` | `/api/v1/auth/refresh` | Refresh cookie | `200` | `401 UNAUTHENTICATED`, `401 REFRESH_TOKEN_REUSED`, `403 ACCOUNT_DISABLED` | Old token revoked; new pair issued |
| 4 | `POST` | `/api/v1/auth/logout` | Any authenticated | `200` | `401 UNAUTHENTICATED` | Revokes current refresh token; clears cookies |

### 3.1. Cookies

- `access_token`: JWT `sub/email/role`, `HttpOnly`, `SameSite=Lax`, `Path=/`, 15 minutes.
- `refresh_token`: opaque 384-bit value, `HttpOnly`, `SameSite=Lax`, `Path=/api/v1/auth`, 7 days.
- `Secure` is enabled when `COOKIE_SECURE=true` or `NODE_ENV=production`.
- Only the SHA-256 hex digest of the refresh token is persisted (`refresh_tokens.token_hash`).

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `users` | insert/select/update | Unique email + phone; email lower-cased (`users_email_lower_chk`). |
| `seller_profiles` | insert | Created for `INDIVIDUAL_SELLER`/`DEALER`; unique `storefront_slug`. |
| `refresh_tokens` | insert/update | Rotation writes `revoked_at` + `replaced_by_id` in one transaction. |

- **Registration transaction:** `users` + `seller_profiles` created atomically.
- **Rotation transaction:** conditional `updateMany` (`revoked_at IS NULL`) guarantees one winner; a concurrent/replayed use revokes all active tokens for the user.
- **Unique violations:** `P2002` mapped to `EMAIL_ALREADY_EXISTS` / `PHONE_ALREADY_EXISTS` (pre-check plus constraint backstop).

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-09` Roles immutable; dealer requires showroom fields; password ≥ 8; duplicate email/phone blocked | DTO (`@IsIn`, `@MinLength(8)`, VN phone regex), service, DB unique constraints | `m1-auth.e2e-spec.ts` (duplicate email/phone, dealer validation, `ADMIN` rejection, role-change rejection) |
| `BR-09` Password hashing | Argon2id (`argon2.hash(..., { type: argon2id })`) | Login/password-change tests |
| `BR-09` Session integrity | SHA-256 token hash, rotation, reuse revocation, logout revocation | Rotation/reuse + logout tests |
| `NFR-03` Auth rate limiting | `@Throttle` 10/min/IP on register/login/refresh | Runtime header `X-RateLimit-Limit: 10` |

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-04` auth view | `/auth` → `features/auth/AuthPage.tsx` | `POST /auth/login`, `POST /auth/register`, `GET /catalog/bootstrap` | idle / submitting / field error / API error / success redirect |
| Session shell | `features/auth/auth-context.ts`, `auth-provider.tsx`, `components/layout/AppHeader.tsx` | `GET /me`, `POST /auth/logout` | loading skeleton / guest / authenticated |

- Role selector reveals required dealership fields (`showroomName`, `showroomAddress`).
- No JWT is readable by JavaScript; the SPA relies on `credentials: 'include'`.
- All API error codes are surfaced with the documented message.

---

## 7. Test Plan & Evidence

| Scenario | Expected | Evidence |
| :--- | :--- | :--- |
| Register buyer | `201`, user payload, both cookies `HttpOnly` + `SameSite=Lax` | API e2e passed |
| Duplicate email / phone | `409` documented codes | API e2e passed |
| Dealer without showroom / `ADMIN` self-registration | `400 VALIDATION_ERROR` | API e2e passed |
| Invalid login | `401 INVALID_CREDENTIALS` | API e2e passed |
| Refresh rotation | New refresh cookie differs; old token `401 REFRESH_TOKEN_REUSED`; family revoked | API e2e passed |
| Logout | `200`, refresh token revoked | API e2e passed |
| Password change | Wrong current `401 INVALID_CURRENT_PASSWORD`; new password required afterwards | API e2e passed |
| Browser login/logout | Redirect to profile, role badge, logout to home | Playwright passed |

Commands: `pnpm --filter @drivex/api test:e2e` → 15 tests passed; `pnpm test:e2e` → 4 Playwright tests passed.

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `A-01` | Logout requires a valid access token | Follows the contract (“Any authenticated”); expired sessions can simply discard cookies client-side. |
| `A-02` | Password change revokes all other refresh tokens | Security-hardening choice; the current session is preserved when its refresh cookie is present. |
| `A-03` | Auth rate limit env override | `AUTH_RATE_LIMIT` exists only for automated tests; production default remains 10/min/IP. |
