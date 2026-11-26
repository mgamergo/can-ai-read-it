"use client";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import Link from "next/link";
import type { api } from "@/convex/_generated/api";

// The hero: a reading-test chart. The headline is the top lines; below it, the best-scoring Sites
// on the leaderboard get smaller line by line, the way an eye chart does.
const ROW_SIZES = [30, 22, 16, 12.5];

export function EyeChart({ board }: { board: Preloaded<typeof api.leaderboard.sites> }) {
  const { rows } = usePreloadedQuery(board);
  const lines: (typeof rows)[] = [];
  let i = 0;
  for (let n = 1; n <= ROW_SIZES.length && i < rows.length; n++) {
    lines.push(rows.slice(i, i + n));
    i += n;
  }
  return (
    <div className="chart-card">
      <h1 className="eye" aria-label="Can AI read it?">
        <span className="l1" aria-hidden="true">
          Can
        </span>
        <span className="l2" aria-hidden="true">
          AI read
        </span>
        <span className="l3" aria-hidden="true">
          it?
        </span>
      </h1>
      {lines.length > 0 && (
        <div className="eye-rows" aria-label="Top of the leaderboard">
          {lines.map((line, li) => (
            <div className="row" key={li} style={{ fontSize: ROW_SIZES[li] }}>
              {line.map((r) => (
                <Link key={r.domain} href={`/site/${r.domain}`} title={`${r.domain}: ${Math.round(r.siteScore)}`}>
                  {r.domain}
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}
      <p className="eye-foot">If you can read this line, so can an agent. Most sites aren&rsquo;t this easy.</p>
    </div>
  );
}
