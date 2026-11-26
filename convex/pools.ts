// Work pools: concurrency limits plus retry with exponential backoff for every scan.
// Scan actions are idempotent (finished pages are saved and skipped on a retry), so a retry never
// pays twice for the same page. Total parallelism 6 + 3 + 4 + 2 = 15 (free plan limit is 20).
import { Workpool } from "@convex-dev/workpool";
import { components } from "./_generated/api";

const retry = { maxAttempts: 3, initialBackoffMs: 10_000, base: 2 };

export const snapshotPool = new Workpool(components.snapshotPool, {
  maxParallelism: 6,
  retryActionsByDefault: true,
  defaultRetryBehavior: retry,
});
export const featuredPool = new Workpool(components.featuredPool, {
  maxParallelism: 3,
  retryActionsByDefault: true,
  defaultRetryBehavior: retry,
});
export const lookupPool = new Workpool(components.lookupPool, {
  maxParallelism: 4,
  retryActionsByDefault: true,
  defaultRetryBehavior: retry,
});
export const labelPool = new Workpool(components.labelPool, {
  maxParallelism: 2,
  retryActionsByDefault: true,
  defaultRetryBehavior: { maxAttempts: 3, initialBackoffMs: 5_000, base: 2 },
});

export const poolFor = (kind: "snapshot" | "featured" | "lookup") =>
  kind === "snapshot" ? snapshotPool : kind === "featured" ? featuredPool : lookupPool;
