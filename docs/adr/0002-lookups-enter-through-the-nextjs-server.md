# Lookups enter through the Next.js server

A Lookup needs the visitor's IP address for the "3 Lookups per IP per day" limit, but a Convex function called from the browser never sees the caller's IP. So the browser posts the Lookup to the Next.js route `/api/lookup`. That route reads the IP from the proxy headers (`cf-connecting-ip`, `x-real-ip`, then `x-forwarded-for`) and calls the public Convex action `lookups:request` together with `LOOKUP_SHARED_SECRET`, a secret that both sides hold. Convex rejects calls without the secret, verifies the Turnstile token itself (the Turnstile secret stays in Convex), and stores only a salted SHA-256 hash of the IP.

We rejected two alternatives:

- **Calling Convex straight from the browser and skipping the per-IP limit.** Turnstile alone doesn't stop one person from spending the whole daily credit limit.
- **Giving Next.js a Convex deploy key so it can call an internal function.** A deploy key can do anything on the deployment, which is far more power than this route needs.

This keeps ADR 0001 intact: every scan and every limit still lives in Convex, and Next.js only forwards the request. The cost is that the IP is only as trustworthy as the proxy in front of Next.js. Behind Dokploy's Traefik (or Cloudflare), the forwarded header is set by the proxy. If the app is ever exposed directly, a visitor could spoof the header and get around the per-IP limit. Turnstile and the global daily credit limit still apply.
