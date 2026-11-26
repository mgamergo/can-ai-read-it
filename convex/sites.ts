// The public Site page (/site/<domain>): only listed, non-hidden Sites.
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { INDUSTRIES } from "./lib/constants";
import { scanBundle } from "./results";

export const page = query({
  args: { domain: v.string() },
  handler: async (ctx, { domain }) => {
    const site = await ctx.db
      .query("sites")
      .withIndex("by_domain", (q) => q.eq("domain", domain.toLowerCase()))
      .unique();
    if (!site?.label || site.hidden || !site.currentScanId) return null;
    return await scanBundle(ctx, site.currentScanId, site);
  },
});

/** Domains for the sitemap and static params. */
export const listedDomains = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("sites").collect();
    return all.filter((s) => s.label && !s.hidden && s.siteScore !== undefined).map((s) => ({ domain: s.domain, checkedAt: s.checkedAt ?? null }));
  },
});

/** Owner helper for removal requests: npx convex run sites:setHidden '{"domain":"example.com","hidden":true}' */
export const setHidden = internalMutation({
  args: { domain: v.string(), hidden: v.boolean() },
  handler: async (ctx, { domain, hidden }) => {
    const site = await ctx.db
      .query("sites")
      .withIndex("by_domain", (q) => q.eq("domain", domain))
      .unique();
    if (!site) throw new Error(`No Site ${domain}`);
    await ctx.db.patch(site._id, { hidden });
    return { domain, hidden };
  },
});

/** Manual industry correction (also editable directly in the dashboard as `industryOverride`). */
export const setIndustry = internalMutation({
  args: { domain: v.string(), industry: v.optional(v.string()) },
  handler: async (ctx, { domain, industry }) => {
    if (industry && !(INDUSTRIES as readonly string[]).includes(industry)) throw new Error(`Unknown industry. Use one of: ${INDUSTRIES.join(", ")}`);
    const site = await ctx.db
      .query("sites")
      .withIndex("by_domain", (q) => q.eq("domain", domain))
      .unique();
    if (!site) throw new Error(`No Site ${domain}`);
    await ctx.db.patch(site._id, { industryOverride: industry });
  },
});
