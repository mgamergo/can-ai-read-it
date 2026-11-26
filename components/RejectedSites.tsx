"use client";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { PAGE, Pager } from "@/components/Leaderboard";
import { LabelBadge } from "@/components/Score";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { api } from "@/convex/_generated/api";
import type { RejectionGroup } from "@/convex/lib/rejections";

const GROUPS: { key: RejectionGroup; tab: string; about: string }[] = [
  {
    key: "turned-away",
    tab: "Refuses simple requests",
    about:
      "We asked for the homepage the way a simple AI agent would: one plain request, no browser. These sites never answered, dropped the connection or answered with an error. Many do it on purpose to keep bots out, which is an answer to “can AI read it?” in itself.",
  },
  {
    key: "same-site",
    tab: "Redirects elsewhere",
    about: "These domains send visitors on to another Site on the list, so that Site is scored once, under its own name.",
  },
  {
    key: "no-site",
    tab: "No website",
    about: "The domain doesn't lead to a server, or the server doesn't serve a web page. Usually an infrastructure or API domain rather than a site people visit.",
  },
  {
    key: "unreadable",
    tab: "Can't be rendered",
    about:
      "The homepage answers, but Firecrawl, the browser service we read pages with, isn't allowed to open these sites, so there is no score. Their robots.txt was still read, and they still count in the Openness charts.",
  },
  {
    key: "failed",
    tab: "Scan failed",
    about: "Something went wrong during the scan, even after it was retried.",
  },
];

/**
 * The Sites on the list that aren't on the leaderboard, grouped by why. A separate table on
 * purpose: they have no score, so they never sit among the ranked rows.
 */
export function RejectedSites({ data }: { data: Preloaded<typeof api.leaderboard.rejected> }) {
  const r = usePreloadedQuery(data);
  const rows = r?.rows ?? [];
  const groups = GROUPS.map((g) => ({ ...g, rows: rows.filter((x) => x.group === g.key) })).filter((g) => g.rows.length > 0);
  const [chosen, setChosen] = useState<RejectionGroup | null>(null);
  const [paging, setPaging] = useState({ group: "", page: 0 });
  if (!r || groups.length === 0) return null;

  const current = groups.find((g) => g.key === chosen) ?? groups[0];
  const pages = Math.max(1, Math.ceil(current.rows.length / PAGE));
  const page = paging.group === current.key ? Math.min(paging.page, pages - 1) : 0;

  return (
    <section id="not-ranked" aria-labelledby="nr-title" className="mx-auto mt-24 max-w-6xl scroll-mt-20 px-4 sm:px-6">
      <h2 id="nr-title" className="text-2xl font-semibold tracking-tight">
        Not on the leaderboard
      </h2>
      <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
        {rows.length.toLocaleString()} of the {r.listSize.toLocaleString()} Sites on the list couldn&rsquo;t be scored, so they&rsquo;re kept out of the rankings above. Here&rsquo;s what happened to
        each one.{r.incomplete ? " This table shows the first 300 that this Snapshot set aside." : ""}
      </p>

      <Tabs value={current.key} onValueChange={(v) => setChosen(v as RejectionGroup)} className="mt-5">
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <TabsList className="h-9">
            {groups.map((g) => (
              <TabsTrigger key={g.key} value={g.key} className="gap-1.5 px-3">
                {g.tab}
                <span className="text-muted-foreground tabular">{g.rows.length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
      <p className="mt-3 max-w-3xl text-sm text-pretty text-muted-foreground">{current.about}</p>

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Site</TableHead>
              <TableHead className="hidden w-64 md:table-cell">Industry</TableHead>
              <TableHead className="w-[45%] pr-4">What happened</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {current.rows.slice(page * PAGE, page * PAGE + PAGE).map((x) => (
              <TableRow key={x.domain} className="hover:bg-muted/30">
                <TableCell className="max-w-0 min-w-36 pl-4">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{x.domain}</span>
                    {x.list && (
                      <span className="hidden sm:inline-flex">
                        <LabelBadge label={x.list} />
                      </span>
                    )}
                  </div>
                  {x.trafficRank !== null && <p className="mt-0.5 text-xs text-muted-foreground tabular">Traffic rank #{x.trafficRank.toLocaleString()}</p>}
                </TableCell>
                <TableCell className="hidden truncate text-muted-foreground md:table-cell">{x.industry ?? "–"}</TableCell>
                <TableCell className="pr-4 whitespace-normal">
                  {x.sameAs && x.sameAsListed ? (
                    <>
                      Redirects to{" "}
                      <Link href={`/site/${x.sameAs}`} className="font-medium underline-offset-4 hover:underline">
                        {x.sameAs}
                      </Link>
                    </>
                  ) : (
                    x.what
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span className="tabular">
          Showing {(page * PAGE + 1).toLocaleString()}–{Math.min(current.rows.length, page * PAGE + PAGE).toLocaleString()} of {current.rows.length.toLocaleString()}
        </span>
        {pages > 1 && <Pager page={page} pages={pages} onPage={(p) => setPaging({ group: current.key, page: p })} label="Pages of Sites not on the leaderboard" />}
      </div>
    </section>
  );
}
