"use client";
import NumberFlow from "@number-flow/react";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import { ArrowRightIcon } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import type { api } from "@/convex/_generated/api";
import { onceInView, snappy } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Stats = Preloaded<typeof api.leaderboard.stats>;
type Key = "js" | "blocks" | "llms";

const SIDE = 10;

/**
 * "If the web were 100 sites": one 10×10 grid that re-fills for each of the three headline
 * findings, across every Site on the leaderboards (Top 1k, Featured and Community). Switching findings sends a wave across the grid from the top-left corner; the cells are
 * CSS transitions, so switching again mid-wave just redirects them.
 */
export function WebIn100({ stats }: { stats: Stats }) {
  const s = usePreloadedQuery(stats);
  const [key, setKey] = useState<Key>("js");
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, onceInView);
  // Every Site on the leaderboards, not just the Snapshot: the landing page speaks for everything we've checked.
  const e = s.everyone;
  if (!e.n) return null;

  const ofN = (n: number) => `the ${n.toLocaleString()} ${n === 1 ? "site" : "sites"} we've checked`;
  // Openness is read from robots.txt for every checked Site, including ones we couldn't score, so its base can be larger.
  const views: Record<Key, { tab: string; pct: number; of: string; text: string; note: string; href: string; more: string }> = {
    js: {
      tab: "Need JavaScript",
      pct: e.needsJsPct,
      of: ofN(e.n),
      text: "show an AI agent less than half their homepage text unless it runs JavaScript.",
      note: "Many agents fetch plain HTML and never run scripts. What they don't get, they can't read.",
      href: "/findings#javascript",
      more: "How much text needs JavaScript",
    },
    blocks: {
      tab: "Block an AI bot",
      pct: e.blocksAnyAiBotPct,
      of: ofN(e.opennessN),
      text: "block at least one AI crawler in their robots.txt.",
      note: "Sites we couldn't score still count here. That's Openness: we report it next to the score and never inside it.",
      href: "/findings#bots",
      more: "Which bots get turned away",
    },
    llms: {
      tab: "Have llms.txt",
      pct: e.llmsTxtPct,
      of: ofN(e.n),
      text: "publish a valid llms.txt, a plain-text map of the site written for AI agents.",
      note: "Checked on the homepage and, where there is one, on the docs.",
      href: "/findings#llms-txt",
      more: "llms.txt on homepages and docs",
    },
  };
  const v = views[key];
  const filled = seen ? Math.round(v.pct) : 0;

  return (
    <div ref={ref} className="grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-16">
      <div
        role="img"
        aria-label={`${Math.round(v.pct)} in every 100 of ${v.of} ${v.text}`}
        className="mx-auto grid w-full max-w-[300px] gap-[5px] md:w-[300px]"
        style={{ gridTemplateColumns: `repeat(${SIDE}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: SIDE * SIDE }, (_, i) => {
          const row = Math.floor(i / SIDE);
          const col = i % SIDE;
          return (
            <span
              key={i}
              aria-hidden="true"
              className={cn(
                "aspect-square rounded-[4px] transition-[background-color,transform] duration-300 ease-out motion-reduce:transition-none",
                i < filled ? "scale-100 bg-brand" : "scale-[0.82] bg-muted",
              )}
              style={{ transitionDelay: `${(row + col) * 22}ms` }}
            />
          );
        })}
      </div>

      <div className="min-w-0">
        <div role="group" aria-label="Finding" className="flex w-full rounded-full border bg-muted/50 p-1 text-[13px] sm:inline-flex sm:w-auto sm:text-sm">
          {(Object.keys(views) as Key[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={key === k}
              onClick={() => setKey(k)}
              className={cn(
                "relative flex-1 rounded-full px-2 py-1.5 font-medium whitespace-nowrap outline-none sm:flex-none sm:px-3 transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                key === k ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {key === k && <motion.span layoutId="web100-pill" className="absolute inset-0 rounded-full border bg-background shadow-sm" transition={snappy} />}
              <span className="relative">{views[k].tab}</span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-6xl font-semibold tracking-tight sm:text-7xl">
          <NumberFlow value={filled} suffix="%" className="tabular" />
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
            <p className="mt-3 max-w-lg text-lg text-pretty">
              of {v.of} {v.text}
            </p>
            <p className="mt-2 max-w-lg text-sm text-pretty text-muted-foreground">{v.note}</p>
            <Link href={v.href} className="group mt-5 inline-flex items-center gap-1.5 text-sm font-medium">
              {v.more}
              <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
