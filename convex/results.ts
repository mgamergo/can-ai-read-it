// Read helpers shared by the Site page, the Lookup result and OG images.
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { AI_BOTS } from "./lib/robots";
import { noJsRatio, percentile } from "./lib/scoring";
import type { PageRaw, SurfaceRaw } from "./lib/types";
import { readSettings } from "./settings";

export const effectiveIndustry = (s: Pick<Doc<"sites">, "industry" | "industryOverride">) => s.industryOverride ?? s.industry ?? null;

/** Scores of the current Snapshot's Sites (hidden ones included: they still count in the overall numbers). */
export async function snapshotScores(ctx: QueryCtx): Promise<{ scores: number[]; name: string | null }> {
  const settings = await readSettings(ctx);
  if (!settings.currentSnapshotId) return { scores: [], name: null };
  const snap = await ctx.db.get(settings.currentSnapshotId);
  const scans = await ctx.db
    .query("scans")
    .withIndex("by_snapshot", (q) => q.eq("snapshotId", settings.currentSnapshotId))
    .collect();
  return { scores: scans.filter((s) => s.siteScore !== undefined).map((s) => s.siteScore!), name: snap?.name ?? null };
}

export type ListedSite = Doc<"sites"> & { siteScore: number; homeScore: number };

/** Sites on the leaderboards: scored, labeled and not hidden. */
export async function listedSites(ctx: QueryCtx): Promise<ListedSite[]> {
  const all = await ctx.db.query("sites").collect();
  return all.filter((s): s is ListedSite => !!s.label && !s.hidden && s.siteScore !== undefined && s.homeScore !== undefined);
}

/** 1-based positions with ties sharing a position ("#3, #3, #5"). */
export function positions<T>(rows: T[], score: (r: T) => number | undefined): Map<T, number> {
  const sorted = rows.filter((r) => score(r) !== undefined).sort((a, b) => score(b)! - score(a)!);
  const out = new Map<T, number>();
  sorted.forEach((r, i) => {
    const prev = sorted[i - 1];
    out.set(r, i > 0 && score(prev) === score(r) ? out.get(prev)! : i + 1);
  });
  return out;
}

export async function sitePositions(ctx: QueryCtx, domain: string) {
  const listed = await listedSites(ctx);
  const me = listed.find((s) => s.domain === domain);
  if (!me) return null;
  const site = positions(listed, (s) => s.siteScore).get(me)!;
  const home = positions(listed, (s) => s.homeScore).get(me)!;
  const withDocs = listed.filter((s) => s.docsScore !== undefined);
  const docs = me.docsScore !== undefined ? positions(withDocs, (s) => s.docsScore).get(me)! : null;
  return { site, siteTotal: listed.length, home, homeTotal: listed.length, docs, docsTotal: withDocs.length };
}

/** Everything a result page shows for one scan. */
export async function scanBundle(ctx: QueryCtx, scanId: Id<"scans">, site: Doc<"sites"> | null) {
  const scan = await ctx.db.get(scanId);
  if (!scan) return null;
  const surfaces = await ctx.db
    .query("surfaces")
    .withIndex("by_scan", (q) => q.eq("scanId", scanId))
    .collect();
  let pages = await ctx.db
    .query("pages")
    .withIndex("by_scan", (q) => q.eq("scanId", scanId))
    .collect();
  let deepFrom = scan;
  // The newest scan may be a Snapshot scan without Deep Pages; show the most recent Deep Page detail.
  if (!pages.some((p) => p.role === "deep") && scan.siteId) {
    const older = await ctx.db
      .query("scans")
      .withIndex("by_site", (q) => q.eq("siteId", scan.siteId))
      .order("desc")
      .take(10);
    const withDeep = older.find((s) => s._id !== scanId && s.deep.status === "done");
    if (withDeep) {
      const extra = await ctx.db
        .query("pages")
        .withIndex("by_scan", (q) => q.eq("scanId", withDeep._id))
        .collect();
      pages = [...pages, ...extra.filter((p) => p.role === "deep")];
      deepFrom = withDeep;
    }
  }
  const { scores, name } = await snapshotScores(ctx);
  const pos = site?.label && !site.hidden ? await sitePositions(ctx, site.domain) : null;
  const settings = await readSettings(ctx);

  const pageOut = await Promise.all(
    pages.map(async (p) => {
      const raw = p.raw as PageRaw | undefined;
      return {
        id: p._id,
        role: p.role,
        surfaceKind: p.surfaceKind,
        url: p.url,
        group: p.group ?? null,
        category: p.category ?? null,
        status: p.status,
        score: p.score ?? null,
        needsJs: p.needsJs ?? null,
        renderStatus: raw?.rendered.status ?? null,
        renderError: raw?.rendered.error ?? null,
        renderChallenge: raw?.rendered.challenge ?? null,
        plainChallenge: raw?.http.challenge ?? null,
        noJsRatio: raw ? noJsRatio(raw) : null,
        rawWords: raw?.http.words ?? null,
        renderedWords: raw?.rendered.words ?? null,
        title: raw?.meta.title ?? null,
        structure: raw
          ? {
              jsonldTypes: raw.structure.jsonldTypes.slice(0, 8),
              h1Count: raw.structure.h1Count,
              headingCount: raw.structure.headingCount,
              headingSkips: raw.structure.headingSkips,
              description: raw.structure.description,
              lang: raw.structure.lang,
              og: [raw.structure.ogTitle, raw.structure.ogDescription, raw.structure.ogImage].filter(Boolean).length,
              title: raw.structure.title,
            }
          : null,
        markdownNegotiated: raw?.markdown.negotiated ?? null,
        markdownAltLink: raw?.markdown.altLink ?? null,
        markdownChars: raw?.rendered.markdownChars ?? null,
        htmlBytes: raw?.rendered.htmlBytes ?? null,
        screenshotUrl: p.screenshotId ? await ctx.storage.getUrl(p.screenshotId) : null,
        scrapedAt: p.scrapedAt ?? null,
      };
    }),
  );

  return {
    domain: scan.domain,
    scanKind: scan.kind,
    status: scan.status,
    error: scan.error ?? null,
    checkedAt: scan.checkedAt ?? null,
    deep: { status: deepFrom.deep.status, reason: deepFrom.deep.reason ?? null, checkedAt: deepFrom.deep.checkedAt ?? null, mappedUrls: deepFrom.deep.mappedUrls ?? null },
    scoringVersion: scan.scoringVersion ?? null,
    siteScore: scan.siteScore ?? null,
    opennessMixed: scan.opennessMixed ?? false,
    creditsUsed: scan.creditsUsed,
    site: site
      ? { domain: site.domain, label: site.label ?? null, hidden: site.hidden, industry: effectiveIndustry(site), title: site.title ?? null, trancoRank: site.trancoRank ?? null }
      : null,
    percentile: scan.siteScore !== undefined ? percentile(scan.siteScore, scores) : null,
    snapshotName: name,
    snapshotSize: scores.length,
    positions: pos,
    removalRequestUrl: settings.removalRequestUrl,
    surfaces: surfaces.map((s) => {
      const raw = s.raw as SurfaceRaw;
      return {
        kind: s.kind,
        host: s.host,
        entryUrl: s.entryUrl,
        hosted: s.hosted,
        platform: s.platform ?? null,
        via: s.via ?? null,
        score: s.score ?? null,
        openness: s.openness,
        bots: AI_BOTS.map((b) => ({ token: b.token, operator: b.operator, kind: b.kind, verdict: s.bots ? (s.bots[b.token] ?? "allowed") : null })),
        robots: { found: raw.robots.found, unknown: raw.robots.unknown, status: raw.robots.status, contentSignal: raw.robots.contentSignal },
        llmsTxt: raw.llmsTxt,
        llmsFullTxt: raw.llmsFullTxt,
        sitemap: raw.sitemap,
      };
    }),
    pages: pageOut,
  };
}

export type ScanBundle = NonNullable<Awaited<ReturnType<typeof scanBundle>>>;
