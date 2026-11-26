import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import type { api } from "@/convex/_generated/api";
import { LABEL_TEXT, OPENNESS_TEXT, band, fmtDate, fmtScore, hostOf } from "@/lib/format";

export type Bundle = NonNullable<FunctionReturnType<typeof api.sites.page>>;
type Surface = Bundle["surfaces"][number];
type Page = Bundle["pages"][number];

const RENDER_TEXT: Record<string, string> = {
  ok: "Rendered fine",
  blocked: "Blocked our reader",
  error_page: "Returned an error page",
  failed: "Couldn't be loaded",
  unsupported: "Our reader doesn't support this site",
  skipped: "Not checked",
};

function Score({ score, className = "num" }: { score: number | null | undefined; className?: string }) {
  return (
    <span className={className} style={{ color: score === null || score === undefined ? "var(--ink-3)" : band(score).color }}>
      {fmtScore(score)}
    </span>
  );
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <li className={ok ? "ok" : "no"}>{children}</li>;
}

function BotGrid({ bots }: { bots: Surface["bots"] }) {
  // Blocked first: that's what a reader is looking for.
  const order = { blocked: 0, partial: 1, allowed: 2 } as const;
  const sorted = [...bots].sort((a, b) => order[a.verdict ?? "allowed"] - order[b.verdict ?? "allowed"]);
  return (
    <div className="bots">
      {sorted.map((b) => (
        <div className="bot" key={b.token} title={`${b.operator}, ${b.kind} bot`}>
          <span>{b.token}</span>
          <span className={`v v-${b.verdict}`}>{b.verdict}</span>
        </div>
      ))}
    </div>
  );
}

function SurfacePanel({ s, entry }: { s: Surface; entry: Page | undefined }) {
  const p = s.score;
  const pct = entry?.noJsRatio;
  return (
    <section className="panel" aria-labelledby={`s-${s.kind}`}>
      <div className="surface-head">
        <div>
          <h2 id={`s-${s.kind}`}>
            {s.kind === "home" ? "Homepage" : "Docs"}
            {s.hosted ? "*" : ""}
          </h2>
          <p className="muted">
            <a href={s.entryUrl} rel="nofollow noopener" target="_blank">
              {hostOf(s.entryUrl)}
            </a>
            {s.platform ? `, built with ${s.platform}` : ""}
          </p>
          {entry?.renderStatus && entry.renderStatus !== "ok" && <p className="notice" style={{ marginTop: 10 }}>{RENDER_TEXT[entry.renderStatus]}</p>}
        </div>
        <Score score={p?.total} />
      </div>
      {p && entry && (
        <div className="parts">
          <div className="part">
            <Score score={(p.discoverability / 25) * 100} className="num" />
            <h4>Discoverability</h4>
            <ul>
              <Check ok={s.llmsTxt.status === "valid"}>llms.txt {s.llmsTxt.status === "invalid" ? "(not valid)" : ""}</Check>
              <Check ok={s.llmsFullTxt.status !== "missing"}>llms-full.txt</Check>
              <Check ok={s.sitemap.found}>Sitemap{s.sitemap.urls ? ` (${s.sitemap.urls.toLocaleString()} URLs)` : ""}</Check>
              <Check ok={!!entry.markdownNegotiated}>Markdown on request</Check>
            </ul>
          </div>
          <div className="part">
            <Score score={(p.renderability / 25) * 100} />
            <h4>Renderability</h4>
            <ul>
              <li>{pct === null || pct === undefined ? "Not measured" : `${Math.round(pct * 100)}% of the text is there without JavaScript`}</li>
              <li>
                {entry.rawWords ?? 0} words without JS, {entry.renderedWords ?? 0} rendered
              </li>
            </ul>
          </div>
          <div className="part">
            <Score score={(p.structure / 25) * 100} />
            <h4>Structure</h4>
            <ul>
              <Check ok={(entry.structure?.jsonldTypes.length ?? 0) > 0}>Schema.org {entry.structure?.jsonldTypes.slice(0, 2).join(", ")}</Check>
              <Check ok={entry.structure?.h1Count === 1}>One h1</Check>
              <Check ok={!!entry.structure?.description}>Meta description</Check>
              <Check ok={(entry.structure?.og ?? 0) === 3}>OpenGraph tags</Check>
              <Check ok={!!entry.structure?.lang}>Language set</Check>
            </ul>
          </div>
          <div className="part">
            <Score score={(p.signal / 25) * 100} />
            <h4>Signal-to-noise</h4>
            <ul>
              <li>{entry.markdownChars && entry.htmlBytes ? `${((entry.markdownChars / entry.htmlBytes) * 100).toFixed(1)}% of the page weight is content` : "Not measured"}</li>
            </ul>
          </div>
        </div>
      )}
      <h3 style={{ marginTop: 24, fontSize: 22 }}>
        Openness: <span className="muted">{OPENNESS_TEXT[s.openness]}</span>
      </h3>
      <p className="muted" style={{ fontSize: 15 }}>
        What {s.host}/robots.txt tells each AI bot{s.robots.contentSignal ? ", plus a Content-Signal directive" : ""}. Reported separately; it never changes the score.
      </p>
      {s.robots.unknown ? (
        <p className="notice" style={{ marginTop: 10 }}>
          We couldn&rsquo;t read this host&rsquo;s robots.txt (HTTP {s.robots.status ?? "error"}), so its rules are unknown.
        </p>
      ) : s.bots.every((b) => b.verdict === "allowed") ? (
        <details className="table-view">
          <summary>All {s.bots.length} AI bots we check are allowed. Show the list</summary>
          <BotGrid bots={s.bots} />
        </details>
      ) : (
        <BotGrid bots={s.bots} />
      )}
      {s.robots.contentSignal && (
        <p className="muted" style={{ marginTop: 10, fontSize: 15 }}>
          Content-Signal:{" "}
          {Object.entries(s.robots.contentSignal)
            .map(([k, v]) => `${k}=${v}`)
            .join(", ")}
        </p>
      )}
    </section>
  );
}

function DeepPages({ b }: { b: Bundle }) {
  const deep = b.pages.filter((p) => p.role === "deep" && p.status === "done");
  if (b.deep.status === "pending")
    return (
      <section className="panel">
        <h2>Page by page</h2>
        <p className="muted blink">Checking more pages…</p>
      </section>
    );
  if (!deep.length) {
    if (b.deep.status === "skipped")
      return (
        <section className="panel">
          <h2>Page by page</h2>
          <p className="muted">{b.deep.reason === "spa" ? "This looks like a single-page app whose routes all look alike, so we checked its Entry Pages only." : "We found no other pages worth checking."}</p>
        </section>
      );
    return null;
  }
  const all = [...b.pages.filter((p) => p.role === "entry" && p.status === "done"), ...deep];
  const needJs = all.filter((p) => p.needsJs).length;
  const blocked = all.filter((p) => p.renderStatus && p.renderStatus !== "ok").length;
  return (
    <section className="panel" aria-labelledby="deep">
      <h2 id="deep">Page by page</h2>
      <p className="callout">
        {needJs} of {all.length} pages need JavaScript to show their text{blocked ? `, and ${blocked} couldn't be read at all` : ""}.
      </p>
      <p className="muted" style={{ fontSize: 15 }}>
        These pages are shown for detail. Only the Entry Pages count toward the score. Checked {fmtDate(b.deep.checkedAt)}.
      </p>
      <div className="table-scroll">
        <table className="pages">
          <thead>
            <tr>
              <th>Page</th>
              <th>Surface</th>
              <th>Without JS</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {all.map((p) => (
              <tr key={p.id}>
                <td className="url">
                  <a href={p.url} rel="nofollow noopener" target="_blank" title={p.url}>
                    {hostOf(p.url)}
                  </a>
                  {p.role === "entry" && <span className="pill" style={{ marginLeft: 8 }}>Entry Page</span>}
                </td>
                <td>{p.surfaceKind === "home" ? "Home" : "Docs"}</td>
                <td>{p.renderStatus !== "ok" ? RENDER_TEXT[p.renderStatus ?? "failed"] : p.noJsRatio === null ? "–" : `${Math.round(p.noJsRatio * 100)}%`}</td>
                <td>
                  <Score score={p.score?.total} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ResultView({ b, privateResult = false }: { b: Bundle; privateResult?: boolean }) {
  const home = b.surfaces.find((s) => s.kind === "home");
  const docs = b.surfaces.find((s) => s.kind === "docs");
  const entry = (kind: "home" | "docs") => b.pages.find((p) => p.role === "entry" && p.surfaceKind === kind);
  const homeEntry = entry("home");
  const v = b.siteScore !== null ? band(b.siteScore) : null;
  return (
    <div className="wrap">
      <section className="result-hero">
        <div>
          <p className="muted" style={{ fontWeight: 700 }}>
            {b.site?.label ? `${LABEL_TEXT[b.site.label]} Site` : privateResult ? "Private Lookup" : "Lookup"}
            {b.site?.industry ? `, ${b.site.industry}` : ""}
          </p>
          <h1>{b.domain}</h1>
          {b.siteScore !== null && v ? (
            <>
              <div className="big-score">
                <Score score={b.siteScore} />
                <span className="of">/100 AI-Ready</span>
              </div>
              <span className="verdict" style={{ background: v.color }}>
                {v.verdict}
              </span>
              <p className="standing">
                {b.positions && (
                  <>
                    <b>
                      #{b.positions.site} of {b.positions.siteTotal.toLocaleString()}
                    </b>{" "}
                    on the Site Leaderboard.{" "}
                  </>
                )}
                {b.percentile !== null && b.snapshotSize > 0 && (
                  <>
                    Better than <b>{b.percentile}%</b> of the {b.snapshotSize.toLocaleString()} Sites in {b.snapshotName ?? "the Snapshot"}.
                  </>
                )}
              </p>
              {docs?.score && home?.score && (
                <p className="muted" style={{ marginTop: 10 }}>
                  Homepage {fmtScore(home.score.total)}, Docs {fmtScore(docs.score.total)}. Site score = Home + half of however much Docs scores higher.
                </p>
              )}
            </>
          ) : b.status === "failed" ? (
            <p className="notice err" style={{ marginTop: 18 }}>
              We couldn&rsquo;t score this site: {b.error ?? "the scan failed"}.
            </p>
          ) : homeEntry?.renderStatus === "unsupported" ? (
            <p className="notice" style={{ marginTop: 18 }}>
              Our page reader (Firecrawl) doesn&rsquo;t load this site, so we can&rsquo;t measure it and it isn&rsquo;t ranked. Its Openness is below.
            </p>
          ) : (
            <p className="standing blink">Reading it now…</p>
          )}
          <p className="muted" style={{ marginTop: 14, fontSize: 15 }}>
            Checked {fmtDate(b.checkedAt)}. Scoring v{b.scoringVersion ?? 1}. <Link href="/methodology">How scoring works</Link>
          </p>
        </div>
        {homeEntry?.screenshotUrl && (
          <figure className="shot" style={{ margin: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Convex storage URL */}
            <img src={homeEntry.screenshotUrl} alt={`Screenshot of ${hostOf(homeEntry.url)} as our reader saw it`} width={1280} height={800} />
            <figcaption>The homepage as our reader saw it, {fmtDate(homeEntry.scrapedAt)}.</figcaption>
          </figure>
        )}
      </section>
      {home && <SurfacePanel s={home} entry={homeEntry} />}
      {docs && <SurfacePanel s={docs} entry={entry("docs")} />}
      {b.opennessMixed && (
        <p className="notice" style={{ marginTop: 20 }}>
          <b>Mixed Openness:</b> the homepage and the docs give AI bots different answers.
        </p>
      )}
      <DeepPages b={b} />
      {docs?.hosted && <p className="footnote">* Hosted Docs: these docs live on another domain and are credited to {b.domain}, which links to them as its own.</p>}
      {!privateResult && b.site?.label && (
        <p className="footnote">
          Is this your site and you want it removed? <a href={b.removalRequestUrl}>Request removal</a>.
        </p>
      )}
    </div>
  );
}
