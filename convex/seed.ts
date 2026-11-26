// Seed data: the settings document and the 50 drafted Featured Sites (not scanned until the owner
// runs `npx convex run featured:start`). Safe to run more than once: existing rows are kept as they are,
// so edits made in the dashboard survive.  Run: npx convex run seed:all
import { internalMutation } from "./_generated/server";
import { ensureSettings } from "./settings";

export const FEATURED_SITES: { domain: string; category: string; note?: string }[] = [
  // Agent sandboxes
  { domain: "e2b.dev", category: "Agent sandboxes" },
  { domain: "daytona.io", category: "Agent sandboxes" },
  { domain: "modal.com", category: "Agent sandboxes" },
  { domain: "browserbase.com", category: "Agent sandboxes" },
  { domain: "steel.dev", category: "Agent sandboxes" },
  { domain: "runloop.ai", category: "Agent sandboxes" },
  { domain: "codesandbox.io", category: "Agent sandboxes" },
  { domain: "blaxel.ai", category: "Agent sandboxes" },
  // AI labs & APIs
  { domain: "openai.com", category: "AI labs & APIs" },
  { domain: "anthropic.com", category: "AI labs & APIs" },
  { domain: "mistral.ai", category: "AI labs & APIs" },
  { domain: "cohere.com", category: "AI labs & APIs" },
  { domain: "deepseek.com", category: "AI labs & APIs" },
  { domain: "x.ai", category: "AI labs & APIs" },
  { domain: "together.ai", category: "AI labs & APIs" },
  { domain: "groq.com", category: "AI labs & APIs" },
  { domain: "perplexity.ai", category: "AI labs & APIs" },
  { domain: "huggingface.co", category: "AI labs & APIs" },
  { domain: "replicate.com", category: "AI labs & APIs" },
  { domain: "openrouter.ai", category: "AI labs & APIs" },
  // AI coding tools
  { domain: "cursor.com", category: "AI coding tools" },
  { domain: "windsurf.com", category: "AI coding tools" },
  { domain: "replit.com", category: "AI coding tools" },
  { domain: "lovable.dev", category: "AI coding tools" },
  { domain: "bolt.new", category: "AI coding tools" },
  { domain: "v0.app", category: "AI coding tools" },
  { domain: "sourcegraph.com", category: "AI coding tools" },
  { domain: "warp.dev", category: "AI coding tools" },
  { domain: "zed.dev", category: "AI coding tools" },
  { domain: "cline.bot", category: "AI coding tools" },
  // Dev platforms & frameworks
  { domain: "vercel.com", category: "Dev platforms & frameworks" },
  { domain: "netlify.com", category: "Dev platforms & frameworks" },
  { domain: "supabase.com", category: "Dev platforms & frameworks" },
  { domain: "github.com", category: "Dev platforms & frameworks" },
  { domain: "gitlab.com", category: "Dev platforms & frameworks" },
  { domain: "cloudflare.com", category: "Dev platforms & frameworks" },
  { domain: "nextjs.org", category: "Dev platforms & frameworks" },
  { domain: "react.dev", category: "Dev platforms & frameworks" },
  { domain: "svelte.dev", category: "Dev platforms & frameworks" },
  { domain: "astro.build", category: "Dev platforms & frameworks" },
  { domain: "render.com", category: "Dev platforms & frameworks" },
  { domain: "convex.dev", category: "Dev platforms & frameworks" },
  // Docs-heavy APIs
  { domain: "stripe.com", category: "Docs-heavy APIs" },
  { domain: "twilio.com", category: "Docs-heavy APIs" },
  { domain: "plaid.com", category: "Docs-heavy APIs" },
  { domain: "shopify.dev", category: "Docs-heavy APIs" },
  { domain: "resend.com", category: "Docs-heavy APIs" },
  { domain: "clerk.com", category: "Docs-heavy APIs" },
  { domain: "mapbox.com", category: "Docs-heavy APIs" },
  { domain: "algolia.com", category: "Docs-heavy APIs" },
];

export const all = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ensureSettings(ctx);
    let added = 0;
    for (const f of FEATURED_SITES) {
      const existing = await ctx.db
        .query("featuredSites")
        .withIndex("by_domain", (q) => q.eq("domain", f.domain))
        .unique();
      if (existing) continue;
      await ctx.db.insert("featuredSites", { ...f, enabled: true });
      added++;
    }
    return { featuredSitesAdded: added, featuredSitesTotal: FEATURED_SITES.length };
  },
});
