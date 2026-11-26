import { preloadQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { Leaderboard, type Tab } from "@/components/Leaderboard";
import { api } from "@/convex/_generated/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "Every Site ranked by AI-Ready Score, with separate leaderboards for Homepages and Docs. Openness to AI crawlers shown beside each score.",
  alternates: { canonical: "/leaderboard" },
};

type Props = { searchParams: Promise<{ tab?: string | string[] }> };

/** All three leaderboards: Sites, Homepages and Docs. */
export default async function LeaderboardPage({ searchParams }: Props) {
  const { tab } = await searchParams;
  const initialTab: Tab = tab === "home" || tab === "docs" ? tab : "sites";
  const board = await preloadQuery(api.leaderboard.sites, {});
  return (
    <div className="pt-10 sm:pt-14">
      <Leaderboard board={board} initialTab={initialTab} asPage />
    </div>
  );
}
