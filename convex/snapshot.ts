// The Snapshot: one dated scan of a Site list, Entry Pages only. The list is the curated one in
// lists/companies-curated.csv (ADR 0003): its Top 1k group and its Notable group, 1,200 Sites.
// The older Tranco list is still available with {"source":"tranco"}.
//
// Owner commands (each prints its credit limit before anything is spent; scanning starts 15 s later):
//   npx convex run snapshot:start '{"limit":50,"pilot":true}'   pilot, 50 Sites sampled across the list (testing budget)
//   npx convex run snapshot:start                               the full Snapshot: every Site on the list (snapshot budget)
//   npx convex run snapshot:cancel                              stop the running Snapshot
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery } from "./_generated/server";
import { budgetRemaining } from "./credits";
import { dayKey } from "./lib/constants";
import { CURATED } from "./lib/curated";
import { normalizeDomainInput } from "./lib/domains";
import { deriveLabel } from "./scanStore";
import { snapshotPool } from "./pools";
import { ensureSettings } from "./settings";

export const START_DELAY_MS = 15_000;
export const EXCLUDED_KEPT = 2000;
/** Printed estimate only, never enforced. The smoke test measured 1.25 (5 credits for 4 Sites); 1.4 leaves room for more Docs Surfaces. */
export const EST_CREDITS_PER_SNAPSHOT_SITE = 1.4;

export const start = internalMutation({
  args: {
    limit: v.optional(v.number()),
    pilot: v.optional(v.boolean()),
    domains: v.optional(v.array(v.string())),
    source: v.optional(v.union(v.literal("curated"), v.literal("tranco"))),
    maxCredits: v.optional(v.number()),
  },
  handler: async (ctx, a) => {
    const running = await ctx.db
      .query("snapshots")
      .filter((q) => q.or(q.eq(q.field("status"), "building"), q.eq(q.field("status"), "scanning")))
      .first();
    if (running) throw new Error(`Snapshot "${running.name}" is still ${running.status}. Cancel it first: npx convex run snapshot:cancel`);

    const kind = a.domains ? "smoke" : a.pilot ? "pilot" : "full";
    const budget = kind === "full" ? "snapshot" : "testing";
    const explicit = a.domains?.map((d) => normalizeDomainInput(d)).filter((d): d is string => !!d);
    const source = explicit ? undefined : (a.source ?? "curated");
    const fullSize = source === "curated" ? CURATED.size : 1000;
    const limit = explicit ? explicit.length : (a.limit ?? (kind === "pilot" ? 50 : fullSize));
    const b = await budgetRemaining(ctx, budget);
    const defaultCap = kind === "full" ? b.remaining : Math.ceil(limit * 3);
    const maxCredits = Math.min(b.remaining, a.maxCredits ?? defaultCap);
    if (maxCredits <= 0) throw new Error(`The ${budget} budget is used up (${b.used} of ${b.limit} credits).`);

    const now = Date.now();
    const name = `${kind === "full" ? "Snapshot" : kind === "pilot" ? "Pilot" : "Smoke test"} ${dayKey(now)}`;
    const snapshotId = await ctx.db.insert("snapshots", {
      name,
      kind,
      budget,
      limit,
      explicitDomains: explicit,
      source,
      status: "building",
      cursor: 0,
      claimed: [],
      excludedCount: 0,
      excludedSample: [],
      accepted: 0,
      done: 0,
      failed: 0,
      maxCredits,
      creditsSpent: 0,
      creditsReserved: 0,
      startedAt: now,
    });
    // The newest Snapshot becomes the current one: its Sites carry the Top 1k and Notable labels and
    // percentiles are computed against it.
    const settings = await ensureSettings(ctx);
    await ctx.db.patch(settings._id, { currentSnapshotId: snapshotId });
    for (const site of await ctx.db.query("sites").collect()) {
      if (!site.inSnapshot && !site.notable) continue;
      await ctx.db.patch(site._id, { inSnapshot: false, notable: false, label: deriveLabel({ ...site, inSnapshot: false, notable: false }) });
    }
    await ctx.scheduler.runAfter(START_DELAY_MS, internal.snapshotBuild.step, { snapshotId });

    const estimate = Math.round(limit * EST_CREDITS_PER_SNAPSHOT_SITE);
    const lines = [
      `${name}: ${limit} Sites from the ${source === "curated" ? "curated list (lists/companies-curated.csv)" : source === "tranco" ? "Tranco list" : "given domains"}, Entry Pages only.`,
      `CREDIT LIMIT: ${maxCredits} credits (budget "${budget}": ${b.used} used of ${b.limit}). Expected about ${estimate}.`,
      `Scanning starts in ${START_DELAY_MS / 1000} s. To stop it: npx convex run snapshot:cancel`,
      `Progress: npx convex run admin:status`,
    ];
    for (const l of lines) console.log(l);
    return { snapshotId, creditLimit: maxCredits, budget, expectedCredits: estimate, message: lines.join("\n") };
  },
});

export const cancel = internalMutation({
  args: {},
  handler: async (ctx) => {
    const running = await ctx.db
      .query("snapshots")
      .filter((q) => q.or(q.eq(q.field("status"), "building"), q.eq(q.field("status"), "scanning")))
      .collect();
    for (const s of running) await ctx.db.patch(s._id, { status: "canceled", finishedAt: Date.now() });
    // Queued scans still run their free checks, but every credit reservation for a canceled
    // Snapshot is refused (convex/credits.ts), so nothing more is spent.
    return { canceled: running.map((s) => s.name) };
  },
});

export const get = internalQuery({
  args: { snapshotId: v.id("snapshots") },
  handler: async (ctx, { snapshotId }) => {
    const snap = await ctx.db.get(snapshotId);
    const blocked = await ctx.db.query("blockedDomains").collect();
    return snap ? { snap, blocked: blocked.map((b) => [b.domain, b.reason] as [string, string]) } : null;
  },
});

export const setTranco = internalMutation({
  args: { snapshotId: v.id("snapshots"), trancoListId: v.string(), trancoFileId: v.id("_storage") },
  handler: async (ctx, a) => {
    await ctx.db.patch(a.snapshotId, { trancoListId: a.trancoListId, trancoFileId: a.trancoFileId });
  },
});

const vResult = v.object({
  domain: v.string(),
  rank: v.optional(v.number()),
  ok: v.boolean(),
  reason: v.optional(v.string()),
  finalReg: v.optional(v.string()),
  aliasOfCandidate: v.optional(v.boolean()),
  stratum: v.optional(v.number()),
});

/** Accepts preflighted candidates in order until the limit is reached, and queues their scans. */
export const accept = internalMutation({
  args: { snapshotId: v.id("snapshots"), results: v.array(vResult), cursor: v.number(), excluded: v.array(v.object({ domain: v.string(), rank: v.optional(v.number()), reason: v.string() })) },
  handler: async (ctx, a) => {
    const snap = await ctx.db.get(a.snapshotId);
    if (!snap || snap.status !== "building") return { accepted: 0, full: true };
    const claimed = new Set(snap.claimed);
    const excluded = [...a.excluded];
    let accepted = snap.accepted;
    for (const r of a.results) {
      if (accepted >= snap.limit) break;
      if (!r.ok) {
        excluded.push({ domain: r.domain, rank: r.rank, reason: r.reason ?? "preflight failed" });
        continue;
      }
      const finalReg = r.finalReg ?? r.domain;
      if (finalReg !== r.domain && (claimed.has(finalReg) || r.aliasOfCandidate)) {
        excluded.push({ domain: r.domain, rank: r.rank, reason: `alias of ${finalReg}` });
        continue;
      }
      if (claimed.has(finalReg) || claimed.has(r.domain)) {
        excluded.push({ domain: r.domain, rank: r.rank, reason: `duplicate of ${finalReg}` });
        continue;
      }
      claimed.add(finalReg);
      claimed.add(r.domain);
      await queueSnapshotScan(ctx, snap, r.domain, r.rank);
      accepted++;
    }
    await ctx.db.patch(a.snapshotId, {
      accepted,
      cursor: a.cursor,
      claimed: [...claimed],
      excludedCount: snap.excludedCount + excluded.length,
      // Enough room for every exclusion of a 1,200-Site list, which the "Not on the leaderboard" table shows.
      excludedSample: [...snap.excludedSample, ...excluded].slice(0, EXCLUDED_KEPT),
    });
    return { accepted, full: accepted >= snap.limit };
  },
});

async function queueSnapshotScan(ctx: Parameters<typeof ensureSettings>[0], snap: Doc<"snapshots">, domain: string, listRank: number | undefined) {
  // On the curated list a row is in the Top 1k or the Notable group, and brings its traffic rank
  // and its industry. The list's industry replaces a model label, never a manual override.
  const row = snap.source === "curated" ? CURATED.get(domain) : undefined;
  const notable = row?.group === "notable";
  const rank = row ? row.rank : listRank;
  const flags = { inSnapshot: !notable, notable };
  const industry = row ? { industry: row.industry, industryModel: "curated list" } : {};
  const existing = await ctx.db
    .query("sites")
    .withIndex("by_domain", (q) => q.eq("domain", domain))
    .unique();
  let siteId: Id<"sites">;
  if (existing) {
    siteId = existing._id;
    await ctx.db.patch(siteId, { ...flags, ...industry, trancoRank: rank, label: deriveLabel({ ...existing, ...flags }) });
  } else {
    siteId = await ctx.db.insert("sites", {
      domain,
      featured: false,
      ...flags,
      communityOptIn: false,
      label: notable ? "notable" : "top1k",
      hidden: false,
      trancoRank: rank,
      ...industry,
    });
  }
  const scanId = await ctx.db.insert("scans", {
    domain,
    kind: "snapshot",
    siteId,
    snapshotId: snap._id,
    private: false,
    trancoRank: rank,
    status: "queued",
    maxPages: 0, // Entry Pages only
    creditsUsed: 0,
    deep: { status: "none" },
  });
  const owner = { kind: "snapshot" as const, id: snap._id };
  await snapshotPool.enqueueAction(ctx, internal.scan.run, { scanId, owner, budget: snap.budget }, {
    onComplete: internal.scanStore.scanComplete,
    context: { scanId, owner },
  });
}

export const finishBuild = internalMutation({
  args: { snapshotId: v.id("snapshots") },
  handler: async (ctx, { snapshotId }) => {
    const snap = await ctx.db.get(snapshotId);
    if (!snap || snap.status !== "building") return;
    const finished = snap.done + snap.failed >= snap.accepted;
    await ctx.db.patch(snapshotId, finished ? { status: "done", finishedAt: Date.now() } : { status: "scanning" });
  },
});
