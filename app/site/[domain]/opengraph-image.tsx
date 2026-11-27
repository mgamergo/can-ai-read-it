import { fetchQuery } from "convex/nextjs";
import { ImageResponse } from "next/og";
import { api } from "@/convex/_generated/api";
import { LABEL_TEXT, PARTS, SITE_URL, band, fmtPoints, partMax } from "@/lib/format";
import { displayFont } from "@/lib/ogFont";

export const alt = "AI-Ready Score card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

// "stripe.com — AI-Ready 84 · #12 of 1,000" as a share card. Also downloaded from the Share dialog and
// posted on its own, so it names its parts and links back.
export default async function Image({ params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const card = await fetchQuery(api.leaderboard.card, { domain: decodeURIComponent(domain) }).catch(() => null);
  const site = card && card.kind === "site" ? card : null;
  const score = site ? Math.round(site.score) : null;
  const b = score !== null ? band(score) : null;
  const name = site?.domain ?? decodeURIComponent(domain);
  const link = `${SITE_URL.replace(/^https?:\/\//, "")}/site/${name}`;
  const text = name + link + "0123456789.#ofAI-ReadyCan AI read it?/100,TopkFeaturedNotableCommunityReads it easilyfineSquints atCan't readHomepage breakdown" + PARTS.map((p) => p.name).join("");
  const font = await displayFont(800, text);
  const parts = site?.parts;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#ffffff", color: "#10173d", padding: "48px 64px 40px", ...(font && { fontFamily: "Geist" }) }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 30, fontWeight: 800 }}>
          <svg width="44" height="44" viewBox="0 0 64 64" style={{ marginRight: 14 }}>
            <rect width="64" height="64" rx="16" fill="#3b4fd8" />
            <path d="M16 16h32v8H24v4h20v8H24v4h24v8H16z" fill="#ffffff" />
          </svg>
          Can AI read it?
          {site && (
            <span style={{ marginLeft: "auto", fontSize: 26, color: "#4b547f" }}>
              {LABEL_TEXT[site.label]}
            </span>
          )}
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", marginTop: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: name.length > 18 ? 72 : 100, fontWeight: 800, letterSpacing: -2, lineHeight: 1 }}>{name}</div>
            {b && (
              <div style={{ display: "flex", marginTop: 26 }}>
                <div style={{ display: "flex", background: b.hex, color: "#10173d", fontSize: 40, fontWeight: 800, borderRadius: 999, padding: "8px 26px" }}>{b.verdict}</div>
              </div>
            )}
            {site?.rank && (
              <div style={{ display: "flex", fontSize: 40, fontWeight: 800, marginTop: 28, color: "#4b547f" }}>
                {`#${site.rank} of ${site.total?.toLocaleString() ?? ""}`}
              </div>
            )}
            {parts && (
              <div style={{ display: "flex", flexDirection: "column", marginTop: 22 }}>
                {/* The parts are the homepage's; with Docs the Site score can be higher than they add up to. */}
                <div style={{ display: "flex", fontSize: 18, fontWeight: 800, color: "#7d86ad" }}>Homepage breakdown</div>
                {PARTS.map(({ key, name: partName }) => {
                  const max = partMax(parts, key);
                  const pct = max ? (parts[key] / max) * 100 : 0;
                  return (
                    <div key={key} style={{ display: "flex", alignItems: "center", fontSize: 22, fontWeight: 800, color: "#4b547f", marginTop: 6 }}>
                      <div style={{ display: "flex", width: 210 }}>{partName}</div>
                      <div style={{ display: "flex", width: max * 6, height: 14, background: "#e8edfc", borderRadius: 4 }}>
                        <div style={{ display: "flex", width: `${pct}%`, background: band(pct).hex, borderRadius: 4 }} />
                      </div>
                      <div style={{ display: "flex", marginLeft: 12, color: "#7d86ad" }}>{`${fmtPoints(parts[key])}/${fmtPoints(max)}`}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ display: "flex", fontSize: 300, fontWeight: 800, lineHeight: 0.8, letterSpacing: -12, color: b?.hex ?? "#7d86ad" }}>{score ?? "?"}</div>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: "#7d86ad", marginTop: 18 }}>AI-Ready /100</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 22, fontWeight: 800, color: "#7d86ad", marginTop: 20 }}>{link}</div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "Geist", data: font, weight: 800 }] : undefined,
      // Scores rarely change within the hour, so the Share dialog can preview, copy and download the card from one render.
      // The "?" fallback (unknown domain, or Convex down) isn't cached.
      headers: { "Cache-Control": site ? "public, max-age=3600" : "no-store" },
    },
  );
}
