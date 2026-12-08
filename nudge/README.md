# Nudge — the CRM that lives in WhatsApp

A pocket CRM for businesses of 2–5 people. Everything happens by chatting with one WhatsApp number:
add leads, write notes, set follow-ups, move deals, get nudged at the right time and a morning digest.
A small web board shows the same data when you want the big picture.

Zero dependencies. Node 22.5+ (uses built-in `node:sqlite`). One SQLite file.

## Try it in 1 minute (no WhatsApp needed)

**Clickable demo, no install:** open `demo/index.html` in any browser. It is the real web app (`web/`) bundled with the
real domain core (`src/core/`) and an in-memory store, seeded with a sample shop (Lumen Crafts), two teammates and a week
of history (`seed/demo.js`). Type into the phone as Asha (owner), Ravi (member) or a new customer; the board updates.
Use **+1 hour / +1 day / Next reminder** to fast-forward the clock. Data stays in your browser; **Data → Reset** reseeds
it. Rebuild it after changing `web/` or `src/core/` with `npm run build:demo`.

**Full server with sample data:**
```bash
npm run demo         # seeds data/nudge.db once, then http://localhost:3000/app
```
Sign in with **98000 00001** (Asha, owner) or **98000 00002** (Ravi, member), password `demo1234`. In dry-run mode
(no WhatsApp credentials) the phone on the left simulates WhatsApp and every outgoing message is logged in *Sent by Nudge*.

Reviews and fixes: UX audit NUD-001–023 in [`docs/audit-fixes.md`](docs/audit-fixes.md); architecture review in
[`docs/architecture-review.md`](docs/architecture-review.md).

## What your team types

| Message | What happens |
|---|---|
| `add Priya 98765 43210 wants 50 candles` | New lead + note + wa.me link |
| `note Priya asked for a discount` | Saved to her timeline |
| `remind Priya tomorrow 5pm send quote` | WhatsApp nudge at that time (`in 2 hours`, `monday`, `friday at 4 pm`, `in 3 days`) |
| `done Priya` | Closes her follow-up |
| `move Priya quoted` | Stages: new · talking · quoted · won · lost |
| `won Priya 12000` / `lost Priya too pricey` | Closes the deal (also clears follow-ups) |
| `today` | Your overdue + due follow-ups |
| `list` / `list quoted` | Pipeline |
| `find Priya` | Card with history and WhatsApp link |
| `Priya called, wants blue` | Auto-saved as a note when it starts with a known contact |

**Strangers** who message your number become leads automatically, the team is alerted, and the customer gets an
optional auto-reply (`AUTO_REPLY`). Every morning (`DIGEST_HOUR`) each person gets their follow-ups plus leads that are
going cold (quoted/talking, untouched 3+ days, nothing scheduled).

## Go live on WhatsApp (about 30 minutes)

1. **Meta setup.** In [developers.facebook.com](https://developers.facebook.com) create a Business app → add *WhatsApp*.
   Note the **Phone number ID** and create a **permanent access token** (System User in Business Manager).
   Use a number that is *not* already registered in the WhatsApp app/Business app.
2. **Deploy** this folder anywhere with HTTPS (Fly.io, Railway, Render, a VPS with Caddy…). Mount a volume for `DB_FILE`.
   `docker build -t nudge . && docker run -p 3000:3000 -v nudge:/data --env-file .env nudge`
3. **Configure `.env`** (see `.env.example`): `WA_TOKEN`, `WA_PHONE_ID`, `WA_APP_SECRET`, `WA_VERIFY_TOKEN`, `TEAM`,
   `OWNER_PASSWORD`, `COOKIE_SECURE=1`. Give teammates a password with `npm run user -- password <phone> <password>`.
4. **Webhook.** In Meta → WhatsApp → Configuration set Callback URL `https://YOUR-HOST/webhook`, the verify token from
   your `.env`, and subscribe to the **messages** field.
5. **Each teammate** saves the business number and sends `hi`. (Anyone not in `TEAM` is treated as a customer, so list
   them in `TEAM` or set `JOIN_CODE` and have them send `join <code> TheirName`.)
6. Open `https://YOUR-HOST/app` and sign in with your WhatsApp number and password.

### The one WhatsApp rule you must know
WhatsApp only allows free-form messages within **24 hours of the person's last message** to you. Reminders and digests
usually arrive outside that window, so create one **utility message template** in Meta with a single variable, e.g.
`Nudge: {{1}}`, get it approved, and set `WA_TEMPLATE=<name>`. Nudge tries a normal message first and automatically
falls back to the template. Without it, reminders only arrive if the teammate chatted with the bot that day.
Tip: teammates replying `done Priya` or `today` keeps their window open.

## Layout
```
src/core/        isomorphic domain layer (runs on the server and in the browser)
  config.js        business rules as validated config: stages, scoring, reminder/digest timing, roles
  services.js      every operation: validation, permissions, audit, command-based undo, read models
  operations.js    the one table of operations ↔ REST routes, shared by API and web adapters
  bot.js           WhatsApp command parser on top of services
  scheduler.js     due nudges + morning digest
  when.js scoring.js format.js permissions.js errors.js
src/data/        sqlite.js (server: migrations, indexes, sessions) · memstore.js (demo) — one contract
src/server/      server.js (wiring, webhook, static) · api.js (REST) · auth.js (scrypt, sessions, CSRF) ·
                 whatsapp.js (Cloud API) · cli.js (users, seed-demo)
web/             the web app: index.html, app.css, js/{main,lib/*,adapters/{local,remote},views/*}
seed/demo.js     sample data, replayed through the real bot (never loaded unless asked)
demo/index.html  generated single-file demo (npm run build:demo)
test/            unit (store contract, services, config, bot) · integration (HTTP) · e2e (Playwright)
```

## Development
```bash
npm test                 # unit + integration (no dependencies)
npm run test:e2e         # browser tests; first: npm install --no-save playwright && npx playwright install chromium
npm run build:demo       # regenerate demo/index.html
npm run user -- list     # team, roles and who can sign in
```
Business rules can be changed by the owner in **Settings**, or for a deployment with a JSON file passed as
`NUDGE_CONFIG=./nudge.config.json` (any part of `DEFAULT_CONFIG` in `src/core/config.js`).

## Notes & limits
- Single-process by design (SQLite + in-process scheduler). Run one instance.
- Times use a fixed UTC offset (`TZ_OFFSET_MIN`); no daylight-saving handling.
- Phone numbers: 10-digit numbers get `DEFAULT_CC` prepended. Use full international numbers otherwise.
- Incoming media is logged as `[image received]`; text is the focus.
- Customers are messaged only with the auto-reply; team replies to customers happen in each person's own WhatsApp via
  the `wa.me` link (keeps conversations personal and avoids sharing one inbox).
- Pricing on the landing page is a placeholder. Change it.
- Dashboard auth is a single shared token; add a proper login before exposing it widely.
