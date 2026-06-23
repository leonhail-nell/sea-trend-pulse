// Weekly trend refresh endpoint.
// Triggered by Vercel Cron (see vercel.json). Asks Claude to web-search the
// latest Southeast Asia trends, returns them in our schema, validates, and
// writes the snapshot to Vercel Blob. The home page reads that snapshot.
import Anthropic from "@anthropic-ai/sdk";
import { put } from "@vercel/blob";
import { BLOB_KEY, isValidTrendData } from "../../../lib/getTrends";

export const runtime = "nodejs";
export const maxDuration = 60; // web search + generation can take a while
export const dynamic = "force-dynamic";

// Haiku keeps the whole search + generate cycle inside the serverless time limit.
const MODEL = "claude-haiku-4-5-20251001";

const SYSTEM = `You are a trends research assistant for a Southeast Asia social-media and e-commerce dashboard.
Use web search to gather the most current information you can for THIS WEEK across Indonesia, the Philippines, Vietnam, Thailand, Malaysia and Singapore.
You must reply with ONLY a single JSON object that exactly matches the requested shape — no preamble, no commentary, no markdown code fences. Your entire reply must start with { and end with }.`;

const INSTRUCTION = `Research the current trending videos and trending products across Southeast Asia and return them as JSON with EXACTLY this shape (same keys, same nesting):

{
  "meta": { "region": "Southeast Asia", "note": "<one short sentence about sourcing>" },
  "videos": {
    "tiktok": {
      "sounds": [ { "rank": 1, "title": "<song — artist>", "tag": "<short hashtag or use>", "note": "<1 sentence>", "heat": "Exploding|Rising|Hot|Steady" } ],
      "formats": [ { "title": "<format name>", "note": "<1 sentence>", "metric": "<e.g. 12M videos / Viral>" } ],
      "hashtags": [ { "tag": "#example", "note": "<short>" } ]
    },
    "youtube": {
      "region": "Philippines / SEA",
      "mix": { "gaming": 40, "music": 38, "other": 22 },
      "items": [ { "rank": 1, "title": "<video title>", "channel": "<channel>", "cat": "Music|Gaming|Sports|...", "url": "https://youtu.be/VIDEOID" } ]
    },
    "facebook": {
      "note": "<short caveat that FB has no public trending feed>",
      "items": [ { "title": "<trend>", "note": "<1 sentence>", "cat": "Reels|Sports|Groups|Commerce" } ]
    }
  },
  "products": {
    "tiktokShop": {
      "headline": "<one headline stat>",
      "categories": [ { "name": "<category>", "share": 30 } ],
      "items": [ { "rank": 1, "name": "<SPECIFIC product incl. brand — e.g. 'Laneige Lip Sleeping Mask'>", "cat": "<category>", "price": "<approx local price, e.g. '₱650' / 'Rp89.000' / 'RM45'>", "note": "<what it is + why it is going viral right now>" } ],
      "insight": "<one insight sentence>"
    },
    "shopee": {
      "headline": "<one headline stat>",
      "categories": [ { "name": "<category>", "share": 23 } ],
      "items": [ { "rank": 1, "name": "<SPECIFIC product incl. brand/model — e.g. 'Xiaomi Smart Band 9'>", "cat": "<category>", "price": "<approx local price>", "growth": "<e.g. +120% YoY or Top seller>", "note": "<what it is + why it is going viral right now>" } ],
      "insight": "<one insight sentence>"
    }
  },
  "sources": [ { "label": "<source name>", "url": "https://..." } ]
}

Requirements:
- Be fast and efficient: use AT MOST 4 web searches total, batching related topics into broad queries (e.g. one search for SEA TikTok/YouTube trends, one for trending products). Do not over-search.
- Provide about 5 tiktok.sounds, 4 tiktok.formats, 4 tiktok.hashtags, 6 youtube.items, 3 facebook.items, 5 tiktokShop.items, 6 shopee.items, and 4 sources.
- PRODUCTS MUST BE SPECIFIC, NAMED, CURRENTLY-VIRAL ITEMS: include the brand and exact product name (e.g. "COSRX Advanced Snail 96 Mucin Essence", not "Korean skincare"). For each, give an approximate price in the local currency (price field) and make the note explain WHY it is trending right now (a viral video/creator, a deal, a feature). The "categories" arrays stay as category-level shares; only the "items" need to be specific products.
- Each "categories" array's "share" values MUST sum to exactly 100.
- "mix" gaming+music+other MUST sum to 100.
- For youtube.items prefer real watch URLs like https://youtu.be/VIDEOID or https://www.youtube.com/watch?v=VIDEOID so thumbnails work; a youtube.com/results?search_query=... URL is an acceptable fallback.
- Output ONLY the JSON object.`;

const TOOLS = [
  {
    type: "web_search_20250305",
    name: "web_search",
    max_uses: 4,
    // Region focus is driven by the prompt; the web_search tool's user_location
    // only supports certain country codes (SG is rejected), so we omit it.
  },
];

function extractJson(text) {
  if (!text) return null;
  let s = text.trim();
  // strip optional ```json fences
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const i = s.indexOf("{");
  const j = s.lastIndexOf("}");
  if (i < 0 || j < 0 || j <= i) return null;
  try {
    return JSON.parse(s.slice(i, j + 1));
  } catch {
    return null;
  }
}

// Current wall-clock time in GMT+8, as an ISO string the UI can parse.
function seaTimestamp() {
  return new Date(Date.now() + 8 * 3600 * 1000)
    .toISOString()
    .replace(/\.\d+Z$/, "+08:00");
}

export async function GET(req) {
  // Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set.
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }
  // Diagnostic: /api/refresh?debug=1 reports which env vars the live function sees
  // (booleans only — never the values). Safe to leave in; remove later if you like.
  if (new URL(req.url).searchParams.get("debug") === "1") {
    return Response.json({
      ok: true,
      debug: {
        vercelEnv: process.env.VERCEL_ENV || null,
        hasAnthropicKey: !!process.env.ANTHROPIC_API_KEY,
        hasBlobToken: !!process.env.BLOB_READ_WRITE_TOKEN,
        hasCronSecret: !!process.env.CRON_SECRET,
      },
    });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ ok: false, error: "ANTHROPIC_API_KEY is not set" }, { status: 500 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ ok: false, error: "Vercel Blob is not configured" }, { status: 500 });
  }

  try {
    const client = new Anthropic();
    const messages = [{ role: "user", content: INSTRUCTION }];

    let resp = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      temperature: 0,
      system: SYSTEM,
      tools: TOOLS,
      messages,
    });

    // Server-side web search can pause the turn; resume until it completes.
    let guard = 0;
    while (resp.stop_reason === "pause_turn" && guard++ < 6) {
      messages.push({ role: "assistant", content: resp.content });
      resp = await client.messages.create({
        model: MODEL,
        max_tokens: 4096,
        temperature: 0,
        system: SYSTEM,
        tools: TOOLS,
        messages,
      });
    }

    const text = (resp.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    const data = extractJson(text);
    if (!data) throw new Error("Model did not return parseable JSON");

    data.meta = data.meta || {};
    data.meta.region = data.meta.region || "Southeast Asia";
    data.meta.lastUpdated = seaTimestamp();
    if (!data.meta.note) {
      data.meta.note = "Researched from live web sources via Claude. Figures are the latest available at refresh time.";
    }

    if (!isValidTrendData(data)) throw new Error("Returned data failed schema validation");

    await put(BLOB_KEY, JSON.stringify(data), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });

    return Response.json({ ok: true, updatedAt: data.meta.lastUpdated });
  } catch (err) {
    return Response.json({ ok: false, error: String(err?.message || err) }, { status: 500 });
  }
}
