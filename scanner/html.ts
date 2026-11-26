// HTML measurements shared by the raw (no-JS) page and the Firecrawl-rendered page. The same
// extractor runs on both, so the no-JS ratio compares like with like. Ported from the earlier CLI.
// Uses cheerio, so import this only from "use node" actions.
import { load } from "cheerio";
import type { AnyNode, Element } from "domhandler";
import type { PageRaw } from "../convex/lib/types";

const DROP = new Set(["script", "style", "noscript", "template", "svg", "canvas", "iframe", "object", "head", "title", "meta", "link"]);
const LANDMARK_TAGS = new Set(["nav", "aside"]);
const LANDMARK_ROLES = new Set(["navigation", "banner", "contentinfo", "complementary", "menu", "menubar", "search"]);
const SECTIONING = new Set(["article", "aside", "main", "nav", "section"]);

type Doc = ReturnType<typeof load>;

function isHidden(el: Element): boolean {
  const a = el.attribs ?? {};
  if ("hidden" in a) return true;
  if (a["aria-hidden"] === "true" && el.name !== "body") return true;
  const style = (a.style ?? "").replace(/\s+/g, "").toLowerCase();
  return style.includes("display:none") || style.includes("visibility:hidden");
}

export interface TextStats {
  words: number;
  chars: number;
  boilerplateChars: number;
  linkChars: number;
}

/** Visible text: everything in <body> except scripts, styles, hidden elements and similar. */
export function textStats($: Doc): TextStats {
  const root = $("body").get(0) ?? $.root().get(0);
  const s: TextStats = { words: 0, chars: 0, boilerplateChars: 0, linkChars: 0 };
  const walk = (node: AnyNode, inLandmark: boolean, inLink: boolean, sectioned: boolean) => {
    if (node.type === "text") {
      const t = (node as unknown as { data: string }).data.replace(/\s+/g, " ").trim();
      if (!t) return;
      s.chars += t.length;
      s.words += t.split(" ").length;
      if (inLandmark) s.boilerplateChars += t.length;
      else if (inLink) s.linkChars += t.length;
      return;
    }
    if (node.type !== "tag" && node.type !== "root") return;
    const el = node as Element;
    const name = (el.name ?? "").toLowerCase();
    if (node.type === "tag" && (DROP.has(name) || isHidden(el))) return;
    const role = (el.attribs?.role ?? "").toLowerCase();
    const landmark =
      inLandmark || LANDMARK_TAGS.has(name) || LANDMARK_ROLES.has(role) || ((name === "header" || name === "footer") && !sectioned);
    for (const c of el.children ?? []) walk(c, landmark, inLink || name === "a", sectioned || SECTIONING.has(name));
  };
  if (root) walk(root as AnyNode, false, false, false);
  return s;
}

export interface Heading {
  level: number;
  text: string;
}

export function headings($: Doc): Heading[] {
  const out: Heading[] = [];
  $("h1,h2,h3,h4,h5,h6").each((_, el) => {
    if (isHidden(el as Element)) return;
    const text = $(el).text().replace(/\s+/g, " ").trim();
    out.push({ level: Number((el as Element).name.slice(1)), text: text.slice(0, 100) });
  });
  return out;
}

/** Level jumps that skip a rank going down (h1 -> h3). */
export function skippedLevels(hs: Heading[]): number {
  let skips = 0;
  for (let i = 1; i < hs.length; i++) if (hs[i].level > hs[i - 1].level + 1) skips++;
  return skips;
}

export interface HeadMeta {
  title: string | null;
  description: string | null;
  lang: string | null;
  og: Record<string, string>;
  generator: string | null;
  rating: string | null;
  jsonldBlocks: number;
  jsonldInvalid: number;
  jsonldTypes: string[];
  altMarkdown: string | null;
}

function collectTypes(v: unknown, out: Set<string>, depth = 0): void {
  if (depth > 12 || v === null || typeof v !== "object") return;
  if (Array.isArray(v)) {
    for (const x of v) collectTypes(x, out, depth + 1);
    return;
  }
  const o = v as Record<string, unknown>;
  const t = o["@type"];
  const add = (x: unknown) => typeof x === "string" && out.add(x.replace(/^https?:\/\/schema\.org\//, ""));
  if (Array.isArray(t)) t.forEach(add);
  else add(t);
  for (const [k, x] of Object.entries(o)) if (k !== "@context") collectTypes(x, out, depth + 1);
}

export function headMeta($: Doc): HeadMeta {
  const meta = (sel: string) => {
    const v = $(sel).first().attr("content");
    return v && v.trim() ? v.trim() : null;
  };
  const og: Record<string, string> = {};
  $('meta[property^="og:"], meta[name^="og:"]').each((_, el) => {
    const k = ($(el).attr("property") ?? $(el).attr("name") ?? "").toLowerCase();
    const v = ($(el).attr("content") ?? "").trim();
    if (k && v && !(k in og)) og[k] = v.slice(0, 300);
  });
  const types = new Set<string>();
  let blocks = 0;
  let invalid = 0;
  $('script[type="application/ld+json"]').each((_, el) => {
    blocks++;
    const raw = $(el).text().trim().replace(/^<!--|-->$/g, "");
    try {
      collectTypes(JSON.parse(raw), types);
    } catch {
      invalid++;
    }
  });
  const title = $("title").first().text().replace(/\s+/g, " ").trim();
  return {
    title: title || null,
    description: meta('meta[name="description" i]') ?? meta('meta[property="og:description" i]') ?? null,
    lang: ($("html").attr("lang") ?? "").trim() || null,
    og,
    generator: meta('meta[name="generator" i]'),
    rating: meta('meta[name="rating" i]'),
    jsonldBlocks: blocks,
    jsonldInvalid: invalid,
    jsonldTypes: [...types].slice(0, 40),
    altMarkdown: $('link[rel~="alternate" i][type="text/markdown" i]').first().attr("href") ?? null,
  };
}

/** Signals that a page is a bot challenge / block page rather than the real page. */
export function challengeSignal(status: number | null, html: string, headers: Record<string, string> = {}): string | null {
  const h = html.slice(0, 20000).toLowerCase();
  if (h.includes("cf-chl") || h.includes("just a moment...") || h.includes("challenges.cloudflare.com/turnstile")) return "cloudflare_challenge";
  if (h.includes("_incapsula_resource") || h.includes("incapsula incident")) return "imperva_block";
  if (h.includes("px-captcha") || h.includes("_pxhd")) return "perimeterx_block";
  if (h.includes("captcha-delivery.com") || headers["x-datadome"]) return "datadome_block";
  if (h.includes("access denied") && (h.includes("akamai") || h.includes("reference #"))) return "akamai_block";
  if (status === 403 || status === 429 || status === 401) return `http_${status}`;
  return null;
}

export const loadHtml = (html: string): Doc => load(html);

/** Everything about one HTML document that scoring needs. */
export function analyzeHtml(html: string): { text: TextStats; meta: HeadMeta; heads: Heading[] } {
  const $ = load(html);
  return { text: textStats($), meta: headMeta($), heads: headings($) };
}

export function structureFrom(a: ReturnType<typeof analyzeHtml> | null, source: "rendered" | "raw"): PageRaw["structure"] {
  if (!a) {
    return {
      source: "none",
      title: false,
      description: false,
      lang: null,
      ogTitle: false,
      ogDescription: false,
      ogImage: false,
      jsonldBlocks: 0,
      jsonldInvalid: 0,
      jsonldTypes: [],
      h1Count: 0,
      h2PlusCount: 0,
      headingCount: 0,
      headingSkips: 0,
      outline: [],
    };
  }
  const { meta, heads } = a;
  return {
    source,
    title: !!meta.title,
    description: !!meta.description,
    lang: meta.lang,
    ogTitle: !!meta.og["og:title"],
    ogDescription: !!meta.og["og:description"],
    ogImage: !!meta.og["og:image"],
    jsonldBlocks: meta.jsonldBlocks,
    jsonldInvalid: meta.jsonldInvalid,
    jsonldTypes: meta.jsonldTypes,
    h1Count: heads.filter((h) => h.level === 1).length,
    h2PlusCount: heads.filter((h) => h.level >= 2).length,
    headingCount: heads.length,
    headingSkips: skippedLevels(heads),
    outline: heads.slice(0, 30),
  };
}

// ---------- Docs Surface helpers ----------

/** Third-party docs hosts. A Docs Surface on one of these is Hosted Docs. */
export const DOCS_HOSTS: [suffix: string, platform: string][] = [
  ["mintlify.app", "Mintlify"],
  ["mintlify.dev", "Mintlify"],
  ["readme.io", "ReadMe"],
  ["gitbook.io", "GitBook"],
  ["readthedocs.io", "Read the Docs"],
  ["readthedocs.org", "Read the Docs"],
  ["document360.io", "Document360"],
  ["stoplight.io", "Stoplight"],
  ["redoc.ly", "Redocly"],
  ["github.io", "GitHub Pages"],
  ["gitlab.io", "GitLab Pages"],
  ["netlify.app", "Netlify"],
  ["vercel.app", "Vercel"],
  ["pages.dev", "Cloudflare Pages"],
  ["notion.site", "Notion"],
  ["buildwithfern.com", "Fern"],
  ["docs.rs", "docs.rs"],
];

export function hostedDocsPlatform(host: string): string | null {
  const h = host.toLowerCase();
  for (const [suf, name] of DOCS_HOSTS) if (h === suf || h.endsWith("." + suf)) return name;
  return null;
}

/** Docs platform from the HTML itself (works for self-hosted docs on the Site's own domain too). */
export function detectDocsPlatform(html: string, host: string, generator: string | null): string | null {
  const g = (generator ?? "").toLowerCase();
  const h = html.slice(0, 400_000);
  const checks: [string, boolean][] = [
    ["Mintlify", g.includes("mintlify") || /mintlify|mintcdn\.com/i.test(h)],
    ["Docusaurus", g.includes("docusaurus") || /docusaurus/i.test(h)],
    ["GitBook", g.includes("gitbook") || /gitbook\.(com|io)\//i.test(h)],
    ["ReadMe", g.includes("readme") || /readme\.(io|com)\/|rm-Sidebar|hub-sidebar/i.test(h)],
    ["Fern", /buildwithfern|fern-docs/i.test(h)],
    ["Nextra", g.includes("nextra") || /nextra/i.test(h)],
    ["VitePress", g.includes("vitepress") || /vitepress|VPDoc/i.test(h)],
    ["Starlight", g.includes("starlight") || /starlight/i.test(h)],
    ["MkDocs", g.includes("mkdocs") || /mkdocs|md-sidebar/i.test(h)],
    ["Sphinx", g.includes("sphinx") || /_static\/(sphinx|doctools)|sphinxsidebar/i.test(h)],
    ["Redocly", g.includes("redocly") || /redocly|redoc-wrap/i.test(h)],
    ["Fumadocs", /fumadocs/i.test(h)],
    ["Hugo", g.includes("hugo")],
  ];
  for (const [name, hit] of checks) if (hit) return name;
  return hostedDocsPlatform(host);
}

const DOCS_TEXT = /^(docs|documentation|developers?|developer docs|api|api docs|api reference|reference|dev docs|guides|sdk|sdks)$/i;
const DOCS_HREF = /(^|\.)(docs|developers?|dev)\.|\/(docs|documentation|developers?|api-reference|reference)(\/|$)/i;

/** Links on a page that point to developer docs, by anchor text or URL shape (own or third-party host). */
export function docsLinks(html: string, baseUrl: string): string[] {
  const $ = load(html);
  const out: string[] = [];
  $("a[href]").each((_, el) => {
    const href = ($(el).attr("href") ?? "").trim();
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) return;
    let u: URL;
    try {
      u = new URL(href, baseUrl);
    } catch {
      return;
    }
    if (!/^https?:$/.test(u.protocol)) return;
    const byText = DOCS_TEXT.test(text);
    const byHost = !!hostedDocsPlatform(u.hostname);
    const byHref = DOCS_HREF.test(u.hostname + u.pathname);
    if (byText || (byHref && text.length < 40) || (byHost && text.length < 40)) out.push(u.toString());
  });
  return [...new Set(out)].slice(0, 30);
}

/** Text that suggests a page is developer documentation. */
export const looksLikeDocs = (title: string | null, description: string | null, url: string): boolean =>
  /\b(docs?|documentation|developers?|api|reference|guides?|sdk|quickstart|getting started)\b/i.test(`${title ?? ""} ${description ?? ""} ${url}`);
