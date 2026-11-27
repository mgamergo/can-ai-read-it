"use client";
import { ArrowUpRightIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { DEFAULT_WEIGHTS } from "@/convex/lib/scoring";
import type { Weights } from "@/convex/lib/types";
import { PARTS, fmtPoints } from "@/lib/format";
import { onceInView, rise, snappy, stagger } from "@/lib/motion";
import { trackPointer } from "./Spotlight";

/** Tiny line drawings of what's behind each link. They come alive on hover. */
function TableArt() {
  return (
    <div className="grid gap-1.5" aria-hidden="true">
      {[0.92, 0.78, 0.64, 0.5].map((wd, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-3 text-[10px] text-muted-foreground tabular">{i + 1}</span>
          <span className="h-1.5 w-14 rounded-full bg-muted-foreground/25" />
          <span
            className="h-1.5 origin-left rounded-full bg-brand/70 transition-transform duration-500 ease-out group-hover:scale-x-110"
            style={{ width: `${wd * 72}px`, transitionDelay: `${i * 40}ms` }}
          />
        </div>
      ))}
    </div>
  );
}

function ChartArt() {
  return (
    <div className="flex h-[52px] items-end gap-1.5" aria-hidden="true">
      {[0.45, 0.7, 0.35, 0.9, 0.6, 0.8].map((h, i) => (
        <span
          key={i}
          className="w-3 origin-bottom rounded-t-[3px] bg-brand/70 transition-transform duration-500 ease-out group-hover:scale-y-[0.7] even:group-hover:scale-y-110"
          style={{ height: `${h * 100}%`, transitionDelay: `${i * 35}ms` }}
        />
      ))}
    </div>
  );
}

/** One column per part, as tall as its weight. */
function PartsArt({ weights }: { weights: Weights }) {
  const top = Math.max(...PARTS.map((p) => weights[p.key]));
  return (
    <div className="grid w-40 grid-cols-4 gap-1" aria-hidden="true">
      {PARTS.map(({ key }, i) => (
        <div key={key} className="grid gap-1">
          <span className="h-[34px] overflow-hidden rounded-[3px] bg-muted">
            <span
              className="block h-full origin-bottom bg-brand/70 transition-transform duration-500 ease-out [transform:scaleY(calc(var(--f)*0.8))] group-hover:[transform:scaleY(var(--f))]"
              style={{ "--f": weights[key] / top, transitionDelay: `${i * 40}ms` } as React.CSSProperties}
            />
          </span>
          <span className="text-center text-[10px] text-muted-foreground tabular">{fmtPoints(weights[key])}</span>
        </div>
      ))}
    </div>
  );
}

const TILES = [
  {
    href: "/leaderboard",
    title: "The leaderboard",
    body: "Every Site ranked, plus separate tables for Homepages and Docs. Filter by industry, label or Openness.",
    art: <TableArt />,
  },
  {
    href: "/findings",
    title: "All the findings",
    body: "Who blocks which AI bots, how much text needs JavaScript, which docs platforms read best and more.",
    art: <ChartArt />,
  },
  {
    href: "/methodology",
    title: "How we score",
    body: "Four weighted parts, finding the content first, read the way an agent reads. Openness is shown beside the score, never in it.",
    art: null, // drawn from the live weights
  },
];

export function Pointers({ weights = DEFAULT_WEIGHTS }: { weights?: Weights }) {
  return (
    <motion.ul className="grid gap-3 md:grid-cols-3" variants={stagger(0.08)} initial="hidden" whileInView="shown" viewport={onceInView}>
      {TILES.map((t) => (
        <motion.li key={t.href} variants={rise} whileHover={{ y: -3, transition: snappy }}>
          <Link
            href={t.href}
            onPointerMove={trackPointer}
            className="spotlight group flex h-full flex-col gap-6 rounded-2xl border bg-card p-6 outline-none transition-[border-color,box-shadow] hover:border-foreground/15 hover:shadow-[0_8px_30px_-12px_color-mix(in_oklch,var(--foreground)_18%,transparent)] focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <div className="flex h-[60px] items-end">{t.art ?? <PartsArt weights={weights} />}</div>
            <div>
              <h3 className="flex items-center gap-1 text-lg font-semibold tracking-tight">
                {t.title}
                <ArrowUpRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
              </h3>
              <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{t.body}</p>
            </div>
          </Link>
        </motion.li>
      ))}
    </motion.ul>
  );
}
