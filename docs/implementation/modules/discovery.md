# Module Delivery: `discovery` (public search, detail & on-road cost)

## 1. Document Control

- **Module:** `discovery` (`listings` public read + `on-road-cost`)
- **Delivery Wave:** `M3`
- **Status:** `DONE — Awaiting Phase 3 review (E2E DB suite pending local PostgreSQL)`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-06`, `FR-07`, `BR-01`, `BR-06`, `BR-12`, `NFR-01`
- **Related Screens / Modals:** `SCR-01`, `SCR-02`
- **Upstream Contract:** `docs/architecture/api-spec.md` §3.4–§3.6; `database-schema.md` §4–§5; `BRD` `BR-01`, `BR-06`, `BR-12`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /api/v1/listings` — public search (`AVAILABLE` and `RESERVED` only per `BR-01`), Vietnamese-unaccented keyword matching via `searchText`, filters (`makeId`, `modelId`, `bodyTypeId`, `provinceId`, `minPrice`, `maxPrice`, `minYear`, `maxYear`, `maxOdo`, `transmission[]`, `fuelType[]`), sorting (`newest`, `price_asc`, `price_desc`, `odo_asc`), pagination.
- `GET /api/v1/listings/:id` — public detail (`AVAILABLE`, `RESERVED`, `SOLD` readable; `DRAFT`/`PENDING_APPROVAL`/`REJECTED` restricted to owner/Admin with `403`), `canBook` true only for `AVAILABLE` (`BR-07`), `isSold` flag, `isWishlisted` for authenticated `BUYER`.
- `GET /api/v1/listings/:id/on-road-cost?provinceId=...` — server-side integer VND on-road cost calculation (`BR-06`), `2%` used-car transfer tax, `regional_fee_schedules` lookup with `fallbackApplied` + `disclaimer`.
- Frontend `SCR-01` (`MarketplacePage`) at `/` and `SCR-02` (`ListingDetailPage`) at `/listings/:id`.

### 2.2. Explicit Non-Goals

- Booking modal submission (`MODAL-01`, `POST /listings/:id/appointments`) — deferred to `M4`.
- 10,000-listing `EXPLAIN ANALYZE` performance benchmark — scheduled for `M5`.

---

## 3. Files Delivered

- `apps/api/src/common/decorators/optional-auth.decorator.ts`
- `apps/api/src/common/listing/listing-card.ts`
- `apps/api/src/common/utils/search-text.ts` & `search-text.spec.ts`
- `apps/api/src/modules/listings/dto/public-listing-query.dto.ts`
- `apps/api/src/modules/listings/listing-search.service.ts`
- `apps/api/src/modules/listings/on-road-cost.service.ts` & `on-road-cost.service.spec.ts`
- `apps/api/src/modules/listings/listings.controller.ts` (`PublicListingsController`)
- `apps/api/src/modules/listings/listings.module.ts`
- `apps/api/test/m3-discovery.e2e-spec.ts`
- `apps/web/src/features/listings/MarketplacePage.tsx`
- `apps/web/src/features/listings/ListingDetailPage.tsx`
- `apps/web/src/components/ui/CarCard.tsx`
- `e2e/discovery.spec.ts`
