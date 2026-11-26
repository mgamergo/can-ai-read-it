// Free checks (plain HTTP, zero credits): Canonical Homepage, robots.txt, llms.txt, llms-full.txt,
// sitemap, markdown content negotiation and Docs Surface discovery. Import only from "use node" actions.
import { registrable } from "../convex/lib/domains";
import { analyzeHtml, challengeSignal, docsLinks, hostedDocsPlatform, looksLikeDocs } from "./html";
import { type FetchResult, isHtmlType, looksLikeHtml, maybeGunzip, plainFetch } from "./http";
import { classifyAll, parseRobots } from "../convex/lib/robots";
import type { LlmsStatus, SurfaceRaw } from "../convex/lib/types";

// ---------- Canonical Homepage ----------

/** GET the bare domain: https://d/, then https://www.d/, then http://d/. */
export async function fetchHomepage(domain: string): Promise<FetchResult> {
  let last: FetchResult | null = null;
  for (const url of [`https://${domain}/`, `https://www.${domain}/`, `http://${domain}/`]) {
    last = await plainFetch(url, { maxBytes: 8_000_000, timeoutMs: 25_000 });
    if (!last.rec.error && last.rec.status !== null && last.rec.status < 500) break;
  }
  return last!;
}

export type HomepageVerdict = { ok: true; finalUrl: string; challenge: string | null } | { ok: false; reason: string };

/** Is there a homepage worth scanning? A bot wall still counts: it is a data point, not a reason to skip. */
export function judgeHomepage(h: FetchResult): HomepageVerdict {
  const { rec, body } = h;
  if (rec.error || rec.status === null || !rec.finalUrl) return { ok: false, reason: `unreachable (${rec.error ?? "no response"})` };
  const html = body ? body.toString("utf8") : "";
  const challenge = challengeSignal(rec.status, html, rec.headers);
  if (!challenge) {
    if (rec.status >= 400) return { ok: false, reason: `no homepage (HTTP ${rec.status})` };
    if (!isHtmlType(rec.contentType) && !looksLikeHtml(body)) return { ok: false, reason: `no HTML homepage (${rec.contentType ?? "no content-type"})` };
  }
  return { ok: true, finalUrl: rec.finalUrl, challenge };
}

// ---------- llms.txt ----------

export function judgeLlms(status: number | null, ct: string | null, body: Buffer | null): { status: LlmsStatus; bytes: number | null; links: number | null; text: string | null } {
  if (status !== 200 || !body || body.length === 0 || isHtmlType(ct) || looksLikeHtml(body)) return { status: "missing", bytes: null, links: null, text: null };
  const t = body.toString("utf8");
  const firstLine = t.split(/\r?\n/).find((l) => l.trim()) ?? "";
  const links = (t.match(/\[[^\]]*\]\([^)\s]+\)/g) ?? []).length;
  const valid = /^#\s+\S/.test(firstLine) && links > 0;
  return { status: valid ? "valid" : "invalid", bytes: body.length, links, text: t };
}

export function llmsLinks(text: string, base: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    try {
      out.push(new URL(m[1], base).toString());
    } catch {
      // ignore malformed links
    }
  }
  return out;
}

// ---------- sitemap ----------

interface SitemapSummary {
  kind: "urlset" | "index" | "text" | "html" | "unknown";
  urls: number;
  children: string[];
  sample: string[];
}

function summarizeSitemap(buf: Buffer): SitemapSummary {
  const text = maybeGunzip(buf).toString("utf8");
  const head = text.slice(0, 5000);
  const locs = (re: RegExp) => [...text.matchAll(re)].map((m) => m[1].replace(/&amp;/g, "&"));
  if (/<sitemapindex[\s>]/i.test(head)) {
    const children = locs(/<sitemap[\s>][\s\S]*?<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi);
    return { kind: "index", urls: 0, children: children.slice(0, 200), sample: [] };
  }
  if (/<urlset[\s>]/i.test(head)) {
    const urls = locs(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi);
    return { kind: "urlset", urls: urls.length, children: [], sample: urls.slice(0, 2000) };
  }
  if (/<html|<!doctype html/i.test(head.slice(0, 2000))) return { kind: "html", urls: 0, children: [], sample: [] };
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => /^https?:\/\//.test(l));
  if (lines.length) return { kind: "text", urls: lines.length, children: [], sample: lines.slice(0, 2000) };
  return { kind: "unknown", urls: 0, children: [], sample: [] };
}

const MAX_SITEMAP_FETCHES = 4;

export async function checkSitemap(origin: string, declared: string[]): Promise<{ raw: SurfaceRaw["sitemap"]; sample: string[] }> {
  const uniq = [...new Set(declared.filter((u) => /^https?:\/\//i.test(u)))];
  const queue = uniq.length ? [...uniq] : [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`];
  const source = uniq.length ? "robots" : "default";
  let refs = uniq.length || 1;
  const counts: number[] = [];
  const sample: string[] = [];
  let fetched = 0;
  let anyValid = false;
  for (let i = 0; i < queue.length && fetched < MAX_SITEMAP_FETCHES; i++) {
    const r = await plainFetch(queue[i], { accept: "application/xml,text/xml,*/*;q=0.5", maxBytes: 30_000_000, timeoutMs: 25_000 });
    fetched++;
    const s = r.body && r.rec.status === 200 ? summarizeSitemap(r.body) : null;
    if (!s || !["urlset", "index", "text"].includes(s.kind)) {
      if (!uniq.length && i === 0) continue; // try /sitemap_index.xml next
      refs = Math.max(0, refs - 1);
      continue;
    }
    anyValid = true;
    if (!uniq.length) queue.length = i + 1; // found the default sitemap; drop the fallback
    if (s.kind === "index") {
      refs += s.children.length - 1;
      queue.push(...s.children);
    } else {
      counts.push(s.urls);
      if (sample.length < 3000) sample.push(...s.sample.slice(0, 3000 - sample.length));
    }
  }
  const remaining = Math.max(0, refs - counts.length);
  const sum = counts.reduce((a, b) => a + b, 0);
  const avg = counts.length ? sum / counts.length : 0;
  return {
    raw: {
      found: anyValid,
      source: anyValid ? source : null,
      urls: anyValid ? (counts.length ? Math.round(sum + avg * remaining) : null) : null,
      estimated: remaining > 0 && counts.length > 0,
    },
    sample,
  };
}

// ---------- markdown content negotiation ----------

export async function markdownNegotiation(url: string): Promise<{ negotiated: boolean; contentType: string | null }> {
  const r = await plainFetch(url, { accept: "text/markdown", maxBytes: 300_000, timeoutMs: 20_000 });
  const ct = r.rec.contentType;
  const negotiated = r.rec.status === 200 && !!ct && /text\/(x-)?markdown/i.test(ct) && !looksLikeHtml(r.body);
  return { negotiated, contentType: ct };
}

// ---------- per-Surface checks ----------

export interface SurfaceChecks {
  raw: SurfaceRaw;
  llmsText: string | null;
  sitemapSample: string[];
}

/**
 * robots.txt, llms.txt, llms-full.txt and sitemap for one Surface. robots.txt is per host; llms.txt
 * is looked up under the Surface's base path first (example.com/docs/llms.txt), then at the host root.
 */
export async function checkSurface(entryUrl: string, basePath: string): Promise<SurfaceChecks> {
  const u = new URL(entryUrl);
  const origin = u.origin;
  const robotsUrl = `${origin}/robots.txt`;
  const robots = await plainFetch(robotsUrl, { accept: "text/plain,*/*;q=0.5", maxBytes: 2_000_000 });
  const rs = robots.rec.status;
  const robotsText =
    rs === 200 && robots.body && !isHtmlType(robots.rec.contentType) && !looksLikeHtml(robots.body) ? robots.body.toString("utf8") : null;
  const robotsChallenge = robots.body ? challengeSignal(rs, robots.body.toString("utf8").slice(0, 20000)) : null;
  // RFC 9309: 4xx (except bot walls) means no restrictions; 5xx or unreachable means unknown.
  const unknown = rs === null || rs >= 500 || rs === 401 || rs === 403 || rs === 429 || (!!robotsChallenge && !robotsText);
  const parsed = parseRobots(robotsText ?? "");

  const base = basePath === "/" ? "" : basePath.replace(/\/$/, "");
  const llmsCandidates = base ? [`${origin}${base}/llms.txt`, `${origin}/llms.txt`] : [`${origin}/llms.txt`];
  let llms = judgeLlms(null, null, null);
  let llmsUrl = llmsCandidates[llmsCandidates.length - 1];
  for (const c of llmsCandidates) {
    const r = await plainFetch(c, { accept: "text/markdown,text/plain,*/*;q=0.5", maxBytes: 5_000_000 });
    const j = judgeLlms(r.rec.status, r.rec.contentType, r.body);
    if (j.status !== "missing") {
      llms = j;
      llmsUrl = c;
      break;
    }
  }
  const fullUrl = llmsUrl.replace(/llms\.txt$/, "llms-full.txt");
  const full = await plainFetch(fullUrl, { accept: "text/markdown,text/plain,*/*;q=0.5", maxBytes: 2_000_000, timeoutMs: 30_000 });
  let fullStatus: LlmsStatus = "missing";
  if (full.rec.status === 200 && full.body && full.body.length > 0 && !looksLikeHtml(full.body) && !isHtmlType(full.rec.contentType)) {
    const t = full.body.toString("utf8");
    fullStatus = /^#{1,6} /m.test(t) || /\]\([^)\s]+\)/.test(t) ? "valid" : "invalid";
  }
  const sitemap = await checkSitemap(origin, parsed.sitemaps);

  return {
    raw: {
      llmsTxt: { status: llms.status, url: llmsUrl, bytes: llms.bytes, links: llms.links },
      llmsFullTxt: { status: fullStatus, url: fullUrl, bytes: fullStatus === "missing" ? null : full.rec.bytes },
      sitemap: sitemap.raw,
      robots: {
        url: robotsUrl,
        status: rs,
        found: !!robotsText,
        unknown,
        contentSignal: parsed.contentSignal,
        contentUsage: parsed.contentUsage,
        bots: unknown ? null : classifyAll(parsed, u.pathname || "/"),
      },
    },
    llmsText: llms.text,
    sitemapSample: sitemap.sample,
  };
}

// ---------- Docs Surface discovery ----------

export interface DocsFound {
  entryUrl: string;
  host: string;
  basePath: string;
  hosted: boolean; // on another registrable domain (a third-party docs host, or the company's other domain)
  via: "subdomain" | "path" | "llms.txt" | "navigation";
  html: Buffer | null;
  fetch: FetchResult;
}

// Subdomains that are apps or editors, not developer documentation.
const NOT_DEV_DOCS = new Set(["docs.google.com", "docs.qq.com", "docs.zoho.com", "docs.yandex.ru", "docs.yandex.com"]);
const LOGIN = /(^|\.)(accounts?|login|signin|auth|sso|id)\.|\/(login|signin|sign-in|auth|sso|account)(\/|$|\?)/i;
const norm = (u: string) => {
  const x = new URL(u);
  return `${x.host.replace(/^www\./, "")}${x.pathname.replace(/\/+$/, "")}`;
};

async function tryDocsCandidate(
  candidate: string,
  domain: string,
  homeFinal: string,
  via: DocsFound["via"],
  requireDocsWords: boolean,
): Promise<DocsFound | null> {
  const f = await plainFetch(candidate, { maxBytes: 6_000_000, timeoutMs: 20_000 });
  const { rec, body } = f;
  if (rec.error || !rec.finalUrl || rec.status === null || rec.status < 200 || rec.status >= 300) return null;
  if (!isHtmlType(rec.contentType) && !looksLikeHtml(body)) return null;
  const final = new URL(rec.finalUrl);
  if (norm(rec.finalUrl) === norm(homeFinal)) return null; // redirected back to the homepage
  if (LOGIN.test(final.hostname + final.pathname) || NOT_DEV_DOCS.has(final.hostname)) return null;
  const html = body ? body.toString("utf8") : "";
  if (challengeSignal(rec.status, html, rec.headers)) return null;
  const finalReg = registrable(final.hostname);
  const ownDomain = finalReg === domain;
  const platform = hostedDocsPlatform(final.hostname);
  if (!ownDomain && !platform && via === "navigation") return null; // nav links to random third parties
  const a = analyzeHtml(html);
  if (requireDocsWords && !looksLikeDocs(a.meta.title, a.meta.description, rec.finalUrl)) return null;
  const homeHost = new URL(homeFinal).hostname;
  const sameHost = final.hostname === homeHost;
  const firstSeg = final.pathname.split("/").filter(Boolean)[0];
  const docsSeg = !!firstSeg && /^(docs?|documentation|developers?|api|reference|guides?)$/i.test(firstSeg);
  const basePath =
    (sameHost && firstSeg) || docsSeg || (platform && firstSeg && /gitbook|github\.io|gitlab\.io/.test(final.hostname)) ? `/${firstSeg}` : "/";
  if (sameHost && basePath === "/") return null; // same host without a docs path is just the Home Surface
  return { entryUrl: rec.finalUrl, host: final.hostname.toLowerCase(), basePath, hosted: !ownDomain, via, html: body, fetch: f };
}

/**
 * Finds a Site's Docs Surface for free, in the order SPEC.md gives: docs.<d>, developers.<d>,
 * developer.<d>, <d>/docs, links in llms.txt, then navigation links to docs (own or third-party hosts).
 */
export async function discoverDocs(domain: string, homeFinal: string, homeHtml: string | null, homeLlms: string | null): Promise<DocsFound | null> {
  const origin = new URL(homeFinal).origin;
  for (const sub of ["docs", "developers", "developer"]) {
    const found = await tryDocsCandidate(`https://${sub}.${domain}/`, domain, homeFinal, "subdomain", sub !== "docs");
    if (found) return found;
  }
  const byPath = await tryDocsCandidate(`${origin}/docs`, domain, homeFinal, "path", false);
  if (byPath) return byPath;

  const tried = new Set<string>();
  const attempt = async (urls: string[], via: DocsFound["via"]) => {
    for (const u of urls) {
      let base: string;
      try {
        const x = new URL(u);
        const seg = x.pathname.split("/").filter(Boolean)[0];
        base = /(^|\.)(docs|developers?)\./.test(x.hostname) || hostedDocsPlatform(x.hostname) ? `${x.origin}/` : seg ? `${x.origin}/${seg}` : `${x.origin}/`;
      } catch {
        continue;
      }
      if (tried.has(base) || tried.size >= 6) continue;
      tried.add(base);
      const found = await tryDocsCandidate(base, domain, homeFinal, via, true);
      if (found) return found;
    }
    return null;
  };
  if (homeLlms) {
    const docsish = llmsLinks(homeLlms, homeFinal).filter((u) => /(^|\.)(docs|developers?)\.|\/(docs|documentation|developers?|api)(\/|$)/i.test(u.replace(/^https?:\/\//, "")));
    const found = await attempt(docsish, "llms.txt");
    if (found) return found;
  }
  if (homeHtml) {
    const found = await attempt(docsLinks(homeHtml, homeFinal), "navigation");
    if (found) return found;
  }
  return null;
}
