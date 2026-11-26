import { internalQuery } from "./_generated/server";
import { readSettings } from "./settings";

export const overview = internalQuery({
  args: {},
  handler: async (ctx) => {
    const settings = await readSettings(ctx);
    const totals = await ctx.db.query("creditTotals").collect();
    const snapshots = (await ctx.db.query("snapshots").order("desc").take(3)).map((s) => ({
      name: s.name,
      status: s.status,
      accepted: s.accepted,
      done: s.done,
      failed: s.failed,
      creditLimit: s.maxCredits,
      creditsSpent: s.creditsSpent,
      creditsReserved: s.creditsReserved,
      excluded: s.excludedCount,
    }));
    const featured = (await ctx.db.query("featuredScans").order("desc").take(2)).map((f) => ({
      status: f.status,
      total: f.total,
      done: f.done,
      failed: f.failed,
      creditLimit: f.maxCredits,
      creditsSpent: f.creditsSpent,
    }));
    const get = (key: string) => totals.find((t) => t.key === key) ?? { spent: 0, reserved: 0 };
    return {
      lookupsEnabled: settings.lookupsEnabled,
      budgets: Object.fromEntries(
        (["snapshot", "featured", "lookup", "testing"] as const).map((b) => [b, { limit: settings.budgetLimits[b], spent: get(`budget:${b}`).spent, reserved: get(`budget:${b}`).reserved }]),
      ),
      snapshots,
      featured,
    };
  },
});
