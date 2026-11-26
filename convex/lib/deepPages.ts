// Deep Page selection (Featured and Lookup). Pure and deterministic; no AI.
//
// 1. One Firecrawl /map call lists the Site's URLs (plus free llms.txt links for Hosted Docs).
// 2. URLs are assigned to a Surface and grouped by path pattern: the first path segment below the
//    Surface's base path, after dropping a leading locale segment ("/en-us/pricing" -> "pricing").
// 3. Each group gets a category: docs -> product -> pricing -> blog -> others (that is the priority).
// 4. Groups that repeat one template (lots of near-identical product or user pages, e.g. /p/123,
//    /user/alice) are skipped, unless they are docs, pricing or blog groups.
// 5. One page per group until the page limit is reached: docs groups first (at most half the Deep
//    Page slots when other groups exist), then one group per category per round: product, pricing,
//    blog, others, product, … so the Home Surface gets varied detail.
// 6. A single-page app whose routes all look alike gets its Entry Pages only.

export type DeepCategory = "docs" | "product" | "pricing" | "blog" | "others";
export const CATEGORY_ORDER: DeepCategory[] = ["docs", "product", "pricing", "blog", "others"];

export interface SurfaceScope {
  kind: "home" | "docs";
  host: string; // lower-case hostname
  basePath: string; // "/" for a whole host, "/docs" for a path-based Docs Surface
  entryUrl: string;
}

export interface DeepPick {
  url: string;
  surface: "home" | "docs";
  group: string;
  category: DeepCategory;
}

export interface DeepSelection {
  picks: DeepPick[];
  groups: { key: string; surface: "home" | "docs"; category: DeepCategory; size: number; skipped: null | "template" | "limit" }[];
  skippedReason: null | "spa" | "no_urls";
}

/** At or above this many URLs, a group whose URLs all share one shape counts as a repeated template. */
export const TEMPLATE_MIN_URLS = 50;
const TEMPLATE_SHARE = 0.9;

const LANGS = new Set("en de fr es it pt ja ko zh ru nl pl sv tr ar he vi th cs da fi nb hu ro el hi uk".split(" "));
const isLocale = (seg: string) => /^[a-z]{2}[-_][a-z]{2,4}$/i.test(seg) || LANGS.has(seg.toLowerCase());
const ASSET = /\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|json|xml|txt|pdf|zip|gz|mp4|mp3|woff2?|ttf|rss|atom)$/i;
const SKIP_SEGMENTS = new Set(["login", "signin", "sign-in", "signup", "sign-up", "register", "logout", "auth", "account", "cart", "checkout", "search", "tag", "tags", "author", "authors", "cdn-cgi", "wp-admin", "wp-json", "feed"]);

const CATEGORY_WORDS: [DeepCategory, RegExp][] = [
  ["docs", /^(docs?|documentation|developers?|dev|api|apis|reference|guides?|learn|tutorials?|manual|handbook|sdk|sdks|help|support|kb|knowledge-?base|getting-started|quickstart)$/],
  ["product", /^(products?|features?|platform|solutions?|use-?cases?|services?|integrations?|enterprise|customers?|why-.*|tour|overview|apps?|tools?)$/],
  ["pricing", /^(pricing|plans?|prices?|billing|buy|subscribe|compare)$/],
  ["blog", /^(blog|blogs|news|newsroom|press|articles?|posts?|stories|changelog|updates|insights|resources|engineering)$/],
];

function categorize(segment: string, surface: "home" | "docs"): DeepCategory {
  if (surface === "docs") return "docs";
  for (const [cat, re] of CATEGORY_WORDS) if (re.test(segment)) return cat;
  return "others";
}

function pathSegments(pathname: string): string[] {
  return pathname.split("/").filter(Boolean).map((s) => decodeURIComponent(s).toLowerCase());
}

function underBase(pathname: string, base: string): boolean {
  if (base === "/" || base === "") return true;
  const b = base.replace(/\/$/, "");
  return pathname === b || pathname.startsWith(b + "/");
}

/** Shape of a path, e.g. /p/12345 and /p/67890 share "p/*"; used to spot repeated templates. */
function shape(segs: string[]): string {
  return segs.map((s, i) => (i === 0 ? s : "*")).join("/") + `#${segs.length}`;
}

const norm = (u: URL) => `${u.protocol}//${u.host.toLowerCase()}${u.pathname.replace(/\/+$/, "") || "/"}`;

export function selectDeepPages(input: {
  urls: string[];
  surfaces: SurfaceScope[];
  maxPages: number; // total pages for the Site, Entry Pages included
  homeNeedsJs?: boolean;
}): DeepSelection {
  const { surfaces } = input;
  const entryKeys = new Set(surfaces.map((s) => norm(new URL(s.entryUrl))));
  const slots = Math.max(0, input.maxPages - surfaces.length);

  // Docs scope first so that docs.example.com/x or example.com/docs/x is not counted as Home.
  const scopes = [...surfaces].sort((a, b) => (a.kind === "docs" ? -1 : 1) - (b.kind === "docs" ? -1 : 1));
  type Item = { url: string; segs: string[]; surface: "home" | "docs" };
  const groups = new Map<string, { surface: "home" | "docs"; first: string; items: Item[] }>();
  const seen = new Set<string>();

  for (const raw of input.urls) {
    let u: URL;
    try {
      u = new URL(raw);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(u.protocol) || ASSET.test(u.pathname)) continue;
    const key = norm(u);
    if (seen.has(key) || entryKeys.has(key)) continue;
    seen.add(key);
    const host = u.hostname.toLowerCase();
    const scope = scopes.find((s) => (s.host === host || s.host === host.replace(/^www\./, "")) && underBase(u.pathname, s.basePath));
    if (!scope) continue;
    let segs = pathSegments(u.pathname);
    const baseSegs = pathSegments(scope.basePath);
    segs = segs.slice(baseSegs.length);
    if (segs.length && isLocale(segs[0])) segs = segs.slice(1);
    if (!segs.length) continue; // a locale copy of the Entry Page
    if (SKIP_SEGMENTS.has(segs[0])) continue;
    const gkey = `${scope.kind}:${segs[0]}`;
    const g = groups.get(gkey) ?? { surface: scope.kind, first: segs[0], items: [] };
    g.items.push({ url: `${u.protocol}//${u.host}${u.pathname}`, segs, surface: scope.kind });
    groups.set(gkey, g);
  }

  const out: DeepSelection = { picks: [], groups: [], skippedReason: null };
  if (!groups.size) {
    out.skippedReason = "no_urls";
    return out;
  }

  const described = [...groups.entries()].map(([key, g]) => {
    const category = categorize(g.first, g.surface);
    const shapes = new Map<string, number>();
    for (const it of g.items) shapes.set(shape(it.segs), (shapes.get(shape(it.segs)) ?? 0) + 1);
    const top = Math.max(...shapes.values());
    const templated =
      g.items.length >= TEMPLATE_MIN_URLS &&
      top / g.items.length >= TEMPLATE_SHARE &&
      !["docs", "pricing", "blog"].includes(category);
    return { key, g, category, templated };
  });

  const usable = described.filter((d) => !d.templated);
  // A single-page app whose routes all look alike: only templated groups (or one tiny group) and the
  // homepage needs JS to show its text.
  if (input.homeNeedsJs && (usable.length === 0 || (described.length === 1 && usable.length <= 1 && usable[0]?.g.items.length === 1))) {
    out.skippedReason = "spa";
    out.groups = described.map((d) => ({ key: d.key, surface: d.g.surface, category: d.category, size: d.g.items.length, skipped: d.templated ? "template" : "limit" }));
    return out;
  }

  usable.sort(
    (a, b) =>
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
      b.g.items.length - a.g.items.length ||
      a.key.localeCompare(b.key),
  );
  const docsGroups = usable.filter((d) => d.category === "docs");
  const nonDocs = usable.filter((d) => d.category !== "docs");
  const docsCap = nonDocs.length > 0 ? Math.ceil(slots / 2) : slots;
  const chosen = new Set<string>();
  // Docs groups first (up to half the slots). The other slots go round-robin across the remaining
  // categories in priority order (product, pricing, blog, others, product, …) so one busy category
  // can't take every slot. Leftover slots go to the remaining docs groups.
  const queues = CATEGORY_ORDER.filter((c) => c !== "docs").map((c) => nonDocs.filter((d) => d.category === c));
  const roundRobin: typeof usable = [];
  while (queues.some((q) => q.length)) for (const q of queues) if (q.length) roundRobin.push(q.shift()!);
  const order = [...docsGroups.slice(0, docsCap), ...roundRobin, ...docsGroups.slice(docsCap)];
  for (const d of order) {
    if (out.picks.length >= slots) break;
    // The group's representative page: the shallowest, then shortest, then alphabetical URL.
    const best = [...d.g.items].sort((x, y) => x.segs.length - y.segs.length || x.url.length - y.url.length || x.url.localeCompare(y.url))[0];
    out.picks.push({ url: best.url, surface: d.g.surface, group: d.key, category: d.category });
    chosen.add(d.key);
  }
  out.groups = described.map((d) => ({
    key: d.key,
    surface: d.g.surface,
    category: d.category,
    size: d.g.items.length,
    skipped: d.templated ? "template" : chosen.has(d.key) ? null : "limit",
  }));
  return out;
}
