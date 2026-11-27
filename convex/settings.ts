import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { type MutationCtx, type QueryCtx, internalMutation, query } from "./_generated/server";
import { DEFAULT_SETTINGS } from "./lib/constants";
import { normalizeWeights } from "./lib/scoring";
import type { Weights } from "./lib/types";

export type Settings = Omit<Doc<"settings">, "_id" | "_creationTime">;

/** The settings document, or the defaults when it hasn't been created yet. */
export async function readSettings(ctx: QueryCtx): Promise<Settings> {
  const doc = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "global"))
    .unique();
  return doc ?? { key: "global", ...DEFAULT_SETTINGS };
}

/** The score weights to compute with, scaled to add up to 100. */
export const scoreWeights = async (ctx: QueryCtx): Promise<Weights> => normalizeWeights((await readSettings(ctx)).scoreWeights);

export async function ensureSettings(ctx: MutationCtx): Promise<Doc<"settings">> {
  const doc = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "global"))
    .unique();
  if (doc) return doc;
  const id = await ctx.db.insert("settings", { key: "global", ...DEFAULT_SETTINGS });
  return (await ctx.db.get(id))!;
}

/** Creates the settings document with the SPEC.md defaults, or adds any defaults it's missing (safe to run twice). */
export const init = internalMutation({
  args: {},
  handler: async (ctx) => {
    const s = await ensureSettings(ctx);
    const missing = Object.fromEntries(Object.entries(DEFAULT_SETTINGS).filter(([k]) => !(k in s)));
    if (Object.keys(missing).length) await ctx.db.patch(s._id, missing);
    return { ...s, ...missing };
  },
});

/** The few settings the public site needs. */
export const publicSettings = query({
  args: {},
  handler: async (ctx) => {
    const s = await readSettings(ctx);
    return { lookupsEnabled: s.lookupsEnabled, removalRequestUrl: s.removalRequestUrl, lookupMaxPages: s.lookupMaxPages, scoreWeights: normalizeWeights(s.scoreWeights) };
  },
});

export const setCurrentSnapshot = internalMutation({
  args: { snapshotId: v.id("snapshots") },
  handler: async (ctx, { snapshotId }) => {
    const s = await ensureSettings(ctx);
    await ctx.db.patch(s._id, { currentSnapshotId: snapshotId });
  },
});
