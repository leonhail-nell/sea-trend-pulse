# SEA Trend Pulse

A dashboard of **trending videos** (TikTok · YouTube · Facebook) and **trending products**
(TikTok Shop · Shopee) across **Southeast Asia**. Built with **Next.js (App Router)** + **Tailwind CSS**,
with donut charts via **recharts**.

## Run locally

```bash
npm install      # first time only — regenerates node_modules for your machine
npm run dev      # open http://localhost:3000
npm run build    # production build
```

## Deploy to Vercel (no terminal)

1. Push this folder to a GitHub repo.
2. Go to https://vercel.com/new → **Import** the repo → **Deploy**.
   Vercel auto-detects Next.js — no configuration needed.

## Edit the trend data

All content lives in **`lib/trendData.js`** — one plain object:

- `videos.tiktok` — trending sounds, viral formats, hashtags
- `videos.youtube` — trending videos + the gaming/music/other mix used by the chart
- `videos.facebook` — what's circulating on Reels / Groups / Marketplace
- `products.tiktokShop` / `products.shopee` — category shares (donut chart) + ranked products
- `meta.lastUpdated` — shown in the header

Category `share` values feed the donut charts and should add up to 100 per store.
Update the object, save, and the dashboard reflects it on the next build/refresh.

## Structure

```
app/            layout, page, global styles (Tailwind)
components/     Dashboard.jsx — the whole UI (tabs, filters, cards, charts)
lib/            trendData.js — all the data (edit this to refresh content)
```
