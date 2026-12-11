# Module Delivery: `sellers` (storefront)

## 1. Document Control

- **Module:** `sellers`
- **Delivery Wave:** `M1`
- **Status:** `DONE — Awaiting Phase 3 review`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-03`, `BR-01`, `BR-12`
- **Related Screens / Modals:** `SCR-03` (storefront), `COMP-03` (car card)
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.2 (endpoints 8–9), §1.1–1.3; `database-schema.md` §4 (`users`, `seller_profiles`, `car_listings`)

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /sellers/:sellerId` — public storefront profile.
- `GET /sellers/:sellerId/listings` — public storefront inventory, paginated.
- Public visibility restricted to `AVAILABLE` and `RESERVED` listings (`BR-01`).
- Inactive sellers and non-seller accounts return `404`.
- Listing card projection: make/model/body type/province, primary image, photo count, seller summary, compact VND formatting inputs.

### 2.2. Explicit Non-Goals

- Seller listing creation/editing and lifecycle transitions belong to `M2` (inventory).
- Search/filter/sort across all sellers belongs to `M3` (`GET /listings`).
- No private statuses (`DRAFT`, `PENDING_APPROVAL`, `REJECTED`, `SOLD`) are exposed on the storefront.
- No storefront editing endpoint in v1; seller profile data is created at registration time.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 8 | `GET` | `/api/v1/sellers/:sellerId` | Public | `200` | `404 NOT_FOUND` | Inactive seller or non-seller → `404` |
| 9 | `GET` | `/api/v1/sellers/:sellerId/listings` | Public | `200` | `400 VALIDATION_ERROR`, `404 NOT_FOUND` | `page`/`limit` (`limit` ≤ 50) |

### 3.1. Storefront Response Shape

```json
{
  "id": "uuid",
  "name": "Saigon Premium Auto",
  "sellerType": "DEALERSHIP",
  "showroomName": "Saigon Premium Auto",
  "showroomAddress": "12 Nguyen Van Linh, District 7",
  "province": { "id": "uuid", "name": "TP. Hồ Chí Minh" },
  "phone": "0908123456",
  "bio": "Chuyên xe sang đã kiểm định.",
  "activeListingCount": 6
}
```

### 3.2. Listing Card Projection

`id`, `title`, `status`, `askingPrice` (number VND), `manufacturingYear`, `mileageOdo`, `transmission`, `fuelType`, `make`, `model`, `bodyType`, `province`, `primaryImageUrl`, `photoCount`, `seller { id, name, sellerType }`, `publishedAt`.

- `primaryImageUrl` is derived from the primary image (or first sorted image) via the storage service; `null` when no media exists.
- Ordering is `publishedAt DESC, createdAt DESC` for stable pagination.

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `users` | select | Must be `isActive = true` and role `INDIVIDUAL_SELLER` / `DEALER`. |
| `seller_profiles` | select | Provides `sellerType`, `showroomName`, `showroomAddress`, `bio`; must exist. |
| `car_listings` | count + findMany | Read in a single `$transaction` so `meta.total` and the page are consistent. |
| `listing_images` + `media_assets` | select | Primary image resolution + photo count. |

- No writes; this module is read-only.
- `activeListingCount` counts only `AVAILABLE` + `RESERVED`, matching the list query.

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-01` Public inventory excludes private statuses | `status: { in: ['AVAILABLE','RESERVED'] }` on count and page query | `m1-auth.e2e-spec.ts` seeded storefront test asserts every status is public and `meta.total === activeListingCount` |
| Storefront only for active sellers | `assertActiveSeller` filters `isActive`, role, and profile presence | API e2e `404` for unknown seller; seeded dealer resolves |
| `BR-12` Price formatting inputs | `askingPrice` returned as integer VND; UI formats compactly | `CarCard.test.tsx` asserts `685 triệu ₫` |
| Pagination guard | Shared `PaginationQueryDto` (`limit` ≤ 50) | API e2e `limit=51` → `400 VALIDATION_ERROR` |

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-03` storefront | `/sellers/:sellerId` → `features/sellers/StorefrontPage.tsx` | `GET /sellers/:id`, `GET /sellers/:id/listings` | loading / not found / loaded / load-more / error |
| `COMP-03` car card | `components/ui/CarCard.tsx` | `ListingCardDto` | image fallback, lifecycle badge, photo count |

- Header of the storefront shows dealership vs. individual iconography, province, address, phone, bio, and the active listing count.
- Listing grid is responsive (`sm:2`, `lg:3`) and paginates with a “Xem thêm xe” button.
- The page states explicitly that only `Đang bán` and `Đã giữ chỗ` cars are shown (`BR-01`).

---

## 7. Test Plan & Evidence

| Scenario | Expected | Evidence |
| :--- | :--- | :--- |
| Seeded dealership storefront | `200`, name/type/province, `activeListingCount > 0` | API e2e passed |
| Storefront inventory | `200`, every status public, seller id matches, `meta.total` equals count | API e2e passed |
| Unknown seller | `404` | API e2e passed |
| Pagination limit `51` | `400 VALIDATION_ERROR` | API e2e passed |
| Browser storefront | Dealer profile link opens `/sellers/:id`, cards render, no `Đã bán` | Playwright passed |
| Car card | Lifecycle label + compact price + ODO render | Vitest passed |

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `S-01` | Storefront lookup uses seller `userId` rather than `storefrontSlug` | The API contract uses `:sellerId`; slugs remain stored for future public routing. |
| `S-02` | No storefront edit UI in M1 | Profile editing is limited to `fullName`/`phone`/`province` per `FR-02`; showroom details are set at registration. |
| `S-03` | Seeded listings have no media (`F-01`) | Card shows the gradient fallback and hides the photo-count badge when `photoCount = 0`; media arrives in `M2`. |
