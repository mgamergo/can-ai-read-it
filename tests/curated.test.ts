import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../convex/lib/constants";
import { CURATED, curatedCandidates } from "../convex/lib/curated";
import { CURATED_LIST } from "../convex/lib/curatedList";

describe("curated Site list", () => {
  it("has the 1,000 Top 1k and 200 Notable rows of the CSV", () => {
    expect(CURATED_LIST).toHaveLength(1200);
    expect(CURATED_LIST.filter((r) => r.group === "top")).toHaveLength(1000);
    expect(CURATED_LIST.filter((r) => r.group === "notable")).toHaveLength(200);
  });

  it("uses only industries on the fixed list", () => {
    const known = new Set<string>(INDUSTRIES);
    expect(CURATED_LIST.filter((r) => !known.has(r.industry))).toEqual([]);
  });

  it("keeps the traffic rank for Top 1k rows only", () => {
    expect(CURATED.get("google.com")).toMatchObject({ group: "top", rank: 1, industry: "Consumer Tech & Hardware" });
    expect(CURATED_LIST.filter((r) => r.group === "notable" && r.rank !== undefined)).toEqual([]);
  });

  it("keeps rows the Tranco filters would drop", () => {
    const { candidates } = curatedCandidates();
    const domains = new Set(candidates.map((c) => c.domain));
    // ad-tech pattern, infra pattern, brand duplicate of x.com, hosting suffix
    for (const d of ["sentry.io", "launchdarkly.com", "x.ai", "go.com", "readthedocs.io"]) expect(domains.has(d)).toBe(true);
    expect(candidates).toHaveLength(1200);
  });

  it("still honours removal requests", () => {
    const { candidates, excluded } = curatedCandidates(new Map([["google.com", "removal request"]]));
    expect(candidates.some((c) => c.domain === "google.com")).toBe(false);
    expect(excluded).toContainEqual({ domain: "google.com", rank: 1, reason: "removal request" });
  });
});
