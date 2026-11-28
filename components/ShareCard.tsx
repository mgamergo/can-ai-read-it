"use client";

import { ArrowUpRightIcon, CheckIcon, CopyIcon, DownloadIcon, LinkIcon, Share2Icon } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SITE_URL } from "@/lib/format";
import { cn } from "@/lib/utils";

const linkButton = buttonVariants({ variant: "outline" });

type Props = {
  domain: string;
  score: string;
  rank: number | null;
  total: number | null;
  /** "icon" for tight spots such as cards: the label is for screen readers only. */
  size?: "default" | "sm" | "icon";
  className?: string;
};

/** "Copied" for a moment after an action succeeds, keyed by which button did it. */
function useFlash() {
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 2000);
    return () => clearTimeout(t);
  }, [done]);
  return [done, setDone] as const;
}

/** A browser feature check that is false on the server, so both render the same buttons. */
const useBrowserHas = (check: () => boolean) =>
  useSyncExternalStore(
    () => () => {},
    check,
    () => false,
  );
const hasShare = () => typeof navigator.share === "function";
const hasCopyImage = () => typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function";

/** A Share button for a Site page: the score card image, plus ways to post, copy or download it. */
export function ShareCard({ domain, score, rank, total, size = "default", className }: Props) {
  const [done, setDone] = useFlash();
  const [error, setError] = useState<string | null>(null);
  const can = { share: useBrowserHas(hasShare), copyImage: useBrowserHas(hasCopyImage) };

  const url = `${SITE_URL}/site/${domain}`;
  const image = `/site/${encodeURIComponent(domain)}/opengraph-image`;
  const file = `${domain}-ai-ready-score.png`;
  const text = `${domain} scores ${score}/100 on the AI-Ready Score${rank && total ? `, #${rank} of ${total.toLocaleString()} sites` : ""}. Can AI read it?`;

  const run = (key: string, action: () => Promise<unknown>) => async () => {
    setError(null);
    try {
      await action();
      setDone(key);
    } catch (e) {
      // Closing the native share sheet rejects with AbortError: not a failure.
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(key === "image" ? "Your browser wouldn't copy the image. Download it instead." : "That didn't work. Try copying the link.");
    }
  };
  const pngBlob = async () => {
    const res = await fetch(image);
    if (!res.ok) throw new Error(`Card image: HTTP ${res.status}`);
    return res.blob();
  };
  // Fetched when the dialog opens: Safari only opens the share sheet straight from the tap, with nothing awaited
  // first. Until the image is ready, or if it fails, More… shares the link alone.
  const [png, setPng] = useState<File | null>(null);
  const prepare = (open: boolean) => {
    if (!open || !can.share || png) return;
    pngBlob()
      .then((blob) => setPng(new File([blob], file, { type: "image/png" })))
      .catch(() => {});
  };
  const nativeShare = () => navigator.share(png && navigator.canShare?.({ files: [png] }) ? { files: [png], text, url } : { text, url });

  const done_ = (key: string) => done === key && <CheckIcon className="text-score-3" />;

  return (
    <Dialog onOpenChange={prepare}>
      <DialogTrigger
        render={
          <Button
            variant={size === "icon" ? "ghost" : "outline"}
            size={size === "icon" ? "icon-sm" : size}
            className={cn(
              "share-cue text-brand hover:text-brand aria-expanded:text-brand",
              size === "icon" ? "bg-brand/10 hover:bg-brand/15 dark:hover:bg-brand/15" : "border-brand/40 dark:border-brand/40",
              className,
            )}
          />
        }
        title={size === "icon" ? `Share ${domain}'s score` : undefined}
      >
        <Share2Icon />
        <span className={size === "icon" ? "sr-only" : undefined}>{size === "icon" ? `Share ${domain}'s score` : "Share"}</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Share {domain}&rsquo;s score</DialogTitle>
          <DialogDescription>This card shows up when you post the link. You can also post the image itself.</DialogDescription>
        </DialogHeader>
        {/* The card is already a sized PNG, so it skips the image optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={`AI-Ready Score card for ${domain}: ${score} out of 100`} width={1200} height={630} className="h-auto w-full rounded-lg border bg-muted" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Button variant="outline" onClick={run("link", () => navigator.clipboard.writeText(url))}>
            {done_("link") || <LinkIcon />}
            {done === "link" ? "Copied" : "Copy link"}
          </Button>
          {can.copyImage && (
            <Button variant="outline" onClick={run("image", () => navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob() })]))}>
              {done_("image") || <CopyIcon />}
              {done === "image" ? "Copied" : "Copy image"}
            </Button>
          )}
          <a href={image} download={file} className={linkButton}>
            <DownloadIcon />
            Download
          </a>
          <a href={`https://x.com/intent/tweet?${new URLSearchParams({ text, url })}`} target="_blank" rel="noopener noreferrer" className={linkButton}>
            Post on X
            <ArrowUpRightIcon />
          </a>
          <a href={`https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`} target="_blank" rel="noopener noreferrer" className={linkButton}>
            LinkedIn
            <ArrowUpRightIcon />
          </a>
          {can.share && (
            <Button variant="outline" onClick={run("share", nativeShare)}>
              <Share2Icon />
              More…
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
