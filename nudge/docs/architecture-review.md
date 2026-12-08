# Nudge: architecture review and remediation

**Scope:** the ten architecture findings raised against the Nudge prototype (the single-file demo plus its small Node server).
**Format:** each finding follows *Problem statement → Observation → Impact → Recommendation → Priority*. A **Resolution** section then records what was changed, where it lives and how it is verified.
**Status:** all ten findings are resolved on branch `claude/serene-fermat-aqpwyv`.

## Summary

| # | Finding | Priority | Status | Main evidence |
|---|---|---|---|---|
| 1 | Monolithic single HTML file | High | Resolved | `src/core`, `src/data`, `src/server`, `web/js` (30 modules) |
| 2 | No persistent backend | High | Resolved | `src/data/sqlite.js`, `src/server/server.js`, restart test |
| 3 | Client-side authorization only | High | Resolved | `src/server/auth.js`, `src/core/permissions.js`, 401/403 tests |
| 4 | UI tightly coupled to business logic | High | Resolved | `src/core/services.js`, `src/core/operations.js` |
| 5 | Performance and scalability | Medium | Resolved | SQL indexes, cached queries, paged board, slice-based rendering |
| 6 | Limited state management | Medium | Resolved | `web/js/lib/state.js`, views subscribe to slices |
| 7 | Fragile snapshot-based undo | Medium | Resolved | Command-based inverse operations in `services.js` |
| 8 | Missing automated tests | High | Resolved | 90 unit and integration tests, 10 end-to-end tests, CI workflow |
| 9 | Hard-coded business rules | Medium | Resolved | `src/core/config.js`, Settings dialog, `PUT /api/settings` |
| 10 | Demo data embedded in the app | Low | Resolved | `seed/demo.js`, `cli.js seed-demo` |

## Target architecture

```
                 ┌──────────── web/ (browser) ─────────────┐
                 │ views/*  →  main.js actions  →  state.js │
                 │                 │                        │
                 │      adapters/local.js │ adapters/remote.js ── fetch ──┐
                 └────────────────┼────────────────────────┘              │
                                  │ (demo: runs the core in the browser)  │
   WhatsApp webhook ─┐            ▼                                       ▼
                     │   ┌──────────────── src/core (isomorphic) ────────────────┐
  src/server/        │   │ operations.js  (one table of operations and routes)  │
  server.js ─ api.js ┴──▶│ services.js    (validation, permissions, audit, undo)│
  auth.js  whatsapp.js   │ bot.js  scheduler.js  scoring.js  config.js  when.js │
                         └──────────────────────────┬───────────────────────────┘
                                                    ▼
                               src/data: sqlite.js (server)  │  memstore.js (demo)
                               one store contract, tested against both
```

The rule is that dependencies point down. Views never touch the store, the bot or the network. They read state and call actions. The service layer is the only place that changes data.

---

## 1. Monolithic architecture

**Problem statement.** The product is a single HTML file that mixes markup, styles, UI rendering, business rules, data access and utilities.

**Observation.** `demo/index.html` held about 1,500 lines. That included a CommonJS shim that inlined the bot and store, around 70 global functions, and the CSS. The server had its own copies of the same rules in `src/server.js`.

**Impact.** Changes are risky because everything shares one scope. Code cannot be reused between the server and the demo without copy-and-paste. Parallel work causes merge conflicts. Nothing can be tested in isolation.

**Recommendation.** Split the code into layers with one-way dependencies: domain core, data access, server, and a modular web client. Generate the single-file demo from those modules rather than maintaining it by hand.

**Priority:** High

**Resolution.**
- `src/core/` holds the domain logic. It is isomorphic ESM with no Node or DOM dependencies, so the same files run on the server and in the browser.
- `src/data/` holds the two stores.
- `src/server/` holds the HTTP, auth and WhatsApp code.
- `web/` holds the client: `lib/` (state, DOM and format helpers), `adapters/` (local and remote), and `views/` (one module per screen region).
- `scripts/build-demo.js` is a small dependency-ordered bundler. It turns `web/js/main.js` and everything it imports into `demo/index.html`. CI fails if the committed bundle is stale.
- The server serves `web/` and the core modules directly. No build step is needed for the hosted app.

## 2. No persistent backend

**Problem statement.** Data lives only in the browser's `localStorage`.

**Observation.** The demo persisted one JSON blob per browser. Clearing site data, switching device or opening a private window lost everything. Teammates could not see each other's work.

**Impact.** It cannot be used as a team CRM: there is no shared source of truth, no durability and no backup story.

**Recommendation.** Add a backend service with database persistence and schema migrations. Keep the browser-only mode strictly as a demo.

**Priority:** High

**Resolution.**
- **Database.** SQLite through Node's built-in `node:sqlite`, so there are no runtime dependencies. It runs in WAL mode with foreign keys on. Migrations are versioned with `PRAGMA user_version`; v1 adds roles, password hashes, lead source, lost reason, completion time, message kind and a sessions table. Older databases are upgraded in place, including backfilling the lead source from history.
- **REST API.** Exposes every screen's data and every action (`src/server/api.js`), plus backup and restore endpoints for the owner.
- **Docker.** `Dockerfile` keeps the database on a `/data` volume.
- **Verified.** `test/integration/api.test.js` → *persistence: data, sessions and saved settings survive a restart*.

## 3. Client-side authorization only

**Problem statement.** Permissions were enforced only in the UI.

**Observation.** Role checks were checks like `isOwner()` that disabled buttons. The old API used a single shared `DASH_TOKEN`, which gave everyone full rights, including delete and restore.

**Impact.** Any user could bypass the UI (dev tools, curl) and delete or overwrite all data. Actions could not be attributed to a person, so there was no accountability.

**Recommendation.** Add server-side authentication and enforce role-based authorization on every operation, independent of the UI.

**Priority:** High

**Resolution.**
- **Authentication (`src/server/auth.js`).**
  - Passwords are hashed with scrypt.
  - A session is a random 256-bit token. Only its SHA-256 hash is stored, and it expires after 7 days.
  - Browsers get the token as an `HttpOnly; SameSite=Strict` cookie. Scripts can use a Bearer token instead.
  - Sign-in is rate-limited to 10 attempts per 10 minutes per IP. Checks for unknown users take the same time as for real ones, so the timing gives nothing away.
  - Setting a password signs out that user's existing sessions.
- **CSRF.** Cookie-authenticated writes must send an `X-Nudge: 1` header. A cross-site page cannot add that header without a CORS preflight, and the server never grants one.
- **Authorization (`src/core/permissions.js`).** Every service function calls `assertCan(config, actor, permission)` before doing anything. Roles map to permissions in config: owner is `*`; a member can read, create, update, assign, move, note, manage reminders, undo and export. The UI reads the caller's permission list (`GET /api/settings`) only to hide controls.
- **Simulator.** It is available only in demo or dry-run mode, and a member cannot impersonate another teammate through it.
- **Static files.** Only the web app, core modules and seed data are served, through an allow-list. Server code, the database and `package.json` return 404, and path traversal is rejected. Security headers include a strict CSP.
- **Verified.** Integration tests check 401 on every endpoint without a session, 403 for member delete, backup, restore and settings, 403 without the CSRF header, the rate limit (429) and webhook signature rejection. An e2e test also sends a forged `DELETE` from the browser and gets 403.

## 4. Tight coupling of UI and business logic

**Problem statement.** Business rules were implemented inside UI event handlers.

**Observation.** Board actions wrote to the store directly. Examples: `store.setStage(...)` plus a hand-built audit event, closing reminders on won/lost, and formatting money inline. The bot, the board and the server each had their own versions of "move to stage", which had already drifted apart (different audit text, different reminder handling).

**Impact.** Rules are duplicated and inconsistent. Fixing a bug in one entry point leaves the others broken. Logic cannot be unit-tested without a DOM.

**Recommendation.** Introduce a domain service layer that owns validation, permissions, side effects and audit. Make the UI, the bot and the API thin callers.

**Priority:** High

**Resolution.**
- `src/core/services.js` is the only code that changes data. It covers 12 mutations (add, update, move, note, schedule, reschedule, snooze, complete, close, delete, inbound and undo) and the read models.
- Each mutation validates its input and checks permission. It writes the audit event, records an inverse for undo and returns typed `effects`.
- Errors are typed `DomainError`s (invalid, forbidden, not_found, conflict) that map to HTTP 400, 403, 404 and 409.
- The bot (`bot.js`) is now only a parser that calls services.
- `src/core/operations.js` is one table of operations and routes. It is used by the HTTP API (dispatch), by the remote adapter (to build requests) and by the local adapter (to call services directly), so the three cannot drift.
- The chat's "what changed" cards are built from service `effects` instead of diffing two copies of the database.

## 5. Performance and scalability

**Problem statement.** Every render rescanned all records.

**Observation.** Each render called `allContacts()`, `allOpenReminders()` and `toJSON()`. It ran priority scoring for every lead (which read each lead's full event history to find its source) and re-rendered the whole page on every change, including a 10-second clock tick.

**Impact.** Cost grew linearly per render, multiplied by renders per second. The UI would stall at a few thousand leads or events, and `toJSON()` cloned the whole database to read one list.

**Recommendation.** Use indexed queries, cache derived data, paginate, and render incrementally.

**Priority:** Medium

**Resolution.**
- **Indexes.** SQL indexes on reminder due time, contact and owner; event contact, time and author; contact stage, owner and last touch; outbox kind; session expiry.
- **Searching.** Board search runs as one indexed query that also returns each lead's next follow-up. LIKE wildcards are escaped.
- **In-memory store.** The memstore keeps id and phone maps plus per-lead event and reminder indexes, so it no longer does full scans.
- **Denormalised fields.** `source` and `lost_reason` are stored on the lead instead of being re-derived from the event history.
- **Caching.** KPIs, board and insights are cached, keyed on the store's write version and the current minute. Any write invalidates them.
- **Paging.** Board columns return 30 cards with "Show more". Activity pages with "Show older". Lead timelines are limited to 100 events.
- **Rendering.** Views re-render only when their state slice changes (see #6). Inactive tabs do no work. The chat animates only new messages. Search input is debounced.

## 6. Limited state management

**Problem statement.** The app relied on scattered global mutable state.

**Observation.** The old demo kept about 12 mutable globals (`S`, `store`, `bot`, `openId`, `pane`, `menuFor`, `seen` …). Any handler mutated them and then called a global `render()`.

**Impact.** It was hard to reason about which code changed what. Rendering issues came from ordering and stale state. Testing was impractical.

**Recommendation.** Adopt structured, predictable state management.

**Priority:** Medium

**Resolution.**
- `web/js/lib/state.js` is a small store: one immutable state object, explicit `set` and `patch`, `batch`, and `select(selector, listener)` subscriptions with shallow equality.
- The state has clear slices: `session`, `settings`, `data.*` (server read models), `board` / `fu` / `ob` / `act` (filters), `lead` (drawer), `chat` (threads) and `addPane`.
- All changes go through the named actions in `main.js`: `run`, `undo`, `openLead`, `setTab`, `setFilter`, `persona`, `send` and so on.
- Views are pure functions of their slice plus delegated event handlers.
- Business data is never held as mutable client state. It is always re-read from the backend after a change, and stale responses are discarded by sequence number.

## 7. Fragile undo implementation

**Problem statement.** Undo restored a full snapshot of the database.

**Observation.** Every action deep-cloned the whole store (`JSON.parse(JSON.stringify(store.toJSON()))`) before running, and undo replaced the store with that snapshot.

**Impact.**
- The memory and CPU cost of each action grew with the size of the data.
- Undo also silently reverted unrelated changes made in between, such as reminders that fired or a teammate's edits.
- Undo was impossible to implement on a shared server.

**Recommendation.** Switch to command- or event-based undo that reverses only the affected records.

**Priority:** Medium

**Resolution.**
- Each mutation records a short list of inverse operations scoped to the records it touched. For example, "won" records restoring the previous stage, value and lost reason, reopening the reminders it closed, and removing its audit event. Delete records a per-lead export so that the lead, its events and its reminders can be restored.
- Undo runs the inverse inside one transaction, then writes an "Undone: …" audit entry.
- Undo stacks are per person and bounded to 25. Undo works the same from chat (`undo`), from toasts and from chat cards.
- **Verified.** Unit tests cover reversal in order, delete → restore with history, bounded history and per-user isolation (Ravi cannot undo Asha's action). Integration and e2e tests cover undo over HTTP and in the UI.

## 8. Missing automated testing

**Problem statement.** There was little automated coverage.

**Observation.** There was one test file for the bot. The UI, the API, permissions and persistence were untested.

**Impact.** Regressions went unnoticed. A refactor of this size would have been unsafe.

**Recommendation.** Add unit, integration and end-to-end tests, run in CI.

**Priority:** High

**Resolution.**

| Layer | File | What it proves |
|---|---|---|
| Unit | `test/unit/bot.test.js` | Date parsing and every chat command, run against **both** stores |
| Unit | `test/unit/store.contract.test.js` | SQLite and the in-memory store behave identically (one contract) |
| Unit | `test/unit/services.test.js` | Permissions, validation, undo, reminder lifecycle, KPI/list consistency, configurable stages, scheduler |
| Unit | `test/unit/config.test.js` | Config merge/validation, role permissions, scoring, phone/money formatting |
| Integration | `test/integration/api.test.js` | Real HTTP server: auth, 401/403, CSRF, rate limit, validation codes, undo, CSV/backup/restore, webhook signature and de-dupe, persistence across restart, static allow-list |
| End-to-end | `test/e2e/run.js` | Chromium on the bundled demo *and* the hosted app: chat → board → undo, roles, drag-and-drop, duplicate blocking, clock and reminders, settings plus reload, phone layout, sign-in, server-side 403 |

- `npm test` runs 90 unit and integration tests in about 3 seconds with no dependencies.
- `npm run test:e2e` runs the browser tests and needs Playwright.
- `.github/workflows/nudge-ci.yml` runs all of them on every change under `nudge/`, and fails if `demo/index.html` was not rebuilt.

## 9. Hard-coded business rules

**Problem statement.** Business rules were embedded in code.

**Observation.** Values were literals spread across files:
- the five stages
- the scoring weights (35/50/62, +12/+4, −4 per day …)
- the Hot/Warm thresholds
- the 3-day "going cold" window
- the 9 am digest
- the 10 am "tomorrow"
- the one-hour snooze
- the lost reasons
- the ₹ currency and the +91 country code

**Impact.** Every business change needs a developer and a deploy. The product cannot serve a business in another country or with a different sales process.

**Recommendation.** Move the rules into validated configuration, editable by the owner where appropriate.

**Priority:** Medium

**Resolution.**
- `src/core/config.js` defines `DEFAULT_CONFIG`. It covers business (name, currency, locale, country code, time zone), stages (id, label, open, base score), lost reasons, reminder hours and snooze, digest hour and cold window, scoring weights and thresholds, auto-reply, join code and role permissions.
- `mergeConfig` layers the sources: defaults → environment → `NUDGE_CONFIG` JSON file → settings saved in the app. It then validates the result: stages must end with won and lost, IDs must be unique, Hot must be above Warm, hours must be in range, the owner must keep `*`, and permissions must be known.
- The owner edits business name, stages, lost reasons, reminder and digest timing, scoring thresholds and auto-reply in **Settings** (`PUT /api/settings`).
- A stage that still holds leads cannot be removed.
- Deployment-level settings (currency, time zone, roles) stay with whoever runs the server.
- The bot, board, scoring, digest and formatting all read from the config. Tests show custom stages flowing through the bot and a USD/US-number configuration.

## 10. Demo-grade data model

**Problem statement.** Sample data was embedded in application logic.

**Observation.** The demo's boot code contained the seed script, customer names and personas. Production code had a special case that created a "You (demo)" teammate.

**Impact.** Demo data could leak into real deployments, and the boundaries between product and sample were unclear.

**Recommendation.** Separate seed data from application logic and load it only on request.

**Priority:** Low

**Resolution.**
- `seed/demo.js` holds the sample team, customers and script, and `seedDemo()` replays the script through the real bot and scheduler.
- It runs only from `npm run demo` (`cli.js seed-demo`, which refuses a non-empty database) or in the browser demo's local adapter.
- The production server has no demo special cases.

---

## How to run

```bash
cd nudge
npm test                       # 90 unit and integration tests
npm run build:demo             # regenerate demo/index.html from web/
npm run demo                   # server with seeded sample data → http://localhost:3000/app
                               # sign in as 98000 00001 (owner) or 98000 00002 (member), password demo1234
npm install --no-save playwright && npx playwright install chromium && npm run test:e2e
```

For a real deployment:
1. Set `TEAM=919876543210:Asha:owner,…` and `OWNER_PASSWORD`, or run `npm run user -- password <phone> <password>`.
2. Set `COOKIE_SECURE=1` behind HTTPS.
3. Set the WhatsApp credentials. See `.env.example`.

## Residual risks and next steps

| Item | Priority | Note |
|---|---|---|
| Single-node SQLite | Low | Fine for 2–5-person teams. The store contract makes a Postgres adapter a contained change. |
| In-memory rate limit and webhook de-dupe | Low | Both reset on restart. Move them to the database if the app runs on more than one instance. |
| Undo history is in memory | Low | It is lost on restart by design (short-lived). Persist it only if users ask for it. |
| Team management in the UI | Medium | Adding people and setting passwords is done through the CLI and the `join` command. An owner screen would help non-technical users. |
| Password reset flow | Medium | Currently an owner or admin task through the CLI. Consider a WhatsApp one-time code. |
