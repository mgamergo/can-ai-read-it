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
      {/* The headline and intro are the first lines of the page being read: each sits on the 24px line grid. */}
      <ReadingScan bandClassName="border-b pt-6 pb-16 sm:pb-24">
        <h1 data-scan="heading" className="scan-ink w-fit text-3xl leading-[48px] font-semibold tracking-tight sm:text-4xl sm:leading-[48px]">
          Can AI read it?
        </h1>
        <p data-scan="body" className="scan-ink max-w-xl text-[15px] leading-6 text-pretty [--scan-base:var(--muted-foreground)] sm:text-base sm:leading-6">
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
