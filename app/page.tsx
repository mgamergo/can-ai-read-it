import { fetchQuery, preloadQuery } from "convex/nextjs";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { LookupDialog } from "@/components/LookupBox";
import { ReadingScan } from "@/components/ReadingScan";
import { Pointers } from "@/components/home/Pointers";
import { ScoreSpread } from "@/components/home/ScoreSpread";
import { TopThree } from "@/components/home/TopThree";
import { WebIn100 } from "@/components/home/WebIn100";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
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
    preloadQuery(api.leaderboard.sites, {}),
    preloadQuery(api.leaderboard.stats, {}),
    fetchQuery(api.settings.publicSettings, {}).catch(() => null),
  ]);
  return (
    <>
      {/* The headline, intro and buttons are the first lines of the page being read: each sits on the 24px line grid. */}
      <ReadingScan bandClassName="border-b pt-10 pb-16 sm:pt-14 sm:pb-24">
        <h1 data-scan="heading" className="scan-ink w-fit text-4xl leading-[48px] font-semibold tracking-tight sm:text-5xl sm:leading-[72px]">
          Can AI read it?
        </h1>
        <p data-scan="body" className="scan-ink max-w-xl text-[15px] leading-6 text-pretty [--scan-base:var(--muted-foreground)] sm:text-base sm:leading-6">
          How much of each website an AI agent can actually retrieve and understand, scored 0 to 100. Whether a site allows AI crawlers is shown next to the score, never inside it.
        </p>
        <div data-scan="box" className="mt-6 flex h-12 w-fit items-center gap-2">
          <Link href="/leaderboard" className={cn(buttonVariants({ size: "lg" }), "gap-1.5 px-4")}>
            See the leaderboard
            <ArrowRightIcon />
          </Link>
          {/* On phones the header's own "Check a site" button is right above, so one button is enough here. */}
          <span className="hidden sm:contents">
            <LookupDialog size="lg" variant="outline" className="gap-1.5 bg-background px-4" label="Check your site" />
          </span>
        </div>
      </ReadingScan>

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
