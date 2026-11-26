import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { type MutationCtx, type QueryCtx, internalMutation, query } from "./_generated/server";
import { DEFAULT_SETTINGS } from "./lib/constants";

export type Settings = Omit<Doc<"settings">, "_id" | "_creationTime">;

/** The settings document, or the defaults when it hasn't been created yet. */
export async function readSettings(ctx: QueryCtx): Promise<Settings> {
  const doc = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "global"))
    .unique();
  return doc ?? { key: "global", ...DEFAULT_SETTINGS };
}

export async function ensureSettings(ctx: MutationCtx): Promise<Doc<"settings">> {
  const doc = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "global"))
    .unique();
  if (doc) return doc;
  const id = await ctx.db.insert("settings", { key: "global", ...DEFAULT_SETTINGS });
  return (await ctx.db.get(id))!;
}

/** Creates the settings document with the SPEC.md defaults (safe to run twice). */
export const init = internalMutation({
  args: {},
  handler: async (ctx) => {
    const s = await ensureSettings(ctx);
    return s;
  },
});

/** The few settings the public site needs. */
export const publicSettings = query({
  args: {},
  handler: async (ctx) => {
    const s = await readSettings(ctx);
    return { lookupsEnabled: s.lookupsEnabled, removalRequestUrl: s.removalRequestUrl, lookupMaxPages: s.lookupMaxPages };
  },
});

export const setCurrentSnapshot = internalMutation({
  args: { snapshotId: v.id("snapshots") },
  handler: async (ctx, { snapshotId }) => {
    const s = await ensureSettings(ctx);
    await ctx.db.patch(s._id, { currentSnapshotId: snapshotId });
  },
});
