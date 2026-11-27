# Deploy the Growth Center (≈25 minutes, all free tiers)

The app is a static React bundle (`public/`) plus two serverless functions (`api/state.js`, `api/chat.js`).
No build step is needed on Vercel — the bundle is already built.

## 1. Supabase (saved changes)
1. supabase.com → New project (any region, e.g. Mumbai). Wait until it is ready.
2. SQL Editor → New query → paste the contents of `supabase.sql` → **Run**.
3. Project Settings → API → copy **Project URL** and the **service_role** key (secret; it only lives on the server).

## 2. Gemini (AI analyst)
1. aistudio.google.com → **Get API key** → Create API key → copy it.

## 3. GitHub
1. github.com → New repository (e.g. `campusfest-growth-center`).
2. "uploading an existing file" → drag **everything inside this folder** (api, lib, public, src, tools, data, test, package.json, vercel.json, supabase.sql…) → Commit.

## 4. Vercel
1. vercel.com → Add New → Project → import the repository.
2. Framework preset: **Other**. Leave Build Command empty. Output directory is set by `vercel.json` (`public`).
3. Environment Variables:
   - `GEMINI_API_KEY` = your AI Studio key
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role key
   - optional `GEMINI_MODEL` (default `gemini-3.8-flash`; the server falls back to `gemini-flash-latest`, `gemini-3.5-flash-lite`, `gemini-2.5-flash` if a model is unavailable or rate-limited)
4. Deploy. Open the URL: the sidebar should say **Synced to Supabase**.

## 5. Smoke test
- Overview → first alert → **Create task** → Save → Execution shows it.
- Pipeline → Cedar Pantry → Update stage → Confirmed → Overview shows 25 / 28.
- AI analyst → "How many partnerships are confirmed and what are they worth?" → should say 25, ₹23.50L (after the edit).
- Data → Change log → **Reset to original data** → back to 24 / 28.

## Run locally (optional)
Node 18+: `GEMINI_API_KEY=... node tools/dev-server.mjs` → http://localhost:3000
(Without Supabase variables the app runs in local mode: edits persist in the browser.)
Rebuild the UI after editing `src/`: `node tools/build.mjs` (needs esbuild + react + react-dom + react-icons installed).
