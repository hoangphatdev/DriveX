# Performance Report: DriveX v1.0 Public Search (`NFR-01`)

## 1. Document Control

- **Requirement:** `NFR-01` — public search/filter response `< 500 ms` at documented catalog scale
- **Date:** `2026-12-11`
- **Commit:** `39c4a90` + Phase 3 QA working-tree changes (DTO UUID fixes in `wishlist.dto.ts`, `admin.dto.ts`, `public-listing-query.dto.ts`)
- **Environment:** Local embedded PostgreSQL 16 on `localhost:5432`; API running from `pnpm dev` on `localhost:3000`
- **Dataset:** 10,000 generated listings (`title` prefix `QA PERF 10K`, seeded dealer seller, statuses `AVAILABLE`/`RESERVED`), then deleted
- **Result:** `PASS (local evidence)` — index scans used; API p95 `10 ms` over 20 samples

> This is local-host evidence on an embedded PostgreSQL instance. It proves the query/index design at the required 10k scale on this machine; CI/staging should repeat the same record when the DevOps pipeline exists.

---

## 2. Dataset

| Item | Value |
| :--- | :--- |
| Generated listings | 10,000 |
| Total listings during test | 10,013 (13 seed + 10,000 generated) |
| Public listings (`AVAILABLE`/`RESERVED`) | 10,008 |
| Distribution | Seeded makes/models/body types/provinces cycled; years `1995`–`2024`; prices `300M`–`~1B` VND; `search_text` populated |
| Cleanup | Marker listings deleted after the run; verified `0` remaining |

---

## 3. `EXPLAIN (ANALYZE, BUFFERS)` Results

Row estimates come from the local planner after `ANALYZE car_listings`.

| Query Shape | Execution Time | Index Scan | Seq Scan on `car_listings` |
| :--- | ---: | :--- | :--- |
| Newest + make/province/year/price/ODO/transmission/fuel filters (`LIMIT 20`) | `0.140 ms` | Yes — `Bitmap Index Scan` on province + `idx_listings_make_model`, then `Bitmap Heap Scan` | No |
| Price ascending, public only (`LIMIT 20`) | `0.066 ms` | Yes | No |
| Keyword `search_text ILIKE '%toyota%'` + newest (`LIMIT 20`) | `0.204 ms` | Yes | No |
| Filtered `count(*)` by make + public statuses | `0.635 ms` | Yes | No |

Representative plan excerpt (newest + filters):

```text
Limit  (cost=90.94..90.94 rows=2 width=62) (actual time=0.119..0.120 rows=0 loops=1)
  Buffers: shared hit=25
  ->  Sort  (cost=90.94..90.94 rows=2 width=62) (actual time=0.118..0.119 rows=0 loops=1)
        ->  Bitmap Heap Scan on car_listings
              Recheck Cond: ((province_id = ...) AND (make_id = ...)
                             AND (status = ANY ('{AVAILABLE,RESERVED}')))
              ->  BitmapAnd
                    ->  Bitmap Index Scan on car_listings_province_id_idx
                    ->  Bitmap Index Scan on idx_listings_make_model
Planning Time: 0.455 ms
Execution Time: 0.140 ms
```

Note: the highly selective make+province+all-filters combination matched `0` generated rows in this synthetic distribution; the planner still used bitmap index scans and executed in `0.140 ms`. The price-sort and keyword shapes returned rows via index scans.

---

## 4. API Timing (Live Server)

Endpoint: `GET /api/v1/listings?limit=20&makeId=<toyota>&provinceId=<first>&minYear=2005&minPrice=350000000&maxPrice=900000000&maxOdo=90000&transmission=AT&fuelType=GASOLINE`

| Metric | Value |
| :--- | ---: |
| Samples | 20 sequential requests |
| Median | `8 ms` |
| p95 | `10 ms` |
| Max | `44 ms` (first/warm-up request) |
| `NFR-01` target | `< 500 ms` |

Timings (ms): `44, 10, 9, 8, 8, 9, 8, 8, 8, 8, 9, 6, 8, 6, 9, 7, 8, 7, 7, 6`.

---

## 5. Verdict & Caveats

- **Verdict:** `PASS` for `NFR-01` on the local embedded PostgreSQL 16 environment at 10k scale.
- Indexes `idx_listings_public_newest`, `idx_listings_public_price`, `idx_listings_make_model`, `idx_listings_province`, and `idx_listings_search_trgm` are present from migrations and were used by the representative shapes.
- Caveats: single-host local run; synthetic uniform distribution; p95 computed from 20 sequential samples. Re-run in CI/staging with the DevOps pipeline and keep this report as the baseline record.
- Raw machine-readable output from the run was captured during execution at `/tmp/opencode/perf-results.json` (not committed); this document is the committed evidence record.
