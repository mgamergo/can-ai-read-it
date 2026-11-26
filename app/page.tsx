import { preloadQuery } from "convex/nextjs";
import { EyeChart } from "@/components/EyeChart";
import { Charts, Facts } from "@/components/Findings";
import { Leaderboard } from "@/components/Leaderboard";
import { LookupBox } from "@/components/LookupBox";
import { api } from "@/convex/_generated/api";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [board, stats] = await Promise.all([preloadQuery(api.leaderboard.sites, {}), preloadQuery(api.leaderboard.stats, {})]);
  return (
    <>
      <section className="wrap hero">
        <EyeChart board={board} />
        <div>
          <p className="lede">
            We send a reader to each website the way an AI agent would, and score how much it can <strong>actually retrieve and understand</strong>, from 0 to 100.
          </p>
          <p className="lede" style={{ marginTop: 14 }}>
            Whether a site <strong>allows</strong> AI crawlers is a separate question. We show it next to the score, never inside it.
          </p>
          <LookupBox />
        </div>
      </section>
      <Facts stats={stats} />
      <Leaderboard board={board} />
      <Charts stats={stats} />
    </>
  );
}
