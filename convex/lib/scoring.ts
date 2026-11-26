// AI-Ready Score v1. Pure: depends only on stored raw results, never on the network.
// Every number here is explained in METHODOLOGY.md and on /methodology. Keep them in sync, and bump
// SCORING_VERSION whenever a weight or threshold changes (then run `npx convex run rescore:all`).
import type { PageRaw, ScoreParts, SurfaceRaw } from "./types";

export const SCORING_VERSION = 1;

/** Points available per part. Four parts × 25 = 100. */
export const POINTS = {
  discoverability: {
    llmsTxtExists: 4, // llms.txt is served as text (not an HTML error page)
    llmsTxtValid: 3, // starts with "# Title" and links to at least one page
    llmsTxtSize: 1, // between 200 bytes and 500 KB
    llmsTxtLinks: 2, // 1 point for ≥3 links, 2 for ≥10
    llmsFullTxt: 3, // 3 if valid, 1 if present but not markdown-like
    sitemap: 6, // a sitemap with at least one URL (from robots.txt or /sitemap.xml)
    markdown: 6, // 6 for Accept: text/markdown negotiation, 3 for a <link rel="alternate" type="text/markdown">
  },
  renderability: { full: 25, fullAtRatio: 0.9 }, // 25 × min(1, ratio / 0.9)
  structure: {
    jsonld: 6, // 6 with a schema.org type, 2 if JSON-LD exists but none parses
    oneH1: 3, // 3 for exactly one <h1>, 1 for several
    subheadings: 2, // at least two h2–h6
    noSkips: 2, // headings never jump a level going down (h1 → h3)
    title: 2,
    description: 4,
    openGraph: 3, // 1 each for og:title, og:description, og:image
    lang: 3, // <html lang>
  },
  signal: { full: 25, ratioLow: 0.002, ratioHigh: 0.05, boilerFull: 0.4, boilerZero: 0.85 },
} as const;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const round1 = (x: number) => Math.round(x * 10) / 10;
const logScale = (x: number, lo: number, hi: number) =>
  x <= 0 ? 0 : clamp01((Math.log10(x) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)));

export function discoverabilityScore(s: SurfaceRaw, p: PageRaw): number {
  const D = POINTS.discoverability;
  let pts = 0;
  const l = s.llmsTxt;
  if (l.status !== "missing") {
    pts += D.llmsTxtExists;
    if (l.status === "valid") pts += D.llmsTxtValid;
    if (l.bytes !== null && l.bytes >= 200 && l.bytes <= 500_000) pts += D.llmsTxtSize;
    if ((l.links ?? 0) >= 10) pts += D.llmsTxtLinks;
    else if ((l.links ?? 0) >= 3) pts += D.llmsTxtLinks / 2;
  }
  if (s.llmsFullTxt.status === "valid") pts += D.llmsFullTxt;
  else if (s.llmsFullTxt.status === "invalid") pts += 1;
  if (s.sitemap.found && (s.sitemap.urls ?? 1) > 0) pts += D.sitemap;
  if (p.markdown.negotiated) pts += D.markdown;
  else if (p.markdown.altLink) pts += D.markdown / 2;
  return pts;
}

/** Share of the rendered text that is already there without JavaScript (0–1), or null if unknown. */
export function noJsRatio(p: PageRaw): number | null {
  if (p.rendered.status !== "ok") return null;
  const raw = p.http.challenge || p.http.error ? 0 : p.http.words;
  if (p.rendered.words <= 0) return raw > 0 ? 1 : 0;
  return clamp01(raw / p.rendered.words);
}

/** A page "needs JS" when less than half of its rendered text exists without JavaScript. */
export const needsJs = (p: PageRaw): boolean => {
  const r = noJsRatio(p);
  return r !== null && r < 0.5;
};

export function renderabilityScore(p: PageRaw): number {
  const r = noJsRatio(p);
  if (r === null) return 0; // the page could not be rendered at all: an agent can't read it either
  return POINTS.renderability.full * Math.min(1, r / POINTS.renderability.fullAtRatio);
}

export function structureScore(p: PageRaw): number {
  const S = POINTS.structure;
  const st = p.structure;
  if (st.source === "none") return 0;
  let pts = 0;
  if (st.jsonldTypes.length > 0) pts += S.jsonld;
  else if (st.jsonldBlocks > 0) pts += 2;
  if (st.h1Count === 1) pts += S.oneH1;
  else if (st.h1Count > 1) pts += 1;
  if (st.h2PlusCount >= 2) pts += S.subheadings;
  if (st.headingCount > 0 && st.headingSkips === 0) pts += S.noSkips;
  if (st.title) pts += S.title;
  if (st.description) pts += S.description;
  pts += (st.ogTitle ? 1 : 0) + (st.ogDescription ? 1 : 0) + (st.ogImage ? 1 : 0);
  if (st.lang) pts += S.lang;
  return pts;
}

/** Share of the rendered text that is navigation, header/footer chrome or link lists. */
export function boilerplateShare(p: PageRaw): number | null {
  const r = p.rendered;
  if (r.status !== "ok" || r.chars <= 0) return null;
  return clamp01((r.boilerplateChars + r.linkChars) / r.chars);
}

export function signalScore(p: PageRaw): number {
  const G = POINTS.signal;
  const r = p.rendered;
  if (r.status !== "ok" || r.htmlBytes <= 0 || r.words <= 0) return 0;
  const density = logScale(r.markdownChars / r.htmlBytes, G.ratioLow, G.ratioHigh);
  const boiler = boilerplateShare(p) ?? 1;
  const clean = clamp01((G.boilerZero - boiler) / (G.boilerZero - G.boilerFull));
  return G.full * (0.5 * density + 0.5 * clean);
}

/** False when our reader refused the page for its own policy reasons: we can't measure it, so no score. */
export const isMeasurable = (p: PageRaw): boolean =>
  p.rendered.status !== "unsupported" && !(p.rendered.status === "failed" && /do not support this site/i.test(p.rendered.error ?? ""));

export function scorePage(surface: SurfaceRaw, page: PageRaw): ScoreParts {
  const parts = {
    discoverability: round1(discoverabilityScore(surface, page)),
    renderability: round1(renderabilityScore(page)),
    structure: round1(structureScore(page)),
    signal: round1(signalScore(page)),
  };
  return { ...parts, total: round1(parts.discoverability + parts.renderability + parts.structure + parts.signal) };
}

/**
 * Site score = Home + 0.5 × max(0, Docs − Home), or Home when there is no Docs Surface.
 * "Adding a front door for agents can never lower your score."
 */
export function siteScore(home: number, docs: number | null | undefined): number {
  if (docs === null || docs === undefined) return round1(home);
  return round1(home + 0.5 * Math.max(0, docs - home));
}

/** Share (0–100) of the given scores strictly below `score`. "Better than 72% of the top 1,000." */
export function percentile(score: number, all: number[]): number | null {
  if (!all.length) return null;
  const below = all.filter((s) => s < score).length;
  return Math.round((100 * below) / all.length);
}
