# Can AI Read It? — Product Spec (v1)

Public name: **Can AI Read It?** · Headline: **"Can AI read it?"** · Host: `canaireadit.mgamergo.space` (self-hosted on the owner's Dokploy VPS).

Vocabulary is defined in [`GLOSSARY.md`](../GLOSSARY.md). Use those terms exactly in code, UI copy and docs. Architecture decisions live in [`docs/adr/`](./adr/).

## Audience and main claim
- **Launch:** people building AI agents and the Twitter/HN crowd. The data story is "X% of the top 1,000 sites are unreadable without JavaScript; Y% block AI crawlers."
- **Follow-up that keeps it alive:** site owners look up their own Site, get a score, and share it.

## Stack
- **Convex Cloud** is the backend for everything: the database, every scan (Snapshot, Featured, Lookup), the credit limits, the secrets (Firecrawl key, OpenRouter key, Turnstile secret) and the scheduling. See ADR 0001. Self-hosting Convex comes later, only if the free tier runs out.
- **Next.js** (App Router, TypeScript) is the frontend only. It reads from Convex and sends Lookup requests. There are no admin pages.
- **Deploy:** a Dockerfile (Next.js standalone output) for Dokploy. The owner sets up DNS, the domain and the production env vars.
- All code is TypeScript.
- **Admin:** done entirely in the Convex dashboard, so the schema must make that easy:
  - one `settings` document holding the Lookup on/off switch, the daily credit limit, the per-IP limit and the budget limits;
  - a `hidden` flag on Sites;
  - Featured Sites stored as rows;
  - a credit ledger table.

## What gets scored
- **Site** = registrable domain. **Surfaces**:
  - **Home Surface** (always present): starts at the Canonical Homepage.
  - **Docs Surface** (optional): found for free by checking `docs.<d>`, `developers.<d>`, `developer.<d>`, `<d>/docs`, the links in `llms.txt`, and navigation links pointing to third-party docs hosts (Mintlify, ReadMe, GitBook, Docusaurus hosts, etc.). Docs on a third-party host are **Hosted Docs**: credited to the Site, shown with an asterisk, and explained in a footnote.
- Each Surface is scored from its **Entry Page** only. **Deep Pages** are shown for detail (a per-page breakdown, plus consistency notes like "4 of 10 pages need JS") and never change a score.
- **Openness is per Surface**, because each Surface's host has its own `robots.txt`. Show a badge per AI bot on each Surface (allowed / blocked / partial), and a **"mixed"** badge on the Site row when the Surfaces disagree. Openness is never averaged and never folded into the AI-Ready Score.
- **Readable** means an AI agent can actually retrieve and understand the content, whatever the policies say.

## Scoring
AI-Ready Score of an Entry Page: four weighted parts adding up to 100 (Discoverability 40, Structure 30, Renderability 20, Signal-to-noise 10 by default; `settings.scoreWeights`).
1. **Discoverability:** `llms.txt` / `llms-full.txt` (exists, valid, size, number of links); sitemap; markdown returned for `Accept: text/markdown`.
2. **Renderability:** how much visible text appears without JS compared with after rendering. Raw HTML comes from plain HTTP; the rendered version comes from Firecrawl.
3. **Structure:** JSON-LD / schema.org types, a sensible heading outline, meta description, OpenGraph tags, `<html lang>`.
4. **Signal-to-noise:** length of the rendered markdown compared with the HTML size, and the share that is navigation/boilerplate.

- **Surface score** = Entry Page score.
- **Site score** = `Home + 0.5 × max(0, Docs − Home)`, or just `Home` when there's no Docs Surface. Rule: *"Adding a front door for agents can never lower your score."*
- Store the raw check results so that changing the weights rescores everything **without spending credits**. Save a `scoringVersion` with each score.
- Write `METHODOLOGY.md` and a public methodology page that explains every check, weight and formula in plain words, including why Openness is kept separate.

## Checks: free versus Firecrawl
- **Plain HTTP, no credits** (honest User-Agent, e.g. `CanAIReadIt/1.0 (+https://canaireadit.mgamergo.space)`):
  - `robots.txt`: rules for each AI bot, covering GPTBot, ChatGPT-User, OAI-SearchBot, ClaudeBot, Claude-User, Claude-SearchBot, anthropic-ai, Google-Extended, PerplexityBot, Perplexity-User, CCBot, Applebot-Extended, Bytespider, Meta-ExternalAgent, Amazonbot, plus any others that are documented. Also record whether a `Content-Signal` directive is present.
  - `llms.txt` / `llms-full.txt`, sitemap, raw HTML, markdown content negotiation, Docs Surface detection.
- **Firecrawl:** only to load each Entry Page and Deep Page fully, with formats `markdown` + `html` + viewport `screenshot`, plus `/map` for picking Deep Pages.
  - No JSON/LLM extraction and no stealth/enhanced proxies.
  - When a site blocks the scrape, record that as a data point; never try to get around it.
  - Check the current Firecrawl v2 docs for request shapes and credit costs.

## Ways Sites get scanned
| Scan | Which Sites | Depth |
|---|---|---|
| **Snapshot** | The curated list `lists/companies-curated.csv` (ADR 0003): 1,000 sites picked from a top-10,000 traffic ranking, label **Top 1k**, and 200 added by hand, label **Notable**. No automatic filters; only removal requests, domains with no readable homepage and redirects to another Site on the list are left out. (Tranco is still available as a source.) | Entry Page of each Surface only |
| **Featured** | 50 hand-picked Sites: agent sandboxes, AI labs and APIs, AI coding tools, dev platforms and frameworks, docs-heavy APIs. Stored as rows; the agent drafts the list. Label: **Featured**. | Entry Pages + Deep Pages, **25 pages max** per Site |
| **Lookup** | Any domain a visitor types in. Label: **Community** if they make it public. | Entry Pages + Deep Pages, **10 pages max** |

**Choosing Deep Pages** (Featured and Lookup): run one `/map` call, group the URLs by path pattern, and take one page per group in priority order: docs → product → pricing → blog → others. Skip groups that repeat the same template (thousands of near-identical product or user pages). A single-page app whose routes all look alike gets its Entry Pages only. Don't use AI to choose pages.

**One-off Snapshot:** v1 runs a single dated Snapshot, but every result is tied to its Snapshot (or Lookup) and the date it was checked.

## Lookup flow
1. The visitor enters a domain and passes **Cloudflare Turnstile**. Use Turnstile's official test keys in development.
2. **Before the scan**, ask: *join the leaderboard, or keep it private?*
   - **Public:** the Site becomes a **Community Site**, with a `/site/<domain>` page and a place on the leaderboards.
   - **Private:** a **Private Lookup**. The result is visible only at an unguessable link, and appears on no leaderboard or public page.
3. **Site already ranked** (Top 1k / Featured / Notable / Community): skip the question and keep the existing label.
   - If the stored scan is **under 30 days old**, reuse it and add Deep Page detail if it's missing.
   - If it's **30 days or older**, rescan.
4. The result shows the Site's score, the per-Surface scores, the Openness badges, the Deep Page breakdown, and its **percentile within the Snapshot** ("better than 72% of the top 1,000").
- **Limits:** Turnstile, **3 Lookups per IP per day**, a **global daily limit of 300 credits** (after that the page says "come back tomorrow" and saved results still load), and a Lookup on/off switch in `settings`.
- **Exclusions:** the adult/spam/exclusion lists apply to Lookups and opt-ins. The `hidden` flag removes a Site from the leaderboards.

## Leaderboards and pages
- **Site Leaderboard:** Sites ranked by Site score.
  - Each row has a label (Top 1k / Featured / Notable / Community) and opens like an accordion to show its Surfaces and their positions on the Surface Leaderboards.
  - Rows show the "mixed" Openness badge and the Hosted Docs asterisk where they apply.
- **Surface Leaderboards:** separate **Homepages** and **Docs** tabs.
- **Filters:** industry, label, and Openness.
- **Charts:**
  - share of Sites blocking each AI bot;
  - `llms.txt` adoption, comparing homepages with docs;
  - how much content depends on JavaScript;
  - score by industry;
  - which docs platforms produce the most readable docs;
  - "mixed" Openness Sites.
- **Site page `/site/<domain>`:** full breakdown plus Entry Page screenshots.
- **Generated preview images (OG images)** for each Site page ("stripe.com — AI-Ready 84 · #12 of 1,000") and for the leaderboard, so links unfurl as cards when shared.
- **Removal requests:** a "Request removal" link (mailto or GitHub issue) handled by hand with the `hidden` flag. Hidden Sites still count in the overall charts.
- **Dataset download:** the Snapshot as CSV/JSON. The repo should be ready to open-source at launch, but the owner does the publishing.

## Industry labels
Sites on the curated list take the industry the list gives them (ADR 0003). Every other Site gets one AI call through **OpenRouter**, using a small, cheap model (Gemma-class, around 12B; check current model names and prices, and prefer a cheap paid model over the rate-limited free ones). Input: homepage title + meta description. Output: one label from this fixed list (the curated list's 20 categories, plus Other):
AI & Machine Learning · Developer Tools & Platforms · Cloud, Hosting & Infrastructure · Data, Databases & Analytics · Cybersecurity & Identity · SaaS & Productivity · Fintech & Payments · E-commerce & Retail · Marketing, Ads & Growth · News & Publishing · Media, Entertainment & Streaming · Social, Communication & Messaging · Consumer Tech & Hardware · Telecom & Networking · Gaming · Education · Government & Public Sector · Healthcare & Life Sciences · Travel, Mobility & Automotive · Food, Grocery & Delivery · Other.
Manual corrections are stored as a field the owner can edit in the dashboard.

## Credit budget (enforced in code as separate limits, recorded in the credit ledger)
About 11.3k credits are available on the account.
| Use | Limit |
|---|---|
| Snapshot (Top 1k + Notable, 1,200 Sites, Home + Docs Entry Pages) | ~2,000 |
| Featured (50 Sites × ≤25 pages) | ~1,250 |
| Lookups (≤300/day) | ~4,500 |
| Testing and re-runs | ~1,300 |
| Unallocated, saved | ~2,300 |

Never go past a limit.

**Build scope for v1: build everything, but do NOT run the Snapshot, the pilot or the Featured scans.**
- The owner runs the test run personally after reviewing the build.
- The agent may run a **smoke test on at most 5 Sites, spending ≤20 credits in total**, to prove the pipeline works end to end.
- Provide one-command triggers for the owner to run, e.g. `npx convex run snapshot:start '{"limit":50}'` for the pilot, a full Snapshot run, and a Featured scan. Each command must print the credit limit it will use before it starts.

## Design
**Playful and made to be screenshotted:** big bold numbers, confident colour, personality. **Not a terminal or monospaced look.** Every result, Site page and share card should look good as a screenshot posted on Twitter. Light and dark modes, works on mobile.
