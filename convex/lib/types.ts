// Shapes of the raw check results stored in the database. Scores are always recomputed from these,
// so changing a weight rescores every Site without spending credits (see convex/rescore.ts).
import type { Verdict } from "./robots";

/** "unsupported": Firecrawl refuses to load the site as a matter of its own policy. That says nothing
 * about the Site, so such a page is recorded but not scored (see docs/DECISIONS-LOG.md). */
export type RenderStatus = "ok" | "blocked" | "error_page" | "failed" | "unsupported" | "skipped";

/** Measurements of one page: plain HTTP (no JS) versus Firecrawl (rendered). */
export interface PageRaw {
  url: string;
  finalUrl: string | null;
  http: {
    status: number | null;
    contentType: string | null;
    bytes: number;
    error: string | null;
    challenge: string | null; // bot wall / challenge page detected on the plain fetch
    words: number; // visible words without JS
  };
  rendered: {
    status: RenderStatus;
    httpStatus: number | null;
    challenge: string | null;
    error: string | null;
    words: number;
    chars: number;
    boilerplateChars: number; // nav / header / footer / aside / ARIA landmarks
    linkChars: number; // link text outside those landmarks
    htmlBytes: number; // rendered DOM size
    markdownChars: number;
  };
  structure: {
    source: "rendered" | "raw" | "none";
    title: boolean;
    description: boolean;
    lang: string | null;
    ogTitle: boolean;
    ogDescription: boolean;
    ogImage: boolean;
    jsonldBlocks: number;
    jsonldInvalid: number;
    jsonldTypes: string[];
    h1Count: number;
    h2PlusCount: number;
    headingCount: number;
    headingSkips: number;
    outline: { level: number; text: string }[];
  };
  markdown: {
    negotiated: boolean; // returned text/markdown for Accept: text/markdown
    contentType: string | null;
    altLink: boolean; // <link rel="alternate" type="text/markdown">
  };
  meta: { title: string | null; description: string | null; generator: string | null };
}

export type LlmsStatus = "valid" | "invalid" | "missing";

/** Free checks that belong to a Surface (its host), not to one page. */
export interface SurfaceRaw {
  llmsTxt: { status: LlmsStatus; url: string; bytes: number | null; links: number | null };
  llmsFullTxt: { status: LlmsStatus; url: string; bytes: number | null };
  sitemap: { found: boolean; source: "robots" | "default" | null; urls: number | null; estimated: boolean };
  robots: {
    url: string;
    status: number | null;
    found: boolean;
    unknown: boolean; // 5xx / 401 / 403 / 429 / unreachable: the rules could not be read
    contentSignal: Record<string, string> | null;
    contentUsage: string[];
    bots: Record<string, Verdict> | null; // null when unknown
  };
}

export type PartKey = "discoverability" | "structure" | "renderability" | "signal";

/** Points each part is out of. Always adds up to 100 once normalised. */
export type Weights = Record<PartKey, number>;

export interface ScoreParts extends Record<PartKey, number> {
  total: number;
  weights: Weights; // the weights these parts were computed with
}
