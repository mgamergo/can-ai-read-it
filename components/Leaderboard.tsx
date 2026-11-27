"use client";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { Fragment, useMemo, useRef, useState } from "react";
import { LabelBadge, OpennessBadge, PartBars, ScoreValue } from "@/components/Score";
import { ShareCard } from "@/components/ShareCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { api } from "@/convex/_generated/api";
import { OPENNESS_LONG, fmtScore, hostOf } from "@/lib/format";
import { cn } from "@/lib/utils";

type Row = FunctionReturnType<typeof api.leaderboard.sites>["rows"][number];
export type Tab = "sites" | "home" | "docs";
type SortKey = "rank" | "domain" | "score" | "home" | "docs" | "industry";

export const PAGE = 20;
const ALL = "all";

function FilterSelect({ value, onChange, items, label }: { value: string; onChange: (v: string) => void; items: { value: string; label: string }[]; label: string }) {
  return (
    <Select value={value} onValueChange={(v) => onChange((v as string | null) ?? ALL)} items={items}>
      <SelectTrigger aria-label={label} className="h-9 min-w-36 shrink-0 bg-background">
        <SelectValue />
      </SelectTrigger>
      {/* As wide as the longest option ("Media, Entertainment & Streaming"), never narrower than the trigger. */}
      <SelectContent className="w-max max-w-[calc(100vw-2rem)] min-w-(--anchor-width)">
        {items.map((i) => (
          <SelectItem key={i.value} value={i.value}>
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SortHead({ k, sort, onSort, children, className }: { k: SortKey; sort: { key: SortKey; dir: 1 | -1 }; onSort: (k: SortKey) => void; children: React.ReactNode; className?: string }) {
  const active = sort.key === k;
  return (
    <TableHead className={className} aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={cn("inline-flex items-center gap-1 rounded-sm font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", active && "text-foreground")}
      >
        {children}
        {active ? sort.dir === 1 ? <ArrowUpIcon className="size-3.5" /> : <ArrowDownIcon className="size-3.5" /> : null}
      </button>
    </TableHead>
  );
}

/** The three leaderboards as one table with tabs. The tab is kept in the URL (`?tab=docs`) so it can be linked to. */
export function Leaderboard({
  board,
  initialTab = "sites",
  asPage = false,
  note,
}: {
  board: Preloaded<typeof api.leaderboard.sites>;
  initialTab?: Tab;
  asPage?: boolean;
  /** A line under the description, e.g. a pointer to the Sites that couldn't be scored. */
  note?: React.ReactNode;
}) {
  const { rows, totals } = usePreloadedQuery(board);
  const [tab, setTabState] = useState<Tab>(initialTab);
  const Heading = asPage ? "h1" : "h2";
  const [industry, setIndustry] = useState(ALL);
  const [label, setLabel] = useState(ALL);
  const [openness, setOpenness] = useState(ALL);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "rank", dir: 1 });
  const [open, setOpen] = useState<string | null>(null);
  // The page belongs to one view of the list: any change of tab, filter, search or sort starts again at page 1.
  const [paging, setPaging] = useState({ view: "", page: 0 });
  const sectionRef = useRef<HTMLElement>(null);

  const industries = useMemo(() => [...new Set(rows.map((r) => r.industry).filter((x): x is string => !!x))].sort(), [rows]);

  const rankOf = (r: Row) => (tab === "sites" ? r.rank : tab === "home" ? r.homeRank : r.docsRank);
  const scoreOf = (r: Row) => (tab === "sites" ? r.siteScore : tab === "home" ? r.homeScore : r.docsScore);

  const list = useMemo(() => {
    const rank = (r: Row) => (tab === "sites" ? r.rank : tab === "home" ? r.homeRank : (r.docsRank ?? 1e9));
    const score = (r: Row) => (tab === "sites" ? r.siteScore : tab === "home" ? r.homeScore : (r.docsScore ?? -1));
    const filtered = rows.filter((r) => {
      if (tab === "docs" && r.docsScore === null) return false;
      if (industry !== ALL && r.industry !== industry) return false;
      if (label !== ALL && r.label !== label) return false;
      if (openness === "mixed" && !r.opennessMixed) return false;
      if (openness !== ALL && openness !== "mixed" && (tab === "docs" ? r.docsOpenness : r.homeOpenness) !== openness) return false;
      if (q && !r.domain.includes(q.trim().toLowerCase())) return false;
      return true;
    });
    const value = (r: Row): number | string => {
      switch (sort.key) {
        case "rank":
          return rank(r);
        case "domain":
          return r.domain;
        case "score":
          return -score(r);
        case "home":
          return -r.homeScore;
        case "docs":
          return -(r.docsScore ?? -1);
        case "industry":
          return r.industry ?? "~";
      }
    };
    return filtered.sort((a, b) => {
      const va = value(a);
      const vb = value(b);
      const c = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
      return c * sort.dir || rank(a) - rank(b);
    });
  }, [rows, tab, industry, label, openness, q, sort]);

  const setTab = (t: Tab) => {
    setTabState(t);
    setOpen(null);
    setSort({ key: "rank", dir: 1 });
    if (asPage) {
      const url = new URL(window.location.href);
      if (t === "sites") url.searchParams.delete("tab");
      else url.searchParams.set("tab", t);
      window.history.replaceState(window.history.state, "", url);
    }
  };
  const view = [tab, industry, label, openness, q, sort.key, sort.dir].join("|");
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const page = paging.view === view ? Math.min(paging.page, pages - 1) : 0;
  const goTo = (p: number) => {
    setPaging({ view, page: p });
    setOpen(null);
    // Bring the top of the table back into view when the new page starts above the fold.
    const el = sectionRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }
  };
  const onSort = (k: SortKey) => setSort((s) => (s.key === k ? { key: k, dir: s.dir === 1 ? -1 : 1 } : { key: k, dir: 1 }));
  const anyHosted = list.some((r) => r.docsHosted && r.docsScore !== null);

  return (
    <section ref={sectionRef} id="leaderboard" aria-labelledby="lb-title" className="mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Heading id="lb-title" className={cn("font-semibold tracking-tight", asPage ? "text-3xl sm:text-4xl" : "text-xl")}>
            {tab === "sites" ? "Site Leaderboard" : tab === "home" ? "Homepage Leaderboard" : "Docs Leaderboard"}
          </Heading>
          <p className={cn("mt-1 text-muted-foreground", asPage ? "mt-2" : "text-sm")}>
            {tab === "sites"
              ? `${totals.sites.toLocaleString()} Sites ranked by AI-Ready Score. Open a row to see its Surfaces.`
              : tab === "home"
                ? "Every Site's homepage, scored on its own."
                : `${totals.docs.toLocaleString()} developer docs, scored on their landing page.`}
          </p>
          {note}
        </div>
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList className="h-9">
            <TabsTrigger value="sites" className="px-3">
              Sites
            </TabsTrigger>
            <TabsTrigger value="home" className="px-3">
              Homepages
            </TabsTrigger>
            <TabsTrigger value="docs" className="px-3">
              Docs
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Find a site" placeholder="Find a site" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 pl-8" />
        </div>
        <div className="-mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-auto sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
        <FilterSelect label="Industry" value={industry} onChange={setIndustry} items={[{ value: ALL, label: "All industries" }, ...industries.map((i) => ({ value: i, label: i }))]} />
        <FilterSelect
          label="Label"
          value={label}
          onChange={setLabel}
          items={[
            { value: ALL, label: "All labels" },
            { value: "top1k", label: "Top 1k" },
            { value: "featured", label: "Featured" },
            { value: "notable", label: "Notable" },
            { value: "community", label: "Community" },
          ]}
        />
        <FilterSelect
          label="Openness"
          value={openness}
          onChange={setOpenness}
          items={[
            { value: ALL, label: "Any Openness" },
            { value: "open", label: "Open to AI bots" },
            { value: "partial", label: "Partly open" },
            { value: "closed", label: "Closed to AI bots" },
            { value: "mixed", label: "Mixed signals" },
          ]}
        />
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-transparent">
              <SortHead k="rank" sort={sort} onSort={onSort} className="w-14 pl-4">
                #
              </SortHead>
              <SortHead k="domain" sort={sort} onSort={onSort}>
                Site
              </SortHead>
              <SortHead k="score" sort={sort} onSort={onSort} className="w-28">
                {tab === "sites" ? "AI-Ready" : "Score"}
              </SortHead>
              <TableHead className="hidden w-44 md:table-cell">Breakdown</TableHead>
              {tab === "sites" && (
                <>
                  <SortHead k="home" sort={sort} onSort={onSort} className="hidden w-20 lg:table-cell">
                    Home
                  </SortHead>
                  <SortHead k="docs" sort={sort} onSort={onSort} className="hidden w-20 lg:table-cell">
                    Docs
                  </SortHead>
                </>
              )}
              <TableHead className="hidden w-40 sm:table-cell">Openness</TableHead>
              <SortHead k="industry" sort={sort} onSort={onSort} className="hidden w-44 xl:table-cell">
                Industry
              </SortHead>
              <TableHead className="w-10 pr-3">
                <span className="sr-only">Expand</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={9} className="py-16 text-center text-muted-foreground">
                  {rows.length === 0 ? "The first Snapshot hasn't run yet. Check your own site in the meantime." : "No Sites match these filters. Clear one to see more."}
                </TableCell>
              </TableRow>
            )}
            {list.slice(page * PAGE, page * PAGE + PAGE).map((r, i) => {
              const expanded = open === r.domain;
              return (
                <Fragment key={r.domain}>
                  <TableRow
                    data-state={expanded ? "selected" : undefined}
                    className="cursor-pointer motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1"
                    style={{ animationDelay: `${Math.min(i, 20) * 18}ms`, animationFillMode: "both" }}
                    onClick={() => setOpen(expanded ? null : r.domain)}
                  >
                    <TableCell className="pl-4 text-muted-foreground tabular">{rankOf(r) ?? "–"}</TableCell>
                    <TableCell className="max-w-0 min-w-40">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/site/${r.domain}`}
                          onClick={(e) => e.stopPropagation()}
                          className="truncate font-medium hover:underline hover:underline-offset-4"
                        >
                          {r.domain}
                          {tab !== "home" && r.docsHosted && r.docsScore !== null && <sup className="ml-0.5 text-muted-foreground">*</sup>}
                        </Link>
                        <span className="hidden sm:inline-flex">
                          <LabelBadge label={r.label} />
                        </span>
                      </div>
                      <div className="mt-1 sm:hidden">
                        <LabelBadge label={r.label} />
                      </div>
                      {r.title && <p className="mt-0.5 hidden truncate text-xs text-muted-foreground sm:block">{r.title}</p>}
                    </TableCell>
                    <TableCell>
                      <ScoreValue score={scoreOf(r)} className="text-base" />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <PartBars parts={tab === "docs" ? r.docsParts : r.homeParts} />
                    </TableCell>
                    {tab === "sites" && (
                      <>
                        <TableCell className="hidden text-muted-foreground tabular lg:table-cell">{Math.round(r.homeScore)}</TableCell>
                        <TableCell className="hidden text-muted-foreground tabular lg:table-cell">{r.docsScore === null ? "–" : Math.round(r.docsScore)}</TableCell>
                      </>
                    )}
                    <TableCell className="hidden sm:table-cell">
                      <OpennessBadge value={tab === "docs" ? r.docsOpenness : r.homeOpenness} mixed={tab === "sites" && r.opennessMixed} />
                    </TableCell>
                    <TableCell className="hidden truncate text-muted-foreground xl:table-cell">{r.industry ?? "–"}</TableCell>
                    <TableCell className="pr-3">
                      <ChevronRightIcon
                        className={cn("size-4 text-muted-foreground motion-safe:transition-transform", expanded && "rotate-90")}
                        aria-label={expanded ? "Collapse" : "Expand"}
                      />
                    </TableCell>
                  </TableRow>
                  {expanded && (
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableCell colSpan={9} className="p-0 whitespace-normal">
                        <div className="grid gap-3 p-4 sm:grid-cols-2 motion-safe:animate-in motion-safe:fade-in-0">
                          <SurfaceSummary
                            title="Homepage"
                            url={r.homeUrl}
                            score={r.homeScore}
                            rank={r.homeRank}
                            board="Homepages"
                            openness={r.homeOpenness}
                          />
                          {r.docsScore !== null ? (
                            <SurfaceSummary
                              title={`Docs${r.docsHosted ? "*" : ""}${r.docsPlatform ? ` on ${r.docsPlatform}` : ""}`}
                              url={r.docsUrl}
                              score={r.docsScore}
                              rank={r.docsRank}
                              board="Docs"
                              openness={r.docsOpenness}
                            />
                          ) : (
                            <div className="rounded-lg border border-dashed bg-background p-4 text-sm text-muted-foreground">
                              No Docs Surface found, so the Site score is the Homepage score.
                            </div>
                          )}
                          <div className="flex flex-wrap gap-2 sm:col-span-2">
                            <Link href={`/site/${r.domain}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                              Full breakdown for {r.domain}
                            </Link>
                            <ShareCard domain={r.domain} score={fmtScore(r.siteScore)} rank={r.rank} total={totals.sites} size="sm" />
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span className="tabular">
          {list.length === 0
            ? "No Sites"
            : `Showing ${(page * PAGE + 1).toLocaleString()}–${Math.min(list.length, page * PAGE + PAGE).toLocaleString()} of ${list.length.toLocaleString()}`}
        </span>
        {pages > 1 && <Pager page={page} pages={pages} onPage={goTo} />}
      </div>
      {anyHosted && tab !== "home" && (
        <p className="mt-3 text-xs text-muted-foreground">* Hosted Docs: the docs live on another domain and are credited to the Site that links to them as its own.</p>
      )}
    </section>
  );
}

/** Page numbers with the first, the last and the neighbours of the current page; gaps become "…". */
function pageItems(page: number, pages: number): (number | "gap")[] {
  const keep = new Set([0, pages - 1, page - 1, page, page + 1].filter((p) => p >= 0 && p < pages));
  // Fill a gap of exactly one page with that page rather than an ellipsis.
  for (const p of [1, pages - 2]) if (keep.has(p - 1) && keep.has(p + 1)) keep.add(p);
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pager({ page, pages, onPage, label = "Leaderboard pages" }: { page: number; pages: number; onPage: (p: number) => void; label?: string }) {
  return (
    <nav aria-label={label} className="flex items-center gap-1">
      <Button variant="outline" size="sm" onClick={() => onPage(page - 1)} disabled={page === 0} aria-label="Previous page">
        <ChevronLeftIcon />
        <span className="hidden sm:inline">Previous</span>
      </Button>
      {/* Phones: just "2 / 56". Wider screens: page numbers. */}
      <span className="px-2 tabular sm:hidden" aria-live="polite">
        {page + 1} / {pages}
      </span>
      <span className="hidden items-center gap-1 sm:flex">
        {pageItems(page, pages).map((p, i) =>
          p === "gap" ? (
            <span key={`gap${i}`} className="px-1 text-muted-foreground" aria-hidden="true">
              …
            </span>
          ) : (
            <Button
              key={p}
              variant={p === page ? "secondary" : "ghost"}
              size="sm"
              className="min-w-7 tabular"
              onClick={() => onPage(p)}
              aria-label={`Page ${p + 1}`}
              aria-current={p === page ? "page" : undefined}
            >
              {p + 1}
            </Button>
          ),
        )}
      </span>
      <Button variant="outline" size="sm" onClick={() => onPage(page + 1)} disabled={page >= pages - 1} aria-label="Next page">
        <span className="hidden sm:inline">Next</span>
        <ChevronRightIcon />
      </Button>
    </nav>
  );
}

function SurfaceSummary({
  title,
  url,
  score,
  rank,
  board,
  openness,
}: {
  title: string;
  url: string | null;
  score: number;
  rank: number | null;
  board: string;
  openness: keyof typeof OPENNESS_LONG | null;
}) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{title}</p>
          <p className="truncate text-sm text-muted-foreground">{hostOf(url)}</p>
        </div>
        <ScoreValue score={score} className="text-2xl" />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {rank !== null && (
          <span>
            #{rank} on {board}
          </span>
        )}
        {openness && <span>{OPENNESS_LONG[openness]}</span>}
      </div>
    </div>
  );
}
