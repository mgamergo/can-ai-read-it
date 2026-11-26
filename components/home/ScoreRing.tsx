"use client";
import NumberFlow from "@number-flow/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { band } from "@/lib/format";

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

/** A score as a ring that fills to the score while the number rolls up to it, `delay` s after `play`. */
export function ScoreRing({ score, size, stroke = 6, play, delay = 0 }: { score: number; size: number; stroke?: number; play: boolean; delay?: number }) {
  const reduced = useReducedMotion();
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => setStarted(true), delay * 1000);
    return () => clearTimeout(t);
  }, [play, delay]);
  const on = started || !!reduced;
  const b = band(score);
  const r = (size - stroke) / 2;
  const c = size / 2;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`Score ${Math.round(score)} of 100: ${b.verdict}`}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <motion.circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={b.color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: on ? score / 100 : 0, opacity: on ? 1 : 0 }}
          transition={{ pathLength: { type: "spring", duration: 1.6, bounce: 0 }, opacity: { duration: 0.15 } }}
        />
      </svg>
      <NumberFlow
        aria-hidden="true"
        value={on ? Math.round(score) : 0}
        className="font-semibold tracking-tight tabular"
        style={{ fontSize: Math.round(size * 0.3) }}
        transformTiming={{ duration: 1400, easing: EASE_OUT }}
        spinTiming={{ duration: 1400, easing: EASE_OUT }}
      />
    </div>
  );
}
