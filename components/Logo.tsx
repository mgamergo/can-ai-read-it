/** The mark: a tumbling-E optotype from an eye chart, in the brand colour. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <rect width="64" height="64" rx="16" className="fill-brand" />
      <path d="M16 16h32v8H24v4h20v8H24v4h24v8H16z" className="fill-background" />
    </svg>
  );
}
