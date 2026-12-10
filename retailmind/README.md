# RetailMind

**Make Every Retail Decision Smarter.** RetailMind is an AI-assisted retail intelligence workspace. It brings sales, inventory, demand forecasts, suppliers and purchase orders into one place. Every number it shows can be traced back to the records it came from.

It runs in two modes from the same code:

- **Demo workspace** (the default, no setup). A fictional Bengaluru grocer, Navrang Market, has 48 products, 7 suppliers and about 27,000 orders over 200 days. Sales history is generated from a fixed seed. Your changes to stock, products, suppliers and purchase orders are saved in the browser.
- **Supabase.** Postgres with Auth and row-level security. Every stock and purchase-order change goes through an audited database function, and the assistant runs as an Edge Function. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Quick start

```bash
cd retailmind
```

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. To get a single HTML file you can open by double-clicking or send to someone, run `npm run build:html` and open `dist-html/retailmind.html`. It is the full demo workspace, about 2 MB, with scripts, styles and fonts inlined.

In the dev server, the landing page is at `/`. **Explore Dashboard** opens the demo sign-in, where you pick a person to see what their role can do:

| Person | Role | Can |
|---|---|---|
| Ananya Iyer | Admin | Everything, including team roles and archiving products |
| Rohan Mehta | Operations manager | Adjust stock, edit products and suppliers, raise and progress purchase orders |
| Priya Raman | Analyst | Read everything, export reports, use the assistant |
| Arjun Nair | Viewer | Read-only dashboards and records |

## What's inside

| Area | What it does |
|---|---|
| Dashboard | Six KPIs computed from orders and stock, each compared with the previous period: revenue, gross profit, orders, average order value, inventory valuation and stockout risk. Also a revenue/profit trend, category drill-down, inventory health donut, reorder list and activity feed. |
| Inventory | Stock status, days of cover and reorder points. Search, filters and sortable columns. Bulk draft POs. A product drawer with demand history and animated stock adjustments that persist. |
| Forecasting | A 28-day forecast per product with an 80% interval and a clear history/forecast boundary. Backtest accuracy, projected stock and a recommendation. |
| Sales | Range, channel and category filters, revenue trend, an animated product ranking, transactions and CSV export. |
| Suppliers | On-time rate, lead time, open and overdue orders. Create and edit suppliers. |
| Procurement | Draft → Submitted → Confirmed → Partially received → Received → Closed (or Cancelled). Partial receipts book stock. The UI moves a step only after the save succeeds. |
| Assistant | Answers from records only, with insight cards, mini charts, source references and suggested questions. It abstains when the data can't answer. Proposed actions (draft POs) need confirmation, and success is reported only after the save. |
| Notifications | Stockouts, late deliveries and receipts, with read/unread state and an action link. |
| Reports | Six CSV reports built from current records. |
| Settings | Profile, an overview of how the dashboard works, team roles (admin) and demo reset. |

## Commands

| Command | What it runs |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run check` | Typecheck, unit tests and production build |
| `npm test` | Vitest unit tests (domain maths, repository, analyst, CSV) |
| `npm run build:html` | One self-contained `dist-html/retailmind.html` of the demo workspace that opens from disk with no server |
| `npm run e2e` | Playwright on desktop, tablet and mobile (builds and serves the app itself) |
| `npm run test:db` | Applies migrations and seed to Postgres, then runs RLS and workflow tests (needs `psql`) |
| `npm run db:seed-sql` | Writes `supabase/seed.sql` from the demo generator (needs `SEED_DEMO_PASSWORD`) |

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, shadcn-style components on Radix, Framer Motion, Recharts, Lucide, React Router, TanStack Query, React Hook Form and Zod. Supabase (Postgres, Auth, RLS, Edge Functions) on the server, with a provider-independent LLM layer. Hosted on Vercel.

## Documentation

- [Architecture](docs/ARCHITECTURE.md): data boundary, permissions, forecasting and the grounded assistant
- [Design system](docs/DESIGN_SYSTEM.md): tokens, components and the chart palette
- [Motion](docs/MOTION.md): timing, easing, reduced motion and what animates where
- [Deployment](docs/DEPLOYMENT.md): Vercel and Supabase, step by step
- [Testing](docs/TESTING.md): what each suite covers and how to run it
- [Case study](docs/CASE_STUDY.md): the product and design story
