"use node";
// Builds a Snapshot's Site list step by step (each step is a short action that schedules the next):
// take the curated list (or download the Tranco list once and apply its static filters), then
// preflight candidates with a free plain GET of the homepage and accept them until the limit is
// reached. No credits are spent here.
import { v } from "convex/values";
import { fetchHomepage, judgeHomepage } from "../scanner/checks";
import { analyzeHtml } from "../scanner/html";
import { pool } from "../scanner/http";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { USER_AGENT } from "./lib/constants";
import { curatedCandidates } from "./lib/curated";
import { registrable } from "./lib/domains";
import { type Candidate, filterCandidates, parseTrancoCsv, strata } from "./lib/snapshotList";

const TRANCO_DEPTH = 10_000;
const PILOT_STRATA_PER_STEP = 10;

async function preflight(c: Candidate, aliasTargets: Set<string>) {
  const h = await fetchHomepage(c.domain);
  const verdict = judgeHomepage(h);
  if (!verdict.ok) return { domain: c.domain, rank: c.rank || undefined, ok: false, reason: verdict.reason };
  const finalReg = registrable(new URL(verdict.finalUrl).hostname);
  if (!verdict.challenge && h.body) {
    const rating = (analyzeHtml(h.body.toString("utf8")).meta.rating ?? "").toLowerCase();
    if (/rta-5042|adult|mature|restricted/.test(rating)) return { domain: c.domain, rank: c.rank || undefined, ok: false, reason: "adult (rating meta)" };
  }
  return { domain: c.domain, rank: c.rank || undefined, ok: true, finalReg, aliasOfCandidate: finalReg !== c.domain && aliasTargets.has(finalReg) };
}

export const step = internalAction({
  args: { snapshotId: v.id("snapshots") },
  handler: async (ctx, { snapshotId }) => {
    const got = await ctx.runQuery(internal.snapshot.get, { snapshotId });
    if (!got || got.snap.status !== "building") return;
    const { snap } = got;

    let list: Candidate[];
    let excluded: { domain: string; rank: number; reason: string }[] = [];
    if (snap.explicitDomains) {
      list = snap.explicitDomains.map((domain) => ({ domain, rank: 0 }));
    } else if (snap.source === "curated") {
      // The hand-picked list: no Tranco filters, only the owner's removal list (ADR 0003).
      const c = curatedCandidates(new Map(got.blocked));
      list = c.candidates;
      if (snap.cursor === 0) excluded = c.excluded;
    } else {
      let csv: string;
      if (snap.trancoFileId) {
        csv = await (await ctx.storage.get(snap.trancoFileId))!.text();
      } else {
        const meta = (await (await fetch("https://tranco-list.eu/api/lists/date/latest", { headers: { "User-Agent": USER_AGENT } })).json()) as { list_id: string };
        const r = await fetch(`https://tranco-list.eu/download/${meta.list_id}/${TRANCO_DEPTH}`, { headers: { "User-Agent": USER_AGENT } });
        if (!r.ok) throw new Error(`Tranco download failed: HTTP ${r.status}`);
        csv = await r.text();
        const fileId = await ctx.storage.store(new Blob([csv], { type: "text/csv" }));
        await ctx.runMutation(internal.snapshot.setTranco, { snapshotId, trancoListId: meta.list_id, trancoFileId: fileId });
        console.log(`Tranco list ${meta.list_id} (top ${TRANCO_DEPTH}) saved`);
      }
      const f = filterCandidates(parseTrancoCsv(csv), new Map(got.blocked));
      list = f.candidates;
      if (snap.cursor === 0) excluded = f.excluded.filter((e) => e.rank <= 1500);
    }
    const aliasTargets = new Set(list.map((c) => c.domain));

    let results: Awaited<ReturnType<typeof preflight>>[] = [];
    let cursor: number;
    let exhausted: boolean;
    if (snap.kind === "pilot") {
      // One Site per stratum of the filtered top 1,000: the first candidate in the stratum that passes.
      const groups = strata(list, snap.limit, snap.source === "curated" ? list.length : 1000);
      const batch = groups.slice(snap.cursor, snap.cursor + PILOT_STRATA_PER_STEP);
      const perStratum = await pool(batch, 10, async (g) => {
        const tried: Awaited<ReturnType<typeof preflight>>[] = [];
        for (const c of g) {
          const r = await preflight(c, aliasTargets);
          tried.push(r);
          if (r.ok) break;
        }
        return tried;
      });
      results = perStratum.flat();
      cursor = snap.cursor + batch.length;
      exhausted = cursor >= groups.length;
    } else {
      const need = snap.limit - snap.accepted;
      const batch = list.slice(snap.cursor, snap.cursor + Math.min(64, need + 16));
      results = await pool(batch, 16, (c) => preflight(c, aliasTargets));
      cursor = snap.cursor + batch.length;
      exhausted = cursor >= list.length;
    }

    const res = await ctx.runMutation(internal.snapshot.accept, { snapshotId, results, cursor, excluded });
    if (res.full || exhausted) {
      await ctx.runMutation(internal.snapshot.finishBuild, { snapshotId });
      console.log(`List complete: ${res.accepted} Sites queued`);
    } else {
      await ctx.scheduler.runAfter(0, internal.snapshotBuild.step, { snapshotId });
    }
  },
});
