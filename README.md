<img src="assets/icon.svg" width="64" height="64" alt="">

# Can AI Read It?

A public index that scores how readable websites are for AI agents (the **AI-Ready Score**, 0–100), and reports each site's stated willingness to be read by AI crawlers (**Openness**) separately. Live at `canaireadit.mgamergo.space`.

- What every term means: [`GLOSSARY.md`](GLOSSARY.md)
- How scoring works: [`METHODOLOGY.md`](METHODOLOGY.md) (also at `/methodology`)
- Product spec: [`docs/SPEC.md`](docs/SPEC.md) · Architecture decisions: [`docs/adr/`](docs/adr/) · Build-time choices: [`docs/DECISIONS-LOG.md`](docs/DECISIONS-LOG.md)

## How it fits together

```
Browser ──► Next.js (Dokploy, this repo's Dockerfile)
              │  pages read Convex queries; /api/lookup forwards Lookups with the visitor's IP
              ▼
           Convex Cloud: database, scans, credit ledger, limits, secrets, scheduling
              │  work pools: snapshotPool · featuredPool · lookupPool · labelPool
              ├──► plain HTTP (free): robots.txt, llms.txt, sitemap, markdown negotiation, docs discovery
              ├──► Firecrawl v2 (credits): /scrape for Entry and Deep Pages, /map for picking Deep Pages
              └──► OpenRouter: one industry label per Site (google/gemma-3-12b-it)
```

| Folder | What's in it |
|---|---|
| `convex/` | Schema, scans, credits, Snapshot / Featured / Lookup, queries. `convex/lib/` is pure logic shared with Next.js and the tests: scoring, robots, Deep Page selection, domains, exclusions. |
| `scanner/` | Node-only scanning code (plain HTTP, HTML analysis with cheerio, Firecrawl client), used by `"use node"` actions. |
| `app/`, `components/`, `lib/` | The Next.js frontend: Tailwind CSS v4, shadcn/ui (`components/ui`, Base UI), Recharts charts, Motion and NumberFlow for animation, and Geist. Pages: `/` (landing), `/leaderboard`, `/findings`, `/methodology`, `/site/[domain]`. The landing page's sections are in `components/home/`. |
| `lib/dither/` | The dithercn engine. `components/ReadingScan.tsx` is the dithered page being read beside the home page headline, a custom `DitherShader` field. The agent skill that explains the engine lives in `.agents/skills/dithercn` (and `.claude/skills/dithercn`). |
| `tests/` | Vitest unit tests: robots parsing, scoring, the Site score formula, Deep Page selection, domains. |

## Setup

Requirements: Node 20.9+ (Node 22 recommended), a Convex account, a Firecrawl key, an OpenRouter key.

```bash
npm install
npx convex dev            # first run: log in and pick the project; writes .env.local
```

Set the Convex env vars once per deployment (dev and prod each have their own):

```bash
npx convex env set FIRECRAWL_API_KEY   <key>
npx convex env set OPENROUTER_API_KEY  <key>
npx convex env set TURNSTILE_SECRET_KEY 1x0000000000000000000000000000000AA   # Cloudflare's test secret; real one in prod
npx convex env set LOOKUP_SHARED_SECRET <long random string>
```

Add to `.env.local` for Next.js (see `.env.example`):

```
LOOKUP_SHARED_SECRET=<same value as in Convex>
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA   # Cloudflare's always-pass test site key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Seed the settings document and the 50 drafted Featured Sites (this scans nothing):

```bash
npx convex run seed:all
```

Run it:

```bash
npx convex dev     # terminal 1: pushes functions on save
npm run dev        # terminal 2: http://localhost:3000
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`.

## Environment variables

| Where | Name | What |
|---|---|---|
| Convex | `FIRECRAWL_API_KEY` | Firecrawl v2 key |
| Convex | `OPENROUTER_API_KEY` | OpenRouter key for industry labels |
| Convex | `TURNSTILE_SECRET_KEY` | Turnstile secret (test: `1x0000000000000000000000000000000AA`) |
| Convex | `LOOKUP_SHARED_SECRET` | Shared with Next.js; proves Lookup requests come from our server (ADR 0002) |
| Next.js (build arg + runtime) | `NEXT_PUBLIC_CONVEX_URL` | The Convex deployment URL (`https://<name>.convex.cloud`) |
| Next.js (build arg) | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key (test: `1x00000000000000000000AA`) |
| Next.js (build arg) | `NEXT_PUBLIC_SITE_URL` | Public URL, for OG images, canonical links and the sitemap |
| Next.js (runtime) | `LOOKUP_SHARED_SECRET` | Same value as in Convex |

## Running scans (owner only)

Every scan command is an internal Convex function: it runs only with your deploy credentials, never from the website. Each prints its **credit limit** before anything is spent, then waits 15 seconds, so you can cancel.

| What | Command | Budget | Credit limit |
|---|---|---|---|
| **Pilot** (50 Sites sampled across the list) | `npx convex run snapshot:start '{"limit":50,"pilot":true}'` | testing (1,300) | 150 (limit × 3); expect ~65–75 |
| **Full Snapshot** (all 1,200 Sites on `lists/companies-curated.csv`) | `npx convex run snapshot:start` | snapshot (2,000) | what's left of the snapshot budget; expect ~1,500–1,700 |
| **Featured scan** (all enabled Featured Sites, ≤25 pages each) | `npx convex run featured:start` | featured (1,250) | what's left of the featured budget |
| Stop a Snapshot / Featured scan | `npx convex run snapshot:cancel` · `npx convex run featured:cancel` | | |
| Progress, budgets and Firecrawl balance | `npx convex run admin:status` | | |

Shortcuts: `npm run scan:pilot`, `npm run scan:snapshot`, `npm run scan:featured`, `npm run scan:status`.

The JSON quoting above is for bash/zsh. On Windows, the npm scripts are the easiest route (they handle the quoting).

Optional arguments: `maxCredits` lowers the cap of a single run (`'{"limit":50,"pilot":true,"maxCredits":80}'`). `snapshot:start` also takes `domains` for an explicit list (the smoke test used this) and `source: "tranco"` to build the list from Tranco instead of the curated CSV, and `featured:start` takes `domains` to scan only some Featured Sites.

**The Site list** is `lists/companies-curated.csv` (ADR 0003). After editing it, run `npm run list:curated` to regenerate `convex/lib/curatedList.ts`, then deploy. `npx convex run industry:applyList` gives Sites already in the database the list's industries (no Firecrawl credits).

Other owner commands:

```bash
npx convex run lookups:adminLookup '{"domain":"example.com","visibility":"private","maxPages":10}'  # Lookup without Turnstile (testing budget)
npx convex run rescore:all                  # recompute every score from stored raw results: 0 credits
npx convex run industry:labelMissing        # label Sites that have no industry yet
npx convex run sites:setHidden '{"domain":"example.com","hidden":true}'   # removal request
npx convex run credits:settleStale          # settle reservations left by a crashed action
```

### Credit limits

All limits live in the `settings` document and are enforced in code (`convex/credits.ts`). Every Firecrawl call is reserved before it's sent, and the reservation is refused if it would cross a limit. Every call is recorded in the `creditLedger` table.

| Budget | Limit | Used by |
|---|---|---|
| `snapshot` | 2,000 | the full Snapshot |
| `featured` | 1,250 | Featured scans |
| `lookup` | 4,500, and at most 300 per UTC day | visitor Lookups |
| `testing` | 1,300 | the pilot, smoke tests, owner Lookups |

The ~2,300 unallocated credits are in no budget, so nothing can spend them unless you change `settings.budgetLimits`.

## Managing it from the Convex dashboard

There are no admin pages. In the dashboard ([dashboard.convex.dev](https://dashboard.convex.dev)) → Data:

- **`settings`** (one document): `lookupsEnabled` (the Lookup switch), `lookupDailyCreditLimit`, `lookupsPerIpPerDay`, `lookupMaxPages`, `featuredMaxPages`, `reuseDays`, `budgetLimits`, `industryModel`, `removalRequestUrl`.
- **`sites`**: set `hidden: true` to take a Site off the leaderboards (removal requests), and `industryOverride` to correct an industry label.
- **`featuredSites`**: add rows, or set `enabled: false`.
- **`blockedDomains`**: extra exclusions for Lookups and Snapshots (`domain`, `reason`).
- **`creditLedger`** / **`creditTotals`**: every Firecrawl call, and the running totals.

## Deploying on Dokploy

1. **Convex production:** `npx convex deploy` (creates the prod deployment), then set the four Convex env vars on prod (`npx convex env set --prod …`, or in the dashboard), then `npx convex run --prod seed:all`.
2. **Turnstile:** create a widget for `canaireadit.mgamergo.space` in Cloudflare and use its real site key and secret.
3. **Dokploy:** create an *Application* from this repo with the **Dockerfile** build type.
   - Build args: `NEXT_PUBLIC_CONVEX_URL` (prod URL), `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (real key), `NEXT_PUBLIC_SITE_URL=https://canaireadit.mgamergo.space`.
   - Runtime env: `NEXT_PUBLIC_CONVEX_URL`, `LOOKUP_SHARED_SECRET`.
   - Port 3000; the image has a health check on `/methodology`.
4. **Domain:** add `canaireadit.mgamergo.space` in Dokploy (HTTPS through Traefik), and point DNS at the VPS. The per-IP Lookup limit trusts the proxy's `X-Forwarded-For` / `CF-Connecting-IP`, so don't expose the container directly (ADR 0002).

To build the image locally: `docker build -t can-ai-read-it --build-arg NEXT_PUBLIC_CONVEX_URL=… --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=… .`

## Open-sourcing

The repo holds no secrets: `.env*` and `data/` are gitignored, and keys live in Convex. Before publishing, pick a licence for the code and the dataset, and replace the placeholder `removalRequestUrl`.
