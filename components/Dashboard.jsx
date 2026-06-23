"use client";

import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const PALETTE = ["#7c5cff", "#22d3ee", "#ff2d7a", "#ffc83d", "#5ad6a0", "#ff8a5c"];
const GRADIENTS = [
  "linear-gradient(135deg,#7c5cff,#22d3ee)",
  "linear-gradient(135deg,#ff2d7a,#ff8a5c)",
  "linear-gradient(135deg,#22d3ee,#5ad6a0)",
  "linear-gradient(135deg,#ffc83d,#ff8a5c)",
  "linear-gradient(135deg,#7c5cff,#ff2d7a)",
  "linear-gradient(135deg,#5ad6a0,#22d3ee)",
];

const BADGE = {
  tiktok: "bg-[rgba(255,45,85,0.16)] text-[#ff6b8a] border border-[rgba(255,45,85,0.35)]",
  youtube: "bg-[rgba(255,59,48,0.14)] text-[#ff7a72] border border-[rgba(255,59,48,0.32)]",
  facebook: "bg-[rgba(24,119,242,0.16)] text-[#69a8ff] border border-[rgba(24,119,242,0.35)]",
  shopee: "bg-[rgba(238,77,45,0.16)] text-[#ff8a66] border border-[rgba(238,77,45,0.35)]",
  shop: "bg-[rgba(37,244,238,0.13)] text-[#5ff0ec] border border-[rgba(37,244,238,0.3)]",
};

function formatDate(iso) {
  const m = /(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || "");
  if (!m) return iso || "—";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [, y, mo, d, h, min] = m;
  let hh = parseInt(h, 10);
  const ampm = hh >= 12 ? "PM" : "AM";
  hh = hh % 12 || 12;
  return `${months[+mo - 1]} ${+d}, ${y} · ${hh}:${min} ${ampm} GMT+8`;
}

// Real YouTube thumbnail from a watch/short URL; null for search links.
function ytThumb(url) {
  const m = /(?:youtu\.be\/|[?&]v=)([\w-]{11})/.exec(url || "");
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null;
}

function productEmoji(cat) {
  const c = (cat || "").toLowerCase();
  if (c.includes("beauty") || c.includes("skincare")) return "💄";
  if (c.includes("fashion")) return "👗";
  if (c.includes("smart home")) return "📷";
  if (c.includes("applianc")) return "🍳";
  if (c.includes("electronic")) return "🎧";
  if (c.includes("health")) return "💊";
  if (c.includes("toy")) return "🤖";
  if (c.includes("sustain")) return "♻️";
  return "🛍️";
}

function fbEmoji(cat) {
  const c = (cat || "").toLowerCase();
  if (c.includes("sport")) return "⚽";
  if (c.includes("commerce") || c.includes("market")) return "🛒";
  if (c.includes("reel")) return "🎞️";
  if (c.includes("group")) return "👥";
  return "📘";
}

function Badge({ kind, children }) {
  return (
    <span className={`text-[11px] font-extrabold tracking-wide px-2.5 py-1 rounded-md uppercase ${BADGE[kind]}`}>
      {children}
    </span>
  );
}

function PanelHead({ kind, label, title }) {
  return (
    <div className="flex items-center gap-3 mt-8 mb-3.5">
      <Badge kind={kind}>{label}</Badge>
      <h2 className="text-[19px] font-bold">{title}</h2>
    </div>
  );
}

// Image / art tile at the top of a card. Shows a real image when `img` is set,
// otherwise a category gradient with an emoji. If the image fails to load it
// falls back to the gradient + emoji underneath.
function Media({ img, emoji, seed = 0, tall = false }) {
  return (
    <div
      className={`relative w-full ${tall ? "h-32" : "h-28"} grid place-items-center overflow-hidden`}
      style={{ background: GRADIENTS[seed % GRADIENTS.length] }}
    >
      <span className="text-[40px]" style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,.4))" }}>{emoji}</span>
      {img && (
        <img
          src={img}
          alt=""
          loading="lazy"
          onError={(e) => { e.currentTarget.style.display = "none"; }}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
    </div>
  );
}

function MediaCard({ media, children }) {
  return (
    <div className="surface card-hover relative overflow-hidden rounded-2xl border border-line">
      {media}
      <div className="p-4 relative">{children}</div>
    </div>
  );
}

function Rank({ n }) {
  return <span className="absolute top-3 right-3.5 text-[13px] font-extrabold text-muted2/60">#{n}</span>;
}

function Donut({ data }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div className="h-[230px] w-full">
      {ready && (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="#0b0d14" strokeWidth={3}>
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: "#11141f", border: "1px solid #262c40", borderRadius: 10, fontSize: 13 }}
              itemStyle={{ color: "#eef1f8" }}
              labelStyle={{ color: "#9aa3bd" }}
              formatter={(v, n) => [`${v}%`, n]}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

function Legend({ items, suffix = "" }) {
  return (
    <div className="mt-3.5 flex flex-col gap-2">
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2.5 text-[13px] text-muted">
          <i className="w-2.5 h-2.5 rounded-sm flex-none" style={{ background: PALETTE[i % PALETTE.length] }} />
          {it.name} — <b className="text-ink">{it.value}{suffix}</b>
        </div>
      ))}
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-3.5 py-[7px] rounded-full text-[13px] font-semibold border transition
        ${active ? "bg-ink text-bg border-ink" : "bg-card text-muted border-line hover:text-ink hover:border-accent"}`}
    >
      {children}
    </button>
  );
}

export default function Dashboard({ data }) {
  const [tab, setTab] = useState("videos");
  const [vf, setVf] = useState("all");
  const [pf, setPf] = useState("all");

  const tt = data.videos.tiktok;
  const yt = data.videos.youtube;
  const fb = data.videos.facebook;
  const shop = data.products.tiktokShop;
  const shopee = data.products.shopee;

  const showV = (k) => vf === "all" || vf === k;
  const showP = (k) => pf === "all" || pf === k;

  return (
    <div className="max-w-[1180px] mx-auto px-5">
      {/* Header */}
      <header className="pt-9 pb-2.5">
        <div className="flex items-center gap-3.5 flex-wrap">
          <div className="logo-orb w-[46px] h-[46px] rounded-[13px] grid place-items-center text-2xl flex-none">📈</div>
          <div>
            <h1 className="font-extrabold tracking-tight text-[clamp(22px,3.4vw,32px)]">SEA Trend Pulse</h1>
            <div className="text-muted text-sm mt-0.5">
              Trending videos &amp; products across Southeast Asia — TikTok · YouTube · Facebook · Shopee
            </div>
          </div>
        </div>
        <div className="flex gap-2.5 flex-wrap mt-4 items-center">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-[7px] text-[13px] text-ink border border-[rgba(124,92,255,0.4)] bg-gradient-to-r from-[rgba(124,92,255,0.25)] to-[rgba(34,211,238,0.18)]">
            🌏 <b className="font-semibold">{data.meta.region}</b>
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-card border border-line px-3 py-[7px] text-[13px] text-muted">
            <span className="w-2 h-2 rounded-full bg-[#5ad6a0] shadow-[0_0_0_4px_rgba(90,214,160,0.18)]" />
            Updated <b className="text-ink font-semibold">{formatDate(data.meta.lastUpdated)}</b>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card border border-line px-3 py-[7px] text-[13px] text-muted">
            🔄 Auto-refreshed weekly
          </span>
        </div>
      </header>

      {/* Tabs */}
      <nav className="flex gap-2 mt-6 mb-2 border-b border-line flex-wrap">
        {[
          ["videos", "🎬 Trending Videos"],
          ["products", "🛍️ Trending Products"],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-3 text-[15px] font-semibold rounded-t-lg border-b-2 transition
              ${tab === k ? "text-ink border-accent" : "text-muted border-transparent hover:text-ink hover:bg-white/[0.03]"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* VIDEOS */}
      {tab === "videos" && (
        <div>
          <div className="flex gap-2 flex-wrap mt-5">
            <Chip active={vf === "all"} onClick={() => setVf("all")}>All platforms</Chip>
            <Chip active={vf === "tiktok"} onClick={() => setVf("tiktok")}>TikTok</Chip>
            <Chip active={vf === "youtube"} onClick={() => setVf("youtube")}>YouTube</Chip>
            <Chip active={vf === "facebook"} onClick={() => setVf("facebook")}>Facebook</Chip>
          </div>

          {/* TikTok */}
          {showV("tiktok") && (
            <section className="my-7">
              <PanelHead kind="tiktok" label="TikTok" title="Trending sounds" />
              <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
                {tt.sounds.map((s) => (
                  <MediaCard key={s.rank} media={<Media emoji="🎵" seed={s.rank} />}>
                    <Rank n={s.rank} />
                    <h3 className="text-[15.5px] font-bold leading-snug pr-7 mb-1.5">{s.title}</h3>
                    <div className="text-xs text-accent2 font-semibold mb-2">{s.tag}</div>
                    <p className="text-[13px] text-muted">{s.note}</p>
                    <div className="mt-3">
                      <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-md uppercase tracking-wide heat-${s.heat}`}>{s.heat}</span>
                    </div>
                  </MediaCard>
                ))}
              </div>

              <div className="text-xs uppercase tracking-[1px] text-muted2 font-bold mt-6 mb-2.5">Viral formats</div>
              <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
                {tt.formats.map((f, i) => (
                  <MediaCard key={i} media={<Media emoji="🎬" seed={i + 2} />}>
                    <h3 className="text-[15.5px] font-bold leading-snug mb-1.5">{f.title}</h3>
                    <p className="text-[13px] text-muted">{f.note}</p>
                    <div className="mt-3"><span className="text-xs font-bold text-accent2">{f.metric}</span></div>
                  </MediaCard>
                ))}
              </div>

              <div className="text-xs uppercase tracking-[1px] text-muted2 font-bold mt-6 mb-2.5">Hashtags to watch</div>
              <div className="flex flex-wrap gap-2">
                {tt.hashtags.map((h, i) => (
                  <div key={i} className="bg-card border border-line rounded-full px-3.5 py-2 text-[13px]">
                    <b className="text-accent2">{h.tag}</b>
                    <small className="block text-muted text-[11px] font-normal">{h.note}</small>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* YouTube */}
          {showV("youtube") && (
            <section className="my-7">
              <PanelHead kind="youtube" label="YouTube" title={`Trending videos — ${yt.region}`} />
              <div className="grid [grid-template-columns:340px_1fr] gap-[18px] items-start max-[760px]:grid-cols-1">
                <div className="surface2 rounded-2xl border border-line p-5">
                  <div className="text-[15px] font-bold leading-snug mb-4">What&apos;s dominating the feed</div>
                  <Donut data={[
                    { name: "Gaming", value: yt.mix.gaming },
                    { name: "Music", value: yt.mix.music },
                    { name: "Other", value: yt.mix.other },
                  ]} />
                  <Legend suffix="%" items={[
                    { name: "Gaming", value: yt.mix.gaming },
                    { name: "Music", value: yt.mix.music },
                    { name: "Other", value: yt.mix.other },
                  ]} />
                </div>
                <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
                  {yt.items.map((v) => (
                    <MediaCard key={v.rank} media={<Media tall img={ytThumb(v.url)} emoji="▶️" seed={v.rank} />}>
                      <Rank n={v.rank} />
                      <h3 className="text-[15.5px] font-bold leading-snug pr-7 mb-1.5">{v.title}</h3>
                      <p className="text-[13px] text-muted">{v.channel}</p>
                      <div className="flex gap-2 flex-wrap mt-3 items-center">
                        <span className="text-[11.5px] bg-card2 border border-line px-2.5 py-[3px] rounded-md text-muted">{v.cat}</span>
                        {v.url && (
                          <a className="text-[#8fb6ff] text-[12.5px] font-semibold hover:underline" href={v.url} target="_blank" rel="noopener noreferrer">Watch ↗</a>
                        )}
                      </div>
                    </MediaCard>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Facebook */}
          {showV("facebook") && (
            <section className="my-7">
              <PanelHead kind="facebook" label="Facebook" title="What's circulating" />
              <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
                {fb.items.map((f, i) => (
                  <MediaCard key={i} media={<Media emoji={fbEmoji(f.cat)} seed={i + 1} />}>
                    <h3 className="text-[15.5px] font-bold leading-snug mb-1.5">{f.title}</h3>
                    <p className="text-[13px] text-muted">{f.note}</p>
                    <div className="mt-3"><span className="text-[11.5px] bg-card2 border border-line px-2.5 py-[3px] rounded-md text-muted">{f.cat}</span></div>
                  </MediaCard>
                ))}
              </div>
              <p className="text-muted text-sm mt-3">{fb.note}</p>
            </section>
          )}
        </div>
      )}

      {/* PRODUCTS */}
      {tab === "products" && (
        <div>
          <div className="flex gap-2 flex-wrap mt-5">
            <Chip active={pf === "all"} onClick={() => setPf("all")}>All stores</Chip>
            <Chip active={pf === "shop"} onClick={() => setPf("shop")}>TikTok Shop</Chip>
            <Chip active={pf === "shopee"} onClick={() => setPf("shopee")}>Shopee</Chip>
          </div>

          {showP("shop") && <ProductSection kind="shop" label="TikTok Shop" p={shop} />}
          {showP("shopee") && <ProductSection kind="shopee" label="Shopee" p={shopee} />}
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-line mt-10 pt-6 pb-12 text-muted text-[12.5px]">
        <div>{data.meta.note}</div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2.5">
          {data.sources.map((s, i) => (
            <a key={i} className="text-[#8fb6ff] hover:underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>
          ))}
        </div>
        <div className="mt-3.5 opacity-60">
          SEA Trend Pulse · aggregated from public trend trackers &amp; market reports · not affiliated with TikTok, YouTube, Meta or Shopee.
        </div>
      </footer>
    </div>
  );
}

function ProductSection({ kind, label, p }) {
  return (
    <section className="my-7">
      <PanelHead kind={kind} label={label} title="Best-selling categories & products" />
      <div className="grid [grid-template-columns:340px_1fr] gap-[18px] items-start max-[760px]:grid-cols-1">
        <div className="surface2 rounded-2xl border border-line p-5">
          <div className="text-[15px] font-bold leading-snug mb-4">{p.headline}</div>
          <Donut data={p.categories.map((c) => ({ name: c.name, value: c.share }))} />
          <Legend suffix="%" items={p.categories.map((c) => ({ name: c.name, value: c.share }))} />
        </div>
        <div>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
            {p.items.map((it) => (
              <MediaCard key={it.rank} media={<Media emoji={productEmoji(it.cat)} seed={it.rank} />}>
                <Rank n={it.rank} />
                <h3 className="text-[15.5px] font-bold leading-snug pr-7 mb-1.5">{it.name}</h3>
                <p className="text-[13px] text-muted">{it.note}</p>
                <div className="flex gap-2 flex-wrap mt-3 items-center">
                  <span className="text-[11.5px] bg-card2 border border-line px-2.5 py-[3px] rounded-md text-muted">{it.cat}</span>
                  {it.price && (
                    <span className="text-xs font-extrabold text-accent2 bg-[rgba(34,211,238,0.12)] px-2.5 py-[3px] rounded-md">{it.price}</span>
                  )}
                  {it.growth && (
                    <span className="text-xs font-extrabold text-[#6fe0ac] bg-[rgba(90,214,160,0.12)] px-2.5 py-[3px] rounded-md">{it.growth}</span>
                  )}
                </div>
              </MediaCard>
            ))}
          </div>
          <div className="bg-[rgba(124,92,255,0.09)] border border-[rgba(124,92,255,0.28)] rounded-xl p-3.5 text-[13.5px] text-ink mt-4 flex gap-2.5">
            <span className="text-base">💡</span>
            <span>{p.insight}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
