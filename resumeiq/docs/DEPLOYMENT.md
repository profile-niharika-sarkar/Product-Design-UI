# Deployment

Supabase first, then Cloudflare, then Vercel. Everything runs on free plans except OpenAI, which is billed separately.
Run the commands from the `resumeiq/` folder.

## 1. Supabase

1. Create a project at https://supabase.com/dashboard. Keep the database password.
2. Apply the schema. This creates the tables, RLS policies, functions and the three private buckets.

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npm run db:push
   ```

3. From the project's API settings, copy the **project URL** and the **publishable key**. ResumeIQ never needs the secret key.
4. In Authentication settings:
   - Set the **Site URL** to your Vercel address.
   - Add the redirect URLs `https://YOUR_APP/dashboard` and `https://YOUR_APP/reset-password`.
   - Set the minimum password length to 8 and keep email confirmation on.
   - Add your own SMTP provider before launch. Supabase's built-in sender is for testing and has a very low limit.

`supabase/config.jsonc` affects local development only. Do not run `supabase config push` with it.

## 2. Cloudflare Workers

1. In `worker/wrangler.jsonc`, set `ALLOWED_ORIGINS` to your Vercel address, for example `https://resumeiq.vercel.app`.
   Separate several with commas. Matching is exact, so a preview deployment works only if you add its address.
2. Check that `OPENAI_MODEL` is available to your OpenAI account and supports Structured Outputs.
3. Deploy, then add the secrets:

   ```bash
   npx wrangler login
   npm run deploy:api
   cd worker
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
   npx wrangler secret put OPENAI_API_KEY
   ```

4. Open `https://YOUR_WORKER/api/health`. It should show `"database": true` and `"ai": true`.

| Setting | Where | Purpose |
| --- | --- | --- |
| `OPENAI_MODEL` | `vars` | Model name. Default `gpt-5.4-mini` |
| `OPENAI_REASONING_EFFORT` | `vars`, optional | Sent only if set |
| `AI_DAILY_LIMIT` | `vars` | AI calls per user in 24 hours. Default 40 |
| `AI_LIMITER`, `IP_LIMITER` | `ratelimits` | 10 AI calls a minute per user; 240 requests a minute per address |

Set a monthly budget in your OpenAI account as well. The daily limit is per user, not for the whole app.

**CPU time.** Workers Free allows 10 ms per request. Typical exports measured 4-10 ms on a development machine, so a very
long resume could exceed it and return error 1102. If you see that in the Workers logs, move to the paid plan. No code changes are needed.

## 3. Vercel

1. Import the GitHub repository and set **Root Directory** to `resumeiq`. `vercel.json` provides the rest, including the
   SPA fallback and security headers.
2. Add these environment variables for Production, and for Preview if you use it:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Project URL |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
   | `VITE_API_URL` | Your Worker address, without a trailing slash |

3. Deploy. Later pushes to the production branch deploy automatically. Vercel reads the variables at build time, so
   redeploy after changing one.

Vercel's Hobby plan is for non-commercial use. Move to a paid plan before charging customers.

## 4. GitHub

`.github/workflows/resumeiq.yml` runs the unit tests, the frontend build and a Worker bundle check when `resumeiq/`
changes. Deploy the Worker by hand as above, or connect the repository under Workers Builds with the root directory
`resumeiq` and the deploy command `npm run deploy:api`.

## 5. Check the live app

1. Sign up and confirm by email.
2. Upload a resume, check it, and save it.
3. Analyze a job, generate a resume, and read the review page closely. This is the first use of the real model.
4. Export both formats.
5. Sign up a second account and confirm it sees none of the first account's data.
