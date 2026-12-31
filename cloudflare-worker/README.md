# Parroty Cloudflare Worker Setup (Free Tier)

This Worker lets your static GitHub Pages PWA (`public/`) talk to a **free-tier Gemini AI tutor** while keeping your API key **100% hidden on the server**.

## 1. Deploy the Worker (2–3 minutes)
Option A — **Cloudflare Dashboard (no terminal needed):**
1. Sign in at Cloudflare → **Workers & Pages** → **Create** → **Create Worker**.
2. Name it `parroty-ai-worker` and click **Deploy**.
3. Click **Edit code**, paste the contents of `cloudflare-worker/worker.js`, and click **Deploy**.
4. Open **Settings → Variables and Secrets**:
   - Add **Secret** `GEMINI_API_KEY` = your free key from Google AI Studio.
   - Add **Variable** `ALLOWED_ORIGINS` = `https://<your-github-username>.github.io` (exact origin, no trailing slash, no `/Parroty12`).
   - *(Optional, recommended)* Add **Variable** `GOOGLE_CLIENT_ID` = your Google OAuth 2.0 **Web** Client ID to require Google Sign-In before calling the AI tutor.

Option B — **CLI:**
```bash
cd cloudflare-worker
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

## 2. Connect the PWA (`public/config.js`)
Copy your Worker URL (e.g. `https://parroty-ai-worker.<subdomain>.workers.dev`) into `public/config.js`:
```js
window.PARROTY_CONFIG = {
  workerUrl: 'https://parroty-ai-worker.<subdomain>.workers.dev',
  googleClientId: '' // Optional: same Web Client ID set in Worker
};
```
*(You can also paste your Worker URL inside the Parroty app under **Settings → Live AI Tutor (Cloudflare Worker)** and tap **Test Connection**.)*

## 3. Optional Google Sign-In Setup
1. In **Google Cloud Console → APIs & Services → Credentials**, create an **OAuth 2.0 Client ID** (type: **Web application**).
2. Add **Authorized JavaScript origins**:
   - `https://<your-github-username>.github.io`
3. Put that Client ID in **both** `GOOGLE_CLIENT_ID` (Cloudflare Worker) and `googleClientId` (`public/config.js`).

> Never commit `GEMINI_API_KEY` to GitHub or place it inside `public/`.
