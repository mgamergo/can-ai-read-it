import { describe, expect, it } from "vitest";
import { normalizeDomainInput, registrable } from "../convex/lib/domains";
import { exclusionReason } from "../convex/lib/exclusions";
import { filterCandidates, parseTrancoCsv, strata } from "../convex/lib/snapshotList";

describe("domains", () => {
  it("finds the registrable domain", () => {
    expect(registrable("www.shop.example.com")).toBe("example.com");
    expect(registrable("news.bbc.co.uk")).toBe("bbc.co.uk");
    expect(registrable("acme.mintlify.app")).toBe("acme.mintlify.app");
    expect(registrable("storybook.js.org")).toBe("storybook.js.org");
  });
  it("leaves a host that is itself a suffix alone", () => {
    expect(registrable("readthedocs.io")).toBe("readthedocs.io");
    expect(registrable("pages.dev")).toBe("pages.dev");
    expect(registrable("gov.uk")).toBe("gov.uk");
  });
  it("normalizes what a visitor types", () => {
    expect(normalizeDomainInput("https://www.Stripe.com/docs?x=1")).toBe("stripe.com");
    expect(normalizeDomainInput("docs.python.org")).toBe("python.org");
    expect(normalizeDomainInput("localhost")).toBeNull();
    expect(normalizeDomainInput("192.168.0.1")).toBeNull();
    expect(normalizeDomainInput("not a domain")).toBeNull();
  });
});

describe("exclusions and the Tranco list", () => {
  it("excludes infra, ad-tech and adult domains", () => {
    expect(exclusionReason("googleapis.com")).toBe("infra");
    expect(exclusionReason("doubleclick.net")).toBe("ad-tech/tracking");
    expect(exclusionReason("pornhub.com")).toBe("adult");
    expect(exclusionReason("some-cdn.net")).toBe("infra");
    expect(exclusionReason("stripe.com")).toBeNull();
    expect(exclusionReason("stripe.com", new Map([["stripe.com", "owner request"]]))).toBe("owner request");
  });
  it("filters in rank order and drops regional duplicates", () => {
    const list = parseTrancoCsv("1,google.com\n2,googleapis.com\n3,google.de\n4,www.example.org\n5,example.org\n");
    const { candidates, excluded } = filterCandidates(list);
    expect(candidates.map((c) => c.domain)).toEqual(["google.com", "example.org"]);
    expect(excluded.map((e) => e.reason)).toEqual(["infra", "regional duplicate of google", "duplicate of example.org"]);
  });
  it("splits the pilot pool into equal strata", () => {
    const cands = Array.from({ length: 100 }, (_, i) => ({ domain: `d${i}.com`, rank: i + 1 }));
    const s = strata(cands, 10);
    expect(s).toHaveLength(10);
    expect(s.every((x) => x.length === 10)).toBe(true);
  });
});
