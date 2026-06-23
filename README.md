# SEA Trend Pulse

A dashboard of **trending videos** (TikTok · YouTube · Facebook) and **trending products**
(TikTok Shop · Shopee) across **Southeast Asia**. Built with **Next.js (App Router)** + **Tailwind CSS**,
donut charts via **recharts**, and an **automatic weekly refresh powered by the Claude API**.

## How the data works

- The page reads the latest trend snapshot via `lib/getTrends.js`.
- Once a week, **Vercel Cron** calls `/api/refresh`, which asks **Claude (with web search)** for the
  current Southeast Asia trends, validates the result, and saves it to **Vercel Blob**.
- The home page (ISR, revalidates hourly) then serves that fresh snapshot — no redeploy, no manual push.
- If the store is empty or the API key isn't set yet, the site falls back to the bundled
  seed data in `lib/trendData.js`, so it always renders.

```
Vercel Cron ──weekly──▶ /api/refresh ──▶ Claude API (web search)
                                   │
                                   ▼
                            Vercel Blob (trends.json)
                                   │
                          home page (ISR) reads latest
```

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

## Deploy (no terminal)

Push to a GitHub repo, then import it at https://vercel.com/new → Deploy. Vercel auto-detects Next.js.

## Enable the automatic weekly refresh

After the site is deployed on Vercel:

1. **Add environment variables** (Vercel → Project → Settings → Environment Variables):
   - `ANTHROPIC_API_KEY` — from https://console.anthropic.com
   - `CRON_SECRET` — any random string (e.g. `openssl rand -hex 24`); secures the endpoint.
2. **Create a Blob store**: Vercel → Project → **Storage** → Create **Blob**. This adds
   `BLOB_READ_WRITE_TOKEN` automatically.
3. **Enable web search** for your Anthropic org: Console → Settings → Privacy.
4. **Redeploy** so the new env vars and `vercel.json` cron take effect.

The cron runs **Mondays at 01:00 UTC (09:00 Singapore time)** — see `vercel.json`.

### Test the refresh manually

From the Vercel dashboard: **Settings → Cron Jobs → Run** the `/api/refresh` job. Or call it with the secret:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-SITE.vercel.app/api/refresh
```

A successful run returns `{"ok":true,"updatedAt":"..."}` and the dashboard shows the new data within the hour.

> Cost is small: one weekly run does a handful of web searches (~$0.01 each) plus a short Claude
> generation — a few cents per month.

## Edit the data by hand

`lib/trendData.js` is the **seed / fallback** snapshot (same shape the API produces). Editing it
changes what shows before the first refresh and whenever the live store is unavailable.

## Structure

```
app/
  page.jsx              home page (ISR) — reads latest trends
  api/refresh/route.js  weekly Claude-powered refresh (Vercel Cron target)
components/Dashboard.jsx the whole UI (tabs, filters, cards, charts)
lib/
  getTrends.js          reads the latest snapshot from Blob, falls back to seed
  trendData.js          seed / fallback data
vercel.json             cron schedule
```
