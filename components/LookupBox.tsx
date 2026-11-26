"use client";
import { useConvex } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { LABEL_TEXT } from "@/lib/format";
import { Turnstile } from "./Turnstile";

type Check = Extract<FunctionReturnType<typeof api.lookups.check>, { ok: true }>;
type Visibility = "public" | "private";

/**
 * The Lookup flow: type a domain → (if the Site isn't ranked yet) choose leaderboard or private →
 * pass Turnstile → the scan starts and you land on its result page.
 */
export function LookupBox() {
  const convex = useConvex();
  const router = useRouter();
  const [input, setInput] = useState("");
  const [check, setCheck] = useState<Check | null>(null);
  const [visibility, setVisibility] = useState<Visibility | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCheck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCheck(null);
    setVisibility(null);
    if (!input.trim()) return;
    setBusy(true);
    try {
      const c = await convex.query(api.lookups.check, { domain: input });
      if (!c.ok) setError(c.code === "excluded" ? "That domain is excluded from the index." : "That doesn't look like a public domain name. Try something like example.com.");
      else if (!c.lookupsEnabled) setError("Lookups are switched off right now. Saved results still load.");
      else setCheck(c);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onStart() {
    if (!check || !token) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: check.domain, visibility: check.ranked ? undefined : visibility, turnstileToken: token }),
      });
      const j = (await r.json()) as { ok: boolean; token?: string; message?: string };
      if (j.ok && j.token) router.push(`/lookup/${j.token}`);
      else {
        setError(j.message ?? "The Lookup didn't start. Try again.");
        setBusy(false);
      }
    } catch {
      setError("Couldn't start the Lookup. Check your connection and try again.");
      setBusy(false);
    }
  }

  const ranked = !!check?.ranked;
  const ready = !!check && !!token && (ranked || !!visibility);

  return (
    <div className="lookup" id="lookup">
      <form onSubmit={onCheck} aria-label="Check a site">
        <label htmlFor="domain" className="sr-only">
          Domain
        </label>
        <input
          id="domain"
          className="field"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="yourcompany.com"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setCheck(null);
          }}
        />
        <button className="btn" type="submit" disabled={busy || !input.trim()}>
          Check a site
        </button>
      </form>

      {check && (
        <div className="choice">
          {ranked ? (
            <p>
              <b>{check.domain}</b> is already on the leaderboard ({check.label ? LABEL_TEXT[check.label] : ""}).{" "}
              {check.fresh ? "We'll show its scan from the last 30 days, and add a page-by-page check if it doesn't have one yet." : "Its last scan is over 30 days old, so we'll check it again."}
            </p>
          ) : (
            <>
              <p>
                <b>Before we look at {check.domain}:</b> should the result join the leaderboard, or stay private?
              </p>
              <div className="choice-opts">
                <button type="button" className="opt" aria-pressed={visibility === "public"} onClick={() => setVisibility("public")}>
                  <b>Join the leaderboard</b>
                  <span>Gets a public page and a rank, labeled Community.</span>
                </button>
                <button type="button" className="opt" aria-pressed={visibility === "private"} onClick={() => setVisibility("private")}>
                  <b>Keep it private</b>
                  <span>Only people with the result link can see it.</span>
                </button>
              </div>
            </>
          )}
          <Turnstile onToken={setToken} />
          <button className="btn" type="button" onClick={onStart} disabled={!ready || busy}>
            {busy ? "Starting…" : `Check ${check.domain}`}
          </button>
        </div>
      )}
      {error && (
        <p className="notice err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
