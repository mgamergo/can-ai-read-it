"use client";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import { ArrowRightIcon } from "lucide-react";
import { LayoutGroup, motion, useInView } from "motion/react";
import Link from "next/link";
import { useRef } from "react";
import { LabelBadge } from "@/components/Score";
import { ShareCard } from "@/components/ShareCard";
import type { api } from "@/convex/_generated/api";
import { PARTS, type Parts, band, fmtPoints, fmtScore, partMax } from "@/lib/format";
import { enter, onceInView, rise, settle, snappy, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ScoreRing } from "./ScoreRing";
import { trackPointer } from "./Spotlight";

type Board = Preloaded<typeof api.leaderboard.sites>;
/** Each part out of the points it's worth, as a bar that grows in after the ring. */
function PartRows({ parts, play }: { parts: Parts; play: boolean }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {PARTS.map(({ key: k, name }, i) => {
        const max = partMax(parts, k);
        return (
          <div key={k} className="grid gap-1.5">
            <div className="flex items-baseline justify-between text-sm">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="font-medium tabular">
                {fmtPoints(parts[k])}
                <span className="text-muted-foreground">/{fmtPoints(max)}</span>
              </dd>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <motion.div
                className={cn("h-full origin-left rounded-full", band(max ? (parts[k] / max) * 100 : 0).bg)}
                style={{ width: `${max ? (parts[k] / max) * 100 : 0}%` }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: play ? 1 : 0 }}
                transition={{ ...enter, duration: 1, delay: 0.35 + i * 0.07 }}
              />
            </div>
          </div>
        );
      })}
    </dl>
  );
}

const card =
  "spotlight group relative flex h-full flex-col rounded-2xl border bg-card outline-none transition-[border-color,box-shadow] hover:border-foreground/15 hover:shadow-[0_8px_30px_-12px_color-mix(in_oklch,var(--foreground)_18%,transparent)] focus-visible:ring-3 focus-visible:ring-ring/50";

/** The top three Sites as a bento: the leader large, the next two beside it. Re-ranks glide into place. */
export function TopThree({ board }: { board: Board }) {
  const { rows, totals } = usePreloadedQuery(board);
  const top = rows.slice(0, 3);
  const ref = useRef<HTMLOListElement>(null);
  const seen = useInView(ref, onceInView);

  return (
    <section aria-labelledby="top-title" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand">Top of the board</p>
          <h2 id="top-title" className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            The sites AI reads best
          </h2>
        </div>
        <Link href="/leaderboard" className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          See all {totals.sites.toLocaleString()} Sites
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {top.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed p-10 text-center text-muted-foreground">The first Snapshot hasn&rsquo;t run yet. Check your own site in the meantime.</p>
      ) : (
        <LayoutGroup>
          <motion.ol
            ref={ref}
            className="mt-6 grid gap-3 md:grid-cols-5 md:grid-rows-2"
            variants={stagger(0.09)}
            initial="hidden"
            animate={seen ? "shown" : "hidden"}
          >
            {top.map((r, i) => {
              const lead = i === 0;
              return (
                <motion.li
                  key={r.domain}
                  layout
                  variants={rise}
                  transition={{ layout: settle }}
                  whileHover={{ y: -3, transition: snappy }}
                  className={cn("relative min-w-0", lead ? "md:col-span-3 md:row-span-2" : "md:col-span-2")}
                >
                  <Link href={`/site/${r.domain}`} onPointerMove={trackPointer} className={cn(card, lead ? "gap-8 p-6 sm:p-8" : "justify-center p-5")}>
                    {lead ? (
                      <>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm text-muted-foreground tabular">01</span>
                          <LabelBadge label={r.label} />
                          <span className="ml-auto text-sm text-muted-foreground">{band(r.siteScore).verdict}</span>
                        </div>
                        <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{r.domain}</h3>
                            {r.title && <p className="mt-2 line-clamp-2 max-w-md text-muted-foreground">{r.title}</p>}
                          </div>
                          <ScoreRing score={r.siteScore} size={128} stroke={8} play={seen} delay={0.15} />
                        </div>
                        {r.homeParts && (
                          <div className="mt-auto">
                            <PartRows parts={r.homeParts} play={seen} />
                          </div>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                          Full breakdown
                          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </>
                    ) : (
                      <div className="flex items-center gap-4">
                        <ScoreRing score={r.siteScore} size={72} stroke={6} play={seen} delay={0.25 + i * 0.1} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground tabular">0{i + 1}</span>
                            <LabelBadge label={r.label} />
                          </div>
                          <h3 className="mt-1.5 truncate text-lg font-semibold tracking-tight">{r.domain}</h3>
                          <p className="truncate text-sm text-muted-foreground">{r.title ?? band(r.siteScore).verdict}</p>
                        </div>
                        <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </div>
                    )}
                  </Link>
                  {/* Beside the link, not in it: a button can't sit inside an <a>. */}
                  <ShareCard
                    domain={r.domain}
                    score={fmtScore(r.siteScore)}
                    rank={r.rank}
                    total={totals.sites}
                    size="icon"
                    className={cn("absolute text-muted-foreground", lead ? "right-4 bottom-4 sm:right-6 sm:bottom-6" : "top-2 right-2")}
                  />
                </motion.li>
              );
            })}
          </motion.ol>
        </LayoutGroup>
      )}
    </section>
  );
}
