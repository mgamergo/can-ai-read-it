// Database schema. Built to be managed from the Convex dashboard (there are no admin pages):
//  - `settings`: one document with the Lookup switch, daily credit limit, per-IP limit, budgets
//    and the score weights (`scoreWeights`, then run rescore:all)
//  - `sites.hidden`: removes a Site from leaderboards and public pages (removal requests)
//  - `sites.industryOverride`: manual industry correction
//  - `featuredSites`: the hand-picked Featured Sites, one row each
//  - `creditLedger`: every Firecrawl call; `creditTotals`: running sums used to enforce the limits
//  - `blockedDomains`: extra exclusions on top of the built-in lists
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const vBudget = v.union(v.literal("snapshot"), v.literal("featured"), v.literal("lookup"), v.literal("testing"));
export const vLabel = v.union(v.literal("top1k"), v.literal("featured"), v.literal("notable"), v.literal("community"));
export const vScanKind = v.union(v.literal("snapshot"), v.literal("featured"), v.literal("lookup"));
export const vOwner = v.union(
  v.object({ kind: v.literal("snapshot"), id: v.id("snapshots") }),
  v.object({ kind: v.literal("featured"), id: v.id("featuredScans") }),
  v.object({ kind: v.literal("lookup"), id: v.id("lookups") }),
);
export const vWeights = v.object({ discoverability: v.number(), structure: v.number(), renderability: v.number(), signal: v.number() });
export const vParts = v.object({
  discoverability: v.number(),
  renderability: v.number(),
  structure: v.number(),
  signal: v.number(),
  total: v.number(),
  weights: v.optional(vWeights), // missing on scoring v1 scores, where every part was out of 25
});
const vVerdicts = v.record(v.string(), v.union(v.literal("allowed"), v.literal("partial"), v.literal("blocked")));
const vOpenness = v.union(v.literal("open"), v.literal("partial"), v.literal("closed"), v.literal("unknown"));

export default defineSchema({
  settings: defineTable({
    key: v.literal("global"),
    lookupsEnabled: v.boolean(),
    lookupDailyCreditLimit: v.number(),
    lookupsPerIpPerDay: v.number(),
    lookupMaxPages: v.number(),
    featuredMaxPages: v.number(),
    reuseDays: v.number(),
    budgetLimits: v.object({ snapshot: v.number(), featured: v.number(), lookup: v.number(), testing: v.number() }),
    industryModel: v.string(),
    removalRequestUrl: v.string(),
    // Points per part of the AI-Ready Score, scaled to add up to 100. Change them here, then run
    // rescore:all: scores are recomputed from stored results, with no Firecrawl calls.
    scoreWeights: v.optional(vWeights),
    currentSnapshotId: v.optional(v.id("snapshots")),
  }).index("by_key", ["key"]),

  sites: defineTable({
    domain: v.string(),
    // Where the Site belongs. `label` is derived: featured > top1k > notable > community; undefined = unlisted.
    featured: v.boolean(),
    inSnapshot: v.boolean(), // in the current Snapshot's Top 1k group
    notable: v.optional(v.boolean()), // in the current Snapshot's Notable group (ADR 0003)
    communityOptIn: v.boolean(),
    label: v.optional(vLabel),
    hidden: v.boolean(),
    trancoRank: v.optional(v.number()), // traffic rank from the Snapshot's list (Tranco or the curated list)
    industry: v.optional(v.string()),
    industryOverride: v.optional(v.string()),
    industryModel: v.optional(v.string()),
    title: v.optional(v.string()),
    // Denormalized from the current scan, for fast leaderboards.
    currentScanId: v.optional(v.id("scans")),
    checkedAt: v.optional(v.number()),
    scoringVersion: v.optional(v.number()),
    siteScore: v.optional(v.number()),
    homeScore: v.optional(v.number()),
    docsScore: v.optional(v.number()),
    homeParts: v.optional(vParts),
    docsParts: v.optional(vParts),
    homeUrl: v.optional(v.string()),
    docsUrl: v.optional(v.string()),
    docsHosted: v.optional(v.boolean()),
    docsPlatform: v.optional(v.string()),
    homeBots: v.optional(v.union(vVerdicts, v.null())),
    docsBots: v.optional(v.union(vVerdicts, v.null())),
    homeOpenness: v.optional(vOpenness),
    docsOpenness: v.optional(vOpenness),
    opennessMixed: v.optional(v.boolean()),
    homeLlms: v.optional(v.string()),
    docsLlms: v.optional(v.string()),
    homeNoJsRatio: v.optional(v.union(v.number(), v.null())),
    docsNoJsRatio: v.optional(v.union(v.number(), v.null())),
    homeRender: v.optional(v.string()),
    contentSignal: v.optional(v.boolean()),
    homeScreenshotId: v.optional(v.id("_storage")),
  })
    .index("by_domain", ["domain"])
    .index("by_label", ["label"])
    .index("by_inSnapshot", ["inSnapshot"]),

  snapshots: defineTable({
    name: v.string(), // e.g. "Snapshot 2026-12-01" or "Pilot 2026-11-28"
    kind: v.union(v.literal("full"), v.literal("pilot"), v.literal("smoke")),
    budget: vBudget,
    limit: v.number(),
    explicitDomains: v.optional(v.array(v.string())),
    // Where the list came from (ADR 0003). Older Snapshots have none: they were built from Tranco.
    source: v.optional(v.union(v.literal("curated"), v.literal("tranco"))),
    status: v.union(v.literal("building"), v.literal("scanning"), v.literal("done"), v.literal("canceled")),
    trancoListId: v.optional(v.string()),
    trancoFileId: v.optional(v.id("_storage")),
    cursor: v.number(),
    claimed: v.array(v.string()), // final registrable domains already in the list (alias check)
    excludedCount: v.number(),
    excludedSample: v.array(v.object({ domain: v.string(), rank: v.optional(v.number()), reason: v.string() })),
    accepted: v.number(),
    done: v.number(),
    failed: v.number(),
    maxCredits: v.number(),
    creditsSpent: v.number(),
    creditsReserved: v.number(),
    startedAt: v.number(),
    finishedAt: v.optional(v.number()),
  }),

  featuredSites: defineTable({
    domain: v.string(),
    category: v.string(),
    note: v.optional(v.string()),
    enabled: v.boolean(),
  }).index("by_domain", ["domain"]),

  featuredScans: defineTable({
    status: v.union(v.literal("scanning"), v.literal("done"), v.literal("canceled")),
    total: v.number(),
    done: v.number(),
    failed: v.number(),
    maxCredits: v.number(),
    creditsSpent: v.number(),
    creditsReserved: v.number(),
    startedAt: v.number(),
    finishedAt: v.optional(v.number()),
  }),

  lookups: defineTable({
    token: v.string(), // unguessable; the only way to see a Private Lookup
    domain: v.string(),
    visibility: v.union(v.literal("public"), v.literal("private")),
    ipHash: v.string(),
    day: v.string(),
    budget: vBudget,
    status: v.union(v.literal("queued"), v.literal("running"), v.literal("done"), v.literal("failed")),
    reused: v.boolean(),
    scanId: v.optional(v.id("scans")),
    siteId: v.optional(v.id("sites")),
    error: v.optional(v.string()),
    maxCredits: v.number(),
    creditsSpent: v.number(),
    creditsReserved: v.number(),
    createdAt: v.number(),
    finishedAt: v.optional(v.number()),
  })
    .index("by_token", ["token"])
    .index("by_ip_day", ["ipHash", "day"])
    .index("by_day", ["day"]),

  scans: defineTable({
    domain: v.string(),
    kind: vScanKind,
    siteId: v.optional(v.id("sites")),
    snapshotId: v.optional(v.id("snapshots")),
    featuredScanId: v.optional(v.id("featuredScans")),
    lookupId: v.optional(v.id("lookups")),
    private: v.boolean(),
    trancoRank: v.optional(v.number()),
    status: v.union(v.literal("queued"), v.literal("running"), v.literal("done"), v.literal("failed")),
    error: v.optional(v.string()),
    maxPages: v.number(), // Entry Pages + Deep Pages
    checkedAt: v.optional(v.number()), // when the Entry Pages were checked
    finishedAt: v.optional(v.number()),
    homeUrl: v.optional(v.string()),
    creditsUsed: v.number(),
    scoringVersion: v.optional(v.number()),
    siteScore: v.optional(v.number()),
    homeScore: v.optional(v.number()),
    docsScore: v.optional(v.number()),
    opennessMixed: v.optional(v.boolean()),
    deep: v.object({
      status: v.union(v.literal("none"), v.literal("pending"), v.literal("done"), v.literal("skipped")),
      reason: v.optional(v.string()),
      mappedUrls: v.optional(v.number()),
      groups: v.optional(v.any()),
      checkedAt: v.optional(v.number()),
    }),
  })
    .index("by_site", ["siteId"])
    .index("by_snapshot", ["snapshotId"])
    .index("by_lookup", ["lookupId"])
    .index("by_domain", ["domain"]),

  surfaces: defineTable({
    scanId: v.id("scans"),
    kind: v.union(v.literal("home"), v.literal("docs")),
    host: v.string(),
    basePath: v.string(),
    entryUrl: v.string(),
    hosted: v.boolean(), // Hosted Docs: credited to the Site, shown with an asterisk
    platform: v.optional(v.string()),
    via: v.optional(v.string()),
    raw: v.any(), // SurfaceRaw (convex/lib/types.ts)
    bots: v.union(vVerdicts, v.null()),
    openness: vOpenness,
    score: v.optional(vParts),
    scoringVersion: v.optional(v.number()),
  }).index("by_scan", ["scanId"]),

  pages: defineTable({
    scanId: v.id("scans"),
    surfaceId: v.id("surfaces"),
    surfaceKind: v.union(v.literal("home"), v.literal("docs")),
    role: v.union(v.literal("entry"), v.literal("deep")),
    url: v.string(),
    group: v.optional(v.string()),
    category: v.optional(v.string()),
    status: v.union(v.literal("pending"), v.literal("done"), v.literal("budget_stop")),
    raw: v.optional(v.any()), // PageRaw (convex/lib/types.ts)
    score: v.optional(vParts),
    needsJs: v.optional(v.boolean()),
    scrapedAt: v.optional(v.number()),
    screenshotId: v.optional(v.id("_storage")),
    // Gzipped copies (Entry Pages only) so new measurements can be added later without credits.
    renderedHtmlId: v.optional(v.id("_storage")),
    plainHtmlId: v.optional(v.id("_storage")),
    markdownId: v.optional(v.id("_storage")),
  })
    .index("by_scan", ["scanId"])
    .index("by_surface", ["surfaceId"]),

  creditLedger: defineTable({
    at: v.number(),
    day: v.string(),
    budget: vBudget,
    owner: vOwner,
    scanId: v.optional(v.id("scans")),
    call: v.union(v.literal("scrape"), v.literal("map")),
    url: v.string(),
    status: v.union(v.literal("reserved"), v.literal("settled")),
    reserved: v.number(),
    charged: v.optional(v.number()),
    httpStatus: v.optional(v.union(v.number(), v.null())),
    basis: v.optional(v.string()),
    error: v.optional(v.string()),
  })
    .index("by_budget", ["budget"])
    .index("by_status", ["status"]),

  creditTotals: defineTable({
    key: v.string(), // "budget:snapshot" … or "lookup-day:2026-11-26"
    spent: v.number(),
    reserved: v.number(),
  }).index("by_key", ["key"]),

  blockedDomains: defineTable({
    domain: v.string(),
    reason: v.string(),
  }).index("by_domain", ["domain"]),
});
