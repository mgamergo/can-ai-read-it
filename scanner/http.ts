// Plain-HTTP fetches: zero credits, honest User-Agent, manual redirects so the chain is recorded.
import { gunzipSync } from "node:zlib";
import { USER_AGENT } from "../convex/lib/constants";

export interface FetchRecord {
  url: string;
  finalUrl: string | null;
  status: number | null;
  contentType: string | null;
  headers: Record<string, string>;
  redirects: { url: string; status: number }[];
  error: string | null;
  bytes: number; // bytes read (capped at maxBytes)
  truncated: boolean;
  ms: number;
}

export interface FetchResult {
  rec: FetchRecord;
  body: Buffer | null;
}

const DEFAULT_ACCEPT = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

async function readCapped(res: Response, max: number): Promise<{ buf: Buffer; truncated: boolean }> {
  if (!res.body) return { buf: Buffer.alloc(0), truncated: false };
  const chunks: Buffer[] = [];
  let total = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      return { buf: Buffer.concat(chunks).subarray(0, max), truncated: true };
    }
  }
  return { buf: Buffer.concat(chunks), truncated: false };
}

export function maybeGunzip(buf: Buffer): Buffer {
  if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
    try {
      return gunzipSync(buf);
    } catch {
      return buf;
    }
  }
  return buf;
}

export async function plainFetch(
  url: string,
  o: { accept?: string; timeoutMs?: number; maxBytes?: number; maxRedirects?: number } = {},
): Promise<FetchResult> {
  const rec: FetchRecord = {
    url,
    finalUrl: null,
    status: null,
    contentType: null,
    headers: {},
    redirects: [],
    error: null,
    bytes: 0,
    truncated: false,
    ms: 0,
  };
  const t0 = Date.now();
  let body: Buffer | null = null;
  try {
    let current = url;
    const signal = AbortSignal.timeout(o.timeoutMs ?? 20_000);
    for (let hop = 0; ; hop++) {
      const res = await fetch(current, {
        redirect: "manual",
        signal,
        headers: { "User-Agent": USER_AGENT, Accept: o.accept ?? DEFAULT_ACCEPT, "Accept-Language": "en-US,en;q=0.8" },
      });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc && hop < (o.maxRedirects ?? 10)) {
        rec.redirects.push({ url: current, status: res.status });
        await res.body?.cancel().catch(() => {});
        current = new URL(loc, current).toString();
        continue;
      }
      rec.finalUrl = current;
      rec.status = res.status;
      rec.contentType = res.headers.get("content-type");
      res.headers.forEach((v, k) => {
        if (k !== "set-cookie") rec.headers[k] = v.length > 300 ? v.slice(0, 300) : v;
      });
      const { buf, truncated } = await readCapped(res, o.maxBytes ?? 5_000_000);
      rec.bytes = buf.length;
      rec.truncated = truncated;
      body = buf;
      break;
    }
  } catch (e) {
    const err = e as Error & { cause?: { code?: string; message?: string } };
    rec.error = (err.cause?.code ?? err.cause?.message ?? `${err.name}: ${err.message}`).slice(0, 200);
  }
  rec.ms = Date.now() - t0;
  return { rec, body };
}

export const isHtmlType = (ct: string | null) => !!ct && /html|xml\+xhtml/i.test(ct);
export const looksLikeHtml = (buf: Buffer | string | null) =>
  !!buf && /^\s*(<!doctype html|<html|<head|<body|<!--|<meta|<script)/i.test((typeof buf === "string" ? buf : buf.subarray(0, 1000).toString("utf8")).slice(0, 1000));

/** Bounded-concurrency map. */
export async function pool<T, R>(items: T[], n: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, items.length)) }, worker));
  return out;
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
