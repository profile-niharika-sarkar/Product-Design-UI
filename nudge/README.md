# Nudge — the CRM that lives in WhatsApp

A pocket CRM for businesses of 2–5 people. Everything happens by chatting with one WhatsApp number:
add leads, write notes, set follow-ups, move deals, get nudged at the right time and a morning digest.
A small web board shows the same data when you want the big picture.

Zero dependencies. Node 22.5+ (uses built-in `node:sqlite`). One SQLite file.

## Try it in 1 minute (no WhatsApp needed)

**Clickable demo, no install:** open `demo/index.html` in any browser. It's a single file that runs the real command
engine (`src/when.js` + `src/commands.js`) on an in-memory store, with a sample shop (Lumen Crafts), two teammates and
a week of history. Type into the phone on the left as Asha, Ravi or a new customer; the board on the right updates.
Use **+1 hour / +1 day / Next reminder** to fast-forward the clock so nudges and the morning digest arrive. Data stays in
your browser; **Data → Reset** reseeds it. After changing anything in `src/`, rebuild it with `npm run build:demo`.
UX audit fixes (NUD-001–023) are logged in [`docs/audit-fixes.md`](docs/audit-fixes.md).

**Full server (dry-run mode):**
```bash
npm start            # http://localhost:3000  (landing) · /demo (clickable demo) · /app (board backed by SQLite)
```
Open **/app → "Try it"** and type `help`. Messages are simulated; reminders show up in the outbox.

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
3. **Configure `.env`** (see `.env.example`): `WA_TOKEN`, `WA_PHONE_ID`, `WA_APP_SECRET`, `WA_VERIFY_TOKEN`, `TEAM`, `DASH_TOKEN`.
4. **Webhook.** In Meta → WhatsApp → Configuration set Callback URL `https://YOUR-HOST/webhook`, the verify token from
   your `.env`, and subscribe to the **messages** field.
5. **Each teammate** saves the business number and sends `hi`. (Anyone not in `TEAM` is treated as a customer, so list
   them in `TEAM` or set `JOIN_CODE` and have them send `join <code> TheirName`.)
6. Open `https://YOUR-HOST/app?token=YOUR_DASH_TOKEN`.

### The one WhatsApp rule you must know
WhatsApp only allows free-form messages within **24 hours of the person's last message** to you. Reminders and digests
usually arrive outside that window, so create one **utility message template** in Meta with a single variable, e.g.
`Nudge: {{1}}`, get it approved, and set `WA_TEMPLATE=<name>`. Nudge tries a normal message first and automatically
falls back to the template. Without it, reminders only arrive if the teammate chatted with the bot that day.
Tip: teammates replying `done Priya` or `today` keeps their window open.

## Layout
```
src/when.js      date parser ("tomorrow 5pm")
src/commands.js  command brain: text in → DB changes + replies out
src/db.js        SQLite schema + queries
src/whatsapp.js  Cloud API client, signature check, template fallback
src/memstore.js  in-memory store with db.js's interface (powers the browser demo)
src/server.js    HTTP: /webhook, /api/*, /app, /demo, scheduler (30s tick)
public/          landing page + board
demo/            template.html → index.html (npm run build:demo): standalone browser demo
scripts/         build-demo.js
test/            36 tests (npm test): bot tests run against both SQLite and the in-memory store
```

## Notes & limits
- Single-process by design (SQLite + in-process scheduler). Run one instance.
- Times use a fixed UTC offset (`TZ_OFFSET_MIN`); no daylight-saving handling.
- Phone numbers: 10-digit numbers get `DEFAULT_CC` prepended. Use full international numbers otherwise.
- Incoming media is logged as `[image received]`; text is the focus.
- Customers are messaged only with the auto-reply; team replies to customers happen in each person's own WhatsApp via
  the `wa.me` link (keeps conversations personal and avoids sharing one inbox).
- Pricing on the landing page is a placeholder. Change it.
- Dashboard auth is a single shared token; add a proper login before exposing it widely.
