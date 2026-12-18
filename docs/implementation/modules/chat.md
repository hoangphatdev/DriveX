# Module Delivery: chat

## 1. Document Control

- **Module:** `chat` (REST + Socket.IO gateway)
- **Delivery Wave:** `W2`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-15`
- **Related Requirements:** `FT-12`, `BR-21`, `FR-21`, `US-23`, `NFR-12`
- **Related Screens / Modals:** `SCR-13` (`COMP-19`), header chat badge (`COMP-01` ext.)
- **Upstream Contract:** `docs/architecture/api-spec.md` §12.1 (`#75`–`#77`, WS `/chat`), `docs/architecture/database-schema.md` §13, `ADR-21`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- REST: create/open thread (`#75`, idempotent), list own threads with unread counts (`#76`), paginated history (`#77`, paginated envelope).
- WebSocket namespace `/chat`: cookie-JWT handshake auth, `chat:join`, `chat:send` (persist-before-broadcast), `chat:read`, `chat:error`.
- Participant-only access (buyer/seller of the listing; admin moderation read); thread auto-closes (read-only) when the listing is `SOLD`.
- Frontend `SCR-13` thread page (list + conversation), entry CTA on listing detail, header unread badge.
- Vite dev proxy for `/socket.io` (`ws: true`) so the same-origin cookie flow works locally and in CI.

### 2.2. Explicit Non-Goals

- No general marketplace DM, group chat, or file sharing.
- No email/push notifications for new messages in v2.0 (in-app badge only).
- No Redis/pub-sub scaling (single-instance Socket.IO per `ADR-21`).
- No prototype edits.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 75 | POST | `/api/v1/chat/threads` | BUYER | 201 | 400 (own listing), 401, 404 |
| 76 | GET | `/api/v1/chat/threads` | BUYER / SELLER / DEALER / ADMIN | 200 | 401 |
| 77 | GET | `/api/v1/chat/threads/:id/messages` | Participants / ADMIN | 200 (paginated) | 403 FORBIDDEN_PARTICIPANT, 404 |

**WebSocket:** namespace `/chat`; client emits `chat:join {threadId}`, `chat:send {threadId, body}`, `chat:read {threadId}`; server emits `chat:message`, `chat:read`, `chat:error {code,message}`.

---

## 4. Data Model & Concurrency

- Uses W0 `chat_threads`/`chat_messages`; unique `(buyer_id, seller_id, listing_id)` makes create idempotent at the DB level.
- Send path: participant + active-thread checks in service → insert message + touch `lastMessageAt` in one transaction → broadcast to `thread:<id>` room (persist-before-broadcast, `NFR-12`).
- Per-user in-memory rate limit (30/min) in the gateway; body trimmed and capped at 1000 chars (`BR-21`).
- Reconnect: client refetches REST history; server also auto-joins the user's active threads on connect.

**Dependency note:** `@nestjs/websockets@11` + `@nestjs/platform-socket.io@11` + `socket.io` (api), `socket.io-client` (web). The platform package name is `@nestjs/platform-socket.io` (with dot) — `@nestjs/platform-socketio` does not exist on npm (404).

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| Participant-only | `assertParticipant` in REST + gateway; admin read allowed | unit + e2e (403) + Playwright |
| Closed on Sold | Lazy-close on read/send when listing `SOLD` | unit |
| Length/rate limits | Trim + ≤1000 check; gateway 30/min limiter | unit (empty body) |
| No-loss delivery | Persist-before-broadcast + REST refetch on reconnect | Playwright two-context exchange |

---

## 6. Frontend Integration

| Screen | Route / Component | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-13` | `/chat`, `/chat/:id` (`ChatPage`) | REST `#76`/`#77` + WS `/chat` | loading / empty / list / thread / closed banner / send error |
| Listing detail CTA | "Nhắn tin với người bán" | `POST /chat/threads` → navigate | hidden for owner/non-buyer |
| Header badge | `AppHeader` | `GET /chat/threads` unread sum | hidden at 0 |

---

## 7. Test Plan & Evidence

| Command | Result |
| :--- | :--- |
| `pnpm typecheck` / `lint` / `build` | PASS — 1659 modules; max chunk `react-vendor` 312.26 kB |
| `pnpm test` | PASS — API 9 suites / 30 tests (incl. 4 new chat unit tests), web 5 tests |
| `pnpm --filter @drivex/api test:e2e` (after reseed) | PASS — 11 suites / 54 tests |
| `pnpm test:e2e` | PASS — 32 Playwright tests incl. two-context real-time exchange (buyer→dealer→buyer over WS) |

**Bug found & fixed during W2:** `GET /chat/threads/:id/messages` initially returned a bare array; the web client expects the paginated envelope (`data` + `meta`). Controller now returns `PaginatedResult` — the two-context Playwright test caught it (seller could not load history).

---

## 8. Definition of Done

- [x] Endpoints `#75`–`#77` + WS events match the contract.
- [x] Participant/ownership enforced server-side (REST and gateway).
- [x] `BR-21` enforced and tested; thread closes on `Sold`.
- [x] `SCR-13` implemented responsively; header badge works.
- [x] No out-of-scope surface (no general DM, no push).

---

## 9. Notes & Follow-ups

- **Blockers:** none.
- **Follow-ups:** W3 funnel analytics (`#65`) + release hardening. Redis adapter for multi-instance chat remains a v2.1 candidate (`ADR-21`).
- **2026-12-19 UI enhancement (`SCR-13`/`COMP-19`):** `ChatPage.tsx` rebuilt as a two-pane layout (thread sidebar + conversation). Threads are enriched with listing title/price/thumbnail (via public `GET /listings/:id`), status badge, unread badge and relative last-activity time. The conversation adds a listing/counterparty header, connection indicator, day separators, own/other bubbles using the documented `--chat-bubble-own/other` colors, per-message clock plus sent/seen receipts (live `chat:read`), auto-scroll, skeleton/empty/error states, and a composer with a 1000-char counter, Enter-to-send and a read-only banner for closed threads or admin moderation. Message history now loads the latest page instead of the oldest. Evidence: `pnpm --filter @drivex/web typecheck` PASS, ESLint PASS, `pnpm --filter @drivex/web build` PASS, `pnpm --filter @drivex/web test` PASS (8 tests).

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-15`
