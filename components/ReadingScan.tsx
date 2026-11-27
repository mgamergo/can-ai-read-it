"use client";

import { DitherShader } from "@/lib/dither";
import type { DitherShaderProps } from "@/lib/dither";
import { cn } from "@/lib/utils";

// A web page as an AI agent reads it. A dithered browser window holds a typical page: a nav bar,
// a heading and body text, a sidebar ad and a cookie banner over the bottom. A reading beam moves
// down the page. Body text it has passed turns the brand ink, and each piece of clutter dissolves
// as the beam reaches it, so what's left is the text the agent keeps. Then the page fades back
// in and the read starts over.
//
// Everything is laid out in whole cells from the top left, so strokes stay one or two cells thick
// at any size and device pixel ratio. `pageCell` returns (tone, brand) for one cell: the field uses
// the tone, the colorField the brand amount, so the two always agree on what a cell is.
const HELPERS = `
float pageBox(vec2 c, vec4 r) {
  return step(r.x, c.x) * step(c.x, r.z) * step(r.y, c.y) * step(c.y, r.w);
}

float pageEdge(vec2 c, vec4 r) {
  return pageBox(c, r) * (1.0 - pageBox(c, r + vec4(1.0, 1.0, -1.0, -1.0)));
}

float pageBeamY(float t, float rows) {
  return mix(9.0, rows + 2.0, clamp(fract(t / pageCycle) / 0.72, 0.0, 1.0));
}

// 0 before the beam reaches row y, 1 once it's past; everything resets over the last part of the cycle.
float pageRead(float y, float t, float rows) {
  float reset = smoothstep(0.86, 1.0, fract(t / pageCycle));
  return smoothstep(y, y + 8.0, pageBeamY(t, rows)) * (1.0 - reset);
}

void pageTake(inout vec2 acc, float tone, float brand) {
  if (tone > acc.x) acc = vec2(tone, brand);
}

vec2 pageCell(vec2 uv, vec2 res, float t) {
  float cols = floor(res.x);
  float rows = floor(res.y);
  vec2 c = floor(vec2(uv.x * res.x, (1.0 - uv.y) * res.y));
  float m = 6.0;
  float mainRight = floor(cols * 0.64);
  vec2 acc = vec2(0.0);

  // Browser chrome: the window, its toolbar, three buttons and the address bar. It never changes.
  float chrome = pageEdge(c, vec4(0.0, 0.0, cols - 1.0, rows - 1.0));
  chrome = max(chrome, pageBox(c, vec4(1.0, 7.0, cols - 2.0, 7.0)));
  for (int i = 0; i < 3; i++) {
    float x = 3.0 + float(i) * 3.0;
    chrome = max(chrome, pageBox(c, vec4(x, 3.0, x + 1.0, 4.0)));
  }
  chrome = max(chrome, pageEdge(c, vec4(14.0, 2.0, floor(cols * 0.62), 5.0)));
  pageTake(acc, chrome * 0.5, 0.0);

  // Clutter. Each piece dissolves (its tone falls, so the dither thins out) once the beam reaches it.
  float navTop = 13.0;
  float nav = pageBox(c, vec4(m, navTop, m + 9.0, navTop + 2.0));
  for (int i = 0; i < 4; i++) {
    float right = cols - m - float(i) * 9.0;
    nav = max(nav, pageBox(c, vec4(right - 4.0, navTop + 1.0, right, navTop + 2.0)));
  }
  pageTake(acc, nav * 0.6 * (1.0 - pageRead(navTop, t, rows)), 0.0);

  // A sidebar ad: a frame around a soft dithered "image", kept clear of the cookie banner.
  float adTop = 21.0;
  vec4 ad = vec4(mainRight + 5.0, adTop, cols - m, min(adTop + floor(rows * 0.36), rows - 21.0));
  float adImage = pageBox(c, ad + vec4(2.0, 2.0, -2.0, -2.0)) * (0.12 + 0.4 * fbm(c * 0.07));
  float adAlive = 1.0 - pageRead(adTop, t, rows);
  pageTake(acc, max(pageEdge(c, ad) * 0.55, adImage) * adAlive, 0.0);

  vec4 banner = vec4(m - 2.0, rows - 16.0, cols - m + 2.0, rows - 5.0);
  float bannerAlive = 1.0 - pageRead(banner.y, t, rows);
  float bannerInk = pageEdge(c, banner) * 0.6;
  bannerInk = max(bannerInk, pageBox(c, vec4(banner.x + 4.0, banner.y + 4.0, floor(cols * 0.5), banner.y + 4.0)) * 0.5);
  bannerInk = max(bannerInk, pageBox(c, vec4(banner.x + 4.0, banner.y + 7.0, floor(cols * 0.38), banner.y + 7.0)) * 0.5);
  bannerInk = max(bannerInk, pageBox(c, vec4(banner.z - 16.0, banner.y + 4.0, banner.z - 4.0, banner.y + 7.0)) * 0.7);
  pageTake(acc, bannerInk * bannerAlive, 0.0);
  // The banner covers the text under it until it's gone.
  float uncovered = 1.0 - pageBox(c, banner) * bannerAlive;

  // The content the agent keeps: a heading, then lines of body text with ragged ends and paragraph breaks.
  float headTop = 21.0;
  float heading = pageBox(c, vec4(m, headTop, m + floor((mainRight - m) * 0.78), headTop + 2.0));
  float headRead = pageRead(headTop, t, rows);
  pageTake(acc, heading * mix(0.6, 1.0, headRead) * uncovered, headRead);

  float y = c.y - 29.0;
  float line = floor(y / 6.0);
  float lineTop = 29.0 + line * 6.0;
  float x = c.x - m;
  float stroke = step(0.0, y) * step(mod(y, 6.0), 1.0);
  float space = step(0.2, hash21(vec2(floor(x / 3.0), line * 7.13 + 1.7)));
  float lineEnd = mix(0.55, 1.0, hash21(vec2(line, 3.1))) * (mainRight - m);
  float paragraphBreak = step(0.15, hash21(vec2(line, 9.7)));
  float fits = step(lineTop + 2.0, rows - 5.0);
  float words = stroke * space * paragraphBreak * fits * step(0.0, x) * step(x, lineEnd);
  float lineRead = pageRead(lineTop, t, rows);
  pageTake(acc, words * mix(0.45, 0.95, lineRead) * uncovered, lineRead);

  // The beam: one bright row with a short glow above it, over the page below the toolbar.
  float beamY = pageBeamY(t, rows);
  float inside = pageBox(c, vec4(1.0, 8.0, cols - 2.0, rows - 2.0));
  float beam = step(abs(c.y - floor(beamY)), 0.5) * inside;
  float glow = c.y < beamY ? exp((c.y - beamY) / 3.0) * 0.3 * inside : 0.0;
  pageTake(acc, max(beam * 0.95, glow), 1.0);

  return acc;
}
`;

const FIELD = `${HELPERS}
float field(vec2 uv, vec2 res, float t) {
  return pageCell(uv, res, t).x;
}
`;

const COLOR_FIELD = `${HELPERS}
vec4 colorField(vec2 uv, vec2 res, float t) {
  return mix(paletteColor(0.0), paletteColor(1.0), smoothstep(0.1, 0.6, pageCell(uv, res, t).y));
}
`;

export type ReadingScanProps = Omit<DitherShaderProps, "field" | "colorField" | "uniforms" | "fallback"> & {
  /** Seconds for one full read of the page, including the fade back. Default 16. */
  cycle?: number;
};

/** A decorative dithered web page being read by an agent. Give it a size (height) through `className`. */
export function ReadingScan({
  cycle: cycleProp = 16,
  palette = ["--dither-paper", "--muted-foreground", "--dither-ink"],
  className,
  ...props
}: ReadingScanProps) {
  // The shader divides by the cycle, so keep it positive.
  const cycle = Math.max(1, cycleProp);
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <DitherShader
        {...props}
        className="absolute inset-0"
        field={FIELD}
        colorField={COLOR_FIELD}
        palette={palette}
        uniforms={{ pageCycle: cycle }}
        // Under reduced motion: halfway down, with the nav and the ad gone and the banner still up.
        stillTime={cycle * 0.42}
        fallback={
          <div
            className="absolute inset-0 border"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, transparent 0 15px, color-mix(in oklch, var(--muted-foreground) 18%, transparent) 15px 18px)",
              maskImage: "linear-gradient(to bottom, transparent 15%, black 30%, black 70%, transparent)",
            }}
          />
        }
      />
    </div>
  );
}
