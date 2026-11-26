"use node";
// One scan of one Site, shared by Snapshot, Featured and Lookup scans (ADR 0001: one copy of the
// checking and scoring code). Steps, each checkpointed in convex/scanStore.ts:
//   1. free checks: Canonical Homepage, robots.txt, llms.txt, sitemap, Docs Surface discovery
//   2. Entry Pages: plain HTTP + markdown negotiation (free) and one Firecrawl scrape each (1 credit)
//   3. score the Surfaces and the Site, update the leaderboard row
//   4. Deep Pages (Featured / Lookup only): one /map call, the selection rule, one scrape per page
import { NonRetryableError } from "@convex-dev/workpool";
import { v } from "convex/values";
import { gzipSync } from "node:zlib";
import { checkSitemap, checkSurface, discoverDocs, fetchHomepage, judgeHomepage, judgeLlms, llmsLinks, markdownNegotiation } from "../scanner/checks";
import { type CallOutcome, RETRYABLE, type ScrapeData, backoffMs, mapOnce, scrapeOnce } from "../scanner/firecrawl";
import { detectDocsPlatform } from "../scanner/html";
import { type FetchResult, plainFetch, pool, sleep } from "../scanner/http";
import { buildPageRaw } from "../scanner/page";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, internalAction } from "./_generated/server";
import { selectDeepPages } from "./lib/deepPages";
import { vBudget, vOwner } from "./schema";

type Owner = { kind: "snapshot"; id: Id<"snapshots"> } | { kind: "featured"; id: Id<"featuredScans"> } | { kind: "lookup"; id: Id<"lookups"> };
type Budget = "snapshot" | "featured" | "lookup" | "testing";
interface Job {
  ctx: ActionCtx;
  scanId: Id<"scans">;
  owner: Owner;
  budget: Budget;
  apiKey: string;
}

class BudgetStop extends Error {}

interface SurfaceIn {
  kind: "home" | "docs";
  host: string;
  basePath: string;
  entryUrl: string;
  hosted: boolean;
  platform?: string;
  via?: string;
  raw: unknown;
}

/** Reserve → call → settle, with retry and backoff on 408/429/5xx. Every attempt is in the ledger. */
async function paidCall<T>(job: Job, call: "scrape" | "map", url: string, fn: () => Promise<CallOutcome<T>>): Promise<CallOutcome<T>> {
  let last: CallOutcome<T> | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = await job.ctx.runMutation(internal.credits.reserve, { budget: job.budget, owner: job.owner, scanId: job.scanId, call, url, credits: 1 });
    if (!r.ok) throw new BudgetStop(r.reason);
    last = await fn();
    await job.ctx.runMutation(internal.credits.settle, {
      ledgerId: r.ledgerId,
      charged: last.charged,
      httpStatus: last.httpStatus,
      basis: last.basis,
      error: last.error ?? undefined,
    });
    if (last.ok) return last;
    if (last.httpStatus === 402) throw new BudgetStop("Firecrawl says the account is out of credits (402)");
    if (last.httpStatus !== null && !RETRYABLE.has(last.httpStatus)) return last;
    if (attempt < 3) await sleep(backoffMs(attempt, last.retryAfterMs));
  }
  return last!;
}

async function storeBlob(ctx: ActionCtx, data: Buffer | Uint8Array, type: string): Promise<Id<"_storage">> {
  return await ctx.storage.store(new Blob([new Uint8Array(data)], { type }));
}

async function downloadScreenshot(ctx: ActionCtx, url: string): Promise<Id<"_storage"> | undefined> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(45_000) });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length) return await storeBlob(ctx, buf, r.headers.get("content-type") ?? "image/png");
      }
    } catch {
      // retry below
    }
    await sleep(attempt * 1500);
  }
  return undefined;
}

/** Plain HTTP + markdown negotiation (free) and one Firecrawl scrape (1 credit), then save. */
async function scanPage(job: Job, page: { _id: Id<"pages">; url: string; role: "entry" | "deep" }, plainCache: Map<string, FetchResult>) {
  const plain = plainCache.get(page.url) ?? (await plainFetch(page.url, { maxBytes: 8_000_000, timeoutMs: 25_000 }));
  const md = await markdownNegotiation(plain.rec.finalUrl ?? page.url);
  let scrape: CallOutcome<ScrapeData>;
  try {
    scrape = await paidCall(job, "scrape", page.url, () => scrapeOnce(page.url, job.apiKey));
  } catch (e) {
    if (e instanceof BudgetStop) {
      await job.ctx.runMutation(internal.scanStore.savePage, { pageId: page._id, status: "budget_stop" });
    }
    throw e;
  }
  const { raw, renderedHtml, plainHtml } = buildPageRaw({
    url: page.url,
    plain,
    scrape: { data: scrape.data, error: scrape.ok ? null : `${scrape.httpStatus ?? "network"}: ${scrape.error}` },
    markdown: md,
  });
  const files: { screenshotId?: Id<"_storage">; renderedHtmlId?: Id<"_storage">; plainHtmlId?: Id<"_storage">; markdownId?: Id<"_storage"> } = {};
  if (page.role === "entry") {
    if (scrape.data?.screenshot) files.screenshotId = await downloadScreenshot(job.ctx, scrape.data.screenshot);
    if (renderedHtml) files.renderedHtmlId = await storeBlob(job.ctx, gzipSync(renderedHtml), "application/gzip");
    if (plainHtml) files.plainHtmlId = await storeBlob(job.ctx, gzipSync(plainHtml), "application/gzip");
    if (scrape.data?.markdown) files.markdownId = await storeBlob(job.ctx, gzipSync(scrape.data.markdown), "application/gzip");
  }
  await job.ctx.runMutation(internal.scanStore.savePage, { pageId: page._id, status: "done", raw, ...files });
  return raw;
}

export const run = internalAction({
  args: { scanId: v.id("scans"), owner: vOwner, budget: vBudget },
  handler: async (ctx, { scanId, owner, budget }) => {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) throw new NonRetryableError("FIRECRAWL_API_KEY is not set in the Convex environment");
    const job: Job = { ctx, scanId, owner, budget, apiKey };
    let c = await ctx.runQuery(internal.scanStore.context, { scanId });
    if (!c) return;
    await ctx.runMutation(internal.scanStore.markRunning, { scanId });
    const domain = c.scan.domain;
    const plainCache = new Map<string, FetchResult>();

    // 1. Free checks (redone on a retry until the Surfaces are saved; they cost nothing).
    if (!c.surfaces.length) {
      const home = await fetchHomepage(domain);
      const verdict = judgeHomepage(home);
      if (!verdict.ok) {
        await ctx.runMutation(internal.scanStore.failScan, { scanId, error: verdict.reason });
        return;
      }
      const homeUrl = verdict.finalUrl;
      plainCache.set(homeUrl, home);
      const homeChecks = await checkSurface(homeUrl, "/");
      const homeHtml = home.body ? home.body.toString("utf8") : null;
      const docs = await discoverDocs(domain, homeUrl, verdict.challenge ? null : homeHtml, homeChecks.llmsText);
      const surfaces: SurfaceIn[] = [{ kind: "home", host: new URL(homeUrl).hostname, basePath: "/", entryUrl: homeUrl, hosted: false, raw: homeChecks.raw }];
      if (docs) {
        plainCache.set(docs.entryUrl, docs.fetch);
        const docsChecks = await checkSurface(docs.entryUrl, docs.basePath);
        const html = docs.html ? docs.html.toString("utf8") : "";
        const generator = /<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i.exec(html)?.[1] ?? null;
        surfaces.push({
          kind: "docs",
          host: docs.host,
          basePath: docs.basePath,
          entryUrl: docs.entryUrl,
          hosted: docs.hosted,
          platform: detectDocsPlatform(html, docs.host, generator) ?? undefined,
          via: docs.via,
          raw: docsChecks.raw,
        });
      }
      await ctx.runMutation(internal.scanStore.saveSurfaces, { scanId, homeUrl, surfaces });
      c = (await ctx.runQuery(internal.scanStore.context, { scanId }))!;
    }

    // 2. Entry Pages.
    try {
      for (const p of c.pages.filter((p) => p.role === "entry" && p.status === "pending")) {
        await scanPage(job, { _id: p._id, url: p.url, role: "entry" }, plainCache);
      }
    } catch (e) {
      if (e instanceof BudgetStop) {
        await ctx.runMutation(internal.scanStore.failScan, { scanId, error: `Stopped before scoring: ${e.message}` });
        return;
      }
      throw e;
    }

    // 3. Scores and the leaderboard row.
    await ctx.runMutation(internal.scanStore.finishEntry, { scanId });

    // 4. Deep Pages.
    c = (await ctx.runQuery(internal.scanStore.context, { scanId }))!;
    const entryCount = c.surfaces.length;
    let deepReason: string | undefined;
    if (c.scan.maxPages > entryCount && (c.scan.deep.status === "none" || c.scan.deep.status === "pending")) {
      try {
        if (!c.pages.some((p) => p.role === "deep")) {
          const home = c.surfaces.find((s) => s.kind === "home")!;
          const docs = c.surfaces.find((s) => s.kind === "docs");
          const mapped = await paidCall(job, "map", home.entryUrl, () => mapOnce(home.entryUrl, apiKey));
          const urls = [...(mapped.data ?? [])];
          if (docs?.hosted) urls.push(...(await hostedDocsUrls(docs.entryUrl, docs.basePath)));
          const homePage = c.pages.find((p) => p.role === "entry" && p.surfaceKind === "home");
          const sel = selectDeepPages({
            urls,
            surfaces: c.surfaces.map((s) => ({ kind: s.kind, host: s.host.toLowerCase(), basePath: s.basePath, entryUrl: s.entryUrl })),
            maxPages: c.scan.maxPages,
            homeNeedsJs: !!homePage?.needsJs,
          });
          await ctx.runMutation(internal.scanStore.saveDeepSelection, {
            scanId,
            picks: sel.picks,
            groups: sel.groups.slice(0, 60),
            mappedUrls: urls.length,
            skippedReason: sel.skippedReason ?? (mapped.ok ? undefined : `map failed: ${mapped.error ?? mapped.httpStatus}`),
          });
          c = (await ctx.runQuery(internal.scanStore.context, { scanId }))!;
        }
        const pending = c.pages.filter((p) => p.role === "deep" && p.status === "pending");
        let stop: string | null = null;
        await pool(pending, 3, async (p) => {
          if (stop) {
            await ctx.runMutation(internal.scanStore.savePage, { pageId: p._id, status: "budget_stop" });
            return;
          }
          try {
            await scanPage(job, { _id: p._id, url: p.url, role: "deep" }, plainCache);
          } catch (e) {
            if (e instanceof BudgetStop) stop = e.message;
            else throw e;
          }
        });
        if (stop) deepReason = `credit limit: ${stop}`;
      } catch (e) {
        if (!(e instanceof BudgetStop)) throw e;
        deepReason = `credit limit: ${e.message}`;
      }
    }
    await ctx.runMutation(internal.scanStore.finishScan, { scanId, deepReason });
  },
});

/** Hosted Docs live outside the /map call's domain, so their Deep Page candidates come from free sources. */
async function hostedDocsUrls(entryUrl: string, basePath: string): Promise<string[]> {
  const origin = new URL(entryUrl).origin;
  const base = basePath === "/" ? "" : basePath.replace(/\/$/, "");
  const out: string[] = [];
  for (const u of base ? [`${origin}${base}/llms.txt`, `${origin}/llms.txt`] : [`${origin}/llms.txt`]) {
    const r = await plainFetch(u, { accept: "text/markdown,text/plain,*/*;q=0.5", maxBytes: 3_000_000 });
    const j = judgeLlms(r.rec.status, r.rec.contentType, r.body);
    if (j.text) {
      out.push(...llmsLinks(j.text, entryUrl));
      break;
    }
  }
  if (out.length < 5) out.push(...(await checkSitemap(origin, [])).sample);
  return out.filter((u) => u.startsWith(origin)).map((u) => u.replace(/\.md$/, ""));
}

