# Testing

There are three suites, each aimed at a different layer. CI runs all three (`.github/workflows/retailmind.yml`) on changes under `retailmind/`.

| Suite | Command | Count | Covers |
|---|---|---|---|
| Unit | `npm test` | 29 tests in 7 files | Domain maths, repository rules, the grounded analyst, CSV safety |
| Database | `npm run test:db` | 31 checks | Migrations, seed, RLS tenancy, column privileges, RPC role checks, the PO state machine |
| End-to-end | `npm run e2e` | 15 tests × 3 viewports = 45 | Real user flows in Chromium at 1440×900, 820×1180 (touch) and a Pixel 7 |

`npm run check` runs the typecheck, unit tests and production build together.

## Unit (Vitest)

- `domain/forecast.test.ts`: recovers a linear trend with weekly seasonality; the interval widens with the horizon and never goes below zero; no forecast from a very short history.
- `domain/procurement.test.ts`: only the documented workflow is allowed; partial then full receipt; over-receipt and empty receipts are rejected; delivery state classification; on-order units counted for open orders, drafts included.
- `domain/metrics.test.ts`: totals and AOV, previous-period alignment, rank memory, null change on a zero base, and the partial current day staying out of the period.
- `data/localRepository.test.ts`: reads need a session; stock adjustments persist across instances and record a movement; negative stock is rejected with data unchanged; role permissions are enforced; a PO runs the full workflow and receives stock; sales history is stable within a day.
- `ai/analyst.test.ts`: example questions route to the right intents; every suggested question returns a schema-valid answer with sources; replenishment, declining products and overdue POs are found in the demo data; valuation equals stock × cost; abstains when the records can't answer; product lookup by name; rewrites that introduce new numbers are rejected.
- `domain/inventory.test.ts`: demand history covers complete days ending yesterday, leaving out today’s partial sales.
- `lib/csv.test.ts`: quoting commas, quotes and newlines; neutralising spreadsheet formulas.

## Database (Postgres)

`scripts/test-db.sh` creates a fresh database and applies the following in order:

1. `supabase/tests/00_auth_stub.sql`: a minimal stand-in for Supabase's `auth` schema, roles and default grants.
2. `supabase/migrations/*.sql`
3. The generated `supabase/seed.sql`
4. `supabase/tests/10_security.sql`

It needs `psql` and a server you can create databases on (`PGHOST`, `PGUSER` and so on). CI uses a `postgres:16` service container.

The security checks:
- A second organisation's admin sees no Northfield rows and can't change Northfield roles.
- A viewer can't adjust stock, edit suppliers or change roles.
- Even a manager can't update `stock_on_hand` or PO status directly, insert stock movements, or delete the audit trail.
- Legitimate edits still work: product and supplier details, marking notifications read, and an admin changing roles.
- `adjust_stock` validates its input, updates stock and writes the movement.
- A PO goes draft → submitted → confirmed → partially received → received → closed, with skipped steps and over-receipt rejected, stock booked, and every step audited.

These tests found a real hole during development. The original migration relied on a column-level `REVOKE`, which Postgres ignores while Supabase's table-level `GRANT ALL` remains, so a manager could have set stock directly and bypassed the audit trail. The migration now revokes table-level writes and grants back specific columns.

## End-to-end (Playwright)

`e2e/` contains the following tests. Each starts with a fresh browser profile, so demo data is reset per test.

- **Landing**: hero copy and both CTAs, all ten sections, "Discover Features" scrolls to the features section, "Explore Dashboard" leads a signed-out visitor to sign-in, and unknown URLs show a not-found page.
- **Dashboard and pages**: all six KPI labels are present, and changing the range changes the revenue figure (so values are computed, not fixed). Every app page renders with **no console errors** and **no horizontal overflow** at each viewport.
- **Navigation**: the sidebar works on desktop and the drawer on mobile.
- **Stock adjustment**: adding 12 units shows a toast, the on-hand value updates, and it **persists after a reload**. Removing more than is on hand shows a validation error.
- **Procurement**: submitting a draft shows the new status only after confirmation, the stepper reflects it, and it persists after a reload.
- **Assistant**: the suggested question returns an answer with provenance and sources. Draft POs are created only after confirmation, and the "Created PO-…" line appears only afterwards. An off-topic question abstains.
- **RBAC**: a viewer has no "Add product" button, and Assistant and Reports show the no-access state.
- **Reports**: the CSV download has the expected file name and a confirmation toast.
- **Reduced motion**: with the OS setting emulated, `data-motion="reduced"` is set and pages work. The in-app preference persists across reloads.

The suite runs against the production build (`vite build` and `vite preview`), so it exercises the same chunks users get.

## Not covered automatically

- **The Edge Function**, which needs Deno and a Supabase runtime. Its logic (`ai/analyst.ts`, `ai/schema.ts`) is covered by unit tests. The HTTP wrapper, auth check and LLM calls need a manual check after deploying (see DEPLOYMENT.md, "Verify").
- **`SupabaseRepository` against a live project.** The SQL it calls is covered by the database suite, and the adapter shares its interface with the tested `LocalRepository`.
- **Screen readers.** Structure is checked through role-based selectors in the e2e tests (the tests find elements the way assistive technology does). A manual pass with VoiceOver or NVDA is still recommended before a real launch.
- **Browsers other than Chromium.**
