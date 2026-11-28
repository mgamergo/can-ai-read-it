import { fetchQuery, preloadQuery } from "convex/nextjs";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { LookupDialog } from "@/components/LookupBox";
import { GitHubIcon } from "@/components/GitHubIcon";
import { ReadingScan } from "@/components/ReadingScan";
import { Pointers } from "@/components/home/Pointers";
import { ScoreSpread } from "@/components/home/ScoreSpread";
import { TopThree } from "@/components/home/TopThree";
import { WebIn100 } from "@/components/home/WebIn100";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { REPO_URL } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function SectionHead({ eyebrow, title, body, id }: { eyebrow: string; title: string; body?: string; id: string }) {
  return (
    <div className="mb-8 max-w-2xl">
      <p className="text-sm font-medium text-brand">{eyebrow}</p>
      <h2 id={id} className="mt-1 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        {title}
      </h2>
      {body && <p className="mt-2 text-pretty text-muted-foreground">{body}</p>}
    </div>
  );
}

/** The landing page: the reading-scan hero, the top three, two findings, and the way in to the rest. */
export default async function Home() {
  const [board, stats, settings] = await Promise.all([
    preloadQuery(api.leaderboard.home, {}),
    preloadQuery(api.leaderboard.stats, {}),
    fetchQuery(api.settings.publicSettings, {}).catch(() => null),
  ]);
  return (
    <>
      <section className="border-b">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-16">
          <div>
            <h1 className="text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">Can AI read it?</h1>
            <p className="mt-3 max-w-xl text-[15px] leading-6 text-pretty text-muted-foreground sm:text-base">
              How much of each website an AI agent can actually retrieve and understand, scored 0 to 100. Whether a site allows AI crawlers is shown next to the score, never inside it.
            </p>
            <div className="mt-6 flex items-center gap-2">
              <Link href="/leaderboard" className={cn(buttonVariants({ size: "lg" }), "gap-1.5 px-4")}>
                See the leaderboard
                <ArrowRightIcon />
              </Link>
              {/* On phones the header's own "Check a site" button is right above, so one button is enough here. */}
              <span className="hidden sm:contents">
                <LookupDialog size="lg" variant="outline" className="gap-1.5 px-4" label="Check your site" />
              </span>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ size: "lg", variant: "ghost" }), "gap-1.5 px-3 text-muted-foreground")}
              >
                <GitHubIcon className="size-4" />
                GitHub
              </a>
            </div>
          </div>
          <ReadingScan className="h-56 sm:h-64 lg:h-72" />
        </div>
      </section>

      <div className="mt-16 sm:mt-20">
        <TopThree board={board} />
      </div>

      <section aria-labelledby="spread-title" className="mx-auto mt-24 max-w-6xl px-4 sm:mt-32 sm:px-6">
        <SectionHead
          id="spread-title"
          eyebrow="The spread"
          title="Where every Site lands"
          body="One dot per Site on the leaderboard, placed by its AI-Ready Score. Hover or tap a column to see who's in it."
        />
        <ScoreSpread board={board} />
      </section>

      <section aria-labelledby="web100-title" className="mx-auto mt-24 max-w-6xl px-4 sm:mt-32 sm:px-6">
        <SectionHead id="web100-title" eyebrow="If the web were 100 sites" title="What an AI agent runs into" />
        <WebIn100 stats={stats} />
      </section>

      <section aria-labelledby="more-title" className="mx-auto mt-24 max-w-6xl px-4 sm:mt-32 sm:px-6">
        <SectionHead id="more-title" eyebrow="Go deeper" title="Every table, every chart, and how it's all measured" />
        <Pointers weights={settings?.scoreWeights} />
      </section>
    </>
  );
}
