# Case study: RetailMind

**An AI retail intelligence workspace that makes stock and supplier decisions traceable**

Role: product design and front-end engineering, end to end: concept, design system, motion language, data model, backend security and testing.

---

## The problem

Small and mid-sized retailers already collect the data they need: sales from tills and the web shop, stock counts, supplier lead times. What they lack is the step from data to decision. In practice:

- Reorders happen when someone notices an empty shelf, so stockouts are discovered, not prevented.
- Reports are assembled weekly by hand, so late suppliers and slowing products show up after the damage.
- "AI insights" tools sound confident but can't show where a number came from, so operations teams don't act on them.

## The goal

Build a workspace where a store operations manager can answer three questions in under a minute, and trust the answer:

1. **What do I need to reorder, and how much?**
2. **What is selling, and what is slowing down?**
3. **Which suppliers are letting me down?**

The product principle that shaped everything: **every number must be explainable, and nothing claims to be done until it is.**

## Users and roles

| Person | Needs | Designed for them |
|---|---|---|
| Operations manager | Act on stock and orders quickly | Reorder list with quantities, one-click draft POs, stock adjustments in a drawer |
| Analyst | Understand trends, export evidence | Sales filters, product ranking with rank movement, CSV reports |
| Admin | Control who can change what | Team roles, enforced in the database |
| Viewer | Stay informed without risk | Read-only access to everything except the assistant and exports |

## Key decisions

### 1. A grounded assistant instead of a chatbot

The tempting design is a chat box connected to an LLM. That fails the trust test, because a model asked about stock will produce plausible numbers.

So the assistant is designed the other way round:
- A deterministic analyst computes every answer from records and attaches its sources.
- An LLM is optional and limited to two jobs: picking which question type was asked (from a fixed list), and rewording an answer that is already computed. A rewrite that introduces any number not in the original is rejected.
- If the records can't answer, the assistant says so and suggests questions it can answer.
- It can *propose* an action (create draft purchase orders), but only the user's confirmation creates anything. It reports "Created PO-1083" only after the backend returns that order.

The interface makes this visible: a provenance line ("Computed directly from your records · as of 10 Dec, 10:03"), a source list under each answer, and action cards that wait for confirmation.

### 2. Forecasts that show their uncertainty

A single forecast line implies precision that daily retail demand doesn't have. The forecast chart:
- separates history (solid) from forecast (dashed) with a labelled "Today" line;
- shades an 80% range that visibly widens further out;
- reports backtest accuracy on two weeks the model didn't see, on weekly totals, because daily single-product counts are too noisy to score honestly.

The staged reveal (history, then range, then forecast, then recommendation) is pacing, not computation. The copy says plainly that forecasts are recalculated from stored history when the page opens. The brief asked that the UI never imply real-time computation it isn't doing.

### 3. Motion only when the data moves

The visual concept, "Intelligent Retail. In Motion.", could easily have become decoration. Instead, motion is tied to confirmed change:
- After a stock adjustment is saved, the number counts to its new value, flashes, and the status badge crossfades. The KPIs recompute and a toast confirms.
- A purchase order's stepper advances only after the database accepts the transition. There is no optimistic jump that might need to be undone.
- The boot screen lists real steps that tick off as each request completes. There is no fake progress bar.

Durations follow a token scale (150ms for buttons up to 800ms for charts). Page transitions are entrance-only, so navigation never waits on an animation. Reduced motion is respected from the OS, with an in-app override.

### 4. Security in the database, not just the interface

Hiding a button is not access control. The permission matrix is enforced three times: in the UI, in the data adapter, and in Postgres through row-level security, column privileges and audited functions.

Running the database tests revealed something code review would likely have missed. Supabase grants table-level write access by default, and Postgres ignores a column-level revoke while that grant exists, so a manager could have set stock levels directly and bypassed the audit trail. The fix (revoke table-level writes, grant back specific columns) now has its own tests.

### 5. Honest comparisons

An early dashboard showed every KPI down 4%. The cause was not the business: the current period included half of today, compared against a full previous day. Periods now cover complete days, and a test guards it. The same principle applies elsewhere: changes on a zero base are left out rather than shown as infinite, and the landing page illustration uses shapes, not invented results.

## Design system

- **Palette ("Dark Intelligence"):** midnight (#111827) for structure, deep teal (#123D3A) for primary actions, electric lime (#C5F36A) as the one bright accent, slate (#64748B) for secondary text and off-white (#F8FAFC) as the canvas. Lime is only ever a fill or used on dark surfaces, never as text on white (1.3:1). Warning, error and info colours are reserved for status, and each status appears with an icon and a label.
- **Locale:** Indian names throughout, amounts in INR with Indian digit grouping (₹12,84,500.00; ₹12.8L and ₹3.9Cr when compact), and store hours in IST.
- **Type:** Manrope for headings, Inter for UI text, and IBM Plex Mono with tabular figures for numbers, so animated counters and table columns don't jitter.
- **Charts:** one axis per chart, previous period as a muted dashed line, and a "Show table" alternative plus a screen-reader summary on every chart. The four-colour stock status palette was checked with a colour-vision validator (worst adjacent pair ΔE 8.9 under deuteranopia).

## What was built

- Ten product areas: dashboard, inventory, forecasting, sales, suppliers, procurement, assistant, notifications, reports, and roles and permissions.
- A landing page with ten sections.
- Two data adapters behind one interface: a zero-setup demo workspace in the browser, and Supabase (Postgres, Auth, RLS, Edge Function) for production.
- A provider-independent LLM layer (Anthropic or any OpenAI-compatible endpoint), off by default.
- Tests: 29 unit tests, 31 database security and workflow checks, and 45 end-to-end runs across desktop, tablet and mobile.

## What I'd do next

- **Usability sessions** with store managers on the reorder flow. In particular, check whether the "recommended quantity" explanation is enough to trust it, or whether people want to adjust the service level.
- **Supplier scorecards over time** rather than a single on-time rate.
- **Forecast model choice per product.** The current trend × weekday model is transparent but simple. Intermittent-demand products would benefit from a different model, shown with the same uncertainty conventions.
- **A real screen-reader pass** (VoiceOver and NVDA) beyond the role-based structure the automated tests check.
