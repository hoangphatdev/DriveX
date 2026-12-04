# Technology Stack & Architecture Decisions: DriveX

## 1. Document Control & Overview

- **Project Name:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Architecture Version:** v1.0 (MVP Baseline)
- **Upstream References:**
  - Business Requirements: `docs/planning/brd.md`, `docs/planning/traceability-matrix.md`
  - UI/UX Design: `docs/design/screen-spec.md`, `docs/design/design-tokens.md`
  - Product Decisions: `docs/product/decision-log.md`

---

## 2. Approved Technology Stack

| Layer                    | Selected Technology                       | Version / Spec              | Primary Justification                                                                  |
| :----------------------- | :---------------------------------------- | :-------------------------- | :------------------------------------------------------------------------------------- |
| **Frontend Web App**     | `[e.g., Next.js / React + Vite]`          | `[e.g., v14+ / TypeScript]` | Responsive web support (`NFR-02`), fast client filtering, strong type safety           |
| **Styling & UI**         | `[e.g., Tailwind CSS + Lucide Icons]`     | `[e.g., v3.4+]`             | Direct alignment with `docs/design/design-tokens.md` and `apps/prototype/`             |
| **Backend API**          | `[e.g., Node.js + NestJS / Express]`      | `[e.g., Node 20 LTS / TS]`  | Modular architecture separating Auth, Inventory, Search, Booking, and Admin            |
| **Database Engine**      | `[e.g., PostgreSQL]`                      | `[e.g., v16+]`              | ACID transactions for `BR-06` cascade updates and composite B-tree indexing (`NFR-01`) |
| **ORM & Migrations**     | `[e.g., Prisma ORM]`                      | `[e.g., v5+]`               | Type-safe schema modeling, declarative migrations, and transaction API                 |
| **Authentication**       | `[e.g., JWT (HTTP-only Cookie) + bcrypt]` | `[RFC 7519]`                | Stateless role-based access control (`NFR-03`) across 5 DriveX actor roles             |
| **Media / File Storage** | `[e.g., Cloudinary / S3 / Local Storage]` | `[JPG/PNG/WEBP <= 5MB]`     | Stores 3–15 vehicle photos per listing (`BR-02`) with CDN thumbnail delivery           |
| **Repository Structure** | `[e.g., Monorepo: apps/web & apps/api]`   | `[pnpm / npm workspaces]`   | Shared TypeScript DTOs/types and validation schemas between FE and BE                  |

---

## 3. Architecture Decision Records (ADRs)

### `ADR-01`: Modular Monolith Architecture for MVP v1.0

- **Context:** DriveX v1.0 requires rapid delivery with strict ACID consistency when transitioning car status to `Sold` and auto-cancelling pending test drives (`BR-06`, `NFR-04`).
- **Decision:** Build the backend as a **Modular Monolith** with cleanly decoupled domain modules (`auth`, `users`, `catalog`, `listings`, `bookings`, `admin`) backed by a single relational database.
- **Consequences:** Eliminates distributed transaction complexity while maintaining clean module boundaries for future extraction in v2.0.

### `ADR-02`: Database-Backed Regional On-Road Fee Schedules (`BR-04`)

- **Context:** Vietnam used-car on-road costs depend on a 2% registration tax plus regional plate, inspection, and civil insurance fees managed by Platform Admins (`FT-10`).
- **Decision:** Store fee schedules in a `regional_fee_schedules` table exposed via a public read endpoint (`GET /api/v1/master-data/fee-schedules`) and an admin update endpoint, rather than hardcoding constants in frontend code.
- **Consequences:** Admins can update regional fees dynamically without redeploying frontend or backend code.

### `ADR-03`: Composite Indexing for Sub-500ms Multi-Criteria Search (`NFR-01`)

- **Context:** Buyers filter active vehicles by status, make, model, price range, manufacturing year, ODO, transmission, fuel type, and city.
- **Decision:** Create targeted composite B-tree indexes leading with `status` on `car_listings` so `Available`/`Reserved` queries execute in `< 500ms` without external search engine overhead in v1.0.
- **Consequences:** Fast, predictable query latency up to 10,000+ listings with zero extra infrastructure dependencies.
