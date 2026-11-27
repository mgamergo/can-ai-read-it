import { Badge } from "@/components/ui/badge";
import { LABEL_TEXT, OPENNESS_TEXT, PARTS, type Parts, band, fmtPoints, fmtScore, partMax } from "@/lib/format";
import { cn } from "@/lib/utils";

type Openness = keyof typeof OPENNESS_TEXT;

/** A score as a number with a coloured dot for its band. */
export function ScoreValue({ score, className }: { score: number | null | undefined; className?: string }) {
  if (score === null || score === undefined) return <span className={cn("text-muted-foreground tabular", className)}>–</span>;
  const b = band(score);
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-semibold tabular", className)} title={b.verdict}>
      <span className={cn("size-2 rounded-full", b.bg)} aria-hidden="true" />
      {fmtScore(score)}
    </span>
  );
}

/** Four small bars, one per part of the score, each as wide as the points the part is worth. */
export function PartBars({ parts, className }: { parts: Parts | null | undefined; className?: string }) {
  if (!parts) return <span className={cn("block h-1.5", className)} />;
  const bars = PARTS.map((p) => ({ ...p, value: parts[p.key], max: partMax(parts, p.key) })).filter((p) => p.max > 0);
  return (
    <span className={cn("flex h-1.5 gap-0.5", className)} role="img" aria-label={bars.map((b) => `${b.name} ${Math.round(b.value)} of ${fmtPoints(b.max)}`).join(", ")}>
      {bars.map((b) => (
        <span key={b.key} className="relative overflow-hidden rounded-full bg-muted" style={{ flexGrow: b.max }} title={`${b.name}: ${Math.round(b.value)}/${fmtPoints(b.max)}`}>
          <span
            className={cn("absolute inset-y-0 left-0 rounded-full motion-safe:transition-[width] motion-safe:duration-700", band((b.value / b.max) * 100).bg)}
            style={{ width: `${(b.value / b.max) * 100}%` }}
          />
        </span>
      ))}
    </span>
  );
}

const LABEL_STYLE = {
  top1k: "bg-brand/10 text-brand",
  featured: "bg-score-1/15 text-[color-mix(in_oklch,var(--score-1)_55%,var(--foreground))]",
  notable: "bg-score-2/15 text-[color-mix(in_oklch,var(--score-2)_55%,var(--foreground))]",
  community: "bg-score-3/15 text-[color-mix(in_oklch,var(--score-3)_55%,var(--foreground))]",
} as const;

export function LabelBadge({ label }: { label: keyof typeof LABEL_TEXT }) {
  return (
    <Badge variant="secondary" className={cn("border-0 font-medium", LABEL_STYLE[label])}>
      {LABEL_TEXT[label]}
    </Badge>
  );
}

const OPEN_DOT = { open: "bg-score-3", partial: "bg-score-1", closed: "bg-score-0", unknown: "bg-muted-foreground/50" } as const;

export function OpennessBadge({ value, mixed }: { value: Openness | null | undefined; mixed?: boolean }) {
  if (!value) return <span className="text-muted-foreground">–</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1.5 text-sm">
        <span className={cn("size-1.5 rounded-full", OPEN_DOT[value])} aria-hidden="true" />
        {OPENNESS_TEXT[value]}
      </span>
      {mixed && (
        <Badge variant="outline" className="border-score-0/40 text-[11px] text-score-0" title="Homepage and docs give AI bots different answers">
          Mixed
        </Badge>
      )}
    </span>
  );
}
