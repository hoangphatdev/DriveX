# DriveX

**DriveX** is a responsive web-based marketplace for buying and selling used cars in Vietnam. It is designed to make vehicle discovery more transparent, simplify seller inventory management, and centralize test-drive appointment requests.

> **Current repository status:** DriveX **v1.0 MVP is accepted and tagged `v1.0.0`**, and the **v1.1 additive release (`V0`–`V4`) is implemented with all gates green**: side-by-side vehicle comparison (`/compare`), buyer stale/fraud reporting with admin triage (`/admin/reports`), in-app price-drop alerts (`/buyer`), plus QA hardening (auth `429`, browser-driven seller/admin journeys, accessibility/overflow sweep, image-size budget). Release sign-off for v1.1 is pending; evidence lives in `docs/implementation/`.

## Table of Contents

- [Product Overview](#product-overview)
- [Target Users](#target-users)
- [MVP Features](#mvp-features)
- [Out of Scope](#out-of-scope)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Prototype Walkthrough](#prototype-walkthrough)
- [Product Documentation](#product-documentation)
- [AI Agent Skills](#ai-agent-skills)
- [Current Limitations](#current-limitations)
- [Roadmap](#roadmap)

## Product Overview

Vietnamese used-car buyers often face outdated listings, incomplete vehicle information, uncertainty about legal and inspection status, and difficulty estimating the total cost of putting a vehicle on the road. Sellers and dealerships, meanwhile, need a consistent way to publish inventory and manage prospective buyers' viewing requests.

DriveX addresses these problems through:

- Standardized used-car listings and vehicle specifications.
- Admin moderation before listings become publicly available.
- Search and multi-criteria filtering.
- A Vietnam on-road cost estimator with province-specific fee parameters.
- A buyer wishlist.
- Centralized viewing and test-drive appointment requests.
- Vehicle availability tracking across `Available`, `Reserved`, and `Sold` states.

**Product direction:** a hybrid marketplace supporting both dealership (B2C) inventory and individual seller (C2C) listings.

## Target Users

| User | Main needs |
|---|---|
| Guest | Browse, search, filter, and inspect vehicle listings |
| Registered Buyer | Save vehicles and submit viewing/test-drive requests |
| Individual Seller | Publish and manage personal used-car listings |
| Dealership / Showroom | Manage multiple vehicles and incoming buyer appointments |
| Platform Admin | Moderate listings and maintain vehicle master data and fee parameters |

## MVP Features

The v1.0 MVP focuses on lead generation and appointment booking. It does not process vehicle payments.

| Module | Capabilities |
|---|---|
| Account and profiles | Registration, login, role-based access, profile management, public seller/dealership storefront |
| Vehicle inventory | Standardized listing creation and editing, photo requirements, listing lifecycle management |
| Search and discovery | Keyword search, filters, sorting, vehicle detail pages |
| On-road cost estimation | Itemized estimated transfer and ownership-related fees based on province |
| Wishlist | Save and remove shortlisted vehicles |
| Appointment booking | Buyers request viewing/test-drive appointments; sellers manage requests |
| Admin moderation | Approve or reject listings with a reason |
| Master data | Manage makes, models, body types, provinces, and on-road fee parameters |

### Listing lifecycle

`Draft → Pending Approval → Available → Reserved → Sold`

Listings must pass admin moderation before being published as `Available`. Sold vehicles must not accept new test-drive requests; pending appointments are automatically cancelled when a vehicle is marked as sold.

## Out of Scope

The following are intentionally excluded from v1.0:

- Online deposits, escrow, and payment gateway integration.
- Native iOS and Android applications.
- Third-party physical vehicle inspection booking.
- New-car sales, live auctions, and AI-based vehicle valuation.
- In-app real-time messaging.
- Automated price-drop alerts and side-by-side vehicle comparison.

These items may be considered in later releases.

## Technology Stack

### Interactive prototype

- **React 18** — component-based UI.
- **Vite 6** — development server and build tooling.
- **Tailwind CSS 4** — utility-first styling.
- **Lucide React** — icons.
- **JavaScript (ES modules)**.

The prototype is located in `apps/prototype/`. Its current data is mock data held in client-side React state; a production backend, database, authentication service, and persistent file storage are not included in this prototype.

## Repository Structure

```text
DriveX/
├── .agents/
│   └── skills/
│       ├── architect-skill/
│       ├── ba-skill/
│       ├── design-skill/
│       ├── dev-skill/
│       └── po-skill/
├── apps/
│   ├── api/                  # NestJS 11 + Prisma 6 + PostgreSQL 16
│   │   ├── prisma/           # schema, migrations, seed, seed data
│   │   ├── src/              # common pipeline + modules (catalog, health)
│   │   └── test/             # Supertest e2e smoke tests
│   ├── web/                  # React 19 + Vite 7 + Tailwind 4
│   │   └── src/              # app shell, features, lib, components
│   └── prototype/            # read-only UI prototype (React 18, mock data)
├── packages/
│   └── shared/               # enums, constants, contracts, validation
├── docs/
│   ├── architecture/
│   ├── design/
│   ├── implementation/       # plan, standards, module evidence
│   ├── planning/
│   └── product/
├── e2e/                      # Playwright Chromium smoke test
├── scripts/dev-db.mjs        # embedded PostgreSQL fallback (no Docker)
├── docker-compose.yml
├── pnpm-workspace.yaml
└── README.md
```

- `.agents/skills/` contains role-specific instructions and resources for AI Agents.
- `apps/prototype/` contains the interactive UI prototype.
- `docs/product/` contains product vision, goals, personas, features, backlog, and roadmap.
- `docs/planning/` contains business and planning artifacts, including the BRD and traceability documents.
- `docs/design/` contains design tokens, component guidance, user flows, and screen specifications.
- `docs/architecture/` contains the technology stack, system architecture, database schema, and API specification.

## Getting Started

### Prerequisites

- **Node.js 20 LTS** (`engines` enforces `>=20 <21`).
- **pnpm 9** (`packageManager` pins `pnpm@9.15.9`).
- **PostgreSQL 16** via Docker Compose, or the embedded fallback for local machines without Docker.

### Setup the full-stack app

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Create local environment files (never commit them)
cp .env.example .env
cp .env.example apps/api/.env

# 3. Start PostgreSQL 16 — canonical path
docker compose up -d

#    …or, if Docker is unavailable on this machine:
#    pnpm db:local

# 4. Apply migrations (includes raw constraints/partial indexes) and seed
pnpm db:migrate
pnpm db:seed

# 5. Run API (3000) + web (5173) together
pnpm dev
```

- Web: <http://localhost:5173>
- API: <http://localhost:3000/api/v1>
- Health: <http://localhost:3000/api/v1/health>
- Catalog: <http://localhost:3000/api/v1/catalog/bootstrap>

The seed creates 63 provinces with fee schedules, the prototype vehicle catalog, 13 demo listings, and demo accounts (`BUYER`, `INDIVIDUAL_SELLER`, two `DEALER`, `ADMIN`). The development-only password is `DriveX@12345`.

### Quality gates

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm --filter @drivex/api test:e2e
pnpm test:e2e          # Playwright Chromium
pnpm build
```

### Preview the standalone prototype

The original UI prototype remains available and is independent of the workspace build:

```bash
cd apps/prototype
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## Prototype Walkthrough

Use the **role switcher** at the top of the prototype to inspect the experience from different perspectives.

### Guest / Buyer

1. Browse the marketplace and filter vehicles by keyword, make/model, price, year, mileage (ODO), body type, transmission, fuel type, and province.
2. Open a vehicle detail page.
3. Review vehicle information and estimate Vietnam on-road costs by province.
4. Sign in as a buyer to save vehicles and submit a test-drive request.
5. Review saved vehicles and appointment requests in the buyer dashboard.

### Seller / Dealership

1. Open the seller dashboard.
2. Create or edit a vehicle listing.
3. Use the Make → Model cascading selection in the listing form.
4. Save a draft or submit a listing for admin approval.
5. Manage inventory status and incoming appointment requests.
6. Mark a vehicle as sold and observe the prototype's pending-appointment cancellation behavior.

### Platform Admin

1. Open the moderation queue.
2. Review listings awaiting approval.
3. Approve a listing or reject it with a reason.
4. Open master-data management.
5. Manage vehicle makes, models, and province fee parameters.

The prototype is intended for workflow demonstration and UI validation. Its mock interactions do not persist to a server.

## Product Documentation

Start with these documents:

| Document | Description |
|---|---|
| [Product Vision](docs/product/product-vision.md) | Product problem, vision, and value proposition |
| [Product Goals & Scope](docs/product/product-goals-scope.md) | SMART goals, MVP boundaries, and constraints |
| [User Personas](docs/product/user-personas.md) | Buyer, seller/dealer, and admin personas |
| [Feature List](docs/product/feature-list.md) | Epics, feature IDs, and scope status |
| [User Stories](docs/product/user-stories.md) | User stories and acceptance-oriented requirements |
| [Product Backlog](docs/product/product-backlog.md) | Prioritized product work |
| [Roadmap](docs/product/roadmap.md) | MVP and post-MVP direction |
| [Decision Log](docs/product/decision-log.md) | Recorded product decisions |
| [Business Requirements Document](docs/planning/brd.md) | Business requirements and rules |
| [Traceability Matrix](docs/planning/traceability-matrix.md) | Links between goals, requirements, and implementation |
| [User Journey Map](docs/planning/user-journey-map.md) | User journey analysis |
| [User Story Map](docs/planning/user-story-map.md) | User activities and story breakdown |
| [Screen Specifications](docs/design/screen-spec.md) | Screen-level UI requirements |
| [User Flows](docs/design/user-flow.md) | Main interaction flows |
| [Design Tokens](docs/design/design-tokens.md) | Visual design foundations |
| [Component Library](docs/design/component-library.md) | Reusable UI component guidance |
| [Technology Stack](docs/architecture/tech-stack.md) | Approved stack, ADRs, and quality gates |
| [System Architecture](docs/architecture/system-architecture.md) | Modules, flows, security, and concurrency design |
| [Database Schema](docs/architecture/database-schema.md) | ERD, tables, constraints, indexes, and seed spec |
| [API Specification](docs/architecture/api-spec.md) | REST endpoints, RBAC, contracts, and error codes |
| [Implementation Plan](docs/implementation/implementation-plan.md) | Milestones, decisions, risks, and evidence |
| [Engineering Standards](docs/implementation/engineering-standards.md) | Binding coding, database, security, and testing conventions |
| [M0 Foundation Delivery](docs/implementation/modules/foundation.md) | Scope, contracts, tests, and evidence for the walking skeleton |

## AI Agent Skills

The repository includes role-based skills under `.agents/skills/`:

- **PO Skill** — supports product discovery, product definition, prioritization, and validation.
- **BA Skill** — supports business analysis and requirements elaboration.
- **Design Skill** — supports UX/UI design work based on product requirements and design artifacts.
- **Architect Skill** — supports technical architecture and engineering decisions.
- **Dev Skill** — supports full-stack implementation of the approved architecture, including the NestJS API, React SPA, PostgreSQL schema, shared contracts, tests, and release verification.
- **QA Skill** — supports independent quality assurance and test leadership, including traceability audits, risk-based API/UI/E2E/security/concurrency/performance testing, defect management, release gates, and evidence-based acceptance verdicts.
- **DevOps Skill** — supports reproducible delivery and operations, including CI/CD pipelines, Docker environments, environment/secret configuration, migration safety, deployment runbooks, backup/restore drills, observability, and rollback procedures.

Agents should use the existing product and planning documents as the source of truth. In particular, downstream design and engineering work must respect the locked v1.0 scope and must not introduce explicitly excluded features without an approved product decision.

## Current Limitations

- **v1.1 implementation is complete (`V0`–`V4`, gates green) and awaiting release sign-off.** A full manual WCAG 2.2 AA audit and a hosted Docker image-size check remain non-blocking follow-ups; v1.0 QA history is in `docs/quality/`.
- The marketplace prototype in `apps/prototype/` remains mock-data only and is not wired to the API.
- The production-shaped app exposes the full v1.0 endpoint surface in `docs/architecture/api-spec.md` (health, catalog, auth/profile, storefront, discovery/estimator, media, seller inventory, wishlist, appointments, admin).
- Local development may use the embedded PostgreSQL fallback when Docker is unavailable; release verification must confirm the canonical `docker compose up -d` path.
- Production integrations such as payment, notifications, external vehicle verification, and object-storage media are not implemented.

## Roadmap

- **v1.0 — MVP:** Validate the used-car discovery, moderated listing, cost estimation, wishlist, and appointment-booking workflows.
- **v1.1 — Optimization:** Consider vehicle comparison, stale/fraud reporting, price-drop notifications, and in-app messaging.
- **v2.0 — Expansion:** Consider online transaction capabilities, native mobile applications, new-car inventory, and third-party inspection services.

See [Product Roadmap](docs/product/roadmap.md) for the maintained roadmap and validation criteria.

---

## License

No license information is currently specified in this repository. All rights remain with their respective owners unless a license is added.
