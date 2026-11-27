import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { api } from "@/convex/_generated/api";
import { AI_BOTS } from "@/convex/lib/robots";
import { BASE, DEFAULT_WEIGHTS, POINTS, SCORING_VERSION } from "@/convex/lib/scoring";
import { PARTS, fmtPoints } from "@/lib/format";

export const metadata: Metadata = {
  title: "Methodology",
  description: "Every check, weight and formula behind the AI-Ready Score, and why Openness to AI crawlers is reported separately.",
};

export const dynamic = "force-dynamic";

const D = POINTS.discoverability;
const S = POINTS.structure;

export default async function Methodology() {
  const s = await fetchQuery(api.settings.publicSettings, {}).catch(() => null);
  const operators = [...new Set(AI_BOTS.map((b) => b.operator))];
  const w = s?.scoreWeights ?? DEFAULT_WEIGHTS;
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 text-[15px] leading-7 text-foreground/90 [&_h1]:text-4xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-foreground [&_h1]:mb-6 [&_h2]:mt-12 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_h2]:scroll-mt-20 [&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1.5 [&_a]:underline [&_a]:underline-offset-4 [&_b]:font-semibold [&_b]:text-foreground [&_table]:mb-6 [&_table]:w-full [&_table]:overflow-hidden [&_table]:rounded-lg [&_table]:border [&_table]:text-sm [&_td]:border-b [&_td]:px-3 [&_td]:py-2 [&_td:last-child]:w-16 [&_td:last-child]:text-right [&_td:last-child]:font-semibold [&_td:last-child]:tabular-nums">
      <h1>How scoring works</h1>
      <p>
        Can AI Read It? measures how <b>readable</b> a website is for an AI agent that actually tries to read it: can it retrieve the content, and understand it? Whether the site&rsquo;s
        policies <i>allow</i> AI crawlers is a separate question we call <b>Openness</b>. We show it next to the score and never mix it in.
      </p>
      <p className="text-sm text-muted-foreground">Scoring version {SCORING_VERSION}. Every number on this page comes straight from the scoring code.</p>

      <h2>What gets scored</h2>
      <ul>
        <li>
          A <b>Site</b> is one registrable domain, such as stripe.com.
        </li>
        <li>
          Its <b>Home Surface</b> starts at the <b>Canonical Homepage</b>: the page the bare domain finally lands on after redirects.
        </li>
        <li>
          Its <b>Docs Surface</b>, if we can find one for free, holds its developer documentation. We check docs.&lt;domain&gt;, developers.&lt;domain&gt;, developer.&lt;domain&gt;, &lt;domain&gt;/docs, the
          links in its llms.txt, then navigation links to docs. Docs on another domain (a docs platform like Mintlify or ReadMe) are <b>Hosted Docs</b>: credited to the Site and marked
          with an asterisk.
        </li>
        <li>
          Each Surface is scored from one page, its <b>Entry Page</b>. Other pages we check (<b>Deep Pages</b>) are shown for detail and never change a score.
        </li>
      </ul>

      <h2>How a page is read</h2>
      <p>
        Twice. Once over <b>plain HTTP</b> with no JavaScript, the way a simple agent fetches it, with an honest User-Agent. And once <b>rendered</b> through Firecrawl, the way a
        browser-based agent sees it. We never use stealth proxies: if a site blocks our reader, that&rsquo;s the result.
      </p>

      <h2>The AI-Ready Score: four weighted parts</h2>
      <p>
        The score adds up four parts, out of 100 in total, each worth the points below. By default they don&rsquo;t count equally: an agent that can&rsquo;t find a page gets
        nothing from it being tidy, so finding the content counts most and trimming the clutter least.
      </p>
      <table>
        <tbody>
          {PARTS.map((p) => (
            <tr key={p.key}>
              <td>{p.name}</td>
              <td>{fmtPoints(w[p.key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Each part is first measured out of {BASE} base points, from the checks below, then scaled to its weight:
      </p>
      <p className="my-4 rounded-lg border bg-muted/40 px-4 py-3 text-lg font-medium">part = base points ÷ {BASE} × weight</p>
      <p>So a perfect Discoverability is {fmtPoints(w.discoverability)} points, and half of it is {fmtPoints(w.discoverability / 2)}.</p>

      <h3>1. Discoverability ({fmtPoints(w.discoverability)} points)</h3>
      <p className="text-sm text-muted-foreground">Base points, out of {BASE}:</p>
      <table>
        <tbody>
          <tr>
            <td>llms.txt exists (served as text, not an HTML error page)</td>
            <td>{D.llmsTxtExists}</td>
          </tr>
          <tr>
            <td>llms.txt is valid: starts with &ldquo;# Title&rdquo; and links to a page</td>
            <td>{D.llmsTxtValid}</td>
          </tr>
          <tr>
            <td>llms.txt is between 200 bytes and 500 KB</td>
            <td>{D.llmsTxtSize}</td>
          </tr>
          <tr>
            <td>llms.txt links to at least 3 pages (1) or 10 pages (2)</td>
            <td>{D.llmsTxtLinks}</td>
          </tr>
          <tr>
            <td>llms-full.txt exists (3 if it looks like markdown, 1 if not)</td>
            <td>{D.llmsFullTxt}</td>
          </tr>
          <tr>
            <td>A sitemap with at least one URL</td>
            <td>{D.sitemap}</td>
          </tr>
          <tr>
            <td>Markdown returned for Accept: text/markdown (6), or a linked markdown version (3)</td>
            <td>{D.markdown}</td>
          </tr>
        </tbody>
      </table>

      <h3>2. Structure ({fmtPoints(w.structure)} points)</h3>
      <p className="text-sm text-muted-foreground">Base points, out of {BASE}:</p>
      <table>
        <tbody>
          <tr>
            <td>JSON-LD with a schema.org type (2 if none of it parses)</td>
            <td>{S.jsonld}</td>
          </tr>
          <tr>
            <td>Exactly one h1 (1 for several)</td>
            <td>{S.oneH1}</td>
          </tr>
          <tr>
            <td>At least two subheadings</td>
            <td>{S.subheadings}</td>
          </tr>
          <tr>
            <td>Headings never skip a level going down</td>
            <td>{S.noSkips}</td>
          </tr>
          <tr>
            <td>A title</td>
            <td>{S.title}</td>
          </tr>
          <tr>
            <td>A meta description</td>
            <td>{S.description}</td>
          </tr>
          <tr>
            <td>OpenGraph title, description and image (1 each)</td>
            <td>{S.openGraph}</td>
          </tr>
          <tr>
            <td>A page language (html lang)</td>
            <td>{S.lang}</td>
          </tr>
        </tbody>
      </table>

      <h3>3. Renderability ({fmtPoints(w.renderability)} points)</h3>
      <p>How much of the visible text is there without JavaScript, compared with the rendered page.</p>
      <p className="my-4 rounded-lg border bg-muted/40 px-4 py-3 text-lg font-medium">
        {fmtPoints(w.renderability)} × min(1, words without JS ÷ rendered words ÷ {POINTS.renderability.fullAtRatio})
      </p>
      <p>
        90% or more of the text in plain HTML gets full marks. A bot wall on the plain fetch counts as no text; a page that couldn&rsquo;t be rendered at all scores 0. A page <b>needs
        JavaScript</b> when less than half its text is there without it.
      </p>


      <h3>4. Signal-to-noise ({fmtPoints(w.signal)} points)</h3>
      <p>
        Half for <b>density</b>: rendered markdown length ÷ rendered HTML size, on a log scale from {POINTS.signal.ratioLow * 100}% (nothing) to {POINTS.signal.ratioHigh * 100}% (full). Half
        for <b>clean text</b>: the share of visible text that is navigation, headers, footers, sidebars or link lists. {POINTS.signal.boilerFull * 100}% or less gets full marks,{" "}
        {POINTS.signal.boilerZero * 100}% or more gets none.
      </p>

      <h2>From pages to Sites</h2>
      <p>A Surface&rsquo;s score is its Entry Page&rsquo;s score. A Site&rsquo;s score is:</p>
      <p className="my-4 rounded-lg border bg-muted/40 px-4 py-3 text-lg font-medium">Home + 0.5 × max(0, Docs − Home)</p>
      <p>
        or just Home when there are no docs. <b>Adding a front door for agents can never lower your score:</b> good docs lift a Site by half of how much better they are than the homepage,
        and weaker docs don&rsquo;t pull it down.
      </p>

      <h2>When we can&rsquo;t measure a page</h2>
      <p>
        Our page reader refuses a few sites under its own policy. That says nothing about the site, so those pages get no score, not a zero; a Site whose homepage is refused is recorded but not
        ranked. A site that blocks the reader itself, with a bot wall or a 403, <i>is</i> scored: to an agent, a blocked page is an unreadable page.
      </p>

      <h2>Openness, kept separate</h2>
      <p>
        Openness is what a Surface&rsquo;s robots.txt tells each AI bot, judged at its Entry Page path under RFC 9309: <b>allowed</b>, <b>partial</b> (blocked with exceptions, or named and
        restricted), or <b>blocked</b>. It&rsquo;s per Surface because docs.example.com and example.com each have their own robots.txt. When they disagree, the Site gets a <b>Mixed</b>{" "}
        badge. We never average it.
      </p>
      <p>
        <b>Why separate?</b> A site can block every AI crawler and still be perfectly readable, or welcome them all and be an empty JavaScript shell. Mixing the two would make the score mean
        neither. Apart, you can see both: can an agent read it, and does the site want it to?
      </p>
      <p>
        Bots checked ({AI_BOTS.length}, from {operators.length} operators): {AI_BOTS.map((b) => b.token).join(", ")}. We also note any Content-Signal directive.
      </p>

      <h2>Where Sites come from</h2>
      <ul>
        <li>
          <b>Top 1k:</b> 1,000 of the most visited sites, picked by hand from a top-10,000 traffic ranking, each with its industry. All are checked in one dated Snapshot; only domains with no
          readable homepage are left out. Entry Pages only.
        </li>
        <li>
          <b>Notable:</b> 200 more sites, mostly AI and developer companies, added to the same list by hand because they matter to people building agents even though they aren&rsquo;t among the most
          visited. Checked in the same Snapshot, the same way.
        </li>
        <li>
          <b>Featured:</b> 50 hand-picked Sites that matter to people building agents. Entry Pages plus up to 25 pages.
        </li>
        <li>
          <b>Community:</b> Sites added by a public Lookup. Entry Pages plus up to {s?.lookupMaxPages ?? 10} pages. Lookups can also stay private.
        </li>
      </ul>
      <p>
        Deep Pages come from one map of the Site: URLs are grouped by path, near-identical template pages are skipped, and we take one page per group, docs first, then product, pricing, blog
        and others in turn. No AI picks pages. Industry labels come from the curated list, or for Sites not on it, one small model call (Gemma 3 12B) on the homepage title and description.
      </p>

      <h2>Percentiles</h2>
      <p>&ldquo;Better than 72% of 1,200&rdquo; is the share of Sites in the current Snapshot (Top 1k and Notable) with a strictly lower score.</p>

      <h2>Rescoring</h2>
      <p>We store every raw measurement, so a change of weights rescores everything without fetching a page again. Each score records the scoring version it came from.</p>

      <h2 id="removal">Removal requests and data</h2>
      <p>
        Want your Site off the leaderboards? <a href={s?.removalRequestUrl ?? "#"}>Request removal</a> and we&rsquo;ll hide it by hand. Hidden Sites still count in the overall charts, but
        disappear from the leaderboards, Site pages and the dataset.
      </p>
      <p>
        The Snapshot is free to download as <a href="/dataset/snapshot.csv">CSV</a> or <a href="/dataset/snapshot.json">JSON</a>.
      </p>
    </article>
  );
}
