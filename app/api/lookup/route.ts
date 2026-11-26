// Sends a Lookup request to Convex. This server route exists because only it knows the visitor's
// IP address (for the per-IP daily limit); it proves itself to Convex with LOOKUP_SHARED_SECRET.
import { ConvexHttpClient } from "convex/browser";
import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";

export const dynamic = "force-dynamic";

function clientIp(req: Request): string {
  const h = req.headers;
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    ""
  );
}

export async function POST(req: Request) {
  const secret = process.env.LOOKUP_SHARED_SECRET;
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!secret || !url) return NextResponse.json({ ok: false, code: "config", message: "Lookups are not configured on this server." }, { status: 500 });
  let body: { domain?: unknown; visibility?: unknown; turnstileToken?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, code: "bad_request", message: "Bad request." }, { status: 400 });
  }
  const domain = typeof body.domain === "string" ? body.domain.slice(0, 300) : "";
  const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken.slice(0, 4096) : "";
  const visibility = body.visibility === "public" || body.visibility === "private" ? body.visibility : undefined;
  if (!domain || !turnstileToken) return NextResponse.json({ ok: false, code: "bad_request", message: "Enter a domain and pass the human check." }, { status: 400 });

  const client = new ConvexHttpClient(url);
  try {
    const result = await client.action(api.lookups.request, { domain, visibility, turnstileToken, ip: clientIp(req), secret });
    return NextResponse.json(result, { status: result.ok ? 200 : 429 });
  } catch {
    return NextResponse.json({ ok: false, code: "error", message: "The Lookup didn't start. Try again in a minute." }, { status: 502 });
  }
}
