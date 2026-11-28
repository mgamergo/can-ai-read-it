<img src="assets/icon.svg" width="64" height="64" alt="">

# Can AI Read It?

**How AI-ready is the web?** Can AI Read It? scores 1,200 of the world's top websites on how much of each site an AI agent can actually retrieve and understand. Browse the leaderboard, compare industries, or type in any domain to see its score.

**Live at [cari.mgamergo.space](https://cari.mgamergo.space)**

Every site gets two numbers, kept apart on purpose:

- **AI-Ready Score** (0–100): how readable the site is for an agent. It checks `llms.txt`, Markdown versions of pages, content that only appears with JavaScript, structured data, page clutter and more.
- **Openness**: whether the site's `robots.txt` lets AI crawlers in. It is shown next to the score and never changes it, so a site that blocks AI but is easy to read still scores well.

## Features

- **Leaderboard** of 1,200 curated top websites, filterable by industry, with separate boards for Homepages and Docs.
- **Site pages** at `/site/<domain>` with the full breakdown: each check, its weight, and what to fix.
- **Lookups**: score any domain on demand, protected by Cloudflare Turnstile, per-IP limits and a daily credit cap.
- **Findings**: charts on which AI bots get turned away, who has `llms.txt`, how much text needs JavaScript, and how industries and docs platforms compare.
- **Share cards**: every listed site has an Open Graph score card, ready to post.
- **Open dataset**: the whole snapshot as [CSV](https://cari.mgamergo.space/dataset/snapshot.csv) or [JSON](https://cari.mgamergo.space/dataset/snapshot.json).
- **Open methodology**: [`METHODOLOGY.md`](METHODOLOGY.md) (also at [`/methodology`](https://cari.mgamergo.space/methodology)) explains every check and weight. The code in [`convex/lib/scoring.ts`](convex/lib/scoring.ts) is the source of truth.

## How it works

```
Browser ──► Next.js (Docker image from this repo)
              │  pages read Convex queries; /api/lookup forwards Lookups with the visitor's IP
              ▼
           Convex: database, scans, credit ledger, limits, secrets, scheduling
              │  work pools: snapshotPool · featuredPool · lookupPool · labelPool
              ├──► plain HTTP (free): robots.txt, llms.txt, sitemap, markdown negotiation, docs discovery
              ├──► Firecrawl v2 (credits): /scrape for Entry and Deep Pages, /map for picking Deep Pages
              └──► OpenRouter: one industry label per Site (google/gemma-3-12b-it)
```

Each Entry Page is read twice: once over plain HTTP, the way a simple agent fetches a page (no JavaScript), and once through [Firecrawl](https://firecrawl.dev), the way a capable agent does. The gap between the two shows how much of a site is lost without a browser.

### Built with

[Next.js](https://nextjs.org) 16 · [Convex](https://convex.dev) · [Firecrawl](https://firecrawl.dev) · [OpenRouter](https://openrouter.ai) · Tailwind CSS v4 · [shadcn/ui](https://ui.shadcn.com) (Base UI) · Recharts · Motion · NumberFlow · Geist · Vitest

### Project layout

| Folder | What's in it |
|---|---|
| `convex/` | Schema, scans, credits, Snapshot / Featured / Lookup, queries. `convex/lib/` is pure logic shared with Next.js and the tests: scoring, robots parsing, Deep Page selection, domains, exclusions. |
| `scanner/` | Node-only scanning code (plain HTTP, HTML analysis with cheerio, the Firecrawl client), used by `"use node"` actions. |
| `app/`, `components/`, `lib/` | The frontend. Pages: `/`, `/leaderboard`, `/findings`, `/methodology`, `/site/[domain]`. The home page's sections are in `components/home/`. |
| `lib/dither/` | The dithercn engine behind the dithered visuals, such as `components/ReadingScan.tsx` on the home page. |
| `lists/` | `companies-curated.csv`, the 1,200 Sites in the Snapshot ([ADR 0003](docs/adr/0003-the-snapshot-list-is-a-curated-csv.md)). |
| `tests/` | Vitest unit tests: robots parsing, scoring, the Site score formula, Deep Page selection, domains. |
| `docs/` | The product spec, architecture decision records and the decisions log. |

The vocabulary (Site, Surface, Entry Page, Deep Page, Openness…) is defined in [`GLOSSARY.md`](GLOSSARY.md). Design decisions are in [`docs/adr/`](docs/adr/) and [`docs/DECISIONS-LOG.md`](docs/DECISIONS-LOG.md).

## Running it locally

You need Node 20.9+ (22 recommended), a [Convex](https://convex.dev) account, a [Firecrawl](https://firecrawl.dev) API key and an [OpenRouter](https://openrouter.ai) API key.

```bash
git clone https://github.com/mgamergo/can-ai-read-it.git
cd can-ai-read-it
npm install
npx convex dev            # first run: log in and create a project; this writes .env.local
```

Set the Convex environment variables (dev and prod deployments each have their own):

```bash
npx convex env set FIRECRAWL_API_KEY    <key>
npx convex env set OPENROUTER_API_KEY   <key>
npx convex env set TURNSTILE_SECRET_KEY 1x0000000000000000000000000000000AA   # Cloudflare's test secret
npx convex env set LOOKUP_SHARED_SECRET <long random string>
```

Add the Next.js variables to `.env.local` (see [`.env.example`](.env.example)):

```
LOOKUP_SHARED_SECRET=<same value as in Convex>
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA   # Cloudflare's always-pass test key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Seed the settings document and the Featured Sites (this scans nothing and spends no credits):

```bash
npx convex run seed:all
```

Then run both halves:

```bash
npx convex dev     # terminal 1: pushes Convex functions on save
npm run dev        # terminal 2: http://localhost:3000
```

The leaderboard stays empty until you run a scan (below).

### Checks

```bash
npm run typecheck
npm run lint
npm test
```

## Environment variables

| Where | Name | What |
|---|---|---|
| Convex | `FIRECRAWL_API_KEY` | Firecrawl v2 key |
| Convex | `OPENROUTER_API_KEY` | OpenRouter key for industry labels |
| Convex | `TURNSTILE_SECRET_KEY` | Turnstile secret (test: `1x0000000000000000000000000000000AA`) |
| Convex | `LOOKUP_SHARED_SECRET` | Shared with Next.js; proves Lookup requests come from your server ([ADR 0002](docs/adr/0002-lookups-enter-through-the-nextjs-server.md)) |
| Next.js (build + runtime) | `NEXT_PUBLIC_CONVEX_URL` | The Convex deployment URL (`https://<name>.convex.cloud`) |
| Next.js (build) | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key (test: `1x00000000000000000000AA`) |
| Next.js (build) | `NEXT_PUBLIC_SITE_URL` | Public URL, for OG images, canonical links and the sitemap |
| Next.js (runtime) | `LOOKUP_SHARED_SECRET` | Same value as in Convex |

## Running scans

Scans are internal Convex functions: they run only with your deployment's credentials, never from the website. Each one prints its **credit limit** before anything is spent, then waits 15 seconds so you can cancel.

| What | Command | Budget |
|---|---|---|
| **Pilot**: 50 Sites sampled across the list | `npm run scan:pilot` | `testing` |
| **Full Snapshot**: all 1,200 Sites in `lists/companies-curated.csv` | `npm run scan:snapshot` | `snapshot` |
| **Featured scan**: all enabled Featured Sites, up to 25 pages each | `npm run scan:featured` | `featured` |
| Stop a scan | `npx convex run snapshot:cancel` · `npx convex run featured:cancel` | |
| Progress, budgets and Firecrawl balance | `npm run scan:status` | |

As a guide, the pilot uses about 65–75 Firecrawl credits and a full Snapshot about 1,500–1,700.

The npm scripts wrap `npx convex run …` and handle the JSON quoting, which also makes them the easiest route on Windows. To pass options, call Convex directly (bash/zsh quoting):

- `maxCredits` lowers the cap of a single run: `npx convex run snapshot:start '{"limit":50,"pilot":true,"maxCredits":80}'`
- `snapshot:start` takes `domains` for an explicit list, or `source: "tranco"` to build the list from [Tranco](https://tranco-list.eu) instead of the curated CSV.
- `featured:start` takes `domains` to scan only some Featured Sites.

**Changing the Site list:** edit `lists/companies-curated.csv`, run `npm run list:curated` to regenerate `convex/lib/curatedList.ts`, and deploy. `npx convex run industry:applyList` gives Sites already in the database the list's industries (no credits).

Other maintenance commands:

```bash
npx convex run lookups:adminLookup '{"domain":"example.com","visibility":"private","maxPages":10}'  # a Lookup without Turnstile
npx convex run rescore:all                  # recompute every score from stored raw results (0 credits)
npx convex run industry:labelMissing        # label Sites that have no industry yet
npx convex run sites:setHidden '{"domain":"example.com","hidden":true}'   # handle a removal request
npx convex run credits:settleStale          # settle reservations left by a crashed action
```

### Credit limits

Every Firecrawl call is reserved before it's sent and refused if it would cross its budget's limit (`convex/credits.ts`). Every call is recorded in the `creditLedger` table. The limits live in the `settings` document; the seeded defaults are:

| Budget | Limit | Used by |
|---|---|---|
| `snapshot` | 2,000 | the full Snapshot |
| `featured` | 1,250 | Featured scans |
| `lookup` | 4,500, and at most 300 per UTC day | visitor Lookups |
| `testing` | 1,300 | the pilot, smoke tests and `adminLookup` |

### Configuration

There are no admin pages; everything is a document in the Convex dashboard → Data:

- **`settings`** (one document): `lookupsEnabled` (turns Lookups on or off), `lookupDailyCreditLimit`, `lookupsPerIpPerDay`, `lookupMaxPages`, `featuredMaxPages`, `reuseDays`, `budgetLimits`, `industryModel`, `removalRequestUrl`.
- **`sites`**: `hidden: true` takes a Site off the leaderboards; `industryOverride` corrects an industry label.
- **`featuredSites`**: add rows, or set `enabled: false`.
- **`blockedDomains`**: extra exclusions for Lookups and Snapshots (`domain`, `reason`).
- **`creditLedger`** / **`creditTotals`**: every Firecrawl call, and the running totals.

## Deploying

The backend runs on Convex; the frontend is a standalone Next.js server in a Docker image, which runs on any container host (the live site uses [Dokploy](https://dokploy.com)).

1. **Convex:** `npx convex deploy` creates the production deployment. Set the four Convex env vars on it (`npx convex env set --prod …`), then run `npx convex run --prod seed:all`.
2. **Turnstile:** create a widget for your domain in Cloudflare and use its real site key and secret.
3. **Image:** build from the [`Dockerfile`](Dockerfile).
   - Build args: `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SITE_URL`.
   - Runtime env: `NEXT_PUBLIC_CONVEX_URL`, `LOOKUP_SHARED_SECRET`.
   - It listens on port 3000, with a health check on `/methodology`.
4. **Proxy:** serve it behind a reverse proxy with HTTPS. The per-IP Lookup limit trusts `X-Forwarded-For` / `CF-Connecting-IP`, so don't expose the container directly ([ADR 0002](docs/adr/0002-lookups-enter-through-the-nextjs-server.md)).

```bash
docker build -t can-ai-read-it \
  --build-arg NEXT_PUBLIC_CONVEX_URL=https://<name>.convex.cloud \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key> \
  --build-arg NEXT_PUBLIC_SITE_URL=https://<your domain> .
```

## Contributing

Issues and pull requests are welcome, especially:

- a site you think is scored wrong (include the domain and what an agent actually sees),
- new checks or better weights (see [`METHODOLOGY.md`](METHODOLOGY.md) first),
- fixes to the curated Site list.

Before opening a PR, run `npm run typecheck`, `npm run lint` and `npm test`. A change to scoring should update `METHODOLOGY.md` and the tests in `tests/` with it.

**Site owners:** to have your site removed from the index, follow the instructions at [`/methodology#removal`](https://cari.mgamergo.space/methodology#removal).

## License

[MIT](LICENSE)
