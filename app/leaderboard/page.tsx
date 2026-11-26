import { preloadQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { Leaderboard, type Tab } from "@/components/Leaderboard";
import { RejectedSites } from "@/components/RejectedSites";
import { api } from "@/convex/_generated/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "Every Site ranked by AI-Ready Score, with separate leaderboards for Homepages and Docs. Openness to AI crawlers shown beside each score.",
  alternates: { canonical: "/leaderboard" },
};

type Props = { searchParams: Promise<{ tab?: string | string[] }> };

/** All three leaderboards (Sites, Homepages and Docs), then the Sites that couldn't be scored, in a table of their own. */
export default async function LeaderboardPage({ searchParams }: Props) {
  const { tab } = await searchParams;
  const initialTab: Tab = tab === "home" || tab === "docs" ? tab : "sites";
  const [board, rejected] = await Promise.all([preloadQuery(api.leaderboard.sites, {}), preloadQuery(api.leaderboard.rejected, {})]);
  return (
    <div className="pt-10 sm:pt-14">
      <Leaderboard
        board={board}
        initialTab={initialTab}
        asPage
        note={
          <p className="mt-1 text-sm text-muted-foreground">
            Sites we couldn&rsquo;t score are{" "}
            <a href="#not-ranked" className="font-medium text-foreground underline-offset-4 hover:underline">
              listed separately below
            </a>
            .
          </p>
        }
      />
      <RejectedSites data={rejected} />
    </div>
  );
}
