// The curated Site list (ADR 0003), ready to use. Pure.
//
// Unlike the Tranco list, the curated list was picked by hand, so none of the Tranco filters apply
// (infra and ad-tech patterns, brand deduplication): a company on the list is scanned even when its
// domain looks like an endpoint. Only three things still remove a row: a domain that doesn't parse,
// an exact repeat after normalising, and the owner's removal list. The free homepage preflight then
// drops domains with no readable homepage and folds redirects (cursor.sh -> cursor.com) as usual.
import { CURATED_LIST, type CuratedRow } from "./curatedList";
import { normalizeDomainInput } from "./domains";
import type { Candidate } from "./snapshotList";

export type CuratedSite = CuratedRow & { order: number };

/** Every usable row, keyed by its normalised registrable domain. */
export const CURATED: ReadonlyMap<string, CuratedSite> = (() => {
  const m = new Map<string, CuratedSite>();
  CURATED_LIST.forEach((r, i) => {
    const domain = normalizeDomainInput(r.domain);
    if (domain && !m.has(domain)) m.set(domain, { ...r, domain, order: i + 1 });
  });
  return m;
})();

/** Snapshot candidates in list order. `rank` is the row's position in the list (1-based). */
export function curatedCandidates(blocked?: ReadonlyMap<string, string>): {
  candidates: Candidate[];
  excluded: { domain: string; rank: number; reason: string }[];
} {
  const candidates: Candidate[] = [];
  const excluded: { domain: string; rank: number; reason: string }[] = [];
  const seen = new Set<string>();
  CURATED_LIST.forEach((r, i) => {
    const rank = i + 1;
    const domain = normalizeDomainInput(r.domain);
    if (!domain) return void excluded.push({ domain: r.domain, rank, reason: "not a domain" });
    if (seen.has(domain)) return void excluded.push({ domain: r.domain, rank, reason: `repeat of ${domain}` });
    seen.add(domain);
    const removal = blocked?.get(domain);
    if (removal) return void excluded.push({ domain, rank, reason: removal });
    candidates.push({ domain, rank });
  });
  return { candidates, excluded };
}
