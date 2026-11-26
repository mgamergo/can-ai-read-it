/** The mark: a tumbling-E optotype from an eye chart, in a cobalt tile. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#2335f5" />
      <path d="M16 16h32v8H24v4h20v8H24v4h24v8H16z" fill="#ffffff" />
    </svg>
  );
}
