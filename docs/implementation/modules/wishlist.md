# Module Delivery: `wishlist`

## 1. Document Control

- **Module:** `wishlist`
- **Delivery Wave:** `M3`
- **Status:** `DONE — Awaiting Phase 3 review (E2E DB suite pending local PostgreSQL)`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-08`, `BR-11`
- **Related Screens / Modals:** `SCR-01`, `SCR-02`, `SCR-05`
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.7 (endpoints 28–30); `BRD` `BR-11`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /api/v1/wishlist` — Buyer-only paginated list of saved listings retaining current status (including `SOLD` badge per `BR-11`).
- `POST /api/v1/wishlist` — Buyer-only add `{ listingId }`; restricted to `AVAILABLE`/`RESERVED` (`409 INVALID_LISTING_STATE` otherwise); idempotent `200` on duplicate.
- `DELETE /api/v1/wishlist/:listingId` — Buyer-only idempotent removal.
- Frontend `SCR-05` wishlist view (`BuyerDashboardPage` at `/buyer`) and wishlist toggle buttons on `SCR-01` & `SCR-02`.

### 2.2. Explicit Non-Goals

- Buyer Appointments tab on `SCR-05` — deferred to `M4`.

---

## 3. Files Delivered

- `apps/api/src/modules/wishlist/wishlist.dto.ts`
- `apps/api/src/modules/wishlist/wishlist.service.ts`
- `apps/api/src/modules/wishlist/wishlist.controller.ts`
- `apps/api/src/modules/wishlist/wishlist.module.ts`
- `apps/api/src/app.module.ts`
- `apps/web/src/features/buyer/BuyerDashboardPage.tsx`
- `apps/web/src/components/layout/AppHeader.tsx`
- `apps/web/src/app/router.tsx`
