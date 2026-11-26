import { preloadQuery } from "convex/nextjs";
import { Charts } from "@/components/Findings";
import { Leaderboard } from "@/components/Leaderboard";
import { ReadingScan } from "@/components/ReadingScan";
import { api } from "@/convex/_generated/api";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [board, stats] = await Promise.all([preloadQuery(api.leaderboard.sites, {}), preloadQuery(api.leaderboard.stats, {})]);
  return (
    <>
      <ReadingScan bandClassName="h-60 sm:h-52 border-b">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Can AI read it?</h1>
        <p className="mt-2 max-w-xl text-sm text-pretty text-muted-foreground sm:text-base">
          How much of each website an AI agent can actually retrieve and understand, scored 0 to 100. Whether a site allows AI crawlers is shown next to the score, never inside it.
        </p>
      </ReadingScan>
      <div className="pt-6 sm:pt-8">
        <Leaderboard board={board} />
      </div>
      <Charts stats={stats} />
    </>
  );
}
