# ResumeIQ

Tailors a master resume to a job description, checks every rewritten line against the original, estimates ATS
compatibility, and exports PDF and DOCX.

```
Browser ── Vercel (React, Vite, Tailwind)
   │  sign-in only ─────────────► Supabase Auth
   └─ all data ─► Cloudflare Worker (Hono) ─┬─► Workers AI (or OpenAI)
                  user's own token ─────────┴─► Supabase Postgres and Storage (RLS)
```

| Folder | Contents |
| --- | --- |
| `web/` | Frontend |
| `worker/` | API: `routes/`, `ai/` (client, schemas, prompts, services), `export/` (PDF, DOCX, report), `lib/` |
| `shared/` | Used by both: resume shape, templates, ATS scoring, fabrication guard |
| `supabase/` | Migrations: tables, RLS, functions, private buckets |
| `docs/DEPLOYMENT.md` | Supabase, Cloudflare, Vercel and GitHub, step by step |

## Run it locally

Needs Node 22+ and Docker.

```bash
npm install
npm run db:start          # local Supabase; prints the URL and publishable key
cp worker/.dev.vars.example worker/.dev.vars     # add the publishable key
cp web/.env.example web/.env.local               # add the publishable key
npx wrangler login        # free Cloudflare account, for Workers AI
npm run dev:api           # http://localhost:8787
npm run dev:web           # http://localhost:5173, in a second terminal
```

Sent emails (password reset, confirmation) appear at http://127.0.0.1:54324. Workers AI has
no local version, so development calls run on your Cloudflare account and use its free daily allowance.

## Test it

```bash
npm test                  # guard, scoring, matching, Workers AI handling
npm run test:integration  # the real Worker against local Supabase; needs db:start
```

Both suites replace the AI service with a stand-in that sometimes fabricates content, to prove it is removed.
They do not check a live model's writing.

## How accuracy is enforced

The model never returns employers, titles, dates, education or certifications. Code copies those from the master resume.
The model returns only prose, and each bullet must cite the source bullets it rewrites. `shared/src/guard.js` then checks it:

- **Removed, original restored:** a number, scale, tool or name that is not in the source; a line with no source.
- **Flagged for the user:** a skill taken from a different role, or wording that implies more seniority.
- **Skills** can be reordered or dropped, never added, except ones the user ticks as true.

The user sees each rewrite beside its original and must approve before anything is saved. These are text checks: they
cannot catch every subtle overstatement, which is why approval is required.

## Design decisions

- **Workers AI is the default AI service.** It needs no key and has a free daily allowance. `AI_PROVIDER` switches to OpenAI.
  Workers AI does not guarantee the reply's structure, so `worker/src/ai/conform.js` repairs it or asks once more.
- **The API holds no service-role key.** It forwards the user's token, so Row Level Security also applies to the backend.
- **PDF text is extracted in the browser.** Workers Free allows 10 ms of CPU per request, too little for PDF parsing.
  The Worker still checks type and size, reads DOCX and TXT itself, and stores the file.
- **PDF and DOCX are written by small in-house modules.** `pdf-lib` and `docx` used about 100 ms and 37 ms on a cold start here.
- **ATS scoring uses fixed rules, not AI.** It is free, instant and repeatable.
- **One layout, three renderers.** `shared/src/layout.js` feeds the preview, the PDF and the DOCX.
- **A 13th table, `ai_usage`,** holds the per-user daily quota and token counts.

## Limits

- PDF export covers Latin scripts. Accents outside Western European are simplified (Ż becomes Z), and other scripts get
  a clear error. DOCX supports every script.
- Scanned PDFs have no text to read and are refused. There is no OCR.
- Files up to 4 MB, resumes up to 30,000 characters, job descriptions up to 15,000.
