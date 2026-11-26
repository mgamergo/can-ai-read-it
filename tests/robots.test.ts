import { describe, expect, it } from "vitest";
import { classifyAll, classifyBot, isAllowed, opennessDiffers, opennessSummary, parseRobots } from "../convex/lib/robots";

describe("parseRobots", () => {
  it("groups consecutive user-agent lines and collects sitemaps", () => {
    const r = parseRobots(`User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n\nUser-agent: *\nAllow: /\nSitemap: https://x.com/sitemap.xml`);
    expect(r.groups).toHaveLength(2);
    expect(r.groups[0].agents).toEqual(["gptbot", "ccbot"]);
    expect(r.sitemaps).toEqual(["https://x.com/sitemap.xml"]);
  });

  it("ignores comments, BOM and product versions", () => {
    const r = parseRobots(`﻿# hello\nUser-agent: ClaudeBot/1.0 # comment\nDisallow: /private`);
    expect(r.groups[0].agents).toEqual(["claudebot"]);
    expect(r.groups[0].rules).toEqual([{ allow: false, path: "/private" }]);
  });

  it("records Content-Signal and Content-Usage", () => {
    const r = parseRobots(`User-agent: *\nContent-Signal: search=yes, ai-train=no\nContent-Usage: train-ai=n`);
    expect(r.contentSignal).toEqual({ search: "yes", "ai-train": "no" });
    expect(r.contentUsage).toEqual(["train-ai=n"]);
  });
});

describe("isAllowed (RFC 9309)", () => {
  it("longest match wins, allow wins ties, empty Disallow allows", () => {
    expect(isAllowed([{ allow: false, path: "/" }, { allow: true, path: "/docs" }], "/docs/x")).toBe(true);
    expect(isAllowed([{ allow: true, path: "/a" }, { allow: false, path: "/a" }], "/a")).toBe(true);
    expect(isAllowed([{ allow: false, path: "" }], "/")).toBe(true);
    expect(isAllowed([], "/")).toBe(true);
  });

  it("supports * and $", () => {
    expect(isAllowed([{ allow: false, path: "/*.pdf$" }], "/a/b.pdf")).toBe(false);
    expect(isAllowed([{ allow: false, path: "/*.pdf$" }], "/a/b.pdf?x")).toBe(true);
  });
});

describe("classifyBot", () => {
  const robots = parseRobots(`User-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /\nAllow: /docs/\n\nUser-agent: PerplexityBot\nDisallow: /search\n\nUser-agent: *\nDisallow: /admin`);

  it("blocked when the Entry Page path is disallowed with no exceptions", () => {
    expect(classifyBot(robots, "GPTBot")).toBe("blocked");
  });
  it("partial when the root is blocked but deeper paths are allowed", () => {
    expect(classifyBot(robots, "ClaudeBot", "/")).toBe("partial");
  });
  it("judges a path-based Docs Surface at its own path", () => {
    expect(classifyBot(robots, "ClaudeBot", "/docs/")).toBe("allowed");
  });
  it("partial when a named bot has its own Disallow rules but the entry is open", () => {
    expect(classifyBot(robots, "PerplexityBot")).toBe("partial");
  });
  it("falls back to the * group for unnamed bots", () => {
    expect(classifyBot(robots, "CCBot")).toBe("allowed");
  });
  it("no robots.txt means everything is allowed", () => {
    expect(opennessSummary(classifyAll(parseRobots("")))).toBe("open");
  });
});

describe("Openness comparison", () => {
  it("flags mixed Openness when Surfaces disagree, never averages", () => {
    const home = classifyAll(parseRobots("User-agent: GPTBot\nDisallow: /"));
    const docs = classifyAll(parseRobots(""));
    expect(opennessDiffers(home, docs)).toBe(true);
    expect(opennessDiffers(docs, docs)).toBe(false);
    expect(opennessDiffers(home, null)).toBe(false);
    expect(opennessSummary(home)).toBe("partial");
  });
});
