import { describe, expect, it } from "vitest";
import { TEMPLATE_MIN_URLS, selectDeepPages } from "../convex/lib/deepPages";

const home = { kind: "home" as const, host: "acme.com", basePath: "/", entryUrl: "https://acme.com/" };
const docsSub = { kind: "docs" as const, host: "docs.acme.com", basePath: "/", entryUrl: "https://docs.acme.com/" };

describe("selectDeepPages", () => {
  it("takes one page per group in priority order docs → product → pricing → blog → others", () => {
    const sel = selectDeepPages({
      surfaces: [home],
      maxPages: 10,
      urls: [
        "https://acme.com/blog/hello-world",
        "https://acme.com/blog",
        "https://acme.com/about",
        "https://acme.com/pricing",
        "https://acme.com/product/payments",
        "https://acme.com/product/billing",
        "https://acme.com/docs/quickstart",
      ],
    });
    expect(sel.picks.map((p) => p.url)).toEqual([
      "https://acme.com/docs/quickstart",
      "https://acme.com/product/billing",
      "https://acme.com/pricing",
      "https://acme.com/blog",
      "https://acme.com/about",
    ]);
    expect(sel.picks.map((p) => p.category)).toEqual(["docs", "product", "pricing", "blog", "others"]);
  });

  it("respects the page limit, counting Entry Pages", () => {
    const urls = Array.from({ length: 30 }, (_, i) => `https://acme.com/section${i}`);
    expect(selectDeepPages({ surfaces: [home], maxPages: 10, urls }).picks).toHaveLength(9);
    expect(selectDeepPages({ surfaces: [home, docsSub], maxPages: 10, urls }).picks).toHaveLength(8);
    expect(selectDeepPages({ surfaces: [home], maxPages: 1, urls }).picks).toHaveLength(0);
  });

  it("skips groups that repeat one template (thousands of near-identical pages)", () => {
    const products = Array.from({ length: 500 }, (_, i) => `https://acme.com/p/${100000 + i}`);
    const sel = selectDeepPages({ surfaces: [home], maxPages: 10, urls: [...products, "https://acme.com/about"] });
    expect(sel.picks.map((p) => p.url)).toEqual(["https://acme.com/about"]);
    expect(sel.groups.find((g) => g.key === "home:p")?.skipped).toBe("template");
  });

  it("does not treat a blog or docs group as a repeated template", () => {
    const posts = Array.from({ length: TEMPLATE_MIN_URLS + 10 }, (_, i) => `https://acme.com/blog/post-${i}`);
    const sel = selectDeepPages({ surfaces: [home], maxPages: 5, urls: posts });
    expect(sel.picks).toHaveLength(1);
    expect(sel.picks[0].category).toBe("blog");
  });

  it("assigns URLs to the Docs Surface by host and groups them below the docs base path", () => {
    const docsPath = { kind: "docs" as const, host: "acme.com", basePath: "/docs", entryUrl: "https://acme.com/docs" };
    const sel = selectDeepPages({
      surfaces: [home, docsPath],
      maxPages: 10,
      urls: ["https://acme.com/docs/api/charges", "https://acme.com/docs/api", "https://acme.com/docs/guides/start", "https://acme.com/pricing"],
    });
    expect(sel.picks.filter((p) => p.surface === "docs").map((p) => p.url)).toEqual(["https://acme.com/docs/api", "https://acme.com/docs/guides/start"]);
    expect(sel.picks.find((p) => p.surface === "home")?.url).toBe("https://acme.com/pricing");
  });

  it("lets docs take at most half the Deep Page slots when other groups exist", () => {
    const docsUrls = Array.from({ length: 20 }, (_, i) => `https://docs.acme.com/topic${i}`);
    const homeUrls = ["https://acme.com/pricing", "https://acme.com/about", "https://acme.com/careers", "https://acme.com/blog"];
    const sel = selectDeepPages({ surfaces: [home, docsSub], maxPages: 10, urls: [...docsUrls, ...homeUrls] });
    expect(sel.picks).toHaveLength(8);
    expect(sel.picks.filter((p) => p.surface === "docs")).toHaveLength(4);
    expect(sel.picks.filter((p) => p.surface === "home")).toHaveLength(4);
  });

  it("ignores Entry Pages, assets, query strings, locale copies, login pages and other hosts", () => {
    const sel = selectDeepPages({
      surfaces: [home],
      maxPages: 10,
      urls: ["https://acme.com/", "https://acme.com/logo.png", "https://acme.com/en-us", "https://acme.com/login", "https://other.com/x", "https://acme.com/en-us/pricing?a=1", "https://acme.com/pricing"],
    });
    expect(sel.picks.map((p) => p.url)).toEqual(["https://acme.com/pricing"]);
  });

  it("gives a single-page app whose routes all look alike its Entry Pages only", () => {
    const routes = Array.from({ length: 80 }, (_, i) => `https://app.acme.com/item/${i}`);
    const sel = selectDeepPages({ surfaces: [{ ...home, host: "app.acme.com", entryUrl: "https://app.acme.com/" }], maxPages: 10, urls: routes, homeNeedsJs: true });
    expect(sel.picks).toHaveLength(0);
    expect(sel.skippedReason).toBe("spa");
  });

  it("reports no_urls when the map found nothing usable", () => {
    expect(selectDeepPages({ surfaces: [home], maxPages: 10, urls: [] }).skippedReason).toBe("no_urls");
  });

  it("is deterministic", () => {
    const urls = ["https://acme.com/b", "https://acme.com/a", "https://acme.com/c/x", "https://acme.com/c"];
    const a = selectDeepPages({ surfaces: [home], maxPages: 10, urls });
    const b = selectDeepPages({ surfaces: [home], maxPages: 10, urls: [...urls].reverse() });
    expect(a.picks).toEqual(b.picks);
  });
});

describe("round-robin across categories", () => {
  it("one busy category cannot take every slot", () => {
    const urls = [
      "https://acme.com/product/a",
      "https://acme.com/features/b",
      "https://acme.com/solutions/c",
      "https://acme.com/enterprise",
      "https://acme.com/pricing",
      "https://acme.com/blog",
      "https://acme.com/about",
    ];
    const sel = selectDeepPages({ surfaces: [home], maxPages: 5, urls });
    expect(sel.picks.map((p) => p.category)).toEqual(["product", "pricing", "blog", "others"]);
  });
});
