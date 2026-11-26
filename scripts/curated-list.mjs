// Turns lists/companies-curated.csv into convex/lib/curatedList.ts, the Snapshot's Site list
// (ADR 0003). Convex can't read files from the repo at run time, so the list is bundled as code.
// Run after editing the CSV: node scripts/curated-list.mjs
//
// Columns used: domain, industry, source ("input" = Top 1k, "added" = Notable), original_rank
// (the traffic rank, blank for added rows). The file's own `rank` (its row order) and
// `company_name` are left out: order is kept as written, and names come from each homepage.
import { readFileSync, writeFileSync } from "node:fs";

const csv = readFileSync(new URL("../lists/companies-curated.csv", import.meta.url), "utf8");
const parseLine = (line) => {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && quoted && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
};
const [header, ...lines] = csv.trim().split(/\r?\n/);
const cols = parseLine(header);
const at = (name) => {
  const i = cols.indexOf(name);
  if (i < 0) throw new Error(`Column "${name}" is missing`);
  return i;
};
const [iDomain, iIndustry, iSource, iRank] = ["domain", "industry", "source", "original_rank"].map(at);

const rows = lines.map((line, n) => {
  const c = parseLine(line);
  const source = c[iSource].trim();
  if (source !== "input" && source !== "added") throw new Error(`Row ${n + 2}: unknown source "${source}"`);
  const row = { domain: c[iDomain].trim().toLowerCase(), industry: c[iIndustry].trim(), group: source === "input" ? "top" : "notable", rank: c[iRank].trim() };
  if (/[|`$\\]/.test(row.domain + row.industry)) throw new Error(`Row ${n + 2}: unsupported character`);
  return row;
});

// One row per line, "domain|industry|t or n|rank", parsed when the module loads. Plain text keeps
// TypeScript fast: 1,200 typed object literals are too much for its checker.
const body = rows.map((r) => [r.domain, r.industry, r.group === "top" ? "t" : "n", r.rank].join("|")).join("\n");
const out = `// Generated from lists/companies-curated.csv by scripts/curated-list.mjs. Don't edit by hand.
// group "top" = the Top 1k; "notable" = added by hand (Notable Sites). rank = traffic rank, when known.
export type CuratedRow = { domain: string; industry: string; group: "top" | "notable"; rank?: number };

const RAW = \`
${body}
\`;

export const CURATED_LIST: readonly CuratedRow[] = RAW.trim()
  .split("\\n")
  .map((line): CuratedRow => {
    const [domain, industry, g, rank] = line.split("|");
    return { domain, industry, group: g === "t" ? "top" : "notable", ...(rank ? { rank: Number(rank) } : {}) };
  });
`;
writeFileSync(new URL("../convex/lib/curatedList.ts", import.meta.url), out);
console.log(`convex/lib/curatedList.ts: ${rows.length} rows (${rows.filter((r) => r.group === "top").length} top, ${rows.filter((r) => r.group === "notable").length} notable)`);
