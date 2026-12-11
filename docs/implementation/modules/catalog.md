# Module Delivery: `catalog` (public read)

## 1. Document Control

- **Module:** `catalog`
- **Delivery Wave:** `M1`
- **Status:** `DONE — Awaiting Phase 3 review`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-04`, `FR-06`, `FR-12` (public reads), `BR-02` (master-data validity inputs)
- **Related Screens / Modals:** `SCR-01`, `SCR-07`, estimator bootstrap; used by `SCR-04`
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.3 (endpoints 10–14); `database-schema.md` §3

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /catalog/bootstrap` — active makes (nested models), body types, provinces in one request.
- `GET /makes` — active makes only.
- `GET /makes/:makeId/models` — active models for an existing, active make.
- `GET /body-types` — active body types.
- `GET /provinces` — active provinces.
- Deterministic ordering via `sortOrder`, then `name`.

### 2.2. Explicit Non-Goals

- No public `?activeOnly=false`; inactive master data is admin-only (`M4`).
- No create/update/delete endpoints; those are `M4` admin master-data endpoints.
- No fee schedule reads here; estimator endpoints arrive in `M3`.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 10 | `GET` | `/api/v1/catalog/bootstrap` | Public | `200` | — | Single payload for the SPA shell |
| 11 | `GET` | `/api/v1/makes` | Public | `200` | — | Active makes only |
| 12 | `GET` | `/api/v1/makes/:makeId/models` | Public | `200` | `404 MASTER_DATA_NOT_FOUND` | Unknown/inactive make → `404` |
| 13 | `GET` | `/api/v1/body-types` | Public | `200` | — | Active body types |
| 14 | `GET` | `/api/v1/provinces` | Public | `200` | — | Active provinces |

### 3.1. Bootstrap Response Shape

```json
{
  "makes": [
    {
      "id": "uuid",
      "name": "Toyota",
      "slug": "toyota",
      "models": [{ "id": "uuid", "name": "Camry", "slug": "camry" }]
    }
  ],
  "bodyTypes": [{ "id": "uuid", "name": "SUV / Crossover", "slug": "suv-crossover" }],
  "provinces": [{ "id": "uuid", "name": "TP. Hồ Chí Minh", "code": "79" }]
}
```

- Only active records (`isActive = true`) are returned.
- Nested models are ordered by `sortOrder`, then `name`.

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `makes` | select | `isActive = true`; nested active models |
| `models` | select (nested) | Filtered by active make; ordered |
| `body_types` | select | `isActive = true` |
| `provinces` | select | `isActive = true` |

- Read-only; no transactions required.
- `listModels` first validates that the make exists and is active, returning `404 MASTER_DATA_NOT_FOUND` otherwise.

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-02` Master-data validity for listing creation | Public endpoints return only active records, so the seller DTO/UI cannot select inactive values | API e2e asserts 8 makes, 5 body types, 63 provinces |
| Unknown/inactive make | Explicit active-make lookup before model query | API e2e `MASTER_DATA_NOT_FOUND` |
| `FR-12` admin separation | No public inactive toggle | Contract matrix row 11 |

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| SPA bootstrap (home shell) | `features/catalog/use-catalog-bootstrap.ts` | `GET /catalog/bootstrap` | loading / loaded / error |
| `SCR-04` registration | `features/auth/AuthPage.tsx` (province select) | bootstrap provinces | populated select |
| `SCR-04` profile | `features/auth/ProfilePage.tsx` (province select) | bootstrap provinces | populated select |
| Home foundation page | `features/foundation/FoundationPage.tsx` | bootstrap | catalog summary cards |

- The SPA performs one bootstrap request per page load rather than five separate calls.
- A failed bootstrap degrades to an empty select and surfaces the error on the foundation page.

---

## 7. Test Plan & Evidence

| Scenario | Expected | Evidence |
| :--- | :--- | :--- |
| `GET /makes` | 8 active makes | API e2e passed |
| Models for Toyota | `Camry`, `Corolla Cross`, `Vios` in order | API e2e passed |
| `GET /body-types` | 5 records | API e2e passed |
| `GET /provinces` | 63 records | API e2e passed |
| Unknown make models | `404 MASTER_DATA_NOT_FOUND` | API e2e passed |
| Bootstrap in browser | Home page renders real catalog data | Playwright foundation test passed |

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `C-01` | No ETag/cache headers on public catalog yet | Correctness first; caching belongs to `M5` performance hardening. |
| `C-02` | `MakeSummaryDto` extended with nested models | Shared contract keeps `make` summaries and bootstrap models consistent. |
| `C-03` | Province fee data not exposed publicly | Fee schedules are admin/estimator scoped; added with `M3`/`M4`. |
