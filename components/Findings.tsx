"use client";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import Link from "next/link";
import type { api } from "@/convex/_generated/api";

type StatsQ = typeof api.leaderboard.stats;

const fmtPct = (n: number) => `${Math.round(n)}%`;

/** The three numbers the launch story is built on. */
export function Facts({ stats }: { stats: Preloaded<StatsQ> }) {
  const s = usePreloadedQuery(stats);
  if (!s.n) return null;
  const who = s.population === "snapshot" ? `the top ${s.n.toLocaleString()} sites` : `the ${s.n.toLocaleString()} sites checked so far`;
  return (
    <section className="wrap facts" aria-label="Headline findings">
      <div className="fact">
        <span className="num">{fmtPct(s.headline.needsJsPct)}</span>
        <p>of {who} show less than half their homepage text without JavaScript.</p>
      </div>
      <div className="fact">
        <span className="num">{fmtPct(s.headline.blocksAnyAiBotPct)}</span>
        <p>block at least one AI crawler in robots.txt. That&rsquo;s Openness, and it never changes a score.</p>
      </div>
      <div className="fact">
        <span className="num">{fmtPct(s.headline.llmsTxtPct)}</span>
        <p>publish a valid llms.txt on their homepage or docs.</p>
      </div>
    </section>
  );
}

type Bar = { label: string; solid: number; hatch?: number; value: string; tip: string };

function HBars({ bars, max = 100 }: { bars: Bar[]; max?: number }) {
  return (
    <div className="hbars">
      {bars.map((b) => (
        <div className="hbar" key={b.label} tabIndex={0}>
          <span className="lab" title={b.label}>
            {b.label}
          </span>
          <span className="track">
            {b.solid > 0 && <span className="seg" style={{ width: `${(b.solid / max) * 100}%` }} />}
            {!!b.hatch && b.hatch > 0 && <span className="seg hatch" style={{ width: `${(b.hatch / max) * 100}%` }} />}
          </span>
          <span className="val">{b.value}</span>
          <span className="tip" role="tooltip">
            {b.tip}
          </span>
        </div>
      ))}
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="table-view">
      <summary>Show as a table</summary>
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function Charts({ stats }: { stats: Preloaded<StatsQ> }) {
  const s = usePreloadedQuery(stats);
  if (!s.n) return null;
  const topBots = [...s.bots].sort((a, b) => b.blockedPct + b.partialPct - (a.blockedPct + a.partialPct));
  const jsMax = Math.max(1, ...s.js.map((b) => b.pct));
  const indMax = 100;
  return (
    <section id="findings" className="wrap" aria-labelledby="f-title" style={{ marginTop: 80 }}>
      <div className="sec-head">
        <div>
          <h2 id="f-title">What we found</h2>
          <p className="muted">
            {s.population === "snapshot" ? `Across ${s.snapshotName ?? "the Snapshot"}: ${s.n.toLocaleString()} Sites, hidden ones included.` : `Across all ${s.n.toLocaleString()} Sites checked so far.`}
          </p>
        </div>
      </div>
      <div className="charts">
        <article className="chart">
          <h3>Who gets turned away</h3>
          <p className="sub">Share of homepages whose robots.txt blocks each AI bot.</p>
          <HBars
            bars={topBots.map((b) => ({
              label: b.token,
              solid: b.blockedPct,
              hatch: b.partialPct,
              value: fmtPct(b.blockedPct + b.partialPct),
              tip: `${b.operator}: ${fmtPct(b.blockedPct)} blocked, ${fmtPct(b.partialPct)} partly`,
            }))}
          />
          <div className="legend">
            <span>
              <i />
              Blocked
            </span>
            <span>
              <i className="hatch" />
              Partly blocked
            </span>
          </div>
          <Table head={["Bot", "Operator", "Blocked", "Partly"]} rows={topBots.map((b) => [b.token, b.operator, fmtPct(b.blockedPct), fmtPct(b.partialPct)])} />
        </article>

        <article className="chart">
          <h3>llms.txt: docs lead, homepages lag</h3>
          <p className="sub">Share of each Surface with an llms.txt file.</p>
          <HBars
            bars={[
              { label: "Homepages", solid: s.llms.homepages.valid, hatch: s.llms.homepages.invalid, value: fmtPct(s.llms.homepages.valid + s.llms.homepages.invalid), tip: `${s.llms.homepages.n} homepages` },
              { label: "Docs", solid: s.llms.docs.valid, hatch: s.llms.docs.invalid, value: fmtPct(s.llms.docs.valid + s.llms.docs.invalid), tip: `${s.llms.docs.n} docs Surfaces` },
            ]}
          />
          <div className="legend">
            <span>
              <i />
              Valid llms.txt
            </span>
            <span>
              <i className="hatch" />
              Present but not valid
            </span>
          </div>
        </article>

        <article className="chart">
          <h3>How much text needs JavaScript</h3>
          <p className="sub">Homepages by the share of their text that is there without JavaScript.</p>
          <div className="cols" role="img" aria-label={s.js.map((b) => `${Math.round(b.from * 100)} to ${Math.round(b.to * 100)}%: ${fmtPct(b.pct)}`).join(", ")}>
            {s.js.map((b) => (
              <div className="col" key={b.from} title={`${b.count} homepages`}>
                <span className="cap">{fmtPct(b.pct)}</span>
                <b style={{ height: `${(b.pct / jsMax) * 82}%` }} />
              </div>
            ))}
          </div>
          <div className="col-labels" aria-hidden="true">
            {s.js.map((b) => (
              <span key={b.from}>{b.to >= 1 ? `${Math.round(b.from * 100)}%+` : `<${Math.round(b.to * 100)}%`}</span>
            ))}
          </div>
          <p className="sub" style={{ marginTop: 8 }}>
            Left: almost nothing without JavaScript. Right: fully readable as plain HTML.
          </p>
        </article>

        <article className="chart">
          <h3>Score by industry</h3>
          <p className="sub">Average Site score.</p>
          <HBars bars={s.byIndustry.map((b) => ({ label: b.industry, solid: b.avg ?? 0, value: String(Math.round(b.avg ?? 0)), tip: `${b.count} Sites` }))} max={indMax} />
          <Table head={["Industry", "Sites", "Average score"]} rows={s.byIndustry.map((b) => [b.industry, b.count, b.avg ?? "–"])} />
        </article>

        <article className="chart">
          <h3>Which docs platforms read best</h3>
          <p className="sub">Average Docs score by platform, across every Site with docs.</p>
          {s.platforms.length ? (
            <HBars bars={s.platforms.map((p) => ({ label: p.platform, solid: p.avg, value: String(Math.round(p.avg)), tip: `${p.count} docs Surfaces` }))} />
          ) : (
            <p className="sub">No docs scored yet.</p>
          )}
        </article>

        <article className="chart">
          <h3>Mixed signals</h3>
          <p className="sub">Sites whose homepage and docs give AI bots different answers.</p>
          <p className="num" style={{ fontSize: 72, lineHeight: 1, marginTop: 14 }}>
            {s.mixed.count}
          </p>
          <p className="muted">
            of {s.mixed.ofWithDocs} Sites with docs ({fmtPct(s.mixed.pct)}). Openness is never averaged, so these get a Mixed badge instead.
          </p>
          {s.mixed.examples.length > 0 && (
            <p style={{ marginTop: 10 }}>
              {s.mixed.examples.map((d, i) => (
                <span key={d}>
                  {i > 0 && ", "}
                  <Link href={`/site/${d}`}>{d}</Link>
                </span>
              ))}
            </p>
          )}
        </article>
      </div>
    </section>
  );
}
