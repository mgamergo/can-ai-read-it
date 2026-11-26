import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";

export async function loadDataset() {
  return await fetchQuery(api.leaderboard.dataset, {});
}

const esc = (v: unknown) => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(d: Awaited<ReturnType<typeof loadDataset>>): string {
  const base = [
    "domain", "trancoRank", "label", "industry", "checkedAt", "scoringVersion", "siteScore", "homeScore",
    "homeDiscoverability", "homeRenderability", "homeStructure", "homeSignal", "docsScore", "docsUrl", "docsHosted",
    "docsPlatform", "homeNoJsRatio", "homeLlmsTxt", "docsLlmsTxt", "homeOpenness", "docsOpenness", "opennessMixed", "contentSignal",
  ] as const;
  const head = [...base, ...d.bots.map((b) => `home_${b}`), ...d.bots.map((b) => `docs_${b}`)];
  const lines = [head.join(",")];
  for (const r of d.rows) {
    lines.push(
      [
        ...base.map((k) => esc(r[k])),
        ...d.bots.map((b) => esc(r.homeBots ? (r.homeBots[b] ?? "allowed") : "")),
        ...d.bots.map((b) => esc(r.docsBots ? (r.docsBots[b] ?? "allowed") : "")),
      ].join(","),
    );
  }
  return lines.join("\n") + "\n";
}
