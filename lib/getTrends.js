// Returns the latest trend data.
// Reads the most recent snapshot written by /api/refresh to Vercel Blob.
// Falls back to the bundled seed (lib/trendData.js) if the store is empty,
// unconfigured, or returns anything invalid — so the site always renders.
import { list } from "@vercel/blob";
import { trendData as seed } from "./trendData";

export const BLOB_KEY = "trends.json";

export function isValidTrendData(d) {
  try {
    if (!d || !d.meta || !d.videos || !d.products) return false;
    if (!Array.isArray(d.videos?.tiktok?.sounds)) return false;
    if (!Array.isArray(d.videos?.youtube?.items)) return false;
    const sums = [d.products.tiktokShop, d.products.shopee].map((p) =>
      (p?.categories || []).reduce((a, c) => a + (Number(c.share) || 0), 0)
    );
    // category shares should each total ~100
    return sums.every((s) => s >= 95 && s <= 105);
  } catch {
    return false;
  }
}

export async function getTrends() {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) return seed;
    const { blobs } = await list({ prefix: BLOB_KEY, limit: 1 });
    if (!blobs || blobs.length === 0) return seed;
    const res = await fetch(blobs[0].url, { next: { revalidate: 3600 } });
    if (!res.ok) return seed;
    const data = await res.json();
    return isValidTrendData(data) ? data : seed;
  } catch {
    return seed;
  }
}
