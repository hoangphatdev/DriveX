# DriveX

**Sàn giao dịch ô tô đã qua sử dụng tại Việt Nam — minh bạch thông tin xe, kiểm duyệt tin đăng, dự toán chi phí lăn bánh theo tỉnh, đặt lịch lái thử, đặt cọc giữ xe sandbox và trao đổi mua bán theo thời gian thực.**

[![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-9.15.9-F69220?logo=pnpm&logoColor=white)](#yêu-cầu-tiên-quyết)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](#database-và-migrations)
[![Phiên bản](https://img.shields.io/badge/release-v2.0.0-2ea44f)](#tính-năng-theo-phiên-bản)

> **Trạng thái phát hành:** DriveX **v1.0 (`v1.0.0`)**, **v1.1 (`v1.1.0`)** và **v2.0 (`v2.0.0`)** đều đã được nghiệm thu (QA PASS, toàn bộ quality gate xanh). Bằng chứng nghiệm thu nằm trong [`docs/implementation/`](docs/implementation/) và [`docs/quality/`](docs/quality/).

## Mục lục

- [Tổng quan](#tổng-quan)
- [Người dùng mục tiêu](#người-dùng-mục-tiêu)
- [Tính năng theo phiên bản](#tính-năng-theo-phiên-bản)
- [Kiến trúc hệ thống](#kiến-trúc-hệ-thống)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Yêu cầu tiên quyết](#yêu-cầu-tiên-quyết)
- [Cài đặt và chạy ứng dụng](#cài-đặt-và-chạy-ứng-dụng)
- [Biến môi trường](#biến-môi-trường)
- [Tài khoản demo](#tài-khoản-demo)
- [Giao diện web](#giao-diện-web)
- [API tổng quan](#api-tổng-quan)
- [Quy tắc nghiệp vụ cốt lõi](#quy-tắc-nghiệp-vụ-cốt-lõi)
- [Prototype độc lập](#prototype-độc-lập)
- [Kiểm thử và chất lượng](#kiểm-thử-và-chất-lượng)
- [Database và migrations](#database-và-migrations)
- [Docker cho production-like](#docker-cho-production-like)
- [CI/CD](#cicd)
- [Tài liệu dự án](#tài-liệu-dự-án)
- [Quy trình phát triển với AI Agent Skills](#quy-trình-phát-triển-với-ai-agent-skills)
- [Hạn chế hiện tại](#hạn-chế-hiện-tại)
- [Lộ trình phát triển](#lộ-trình-phát-triển)
- [Xử lý lỗi thường gặp](#xử-lý-lỗi-thường-gặp)
- [Đóng góp](#đóng-góp)
- [Giấy phép](#giấy-phép)

---

## Tổng quan

Thị trường ô tô đã qua sử dụng tại Việt Nam tồn tại nhiều bất cập: tin đăng lỗi thời hoặc thiếu thông tin xe, khó xác minh tình trạng pháp lý/công nghệ của xe, và người mua khó tự ước tính tổng chi phí để xe được phép lưu thông (phí trước bạ, biển số, đăng kiểm, bảo hiểm...). Ở chiều ngược lại, người bán cá nhân và showroom cần một kênh đăng tin chuẩn hoá, quản lý tồn kho nhất quán và tiếp nhận yêu cầu xem xe/lái thử tập trung.

**DriveX** giải quyết các vấn đề trên bằng một nền tảng web responsive, trong đó:

- Tin đăng xe được **chuẩn hoá thông số** (hãng, mẫu xe, kiểu thân xe, hộp số, nhiên liệu, tỉnh thành...) và bắt buộc qua **kiểm duyệt của Admin** trước khi hiển thị công khai.
- Người mua tìm kiếm, lọc đa tiêu chí và **dự toán chi phí lăn bánh theo tỉnh** với biểu phí chi tiết theo từng tỉnh/thành.
- Người bán quản lý vòng đời tin đăng `Draft → Pending Approval → Available → Reserved → Sold`, yêu cầu ảnh xe tối thiểu và xử lý lịch hẹn xem xe/lái thử.
- Từ v2.0, giao dịch được bảo vệ bởi **đặt cọc hoàn lại qua escrow ledger (sandbox)**, **đặt lịch kiểm định xe bên thứ ba** và **chat realtime theo từng tin đăng**, kèm cổng xác thực KYC cho showroom và báo cáo phễu chuyển đổi cho dealer.

**Định hướng sản phẩm:** marketplace lai (hybrid) — hỗ trợ đồng thời tồn kho của đại lý/showroom (B2C) và người bán cá nhân (C2C).

## Người dùng mục tiêu

| Người dùng                                | Vai trò             | Nhu cầu chính                                                                                                                                    |
| ----------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Guest** (khách chưa đăng nhập)          | —                   | Duyệt, tìm kiếm, lọc và xem chi tiết tin đăng công khai                                                                                          |
| **Buyer** (người mua)                     | `BUYER`             | Lưu xe yêu thích (wishlist), ước tính chi phí lăn bánh, đặt lịch xem/lái thử, đặt cọc, đặt kiểm định, chat với người bán, nhận cảnh báo giảm giá |
| **Individual Seller** (người bán cá nhân) | `INDIVIDUAL_SELLER` | Đăng và quản lý tối đa 3 tin đang hiển thị, xử lý lịch hẹn                                                                                       |
| **Dealer / Showroom** (đại lý)            | `DEALER`            | Quản lý nhiều xe không giới hạn, xác thực KYC để nhận cọc, theo dõi phễu lượt xem → đặt lịch → cọc                                               |
| **Platform Admin** (quản trị viên)        | `ADMIN`             | Kiểm duyệt tin đăng, xử lý báo cáo tin sai/lừa đảo, duyệt KYC, giải phóng/hoàn cọc trên dispute console, quản lý master data và biểu phí         |

## Tính năng theo phiên bản

### v1.0 — MVP (tag `v1.0.0`, đã nghiệm thu)

Vòng lặp cốt lõi của marketplace: người bán đăng tin chuẩn hoá → Admin kiểm duyệt 100% → người mua tìm xe, ước tính chi phí, lưu yêu thích và đặt lịch lái thử → người bán xác nhận lịch hẹn và duy trì trạng thái xe.

| Module              | Khả năng                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Tài khoản & hồ sơ   | Đăng ký/đăng nhập, phân quyền theo vai trò (RBAC), quản lý hồ sơ, storefront công khai của người bán/showroom      |
| Kho xe & tin đăng   | Tạo/sửa tin đăng chuẩn hoá (Make → Model cascading), yêu cầu ảnh, quản lý vòng đời tin                             |
| Tìm kiếm & khám phá | Tìm theo từ khoá, lọc đa tiêu chí (giá, năm, ODO, kiểu thân, hộp số, nhiên liệu, tỉnh), sắp xếp, trang chi tiết xe |
| Dự toán lăn bánh    | Ước tính chi tiết từng khoản phí chuyển nhượng/sở hữu theo tỉnh                                                    |
| Wishlist            | Lưu/bỏ lưu xe yêu thích                                                                                            |
| Đặt lịch xem xe     | Người mua đặt lịch lái thử; người bán quản lý yêu cầu                                                              |
| Kiểm duyệt Admin    | Duyệt hoặc từ chối tin đăng kèm lý do                                                                              |
| Master data         | Quản lý hãng, mẫu xe, kiểu thân xe, tỉnh thành và biểu phí lăn bánh                                                |

### v1.1 — Conversion, Trust & Retention (tag `v1.1.0`, đã nghiệm thu)

Nâng cấp additive trên v1.0 (không phá vỡ contract cũ), tập trung tăng tốc độ quyết định mua, độ tin cậy và khả năng giữ chân người mua:

- **So sánh xe song song** 2–3 xe công khai tại `/compare`, kèm chi phí lăn bánh trên cùng một tỉnh (`FT-08`).
- **Báo cáo tin stale/lừa đảo** (`STALE_SOLD`, `WRONG_SPECS`, `SUSPECTED_FRAUD`) và hàng đợi xử lý của Admin trong 24h có audit trail (`FT-15`).
- **Cảnh báo giảm giá trong ứng dụng** cho xe trong wishlist khi người bán hạ giá (`FT-09`) — giá sửa vẫn phải qua kiểm duyệt lại trước khi cảnh báo phát sinh.
- Tăng cường chất lượng: rate-limit 429 cho auth, journey trình duyệt cho seller/admin, audit WCAG tự động. (`BL-19`)

### v2.0 — Transaction, Trust & Communication (tag `v2.0.0`, đã nghiệm thu)

Đóng khoảng trống giao dịch và niềm tin trên nền v1.1 (`DEC-14`, Option A):

- **Đặt cọc giữ xe hoàn lại với escrow ledger** (`FT-17`): cọc 5% giá xe (giới hạn theo cấu hình), giữ 48h, sổ cái append-only `escrow_ledger_entries`, webhook sandbox exactly-once, giải phóng/hoàn cọc qua dispute console của Admin. Chỉ Buyer mới đặt cọc; chỉ Dealer đã KYC mới nhận được cọc; không lưu dữ liệu thẻ (`DEC-16`).
- **Đặt lịch kiểm định xe bên thứ ba** (`FT-18`): đặt kiểm định cho tin đã có cọc, ghi kết quả có cấu trúc `PASS`/`FAIL` (Admin-mediated, inspector không có tài khoản người dùng trong v2.0).
- **Dealer KYC gate** (`FT-19`): showroom phải được duyệt KYC (`NOT_SUBMITTED → PENDING → VERIFIED/REJECTED`) trước khi nhận tiền cọc escrow.
- **Chat realtime theo tin đăng** (`FT-12`): WebSocket namespace `/chat` qua Socket.IO, thread gắn với từng listing, xác thực bằng cookie JWT ngay từ handshake.
- **Dealer funnel analytics** (`FT-16`): theo dõi lượt xem tin (`listing_views`) và phễu xem → đặt lịch → cọc tại dashboard người bán.

### Ngoài phạm vi (chưa triển khai)

- Ứng dụng native iOS/Android.
- Kho xe mới (New Car, `FT-20`) và bộ tính trả góp EMI (`FT-21`) — dự kiến **v2.1** theo `DEC-15`.
- Thanh toán mua xe toàn trình và cổng thanh toán thật (v2.0 chỉ có sandbox adapter, không xử lý dữ liệu thẻ).
- Đấu giá trực tiếp, định giá xe bằng AI, gửi email/push notification bên ngoài ứng dụng.

## Kiến trúc hệ thống

DriveX là **pnpm monorepo** theo mô hình **modular monolith**: một NestJS API phục vụ toàn bộ nghiệp vụ, một React SPA cho giao diện, và một package dùng chung (`@drivex/shared`) chứa enum, hằng số, contract và validation dùng cho cả hai phía. Mọi thay đổi từ v1.1/v2.0 đều là **additive** — contract, bảng và endpoint cũ giữ nguyên, chỉ thêm mới.

```mermaid
flowchart LR
    subgraph Client["Trình duyệt"]
        WEB["apps/web<br/>React 19 SPA"]
    end

    subgraph Server["Máy chủ ứng dụng"]
        API["apps/api<br/>NestJS 11 modular monolith"]
        SHARED["packages/shared<br/>enums · contracts · validation"]
        API -.-> SHARED
        WEB -.-> SHARED
    end

    DB[("PostgreSQL 16<br/>Prisma 6 · 21 models")]
    UPLOAD[("Ổ đĩa cục bộ<br/>UPLOAD_DIR")]

    WEB -->|"REST /api/v1<br/>JWT cookie + CSRF tùy chọn"| API
    WEB -->|"WebSocket /chat<br/>Socket.IO"| API
    API --> DB
    API --> UPLOAD
```

### Modules phía API (`apps/api/src/modules/`)

| Module                       | Trách nhiệm                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `health`                     | Health probe vận hành (`GET /api/v1/health`)                                  |
| `catalog`                    | Master data bootstrap: makes/models, body types, provinces + biểu phí         |
| `auth` / `users` / `sellers` | Đăng ký/đăng nhập, token cookie, hồ sơ người dùng, storefront người bán       |
| `listings`                   | Tin đăng seller CRUD + vòng đời, tìm kiếm công khai, dịch vụ dự toán lăn bánh |
| `media`                      | Upload/validation ảnh xe, gắn ảnh vào tin đăng                                |
| `wishlist`                   | Lưu xe yêu thích của Buyer                                                    |
| `bookings`                   | Lịch hẹn xem xe/lái thử, cascade huỷ khi xe bán                               |
| `admin`                      | Kiểm duyệt tin, master data, biểu phí                                         |
| `comparison`                 | So sánh 2–3 xe công khai (v1.1)                                               |
| `reports`                    | Báo cáo tin sai/lừa đảo + triage của Admin (v1.1)                             |
| `notifications`              | Cảnh báo giảm giá trong ứng dụng (v1.1)                                       |
| `escrow`                     | Cọc escrow, sandbox webhook, ledger, dispute console (v2.0)                   |
| `inspections`                | Kiểm định xe bên thứ ba (v2.0)                                                |
| `chat`                       | REST thread + WebSocket gateway cho chat theo tin đăng (v2.0)                 |

Pipeline dùng chung trong `apps/api/src/common/`: guards (auth/RBAC), decorators, filters (envelope lỗi), interceptors, Prisma service, storage cục bộ và validation ảnh.

## Công nghệ sử dụng

| Tầng            | Công nghệ                                                                                       | Phiên bản                           |
| --------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------- |
| Runtime         | Node.js LTS                                                                                     | `20` (`engines: >=20 <21`)          |
| Package manager | pnpm workspaces                                                                                 | `9.15.9` (pin qua `packageManager`) |
| API framework   | NestJS                                                                                          | `11.x`                              |
| Database        | PostgreSQL                                                                                      | `16` (`postgres:16-alpine`)         |
| ORM             | Prisma                                                                                          | `6.19.x`                            |
| Auth            | JWT cookie (access 15m / refresh 7d, path `/api/v1/auth`), Argon2id, rotation + reuse detection | —                                   |
| Bảo mật API     | Helmet, Throttler (rate-limit), CORS allowlist + `credentials`, CSRF tuỳ chọn theo cấu hình     | —                                   |
| Realtime        | Socket.IO (single-instance, `ADR-21`)                                                           | `4.8.x`                             |
| Web framework   | React + React Router                                                                            | `19.x` / `7.x`                      |
| Build tool      | Vite                                                                                            | `7.x` (web), `6.x` (prototype)      |
| Styling         | Tailwind CSS                                                                                    | `4.x`                               |
| Icon            | Lucide React                                                                                    | `0.469.x`                           |
| Kiểm thử API    | Jest + Supertest                                                                                | `29.x` / `7.x`                      |
| Kiểm thử web    | Vitest + Testing Library + jsdom                                                                | `3.x`                               |
| E2E             | Playwright (Chromium)                                                                           | `1.66.x`                            |
| Lint / Format   | ESLint 9 (flat config), Prettier                                                                | —                                   |
| TypeScript      | TypeScript                                                                                      | `5.7.x`                             |

## Cấu trúc thư mục

```text
DriveX/
├── .agents/
│   └── skills/                  # 7 AI Agent Skills (PO, BA, Design, Architect, Dev, QA, DevOps)
├── .github/workflows/
│   └── ci.yml                   # CI: quality + docker-deploy-drill
├── apps/
│   ├── api/                     # NestJS 11 + Prisma 6 + PostgreSQL 16
│   │   ├── prisma/
│   │   │   ├── schema.prisma    # 21 models
│   │   │   ├── migrations/      # init + constraints + v1.1/v2.0 additive + listing_views
│   │   │   ├── data/            # provinces (63), listings fixtures
│   │   │   └── seed.ts          # seed idempotent: master data + tài khoản demo
│   │   ├── src/
│   │   │   ├── common/          # pipeline: guards, filters, interceptors, prisma, storage
│   │   │   └── modules/         # catalog, auth, listings, escrow, chat, ...
│   │   ├── test/                # Supertest e2e
│   │   └── Dockerfile
│   ├── web/                     # React 19 + Vite 7 + Tailwind 4
│   │   ├── src/
│   │   │   ├── app/             # router
│   │   │   ├── features/        # admin, auth, buyer, catalog, chat, comparison,
│   │   │   │                    # listings, seller, sellers, transactions, foundation
│   │   │   ├── components/      # layout + ui dùng chung
│   │   │   └── lib/             # API client, helpers
│   │   └── Dockerfile           # nginx phục vụ SPA + proxy /api, /uploads
│   └── prototype/               # UI prototype độc lập (React 18, mock data)
├── packages/
│   └── shared/                  # enums, constants, contracts, validation (dùng chung api + web)
├── docs/
│   ├── product/                 # vision, goals, personas, backlog, roadmap (Single Source of Truth)
│   ├── planning/                # BRD (BR-01–BR-22), traceability, user journey/story map
│   ├── design/                  # design tokens, component library, screen spec, user flow
│   ├── architecture/            # tech-stack, system-architecture, database-schema, api-spec
│   ├── implementation/          # implementation plan, engineering standards, evidence theo module
│   ├── quality/                 # test strategy, acceptance & performance report, defect log
│   └── devops/                  # CI pipeline, environment matrix, runbook, backup/restore
├── e2e/                         # 13 Playwright specs (Chromium)
├── scripts/
│   └── dev-db.mjs               # Embedded PostgreSQL fallback khi không có Docker
├── docker-compose.yml           # PostgreSQL 16 cho phát triển cục bộ
├── docker-compose.prod.yml      # Topo production-like 1 host (postgres + api + web/nginx)
├── playwright.config.ts
├── pnpm-workspace.yaml
└── README.md
```

## Yêu cầu tiên quyết

| Công cụ    | Phiên bản                           | Ghi chú                                                                                             |
| ---------- | ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| Node.js    | 20 LTS                              | `package.json` enforce `engines.node: >=20 <21`                                                     |
| pnpm       | 9.15.9                              | Pin qua `packageManager`; bật bằng `corepack enable`                                                |
| PostgreSQL | 16                                  | Qua Docker Compose (khuyên dùng) **hoặc** embedded fallback `pnpm db:local` khi máy không có Docker |
| Docker     | (tuỳ chọn, cần cho production-like) | `docker-compose.prod.yml` và deploy drill trong CI                                                  |

## Cài đặt và chạy ứng dụng

### Cách 1 — Full-stack với Docker Compose (khuyên dùng)

```bash
# 1. Cài đặt dependencies cho toàn bộ workspace
pnpm install

# 2. Tạo file biến môi trường (không bao giờ commit .env)
cp .env.example .env
cp .env.example apps/api/.env

# 3. Khởi động PostgreSQL 16
docker compose up -d

# 4. Áp dụng migrations (gồm raw constraints / partial indexes) và seed dữ liệu mẫu
pnpm db:migrate
pnpm db:seed

# 5. Chạy đồng thời API (:3000) và Web (:5173)
pnpm dev
```

### Cách 2 — Không có Docker (embedded PostgreSQL fallback)

Thay bước 3 ở trên bằng:

```bash
pnpm db:local   # khởi động embedded PostgreSQL 16, giữ terminal này chạy
```

rồi thực hiện tiếp bước 4–5 trong một terminal khác. Lưu ý: đường dẫn chuẩn để nghiệm thu phát hành vẫn là `docker compose up -d`.

### Địa chỉ truy cập

| Dịch vụ           | URL                                              |
| ----------------- | ------------------------------------------------ |
| Web app           | <http://localhost:5173>                          |
| API base          | <http://localhost:3000/api/v1>                   |
| Health probe      | <http://localhost:3000/api/v1/health>            |
| Catalog bootstrap | <http://localhost:3000/api/v1/catalog/bootstrap> |

Seed tạo sẵn **63 tỉnh/thành kèm biểu phí**, danh mục hãng/mẫu xe, **13 tin đăng demo** và các tài khoản demo ở mục [Tài khoản demo](#tài-khoản-demo) — đủ để đi xuyên suốt mọi luồng người mua/người bán/admin ngay sau khi cài đặt.

## Biến môi trường

Định nghĩa mẫu đầy đủ nằm trong [`.env.example`](.env.example). Các nhóm biến chính:

| Nhóm             | Biến                                                                          | Mặc định (dev)                                                   | Ghi chú                                                        |
| ---------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------- |
| Runtime          | `NODE_ENV`, `PORT`, `TZ`                                                      | `development`, `3000`, `Asia/Ho_Chi_Minh`                        | Múi giờ nghiệp vụ cố định GMT+7                                |
| Database         | `DATABASE_URL`                                                                | `postgresql://drivex:drivex@localhost:5432/drivex?schema=public` | —                                                              |
| Auth             | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`                                     | placeholder                                                      | **Bắt buộc thay ngoài môi trường dev** (≥ 64 ký tự ngẫu nhiên) |
| Auth             | `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL`                                       | `15m`, `7d`                                                      | —                                                              |
| Auth             | `COOKIE_SECURE`, `COOKIE_DOMAIN`, `CSRF_ENABLED`                              | `false`, rỗng, `false`                                           | Production phải đặt `COOKIE_SECURE=true`                       |
| CORS             | `CORS_ORIGIN`                                                                 | `http://localhost:5173`                                          | Explicit allowlist, không dùng wildcard                        |
| Web              | `VITE_API_BASE_URL`                                                           | `/api/v1`                                                        | —                                                              |
| Media            | `UPLOAD_DIR`, `PUBLIC_UPLOAD_BASE_URL`, `MAX_IMAGE_BYTES`                     | `./uploads`, `/uploads`, `5242880` (5 MiB)                       | Lưu trữ ổ đĩa cục bộ                                           |
| Escrow (sandbox) | `PAYMENT_GATEWAY_MODE`                                                        | `sandbox`                                                        | v2.0 chỉ hỗ trợ sandbox                                        |
| Escrow           | `PAYMENT_WEBHOOK_SECRET`                                                      | placeholder                                                      | Không bao giờ commit secret thật                               |
| Escrow           | `DEPOSIT_PERCENT`, `DEPOSIT_MIN_VND`, `DEPOSIT_MAX_VND`, `DEPOSIT_HOLD_HOURS` | `5`, `1000000`, `20000000`, `48`                                 | Tỷ lệ cọc 5%, min 1.000.000₫, max 20.000.000₫, giữ 48h         |
| Seed             | `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_DEMO`                        | `admin@drivex.vn`, ...                                           | Chỉ dùng cho development                                       |

## Tài khoản demo

Mật khẩu mặc định cho mọi tài khoản demo (**chỉ dùng trong development**): `DriveX@12345` — xem [`apps/api/prisma/seed.ts`](apps/api/prisma/seed.ts).

| Vai trò           | Email                          | Ghi chú                                                      |
| ----------------- | ------------------------------ | ------------------------------------------------------------ |
| Admin             | `admin@drivex.vn`              | Kiểm duyệt, master data, KYC/escrow console (`SEED_ADMIN_*`) |
| Buyer             | `tuan.nguyen@drivex.vn`        | Wishlist, lịch hẹn, cọc, kiểm định, chat                     |
| Individual Seller | `thaovy.pham@gmail.com`        | Người bán cá nhân (giới hạn 3 tin `AVAILABLE`)               |
| Dealer            | `contact@saigonpremiumauto.vn` | Showroom Sài Gòn Premium Auto                                |
| Dealer            | `sales@hoangnamauto.vn`        | Showroom Hoàng Nam Auto                                      |

## Giao diện web

SPA (React Router) tại `apps/web/src/app/router.tsx`:

| Route                                                          | Mô tả                                                                                    | Quyền truy cập                             |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------ |
| `/`                                                            | Marketplace: tìm kiếm, lọc, sắp xếp                                                      | Công khai                                  |
| `/listings/:id`                                                | Chi tiết xe: thông số, dự toán lăn bánh, đặt lịch, đặt cọc, kiểm định, chat, báo cáo tin | Công khai (một số hành động cần đăng nhập) |
| `/compare`                                                     | So sánh 2–3 xe                                                                           | Công khai                                  |
| `/chat`, `/chat/:id`                                           | Danh sách thread và chat realtime theo tin đăng                                          | Đã đăng nhập                               |
| `/auth`                                                        | Đăng ký / đăng nhập                                                                      | Công khai                                  |
| `/profile`                                                     | Hồ sơ cá nhân                                                                            | Đã đăng nhập                               |
| `/buyer`                                                       | Dashboard người mua: wishlist, lịch hẹn, cảnh báo giảm giá                               | Buyer                                      |
| `/seller`, `/seller/listings/new`, `/seller/listings/:id/edit` | Dashboard người bán, tạo/sửa tin, hiệu quả tin đăng (phễu)                               | Seller / Dealer                            |
| `/sellers/:sellerId`                                           | Storefront người bán/showroom                                                            | Công khai                                  |
| `/deposits/:id`                                                | Chi tiết cọc escrow                                                                      | Buyer / Admin liên quan                    |
| `/admin`                                                       | Console kiểm duyệt tin đăng                                                              | Admin                                      |
| `/admin/reports`                                               | Hàng đợi báo cáo tin (v1.1)                                                              | Admin                                      |
| `/admin/kyc-escrow`                                            | Duyệt KYC + dispute console escrow (v2.0)                                                | Admin                                      |
| `/admin/master-data`                                           | Master data & biểu phí theo tỉnh                                                         | Admin                                      |

## API tổng quan

- **Base URL:** `/api/v1` · **Định dạng:** JSON (trừ `POST /media/images` dùng `multipart/form-data`) · **Tiền tệ:** VND nguyên (không thập phân) · **ID:** UUID v4 · **Phân trang:** `?page=1&limit=20` (limit tối đa 50) kèm `meta`.
- **Xác thực:** cookie `access_token` (15 phút) + `refresh_token` (7 ngày, path `/api/v1/auth`); refresh có rotation và phát hiện reuse (thu hồi cả family); mật khẩu hash Argon2id.
- **Envelope thành công:** `{ "success": true, "data": {}, "meta": { ... } }`; **envelope lỗi:** `{ "success": false, "error": { "code", "message", "details", "requestId" } }`.
- **HTTP contract:** `200/201` thành công · `400 VALIDATION_ERROR` · `401` chưa xác thực · `403 FORBIDDEN_ROLE/NOT_RESOURCE_OWNER` · `404` không tồn tại · `409` xung đột trạng thái/nghiệp vụ · `422` media không hợp lệ · `429` rate limit.
- **Quy mô:** **83 business endpoints** (`#1`–`#83`, trong đó `#65` là dealer metrics được triển khai ở v2.0) + health probe + WebSocket namespace `/chat` (ngoài số đếm REST). Chi tiết từng endpoint, RBAC theo vai trò và mã lỗi: [`docs/architecture/api-spec.md`](docs/architecture/api-spec.md).

## Quy tắc nghiệp vụ cốt lõi

Toàn bộ nghiệp vụ bị ràng buộc bởi 22 business rules `BR-01`–`BR-22` trong [BRD](docs/planning/brd.md); một số nguyên tắc nổi bật:

- **BR-01 — Tính công khai:** khách/guests chỉ thấy tin ở trạng thái `AVAILABLE`/`RESERVED`; tin ở trạng thái khác chỉ chủ sở hữu và Admin nhìn thấy.
- **Vòng đời tin đăng:** `Draft → Pending Approval → Available → Reserved → Sold` (+ `Rejected`). Tin chỉ lên `Available` sau khi Admin duyệt; sửa giá cũng đưa tin quay lại `Pending Approval`.
- **BR-07/BR-08 — Lịch hẹn & cascade khi bán:** không đặt lịch được cho xe `Sold`; khi xe được đánh dấu đã bán, mọi lịch hẹn đang chờ tự động bị huỷ.
- **BR-06 — Dự toán lăn bánh:** tính theo biểu phí của tỉnh đăng ký xe; master data biểu phí do Admin quản lý.
- **v1.1 (BR-13–BR-17):** báo cáo bắt buộc có lý do, triage trong 24h kèm audit trail; cảnh báo giảm giá chỉ phát sinh trong transaction sửa giá thành công và sau khi tin được duyệt lại.
- **v2.0 (BR-18–BR-22):** cọc chỉ dành cho Buyer và chỉ chuyển cho Dealer đã KYC; webhook xử lý exactly-once và ledger chỉ được append (không sửa/xoá dòng đã ghi); giải phóng cọc chỉ hợp lệ khi kiểm định đã hoàn tất không `FAIL`; chat bị giới hạn trong thread của chính tin đăng và đúng các bên liên quan.

## Prototype độc lập

Ngoài ứng dụng full-stack, `apps/prototype/` giữ nguyên **UI prototype gốc** (React 18 + Vite 6, dữ liệu mock trong React state, không nối API) để đối chiếu thiết kế và demo luồng nghiệp vụ nhanh:

```bash
cd apps/prototype
npm install
npm run dev
```

Dùng **role switcher** ở đầu trang prototype để xem trải nghiệm của Guest/Buyer, Seller/Dealer và Admin: duyệt xe và ước tính chi phí → lưu xe/đặt lái thử (Buyer); tạo tin với chọn Make → Model → lưu draft/gửi duyệt → quản lý tồn kho và lịch hẹn (Seller); duyệt/từ chối tin kèm lý do và quản lý master data (Admin).

## Kiểm thử và chất lượng

| Lệnh                                 | Phạm vi                                                                                                                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                     | Build `@drivex/shared` rồi typecheck API + Web                                                                                                                                    |
| `pnpm lint`                          | ESLint 9 toàn workspace                                                                                                                                                           |
| `pnpm test`                          | Unit test: shared + API (Jest) + Web (Vitest)                                                                                                                                     |
| `pnpm --filter @drivex/api test:e2e` | API e2e bằng Supertest                                                                                                                                                            |
| `pnpm test:e2e`                      | Playwright Chromium — 13 spec trong [`e2e/`](e2e/) (auth, discovery, seller, bookings-admin, comparison, reports, notifications, escrow, chat, hardening, responsive, foundation) |
| `pnpm build`                         | Build shared → API → Web                                                                                                                                                          |

Kết quả nghiệm thu v2.0 (tham chiếu [`docs/implementation/implementation-report.md`](docs/implementation/implementation-report.md)): typecheck/lint/build PASS; unit API 26 test, Web 5 test PASS; API e2e 56 test/12 suite PASS trên DB mới; Playwright 32 test PASS; kiểm chứng exactly-once webhook, chat hai ngữ cảnh và chống phát lại terminal-guard đều PASS.

## Database và migrations

- Schema tại [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma) gồm **21 models**: master data (`Province`, `Make`, `BodyType`, `Model`, `RegionalFeeSchedule`), danh tính (`User`, `SellerProfile`, `RefreshToken`), tin đăng & media (`CarListing`, `MediaAsset`, `CarImage`), tương tác (`Wishlist`, `TestDriveAppointment`, `ListingReport`, `PriceDropAlert`, `ChatThread`, `ChatMessage`, `ListingView`) và giao dịch (`EscrowDeposit`, `EscrowLedgerEntry`, `Inspection`).
- Migration lịch sử: `init` + `constraints` (raw SQL: `pg_trgm`/`unaccent`, partial unique indexes, CHECK) → additive v1.1 (`listing_reports`, `price_drop_alerts`, cột `previous_asking_price`) → additive v2.0 (5 bảng escrow/inspection/chat + KYC) → `listing_views`.
- **Nguyên tắc:** chỉ dùng Prisma migrations (`migrate dev` khi phát triển, `migrate deploy` khi phát hành) — **không bao giờ dùng `db push`**; seed idempotent, chạy lại nhiều lần an toàn.

```bash
pnpm db:migrate   # phát triển: tạo & áp dụng migration mới
pnpm db:deploy    # phát hành: chỉ áp dụng migration đã có
pnpm db:seed      # nạp dữ liệu mẫu (63 tỉnh, danh mục, 13 tin, tài khoản demo)
pnpm db:up        # docker compose up -d
pnpm db:down      # docker compose down
pnpm db:local     # embedded PostgreSQL fallback
```

## Docker cho production-like

[`docker-compose.prod.yml`](docker-compose.prod.yml) mô hình hoá triển khai 1 host: `postgres` (healthcheck + volume `drivex_pgdata`) → `api` (build từ [`apps/api/Dockerfile`](apps/api/Dockerfile), volume uploads `api_uploads`) → `web` (build từ [`apps/web/Dockerfile`](apps/web/Dockerfile), nginx cổng `8080` proxy `/api` và `/uploads` cùng origin để giữ cookie same-site).

```bash
POSTGRES_PASSWORD=... JWT_ACCESS_SECRET=... JWT_REFRESH_SECRET=... \
  docker compose -f docker-compose.prod.yml up -d --build

# Áp dụng migrations trước lần boot đầu của mỗi bản phát hành:
docker compose -f docker-compose.prod.yml run --rm api sh -c "pnpm db:deploy"
```

Biến bắt buộc khi chạy production-like: `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (compose sẽ lỗi nếu thiếu); tuỳ chọn `PUBLIC_ORIGIN` (mặc định `http://localhost:8080`) và `WEB_PORT` (`8080`). Xem runbook đầy đủ trong [`docs/devops/deployment-runbook.md`](docs/devops/deployment-runbook.md) và [`docs/devops/environment-matrix.md`](docs/devops/environment-matrix.md).

## CI/CD

Workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) chạy trên push/PR với hai job:

| Job                   | Nội dung                                                                    |
| --------------------- | --------------------------------------------------------------------------- |
| `quality`             | Cài đặt workspace, typecheck, lint, unit test, API e2e, Playwright và build |
| `docker-deploy-drill` | Build image Docker và diễn tập triển khai bằng `docker-compose.prod.yml`    |

Ngân sách kích thước Docker image được enforce ở CI. Chi tiết pipeline, backup/restore và xử lý sự cố: [`docs/devops/ci-pipeline.md`](docs/devops/ci-pipeline.md), [`docs/devops/backup-restore.md`](docs/devops/backup-restore.md), [`docs/devops/incident-response.md`](docs/devops/incident-response.md).

## Tài liệu dự án

### Sản phẩm — [`docs/product/`](docs/product/)

| Tài liệu                                                     | Mô tả                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------- |
| [Product Vision](docs/product/product-vision.md)             | Bài toán, tầm nhìn và đề xuất giá trị                   |
| [Product Goals & Scope](docs/product/product-goals-scope.md) | Mục tiêu SMART, biên phạm vi các phiên bản              |
| [User Personas](docs/product/user-personas.md)               | Chân dung Buyer, Seller/Dealer, Admin                   |
| [Feature List](docs/product/feature-list.md)                 | Epics, mã feature (`FT-*`) và trạng thái theo phiên bản |
| [User Stories](docs/product/user-stories.md)                 | User stories kèm acceptance criteria kiểm chứng được    |
| [Product Backlog](docs/product/product-backlog.md)           | Backlog đã ưu tiên (`BL-*`)                             |
| [Roadmap](docs/product/roadmap.md)                           | Lộ trình v1.0 → v2.1 và kế hoạch validation/KPI         |
| [Decision Log](docs/product/decision-log.md)                 | Nhật ký quyết định sản phẩm (`DEC-*`)                   |

### Nghiệp vụ & thiết kế

| Tài liệu                                                                                                  | Mô tả                                                  |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [Business Requirements Document](docs/planning/brd.md)                                                    | Yêu cầu nghiệp vụ và 22 business rules `BR-01`–`BR-22` |
| [Traceability Matrix](docs/planning/traceability-matrix.md)                                               | Liên kết mục tiêu ↔ yêu cầu ↔ triển khai               |
| [User Journey Map](docs/planning/user-journey-map.md) · [User Story Map](docs/planning/user-story-map.md) | Phân tích hành trình và cấu trúc stories               |
| [Screen Specifications](docs/design/screen-spec.md)                                                       | Đặc tả từng màn hình (`SCR-01`–`SCR-14`, modal)        |
| [User Flows](docs/design/user-flow.md)                                                                    | Các luồng tương tác chính                              |
| [Design Tokens](docs/design/design-tokens.md) · [Component Library](docs/design/component-library.md)     | Nền tảng thị giác và thư viện component (`COMP-*`)     |

### Kiến trúc & triển khai

| Tài liệu                                                              | Mô tả                                                 |
| --------------------------------------------------------------------- | ----------------------------------------------------- |
| [Technology Stack](docs/architecture/tech-stack.md)                   | Stack đã duyệt, ADR và quality gate                   |
| [System Architecture](docs/architecture/system-architecture.md)       | Modules, luồng nghiệp vụ, bảo mật, concurrency        |
| [Database Schema](docs/architecture/database-schema.md)               | ERD, bảng, ràng buộc, index và đặc tả seed            |
| [API Specification](docs/architecture/api-spec.md)                    | 83 REST endpoints, RBAC, envelope, error codes        |
| [Implementation Plan](docs/implementation/implementation-plan.md)     | Milestones, quyết định, rủi ro                        |
| [Engineering Standards](docs/implementation/engineering-standards.md) | Quy ước bắt buộc về code, database, bảo mật, kiểm thử |
| [Implementation Report](docs/implementation/implementation-report.md) | Báo cáo nghiệm thu v1.0/v1.1/v2.0                     |
| [Module Evidence](docs/implementation/modules/)                       | Bằng chứng triển khai theo từng module/wave           |

### Chất lượng & vận hành

| Tài liệu                                                                                                          | Mô tả                                       |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| [Test Strategy](docs/quality/test-strategy.md) · [Traceability Matrix](docs/quality/test-traceability-matrix.md)  | Chiến lược kiểm thử theo rủi ro và truy vết |
| [Acceptance Report](docs/quality/acceptance-report.md) · [Performance Report](docs/quality/performance-report.md) | Kết quả nghiệm thu và hiệu năng             |
| [Defect Log](docs/quality/defect-log.md) · [Release Gate](docs/quality/release-gate.md)                           | Nhật ký defect và cổng phát hành            |
| [Infrastructure Baseline](docs/devops/infrastructure-baseline.md)                                                 | Nền tảng hạ tầng và môi trường              |
| [Deployment Runbook](docs/devops/deployment-runbook.md) · [Backup/Restore](docs/devops/backup-restore.md)         | Vận hành phát hành, backup và khôi phục     |

## Quy trình phát triển với AI Agent Skills

Repository vận hành theo quy trình nhiều vai trò, mỗi vai trò được đóng gói thành một skill trong `.agents/skills/` và chỉ được bắt đầu khi sản phẩm đầu ra của vai trò trước đã sign-off:

| Skill           | Vai trò                 | Đầu ra chính                                                  |
| --------------- | ----------------------- | ------------------------------------------------------------- |
| PO Skill        | Product Owner           | `docs/product/` — vision, scope, backlog, roadmap             |
| BA Skill        | Business Analyst        | `docs/planning/` — BRD, business rules, traceability          |
| Design Skill    | UI/UX Designer          | `docs/design/` + prototype trong `apps/prototype/`            |
| Architect Skill | System Architect        | `docs/architecture/` — stack, ERD, API spec, ADR              |
| Dev Skill       | Full-Stack Engineer     | `apps/api`, `apps/web`, `packages/shared` theo vertical slice |
| QA Skill        | QA Engineer / Test Lead | `docs/quality/` — kiểm thử độc lập, verdict phát hành         |
| DevOps Skill    | DevOps / SRE            | `docs/devops/` — CI/CD, Docker, runbook, backup/restore       |

Nguyên tắc xuyên suốt: `docs/product/` là **Single Source of Truth**; mọi thay đổi phạm vi phải có quyết định được ghi trong `decision-log.md`; backend/frontend không tự ý thêm tính năng nằm ngoài phạm vi đã khoá của phiên bản.

## Hạn chế hiện tại

- **Thanh toán chỉ ở mức sandbox:** adapter cổng thanh toán giả lập, không kết nối nhà cung cấp thật và không xử lý/lưu dữ liệu thẻ (theo `DEC-16`).
- **Chat single-instance:** Socket.IO chạy trên một instance duy nhất, chưa có Redis để mở rộng ngang (`ADR-21`) — horizontal scaling là việc của v2.1.
- **Media lưu trên ổ đĩa cục bộ** của API (`UPLOAD_DIR`), phù hợp topology 1 instance; chưa có object storage dùng chung.
- **Kiểm định do Admin-mediated:** inspector bên thứ ba chưa có tài khoản; Admin nhập kết quả thay.
- **Trải nghiệm thông báo giới hạn trong ứng dụng:** chưa tích hợp email/push bên ngoài.
- **Prototype** trong `apps/prototype/` vẫn là dữ liệu mock, không nối API (chỉ dùng để đối chiếu UI).
- **WCAG 2.2 AA:** đã có automated sweep (đặt tên, alt text, overflow); đợt audit thủ công toàn diện vẫn là hạng mục follow-up trước khi ra thị trường thật.

## Lộ trình phát triển

| Phiên bản                                     | Trạng thái                    | Mục tiêu                                                                                       |
| --------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------- |
| **v1.0 — MVP**                                | ✅ Đã nghiệm thu (`v1.0.0`)   | Vòng lặp cốt lõi: tìm xe, kiểm duyệt tin, dự toán lăn bánh, wishlist, đặt lịch lái thử         |
| **v1.1 — Optimization**                       | ✅ Đã nghiệm thu (`v1.1.0`)   | So sánh xe, báo cáo tin sai/lừa đảo, cảnh báo giảm giá, tăng cường chất lượng                  |
| **v2.0 — Transaction, Trust & Communication** | ✅ Đã nghiệm thu (`v2.0.0`)   | Cọc escrow sandbox, kiểm định bên thứ ba, KYC cho dealer, chat realtime, funnel analytics      |
| **v2.1 — Planned**                            | 📋 Đã lên kế hoạch (`DEC-15`) | Ứng dụng native iOS/Android, kho xe mới `FT-20`, bộ tính EMI `FT-21`, mở rộng chat đa instance |

Xem chi tiết và tiêu chí validation tại [Product Roadmap](docs/product/roadmap.md).

## Xử lý lỗi thường gặp

| Triệu chứng                                       | Nguyên nhân thường gặp                       | Cách xử lý                                                                                                                                        |
| ------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ERR_PNPM_UNSUPPORTED_ENGINE`                     | Node không phải 20 LTS                       | Dùng Node 20 (ví dụ `nvm use 20`); repo pin `node >=20 <21`                                                                                       |
| `pnpm: command not found`                         | Chưa bật Corepack                            | Chạy `corepack enable` rồi `pnpm install` (pnpm 9.15.9 được pin sẵn)                                                                              |
| API báo lỗi kết nối DB                            | PostgreSQL chưa chạy hoặc sai `DATABASE_URL` | `docker compose up -d` (hoặc `pnpm db:local`) và kiểm tra `.env` của `apps/api/`                                                                  |
| `docker compose up` trượt healthcheck             | Cổng `5432` đã bị chiếm                      | Dừng tiến trình đang dùng cổng 5432, hoặc đổi mapping trong `docker-compose.yml`                                                                  |
| Đăng nhập/refresh token lỗi 401 liên tục          | Secret chưa đặt hoặc lệch giữa các lần chạy  | Đặt `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` cố định trong `.env` (không dùng placeholder ngoài dev)                                              |
| `[vite] http proxy error: /api/v1/... ECONNREFUSED` khi vừa chạy `pnpm dev` | API chưa kịp listen (NestJS còn đang compile ở watch mode) hoặc PostgreSQL chưa chạy | `pnpm dev` (`scripts/dev.mjs`) nay khởi động API trước và chỉ mở Web sau khi `GET /api/v1/health` thành công, đồng thời báo rõ nếu cổng DB không kết nối được. Nếu vẫn gặp: kiểm tra `pnpm db:up` (hoặc `pnpm db:local`) đã chạy và cổng `3000` không bị tiến trình khác chiếm |
| Chạy `prisma migrate` báo drift                   | Đã từng sửa schema bằng `db push`            | Khôi phục bằng migration mới — tuyệt đối không dùng `db push`; xem [`docs/architecture/database-schema.md`](docs/architecture/database-schema.md) |
| Web load nhưng API 404                            | Mở web trực tiếp thay vì qua Vite/đúng cổng  | Chạy `pnpm dev` ở root (API `:3000`, Web `:5173`) hoặc qua nginx production-like                                                                  |
| Docker production-like không khởi động được `api` | Thiếu secret bắt buộc                        | Truyền `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` khi chạy compose                                                            |

## Đóng góp

1. Đọc [`docs/implementation/engineering-standards.md`](docs/implementation/engineering-standards.md) và [`docs/architecture/api-spec.md`](docs/architecture/api-spec.md) trước khi sửa code — các contract này là bắt buộc.
2. Thay đổi nghiệp vụ phải bám `BR-*` tương ứng trong BRD; thay đổi phạm vi sản phẩm phải có quyết định trong [Decision Log](docs/product/decision-log.md) do PO phê duyệt.
3. Phát triển theo vertical slice additive (không phá vỡ contract/endpoint của các phiên bản đã phát hành), kèm test tương ứng.
4. Trước khi mở PR: `pnpm typecheck && pnpm lint && pnpm test && pnpm --filter @drivex/api test:e2e && pnpm build`.
5. Không commit `.env`, secret thật, dữ liệu backup hay file upload (`uploads/`) vào repository.

## Giấy phép

Repository hiện **chưa chỉ định giấy phép** (license). Toàn bộ quyền đối với mã nguồn và tài liệu thuộc về chủ sở hữu tương ứng, trừ khi một giấy phép được bổ sung trong tương lai.
