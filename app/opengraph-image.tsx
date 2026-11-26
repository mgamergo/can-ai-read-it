import { fetchQuery } from "convex/nextjs";
import { ImageResponse } from "next/og";
import { api } from "@/convex/_generated/api";
import { band } from "@/lib/format";
import { displayFont } from "@/lib/ogFont";

export const alt = "Can AI read it? The leaderboard of how readable websites are for AI agents";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image() {
  const card = await fetchQuery(api.leaderboard.card, {}).catch(() => null);
  const top = card && card.kind === "leaderboard" ? card.top : [];
  const total = card && card.kind === "leaderboard" ? card.total : 0;
  const text = "CANAIREADIT?" + top.map((t) => t.domain + Math.round(t.score)).join("") + "0123456789Sites ranked by how readable they are for AI agents#,";
  const font = await displayFont(800, text);
  const sizes = [64, 46, 36, 30, 26];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f3f6ff", color: "#10173d", padding: 48, fontFamily: font ? "Bricolage" : undefined }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fff", borderRadius: 28, padding: "36px 40px", width: 560 }}>
          <div style={{ display: "flex", fontSize: 150, fontWeight: 800, letterSpacing: 14, lineHeight: 1 }}>CAN</div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 800, letterSpacing: 8, lineHeight: 1.05 }}>AI READ</div>
          <div style={{ display: "flex", fontSize: 62, fontWeight: 800, letterSpacing: 6, color: "#2335f5", lineHeight: 1.15 }}>IT?</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", marginLeft: 48, flex: 1 }}>
          {top.length ? (
            top.map((t, i) => (
              <div key={t.domain} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", fontSize: sizes[i], fontWeight: 800, lineHeight: 1.25 }}>
                <span>{t.domain}</span>
                <span style={{ color: band(t.score).hex, marginLeft: 20 }}>{Math.round(t.score)}</span>
              </div>
            ))
          ) : (
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>How readable is the web for AI agents?</div>
          )}
          <div style={{ display: "flex", fontSize: 26, color: "#4b547f", marginTop: 24 }}>{total ? `${total.toLocaleString()} Sites ranked by how readable they are for AI agents` : "Sites ranked by how readable they are for AI agents"}</div>
        </div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Bricolage", data: font, weight: 800 }] : undefined },
  );
}
