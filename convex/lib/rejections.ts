// Why a Site on the Snapshot's list isn't on the leaderboard, in words a visitor can read. Pure.
//
// The raw reasons come from three places: the free homepage preflight ("unreachable (ETIMEDOUT)",
// "no homepage (HTTP 402)", "alias of x.com"), a scan that failed, and a scan whose page our reader
// (Firecrawl) refused to render. Removal requests never reach this module: they aren't public.

export const REJECTION_GROUPS = ["turned-away", "unreadable", "no-site", "same-site", "failed"] as const;
export type RejectionGroup = (typeof REJECTION_GROUPS)[number];

export type Rejection = { group: RejectionGroup; what: string; sameAs?: string };

const TIMEOUT = /TimeoutError|ETIMEDOUT|UND_ERR_CONNECT_TIMEOUT|UND_ERR_HEADERS_TIMEOUT|aborted due to timeout/;
const NO_ADDRESS = /ENOTFOUND|EAI_AGAIN|EBUSY|ENODATA/;

/**
 * Turns a preflight reason into a group and a short sentence, or null for a reason this table
 * doesn't cover: policy exclusions (adult, infra filters, removal requests) aren't "couldn't be scored".
 */
export function classifyPreflight(reason: string): Rejection | null {
  const alias = /^(?:alias|duplicate|repeat) of (\S+)/.exec(reason);
  if (alias) return { group: "same-site", what: reason.startsWith("alias") ? `Redirects to ${alias[1]}` : `Same site as ${alias[1]}`, sameAs: alias[1] };
  const http = /HTTP (\d{3})/.exec(reason);
  if (http) return { group: "turned-away", what: `Answered with an error (HTTP ${http[1]})` };
  if (TIMEOUT.test(reason)) return { group: "turned-away", what: "No answer within 20 seconds" };
  if (/ECONNRESET|socket hang up|UND_ERR_SOCKET/.test(reason)) return { group: "turned-away", what: "Dropped the connection" };
  if (/ECONNREFUSED/.test(reason)) return { group: "turned-away", what: "Refused the connection" };
  if (NO_ADDRESS.test(reason)) return { group: "no-site", what: "The address doesn't lead to a server" };
  if (/no HTML homepage/.test(reason)) return { group: "no-site", what: "No web page at the address" };
  if (reason === "not a domain") return { group: "no-site", what: "Not a valid domain" };
  if (/^unreachable/.test(reason)) return { group: "turned-away", what: "Couldn't connect" };
  return null;
}

/** A scan that finished without a score because our reader couldn't render the homepage. */
export const unreadable = (renderStatus: string | null | undefined): Rejection => ({
  group: "unreadable",
  what: renderStatus === "unsupported" ? "Our page reader isn't allowed to open it" : "Our page reader couldn't render it",
});

/** A scan that failed after its retries. */
export function failedScan(error: string | null | undefined): Rejection {
  // A homepage that failed the scan's own fetch is the same story as a preflight failure.
  const asPreflight = error && /^(unreachable|no homepage|no HTML homepage)/.test(error) ? classifyPreflight(error) : null;
  if (asPreflight) return asPreflight;
  return { group: "failed", what: error ? `The scan failed: ${error}` : "The scan failed" };
}
