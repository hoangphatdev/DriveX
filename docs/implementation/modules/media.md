# Module Delivery: `media` (image upload & serving)

## 1. Document Control

- **Module:** `media`
- **Delivery Wave:** `M2`
- **Status:** `DONE — Awaiting Phase 3 review`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-04`, `NFR-05`
- **Related Screens / Modals:** `SCR-07` (`COMP-08` photo uploader), `SCR-06`, `SCR-08` thumbnails
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.5 (endpoints 18–19), §9; `database-schema.md` §4.9; `BRD` `BR-02`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `POST /api/v1/media/images` — multipart upload of 1–15 images, field name `images`.
- `DELETE /api/v1/media/images/:id` — owner-only deletion of an unattached (`PENDING`) asset.
- File validation: magic-byte sniffing for JPEG/PNG/WEBP, 5 MB/limit, max 15 files per request.
- Best-effort width/height extraction (PNG, JPEG, WEBP).
- Persist bytes through the existing `StorageService` abstraction (`LocalDiskStorage`) and metadata in `media_assets`.
- Serve uploaded files at `/uploads/*` in development through Nest static assets and the Vite proxy.
- Opportunistic cleanup of `PENDING` assets older than 24 hours per seller on each upload.

### 2.2. Explicit Non-Goals

- No image resizing, compression, watermarking, or CDN integration (not in MVP).
- No public upload endpoint; only sellers/dealers with an authenticated session.
- No media management screen; lifecycle is driven by `SCR-07`.
- No S3/cloud adapter; `ADR-05` allows the local adapter for the MVP.
- No virus scanning; magic bytes plus MIME allow-list is the accepted `NFR-05` baseline.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 18 | `POST` | `/api/v1/media/images` | Seller / Dealer | `201` `MediaAssetDto[]` | `400 VALIDATION_ERROR`, `403 NOT_RESOURCE_OWNER` (RBAC), `413 → 422 FILE_TOO_LARGE`, `422 TOO_MANY_FILES`, `422 UNSUPPORTED_MEDIA_TYPE` | `multipart/form-data`, field `images` |
| 19 | `DELETE` | `/api/v1/media/images/:id` | Seller / Dealer owner | `200 { deleted: true }` | `403 NOT_RESOURCE_OWNER`, `404 NOT_FOUND`, `409 MEDIA_ALREADY_ATTACHED` | Only `PENDING` assets may be deleted |

### 3.1. `MediaAssetDto`

```json
{
  "mediaId": "uuid",
  "url": "/uploads/2026/12/uuid.png",
  "mimeType": "image/png",
  "sizeBytes": 12345,
  "width": 800,
  "height": 600
}
```

- `url` is derived from `storageKey` at response time; only the key is stored.
- Client `Content-Type` headers are ignored for validation; the decoded bytes decide the MIME type.

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `media_assets` | insert | `ownerId`, `storageKey`, `mimeType`, `sizeBytes`, `width`, `height`, `status = PENDING` |
| `media_assets` | select/update | Listing attachment flips to `ATTACHED` (`listings` module) |
| `media_assets` | delete | Only owner + `PENDING`; disk file removed after the database row |
| disk storage | write/delete | `LocalDiskStorage` under `UPLOAD_DIR` (default `./uploads`) |

- Upload is sequential per file; if a later file fails, all files written in the request are removed (compensating cleanup) and no partial rows remain.
- Upload followed by listing attachment is **not** one transaction across requests; a `PENDING` asset is invisible until `POST /listings` or `PATCH /listings/:id` attaches it.
- `FOR UPDATE` is not needed: ownership and status checks are immutable for the upload path.

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-02` photos 3–15 | Enforced on listing create/submit/update by `listings` module; media accepts up to 15 files per upload | API e2e `IMAGE_COUNT_INVALID` |
| `NFR-05` safe uploads | Magic-byte sniffing, 5 MB file limit, 15 file limit, no trust in client MIME | Unit + API e2e |
| Ownership | `media_assets.ownerId` must equal the session user | API e2e cross-seller upload/attach |
| Attached immutability | `DELETE` rejects `ATTACHED` assets with `409` | Service behavior; covered by listing attach flow |
| Role guard | Controller-level `@Roles('INDIVIDUAL_SELLER', 'DEALER')` | API e2e buyer gets `403` |

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-07` photo uploader | `features/seller/ListingFormPage.tsx` | `POST /media/images`, `DELETE /media/images/:id` | uploading, count 0–15, size/type errors, primary photo selection |
| `SCR-06` thumbnail | `features/seller/SellerDashboardPage.tsx` | primary image URL from `SellerListingDto` | image / fallback car icon |
| `SCR-08` thumbnails (future) | — | Reuses `MediaAssetDto` URLs | — |

- The browser sends `FormData` through `apiUpload`, which omits the JSON `Content-Type` so the multipart boundary is generated correctly.
- Newly uploaded images are tracked with `isNew`; removing one before save calls `DELETE` to reclaim the unattached asset.
- Vite proxies `/uploads` to `http://localhost:3000` so `<img src>` works in development without CORS changes.

---

## 7. Test Plan & Evidence

| Scenario | Expected | Evidence |
| :--- | :--- | :--- |
| JPEG/PNG/WEBP sniffing + unknown bytes | Correct MIME / `null` | `image-validation.spec.ts` passed |
| Dimensions for PNG/JPEG/WEBP + truncated input | Correct / null without throwing | `image-validation.spec.ts` passed |
| Valid upload + static serving | `201`, URL `/uploads/...`, `GET` returns `image/png` | API e2e passed |
| Unsupported bytes labelled `image/png` | `422 UNSUPPORTED_MEDIA_TYPE` | API e2e passed |
| File > 5 MB | `422 FILE_TOO_LARGE` | API e2e passed |
| > 15 files | `422 TOO_MANY_FILES` | API e2e passed |
| Delete unattached asset, then delete again | `200`, then `404` | API e2e passed |
| Buyer upload | `403` | API e2e passed |
| Cross-seller media reuse on listing | `403 NOT_RESOURCE_OWNER` | API e2e passed |

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `MD-01` | Multer `413 Payload Too Large` is normalized to `422 FILE_TOO_LARGE` | Matches the API error contract and keeps the frontend error handling uniform. |
| `MD-02` | Orphan cleanup runs opportunistically on each seller upload, not as a scheduled job | No worker infrastructure in the MVP; the 24 h threshold is documented in `database-schema` §4.9. Upload also triggers cleanup so stale `PENDING` rows do not grow indefinitely in normal use. |
| `MD-03` | Dimensions are best-effort and nullable | They are informational only; rejecting a file because a dimension could not be parsed would harm usability without a security benefit. |
| `MD-04` | No image processing pipeline | Explicitly out of scope for v1.0; `NFR-05` only requires type/size safety. |
