# RetailMind: notes for contributors and agents

## Commands (run from `retailmind/`)
- `npm run check`: typecheck, unit tests and build. Run it before every commit.
- `npm run e2e`: Playwright on desktop, tablet and mobile. Builds and serves the app on port 4173.
- `npm run test:db`: Postgres migrations, seed and security tests. Needs `psql` and `PGHOST`/`PGUSER`.

## Conventions
- Import with explicit `.ts`/`.tsx` extensions. `src/domain`, `src/ai` and `src/data/supabaseRepository.ts` are also imported by the Deno Edge Function.
- `src/domain` and `src/ai` stay free of React and browser APIs.
- Pages use the hooks in `src/data/queries.ts`, never a repository directly. Mutations toast on error themselves, so callers wrap `mutateAsync` in try/catch and simply return.
- Every write checks the permission matrix in `src/domain/permissions.ts` in the adapter. In Postgres, writes to stock and PO status go only through the RPCs in `supabase/migrations/0003_functions.sql`. Table write privileges are column-scoped in `0002_rls.sql`. Add a check to `supabase/tests/10_security.sql` for any new policy.
- Animate only after the backend confirms. Use the tokens in `src/motion/tokens.ts`, and check `useAnimationsEnabled()` for Recharts.
- The assistant may never produce numbers through an LLM. New intents go in `src/ai/analyst.ts` with sources, and their output must pass `AnswerSchema`.
- Colours: use theme tokens (`bg-brand`, `text-muted`) and, in charts and SVG, `src/theme/colors.ts`. Never use lime (`accent`) as text or thin lines on a light surface. Stock status colours are the validated set in `index.css` (`--color-viz-*`) and must stay in that order.
- Type: use the `type-*` classes in `index.css` for headings, labels and metadata. Numbers use `.num` with `font-medium` at most.
- Money is INR, formatted by `src/domain/format.ts` (en-IN grouping). Bump `SCHEMA_VERSION` in `localRepository.ts` when the seed changes.
- Don't commit secrets, `.env*` or `supabase/seed.sql`. LLM keys and model IDs are Edge Function secrets.
