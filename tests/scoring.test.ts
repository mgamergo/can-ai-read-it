import { describe, expect, it } from "vitest";
import { DEFAULT_WEIGHTS, POINTS, V1_WEIGHTS, normalizeWeights, noJsRatio, percentile, renderabilityScore, scorePage, signalScore, siteScore, structureScore } from "../convex/lib/scoring";
import type { PageRaw, SurfaceRaw } from "../convex/lib/types";

function surface(over: Partial<SurfaceRaw> = {}): SurfaceRaw {
  return {
    llmsTxt: { status: "missing", url: "https://x.com/llms.txt", bytes: null, links: null },
    llmsFullTxt: { status: "missing", url: "https://x.com/llms-full.txt", bytes: null },
    sitemap: { found: false, source: null, urls: null, estimated: false },
    robots: { url: "https://x.com/robots.txt", status: 404, found: false, unknown: false, contentSignal: null, contentUsage: [], bots: {} },
    ...over,
  };
}

function page(over: { http?: Partial<PageRaw["http"]>; rendered?: Partial<PageRaw["rendered"]>; structure?: Partial<PageRaw["structure"]>; markdown?: Partial<PageRaw["markdown"]> } = {}): PageRaw {
  return {
    url: "https://x.com/",
    finalUrl: "https://x.com/",
    http: { status: 200, contentType: "text/html", bytes: 50_000, error: null, challenge: null, words: 500, ...over.http },
    rendered: {
      status: "ok",
      httpStatus: 200,
      challenge: null,
      error: null,
      words: 500,
      chars: 3000,
      boilerplateChars: 600,
      linkChars: 300,
      htmlBytes: 100_000,
      markdownChars: 4000,
      ...over.rendered,
    },
    structure: {
      source: "rendered",
      title: true,
      description: true,
      lang: "en",
      ogTitle: true,
      ogDescription: true,
      ogImage: true,
      jsonldBlocks: 1,
      jsonldInvalid: 0,
      jsonldTypes: ["Organization"],
      h1Count: 1,
      h2PlusCount: 4,
      headingCount: 5,
      headingSkips: 0,
      outline: [],
      ...over.structure,
    },
    markdown: { negotiated: false, contentType: "text/html", altLink: false, ...over.markdown },
    meta: { title: "X", description: "Y", generator: null },
  };
}

describe("point budget", () => {
  it("each part is worth 25 points", () => {
    const d = POINTS.discoverability;
    expect(d.llmsTxtExists + d.llmsTxtValid + d.llmsTxtSize + d.llmsTxtLinks + d.llmsFullTxt + d.sitemap + d.markdown).toBe(25);
    const s = POINTS.structure;
    expect(s.jsonld + s.oneH1 + s.subheadings + s.noSkips + s.title + s.description + s.openGraph + s.lang).toBe(25);
  });

  it("a perfect page scores 100, each part at its full weight", () => {
    const s = surface({
      llmsTxt: { status: "valid", url: "", bytes: 5000, links: 40 },
      llmsFullTxt: { status: "valid", url: "", bytes: 100_000 },
      sitemap: { found: true, source: "robots", urls: 300, estimated: false },
    });
    const p = page({ markdown: { negotiated: true }, rendered: { boilerplateChars: 0, linkChars: 0, markdownChars: 10_000, htmlBytes: 100_000 } });
    expect(scorePage(s, p, DEFAULT_WEIGHTS)).toEqual({ discoverability: 40, structure: 30, renderability: 20, signal: 10, total: 100, weights: DEFAULT_WEIGHTS });
  });
});

describe("weights", () => {
  it("default to Discoverability > Structure > Renderability > Signal-to-noise, adding up to 100", () => {
    expect(DEFAULT_WEIGHTS).toEqual({ discoverability: 40, structure: 30, renderability: 20, signal: 10 });
    expect(normalizeWeights(undefined)).toEqual(DEFAULT_WEIGHTS);
  });

  it("scale any proportions to 100", () => {
    expect(normalizeWeights({ discoverability: 4, structure: 3, renderability: 2, signal: 1 })).toEqual(DEFAULT_WEIGHTS);
    expect(normalizeWeights({ discoverability: 1, structure: 1, renderability: 1, signal: 0 })).toEqual({ discoverability: 33.4, structure: 33.3, renderability: 33.3, signal: 0 });
  });

  it("come out in tenths adding up to exactly 100, so a perfect page still scores 100", () => {
    const odd = normalizeWeights({ discoverability: 1, structure: 1, renderability: 1, signal: 3 });
    expect(odd).toEqual({ discoverability: 16.7, structure: 16.7, renderability: 16.6, signal: 50 });
    const s = surface({
      llmsTxt: { status: "valid", url: "", bytes: 5000, links: 40 },
      llmsFullTxt: { status: "valid", url: "", bytes: 100_000 },
      sitemap: { found: true, source: "robots", urls: 300, estimated: false },
    });
    const p = page({ markdown: { negotiated: true }, rendered: { boilerplateChars: 0, linkChars: 0, markdownChars: 10_000, htmlBytes: 100_000 } });
    const score = scorePage(s, p, odd);
    expect(score.total).toBe(100);
    for (const k of ["discoverability", "structure", "renderability", "signal"] as const) expect(score[k]).toBeLessThanOrEqual(odd[k]);
  });

  it("fall back to the defaults when they can't be used", () => {
    expect(normalizeWeights({ discoverability: 40, structure: 30, renderability: 20 })).toEqual(DEFAULT_WEIGHTS);
    expect(normalizeWeights({ discoverability: -1, structure: 30, renderability: 20, signal: 10 })).toEqual(DEFAULT_WEIGHTS);
    expect(normalizeWeights({ discoverability: 0, structure: 0, renderability: 0, signal: 0 })).toEqual(DEFAULT_WEIGHTS);
  });

  it("scale each part from its base points", () => {
    const half = page({ http: { words: 225 }, rendered: { words: 500 } }); // renderability 12.5 of 25
    expect(scorePage(surface(), half, DEFAULT_WEIGHTS).renderability).toBe(10);
    expect(scorePage(surface(), half, V1_WEIGHTS).renderability).toBe(12.5);
    expect(scorePage(surface({ sitemap: { found: true, source: "default", urls: 10, estimated: false } }), page(), DEFAULT_WEIGHTS).discoverability).toBe(9.6);
  });
});

describe("discoverability", () => {
  it("rewards llms.txt, sitemap and markdown negotiation separately", () => {
    expect(scorePage(surface(), page(), V1_WEIGHTS).discoverability).toBe(0);
    expect(scorePage(surface({ llmsTxt: { status: "invalid", url: "", bytes: 100, links: 0 } }), page(), V1_WEIGHTS).discoverability).toBe(4);
    expect(scorePage(surface({ sitemap: { found: true, source: "default", urls: 10, estimated: false } }), page(), V1_WEIGHTS).discoverability).toBe(6);
    expect(scorePage(surface(), page({ markdown: { altLink: true } }), V1_WEIGHTS).discoverability).toBe(3);
  });
});

describe("renderability", () => {
  it("is the share of rendered text present without JS, full marks from 90%", () => {
    expect(renderabilityScore(page({ http: { words: 450 }, rendered: { words: 500 } }))).toBe(25);
    expect(renderabilityScore(page({ http: { words: 225 }, rendered: { words: 500 } }))).toBeCloseTo(12.5);
    expect(renderabilityScore(page({ http: { words: 0 }, rendered: { words: 500 } }))).toBe(0);
  });
  it("a bot wall on plain HTTP counts as no text", () => {
    expect(noJsRatio(page({ http: { challenge: "cloudflare_challenge", words: 300 } }))).toBe(0);
  });
  it("a page that could not be rendered scores 0 for renderability and signal", () => {
    const p = page({ rendered: { status: "blocked" } });
    expect(renderabilityScore(p)).toBe(0);
    expect(signalScore(p)).toBe(0);
    expect(noJsRatio(p)).toBeNull();
  });
});

describe("structure", () => {
  it("adds up the structure checks", () => {
    expect(structureScore(page())).toBe(25);
    expect(structureScore(page({ structure: { jsonldTypes: [], jsonldBlocks: 0, lang: null, h1Count: 2 } }))).toBe(25 - 6 - 3 - 2);
    expect(structureScore(page({ structure: { source: "none" } }))).toBe(0);
  });
});

describe("signal-to-noise", () => {
  it("drops with boilerplate and with a low markdown/HTML ratio", () => {
    const clean = signalScore(page({ rendered: { boilerplateChars: 0, linkChars: 0, markdownChars: 5000, htmlBytes: 100_000 } }));
    const noisy = signalScore(page({ rendered: { boilerplateChars: 2400, linkChars: 300, markdownChars: 200, htmlBytes: 1_000_000 } }));
    expect(clean).toBe(25);
    expect(noisy).toBeLessThan(5);
  });
});

describe("siteScore = Home + 0.5 × max(0, Docs − Home)", () => {
  it("is just Home when there is no Docs Surface", () => {
    expect(siteScore(62, null)).toBe(62);
    expect(siteScore(62, undefined)).toBe(62);
  });
  it("adds half the gap when docs are better", () => {
    expect(siteScore(60, 80)).toBe(70);
    expect(siteScore(40, 100)).toBe(70);
  });
  it("never lowers the score when docs are worse", () => {
    expect(siteScore(70, 30)).toBe(70);
    expect(siteScore(70, 70)).toBe(70);
  });
  it("never exceeds the better Surface", () => {
    for (const [h, d] of [[0, 100], [55.5, 56.5], [99, 100]]) expect(siteScore(h, d)).toBeLessThanOrEqual(Math.max(h, d));
  });
});

describe("percentile", () => {
  it("is the share of Snapshot scores strictly below", () => {
    expect(percentile(50, [10, 20, 50, 60])).toBe(50);
    expect(percentile(100, [10, 20])).toBe(100);
    expect(percentile(0, [10])).toBe(0);
    expect(percentile(10, [])).toBeNull();
  });
});
