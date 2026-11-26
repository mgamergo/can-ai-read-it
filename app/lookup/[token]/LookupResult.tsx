"use client";
import { useQuery } from "convex/react";
import Link from "next/link";
import { ResultView } from "@/components/ResultView";
import { api } from "@/convex/_generated/api";

/** Live result of a Lookup: updates as the scan moves from free checks to Entry Pages to Deep Pages. */
export function LookupResult({ token }: { token: string }) {
  const r = useQuery(api.lookups.get, { token });
  if (r === undefined) return <div className="wrap progress"><p className="muted">Loading…</p></div>;
  if (r === null)
    return (
      <div className="wrap progress">
        <h1 style={{ fontSize: 48 }}>No result at this link</h1>
        <p className="muted">Check that you copied the whole link.</p>
        <Link className="btn" href="/#lookup">
          Check a site
        </Link>
      </div>
    );
  const working = r.status === "queued" || r.status === "running" || (r.result && !r.result.checkedAt && r.result.status !== "failed");
  return (
    <>
      <div className="wrap" style={{ paddingTop: 8 }}>
        {r.visibility === "private" ? (
          <p className="notice">This is a Private Lookup. It&rsquo;s on no leaderboard or public page; anyone with this link can see it.</p>
        ) : r.sitePublic ? (
          <p className="notice">
            {r.domain} is on the leaderboard. <Link href={`/site/${r.domain}`}>See its public page</Link>.
          </p>
        ) : null}
      </div>
      {working && !r.result?.checkedAt ? (
        <div className="wrap progress" aria-live="polite">
          <h1 style={{ fontSize: "clamp(40px, 7vw, 80px)" }}>{r.domain}</h1>
          <p className="callout blink">Reading it the way an agent would…</p>
          <p className="muted">This takes a minute or two. You can leave this page open; it updates by itself.</p>
        </div>
      ) : r.result ? (
        <ResultView b={r.result} privateResult={r.visibility === "private"} />
      ) : (
        <div className="wrap progress">
          <h1 style={{ fontSize: 48 }}>{r.domain}</h1>
          <p className="notice err">{r.error ?? "This Lookup didn't finish."}</p>
        </div>
      )}
    </>
  );
}
