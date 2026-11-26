// Builds the stored raw results of one page from a plain-HTTP fetch and a Firecrawl scrape.
// Import only from "use node" actions (uses cheerio through ./html).
import type { ScrapeData } from "./firecrawl";
import { analyzeHtml, challengeSignal, structureFrom } from "./html";
import { type FetchResult, isHtmlType, looksLikeHtml } from "./http";
import type { PageRaw, RenderStatus } from "../convex/lib/types";

export function buildPageRaw(args: {
  url: string;
  plain: FetchResult | null;
  scrape: { data: ScrapeData | null; error: string | null; skipped?: boolean };
  markdown: { negotiated: boolean; contentType: string | null };
}): { raw: PageRaw; renderedHtml: string | null; plainHtml: string | null } {
  const { plain, scrape } = args;
  const plainHtml =
    plain?.body && (isHtmlType(plain.rec.contentType) || looksLikeHtml(plain.body)) ? plain.body.toString("utf8") : null;
  const plainChallenge = plain ? challengeSignal(plain.rec.status, plainHtml ?? "", plain.rec.headers) : null;
  const plainA = plainHtml ? analyzeHtml(plainHtml) : null;

  const d = scrape.data;
  const renderedHtml = d ? (d.rawHtml ?? d.html) : null;
  const renderHttp = typeof d?.metadata.statusCode === "number" ? d.metadata.statusCode : null;
  const renderChallenge = renderedHtml ? challengeSignal(renderHttp, renderedHtml) : null;
  let status: RenderStatus;
  if (scrape.skipped) status = "skipped";
  else if (!d && /do not support this site|not supported/i.test(scrape.error ?? "")) status = "unsupported";
  else if (!d) status = "failed";
  else if (renderChallenge && renderChallenge !== `http_${renderHttp}`) status = "blocked";
  else if (renderHttp !== null && renderHttp >= 400) status = renderHttp === 401 || renderHttp === 403 || renderHttp === 429 ? "blocked" : "error_page";
  else status = "ok";
  const renA = renderedHtml && status === "ok" ? analyzeHtml(renderedHtml) : null;

  // Structure is read from the rendered DOM when we have it (what a rendering agent sees), else raw HTML.
  const usablePlain = plainA && !plainChallenge && plain?.rec.status !== null && (plain?.rec.status ?? 500) < 400 ? plainA : null;
  const structure = renA ? structureFrom(renA, "rendered") : structureFrom(usablePlain, "raw");
  const metaSrc = renA ?? usablePlain;

  const raw: PageRaw = {
    url: args.url,
    finalUrl: plain?.rec.finalUrl ?? (typeof d?.metadata.url === "string" ? d.metadata.url : null),
    http: {
      status: plain?.rec.status ?? null,
      contentType: plain?.rec.contentType ?? null,
      bytes: plain?.rec.bytes ?? 0,
      error: plain?.rec.error ?? null,
      challenge: plainChallenge,
      words: usablePlain?.text.words ?? 0,
    },
    rendered: {
      status,
      httpStatus: renderHttp,
      challenge: renderChallenge,
      error: scrape.error,
      words: renA?.text.words ?? 0,
      chars: renA?.text.chars ?? 0,
      boilerplateChars: renA?.text.boilerplateChars ?? 0,
      linkChars: renA?.text.linkChars ?? 0,
      htmlBytes: renderedHtml ? Buffer.byteLength(renderedHtml) : 0,
      markdownChars: d?.markdown.length ?? 0,
    },
    structure,
    markdown: {
      negotiated: args.markdown.negotiated,
      contentType: args.markdown.contentType,
      altLink: !!(renA?.meta.altMarkdown ?? usablePlain?.meta.altMarkdown),
    },
    meta: {
      title: metaSrc?.meta.title?.slice(0, 200) ?? (typeof d?.metadata.title === "string" ? d.metadata.title.slice(0, 200) : null),
      description: metaSrc?.meta.description?.slice(0, 400) ?? null,
      generator: metaSrc?.meta.generator ?? null,
    },
  };
  return { raw, renderedHtml, plainHtml };
}
