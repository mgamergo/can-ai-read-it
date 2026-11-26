"use client";
import { useConvex } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/convex/_generated/api";
import { LABEL_TEXT } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Turnstile } from "./Turnstile";

type Check = Extract<FunctionReturnType<typeof api.lookups.check>, { ok: true }>;
type Visibility = "public" | "private";

/**
 * The Lookup flow: type a domain → (if the Site isn't ranked yet) choose leaderboard or private →
 * pass Turnstile → the scan starts and you land on its result page.
 */
export function LookupBox({ onStarted }: { onStarted?: () => void }) {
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
      if (j.ok && j.token) {
        onStarted?.();
        router.push(`/lookup/${j.token}`);
      } else {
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
    <div className="grid gap-4">
      <form onSubmit={onCheck} aria-label="Check a site" className="flex gap-2">
        <label htmlFor="domain" className="sr-only">
          Domain
        </label>
        <Input
          id="domain"
          className="h-10 text-base"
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
        <Button type="submit" size="lg" className="h-10 px-4" disabled={busy || !input.trim()}>
          Next
        </Button>
      </form>

      {check && (
        <div className="grid gap-3">
          {ranked ? (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">{check.domain}</span> is already on the leaderboard ({check.label ? LABEL_TEXT[check.label] : ""}).{" "}
              {check.fresh ? "We'll show its scan from the last 30 days, adding a page-by-page check if it doesn't have one yet." : "Its last scan is over 30 days old, so we'll check it again."}
            </p>
          ) : (
            <>
              <p className="text-muted-foreground">
                Should the result for <span className="font-medium text-foreground">{check.domain}</span> join the leaderboard, or stay private?
              </p>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Visibility">
                {(
                  [
                    ["public", "Join the leaderboard", "Gets a public page and a rank, labeled Community."],
                    ["private", "Keep it private", "Only people with the result link can see it."],
                  ] as const
                ).map(([v, title, text]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={visibility === v}
                    onClick={() => setVisibility(v)}
                    className={cn(
                      "rounded-lg border p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      visibility === v ? "border-brand bg-brand/5" : "hover:bg-muted",
                    )}
                  >
                    <span className="block font-medium">{title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{text}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <Turnstile onToken={setToken} />
          <Button size="lg" className="h-10" onClick={onStart} disabled={!ready || busy}>
            {busy ? "Starting…" : `Check ${check.domain}`}
          </Button>
        </div>
      )}
      {error && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** The header button that opens the Lookup flow. */
export function LookupDialog({
  size = "sm",
  variant = "default",
  className = "ml-1 gap-1.5",
  label = "Check a site",
}: {
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "secondary" | "ghost";
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size={size} variant={variant} className={className} />}>
        <SearchIcon />
        {label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Check a site</DialogTitle>
          <DialogDescription>We read it the way an AI agent would and score it from 0 to 100. It takes a minute or two.</DialogDescription>
        </DialogHeader>
        <LookupBox onStarted={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
