// Rescoring from stored raw results: zero credits, no network. Run after changing
// `settings.scoreWeights` in the dashboard, or anything in convex/lib/scoring.ts (then bump
// SCORING_VERSION):  npx convex run rescore:all
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { isMeasurable, needsJs, scorePage } from "./lib/scoring";
import type { PageRaw, SurfaceRaw } from "./lib/types";
import { applyScanToSite, computeScan } from "./scanStore";
import { scoreWeights } from "./settings";

const BATCH = 50;

export const all = internalMutation({
  args: { cursor: v.optional(v.union(v.string(), v.null())), rescored: v.optional(v.number()) },
  handler: async (ctx, { cursor, rescored }) => {
    const page = await ctx.db.query("scans").paginate({ cursor: cursor ?? null, numItems: BATCH });
    let n = rescored ?? 0;
    const weights = await scoreWeights(ctx);
    for (const scan of page.page) {
      if (!scan.checkedAt) continue;
      const surfaces = await ctx.db
        .query("surfaces")
        .withIndex("by_scan", (q) => q.eq("scanId", scan._id))
        .collect();
      const pages = await ctx.db
        .query("pages")
        .withIndex("by_scan", (q) => q.eq("scanId", scan._id))
        .collect();
      for (const p of pages) {
        if (!p.raw) continue;
        const s = surfaces.find((x) => x._id === p.surfaceId);
        if (!s) continue;
        const raw = p.raw as PageRaw;
        await ctx.db.patch(p._id, { score: isMeasurable(raw) ? scorePage(s.raw as SurfaceRaw, raw, weights) : undefined, needsJs: needsJs(raw) });
      }
      await computeScan(ctx, scan._id);
      if (scan.siteId && !scan.private) {
        const site = await ctx.db.get(scan.siteId);
        if (site?.currentScanId === scan._id) await applyScanToSite(ctx, scan._id);
      }
      n++;
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.rescore.all, { cursor: page.continueCursor, rescored: n });
    } else {
      console.log(`Rescored ${n} scans`);
    }
    return { rescored: n, done: page.isDone };
  },
});
