import { preloadQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { Charts } from "@/components/Findings";
import { api } from "@/convex/_generated/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Findings",
  description: "What we found reading the top sites the way an AI agent does: JavaScript-only text, llms.txt, which AI bots get blocked, and which docs platforms read best.",
  alternates: { canonical: "/findings" },
};

/** Every chart. */
export default async function FindingsPage() {
  const stats = await preloadQuery(api.leaderboard.stats, {});
  return (
    <div className="pt-10 sm:pt-14">
      <Charts stats={stats} asPage />
    </div>
  );
}
