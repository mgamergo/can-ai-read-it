"use node";
// Owner status report:  npx convex run admin:status
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { creditBalance } from "../scanner/firecrawl";

export const status = internalAction({
  args: {},
  handler: async (ctx): Promise<Record<string, unknown>> => {
    const o: Record<string, unknown> = await ctx.runQuery(internal.adminData.overview, {});
    const key = process.env.FIRECRAWL_API_KEY;
    const balance = key ? await creditBalance(key) : null;
    return { ...o, firecrawlRemainingCredits: balance?.remainingCredits ?? "unknown" };
  },
});
