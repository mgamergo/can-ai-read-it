"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/lib/dither";
import type { DitherShaderProps } from "@/lib/dither";

// A page of text being read by an agent. Rows of word-shaped strokes fill the band; a thin
// reading beam sweeps across them. Words the beam has passed turn dense and take the brand ink,
// then fade back to sparse grey, so the band always shows a page part-way through being read.
// Shared by `field` (where the dots go) and `colorField` (what colour they are).
const HELPERS = `
float scanWord(vec2 cp, vec2 res) {
  float yTop = res.y - cp.y;
  float lineIdx = floor(yTop / scanPitch);
  float yIn = yTop - lineIdx * scanPitch;
  float stroke = step(1.0, yIn) * step(yIn, 3.0);
  float unit = floor(cp.x / scanLetter);
  float space = step(0.17, hash21(vec2(unit, lineIdx * 7.13 + 1.7)));
  float lineEnd = mix(0.42, 1.0, hash21(vec2(lineIdx, 3.1))) * res.x;
  float blank = step(0.12, hash21(vec2(lineIdx, 9.7)));
  float inLine = step(2.0, cp.x) * step(cp.x, lineEnd);
  float letter = mix(0.72, 1.0, hash21(vec2(unit, lineIdx)));
  return stroke * space * inLine * blank * letter;
}

float scanRead(vec2 cp, vec2 res, float t) {
  float beamX = (fract(t * scanSpeed) * 1.4 - 0.2) * res.x;
  float dx = cp.x - beamX;
  float trail = dx < 0.0 ? exp(dx / (res.x * scanTrail)) : 0.0;
  float halo = exp(-(dx * dx) / 160.0);
  return clamp(max(trail, halo), 0.0, 1.0);
}

float scanBeam(vec2 cp, vec2 res, float t) {
  float beamX = (fract(t * scanSpeed) * 1.4 - 0.2) * res.x;
  float dx = cp.x - beamX;
  return exp(-(dx * dx) / 1.5);
}
`;

const FIELD = `${HELPERS}
float field(vec2 uv, vec2 res, float t) {
  vec2 cp = uv * res;
  float read = scanRead(cp, res, t);
  float words = scanWord(cp, res) * mix(0.28, 0.85, read);
  float beam = scanBeam(cp, res, t) * 0.7;

  // Quiet ground around the title block: 0 inside the measured box, ink returns over
  // scanFeather cells outside it.
  vec2 d = abs((uv - scanBox.xy) * res) - scanBox.zw * res + scanRadius;
  float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - scanRadius;
  float clear = smoothstep(0.0, scanFeather, dist);

  // Thin out towards the bottom so the table below starts clean.
  float edge = smoothstep(0.0, 0.35, uv.y);
  return max(words, beam) * clear * edge;
}
`;

const COLOR_FIELD = `${HELPERS}
vec4 colorField(vec2 uv, vec2 res, float t) {
  vec2 cp = uv * res;
  float read = smoothstep(0.08, 0.55, max(scanRead(cp, res, t), scanBeam(cp, res, t)));
  return mix(paletteColor(0.0), paletteColor(1.0), read);
}
`;

type Box = readonly [number, number, number, number];

/** The text block's box inside the band, as the field reads it: centre in uv (y up), half size as a fraction. */
function useClearBox(section: React.RefObject<HTMLElement | null>, text: React.RefObject<HTMLElement | null>, pad = 20): Box {
  const [box, setBox] = useState<Box>([0.5, 0.5, 0, 0]);
  useEffect(() => {
    const host = section.current;
    const block = text.current;
    if (!(host && block)) return;
    const measure = () => {
      const s = host.getBoundingClientRect();
      const r = block.getBoundingClientRect();
      if (s.width === 0 || s.height === 0) return;
      setBox([
        (r.left - s.left + r.width / 2) / s.width,
        1 - (r.top - s.top + r.height / 2) / s.height,
        (r.width / 2 + pad) / s.width,
        (r.height / 2 + pad) / s.height,
      ]);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    observer.observe(block);
    return () => observer.disconnect();
  }, [section, text, pad]);
  return box;
}

export type ReadingScanProps = Omit<DitherShaderProps, "field" | "colorField" | "uniforms" | "fallback" | "children"> & {
  children: React.ReactNode;
  /** Beam passes per second. Default 0.05 (one pass every 20 s). */
  scanSpeed?: number;
  /** How long words stay "read" behind the beam, as a fraction of the band's width. Default 0.28. */
  trail?: number;
  /** Line height in cells; a multiple of 4 keeps every line on the same Bayer rows. Default 8. */
  pitch?: number;
  /** Extra classes for the band (height, borders). */
  bandClassName?: string;
};

/** A band with the reading-scan dither behind its content. The content block is measured and kept on clear ground. */
export function ReadingScan({
  children,
  scanSpeed = 0.05,
  trail = 0.28,
  pitch = 8,
  palette = ["--dither-paper", "--muted-foreground", "--dither-ink"],
  matrix = "bayer4",
  bandClassName,
  ...props
}: ReadingScanProps) {
  const section = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const box = useClearBox(section, text, 14);
  return (
    <section ref={section} className={`relative isolate overflow-hidden ${bandClassName ?? ""}`}>
      <DitherShader
        {...props}
        className="absolute inset-0 -z-10"
        field={FIELD}
        colorField={COLOR_FIELD}
        palette={palette}
        matrix={matrix}
        stillTime={11.5 / Math.max(scanSpeed / 0.05, 0.01)}
        uniforms={{
          scanBox: box,
          scanFeather: 8,
          scanRadius: 6,
          scanSpeed,
          scanTrail: trail,
          scanPitch: pitch,
          scanLetter: 3,
        }}
        fallback={
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: "var(--dither-paper)",
              backgroundImage:
                "repeating-linear-gradient(to bottom, transparent 0 3px, color-mix(in oklch, var(--muted-foreground) 14%, transparent) 3px 9px, transparent 9px 18px)",
              maskImage: "linear-gradient(to bottom, black 55%, transparent)",
            }}
          />
        }
      />
      <div className="mx-auto flex h-full w-full max-w-6xl items-center px-4 sm:px-6">
        <div ref={text} className="w-fit max-w-2xl">
          {children}
        </div>
      </div>
    </section>
  );
}
