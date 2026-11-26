"use client";
import NumberFlow from "@number-flow/react";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { api } from "@/convex/_generated/api";
import { band } from "@/lib/format";
import { enter, onceInView, snappy } from "@/lib/motion";

type Board = Preloaded<typeof api.leaderboard.sites>;

/** The four score bands, left to right, with the score each starts at. */
const BANDS = [0, 40, 60, 80].map((from, i, a) => ({ from, to: a[i + 1] ?? 100, ...band(from) }));
const TOP = 26; // room above the dots for the median label
const MAX_STACK = 24; // the tallest column, in dots; past this each dot stands for several Sites

/**
 * Every Site on the leaderboard as a dot on the 0–100 scale, stacked where scores pile up, over the
 * four score bands. The dots drop in left to right behind a reading beam. Hover a column for the
 * Sites in it.
 */
export function ScoreSpread({ board }: { board: Board }) {
  const { rows } = usePreloadedQuery(board);
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const seen = useInView(wrap, onceInView);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scores = useMemo(() => rows.map((r) => ({ domain: r.domain, score: r.siteScore })).sort((a, b) => a.score - b.score), [rows]);
  const median = scores.length ? scores[Math.floor(scores.length / 2)].score : null;
  const counts = BANDS.map((b) => scores.filter((s) => s.score >= b.from && (b.to === 100 ? s.score <= 100 : s.score < b.to)).length);

  const plot = useMemo(() => {
    if (!w || !scores.length) return null;
    const few = scores.length <= 60;
    const dot = w < 520 ? (few ? 9 : 6) : few ? 12 : 8;
    const pitch = dot + 2;
    const bins = Math.max(10, Math.min(100, Math.floor(w / pitch)));
    const colW = w / bins;
    const cols = Array.from({ length: bins }, (_, i) => ({ lo: (i * 100) / bins, hi: ((i + 1) * 100) / bins, sites: [] as { domain: string; score: number }[] }));
    for (const s of scores) cols[Math.min(bins - 1, Math.floor((s.score / 100) * bins))].sites.push(s);
    const maxCount = Math.max(...cols.map((c) => c.sites.length));
    const per = Math.max(1, Math.ceil(maxCount / MAX_STACK));
    const stack = Math.max(6, Math.ceil(maxCount / per));
    const plotH = stack * pitch;
    const dots = cols.flatMap((c, ci) =>
      Array.from({ length: Math.ceil(c.sites.length / per) }, (_, j) => ({
        key: `${ci}:${j}`,
        ci,
        j,
        cx: (ci + 0.5) * colW,
        cy: TOP + plotH - (j + 0.5) * pitch,
        color: band((c.lo + c.hi) / 2).color,
      })),
    );
    return { dot, pitch, colW, cols, per, plotH, dots, h: TOP + plotH + 1 };
  }, [w, scores]);

  const x = (score: number) => (score / 100) * w;
  const hovered = plot && hover !== null ? plot.cols[hover] : null;
  const tipAt =
    plot && hovered && hover !== null
      ? { left: Math.min(Math.max((hover + 0.5) * plot.colW, 90), w - 90), top: TOP + plot.plotH - Math.ceil(hovered.sites.length / plot.per) * plot.pitch - 10 }
      : { left: 0, top: 0 };
  const summary = `${scores.length} Sites by score. ${BANDS.map((b, i) => `${b.verdict} (${b.from}–${b.to === 100 ? 100 : b.to - 1}): ${counts[i]}`).join(". ")}.${median !== null ? ` Median ${Math.round(median)}.` : ""}`;

  return (
    <div>
      <div ref={wrap} className="relative" style={{ height: plot?.h ?? 120 }}>
        {plot && (
          <svg width={w} height={plot.h} role="img" aria-label={summary} className="block overflow-visible" onPointerLeave={() => setHover(null)}>
            {BANDS.map((b) => (
              <g key={b.from}>
                <rect x={x(b.from)} y={TOP} width={x(b.to) - x(b.from)} height={plot.plotH} fill={b.color} opacity={0.06} />
                {b.from > 0 && <line x1={x(b.from)} x2={x(b.from)} y1={TOP} y2={TOP + plot.plotH} stroke="var(--border)" />}
              </g>
            ))}
            <line x1={0} x2={w} y1={TOP + plot.plotH + 0.5} y2={TOP + plot.plotH + 0.5} stroke="var(--border)" />

            {plot.cols.map((c, ci) => (
              <g key={ci} style={{ opacity: hover !== null && hover !== ci ? 0.3 : 1, transition: "opacity 160ms" }}>
                {plot.dots
                  .filter((d) => d.ci === ci)
                  .map((d) => (
                    <motion.circle
                      key={d.key}
                      cx={d.cx}
                      cy={d.cy}
                      r={plot.dot / 2}
                      fill={d.color}
                      initial={{ opacity: 0, y: -18 }}
                      animate={seen ? { opacity: 1, y: 0 } : undefined}
                      transition={{ ...enter, delay: reduced ? 0 : (d.cx / w) * 0.9 + d.j * 0.025 }}
                    />
                  ))}
              </g>
            ))}

            {/* The reading beam passes once, left to right, as the dots land. */}
            {seen && !reduced && (
              <motion.rect
                y={TOP - 4}
                width={2}
                height={plot.plotH + 4}
                rx={1}
                fill="var(--brand)"
                initial={{ x: 0, opacity: 0 }}
                animate={{ x: w, opacity: [0, 1, 1, 0] }}
                transition={{ duration: 1.1, ease: "linear", opacity: { duration: 1.1, times: [0, 0.08, 0.85, 1] } }}
              />
            )}

            {median !== null && (
              <motion.g initial={{ opacity: 0 }} animate={seen ? { opacity: 1 } : undefined} transition={{ delay: reduced ? 0 : 1.1, duration: 0.4 }}>
                <line x1={x(median)} x2={x(median)} y1={TOP - 6} y2={TOP + plot.plotH} stroke="var(--foreground)" strokeOpacity={0.45} strokeDasharray="3 3" />
                <text
                  x={x(median)}
                  y={TOP - 11}
                  textAnchor={x(median) < 50 ? "start" : x(median) > w - 50 ? "end" : "middle"}
                  className="fill-muted-foreground text-xs"
                >
                  Median {Math.round(median)}
                </text>
              </motion.g>
            )}

            {/* Hit areas: a whole column, taller and wider than its dots. */}
            {plot.cols.map((c, ci) =>
              c.sites.length ? (
                <rect key={ci} x={ci * plot.colW} y={0} width={plot.colW} height={plot.h} fill="transparent" onPointerEnter={() => setHover(ci)} />
              ) : null,
            )}
          </svg>
        )}

        <AnimatePresence>
          {plot && hovered && hover !== null && (
            <motion.div
              key="tip"
              className="pointer-events-none absolute z-10 min-w-40 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
              // It appears where it's needed, then glides from column to column.
              initial={{ opacity: 0, scale: 0.96, left: tipAt.left, top: tipAt.top }}
              animate={{ opacity: 1, scale: 1, left: tipAt.left, top: tipAt.top }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={snappy}
              style={{ x: "-50%", y: "-100%" }}
            >
              <p className="font-medium">
                Score {Math.round(hovered.sites[0].score)}
                {Math.round(hovered.sites.at(-1)!.score) !== Math.round(hovered.sites[0].score) && `–${Math.round(hovered.sites.at(-1)!.score)}`}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · {hovered.sites.length} {hovered.sites.length === 1 ? "Site" : "Sites"}
                </span>
              </p>
              <ul className="mt-1 grid gap-0.5">
                {[...hovered.sites]
                  .reverse()
                  .slice(0, 4)
                  .map((s) => (
                    <li key={s.domain} className="flex justify-between gap-4">
                      <span className="truncate">{s.domain}</span>
                      <span className="tabular text-muted-foreground">{Math.round(s.score)}</span>
                    </li>
                  ))}
                {hovered.sites.length > 4 && <li className="text-muted-foreground">and {hovered.sites.length - 4} more</li>}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Band names, lined up under their part of the scale (a plain legend on phones). */}
      <div className="mt-2 hidden sm:flex">
        {BANDS.map((b, i) => (
          <div key={b.from} className="min-w-0 border-l px-2.5 first:border-l-0 first:pl-0" style={{ width: `${b.to - b.from}%` }}>
            <BandLabel b={b} count={counts[i]} play={seen} />
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:hidden">
        {BANDS.map((b, i) => (
          <BandLabel key={b.from} b={b} count={counts[i]} play={seen} />
        ))}
      </div>
      {plot && plot.per > 1 && <p className="mt-3 text-xs text-muted-foreground">Each dot is up to {plot.per} Sites.</p>}
    </div>
  );
}

function BandLabel({ b, count, play }: { b: (typeof BANDS)[number]; count: number; play: boolean }) {
  return (
    <div className="text-sm">
      <p className="flex items-center gap-1.5 font-medium">
        <span className={`size-2 shrink-0 rounded-full ${b.bg}`} aria-hidden="true" />
        <span className="truncate">{b.verdict}</span>
      </p>
      <p className="mt-0.5 text-muted-foreground tabular">
        {b.from}–{b.to === 100 ? 100 : b.to - 1} ·{" "}
        <NumberFlow value={play ? count : 0} className="text-foreground" /> {count === 1 ? "Site" : "Sites"}
      </p>
    </div>
  );
}
