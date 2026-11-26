import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResultView } from "@/components/ResultView";
import { api } from "@/convex/_generated/api";
import { fmtScore } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ domain: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { domain } = await params;
  const b = await fetchQuery(api.sites.page, { domain: decodeURIComponent(domain) });
  if (!b) return { title: "Not found" };
  const rank = b.positions ? ` · #${b.positions.site} of ${b.positions.siteTotal.toLocaleString()}` : "";
  return {
    title: `${b.domain}: AI-Ready ${fmtScore(b.siteScore)}`,
    description: `How readable ${b.domain} is for AI agents: AI-Ready Score ${fmtScore(b.siteScore)}/100${rank}. Openness to AI crawlers shown separately.`,
    alternates: { canonical: `/site/${b.domain}` },
  };
}

export default async function SitePage({ params }: Props) {
  const { domain } = await params;
  const b = await fetchQuery(api.sites.page, { domain: decodeURIComponent(domain) });
  if (!b) notFound();
  return <ResultView b={b} />;
}
