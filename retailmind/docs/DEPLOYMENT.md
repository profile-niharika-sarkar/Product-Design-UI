# Deployment

RetailMind deploys as a static Vite build on Vercel. In Supabase mode it also needs a Supabase project (Postgres, Auth, an Edge Function). **No secret goes into the repository or the frontend build.** The browser only ever gets the Supabase URL and the *anon* key, which are public by design and protected by RLS.

## 1. Demo-only deployment (no backend)

1. Import the repository in Vercel and set **Root Directory** to `retailmind`.
2. Leave every environment variable unset.
3. Deploy. `vercel.json` sets the build command, the SPA rewrite and basic security headers.

Each visitor gets their own demo workspace stored in their browser.

## 1b. Standalone HTML file

```bash
npm run build:html
```

This writes `dist-html/retailmind.html`: the demo workspace as one file, with every script, style and font inlined and hash-based routing (`retailmind.html#/app/inventory`), so it works from `file://`, email attachments or any static host. It always runs in demo mode, and changes are saved in that browser's storage.

## 2. Supabase setup

You need the [Supabase CLI](https://supabase.com/docs/guides/cli) and a project.

```bash
cd retailmind
```

```bash
supabase link --project-ref <your-project-ref>
```

Apply the schema, RLS policies and functions:

```bash
supabase db push
```

### Seed the demo organisation (optional)

`supabase/seed.sql` is generated rather than committed, because it contains a password hash. Choose a password for the four demo users and generate the file:

```bash
SEED_DEMO_PASSWORD='choose-a-strong-password' npm run db:seed-sql
```

Locally, `supabase db reset` runs migrations and then `seed.sql`. For a hosted project, load the file with `psql` using the connection string from **Project Settings → Database**:

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

The users are `ananya@`, `rohan@`, `priya@` and `arjun@navrang.example`. Signing up is disabled (`enable_signup = false`). Add real users in **Authentication → Users**, then insert a `profiles` row with their organisation and role.

### Assistant Edge Function

```bash
supabase functions deploy assistant
```

Set its secrets. They live in Supabase, never in code or in Vercel:

```bash
supabase secrets set ALLOWED_ORIGIN=https://your-app.vercel.app
```

To let an LLM classify questions and reword answers (optional; without it the built-in wording is used):

```bash
supabase secrets set LLM_PROVIDER=anthropic LLM_MODEL=<model-id> LLM_API_KEY=<key>
```

or, for any OpenAI-compatible endpoint:

```bash
supabase secrets set LLM_PROVIDER=openai-compatible LLM_BASE_URL=https://.../v1 LLM_MODEL=<model-id> LLM_API_KEY=<key>
```

| Secret | Required | Purpose |
|---|---|---|
| `ALLOWED_ORIGIN` | Strongly recommended | CORS origin for the browser app. Defaults to `*`; set it to your domain in production. |
| `LLM_PROVIDER` | No | `anthropic`, `openai-compatible` or `none` (default) |
| `LLM_MODEL` | With a provider | Model ID. There is no default, so a typo can't silently pick a model. |
| `LLM_API_KEY` | With a provider | Provider key |
| `LLM_BASE_URL` | For `openai-compatible` | Endpoint base URL |

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are injected by Supabase. The function reads data with the caller's own JWT, so RLS applies. It does not use the service-role key.

With `anthropic`, requests opt into server-side refusal fallbacks. If the configured model doesn't support that, or any LLM call fails, the function falls back to the built-in wording, and the answer's numbers are unaffected.

## 3. Point the frontend at Supabase

In Vercel → **Settings → Environment Variables**:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | The project's anon (public) key |

Redeploy. The app detects both variables and switches from the demo workspace to Supabase sign-in. In Supabase **Authentication → URL Configuration**, set the Site URL to your Vercel domain.

## 4. Verify

- Sign in as the manager. Adjust stock, reload, and check that the value and the movement history persist.
- Progress a draft PO to Submitted and check its history.
- Sign in as the viewer. Editing controls are hidden, and the Assistant and Reports routes explain that the role has no access.
- Ask the assistant "Which products need replenishment?". The answer lists sources.

## Local development against Supabase

```bash
supabase start
```

```bash
SEED_DEMO_PASSWORD='local-only-password' npm run db:seed-sql && supabase db reset
```

```bash
supabase functions serve assistant
```

Put the local URL and anon key printed by `supabase start` in `retailmind/.env.local` (git-ignored), then run `npm run dev`.
