// Credit limits, enforced in code. Every Firecrawl call is reserved here *before* it is sent and
// settled after, so the ledger records each call and no limit can be crossed even with many scans
// running in parallel (Convex mutations are serializable transactions).
//
// Limits checked on every reservation:
//  1. the budget limit from `settings.budgetLimits` (snapshot / featured / lookup / testing)
//  2. the owner's own cap (`maxCredits` on the Snapshot, Featured scan or Lookup)
//  3. for the lookup budget: `settings.lookupDailyCreditLimit` per UTC day
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { type MutationCtx, internalMutation, internalQuery } from "./_generated/server";
import { dayKey } from "./lib/constants";
import { vBudget, vOwner } from "./schema";
import { readSettings } from "./settings";

async function totalsDoc(ctx: MutationCtx, key: string) {
  const doc = await ctx.db
    .query("creditTotals")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (doc) return doc;
  const id = await ctx.db.insert("creditTotals", { key, spent: 0, reserved: 0 });
  return (await ctx.db.get(id))!;
}

type OwnerRef =
  | { kind: "snapshot"; id: Id<"snapshots"> }
  | { kind: "featured"; id: Id<"featuredScans"> }
  | { kind: "lookup"; id: Id<"lookups"> };

async function ownerDoc(ctx: MutationCtx, owner: OwnerRef) {
  switch (owner.kind) {
    case "snapshot":
      return await ctx.db.get(owner.id);
    case "featured":
      return await ctx.db.get(owner.id);
    case "lookup":
      return await ctx.db.get(owner.id);
  }
}

async function patchOwner(ctx: MutationCtx, owner: OwnerRef, fields: { creditsSpent?: number; creditsReserved?: number }) {
  switch (owner.kind) {
    case "snapshot":
      return await ctx.db.patch(owner.id, fields);
    case "featured":
      return await ctx.db.patch(owner.id, fields);
    case "lookup":
      return await ctx.db.patch(owner.id, fields);
  }
}

export const reserve = internalMutation({
  args: {
    budget: vBudget,
    owner: vOwner,
    scanId: v.optional(v.id("scans")),
    call: v.union(v.literal("scrape"), v.literal("map")),
    url: v.string(),
    credits: v.number(),
  },
  handler: async (ctx, a): Promise<{ ok: true; ledgerId: Id<"creditLedger"> } | { ok: false; reason: string }> => {
    const settings = await readSettings(ctx);
    const now = Date.now();
    const day = dayKey(now);
    const owner = await ownerDoc(ctx, a.owner);
    if (!owner) return { ok: false, reason: "owner not found" };
    if (owner.status === "canceled") return { ok: false, reason: "canceled" };

    const budgetTotals = await totalsDoc(ctx, `budget:${a.budget}`);
    const limit = settings.budgetLimits[a.budget];
    if (budgetTotals.spent + budgetTotals.reserved + a.credits > limit) {
      return { ok: false, reason: `${a.budget} budget limit reached (${budgetTotals.spent} spent of ${limit})` };
    }
    if (owner.creditsSpent + owner.creditsReserved + a.credits > owner.maxCredits) {
      return { ok: false, reason: `credit cap for this ${a.owner.kind} reached (${owner.creditsSpent} of ${owner.maxCredits})` };
    }
    let dayTotals = null;
    if (a.budget === "lookup") {
      dayTotals = await totalsDoc(ctx, `lookup-day:${day}`);
      if (dayTotals.spent + dayTotals.reserved + a.credits > settings.lookupDailyCreditLimit) {
        return { ok: false, reason: "daily Lookup credit limit reached" };
      }
    }

    await ctx.db.patch(budgetTotals._id, { reserved: budgetTotals.reserved + a.credits });
    if (dayTotals) await ctx.db.patch(dayTotals._id, { reserved: dayTotals.reserved + a.credits });
    await patchOwner(ctx, a.owner, { creditsReserved: owner.creditsReserved + a.credits });
    const ledgerId = await ctx.db.insert("creditLedger", {
      at: now,
      day,
      budget: a.budget,
      owner: a.owner,
      scanId: a.scanId,
      call: a.call,
      url: a.url,
      status: "reserved",
      reserved: a.credits,
    });
    return { ok: true, ledgerId };
  },
});

export const settle = internalMutation({
  args: {
    ledgerId: v.id("creditLedger"),
    charged: v.number(),
    httpStatus: v.union(v.number(), v.null()),
    basis: v.string(),
    error: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const row = await ctx.db.get(a.ledgerId);
    if (!row || row.status === "settled") return;
    const budgetTotals = await totalsDoc(ctx, `budget:${row.budget}`);
    await ctx.db.patch(budgetTotals._id, {
      reserved: Math.max(0, budgetTotals.reserved - row.reserved),
      spent: budgetTotals.spent + a.charged,
    });
    if (row.budget === "lookup") {
      const dayTotals = await totalsDoc(ctx, `lookup-day:${row.day}`);
      await ctx.db.patch(dayTotals._id, { reserved: Math.max(0, dayTotals.reserved - row.reserved), spent: dayTotals.spent + a.charged });
    }
    const owner = await ownerDoc(ctx, row.owner as OwnerRef);
    if (owner) {
      await patchOwner(ctx, row.owner as OwnerRef, {
        creditsReserved: Math.max(0, owner.creditsReserved - row.reserved),
        creditsSpent: owner.creditsSpent + a.charged,
      });
    }
    if (row.scanId) {
      const scan = await ctx.db.get(row.scanId);
      if (scan) await ctx.db.patch(scan._id, { creditsUsed: scan.creditsUsed + a.charged });
    }
    await ctx.db.patch(row._id, { status: "settled", charged: a.charged, httpStatus: a.httpStatus, basis: a.basis, error: a.error });
  },
});

/**
 * Settles reservations left behind by an action that crashed mid-call. Firecrawl may have charged,
 * so they are settled at the reserved amount (conservative). Run: npx convex run credits:settleStale
 */
export const settleStale = internalMutation({
  args: { olderThanMinutes: v.optional(v.number()) },
  handler: async (ctx, { olderThanMinutes }) => {
    const cutoff = Date.now() - (olderThanMinutes ?? 30) * 60_000;
    const stale = await ctx.db
      .query("creditLedger")
      .withIndex("by_status", (q) => q.eq("status", "reserved"))
      .take(500);
    let n = 0;
    for (const row of stale) {
      if (row.at > cutoff) continue;
      const budgetTotals = await totalsDoc(ctx, `budget:${row.budget}`);
      await ctx.db.patch(budgetTotals._id, { reserved: Math.max(0, budgetTotals.reserved - row.reserved), spent: budgetTotals.spent + row.reserved });
      if (row.budget === "lookup") {
        const d = await totalsDoc(ctx, `lookup-day:${row.day}`);
        await ctx.db.patch(d._id, { reserved: Math.max(0, d.reserved - row.reserved), spent: d.spent + row.reserved });
      }
      const owner = await ownerDoc(ctx, row.owner as OwnerRef);
      if (owner) {
        await patchOwner(ctx, row.owner as OwnerRef, {
          creditsReserved: Math.max(0, owner.creditsReserved - row.reserved),
          creditsSpent: owner.creditsSpent + row.reserved,
        });
      }
      await ctx.db.patch(row._id, { status: "settled", charged: row.reserved, basis: "stale-assumed-charged" });
      n++;
    }
    return { settled: n };
  },
});

export const totals = internalQuery({
  args: {},
  handler: async (ctx) => {
    const settings = await readSettings(ctx);
    const rows = await ctx.db.query("creditTotals").collect();
    const today = dayKey(Date.now());
    const get = (key: string) => rows.find((r) => r.key === key) ?? { spent: 0, reserved: 0 };
    return {
      budgets: (["snapshot", "featured", "lookup", "testing"] as const).map((b) => ({
        budget: b,
        limit: settings.budgetLimits[b],
        ...pick(get(`budget:${b}`)),
      })),
      lookupToday: { day: today, limit: settings.lookupDailyCreditLimit, ...pick(get(`lookup-day:${today}`)) },
    };
  },
});

const pick = (r: { spent: number; reserved: number }) => ({ spent: r.spent, reserved: r.reserved });

/** Credits still available in a budget (used to size a Snapshot or Featured scan before it starts). */
export async function budgetRemaining(ctx: MutationCtx, budget: "snapshot" | "featured" | "lookup" | "testing"): Promise<{ limit: number; used: number; remaining: number }> {
  const settings = await readSettings(ctx);
  const t = await totalsDoc(ctx, `budget:${budget}`);
  const limit = settings.budgetLimits[budget];
  const used = t.spent + t.reserved;
  return { limit, used, remaining: Math.max(0, limit - used) };
}

export async function lookupDayRemaining(ctx: MutationCtx): Promise<number> {
  const settings = await readSettings(ctx);
  const t = await totalsDoc(ctx, `lookup-day:${dayKey(Date.now())}`);
  return Math.max(0, settings.lookupDailyCreditLimit - t.spent - t.reserved);
}
