// Lookups: a visitor types a domain, passes Turnstile, and gets a scan of that Site.
// Limits (all from `settings`, editable in the dashboard): the on/off switch, N Lookups per IP per UTC
// day, a global daily credit limit, the exclusion lists, and the 30-day reuse rule.
//
// The Next.js server calls `request` (it is the only place that knows the visitor's IP) and proves it
// with LOOKUP_SHARED_SECRET. IPs are stored only as a salted SHA-256 hash.
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { type QueryCtx, action, internalMutation, query } from "./_generated/server";
import { budgetRemaining, lookupDayRemaining } from "./credits";
import { DAY_MS, dayKey } from "./lib/constants";
import { normalizeDomainInput } from "./lib/domains";
import { exclusionReason } from "./lib/exclusions";
import { lookupPool } from "./pools";
import { scanBundle } from "./results";
import { readSettings } from "./settings";

async function blockedReason(ctx: QueryCtx, domain: string): Promise<string | null> {
  const row = await ctx.db
    .query("blockedDomains")
    .withIndex("by_domain", (q) => q.eq("domain", domain))
    .unique();
  return row ? row.reason : exclusionReason(domain);
}

async function freshScan(ctx: QueryCtx, site: Doc<"sites"> | null, reuseDays: number) {
  if (!site?.currentScanId || !site.checkedAt) return null;
  if (Date.now() - site.checkedAt >= reuseDays * DAY_MS) return null;
  const scan = await ctx.db.get(site.currentScanId);
  return scan && scan.status === "done" ? scan : null;
}

/** What the Lookup box needs before asking anything: is the domain valid, allowed, already ranked? */
export const check = query({
  args: { domain: v.string() },
  handler: async (ctx, { domain: input }) => {
    const settings = await readSettings(ctx);
    const domain = normalizeDomainInput(input);
    if (!domain) return { ok: false as const, code: "invalid", lookupsEnabled: settings.lookupsEnabled };
    const excluded = await blockedReason(ctx, domain);
    if (excluded) return { ok: false as const, code: "excluded", domain, lookupsEnabled: settings.lookupsEnabled };
    const site = await ctx.db
      .query("sites")
      .withIndex("by_domain", (q) => q.eq("domain", domain))
      .unique();
    const ranked = !!site?.label;
    const fresh = await freshScan(ctx, site, settings.reuseDays);
    return {
      ok: true as const,
      domain,
      ranked,
      label: site?.label ?? null,
      fresh: !!fresh,
      checkedAt: site?.checkedAt ?? null,
      lookupsEnabled: settings.lookupsEnabled,
    };
  },
});

type CreateResult = { ok: true; token: string; reused: boolean } | { ok: false; code: string; message: string };

export const create = internalMutation({
  args: {
    domain: v.string(),
    visibility: v.optional(v.union(v.literal("public"), v.literal("private"))),
    ipHash: v.string(),
    token: v.string(),
  },
  handler: async (ctx, a): Promise<CreateResult> => {
    const settings = await readSettings(ctx);
    if (!settings.lookupsEnabled) return { ok: false, code: "disabled", message: "Lookups are switched off right now. Saved results still load." };
    const domain = normalizeDomainInput(a.domain);
    if (!domain) return { ok: false, code: "invalid", message: "That doesn't look like a public domain name." };
    if (await blockedReason(ctx, domain)) return { ok: false, code: "excluded", message: "That domain is excluded from the index." };

    const now = Date.now();
    const day = dayKey(now);
    const todays = await ctx.db
      .query("lookups")
      .withIndex("by_ip_day", (q) => q.eq("ipHash", a.ipHash).eq("day", day))
      .collect();
    if (todays.length >= settings.lookupsPerIpPerDay) {
      return { ok: false, code: "ip_limit", message: `That's ${settings.lookupsPerIpPerDay} Lookups today from your network. Come back tomorrow!` };
    }

    const site = await ctx.db
      .query("sites")
      .withIndex("by_domain", (q) => q.eq("domain", domain))
      .unique();
    const ranked = !!site?.label;
    if (!ranked && !a.visibility) return { ok: false, code: "needs_choice", message: "Join the leaderboard, or keep it private?" };
    // A Site that is already ranked keeps its label; the question is skipped.
    const visibility = ranked ? "public" : a.visibility!;
    const maxCredits = settings.lookupMaxPages + 1; // Entry + Deep Pages, plus one /map call
    const dayLeft = await lookupDayRemaining(ctx);
    const budgetLeft = (await budgetRemaining(ctx, "lookup")).remaining;
    const affordable = Math.min(dayLeft, budgetLeft) >= maxCredits;

    const base = {
      token: a.token,
      domain,
      visibility,
      ipHash: a.ipHash,
      day,
      budget: "lookup" as const,
      maxCredits,
      creditsSpent: 0,
      creditsReserved: 0,
      createdAt: now,
    };

    // Reuse a ranked Site's scan when it is under `reuseDays` old; add Deep Page detail if missing.
    const fresh = ranked ? await freshScan(ctx, site, settings.reuseDays) : null;
    if (fresh) {
      const hasDeep = fresh.deep.status === "done" || fresh.deep.status === "skipped";
      if (hasDeep || !affordable) {
        await ctx.db.insert("lookups", { ...base, status: "done", reused: true, scanId: fresh._id, siteId: site!._id, finishedAt: now });
        return { ok: true, token: a.token, reused: true };
      }
      const lookupId = await ctx.db.insert("lookups", { ...base, status: "running", reused: true, scanId: fresh._id, siteId: site!._id });
      await ctx.db.patch(fresh._id, { maxPages: Math.max(fresh.maxPages, settings.lookupMaxPages), deep: fresh.deep.status === "none" ? { status: "pending" } : fresh.deep });
      await enqueue(ctx, fresh._id, lookupId);
      return { ok: true, token: a.token, reused: true };
    }

    if (!affordable) return { ok: false, code: "daily_limit", message: "We've used today's scanning budget. Come back tomorrow! Saved results still load." };
    const lookupId = await ctx.db.insert("lookups", { ...base, status: "queued", reused: false, siteId: ranked ? site!._id : undefined });
    const scanId = await ctx.db.insert("scans", {
      domain,
      kind: "lookup",
      siteId: ranked ? site!._id : undefined,
      lookupId,
      private: visibility === "private",
      status: "queued",
      maxPages: settings.lookupMaxPages,
      creditsUsed: 0,
      deep: { status: "pending" },
    });
    await ctx.db.patch(lookupId, { scanId });
    await enqueue(ctx, scanId, lookupId);
    return { ok: true, token: a.token, reused: false };
  },
});

async function enqueue(ctx: Parameters<typeof lookupPool.enqueueAction>[0], scanId: Id<"scans">, lookupId: Id<"lookups">, budget: "lookup" | "testing" = "lookup") {
  const owner = { kind: "lookup" as const, id: lookupId };
  await lookupPool.enqueueAction(ctx, internal.scan.run, { scanId, owner, budget }, { onComplete: internal.scanStore.scanComplete, context: { scanId, owner } });
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Called by the Next.js server route /api/lookup only. */
export const request = action({
  args: {
    domain: v.string(),
    visibility: v.optional(v.union(v.literal("public"), v.literal("private"))),
    turnstileToken: v.string(),
    ip: v.string(),
    secret: v.string(),
  },
  handler: async (ctx, a): Promise<CreateResult> => {
    const shared = process.env.LOOKUP_SHARED_SECRET;
    if (!shared || a.secret !== shared) throw new ConvexError("forbidden");
    const tsSecret = process.env.TURNSTILE_SECRET_KEY;
    if (!tsSecret) return { ok: false, code: "config", message: "Lookups are not configured yet." };
    const form = new URLSearchParams({ secret: tsSecret, response: a.turnstileToken });
    if (a.ip) form.set("remoteip", a.ip);
    const verify = (await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form })).json()) as { success: boolean };
    if (!verify.success) return { ok: false, code: "turnstile", message: "The human check failed. Please try again." };
    const ipHash = await sha256Hex(`${shared}:${a.ip || "unknown"}`);
    return await ctx.runMutation(internal.lookups.create, { domain: a.domain, visibility: a.visibility, ipHash, token: randomToken() });
  },
});

/**
 * Owner-only Lookup without Turnstile or IP limits, charged to the testing budget. Used for the smoke test:
 *   npx convex run lookups:adminLookup '{"domain":"example.com","visibility":"public","maxPages":8}'
 */
export const adminLookup = internalMutation({
  args: { domain: v.string(), visibility: v.union(v.literal("public"), v.literal("private")), maxPages: v.optional(v.number()) },
  handler: async (ctx, a) => {
    const settings = await readSettings(ctx);
    const domain = normalizeDomainInput(a.domain);
    if (!domain) throw new Error("invalid domain");
    const maxPages = Math.min(a.maxPages ?? settings.lookupMaxPages, settings.lookupMaxPages);
    const site = await ctx.db
      .query("sites")
      .withIndex("by_domain", (q) => q.eq("domain", domain))
      .unique();
    const ranked = !!site?.label;
    const token = randomToken();
    const now = Date.now();
    const lookupId = await ctx.db.insert("lookups", {
      token,
      domain,
      visibility: ranked ? "public" : a.visibility,
      ipHash: "owner",
      day: dayKey(now),
      budget: "testing",
      status: "queued",
      reused: false,
      maxCredits: maxPages + 1,
      creditsSpent: 0,
      creditsReserved: 0,
      createdAt: now,
      siteId: ranked ? site!._id : undefined,
    });
    const scanId = await ctx.db.insert("scans", {
      domain,
      kind: "lookup",
      siteId: ranked ? site!._id : undefined,
      lookupId,
      private: !ranked && a.visibility === "private",
      status: "queued",
      maxPages,
      creditsUsed: 0,
      deep: { status: "pending" },
    });
    await ctx.db.patch(lookupId, { scanId });
    await enqueue(ctx, scanId, lookupId, "testing");
    console.log(`Lookup of ${domain}: CREDIT LIMIT ${maxPages + 1} credits (testing budget). Result: /lookup/${token}`);
    return { token, creditLimit: maxPages + 1 };
  },
});

/** The result behind a Lookup link (public or private). The token is the only key. */
export const get = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const lookup = await ctx.db
      .query("lookups")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    if (!lookup) return null;
    const site = lookup.siteId ? await ctx.db.get(lookup.siteId) : null;
    const bundle = lookup.scanId ? await scanBundle(ctx, lookup.scanId, site) : null;
    return {
      domain: lookup.domain,
      visibility: lookup.visibility,
      status: lookup.status,
      reused: lookup.reused,
      error: lookup.error ?? null,
      createdAt: lookup.createdAt,
      sitePublic: !!site?.label && !site.hidden,
      result: bundle,
    };
  },
});
