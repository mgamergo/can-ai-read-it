import type { FunctionReturnType } from "convex/server";
import { CheckIcon, XIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LabelBadge, OpennessBadge, PartBars, ScoreValue } from "@/components/Score";
import { ShareCard } from "@/components/ShareCard";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { api } from "@/convex/_generated/api";
import { band, fmtDate, fmtPoints, fmtScore, hostOf, partMax } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Bundle = NonNullable<FunctionReturnType<typeof api.sites.page>>;
type Surface = Bundle["surfaces"][number];
type Page = Bundle["pages"][number];

const RENDER_TEXT: Record<string, string> = {
  ok: "Rendered",
  blocked: "Blocked our reader",
  error_page: "Error page",
  failed: "Couldn't load",
  unsupported: "Reader doesn't support this site",
  skipped: "Not checked",
};

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? <CheckIcon className="mt-0.5 size-3.5 shrink-0 text-score-3" aria-label="Yes" /> : <XIcon className="mt-0.5 size-3.5 shrink-0 text-score-0" aria-label="No" />}
      <span>{children}</span>
    </li>
  );
}

function Part({ name, value, max, children }: { name: string; value: number; max: number; children: React.ReactNode }) {
  const pct = max ? (value / max) * 100 : 0;
  return (
    <div className="rounded-lg border bg-background p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-sm font-medium">{name}</h4>
        <span className="text-sm tabular text-muted-foreground">
          <span className="text-base font-semibold text-foreground">{fmtPoints(value)}</span>/{fmtPoints(max)}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${name}: ${fmtPoints(value)} of ${fmtPoints(max)}`}>
        <div className={cn("h-full rounded-full", band(pct).bg)} style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-3 grid gap-1.5 text-xs text-muted-foreground">{children}</ul>
    </div>
  );
}

type Bot = Surface["bots"][number];
type Verdict = NonNullable<Bot["verdict"]>;

// The groups that are shown open, most restrictive first. Allowed bots follow, folded away.
const RESTRICTED: { verdict: Verdict; label: string; tone: string; note?: string }[] = [
  { verdict: "blocked", label: "Blocked", tone: "text-score-0" },
  {
    verdict: "partial",
    label: "Partly blocked",
    tone: "text-[color-mix(in_oklch,var(--score-1)_70%,var(--foreground))]",
    note: "Blocked from some pages, allowed on others",
  },
];

function BotChips({ bots }: { bots: Bot[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {bots.map((b) => (
        <li key={b.token}>
          <Badge variant="outline" className="font-normal" title={`${b.operator}, ${b.kind} bot`}>
            {b.token}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/** The AI bots grouped by what robots.txt tells them, so the group says the verdict once. */
function BotGroups({ bots }: { bots: Bot[] }) {
  const sorted = [...bots].sort((a, b) => a.token.localeCompare(b.token));
  const withVerdict = (v: Verdict) => sorted.filter((b) => (b.verdict ?? "allowed") === v);
  const allowed = withVerdict("allowed");
  return (
    <div className="grid gap-4">
      {RESTRICTED.map(({ verdict, label, tone, note }) => {
        const group = withVerdict(verdict);
        if (group.length === 0) return null;
        return (
          <div key={verdict}>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <h4 className="text-sm">
                <span className={cn("font-medium", tone)}>{label}</span>
                <span className="tabular text-muted-foreground"> · {group.length}</span>
              </h4>
              {note && <p className="text-xs text-muted-foreground">{note}</p>}
            </div>
            <BotChips bots={group} />
          </div>
        );
      })}
      {allowed.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            {allowed.length === bots.length ? `All ${bots.length} AI bots we check are allowed` : `Allowed · ${allowed.length}`}
          </summary>
          <BotChips bots={allowed} />
        </details>
      )}
    </div>
  );
}

function SurfaceCard({ s, entry }: { s: Surface; entry: Page | undefined }) {
  const p = s.score;
  const pct = entry?.noJsRatio;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
            {s.kind === "home" ? "Homepage" : "Docs"}
            {s.hosted ? "*" : ""}
        </CardTitle>
        <CardDescription className="truncate">
          <a href={s.entryUrl} rel="nofollow noopener" target="_blank" className="underline-offset-4 hover:underline">
            {hostOf(s.entryUrl)}
          </a>
          {s.platform ? `, built with ${s.platform}` : ""}
        </CardDescription>
        <CardAction>
          <ScoreValue score={p?.total} className="text-3xl" />
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-5">
        {entry?.renderStatus && entry.renderStatus !== "ok" && (
          <p className="rounded-lg bg-score-1/10 px-3 py-2 text-sm">{RENDER_TEXT[entry.renderStatus]}</p>
        )}
        {p && entry && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Part name="Discoverability" value={p.discoverability} max={partMax(p, "discoverability")}>
              <Check ok={s.llmsTxt.status === "valid"}>llms.txt{s.llmsTxt.status === "invalid" ? " (not valid)" : ""}</Check>
              <Check ok={s.llmsFullTxt.status !== "missing"}>llms-full.txt</Check>
              <Check ok={s.sitemap.found}>Sitemap{s.sitemap.urls ? ` (${s.sitemap.urls.toLocaleString()} URLs)` : ""}</Check>
              <Check ok={!!entry.markdownNegotiated}>Markdown on request</Check>
            </Part>
            <Part name="Structure" value={p.structure} max={partMax(p, "structure")}>
              <Check ok={(entry.structure?.jsonldTypes.length ?? 0) > 0}>Schema.org {entry.structure?.jsonldTypes.slice(0, 2).join(", ")}</Check>
              <Check ok={entry.structure?.h1Count === 1}>One h1</Check>
              <Check ok={!!entry.structure?.description}>Meta description</Check>
              <Check ok={(entry.structure?.og ?? 0) === 3}>OpenGraph tags</Check>
              <Check ok={!!entry.structure?.lang}>Language set</Check>
            </Part>
            <Part name="Renderability" value={p.renderability} max={partMax(p, "renderability")}>
              <li>{pct === null || pct === undefined ? "Not measured" : `${Math.round(pct * 100)}% of the text is there without JavaScript`}</li>
              <li>
                {entry.rawWords ?? 0} words without JS, {entry.renderedWords ?? 0} rendered
              </li>
            </Part>
            <Part name="Signal-to-noise" value={p.signal} max={partMax(p, "signal")}>
              <li>{entry.markdownChars && entry.htmlBytes ? `${((entry.markdownChars / entry.htmlBytes) * 100).toFixed(1)}% of the page weight is content` : "Not measured"}</li>
            </Part>
          </div>
        )}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Openness</h3>
            <OpennessBadge value={s.openness} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            What {s.host}/robots.txt tells each AI bot{s.robots.contentSignal ? ", plus a Content-Signal directive" : ""}. Reported separately; it never changes the score.
          </p>
          <div className="mt-3">
            {s.robots.unknown ? (
              <p className="text-sm text-muted-foreground">We couldn&rsquo;t read this host&rsquo;s robots.txt (HTTP {s.robots.status ?? "error"}), so its rules are unknown.</p>
            ) : (
              <BotGroups bots={s.bots} />
            )}
          </div>
          {s.robots.contentSignal && (
            <p className="mt-2 text-xs text-muted-foreground">
              Content-Signal:{" "}
              {Object.entries(s.robots.contentSignal)
                .map(([k, v]) => `${k}=${v}`)
                .join(", ")}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function DeepPages({ b }: { b: Bundle }) {
  const deep = b.pages.filter((p) => p.role === "deep" && p.status === "done");
  if (b.deep.status === "pending") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Page by page</CardTitle>
          <CardDescription className="motion-safe:animate-pulse">Checking more pages…</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  if (!deep.length) {
    if (b.deep.status !== "skipped") return null;
    return (
      <Card>
        <CardHeader>
          <CardTitle>Page by page</CardTitle>
          <CardDescription>
            {b.deep.reason === "spa" ? "This looks like a single-page app whose routes all look alike, so we checked its Entry Pages only." : "We found no other pages worth checking."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  const all = [...b.pages.filter((p) => p.role === "entry" && p.status === "done"), ...deep];
  const needJs = all.filter((p) => p.needsJs).length;
  const blocked = all.filter((p) => p.renderStatus && p.renderStatus !== "ok").length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Page by page</CardTitle>
        <CardDescription>
          {needJs} of {all.length} pages need JavaScript to show their text{blocked ? `, and ${blocked} couldn't be read at all` : ""}. Only the Entry Pages count toward the score. Checked{" "}
          {fmtDate(b.deep.checkedAt)}.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Page</TableHead>
              <TableHead className="hidden sm:table-cell">Surface</TableHead>
              <TableHead>Without JS</TableHead>
              <TableHead className="hidden w-40 md:table-cell">Breakdown</TableHead>
              <TableHead className="pr-4 text-right">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {all.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="max-w-0 min-w-44 pl-4">
                  <div className="flex items-center gap-2">
                    <a href={p.url} rel="nofollow noopener" target="_blank" title={p.url} className="truncate underline-offset-4 hover:underline">
                      {hostOf(p.url)}
                    </a>
                    {p.role === "entry" && (
                      <Badge variant="secondary" className="shrink-0">
                        Entry Page
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">{p.surfaceKind === "home" ? "Home" : "Docs"}</TableCell>
                <TableCell className="tabular">
                  {p.renderStatus !== "ok" ? (
                    <span className="text-score-0">{RENDER_TEXT[p.renderStatus ?? "failed"]}</span>
                  ) : p.noJsRatio === null ? (
                    "–"
                  ) : (
                    <span className={cn(p.needsJs && "text-score-0")}>{Math.round(p.noJsRatio * 100)}%</span>
                  )}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <PartBars parts={p.score} />
                </TableCell>
                <TableCell className="pr-4 text-right">
                  <ScoreValue score={p.score?.total} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function ResultView({ b, privateResult = false }: { b: Bundle; privateResult?: boolean }) {
  const home = b.surfaces.find((s) => s.kind === "home");
  const docs = b.surfaces.find((s) => s.kind === "docs");
  const entry = (kind: "home" | "docs") => b.pages.find((p) => p.role === "entry" && p.surfaceKind === kind);
  const homeEntry = entry("home");
  const v = b.siteScore !== null ? band(b.siteScore) : null;
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="grid items-center gap-8 py-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-12">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {b.site?.label ? <LabelBadge label={b.site.label} /> : <Badge variant="secondary">{privateResult ? "Private Lookup" : "Lookup"}</Badge>}
            {b.site?.industry && <span>{b.site.industry}</span>}
          </div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight break-words sm:text-5xl">{b.domain}</h1>
          {b.siteScore !== null && v ? (
            <>
              <div className="mt-6 flex items-end gap-4">
                <span className={cn("text-7xl leading-none font-semibold tracking-tighter tabular sm:text-8xl", v.text)}>{fmtScore(b.siteScore)}</span>
                <div className="pb-2">
                  <p className="text-sm text-muted-foreground">AI-Ready Score / 100</p>
                  <p className="text-lg font-medium">{v.verdict}</p>
                </div>
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {b.positions && (
                  <div className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">Leaderboard</dt>
                    <dd className="mt-1 text-lg font-semibold tabular">
                      #{b.positions.site} <span className="text-sm font-normal text-muted-foreground">of {b.positions.siteTotal.toLocaleString()}</span>
                    </dd>
                  </div>
                )}
                {b.percentile !== null && b.snapshotSize > 0 && (
                  <div className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">Better than</dt>
                    <dd className="mt-1 text-lg font-semibold tabular">
                      {b.percentile}% <span className="text-sm font-normal text-muted-foreground">of {b.snapshotSize.toLocaleString()}</span>
                    </dd>
                  </div>
                )}
                {home?.score && (
                  <div className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">Home / Docs</dt>
                    <dd className="mt-1 text-lg font-semibold tabular">
                      {fmtScore(home.score.total)} <span className="text-sm font-normal text-muted-foreground">/ {docs?.score ? fmtScore(docs.score.total) : "no docs"}</span>
                    </dd>
                  </div>
                )}
              </dl>
              {docs?.score && home?.score && (
                <p className="mt-3 text-xs text-muted-foreground">Site score = Home + half of however much Docs scores higher. Adding docs can never lower it.</p>
              )}
            </>
          ) : b.status === "failed" ? (
            <p className="mt-6 rounded-lg bg-destructive/10 px-3 py-2 text-destructive">We couldn&rsquo;t score this site: {b.error ?? "the scan failed"}.</p>
          ) : homeEntry?.renderStatus === "unsupported" ? (
            <p className="mt-6 rounded-lg bg-score-1/10 px-3 py-2 text-sm">
              Our page reader (Firecrawl) doesn&rsquo;t load this site, so we can&rsquo;t measure it and it isn&rsquo;t ranked. Its Openness is below.
            </p>
          ) : (
            <p className="mt-6 text-muted-foreground motion-safe:animate-pulse">Reading it now…</p>
          )}
          {/* Only listed Sites have a public page and a score card; Lookups are private by link. */}
          {!privateResult && b.site?.label && b.siteScore !== null && (
            <div className="mt-6">
              <ShareCard domain={b.domain} score={fmtScore(b.siteScore)} rank={b.positions?.site ?? null} total={b.positions?.siteTotal ?? null} />
            </div>
          )}
          <p className="mt-5 text-xs text-muted-foreground">
            Checked {fmtDate(b.checkedAt)}. Scoring v{b.scoringVersion ?? 1}.{" "}
            <Link href="/methodology" className="underline underline-offset-4 hover:text-foreground">
              How scoring works
            </Link>
          </p>
        </div>
        {homeEntry?.screenshotUrl && (
          <figure className="m-0 overflow-hidden rounded-xl border bg-muted/30 shadow-sm">
            {/* Through the Next image optimizer: Convex serves each screenshot once per size, not once per visitor. */}
            <Image
              src={homeEntry.screenshotUrl}
              alt={`Screenshot of ${hostOf(homeEntry.url)} as our reader saw it`}
              width={1280}
              height={800}
              sizes="(min-width: 1024px) 540px, 100vw"
              loading="eager"
              className="block h-auto w-full"
            />
            <figcaption className="border-t px-3 py-2 text-xs text-muted-foreground">The homepage as our reader saw it, {fmtDate(homeEntry.scrapedAt)}.</figcaption>
          </figure>
        )}
      </section>
      <div className="grid gap-4">
        {b.opennessMixed && (
          <p className="rounded-lg border border-score-0/30 bg-score-0/5 px-4 py-3 text-sm">
            <span className="font-medium">Mixed Openness:</span> the homepage and the docs give AI bots different answers.
          </p>
        )}
        {home && <SurfaceCard s={home} entry={homeEntry} />}
        {docs && <SurfaceCard s={docs} entry={entry("docs")} />}
        <DeepPages b={b} />
      </div>
      <div className="mt-4 grid gap-1 text-xs text-muted-foreground">
        {docs?.hosted && <p>* Hosted Docs: these docs live on another domain and are credited to {b.domain}, which links to them as its own.</p>}
        {!privateResult && b.site?.label && (
          <p>
            Is this your site and you want it removed?{" "}
            <a href={b.removalRequestUrl} className="underline underline-offset-4 hover:text-foreground">
              Request removal
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
}
