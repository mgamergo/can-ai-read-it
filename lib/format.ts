// Display helpers shared by pages and OG images.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://canaireadit.mgamergo.space").replace(/\/$/, "");

/** Score bands, read like an eye-test result. */
export function band(score: number): { key: 0 | 1 | 2 | 3; verdict: string; color: string; hex: string } {
  if (score >= 80) return { key: 3, verdict: "Reads it easily", color: "var(--band-3)", hex: "#0ea875" };
  if (score >= 60) return { key: 2, verdict: "Reads it fine", color: "var(--band-2)", hex: "#1d8bf0" };
  if (score >= 40) return { key: 1, verdict: "Squints at it", color: "var(--band-1)", hex: "#f0a800" };
  return { key: 0, verdict: "Can't read it", color: "var(--band-0)", hex: "#e5412d" };
}

export const fmtScore = (n: number | null | undefined) => (n === null || n === undefined ? "–" : String(Math.round(n)));

export const LABEL_TEXT = { top1k: "Top 1k", featured: "Featured", community: "Community" } as const;

export const OPENNESS_TEXT = {
  open: "Open to AI bots",
  partial: "Partly open",
  closed: "Closed to AI bots",
  unknown: "Rules unreadable",
} as const;

export const fmtDate = (ms: number | null | undefined) =>
  ms ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "–";

export const hostOf = (url: string | null | undefined) => {
  if (!url) return "";
  try {
    const u = new URL(url);
    return u.host + (u.pathname !== "/" ? u.pathname.replace(/\/$/, "") : "");
  } catch {
    return url;
  }
};

export const ordinal = (n: number) => n.toLocaleString("en-US");
