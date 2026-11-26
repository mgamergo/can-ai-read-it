"use client";
import { useQuery } from "convex/react";
import Link from "next/link";
import { ResultView } from "@/components/ResultView";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";

/** Live result of a Lookup: updates as the scan moves from free checks to Entry Pages to Deep Pages. */
export function LookupResult({ token }: { token: string }) {
  const r = useQuery(api.lookups.get, { token });
  if (r === undefined) return <div className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground sm:px-6">Loading…</div>;
  if (r === null)
    return (
      <div className="mx-auto grid max-w-6xl justify-items-start gap-4 px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">No result at this link</h1>
        <p className="text-muted-foreground">Check that you copied the whole link.</p>
        <Link href="/leaderboard" className={buttonVariants()}>
          Back to the leaderboard
        </Link>
      </div>
    );
  const working = r.status === "queued" || r.status === "running" || (r.result && !r.result.checkedAt && r.result.status !== "failed");
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {r.visibility === "private" ? (
          <p className="rounded-lg border bg-muted/40 px-4 py-2.5 text-sm">This is a Private Lookup. It&rsquo;s on no leaderboard or public page; anyone with this link can see it.</p>
        ) : r.sitePublic ? (
          <p className="rounded-lg border bg-muted/40 px-4 py-2.5 text-sm">
            {r.domain} is on the leaderboard.{" "}
            <Link href={`/site/${r.domain}`} className="font-medium underline underline-offset-4">
              See its public page
            </Link>
            .
          </p>
        ) : null}
      </div>
      {working && !r.result?.checkedAt ? (
        <div className="mx-auto grid max-w-6xl gap-3 px-4 py-16 sm:px-6" aria-live="polite">
          <h1 className="text-4xl font-semibold tracking-tight break-words">{r.domain}</h1>
          <p className="text-lg motion-safe:animate-pulse">Reading it the way an agent would…</p>
          <p className="text-muted-foreground">This takes a minute or two. You can leave this page open; it updates by itself.</p>
        </div>
      ) : r.result ? (
        <ResultView b={r.result} privateResult={r.visibility === "private"} />
      ) : (
        <div className="mx-auto grid max-w-6xl gap-3 px-4 py-16 sm:px-6">
          <h1 className="text-4xl font-semibold tracking-tight">{r.domain}</h1>
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-destructive">{r.error ?? "This Lookup didn't finish."}</p>
        </div>
      )}
    </>
  );
}
