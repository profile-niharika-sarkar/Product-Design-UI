<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/86d9fecd-bded-4e8a-9912-f8bbf25ef6d3

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key, if needed.
3. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `.env.local` to enable booking requests to be emailed to admin@thebradburygroup.net. Keep SMTP credentials in environment variables or your hosting provider's secrets; never put them in client code.
4. Run the app:
   `npm run dev`

For production, run `npm run build` and then `npm start`. The server serves the built site and the booking email API. Configure the SMTP variables in the production environment before accepting requests.
