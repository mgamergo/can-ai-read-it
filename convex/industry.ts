// Industry labels: one OpenRouter call per Site with a small, cheap model (settings.industryModel,
// default google/gemma-3-12b-it at $0.05 / $0.15 per million tokens). Input: the homepage title and meta
// description. Output: exactly one label from the fixed list, enforced with a JSON schema enum.
// Manual corrections go in `sites.industryOverride` and always win.
import { NonRetryableError } from "@convex-dev/workpool";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { INDUSTRIES, PUBLIC_HOST } from "./lib/constants";
import type { PageRaw } from "./lib/types";
import { labelPool } from "./pools";
import { readSettings } from "./settings";

export const input = internalQuery({
  args: { siteId: v.id("sites") },
  handler: async (ctx, { siteId }) => {
    const site = await ctx.db.get(siteId);
    if (!site?.currentScanId) return null;
    const entry = (
      await ctx.db
        .query("pages")
        .withIndex("by_scan", (q) => q.eq("scanId", site.currentScanId!))
        .collect()
    ).find((p) => p.role === "entry" && p.surfaceKind === "home");
    const raw = entry?.raw as PageRaw | undefined;
    const settings = await readSettings(ctx);
    return { domain: site.domain, title: raw?.meta.title ?? site.title ?? null, description: raw?.meta.description ?? null, model: settings.industryModel };
  },
});

export const save = internalMutation({
  args: { siteId: v.id("sites"), industry: v.string(), model: v.string() },
  handler: async (ctx, a) => {
    await ctx.db.patch(a.siteId, { industry: a.industry, industryModel: a.model });
  },
});

export const label = internalAction({
  args: { siteId: v.id("sites") },
  handler: async (ctx, { siteId }) => {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw new NonRetryableError("OPENROUTER_API_KEY is not set");
    const inp = await ctx.runQuery(internal.industry.input, { siteId });
    if (!inp) return;
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": `https://${PUBLIC_HOST}`,
        "X-Title": "Can AI Read It?",
      },
      body: JSON.stringify({
        model: inp.model,
        temperature: 0,
        max_tokens: 30,
        messages: [
          {
            role: "system",
            content: `You label websites by industry. Answer with exactly one label from this list: ${INDUSTRIES.join(" | ")}.`,
          },
          {
            role: "user",
            content: `Domain: ${inp.domain}\nHomepage title: ${inp.title ?? "(none)"}\nMeta description: ${inp.description ?? "(none)"}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "industry",
            strict: true,
            schema: { type: "object", properties: { industry: { type: "string", enum: [...INDUSTRIES] } }, required: ["industry"], additionalProperties: false },
          },
        },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) throw new Error(`OpenRouter HTTP ${r.status}`);
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const text = j.choices?.[0]?.message?.content ?? "";
    let industry: string | undefined;
    try {
      industry = (JSON.parse(text) as { industry?: string }).industry;
    } catch {
      industry = INDUSTRIES.find((i) => text.includes(i));
    }
    if (!industry || !(INDUSTRIES as readonly string[]).includes(industry)) industry = "Other";
    await ctx.runMutation(internal.industry.save, { siteId, industry, model: inp.model });
  },
});

/** Labels every scored Site that has no industry yet. Run: npx convex run industry:labelMissing */
export const labelMissing = internalMutation({
  args: {},
  handler: async (ctx) => {
    const sites = (await ctx.db.query("sites").collect()).filter((s) => s.currentScanId && !s.industry && !s.industryOverride);
    for (const s of sites) await labelPool.enqueueAction(ctx, internal.industry.label, { siteId: s._id });
    return { queued: sites.length };
  },
});
