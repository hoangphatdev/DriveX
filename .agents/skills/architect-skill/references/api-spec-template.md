# RESTful API Specification: DriveX

## 1. API Conventions & Security Standards

- **Base URL:** `/api/v1`
- **Content-Type:** `application/json` (except `POST /api/v1/uploads/car-images` using `multipart/form-data`)
- **Authentication (`NFR-03`):** Bearer JWT (`Authorization: Bearer <token>`) or HTTP-only Secure Cookie.
- **Standard Error Envelope:**
  ```json
  {
    "success": false,
    "error": {
      "code": "BUSINESS_RULE_VIOLATION",
      "message": "Human-readable error description",
      "details": []
    }
  }
  ```
- **Standard HTTP Status Codes:** `200 OK`, `201 Created`, `400 Bad Request` (validation), `401 Unauthorized`, `403 Forbidden` (RBAC violation), `404 Not Found`, `409 Conflict` (duplicate booking / state conflict).

---

## 2. Endpoint Catalog & RBAC Permissions

### Module 1: Authentication & Profile (`FR-01`)

| Method | Endpoint         | Allowed Roles   | Description & Business Rules                                                                               |
| :----- | :--------------- | :-------------- | :--------------------------------------------------------------------------------------------------------- |
| `POST` | `/auth/register` | `Public`        | Register account (`Buyer`, `IndividualSeller`, or `VerifiedDealer`). Reject duplicate email/phone (`409`). |
| `POST` | `/auth/login`    | `Public`        | Authenticate credentials and issue JWT + user profile payload.                                             |
| `GET`  | `/users/me`      | `Authenticated` | Fetch current authenticated user profile and role metadata.                                                |

### Module 2: Public Discovery & On-Road Cost (`FR-04`, `FR-05`)

| Method | Endpoint               | Allowed Roles | Description & Business Rules                                                                                                                                                                                                                                                  |
| :----- | :--------------------- | :------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/cars`                | `Public`      | Search & filter listings. **Enforces `BR-01`:** strictly returns `status IN ('Available', 'Reserved')`. Supports query params: `q`, `makeId`, `modelId`, `minPrice`, `maxPrice`, `minYear`, `maxYear`, `maxOdo`, `transmission`, `fuelType`, `city`, `sort`, `page`, `limit`. |
| `GET`  | `/cars/:id`            | `Public`      | Fetch full vehicle detail, image gallery, and seller card. If `Sold`, returns archived flag (`BR-01`).                                                                                                                                                                        |
| `GET`  | `/master-data/catalog` | `Public`      | Fetch active Makes, dependent Models, and Regional On-Road Fee Schedules (`BR-04`).                                                                                                                                                                                           |

### Module 3: Seller Inventory & Listing Lifecycle (`FR-02`, `FR-03`)

| Method  | Endpoint                  | Allowed Roles      | Description & Business Rules                                                                                                                                 |
| :------ | :------------------------ | :----------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`  | `/uploads/car-images`     | `Seller`, `Dealer` | Upload vehicle photos (`JPG/PNG/WEBP`, max `5MB`/file) and return hosted URLs (`BR-02`).                                                                     |
| `GET`   | `/seller/cars`            | `Seller`, `Dealer` | List all owned vehicles across all statuses (`Draft` to `Sold`) for `SCR-05`.                                                                                |
| `POST`  | `/seller/cars`            | `Seller`, `Dealer` | Create listing as `Draft` or `PendingApproval`. Validates 3–15 photos & specs (`BR-02`).                                                                     |
| `PATCH` | `/seller/cars/:id`        | `Seller`, `Dealer` | Edit owned listing. **Enforces `BR-03`:** reverts `Available` $\rightarrow$ `PendingApproval` if critical fields change.                                     |
| `PATCH` | `/seller/cars/:id/status` | `Seller`, `Dealer` | Transition status (`Available` $\leftrightarrow$ `Reserved`, or $\rightarrow$ `Sold`). **Enforces `BR-02` (3-car cap) & `BR-06` (atomic cancel on `Sold`).** |

### Module 4: Test-Drive Appointments & Saved Vehicles (`FR-06`)

| Method            | Endpoint                   | Allowed Roles      | Description & Business Rules                                                                              |
| :---------------- | :------------------------- | :----------------- | :-------------------------------------------------------------------------------------------------------- |
| `POST`            | `/cars/:id/appointments`   | `Buyer`            | Book test drive. **Enforces `BR-05`:** car must be `Available`, future date, no active duplicate booking. |
| `GET`             | `/buyer/appointments`      | `Buyer`            | Retrieve Buyer's test-drive appointments and cancellation reasons (`SCR-04`).                             |
| `PATCH`           | `/appointments/:id/cancel` | `Buyer`            | Cancel own `Pending` or `Confirmed` appointment.                                                          |
| `GET`             | `/seller/appointments`     | `Seller`, `Dealer` | Retrieve incoming test-drive requests for Seller's vehicles (`SCR-05`).                                   |
| `PATCH`           | `/seller/appointments/:id` | `Seller`, `Dealer` | Confirm, Reschedule (with `proposedDate`/`proposedTimeSlot`), or Decline request.                         |
| `POST` / `DELETE` | `/buyer/saved-cars/:carId` | `Buyer`            | Bookmark or remove saved vehicle (`SCR-04`).                                                              |

### Module 5: Admin Moderation & Master Data (`FR-07`, `FR-08`)

| Method           | Endpoint                               | Allowed Roles | Description & Business Rules                                                                                       |
| :--------------- | :------------------------------------- | :------------ | :----------------------------------------------------------------------------------------------------------------- |
| `GET`            | `/admin/cars/pending`                  | `Admin`       | List all `PendingApproval` listings for moderation queue (`SCR-06`).                                               |
| `POST`           | `/admin/cars/:id/approve`              | `Admin`       | Transition `PendingApproval` $\rightarrow$ `Available` (checks Individual Seller 3-car cap).                       |
| `POST`           | `/admin/cars/:id/reject`               | `Admin`       | Transition `PendingApproval` $\rightarrow$ `Rejected`. **Enforces `BR-07`:** non-empty `rejectionReason` required. |
| `POST` / `PATCH` | `/admin/master-data/makes`             | `Admin`       | Create/update standardized Vehicle Makes.                                                                          |
| `POST` / `PATCH` | `/admin/master-data/models`            | `Admin`       | Create/update dependent Vehicle Models.                                                                            |
| `PATCH`          | `/admin/master-data/fee-schedules/:id` | `Admin`       | Update regional Vietnam on-road tax and fee rates (`BR-04`).                                                       |

---

## 3. Sample Payload Contracts

### 3.1. `POST /api/v1/cars/:id/appointments` (Book Test Drive — `BR-05`)

- **Request Body:**
  ```json
  {
    "scheduledDate": "2026-12-12",
    "timeSlot": "09:00 - 11:00",
    "buyerPhone": "0905123456",
    "buyerNote": "I would like to inspect the service history and test drive."
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "data": {
      "id": "apt-98a12b34",
      "listingId": "car-77f90c12",
      "status": "Pending",
      "scheduledDate": "2026-12-12",
      "timeSlot": "09:00 - 11:00",
      "createdAt": "2026-12-04T08:30:00Z"
    }
  }
  ```
- **Conflict Response (`409 Conflict` — Duplicate Booking or Non-Available Car):**
  ```json
  {
    "success": false,
    "error": {
      "code": "BOOKING_NOT_ALLOWED",
      "message": "You already have an active test-drive request for this vehicle or the vehicle is no longer available."
    }
  }
  ```
