// Database side of a scan. The scan action (convex/scan.ts) checkpoints here after every paid call,
// so a retried action skips finished pages and never pays twice for the same page.
import { vOnCompleteValidator } from "@convex-dev/workpool";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, internalMutation, internalQuery } from "./_generated/server";
import { opennessDiffers, opennessSummary } from "./lib/robots";
import { SCORING_VERSION, isMeasurable, needsJs, noJsRatio, scorePage, siteScore } from "./lib/scoring";
import type { PageRaw, ScoreParts, SurfaceRaw } from "./lib/types";
import { labelPool } from "./pools";
import { vOwner } from "./schema";
import { scoreWeights } from "./settings";
import { readSettings } from "./settings";

export const context = internalQuery({
  args: { scanId: v.id("scans") },
  handler: async (ctx, { scanId }) => {
    const scan = await ctx.db.get(scanId);
    if (!scan) return null;
    const surfaces = await ctx.db
      .query("surfaces")
      .withIndex("by_scan", (q) => q.eq("scanId", scanId))
      .collect();
    const pages = await ctx.db
      .query("pages")
      .withIndex("by_scan", (q) => q.eq("scanId", scanId))
      .collect();
    return {
      scan,
      surfaces: surfaces.map((s) => ({ _id: s._id, kind: s.kind, host: s.host, basePath: s.basePath, entryUrl: s.entryUrl, hosted: s.hosted })),
      pages: pages.map((p) => ({ _id: p._id, surfaceId: p.surfaceId, surfaceKind: p.surfaceKind, role: p.role, url: p.url, status: p.status, needsJs: p.needsJs })),
      settings: await readSettings(ctx),
    };
  },
});

export const markRunning = internalMutation({
  args: { scanId: v.id("scans") },
  handler: async (ctx, { scanId }) => {
    const scan = await ctx.db.get(scanId);
    if (scan && scan.status !== "done") await ctx.db.patch(scanId, { status: "running" });
  },
});

const vSurfaceIn = v.object({
  kind: v.union(v.literal("home"), v.literal("docs")),
  host: v.string(),
  basePath: v.string(),
  entryUrl: v.string(),
  hosted: v.boolean(),
  platform: v.optional(v.string()),
  via: v.optional(v.string()),
  raw: v.any(),
});

/** Saves the Surfaces found by the free checks and creates their Entry Page rows. Idempotent. */
export const saveSurfaces = internalMutation({
  args: { scanId: v.id("scans"), homeUrl: v.string(), surfaces: v.array(vSurfaceIn) },
  handler: async (ctx, { scanId, homeUrl, surfaces }) => {
    const existing = await ctx.db
      .query("surfaces")
      .withIndex("by_scan", (q) => q.eq("scanId", scanId))
      .first();
    if (existing) return;
    await ctx.db.patch(scanId, { homeUrl });
    for (const s of surfaces) {
      const raw = s.raw as SurfaceRaw;
      const surfaceId = await ctx.db.insert("surfaces", {
        scanId,
        kind: s.kind,
        host: s.host,
        basePath: s.basePath,
        entryUrl: s.entryUrl,
        hosted: s.hosted,
        platform: s.platform,
        via: s.via,
        raw,
        bots: raw.robots.bots,
        openness: opennessSummary(raw.robots.bots),
      });
      await ctx.db.insert("pages", { scanId, surfaceId, surfaceKind: s.kind, role: "entry", url: s.entryUrl, status: "pending" });
    }
  },
});

export const savePage = internalMutation({
  args: {
    pageId: v.id("pages"),
    status: v.union(v.literal("done"), v.literal("budget_stop")),
    raw: v.optional(v.any()),
    screenshotId: v.optional(v.id("_storage")),
    renderedHtmlId: v.optional(v.id("_storage")),
    plainHtmlId: v.optional(v.id("_storage")),
    markdownId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, a) => {
    const page = await ctx.db.get(a.pageId);
    if (!page || page.status === "done") return;
    if (a.status === "budget_stop" || !a.raw) {
      await ctx.db.patch(a.pageId, { status: "budget_stop" });
      return;
    }
    const surface = (await ctx.db.get(page.surfaceId))!;
    const raw = a.raw as PageRaw;
    await ctx.db.patch(a.pageId, {
      status: "done",
      raw,
      score: isMeasurable(raw) ? scorePage(surface.raw as SurfaceRaw, raw, await scoreWeights(ctx)) : undefined,
      needsJs: needsJs(raw),
      scrapedAt: Date.now(),
      screenshotId: a.screenshotId,
      renderedHtmlId: a.renderedHtmlId,
      plainHtmlId: a.plainHtmlId,
      markdownId: a.markdownId,
    });
  },
});

/** Scores the Surfaces from their Entry Pages, then the Site. Pure recomputation from stored raw results. */
export async function computeScan(ctx: MutationCtx, scanId: Id<"scans">) {
  const surfaces = await ctx.db
    .query("surfaces")
    .withIndex("by_scan", (q) => q.eq("scanId", scanId))
    .collect();
  const pages = await ctx.db
    .query("pages")
    .withIndex("by_scan", (q) => q.eq("scanId", scanId))
    .collect();
  const out: { home?: Doc<"surfaces">; docs?: Doc<"surfaces">; homePage?: Doc<"pages">; docsPage?: Doc<"pages"> } = {};
  const weights = await scoreWeights(ctx);
  for (const s of surfaces) {
    const entry = pages.find((p) => p.surfaceId === s._id && p.role === "entry");
    if (!entry?.raw) continue;
    const score = isMeasurable(entry.raw as PageRaw) ? scorePage(s.raw as SurfaceRaw, entry.raw as PageRaw, weights) : undefined;
    await ctx.db.patch(s._id, { score, scoringVersion: SCORING_VERSION });
    if (!sameScore(entry.score, score)) await ctx.db.patch(entry._id, { score, needsJs: needsJs(entry.raw as PageRaw) });
    const fresh = { ...s, score };
    if (s.kind === "home") Object.assign(out, { home: fresh, homePage: entry });
    else Object.assign(out, { docs: fresh, docsPage: entry });
  }
  if (!out.home) return null;
  // No Home score when our reader refused the Canonical Homepage: the Site is recorded, not ranked.
  const total = out.home.score ? siteScore(out.home.score.total, out.docs?.score?.total) : undefined;
  const mixed = opennessDiffers(out.home.bots, out.docs?.bots ?? null);
  await ctx.db.patch(scanId, {
    scoringVersion: SCORING_VERSION,
    siteScore: total,
    homeScore: out.home.score?.total,
    docsScore: out.home.score ? out.docs?.score?.total : undefined,
    opennessMixed: mixed,
  });
  return { ...out, siteScore: total, mixed };
}

// Compares weights too: a rescore with new weights can leave the total unchanged.
const sameScore = (a: Doc<"pages">["score"], b: ScoreParts | undefined) => JSON.stringify(a) === JSON.stringify(b);

export function deriveLabel(s: Pick<Doc<"sites">, "featured" | "inSnapshot" | "notable" | "communityOptIn">) {
  if (s.featured) return "featured" as const;
  if (s.inSnapshot) return "top1k" as const;
  if (s.notable) return "notable" as const;
  return s.communityOptIn ? ("community" as const) : undefined;
}

/** Copies a finished scan's results onto its Site row (only when it is the newest scan). */
export async function applyScanToSite(ctx: MutationCtx, scanId: Id<"scans">) {
  const scan = await ctx.db.get(scanId);
  if (!scan || scan.private || !scan.siteId || !scan.checkedAt) return null;
  const site = await ctx.db.get(scan.siteId);
  if (!site) return null;
  if (site.checkedAt && site.currentScanId !== scanId && site.checkedAt > scan.checkedAt) return site;
  const r = await computeScan(ctx, scanId);
  if (!r?.home || !r.homePage) return site;
  const homeRaw = r.homePage.raw as PageRaw;
  const docsRaw = r.docsPage?.raw as PageRaw | undefined;
  const homeSurf = r.home.raw as SurfaceRaw;
  await ctx.db.patch(site._id, {
    currentScanId: scanId,
    checkedAt: scan.checkedAt,
    scoringVersion: SCORING_VERSION,
    siteScore: r.siteScore,
    homeScore: r.home.score?.total,
    docsScore: r.home.score ? r.docs?.score?.total : undefined,
    homeParts: r.home.score,
    docsParts: r.docs?.score,
    homeUrl: r.home.entryUrl,
    docsUrl: r.docs?.entryUrl,
    docsHosted: r.docs?.hosted,
    docsPlatform: r.docs?.platform,
    homeBots: r.home.bots,
    docsBots: r.docs ? r.docs.bots : undefined,
    homeOpenness: r.home.openness,
    docsOpenness: r.docs?.openness,
    opennessMixed: r.mixed,
    homeLlms: homeSurf.llmsTxt.status,
    docsLlms: r.docs ? (r.docs.raw as SurfaceRaw).llmsTxt.status : undefined,
    homeNoJsRatio: noJsRatio(homeRaw),
    docsNoJsRatio: docsRaw ? noJsRatio(docsRaw) : undefined,
    homeRender: homeRaw.rendered.status,
    contentSignal: !!homeSurf.robots.contentSignal,
    homeScreenshotId: r.homePage.screenshotId,
    title: site.title ?? homeRaw.meta.title ?? undefined,
  });
  return await ctx.db.get(site._id);
}

/** Entry Pages are done: score everything, update the Site, and queue its industry label. */
export const finishEntry = internalMutation({
  args: { scanId: v.id("scans") },
  handler: async (ctx, { scanId }) => {
    const scan = await ctx.db.get(scanId);
    if (!scan) return;
    if (!scan.checkedAt) await ctx.db.patch(scanId, { checkedAt: Date.now() });
    // A public Lookup of a new Site creates its Community Site row now that there is a score.
    if (!scan.private && !scan.siteId && scan.kind === "lookup") {
      const existing = await ctx.db
        .query("sites")
        .withIndex("by_domain", (q) => q.eq("domain", scan.domain))
        .unique();
      const siteId =
        existing?._id ??
        (await ctx.db.insert("sites", { domain: scan.domain, featured: false, inSnapshot: false, communityOptIn: true, label: "community", hidden: false }));
      if (existing && !existing.communityOptIn) {
        const flags = { ...existing, communityOptIn: true };
        await ctx.db.patch(existing._id, { communityOptIn: true, label: deriveLabel(flags) });
      }
      await ctx.db.patch(scanId, { siteId });
      if (scan.lookupId) await ctx.db.patch(scan.lookupId, { siteId });
    }
    if (scan.private) {
      await computeScan(ctx, scanId);
      return;
    }
    const site = await applyScanToSite(ctx, scanId);
    if (site && !site.industry && !site.industryOverride) {
      await labelPool.enqueueAction(ctx, internal.industry.label, { siteId: site._id });
    }
  },
});

export const saveDeepSelection = internalMutation({
  args: {
    scanId: v.id("scans"),
    picks: v.array(v.object({ url: v.string(), surface: v.union(v.literal("home"), v.literal("docs")), group: v.string(), category: v.string() })),
    groups: v.any(),
    mappedUrls: v.number(),
    skippedReason: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const scan = await ctx.db.get(a.scanId);
    if (!scan || scan.deep.status === "done" || scan.deep.status === "skipped") return;
    const existingDeep = await ctx.db
      .query("pages")
      .withIndex("by_scan", (q) => q.eq("scanId", a.scanId))
      .filter((q) => q.eq(q.field("role"), "deep"))
      .first();
    if (existingDeep) return;
    if (a.skippedReason) {
      await ctx.db.patch(a.scanId, { deep: { status: "skipped", reason: a.skippedReason, mappedUrls: a.mappedUrls, groups: a.groups, checkedAt: Date.now() } });
      return;
    }
    const surfaces = await ctx.db
      .query("surfaces")
      .withIndex("by_scan", (q) => q.eq("scanId", a.scanId))
      .collect();
    for (const p of a.picks) {
      const s = surfaces.find((x) => x.kind === p.surface);
      if (!s) continue;
      await ctx.db.insert("pages", { scanId: a.scanId, surfaceId: s._id, surfaceKind: s.kind, role: "deep", url: p.url, group: p.group, category: p.category, status: "pending" });
    }
    await ctx.db.patch(a.scanId, { deep: { status: "pending", mappedUrls: a.mappedUrls, groups: a.groups } });
  },
});

export const setDeepPending = internalMutation({
  args: { scanId: v.id("scans"), maxPages: v.number() },
  handler: async (ctx, { scanId, maxPages }) => {
    const scan = await ctx.db.get(scanId);
    if (!scan) return;
    await ctx.db.patch(scanId, { maxPages: Math.max(scan.maxPages, maxPages), deep: scan.deep.status === "none" ? { status: "pending" } : scan.deep });
  },
});

export const finishScan = internalMutation({
  args: { scanId: v.id("scans"), deepReason: v.optional(v.string()) },
  handler: async (ctx, { scanId, deepReason }) => {
    const scan = await ctx.db.get(scanId);
    if (!scan) return;
    const deep = scan.deep.status === "pending" ? { ...scan.deep, status: "done" as const, checkedAt: Date.now(), reason: deepReason } : scan.deep;
    await ctx.db.patch(scanId, { status: "done", finishedAt: Date.now(), deep, error: undefined });
  },
});

export const failScan = internalMutation({
  args: { scanId: v.id("scans"), error: v.string() },
  handler: async (ctx, { scanId, error }) => {
    const scan = await ctx.db.get(scanId);
    if (!scan || scan.status === "done") return;
    await ctx.db.patch(scanId, { status: "failed", error: error.slice(0, 500), finishedAt: Date.now() });
  },
});

/** Work pool completion: progress counters for the Snapshot / Featured scan, status for a Lookup. */
export const scanComplete = internalMutation({
  args: vOnCompleteValidator(v.object({ scanId: v.id("scans"), owner: vOwner })),
  handler: async (ctx, { context, result }) => {
    const { scanId, owner } = context;
    let scan = await ctx.db.get(scanId);
    if (!scan) return;
    if (result.kind !== "success" && scan.status !== "done") {
      await ctx.db.patch(scanId, { status: "failed", error: result.kind === "failed" ? result.error.slice(0, 500) : "canceled", finishedAt: Date.now() });
      scan = (await ctx.db.get(scanId))!;
    }
    const ok = scan.status === "done";
    if (owner.kind === "lookup") {
      const lookup = await ctx.db.get(owner.id);
      if (lookup) {
        await ctx.db.patch(owner.id, {
          status: ok || scan.checkedAt ? "done" : "failed",
          error: ok ? undefined : scan.error,
          finishedAt: Date.now(),
          siteId: lookup.siteId ?? scan.siteId,
        });
      }
      return;
    }
    if (owner.kind === "snapshot") {
      const snap = await ctx.db.get(owner.id);
      if (!snap) return;
      const done = snap.done + (ok ? 1 : 0);
      const failed = snap.failed + (ok ? 0 : 1);
      const finished = snap.status === "scanning" && done + failed >= snap.accepted;
      await ctx.db.patch(owner.id, { done, failed, ...(finished ? { status: "done" as const, finishedAt: Date.now() } : {}) });
      return;
    }
    const fs = await ctx.db.get(owner.id);
    if (!fs) return;
    const done = fs.done + (ok ? 1 : 0);
    const failed = fs.failed + (ok ? 0 : 1);
    const finished = fs.status === "scanning" && done + failed >= fs.total;
    await ctx.db.patch(owner.id, { done, failed, ...(finished ? { status: "done" as const, finishedAt: Date.now() } : {}) });
  },
});
