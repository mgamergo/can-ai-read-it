// Public read queries: the Site Leaderboard, the Surface Leaderboards, chart data and the dataset.
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { type QueryCtx, query } from "./_generated/server";
import { INDUSTRIES } from "./lib/constants";
import { CURATED } from "./lib/curated";
import { type Rejection, classifyPreflight, failedScan, unreadable } from "./lib/rejections";
import { AI_BOTS } from "./lib/robots";
import { effectiveIndustry, listedSites, positions, sitePositions, snapshotScores } from "./results";
import { readSettings } from "./settings";

/** Every listed Site with its Surface scores and its positions on all three leaderboards, best first. */
async function board(ctx: QueryCtx) {
  const listed = await listedSites(ctx);
  const sitePos = positions(listed, (s) => s.siteScore);
  const homePos = positions(listed, (s) => s.homeScore);
  const withDocs = listed.filter((s) => s.docsScore !== undefined);
  const docsPos = positions(withDocs, (s) => s.docsScore);
  const rows = listed.map((s) => ({
    domain: s.domain,
    title: s.title ?? null,
    label: s.label!,
    industry: effectiveIndustry(s),
    siteScore: s.siteScore,
    homeScore: s.homeScore,
    docsScore: s.docsScore ?? null,
    homeParts: s.homeParts ?? null,
    docsParts: s.docsParts ?? null,
    homeUrl: s.homeUrl ?? null,
    docsUrl: s.docsUrl ?? null,
    docsHosted: s.docsHosted ?? false,
    docsPlatform: s.docsPlatform ?? null,
    homeOpenness: s.homeOpenness ?? "unknown",
    docsOpenness: s.docsOpenness ?? null,
    opennessMixed: s.opennessMixed ?? false,
    homeNoJsRatio: s.homeNoJsRatio ?? null,
    homeLlms: s.homeLlms ?? null,
    docsLlms: s.docsLlms ?? null,
    homeRender: s.homeRender ?? null,
    checkedAt: s.checkedAt ?? null,
    trancoRank: s.trancoRank ?? null,
    rank: sitePos.get(s)!,
    homeRank: homePos.get(s)!,
    docsRank: docsPos.get(s) ?? null,
  }));
  rows.sort((a, b) => a.rank - b.rank || a.domain.localeCompare(b.domain));
  return { rows, totals: { sites: listed.length, docs: withDocs.length } };
}

export const sites = query({ args: {}, handler: board });

/**
 * The landing page's share of the board: the top three in full, and every Site as just a domain and a score
 * for the spread chart. The full board is about 1 MB; the page would otherwise carry it in its HTML and then
 * fetch it again when its live subscription starts.
 */
export const home = query({
  args: {},
  handler: async (ctx) => {
    const { rows, totals } = await board(ctx);
    return { top: rows.slice(0, 3), scores: rows.map((r) => ({ domain: r.domain, score: r.siteScore })), totals };
  },
});

const pct = (n: number, d: number) => (d ? Math.round((1000 * n) / d) / 10 : 0);

type SiteDoc = Doc<"sites">;

/**
 * The three headline findings over a set of scored Sites and a set of checked Sites (Openness is
 * read for every checked Site, including ones we couldn't score).
 */
function headlineOf(scored: SiteDoc[], checked: SiteDoc[]) {
  const ratios = scored.map((s) => s.homeNoJsRatio).filter((r): r is number => typeof r === "number");
  const withBots = checked.filter((s) => s.homeBots);
  return {
    n: scored.length,
    opennessN: withBots.length,
    needsJsPct: pct(ratios.filter((r) => r < 0.5).length, ratios.length),
    blocksAnyAiBotPct: pct(withBots.filter((s) => Object.values(s.homeBots!).some((x) => x === "blocked")).length, withBots.length),
    llmsTxtPct: pct(scored.filter((s) => s.homeLlms === "valid" || s.docsLlms === "valid").length, scored.length),
  };
}

/**
 * Chart data. The headline charts use the current Snapshot's Sites (hidden ones included), because
 * the story is about the top 1,000. The docs-platform chart uses every scored Site with a Docs
 * Surface, because most docs worth comparing belong to Featured and Community Sites.
 */
export const stats = query({
  args: {},
  handler: async (ctx) => {
    const sites = await ctx.db.query("sites").collect();
    const all = sites.filter((s) => s.siteScore !== undefined && s.homeScore !== undefined);
    const snap = all.filter((s) => s.inSnapshot);
    const base = snap.length ? snap : all.filter((s) => s.label);
    const n = base.length;
    // Openness is read for free from robots.txt, so it counts every checked Site, including ones our
    // page reader refused and that therefore have no score (DECISIONS-LOG 11).
    const checked = sites.filter((s) => s.currentScanId && s.homeBots !== undefined);
    const checkedSnap = checked.filter((s) => s.inSnapshot);
    const openBase = snap.length ? checkedSnap : checked.filter((s) => s.label);
    const { name } = await snapshotScores(ctx);

    const bots = AI_BOTS.map((b) => {
      let blocked = 0;
      let partial = 0;
      let known = 0;
      for (const s of openBase) {
        if (!s.homeBots) continue;
        known++;
        const verdict = s.homeBots[b.token] ?? "allowed";
        if (verdict === "blocked") blocked++;
        else if (verdict === "partial") partial++;
      }
      return { token: b.token, operator: b.operator, kind: b.kind, blockedPct: pct(blocked, known), partialPct: pct(partial, known), known };
    });

    const withDocs = base.filter((s) => s.docsScore !== undefined);
    const llms = {
      homepages: { valid: pct(base.filter((s) => s.homeLlms === "valid").length, n), invalid: pct(base.filter((s) => s.homeLlms === "invalid").length, n), n },
      docs: {
        valid: pct(withDocs.filter((s) => s.docsLlms === "valid").length, withDocs.length),
        invalid: pct(withDocs.filter((s) => s.docsLlms === "invalid").length, withDocs.length),
        n: withDocs.length,
      },
    };

    const buckets = [0, 0.1, 0.25, 0.5, 0.75, 0.9];
    const ratios = base.map((s) => s.homeNoJsRatio).filter((r): r is number => typeof r === "number");
    const js = buckets.map((lo, i) => {
      const hi = buckets[i + 1] ?? 1.0001;
      const count = ratios.filter((r) => r >= lo && r < hi).length;
      return { from: lo, to: Math.min(1, hi), count, pct: pct(count, ratios.length) };
    });
    const needsJs = ratios.filter((r) => r < 0.5).length;
    const unrenderable = base.filter((s) => s.homeRender && s.homeRender !== "ok").length;

    const byIndustry = INDUSTRIES.map((ind) => {
      const xs = base.filter((s) => (effectiveIndustry(s) ?? "Other") === ind);
      return { industry: ind, count: xs.length, avg: xs.length ? Math.round((10 * xs.reduce((a, s) => a + s.siteScore!, 0)) / xs.length) / 10 : null };
    })
      .filter((x) => x.count > 0)
      .sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0));

    const docsAll = all.filter((s) => s.docsScore !== undefined);
    const platformMap = new Map<string, number[]>();
    for (const s of docsAll) {
      const key = s.docsPlatform ?? "Custom / unknown";
      platformMap.set(key, [...(platformMap.get(key) ?? []), s.docsScore!]);
    }
    const platforms = [...platformMap.entries()]
      .map(([platform, xs]) => ({ platform, count: xs.length, avg: Math.round((10 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 10 }))
      .sort((a, b) => b.avg - a.avg);

    const mixedSites = openBase.filter((s) => s.opennessMixed);
    const openWithDocs = openBase.filter((s) => s.docsUrl !== undefined);
    const blocksAny = openBase.filter((s) => s.homeBots && Object.values(s.homeBots).some((x) => x === "blocked")).length;
    const scores = base.map((s) => s.siteScore!).sort((a, b) => a - b);

    // The same three findings over every Site on the leaderboards (Top 1k, Featured and Community),
    // for the landing page, which talks about everything we've checked rather than the Snapshot alone.
    const everyone = headlineOf(
      all.filter((s) => s.label && !s.hidden),
      checked.filter((s) => s.label && !s.hidden),
    );

    return {
      snapshotName: name,
      everyone,
      population: snap.length ? "snapshot" : "all",
      n,
      headline: {
        needsJsPct: pct(needsJs, ratios.length),
        blocksAnyAiBotPct: pct(blocksAny, openBase.filter((s) => s.homeBots).length),
        unrenderablePct: pct(unrenderable, n),
        medianScore: scores.length ? scores[Math.floor(scores.length / 2)] : null,
        llmsTxtPct: pct(base.filter((s) => s.homeLlms === "valid" || s.docsLlms === "valid").length, n),
      },
      bots,
      llms,
      js,
      byIndustry,
      platforms,
      openness: { n: openBase.length },
      mixed: { count: mixedSites.length, ofWithDocs: openWithDocs.length, pct: pct(mixedSites.length, openWithDocs.length), examples: mixedSites.filter((s) => !s.hidden).slice(0, 8).map((s) => s.domain) },
    };
  },
});

/**
 * Sites on the current Snapshot's list that aren't on the leaderboard, and why: turned away by the
 * homepage preflight, refused by our page reader, no website, the same site as another one on the
 * list, or a failed scan. Shown in their own table, never mixed into the rankings. Removal requests
 * and hidden Sites are left out, as everywhere else.
 */
/** Position on the curated list, so tables keep the list's order; Sites not on it go last. */
const listOrder = (domain: string) => CURATED.get(domain)?.order ?? Number.MAX_SAFE_INTEGER;

export const rejected = query({
  args: {},
  handler: async (ctx) => {
    const settings = await readSettings(ctx);
    const snap = settings.currentSnapshotId ? await ctx.db.get(settings.currentSnapshotId) : null;
    if (!snap) return null;
    const sites = await ctx.db.query("sites").collect();
    const listed = new Set(sites.filter((s) => s.label && !s.hidden && s.siteScore !== undefined).map((s) => s.domain));
    const private_ = new Set([...(await ctx.db.query("blockedDomains").collect()).map((b) => b.domain), ...sites.filter((s) => s.hidden).map((s) => s.domain)]);

    const found = new Map<string, Rejection>();
    for (const e of snap.excludedSample) {
      const r = classifyPreflight(e.reason);
      if (r) found.set(e.domain, r);
    }
    const scans = await ctx.db
      .query("scans")
      .withIndex("by_snapshot", (q) => q.eq("snapshotId", snap._id))
      .collect();
    const bySite = new Map(sites.map((s) => [s.domain, s]));
    for (const sc of scans) {
      if (sc.status === "failed") found.set(sc.domain, failedScan(sc.error));
      // Only this Snapshot's finished scans: an older scan's result says nothing about this run.
      else if (sc.status === "done" && sc.siteScore === undefined) found.set(sc.domain, unreadable(bySite.get(sc.domain)?.homeRender));
    }

    const rows = [...found.entries()]
      .filter(([domain]) => !listed.has(domain) && !private_.has(domain))
      .map(([domain, r]) => {
        const row = CURATED.get(domain);
        // A redirect target that asked to be removed (or is hidden) isn't named.
        const sameAs = r.sameAs && !private_.has(r.sameAs) ? r.sameAs : null;
        return {
          domain,
          group: r.group,
          what: r.sameAs && !sameAs ? "Redirects to another site" : r.what,
          sameAs,
          sameAsListed: sameAs ? listed.has(sameAs) : false,
          industry: row?.industry ?? null,
          list: row ? (row.group === "top" ? ("top1k" as const) : ("notable" as const)) : null,
          trafficRank: row?.rank ?? null,
        };
      })
      .sort((a, b) => listOrder(a.domain) - listOrder(b.domain) || a.domain.localeCompare(b.domain));
    return {
      snapshotName: snap.name,
      listSize: snap.accepted + snap.excludedCount,
      // Older Snapshots kept only their first 300 exclusions; then the table can't list them all.
      incomplete: snap.excludedCount > snap.excludedSample.length,
      rows,
    };
  },
});

/** The Snapshot as rows for the CSV/JSON download (hidden Sites left out, per removal requests). */
export const dataset = query({
  args: {},
  handler: async (ctx) => {
    const settings = await readSettings(ctx);
    const snap = settings.currentSnapshotId ? await ctx.db.get(settings.currentSnapshotId) : null;
    const sites = (await ctx.db.query("sites").withIndex("by_inSnapshot", (q) => q.eq("inSnapshot", true)).collect()).filter(
      (s) => !s.hidden && s.siteScore !== undefined,
    );
    sites.sort((a, b) => b.siteScore! - a.siteScore!);
    return {
      snapshot: snap ? { name: snap.name, startedAt: snap.startedAt, trancoListId: snap.trancoListId ?? null } : null,
      bots: AI_BOTS.map((b) => b.token),
      rows: sites.map((s) => ({
        domain: s.domain,
        trancoRank: s.trancoRank ?? null,
        label: s.label ?? null,
        industry: effectiveIndustry(s),
        checkedAt: s.checkedAt ? new Date(s.checkedAt).toISOString() : null,
        scoringVersion: s.scoringVersion ?? null,
        siteScore: s.siteScore!,
        homeScore: s.homeScore ?? null,
        homeDiscoverability: s.homeParts?.discoverability ?? null,
        homeRenderability: s.homeParts?.renderability ?? null,
        homeStructure: s.homeParts?.structure ?? null,
        homeSignal: s.homeParts?.signal ?? null,
        docsScore: s.docsScore ?? null,
        docsUrl: s.docsUrl ?? null,
        docsHosted: s.docsHosted ?? null,
        docsPlatform: s.docsPlatform ?? null,
        homeNoJsRatio: s.homeNoJsRatio ?? null,
        homeLlmsTxt: s.homeLlms ?? null,
        docsLlmsTxt: s.docsLlms ?? null,
        homeOpenness: s.homeOpenness ?? null,
        docsOpenness: s.docsOpenness ?? null,
        opennessMixed: s.opennessMixed ?? null,
        contentSignal: s.contentSignal ?? null,
        homeBots: s.homeBots ?? null,
        docsBots: s.docsBots ?? null,
      })),
    };
  },
});

/** Small payload for OG images. */
export const card = query({
  args: { domain: v.optional(v.string()) },
  handler: async (ctx, { domain }) => {
    if (!domain) {
      const listed = await listedSites(ctx);
      const top = [...listed].sort((a, b) => b.siteScore - a.siteScore).slice(0, 5);
      return { kind: "leaderboard" as const, total: listed.length, top: top.map((s) => ({ domain: s.domain, score: s.siteScore })) };
    }
    const site = await ctx.db
      .query("sites")
      .withIndex("by_domain", (q) => q.eq("domain", domain))
      .unique();
    if (!site?.label || site.hidden || site.siteScore === undefined) return null;
    const pos = await sitePositions(ctx, domain);
    return {
      kind: "site" as const,
      domain,
      label: site.label,
      score: site.siteScore,
      homeScore: site.homeScore ?? null,
      docsScore: site.docsScore ?? null,
      docsHosted: site.docsHosted ?? false,
      rank: pos?.site ?? null,
      total: pos?.siteTotal ?? null,
      parts: site.homeParts ?? null,
    };
  },
});
