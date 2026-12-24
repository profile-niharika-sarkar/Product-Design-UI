# Nudge

A sales CRM you run from WhatsApp. Text `add Priya Nair 98765 43210 40k` or `remind Priya fri 4pm`, and the lead, stage and follow-up update on a shared board.

- `/` is the landing page, with a live demo that runs entirely in the visitor's browser.
- `/app` is the real product: accounts, team workspaces, and data in Supabase.

```
Browser ──► Vercel: static pages + one API function ──► Supabase: Auth and Postgres
                         ▲          ▲
        WhatsApp Cloud API          pg_cron, every minute
```

## Deploy

You need a Supabase project, a Vercel account and this repository on GitHub. WhatsApp can wait.

**1. Database.** In this folder:

```bash
npm ci
```
```bash
npx supabase login
```
```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```
```bash
npm run db:push
```

**2. Vercel.** Import the repository, set **Root Directory** to `nudge`, and add these environment variables. Then deploy.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase → Project Settings → Data API |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys |
| `SUPABASE_SECRET_KEY` | Same page. Server only |
| `SITE_URL` | Your address, e.g. `https://nudge.vercel.app` |
| `CRON_SECRET` | A long random string, e.g. from `openssl rand -hex 32` |

If you use Vercel's Supabase integration, it adds the Supabase variables for you; the older `ANON` and `SERVICE_ROLE` names work too.

**3. Sign-in emails.** Supabase → Authentication → URL Configuration: set **Site URL** to `https://YOUR-APP/app` and add the same address to **Redirect URLs**. Supabase's built-in email is only for testing, so add your own SMTP provider before inviting real people.

**4. Reminders.** Put your address and `CRON_SECRET` into [`supabase/cron.sql`](supabase/cron.sql) and run it in the Supabase SQL Editor. Without it, reminders and digests are only sent while someone has the app open, plus once a day from Vercel.

**5. Check.** `https://YOUR-APP/api/health` should say `"ok": true`. Open `/app`, create an account and a workspace.

### Enquiry form

`/enquire` starts in demo mode: it saves to the sample board in the visitor's browser and sends nothing. To take real enquiries:

1. Run `npm run db:push` to add the `enquiries` table.
2. Set `ENQUIRY_WORKSPACE_ID` (in the app under **Team**) and, for the WhatsApp buttons, `ENQUIRY_WHATSAPP_NUMBER`. Redeploy.
3. Replace the sample services in `src/enquiry/schema.js`, set `SAMPLE` to `false`, and finish the drafts in `privacy.html` and `terms.html`.

### Connect WhatsApp

Until this is done, Nudge records each message as “Not sent · WhatsApp not connected”.

1. In [Meta for Developers](https://developers.facebook.com), create an app with the WhatsApp product, add your business number, and create a permanent system-user token.
2. In Vercel set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` (any string you choose) and `WHATSAPP_WORKSPACE_ID` (in the app under **Team**). Redeploy.
3. In the Meta app, set the webhook to `https://YOUR-APP/api/webhooks/whatsapp` with your verify token, and subscribe to `messages`.
4. Everyone adds their own WhatsApp number to their profile. Messages from those numbers are commands; all others are customers.

WhatsApp only allows free-form messages within 24 hours of a person's last message. To reach teammates after that, create an approved template with one body variable and set `WHATSAPP_TEMPLATE`.

One deployment serves one WhatsApp number, for one workspace. Other workspaces work without WhatsApp.

## Run locally

Needs Node 22+ and Docker.

```bash
npm ci
```
```bash
npm run db:start
```
```bash
cp .env.example .env.local
```

Paste the keys that `db:start` printed into `.env.local`, then:

```bash
npm run dev
```

Open http://localhost:5173. Emails sent locally appear at http://127.0.0.1:54324.

## Test

```bash
npm test
```
```bash
npm run test:integration
```

The second needs `db:start`. It runs the real API against local Supabase; only Meta's server is faked.

## How it fits together

| Folder | Contents |
| --- | --- |
| `src/core/` | The CRM engine: commands, dates, scoring, permissions, undo, schedule. Runs in the demo and on the server |
| `src/ui/` | Screens. `adapters/local.js` is the demo backend; `adapters/remote.js` calls the API |
| `server/` | API routing, sign-in, saving, WhatsApp |
| `api/index.js` | The Vercel function |
| `supabase/migrations/` | Tables and database functions |

- **Saving.** Each request loads the workspace, runs the engine, and commits only what changed, in one transaction. A version number detects simultaneous edits; the loser reloads and tries again.
- **Access.** Browsers never talk to the database. Row-level security is on with no policies, so the public key can read nothing. The API checks every action against the person's role.
- **Sessions.** Tokens stay in HttpOnly cookies, and writes need a header other sites cannot send.
- **Sending.** Outgoing WhatsApp messages are queued in the same transaction as the change that caused them, then retried up to five times.

**Limits.** One workspace per person. A workspace is loaded whole, which suits small teams: thousands of leads, not hundreds of thousands. Screens show the newest 5,000 activity entries and 200 messages per chat; backups include everything. Restore files can be up to 4 MB.
