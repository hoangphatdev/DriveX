# DriveX — Interactive UI Prototype

This directory contains the clickable, responsive MVP v1.0 UI Prototype for **DriveX** (Vietnam Used-Car Marketplace), built with **React + Vite + Tailwind CSS + Lucide React**.

## Quick Start

```bash
cd apps/prototype
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

To create a production build:

```bash
npm run build
```

## Prototype Walkthrough Guide

Use the **Prototype Role Switcher** bar at the very top of the page to switch instantly between actor perspectives:

1. **Guest / Registered Buyer (`SCR-01` → `SCR-05`)**
   - Filter vehicles by Keyword, Make/Model, Price Range (VNĐ), Year, Max ODO, Body Type, Transmission, Fuel Type, and Province.
   - Open any car (`SCR-02`) to test the **Vietnam On-Road Cost Estimator** across Hanoi, Ho Chi Minh City, Da Nang, and other provinces.
   - Click **Book Test Drive** (`MODAL-01`) on `Available` or `Reserved` vehicles; check **Saved & Appointments** (`SCR-05`) to see shortlisted `Sold` cars (with disabled booking CTA).
2. **Seller / Dealer (`SCR-06`, `SCR-07`, `SCR-03`)**
   - Manage inventory across `Draft`, `Pending Approval`, `Rejected` (with Admin feedback), `Available`, `Reserved`, and `Sold`.
   - Mark a vehicle as `Sold` (`MODAL-03`) to observe automatic search removal and automatic cancellation of `Pending` appointments.
   - Click **Post New Car** (`SCR-07`) to test dynamic Make → Model cascading and `3–15` photo validation.
3. **Platform Admin (`SCR-08`, `SCR-09`)**
   - Inspect `Pending Approval` listings and `Approve` or `Reject` (with mandatory reason) in `SCR-08`.
   - Manage Makes, Models (`Active`/`Inactive`), and Vietnam On-Road Fee rates in `SCR-09` — updates reflect immediately on `SCR-02` and `SCR-07`.

## Design & Product Traceability
* Design Tokens: `docs/design/design-tokens.md`
* Component Library: `docs/design/component-library.md`
* User Flows: `docs/design/user-flow.md`
* Screen Specifications: `docs/design/screen-spec.md`
* Locked MVP Scope: `docs/product/feature-list.md`
