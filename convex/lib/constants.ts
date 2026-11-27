// Shared constants. Pure module: safe to import from queries, mutations, actions and Next.js.
import { DEFAULT_WEIGHTS } from "./scoring";

export const PUBLIC_HOST = "canaireadit.mgamergo.space";
export const USER_AGENT = `CanAIReadIt/1.0 (+https://${PUBLIC_HOST})`;

/** Where a Site came from. Shown as the row label on the leaderboards. */
export const SITE_LABELS = ["top1k", "featured", "notable", "community"] as const;
export type SiteLabel = (typeof SITE_LABELS)[number];
export const LABEL_TEXT: Record<SiteLabel, string> = {
  top1k: "Top 1k",
  featured: "Featured",
  notable: "Notable",
  community: "Community",
};

/** Separate credit limits from SPEC.md. Each Firecrawl call is charged to exactly one. */
export const BUDGETS = ["snapshot", "featured", "lookup", "testing"] as const;
export type Budget = (typeof BUDGETS)[number];

export const DEFAULT_SETTINGS = {
  lookupsEnabled: true,
  lookupDailyCreditLimit: 300,
  lookupsPerIpPerDay: 3,
  lookupMaxPages: 10,
  featuredMaxPages: 25,
  reuseDays: 30,
  budgetLimits: { snapshot: 2000, featured: 1250, lookup: 4500, testing: 1300 } as Record<Budget, number>,
  industryModel: "google/gemma-3-12b-it",
  removalRequestUrl: "https://github.com/OWNER/can-ai-read-it/issues/new?template=removal.md",
  scoreWeights: DEFAULT_WEIGHTS,
};

/**
 * Fixed industry list (ADR 0003): the 20 categories of the curated Site list, plus "Other" for
 * Sites outside it. Sites on the list take its industry; the OpenRouter model labels the rest and
 * must answer with exactly one of these.
 */
export const INDUSTRIES = [
  "AI & Machine Learning",
  "Developer Tools & Platforms",
  "Cloud, Hosting & Infrastructure",
  "Data, Databases & Analytics",
  "Cybersecurity & Identity",
  "SaaS & Productivity",
  "Fintech & Payments",
  "E-commerce & Retail",
  "Marketing, Ads & Growth",
  "News & Publishing",
  "Media, Entertainment & Streaming",
  "Social, Communication & Messaging",
  "Consumer Tech & Hardware",
  "Telecom & Networking",
  "Gaming",
  "Education",
  "Government & Public Sector",
  "Healthcare & Life Sciences",
  "Travel, Mobility & Automotive",
  "Food, Grocery & Delivery",
  "Other",
] as const;
export type Industry = (typeof INDUSTRIES)[number];

export const FEATURED_CATEGORIES = [
  "Agent sandboxes",
  "AI labs & APIs",
  "AI coding tools",
  "Dev platforms & frameworks",
  "Docs-heavy APIs",
] as const;

export const DAY_MS = 24 * 60 * 60 * 1000;
/** UTC day key, e.g. "2026-11-26". Daily Lookup limits reset at 00:00 UTC. */
export const dayKey = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
