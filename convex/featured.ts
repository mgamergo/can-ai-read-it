// Featured scan: every enabled row in `featuredSites`, Entry Pages + Deep Pages (25 pages max per Site).
//   npx convex run featured:start              prints its credit limit, starts 15 s later
//   npx convex run featured:start '{"domains":["stripe.com"]}'   only some Featured Sites
//   npx convex run featured:cancel
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import { budgetRemaining } from "./credits";
import { featuredPool } from "./pools";
import { deriveLabel } from "./scanStore";
import { ensureSettings } from "./settings";

const START_DELAY_MS = 15_000;

export const start = internalMutation({
  args: { domains: v.optional(v.array(v.string())), maxCredits: v.optional(v.number()) },
  handler: async (ctx, a) => {
    const running = await ctx.db
      .query("featuredScans")
      .filter((q) => q.eq(q.field("status"), "scanning"))
      .first();
    if (running) throw new Error("A Featured scan is already running. Stop it first: npx convex run featured:cancel");
    const settings = await ensureSettings(ctx);
    let rows = (await ctx.db.query("featuredSites").collect()).filter((r) => r.enabled);
    if (a.domains) rows = rows.filter((r) => a.domains!.includes(r.domain));
    if (!rows.length) throw new Error("No enabled Featured Sites. Seed them first: npx convex run seed:all");
    const b = await budgetRemaining(ctx, "featured");
    const worstCase = rows.length * (settings.featuredMaxPages + 1); // pages + one /map call per Site
    const maxCredits = Math.min(b.remaining, a.maxCredits ?? b.remaining);
    if (maxCredits <= 0) throw new Error(`The featured budget is used up (${b.used} of ${b.limit} credits).`);

    const featuredScanId = await ctx.db.insert("featuredScans", {
      status: "scanning",
      total: rows.length,
      done: 0,
      failed: 0,
      maxCredits,
      creditsSpent: 0,
      creditsReserved: 0,
      startedAt: Date.now(),
    });
    const owner = { kind: "featured" as const, id: featuredScanId };
    for (const r of rows) {
      const existing = await ctx.db
        .query("sites")
        .withIndex("by_domain", (q) => q.eq("domain", r.domain))
        .unique();
      let siteId: Id<"sites">;
      if (existing) {
        siteId = existing._id;
        await ctx.db.patch(siteId, { featured: true, label: deriveLabel({ ...existing, featured: true }) });
      } else {
        siteId = await ctx.db.insert("sites", { domain: r.domain, featured: true, inSnapshot: false, communityOptIn: false, label: "featured", hidden: false });
      }
      const scanId = await ctx.db.insert("scans", {
        domain: r.domain,
        kind: "featured",
        siteId,
        featuredScanId,
        private: false,
        status: "queued",
        maxPages: settings.featuredMaxPages,
        creditsUsed: 0,
        deep: { status: "pending" },
      });
      await featuredPool.enqueueAction(
        ctx,
        internal.scan.run,
        { scanId, owner, budget: "featured" },
        { onComplete: internal.scanStore.scanComplete, context: { scanId, owner }, runAt: Date.now() + START_DELAY_MS },
      );
    }
    const lines = [
      `Featured scan: ${rows.length} Sites, up to ${settings.featuredMaxPages} pages each (Entry + Deep Pages).`,
      `CREDIT LIMIT: ${maxCredits} credits (budget "featured": ${b.used} used of ${b.limit}). Worst case ${worstCase}; the limit stops it first.`,
      `Scanning starts in ${START_DELAY_MS / 1000} s. To stop it: npx convex run featured:cancel`,
    ];
    for (const l of lines) console.log(l);
    return { featuredScanId, creditLimit: maxCredits, sites: rows.length, message: lines.join("\n") };
  },
});

export const cancel = internalMutation({
  args: {},
  handler: async (ctx) => {
    const running = await ctx.db
      .query("featuredScans")
      .filter((q) => q.eq(q.field("status"), "scanning"))
      .collect();
    for (const s of running) await ctx.db.patch(s._id, { status: "canceled", finishedAt: Date.now() });
    return { canceled: running.length };
  },
});
