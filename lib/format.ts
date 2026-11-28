// Display helpers shared by pages and OG images.
import { V1_WEIGHTS } from "@/convex/lib/scoring";
import type { PartKey, Weights } from "@/convex/lib/types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://canaireadit.mgamergo.space").replace(/\/$/, "");
export const REPO_URL = "https://github.com/mgamergo/can-ai-read-it";

/** Score bands, read like an eye-test result. `color` is a CSS variable; `hex` is for OG images. */
export function band(score: number): { key: 0 | 1 | 2 | 3; verdict: string; color: string; text: string; bg: string; hex: string } {
  if (score >= 80) return { key: 3, verdict: "Reads it easily", color: "var(--score-3)", text: "text-score-3", bg: "bg-score-3", hex: "#16a36a" };
  if (score >= 60) return { key: 2, verdict: "Reads it fine", color: "var(--score-2)", text: "text-score-2", bg: "bg-score-2", hex: "#2b84d8" };
  if (score >= 40) return { key: 1, verdict: "Squints at it", color: "var(--score-1)", text: "text-score-1", bg: "bg-score-1", hex: "#d98a12" };
  return { key: 0, verdict: "Can't read it", color: "var(--score-0)", text: "text-score-0", bg: "bg-score-0", hex: "#d9442e" };
}

/** The four parts of the score, most heavily weighted by default first. */
export const PARTS: { key: PartKey; name: string }[] = [
  { key: "discoverability", name: "Discoverability" },
  { key: "structure", name: "Structure" },
  { key: "renderability", name: "Renderability" },
  { key: "signal", name: "Signal-to-noise" },
];

/** A stored score's parts. Each carries the weights it was computed with, or none for scoring v1. */
export type Parts = Record<PartKey, number> & { weights?: Weights };

/** The points a part is out of, from the weights its score was computed with. */
export const partMax = (parts: Parts, key: PartKey) => (parts.weights ?? V1_WEIGHTS)[key];

/** "40", or "33.3" for weights that don't divide 100 evenly. */
export const fmtPoints = (n: number) => String(Math.round(n * 10) / 10);

export const fmtScore = (n: number | null | undefined) => (n === null || n === undefined ? "–" : String(Math.round(n)));

export const LABEL_TEXT = { top1k: "Top 1k", featured: "Featured", notable: "Notable", community: "Community" } as const;

export const OPENNESS_TEXT = {
  open: "Open",
  partial: "Partly open",
  closed: "Closed",
  unknown: "Unknown",
} as const;

export const OPENNESS_LONG = {
  open: "Open to AI bots",
  partial: "Partly open to AI bots",
  closed: "Closed to AI bots",
  unknown: "robots.txt unreadable",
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
