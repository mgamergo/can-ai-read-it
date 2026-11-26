"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DitherShader, useFrameLoop, usePrefersReducedMotion } from "@/lib/dither";
import type { DitherShaderProps, ShaderUniformValue } from "@/lib/dither";

// A page being read by an agent. The band is one page column: the real headline is its heading
// and the real intro is its first paragraph, and dithered lines of body text carry on after each
// line of it and down the rest of the page, on the same line grid. A reading beam sweeps across
// the whole column. Everything it passes, dithered words and the real headline alike, turns the
// brand ink and then fades back. The beam position is computed here in JS and shared with the
// shader (a uniform) and with the HTML text (a CSS variable), so the two never drift apart.
//
// All geometry is in CSS pixels, measured from the band, so it holds at any device pixel ratio.
// Helpers are shared by `field` (where the dots go) and `colorField` (what colour they are).
const HELPERS = `
vec2 scanPx(vec2 uv) {
  return vec2(uv.x * scanBand.x, (1.0 - uv.y) * scanBand.y);
}

float scanWord(vec2 px, vec2 res) {
  float y = px.y - scanGrid;
  float lineIdx = floor(y / scanLine);
  // Every stroke is exactly two cell rows, snapped to the cell grid, so lines look alike at any
  // device pixel ratio (a cell is not always a whole number of CSS pixels).
  float cellPx = scanBand.y / res.y;
  float row = floor(px.y / cellPx);
  float strokeRow = floor((scanGrid + lineIdx * scanLine + scanLine * 0.4) / cellPx);
  float stroke = step(strokeRow, row) * step(row, strokeRow + 1.0);
  float x = px.x - scanCol.x;
  float unit = floor(x / 9.0);
  float space = step(0.17, hash21(vec2(unit, lineIdx * 7.13 + 1.7)));
  float lineEnd = mix(0.5, 1.0, hash21(vec2(lineIdx, 3.1))) * (scanCol.y - scanCol.x);
  float paragraphBreak = step(0.12, hash21(vec2(lineIdx, 9.7)));
  // Whole lines only: a line that would run past the bottom of the band isn't started.
  float fits = step((lineIdx + 1.0) * scanLine + scanGrid, scanBand.y - 8.0);
  float inLine = step(0.0, x) * step(x, lineEnd) * step(0.0, y) * fits;
  float letter = mix(0.72, 1.0, hash21(vec2(unit, lineIdx)));
  return stroke * space * inLine * paragraphBreak * letter;
}

float scanRead(vec2 px) {
  float dx = px.x - scanBeam;
  float trail = dx < 0.0 ? exp(dx / scanTrail) : 0.0;
  float halo = exp(-(dx * dx) / 900.0);
  return clamp(max(trail, halo), 0.0, 1.0);
}

float scanBeamLine(vec2 px) {
  float dx = px.x - scanBeam;
  float lastBottom = scanGrid + floor((scanBand.y - 8.0 - scanGrid) / scanLine) * scanLine;
  float inColumn = step(scanCol.x - 4.0, px.x) * step(px.x, scanCol.y + 4.0) * step(scanGrid, px.y) * step(px.y, lastBottom);
  return exp(-(dx * dx) / 6.0) * inColumn;
}

// 0 inside a real line of text (plus a little air), 1 a few pixels outside it.
float scanHole(vec4 r, vec2 px) {
  float d = max(max(r.x - px.x, px.x - r.z), max(r.y - px.y, px.y - r.w));
  return smoothstep(0.0, 5.0, d);
}
`;

const FIELD = `${HELPERS}
float field(vec2 uv, vec2 res, float t) {
  vec2 px = scanPx(uv);
  float read = scanRead(px);
  float words = scanWord(px, res) * mix(0.28, 0.85, read);
  float beam = scanBeamLine(px) * 0.75;
  float clear = scanHole(scanR0, px) * scanHole(scanR1, px) * scanHole(scanR2, px) * scanHole(scanR3, px)
              * scanHole(scanR4, px) * scanHole(scanR5, px) * scanHole(scanR6, px) * scanHole(scanR7, px)
              * scanHole(scanR8, px) * scanHole(scanR9, px);
  return max(words, beam) * clear;
}
`;

const COLOR_FIELD = `${HELPERS}
vec4 colorField(vec2 uv, vec2 res, float t) {
  vec2 px = scanPx(uv);
  float read = smoothstep(0.08, 0.55, max(scanRead(px), scanBeamLine(px)));
  return mix(paletteColor(0.0), paletteColor(1.0), read);
}
`;

const MAX_LINES = 10;
const NO_RECT = [-1000, -1000, -1000, -1000] as const;
type Rect = readonly [number, number, number, number];

interface Geometry {
  band: readonly [number, number];
  col: readonly [number, number];
  grid: number;
  rects: Rect[];
  /** Each real-text element and its left edge in the band, for the beam highlight. */
  inks: { el: HTMLElement; left: number }[];
}

/** Where the beam is (px from the band's left edge) after `time` seconds. Starts just left of the column. */
const beamAt = (time: number, speed: number, col: readonly [number, number]) => {
  const width = col[1] - col[0];
  const phase = time * speed - Math.floor(time * speed);
  return col[0] + (phase * 1.3 - 0.1) * width;
};

/**
 * Measures the page column and every line of real text in it. A `data-scan="heading"` element
 * takes its whole row; a `data-scan="body"` element clears each of its lines to its ragged end,
 * so dithered words carry on after it; a `data-scan="box"` element (a row of buttons) clears just
 * its own box and isn't read by the beam.
 */
function measure(section: HTMLElement, column: HTMLElement, block: HTMLElement, line: number): Geometry | null {
  const s = section.getBoundingClientRect();
  if (s.width === 0 || s.height === 0) return null;
  const c = column.getBoundingClientRect();
  const cs = getComputedStyle(column);
  const colLeft = c.left - s.left + parseFloat(cs.paddingLeft);
  const colRight = c.right - s.left - parseFloat(cs.paddingRight);
  const grid = block.getBoundingClientRect().top - s.top;
  const rects: Rect[] = [];
  const inks: Geometry["inks"] = [];
  for (const el of block.querySelectorAll<HTMLElement>("[data-scan]")) {
    const r = el.getBoundingClientRect();
    if (el.dataset.scan === "box") {
      // Controls (buttons, links): clear their own box and let dithered words run on past it.
      rects.push([r.left - s.left - 8, r.top - s.top - 4, r.right - s.left + 14, r.bottom - s.top + 4]);
      continue;
    }
    inks.push({ el, left: r.left - s.left });
    if (el.dataset.scan === "heading") {
      rects.push([colLeft - 8, r.top - s.top - 2, colRight + 8, r.bottom - s.top + 2]);
      continue;
    }
    // One rect per line of text: group the fragments of a line by their row on the grid.
    const range = document.createRange();
    range.selectNodeContents(el);
    const rows = new Map<number, { l: number; r: number }>();
    for (const f of range.getClientRects()) {
      if (f.width === 0) continue;
      const row = Math.floor((f.top + f.height / 2 - s.top - grid) / line);
      const cur = rows.get(row);
      rows.set(row, { l: Math.min(cur?.l ?? Infinity, f.left - s.left), r: Math.max(cur?.r ?? -Infinity, f.right - s.left) });
    }
    for (const [row, { l, r: right }] of [...rows.entries()].sort((a, b) => a[0] - b[0])) {
      const top = grid + row * line;
      rects.push([l - 6, top, right + 12, top + line]);
    }
  }
  return { band: [s.width, s.height], col: [colLeft, colRight], grid, rects: rects.slice(0, MAX_LINES), inks };
}

export type ReadingScanProps = Omit<DitherShaderProps, "field" | "colorField" | "uniforms" | "fallback" | "children"> & {
  /** The page's real text. Mark the headline `data-scan="heading"`, paragraphs `data-scan="body"` and controls `data-scan="box"`. */
  children: React.ReactNode;
  /** Beam passes per second. Default 0.05 (one pass every 20 s). */
  scanSpeed?: number;
  /** How long text stays "read" behind the beam, as a fraction of the column width. Default 0.3. */
  trail?: number;
  /** The line grid in CSS pixels; give the real text the same line height. Default 24. */
  line?: number;
  /** Extra classes for the band (borders, spacing). */
  bandClassName?: string;
};

export function ReadingScan({
  children,
  scanSpeed = 0.05,
  trail = 0.3,
  line = 24,
  palette = ["--dither-paper", "--muted-foreground", "--dither-ink"],
  matrix = "bayer4",
  bandClassName,
  ...props
}: ReadingScanProps) {
  const section = useRef<HTMLElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const block = useRef<HTMLDivElement>(null);
  // The reduced-motion frame: the beam just past the intro's line ends, so the real text shows the read state.
  const stillTime = 11.1 / Math.max(scanSpeed / 0.05, 0.01);
  const [geo, setGeo] = useState<Geometry | null>(null);

  useEffect(() => {
    const host = section.current;
    const col = column.current;
    const text = block.current;
    if (!(host && col && text)) return;
    const update = () => setGeo(measure(host, col, text, line));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    observer.observe(text);
    document.fonts?.ready.then(update).catch(() => {});
    return () => observer.disconnect();
  }, [line]);

  // One uniforms object per layout. The beam is written into it in place every frame, which the
  // shader reads on its next draw without a React render.
  const uniforms = useMemo(() => {
    // Until the first measurement, the grid starts below the band so no words are drawn.
    const g = geo ?? { band: [1, 1] as const, col: [0, 1] as const, grid: 1e6, rects: [] };
    const u: Record<string, ShaderUniformValue> = {
      scanBand: g.band,
      scanCol: g.col,
      scanGrid: g.grid,
      scanLine: line,
      scanTrail: Math.max(1, trail * (g.col[1] - g.col[0])),
      scanBeam: beamAt(stillTime, scanSpeed, g.col),
    };
    for (let i = 0; i < MAX_LINES; i++) u[`scanR${i}`] = g.rects[i] ?? NO_RECT;
    return u;
  }, [geo, line, trail, stillTime, scanSpeed]);
  const uniformsRef = useRef(uniforms);
  useEffect(() => {
    uniformsRef.current = uniforms;
  }, [uniforms]);

  /** Puts the beam in the shader and in the HTML text. */
  const placeBeam = useCallback(
    (time: number) => {
      if (!geo) return;
      const x = beamAt(time, scanSpeed, geo.col);
      uniformsRef.current.scanBeam = x;
      const trailPx = trail * (geo.col[1] - geo.col[0]) * 1.1;
      for (const { el, left } of geo.inks) {
        el.style.setProperty("--beam", `${x - left}px`);
        el.style.setProperty("--trail", `${trailPx}px`);
      }
    },
    [geo, scanSpeed, trail],
  );
  useFrameLoop(placeBeam, { target: section, stillTime });
  // Under reduced motion the loop draws its one still frame before the text is measured, so
  // place the beam on the text again once the layout is known.
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    if (reducedMotion) placeBeam(stillTime);
  }, [reducedMotion, placeBeam, stillTime]);

  return (
    <section ref={section} className={`relative isolate overflow-hidden ${bandClassName ?? ""}`}>
      <DitherShader
        {...props}
        className="absolute inset-0 -z-10"
        field={FIELD}
        colorField={COLOR_FIELD}
        palette={palette}
        matrix={matrix}
        stillTime={stillTime}
        uniforms={uniforms}
        fallback={
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: "var(--dither-paper)",
              backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${line * 0.375}px, color-mix(in oklch, var(--muted-foreground) 14%, transparent) ${line * 0.375}px ${line * 0.625}px, transparent ${line * 0.625}px ${line}px)`,
              maskImage: "linear-gradient(to bottom, transparent 30%, black 45%, black 70%, transparent)",
            }}
          />
        }
      />
      <div ref={column} className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div ref={block}>{children}</div>
      </div>
    </section>
  );
}
