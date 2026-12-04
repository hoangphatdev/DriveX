# System Architecture Blueprint: DriveX

## 1. High-Level Container Architecture

```mermaid
flowchart TB
    subgraph Client["Client Layer (Responsive Web - 1440px / 375px)"]
        WebApp["DriveX Web Application\n(Buyer, Seller/Dealer & Admin Views)"]
    end

    subgraph Backend["Backend Application Layer (Modular Monolith REST API)"]
        Gateway["API Router & RBAC Guard Middleware"]
        AuthMod["Auth & User Profile Module"]
        ListingMod["Car Inventory & Moderation Module"]
        SearchMod["Search, Filter & Cost Estimator Module"]
        BookingMod["Test-Drive Appointment Module"]
        MasterMod["Master Data & Fee Schedule Module"]
    end

    subgraph Data["Persistence & Storage Layer"]
        RelDB[("Relational Database\n(PostgreSQL / MySQL)")]
        ObjStore[("Media Object Storage\n(Vehicle Photos 3-15/car)")]
    end

    WebApp -- "HTTPS / JSON (REST API)" --> Gateway
    WebApp -- "Multipart / Presigned Upload" --> ObjStore
    Gateway --> AuthMod
    Gateway --> ListingMod
    Gateway --> SearchMod
    Gateway --> BookingMod
    Gateway --> MasterMod

    AuthMod --> RelDB
    ListingMod --> RelDB
    SearchMod --> RelDB
    BookingMod --> RelDB
    MasterMod --> RelDB
```

---

## 2. Backend Module Responsibilities

- **`Auth & User Profile Module`:** Handles registration, login, password hashing, JWT issuance/refresh, and profile management (`FR-01`).
- **`Car Inventory & Moderation Module`:** Enforces listing validation (`BR-02`), individual seller active listing cap (`3` cars), re-approval reset on critical edits (`BR-03`), status lifecycle transitions (`FR-03`), and admin approve/reject workflows (`FR-07`, `BR-07`).
- **`Search, Filter & Cost Estimator Module`:** Executes indexed multi-criteria queries on `Available`/`Reserved` cars (`BR-01`, `FR-04`, `NFR-01`) and serves regional Vietnam on-road cost parameters (`BR-04`, `FR-05`).
- **`Test-Drive Appointment Module`:** Enforces booking eligibility and duplicate booking guards (`BR-05`), handles Seller confirm/reschedule/decline actions (`FR-06`), and executes atomic cancellation cascades when a vehicle sells (`BR-06`).
- **`Master Data & Fee Schedule Module`:** Manages vehicle Makes, dependent Models, and regional tax/fee schedules (`FR-08`).

---

## 3. Critical Sequence Flows

### 3.1. Atomic Vehicle Sale & Appointment Auto-Cancellation (`BR-06`, `NFR-04`)

```mermaid
sequenceDiagram
    actor Seller
    participant API as Listings API
    participant DB as Relational DB (ACID Tx)

    Seller->>API: PATCH /api/v1/cars/{id}/status { "status": "Sold" }
    API->>API: Verify JWT & Ownership (Seller == listing.seller_id)
    API->>DB: BEGIN TRANSACTION
    DB->>DB: UPDATE car_listings SET status = 'Sold' WHERE id = {id}
    DB->>DB: UPDATE test_drive_appointments SET status = 'Cancelled',<br/>cancellation_reason = 'Vehicle has been sold'<br/>WHERE listing_id = {id} AND status IN ('Pending', 'Confirmed', 'Rescheduled')
    DB->>API: COMMIT TRANSACTION (Return updated listing & cancelled count)
    API-->>Seller: 200 OK { listing, cancelledAppointmentsCount }
```

### 3.2. Critical Field Edit Re-Approval Trigger (`BR-03`)

```mermaid
sequenceDiagram
    actor Seller
    participant API as Listings API
    participant DB as Relational DB

    Seller->>API: PATCH /api/v1/cars/{id} (Updated Asking Price / ODO / Photos)
    API->>DB: SELECT * FROM car_listings WHERE id = {id}
    API->>API: Compare incoming payload against critical fields<br/>(make_id, model_id, year, odo, asking_price, images)
    alt Listing is 'Available' AND Critical Field Changed
        API->>DB: UPDATE car_listings SET ..., status = 'Pending Approval'
        API-->>Seller: 200 OK (Status reverted to 'Pending Approval')
    else Non-Critical Edit Only (e.g., description)
        API->>DB: UPDATE car_listings SET description = ... (Keep 'Available')
        API-->>Seller: 200 OK (Status remains 'Available')
    end
```
