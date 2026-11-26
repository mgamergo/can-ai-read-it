// Turning the Tranco list into Snapshot candidates (ported from the earlier CLI). Pure.
import { brand, registrable } from "./domains";
import { exclusionReason } from "./exclusions";

export interface Candidate {
  domain: string;
  rank: number;
}

export function parseTrancoCsv(csv: string): Candidate[] {
  const out: Candidate[] = [];
  for (const line of csv.split(/\r?\n/)) {
    const [r, d] = line.split(",");
    const rank = Number(r);
    const domain = d?.trim().toLowerCase();
    if (domain && Number.isFinite(rank)) out.push({ domain, rank });
  }
  return out;
}

/**
 * Static filters, in rank order: the exclusion lists and patterns, non-registrable entries
 * (sub.example.com is folded into example.com), and regional duplicates of a brand already on
 * the list (google.de after google.com).
 */
export function filterCandidates(
  list: Candidate[],
  extra?: ReadonlyMap<string, string>,
): { candidates: Candidate[]; excluded: { domain: string; rank: number; reason: string }[] } {
  const seenBrands = new Set<string>();
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  const excluded: { domain: string; rank: number; reason: string }[] = [];
  for (const c of list) {
    const reg = registrable(c.domain);
    let reason: string | null = null;
    if (seen.has(reg)) reason = `duplicate of ${reg}`;
    else reason = exclusionReason(reg, extra);
    if (!reason && seenBrands.has(brand(reg))) reason = `regional duplicate of ${brand(reg)}`;
    if (reason) {
      excluded.push({ domain: c.domain, rank: c.rank, reason });
      continue;
    }
    seen.add(reg);
    seenBrands.add(brand(reg));
    candidates.push({ domain: reg, rank: c.rank });
  }
  return { candidates, excluded };
}

/** Pilot: split the first `poolSize` candidates into `n` equal strata, so the sample spans the ranking. */
export function strata(candidates: Candidate[], n: number, poolSize = 1000): Candidate[][] {
  const pool = candidates.slice(0, poolSize);
  const size = pool.length / n;
  return Array.from({ length: n }, (_, s) => pool.slice(Math.floor(s * size), Math.floor((s + 1) * size))).filter((x) => x.length);
}
