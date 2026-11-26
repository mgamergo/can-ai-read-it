"use client";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { api } from "@/convex/_generated/api";
import { LABEL_TEXT, OPENNESS_TEXT, band, fmtScore, hostOf } from "@/lib/format";

type Row = FunctionReturnType<typeof api.leaderboard.sites>["rows"][number];
type Tab = "sites" | "home" | "docs";
type Parts = NonNullable<Row["homeParts"]>;

const PAGE = 50;

export function PartBars({ parts }: { parts: Parts | null }) {
  if (!parts) return <span className="bars" />;
  const list: [string, number][] = [
    ["Discoverability", parts.discoverability],
    ["Renderability", parts.renderability],
    ["Structure", parts.structure],
    ["Signal-to-noise", parts.signal],
  ];
  return (
    <span className="bars" aria-label={list.map(([n, v]) => `${n} ${Math.round(v)} of 25`).join(", ")}>
      {list.map(([n, v]) => (
        <i key={n} title={`${n}: ${Math.round(v)}/25`}>
          <b style={{ width: `${(v / 25) * 100}%`, background: band((v / 25) * 100).color }} />
        </i>
      ))}
    </span>
  );
}

export function ScoreNum({ score, className = "score-big" }: { score: number | null; className?: string }) {
  return (
    <span className={className} style={{ color: score === null ? "var(--ink-3)" : band(score).color }}>
      {fmtScore(score)}
    </span>
  );
}

export function Leaderboard({ board }: { board: Preloaded<typeof api.leaderboard.sites> }) {
  const { rows, totals } = usePreloadedQuery(board);
  const [tab, setTab] = useState<Tab>("sites");
  const [industry, setIndustry] = useState("");
  const [label, setLabel] = useState("");
  const [openness, setOpenness] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  const industries = useMemo(() => [...new Set(rows.map((r) => r.industry).filter((x): x is string => !!x))].sort(), [rows]);

  const list = useMemo(() => {
    const filtered = rows.filter((r) => {
      if (tab === "docs" && r.docsScore === null) return false;
      if (industry && r.industry !== industry) return false;
      if (label && r.label !== label) return false;
      if (openness === "mixed" && !r.opennessMixed) return false;
      if (openness && openness !== "mixed") {
        const o = tab === "docs" ? r.docsOpenness : r.homeOpenness;
        if (o !== openness) return false;
      }
      if (q && !r.domain.includes(q.trim().toLowerCase())) return false;
      return true;
    });
    const rankOf = (r: Row) => (tab === "sites" ? r.rank : tab === "home" ? r.homeRank : (r.docsRank ?? 1e9));
    return filtered.sort((a, b) => rankOf(a) - rankOf(b) || a.domain.localeCompare(b.domain));
  }, [rows, tab, industry, label, openness, q]);

  const scoreOf = (r: Row) => (tab === "sites" ? r.siteScore : tab === "home" ? r.homeScore : r.docsScore);
  const rankOf = (r: Row) => (tab === "sites" ? r.rank : tab === "home" ? r.homeRank : r.docsRank);
  const partsOf = (r: Row) => (tab === "docs" ? r.docsParts : r.homeParts);
  const anyHosted = list.some((r) => r.docsHosted && r.docsScore !== null);

  return (
    <section id="leaderboard" className="wrap" aria-labelledby="lb-title">
      <div className="sec-head">
        <div>
          <h2 id="lb-title">{tab === "sites" ? "Site Leaderboard" : tab === "home" ? "Homepages" : "Docs"}</h2>
          <p className="muted">
            {tab === "sites"
              ? `${totals.sites.toLocaleString()} Sites, ranked by AI-Ready Score. Open a row to see its Surfaces.`
              : tab === "home"
                ? "Every Site's homepage, scored on its own."
                : `${totals.docs.toLocaleString()} developer docs, scored on their landing page.`}
          </p>
        </div>
        <div className="tabs" role="tablist" aria-label="Leaderboard">
          {(
            [
              ["sites", "Sites"],
              ["home", "Homepages"],
              ["docs", "Docs"],
            ] as const
          ).map(([k, t]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => (setTab(k), setShown(PAGE), setOpen(null))}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="filters">
        <label className="sr-only" htmlFor="f-q">
          Find a site
        </label>
        <input id="f-q" placeholder="Find a site" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="sr-only" htmlFor="f-ind">
          Industry
        </label>
        <select id="f-ind" value={industry} onChange={(e) => setIndustry(e.target.value)}>
          <option value="">All industries</option>
          {industries.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="f-label">
          Label
        </label>
        <select id="f-label" value={label} onChange={(e) => setLabel(e.target.value)}>
          <option value="">Top 1k, Featured and Community</option>
          <option value="top1k">Top 1k</option>
          <option value="featured">Featured</option>
          <option value="community">Community</option>
        </select>
        <label className="sr-only" htmlFor="f-open">
          Openness
        </label>
        <select id="f-open" value={openness} onChange={(e) => setOpenness(e.target.value)}>
          <option value="">Any Openness</option>
          <option value="open">Open to AI bots</option>
          <option value="partial">Partly open</option>
          <option value="closed">Closed to AI bots</option>
          <option value="mixed">Mixed (Surfaces disagree)</option>
        </select>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          {rows.length === 0 ? "The first Snapshot hasn't run yet. Check your own site above in the meantime." : "No Sites match these filters. Clear one to see more."}
        </div>
      ) : (
        <ol className="board">
          {list.slice(0, shown).map((r) => {
            const expanded = open === r.domain;
            const s = scoreOf(r);
            return (
              <li key={r.domain}>
                <button className="rowbtn" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : r.domain)}>
                  <span className="rank">{rankOf(r) ?? "–"}</span>
                  <span className="who">
                    <span className="domain">
                      {r.domain}
                      {tab !== "home" && r.docsHosted && r.docsScore !== null ? <sup title="Hosted Docs">*</sup> : null}
                    </span>
                    <span className="meta">
                      <span className={`pill ${r.label}`}>{LABEL_TEXT[r.label]}</span>
                      {r.opennessMixed && <span className="pill mixed">Mixed Openness</span>}
                      {r.industry && <span>{r.industry}</span>}
                    </span>
                  </span>
                  <PartBars parts={partsOf(r)} />
                  <ScoreNum score={s} />
                  <svg className="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {expanded && (
                  <div className="drawer">
                    <div className="surf-grid">
                      <div className="surf">
                        <div className="line1">
                          <b>Homepage</b>
                          <ScoreNum score={r.homeScore} className="num" />
                        </div>
                        <span className="muted">{hostOf(r.homeUrl)}</span>
                        <span>#{r.homeRank} on the Homepages leaderboard</span>
                        <span className="muted">{OPENNESS_TEXT[r.homeOpenness]}</span>
                      </div>
                      {r.docsScore !== null ? (
                        <div className="surf">
                          <div className="line1">
                            <b>
                              Docs{r.docsHosted ? "*" : ""}
                              {r.docsPlatform ? <span className="muted"> on {r.docsPlatform}</span> : null}
                            </b>
                            <ScoreNum score={r.docsScore} className="num" />
                          </div>
                          <span className="muted">{hostOf(r.docsUrl)}</span>
                          <span>#{r.docsRank} on the Docs leaderboard</span>
                          {r.docsOpenness && <span className="muted">{OPENNESS_TEXT[r.docsOpenness]}</span>}
                        </div>
                      ) : (
                        <div className="surf">
                          <b>No Docs Surface found</b>
                          <span className="muted">The Site score is its Homepage score.</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <Link className="btn ghost" href={`/site/${r.domain}`}>
                        Full breakdown for {r.domain}
                      </Link>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {list.length > shown && (
        <div className="more">
          <button className="btn ghost" onClick={() => setShown(shown + PAGE)}>
            Show {Math.min(PAGE, list.length - shown)} more
          </button>
        </div>
      )}
      {anyHosted && tab !== "home" && (
        <p className="footnote">* Hosted Docs: the docs live on another domain (such as a docs platform), and are credited to the Site that links to them as its own.</p>
      )}
    </section>
  );
}
