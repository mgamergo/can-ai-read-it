import { describe, expect, it } from "vitest";
import { classifyPreflight, failedScan, unreadable } from "../convex/lib/rejections";

describe("rejection reasons", () => {
  it("groups the preflight reasons the Snapshot recorded", () => {
    expect(classifyPreflight("unreachable (TimeoutError: The operation was aborted due to timeout)")).toEqual({ group: "turned-away", what: "No answer within 20 seconds" });
    expect(classifyPreflight("unreachable (UND_ERR_CONNECT_TIMEOUT)")?.group).toBe("turned-away");
    expect(classifyPreflight("unreachable (ECONNRESET)")).toEqual({ group: "turned-away", what: "Dropped the connection" });
    expect(classifyPreflight("no homepage (HTTP 402)")).toEqual({ group: "turned-away", what: "Answered with an error (HTTP 402)" });
    expect(classifyPreflight("unreachable (ENOTFOUND)")?.group).toBe("no-site");
    expect(classifyPreflight("unreachable (EBUSY)")?.group).toBe("no-site");
    expect(classifyPreflight("no HTML homepage (no content-type)")).toEqual({ group: "no-site", what: "No web page at the address" });
  });

  it("leaves out exclusions that are policy, not a failure to score", () => {
    expect(classifyPreflight("adult (rating meta)")).toBeNull();
    expect(classifyPreflight("regional duplicate of google")).toBeNull();
    expect(classifyPreflight("removal request")).toBeNull();
  });

  it("names the Site a redirect leads to", () => {
    expect(classifyPreflight("alias of x.com")).toEqual({ group: "same-site", what: "Redirects to x.com", sameAs: "x.com" });
    expect(classifyPreflight("duplicate of google.com")).toEqual({ group: "same-site", what: "Same site as google.com", sameAs: "google.com" });
  });

  it("explains scans that ended without a score", () => {
    expect(unreadable("unsupported")).toEqual({ group: "unreadable", what: "Our page reader isn't allowed to open it" });
    expect(failedScan("unreachable (ECONNRESET)").group).toBe("turned-away");
    expect(failedScan("Stopped before scoring: budget")).toEqual({ group: "failed", what: "The scan failed: Stopped before scoring: budget" });
  });
});
