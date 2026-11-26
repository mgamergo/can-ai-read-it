"use client";
import { type Preloaded, usePreloadedQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

type StatsQ = typeof api.leaderboard.stats;

const fmtPct = (n: number) => `${Math.round(n)}%`;

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const m = window.matchMedia(REDUCED);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** True once the element has scrolled into view, so chart animations play where people see them. */
function useInView<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

/** A number that counts up once when it comes into view. */
function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const reduced = useReducedMotion();
  const [ref, seen] = useInView<HTMLSpanElement>();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen || reduced) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setShown(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, reduced, value]);
  return (
    <span ref={ref} className="tabular">
      <span aria-hidden="true">
        {Math.round(reduced ? value : shown)}
        {suffix}
      </span>
      <span className="sr-only">
        {Math.round(value)}
        {suffix}
      </span>
    </span>
  );
}

/** Headline numbers for the Snapshot. */
export function Facts({ stats }: { stats: Preloaded<StatsQ> }) {
  const s = usePreloadedQuery(stats);
  if (!s.n) return null;
  const who = s.population === "snapshot" ? `of the top ${s.n.toLocaleString()} sites` : `of the ${s.n.toLocaleString()} sites checked so far`;
  const facts = [
    { value: s.headline.needsJsPct, text: `${who} show less than half their homepage text without JavaScript.` },
    { value: s.headline.blocksAnyAiBotPct, text: "block at least one AI crawler in robots.txt. That's Openness; it never changes a score." },
    { value: s.headline.llmsTxtPct, text: "publish a valid llms.txt on their homepage or docs." },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {facts.map((f) => (
        <Card key={f.text} size="sm" className="gap-2">
          <CardContent>
            <p className="text-4xl font-semibold tracking-tight">
              <CountUp value={f.value} suffix="%" />
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ChartCard({ id, title, description, children, className }: { id?: string; title: string; description: string; children: React.ReactNode; className?: string }) {
  return (
    <Card id={id} className={cn("min-w-0 scroll-mt-20", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** Renders the chart only once it is on screen, so Recharts' entry animation is seen. */
function LazyChart({ height, children }: { height: number; children: (animate: boolean) => React.ReactNode }) {
  const reduced = useReducedMotion();
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} style={{ minHeight: height }}>
      {seen ? children(!reduced) : null}
    </div>
  );
}


/** Tooltip rows as "■ Label  42%". */
function pctFormatter(config: ChartConfig) {
  function PctRow(value: unknown, name: unknown, item: { color?: string; payload?: { fill?: string } }) {
    const key = String(name);
    return (
      <div className="flex w-full min-w-36 items-center gap-2">
        <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: item.color ?? item.payload?.fill }} />
        <span className="text-muted-foreground">{config[key]?.label ?? key}</span>
        <span className="ml-auto font-medium tabular text-foreground">{Math.round(Number(value))}%</span>
      </div>
    );
  }
  return PctRow;
}

// Allowed is a quiet neutral so the blocking stands out; it fills each bar to 100%.
const botConfig = {
  blocked: { label: "Blocked", color: "var(--chart-1)" },
  partial: { label: "Partly blocked", color: "var(--chart-2)" },
  allowed: { label: "Allowed", theme: { light: "oklch(0.9 0.01 264)", dark: "oklch(0.34 0.012 264)" } },
} satisfies ChartConfig;

/** Keeps legend items in the order the bars are stacked (Recharts sorts them alphabetically by default). */
const stackOrder =
  (keys: string[]) =>
  (item: { dataKey?: unknown }): number =>
    keys.indexOf(String(item.dataKey));

const llmsConfig = {
  valid: { label: "Valid llms.txt", color: "var(--chart-1)" },
  invalid: { label: "Present, not valid", color: "var(--chart-2)" },
} satisfies ChartConfig;

const singleConfig = { value: { label: "Value", color: "var(--chart-1)" } } satisfies ChartConfig;

/** Every chart. On its own page (`asPage`) the title is the page's h1 and an empty index says so. */
export function Charts({ stats, asPage = false }: { stats: Preloaded<StatsQ>; asPage?: boolean }) {
  const s = usePreloadedQuery(stats);
  const Heading = asPage ? "h1" : "h2";
  if (!s.n)
    return asPage ? (
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Findings</h1>
        <p className="mt-2 text-muted-foreground">Nothing to chart yet: the first Snapshot hasn&rsquo;t run.</p>
      </section>
    ) : null;

  const bots = [...s.bots]
    .sort((a, b) => b.blockedPct + b.partialPct - (a.blockedPct + a.partialPct) || a.token.localeCompare(b.token))
    .slice(0, 12)
    .map((b) => ({
      token: b.token,
      blocked: b.blockedPct,
      partial: b.partialPct,
      // Homepages whose robots.txt couldn't be read are left out of `known`, so the three parts add up to 100%.
      allowed: b.known ? Math.max(0, Math.round((100 - b.blockedPct - b.partialPct) * 10) / 10) : 0,
    }));
  const llms = [
    { surface: "Homepages", valid: s.llms.homepages.valid, invalid: s.llms.homepages.invalid },
    { surface: "Docs", valid: s.llms.docs.valid, invalid: s.llms.docs.invalid },
  ];
  const js = s.js.map((b) => ({ bucket: b.to >= 1 ? `${Math.round(b.from * 100)}%+` : `<${Math.round(b.to * 100)}%`, value: b.pct, count: b.count }));
  const industries = s.byIndustry.map((b) => ({ name: b.industry, value: b.avg ?? 0, count: b.count }));
  const platforms = s.platforms.map((p) => ({ name: p.platform, value: p.avg, count: p.count }));
  const barsHeight = (n: number) => Math.max(120, n * 30 + 20);

  return (
    <section id="findings" aria-labelledby="f-title" className={cn("mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-6", !asPage && "mt-20")}>
      <div className="mb-5">
        <Heading id="f-title" className={cn("font-semibold tracking-tight", asPage ? "text-3xl sm:text-4xl" : "text-xl")}>
          What we found
        </Heading>
        <p className={cn("text-muted-foreground", asPage ? "mt-2" : "mt-1 text-sm")}>
          {s.population === "snapshot" ? `Across ${s.snapshotName ?? "the Snapshot"}: ${s.n.toLocaleString()} Sites, hidden ones included.` : `Across all ${s.n.toLocaleString()} Sites checked so far.`}
        </p>
      </div>
      <Facts stats={stats} />
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        <ChartCard id="bots" title="Who gets turned away" description={`What the robots.txt on each of ${s.openness.n.toLocaleString()} homepages tells each AI bot. Sites we couldn't score still count here.`}>
          <LazyChart height={barsHeight(bots.length) + 30}>
            {(animate) => (
              <ChartContainer config={botConfig} className="aspect-auto w-full" style={{ height: barsHeight(bots.length) + 30 }}>
                <BarChart data={bots} layout="vertical" margin={{ left: 4, right: 16 }} barCategoryGap={6}>
                  <CartesianGrid horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="token" width={184} tickLine={false} axisLine={false} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={pctFormatter(botConfig)} />} />
                  <ChartLegend content={<ChartLegendContent />} itemSorter={stackOrder(["blocked", "partial", "allowed"])} />
                  <Bar dataKey="blocked" maxBarSize={22} stackId="a" fill="var(--color-blocked)" isAnimationActive={animate} animationDuration={900} />
                  <Bar dataKey="partial" maxBarSize={22} stackId="a" fill="var(--color-partial)" isAnimationActive={animate} animationDuration={900} animationBegin={200} />
                  <Bar dataKey="allowed" maxBarSize={22} stackId="a" fill="var(--color-allowed)" radius={[0, 4, 4, 0]} isAnimationActive={animate} animationDuration={900} animationBegin={400} />
                </BarChart>
              </ChartContainer>
            )}
          </LazyChart>
        </ChartCard>

        <div className="grid gap-3">
          <ChartCard id="llms-txt" title="llms.txt: docs lead, homepages lag" description="Share of each Surface with an llms.txt file.">
            <LazyChart height={150}>
              {(animate) => (
                <ChartContainer config={llmsConfig} className="aspect-auto h-[150px] w-full">
                  <BarChart data={llms} layout="vertical" margin={{ left: 4, right: 16 }} barCategoryGap={10}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="surface" width={84} tickLine={false} axisLine={false} />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={pctFormatter(llmsConfig)} />} />
                    <ChartLegend content={<ChartLegendContent />} itemSorter={stackOrder(["valid", "invalid"])} />
                    <Bar dataKey="valid" maxBarSize={22} stackId="a" fill="var(--color-valid)" isAnimationActive={animate} animationDuration={900} />
                    <Bar dataKey="invalid" maxBarSize={22} stackId="a" fill="var(--color-invalid)" radius={[0, 4, 4, 0]} isAnimationActive={animate} animationDuration={900} animationBegin={200} />
                  </BarChart>
                </ChartContainer>
              )}
            </LazyChart>
          </ChartCard>

          <ChartCard id="javascript" title="How much text needs JavaScript" description="Homepages by the share of their text that is there without JavaScript. Left: almost nothing. Right: fully readable as plain HTML.">
            <LazyChart height={190}>
              {(animate) => (
                <ChartContainer config={{ value: { label: "Homepages", color: "var(--chart-1)" } }} className="aspect-auto h-[190px] w-full">
                  <BarChart data={js} margin={{ top: 20, left: 0, right: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="bucket" tickLine={false} axisLine={false} />
                    <YAxis hide domain={[0, "dataMax"]} />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={pctFormatter({ value: { label: "Homepages" } })} />} />
                    <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={animate} animationDuration={900}>
                      <LabelList dataKey="value" position="top" className="fill-foreground" fontSize={11} formatter={(v) => fmtPct(Number(v))} />
                    </Bar>
                  </BarChart>
                </ChartContainer>
              )}
            </LazyChart>
          </ChartCard>
        </div>

        <ChartCard id="industries" title="Score by industry" description="Average Site score per industry.">
          <LazyChart height={barsHeight(industries.length)}>
            {(animate) => (
              <ChartContainer config={{ ...singleConfig, value: { label: "Average score", color: "var(--chart-1)" } }} className="aspect-auto w-full" style={{ height: barsHeight(industries.length) }}>
                <BarChart data={industries} layout="vertical" margin={{ left: 4, right: 36 }} barCategoryGap={6}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="name" width={150} tickLine={false} axisLine={false} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                  <Bar dataKey="value" fill="var(--color-value)" radius={4} maxBarSize={22} isAnimationActive={animate} animationDuration={900}>
                    <LabelList dataKey="value" position="right" className="fill-foreground" fontSize={12} formatter={(v) => Math.round(Number(v))} />
                  </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </LazyChart>
        </ChartCard>

        <div className="grid gap-3">
          <ChartCard id="docs-platforms" title="Which docs platforms read best" description="Average Docs score by platform, across every Site with docs.">
            {platforms.length ? (
              <LazyChart height={barsHeight(platforms.length)}>
                {(animate) => (
                  <ChartContainer config={{ value: { label: "Average Docs score", color: "var(--chart-1)" } }} className="aspect-auto w-full" style={{ height: barsHeight(platforms.length) }}>
                    <BarChart data={platforms} layout="vertical" margin={{ left: 4, right: 36 }} barCategoryGap={6}>
                      <XAxis type="number" domain={[0, 100]} hide />
                      <YAxis type="category" dataKey="name" width={130} tickLine={false} axisLine={false} />
                      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                      <Bar dataKey="value" fill="var(--color-value)" radius={4} maxBarSize={22} isAnimationActive={animate} animationDuration={900}>
                        <LabelList dataKey="value" position="right" className="fill-foreground" fontSize={12} formatter={(v) => Math.round(Number(v))} />
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                )}
              </LazyChart>
            ) : (
              <p className="text-sm text-muted-foreground">No docs scored yet.</p>
            )}
          </ChartCard>

          <ChartCard id="mixed" title="Mixed signals" description="Sites whose homepage and docs give AI bots different answers.">
            <p className="text-4xl font-semibold tracking-tight">
              <CountUp value={s.mixed.count} />
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              of {s.mixed.ofWithDocs} Sites with docs ({fmtPct(s.mixed.pct)}). Openness is never averaged, so these get a Mixed badge instead.
            </p>
            {s.mixed.examples.length > 0 && (
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                {s.mixed.examples.map((d) => (
                  <Link key={d} href={`/site/${d}`} className="underline-offset-4 hover:underline">
                    {d}
                  </Link>
                ))}
              </p>
            )}
          </ChartCard>
        </div>
      </div>
    </section>
  );
}
