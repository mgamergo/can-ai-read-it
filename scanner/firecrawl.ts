// Firecrawl v2 client. Only two calls are ever made:
//  - POST /v2/scrape: markdown + html + rawHtml + viewport screenshot, 1 credit when a document comes back
//  - POST /v2/map: 1 credit per call, used once per Site to pick Deep Pages
// No JSON/LLM extraction (+4 credits), proxy pinned to "basic" (the default "auto" can escalate to
// enhanced), and a blocked page is recorded as a data point, never retried with another proxy.
// Credit accounting is done by the caller (convex/credits.ts) around every attempt.
import { sleep } from "./http";

const API = "https://api.firecrawl.dev/v2";
export const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

export function scrapeBody(url: string): Record<string, unknown> {
  return {
    url,
    formats: ["markdown", "html", "rawHtml", { type: "screenshot", fullPage: false, quality: 70, viewport: { width: 1280, height: 800 } }],
    onlyMainContent: false, // keep nav/header/footer: signal-to-noise needs them
    blockAds: true, // also hides most cookie banners; no extra cost
    proxy: "basic",
    timeout: 60_000,
    maxAge: 0, // a fresh render, dated now
    storeInCache: false,
  };
}

export interface ScrapeData {
  markdown: string;
  html: string | null;
  rawHtml: string | null;
  screenshot: string | null;
  metadata: { statusCode?: number; title?: string; description?: string; url?: string; sourceURL?: string; error?: string; [k: string]: unknown };
}

export interface CallOutcome<T> {
  httpStatus: number | null; // Firecrawl API status
  ok: boolean;
  data: T | null;
  error: string | null;
  retryAfterMs: number | null;
  /** Credits we assume were charged. A returned document costs 1; "no document" is free. Unknown = 1 (conservative). */
  charged: number;
  basis: "document" | "no-document" | "unknown";
}

async function post<T>(path: string, body: unknown, apiKey: string, timeoutMs: number): Promise<{ status: number | null; json: T | null; text: string; retryAfter: string | null }> {
  try {
    const r = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await r.text();
    let json: T | null = null;
    try {
      json = JSON.parse(text) as T;
    } catch {
      json = null;
    }
    return { status: r.status, json, text: text.slice(0, 300), retryAfter: r.headers.get("retry-after") };
  } catch (e) {
    return { status: null, json: null, text: String(e).slice(0, 300), retryAfter: null };
  }
}

export async function scrapeOnce(url: string, apiKey: string): Promise<CallOutcome<ScrapeData>> {
  const r = await post<{ success?: boolean; data?: Partial<ScrapeData>; error?: string }>("/scrape", scrapeBody(url), apiKey, 120_000);
  const d = r.json?.data;
  if (r.status === 200 && r.json?.success && d) {
    return {
      httpStatus: 200,
      ok: true,
      data: {
        markdown: typeof d.markdown === "string" ? d.markdown : "",
        html: typeof d.html === "string" ? d.html : null,
        rawHtml: typeof d.rawHtml === "string" ? d.rawHtml : null,
        screenshot: typeof d.screenshot === "string" ? d.screenshot : null,
        metadata: (d.metadata ?? {}) as ScrapeData["metadata"],
      },
      error: null,
      retryAfterMs: null,
      charged: 1,
      basis: "document",
    };
  }
  const known = r.status !== null; // Firecrawl answered without a document: not charged
  return {
    httpStatus: r.status,
    ok: false,
    data: null,
    error: (r.json?.error ?? r.text ?? "unknown").slice(0, 300),
    retryAfterMs: r.retryAfter && Number.isFinite(Number(r.retryAfter)) ? Number(r.retryAfter) * 1000 : null,
    charged: known ? 0 : 1,
    basis: known ? "no-document" : "unknown",
  };
}

export async function mapOnce(url: string, apiKey: string): Promise<CallOutcome<string[]>> {
  const r = await post<{ success?: boolean; links?: ({ url: string } | string)[]; error?: string }>(
    "/map",
    { url, sitemap: "include", includeSubdomains: true, ignoreQueryParameters: true, limit: 5000 },
    apiKey,
    90_000,
  );
  if (r.status === 200 && r.json?.success && Array.isArray(r.json.links)) {
    const links = r.json.links.map((l) => (typeof l === "string" ? l : l.url)).filter((u): u is string => typeof u === "string");
    return { httpStatus: 200, ok: true, data: links, error: null, retryAfterMs: null, charged: 1, basis: "document" };
  }
  const known = r.status !== null && r.status !== 200;
  return {
    httpStatus: r.status,
    ok: false,
    data: null,
    error: (r.json?.error ?? r.text ?? "unknown").slice(0, 300),
    retryAfterMs: null,
    charged: known ? 0 : 1,
    basis: known ? "no-document" : "unknown",
  };
}

export function backoffMs(attempt: number, retryAfterMs: number | null): number {
  if (retryAfterMs !== null) return Math.min(retryAfterMs, 60_000);
  return Math.min(30_000, 2000 * 2 ** (attempt - 1)) + Math.random() * 1000;
}

export async function creditBalance(apiKey: string): Promise<{ remainingCredits: number; planCredits?: number } | null> {
  try {
    const r = await fetch(`${API}/team/credit-usage`, { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return null;
    return ((await r.json()) as { data?: { remainingCredits: number; planCredits?: number } }).data ?? null;
  } catch {
    return null;
  }
}

export { sleep };
