# Architecture

## Layers

```
pages/ + features/        screens and feature components (React)
        │  TanStack Query hooks (src/data/queries.ts)
        ▼
Repository interface      src/data/repository.ts — the only data boundary
   ├─ LocalRepository     demo workspace, browser storage
   └─ SupabaseRepository  Postgres via RLS reads + SECURITY DEFINER RPC writes
        │
domain/                   pure TypeScript: metrics, forecast, inventory, procurement, permissions
ai/                       grounded analyst, answer schema, LLM guard
```

The `domain/` and `ai/` folders have no React or browser dependencies. All imports use explicit `.ts` extensions, so the Supabase Edge Function (Deno) imports the same modules the browser uses. The assistant therefore computes the same answers on the server and in the demo.

`loadRepository()` (src/data/index.ts) picks the adapter at boot. It uses Supabase when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are both set, and the demo workspace otherwise. Each adapter is a lazy import, so neither build downloads the other.

## Routing and loading

- `/` is the landing page. It is eagerly loaded and has no data adapter or chart library.
- `/login` and `/app/*` sit inside `Workspace`, which loads the repository, then auth, then `BootGate`.
- `BootGate` shows the loading screen with **real steps**: connecting, checking the session, fonts, and (when entering `/app` signed in) prefetching products, suppliers, categories, purchase orders and 200 days of orders. Each step ticks when its promise settles; nothing is timed. Only the first load is gated. After that, pages show skeletons.
- Each page is a lazy chunk. Recharts, Framer Motion, React and Supabase are split into separate vendor chunks.
- `RequirePermission` wraps every route that needs a permission, so a viewer opening `/app/assistant` sees an explanation instead of the page.

## Permissions (RBAC)

`src/domain/permissions.ts` holds one matrix (role → permission) that is enforced in three places:

1. **UI**: controls are hidden or disabled (`useAuth().can`).
2. **Adapters**: every write calls `assertCan` before touching data, so a tampered UI still fails.
3. **Postgres**:
   - RLS scopes every read to the caller's organisation.
   - Table-level write privileges are revoked from the API roles, and only the columns the app edits are granted back.
   - Stock quantity, purchase-order status, stock movements and PO events can be written only by `adjust_stock`, `create_purchase_order` and `transition_purchase_order`. These functions check the caller's role and write the audit trail.

Supabase grants `ALL` on public tables by default, and Postgres ignores a column-level `REVOKE` while a table-level grant exists. The database tests (`supabase/tests/10_security.sql`) caught exactly this during development, and they check each rule above.

## Procurement state machine

`src/domain/procurement.ts` defines the allowed transitions:

```
draft → submitted → confirmed → partially_received → received → closed
  └──────────┴───────────┴──────────── cancelled
```

Receiving is one operation with per-line quantities: the status becomes `partially_received` or `received` depending on what remains outstanding. The SQL function mirrors the TypeScript rules. Both reject skipped steps, over-receipt and negative quantities. The UI never moves the stepper optimistically: it re-reads the saved order after the mutation resolves.

"On order" counts every open PO, drafts included, so the reorder list doesn't recommend the same units twice.

## Inventory maths

For each active product (src/domain/inventory.ts):

| Quantity | Formula |
|---|---|
| Daily demand | Units per day over the last 120 days |
| Forecast | See below; used for lead-time demand |
| Safety stock | 1.65 × σ(daily demand) × √(lead time), about a 95% service level |
| Reorder point | Forecast demand over the lead time + safety stock |
| Recommended quantity | Forecast demand over (lead time + 14-day review) + safety − on hand − on order |
| Status | `out` at 0; `low` at or below the reorder point; `overstock` above 120 days of cover; otherwise `healthy` |
| Stockout risk | On hand + on order is less than forecast demand over the supplier lead time |

## Forecasting

`forecastDemand` (src/domain/forecast.ts) fits an ordinary least squares linear trend to daily units and multiplies it by a day-of-week seasonal index. The 80% prediction interval uses the residual standard deviation, widens with the horizon, and is scaled by the seasonal index. Accuracy comes from a backtest: the model refits without the last 14 days and is scored with weighted absolute percentage error on weekly totals, because daily counts for single products are too noisy to score usefully.

The UI says plainly that forecasts are recalculated from stored history when the page opens, not streamed in real time. The staged chart reveal (history, then the interval band, then the forecast line) is presentation only. The numbers are ready before it starts.

## Grounded assistant

```
question ──► router (keyword rules; optional LLM classifier limited to a fixed intent list)
         ──► answerWithIntent(intent, records)   ← every number computed here
         ──► AnswerSchema (zod) validation
         ──► optional LLM rewording, accepted only if isGroundedRewrite()
         ──► UI: summary, insight cards, mini charts, sources, suggested action
```

- **Intents**: replenishment, best sellers, declining demand, supplier delays, inventory valuation, stockout risk, category performance, product lookup. Anything else **abstains** and suggests questions it can answer.
- **Sources**: every insight lists the products, suppliers, orders or POs it was computed from.
- **The LLM never produces numbers.** It may pick an intent from the enum, or reword an answer that is already computed. A rewrite is rejected if it contains any number missing from the original (`numbersIn` / `isGroundedRewrite`). Without an LLM, or if the provider errors or refuses, the built-in wording is used.
- **Actions**: an answer can propose `create_draft_pos`. The UI asks for confirmation, creates the drafts one by one, and says "Created PO-…" only for drafts the backend confirmed.
- **Server side** (`supabase/functions/assistant`): the function verifies the user's JWT, checks `assistant:use`, and loads data through RLS with the caller's token, so it can only read that organisation's records. The LLM key stays in Edge Function secrets. Providers are `anthropic` and `openai-compatible`, selected by environment variables.

## Demo data

`src/data/seed.ts` is deterministic (mulberry32 seeded PRNG and seeded UUIDs). Orders are regenerated per UTC day and never stored. Stock, products, suppliers, POs, movements and notifications are stored under the `retailmind.demo.v1` key with a schema version. `npm run db:seed-sql` writes the same dataset as SQL for Supabase.

## Periods and comparisons

Periods cover complete UTC days ending at the start of today. A half-finished today is never compared against a full previous day; earlier, that made every KPI look like a decline. The previous period is the same length, immediately before. A change against a zero base is left out instead of being shown as an infinite percentage.
