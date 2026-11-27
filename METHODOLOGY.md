# Methodology (scoring v1)

Can AI Read It? measures how **readable** a website is for an AI agent that actually tries to read it: can the agent retrieve the content and understand it? Whether the site's policies *allow* AI crawlers is a separate question called **Openness**. We report it next to the score and never fold it into the score.

The public version of this page is at [`/methodology`](https://canaireadit.mgamergo.space/methodology). The numbers below come from [`convex/lib/scoring.ts`](convex/lib/scoring.ts); if the two ever disagree, the code is right and this file is a bug.

## What gets scored

- A **Site** is one registrable domain, such as `stripe.com`.
- A Site has one or two **Surfaces**, the entry points an agent would use:
  - The **Home Surface** starts at the **Canonical Homepage**, the page the bare domain finally lands on after all redirects. Every Site has one.
  - The **Docs Surface** holds the Site's developer documentation, if we can find it for free. We check, in order: `docs.<domain>`, `developers.<domain>`, `developer.<domain>`, `<domain>/docs`, the links in the Site's `llms.txt`, and navigation links that point to docs (including third-party docs hosts such as Mintlify, ReadMe, GitBook and Read the Docs).
  - Docs that live on another domain are **Hosted Docs**. They are credited to the Site that links to them as its own, and are marked with an asterisk wherever they're ranked.
- Each Surface is scored from one page only, its **Entry Page**: the Canonical Homepage, or the docs landing page.
- **Deep Pages** are the other pages we check for Featured Sites and Lookups (up to 25 and 10 pages per Site). They're shown for detail, like "4 of 10 pages need JavaScript", and never change a score.

## How each page is read

Every Entry Page is read twice:

1. **Plain HTTP**, the way a simple agent fetches a page: no JavaScript, an honest User-Agent (`CanAIReadIt/1.0 (+https://canaireadit.mgamergo.space)`). This costs us nothing.
2. **Rendered**, through Firecrawl, the way a browser-based agent sees it: JavaScript runs, and we get the rendered HTML, the page as markdown, and a screenshot. We never use stealth or enhanced proxies. If a site blocks the reader, we record that as a result instead of trying to get around it.

All the free checks (`robots.txt`, `llms.txt`, sitemap, markdown negotiation, docs discovery) use plain HTTP.

## The AI-Ready Score

Four parts, 100 points in total. They don't count equally: an agent that can't find the content gets nothing from it being tidy, so finding it counts most and trimming the clutter least.

| Part | Points |
|---|---|
| Discoverability | 40 |
| Structure | 30 |
| Renderability | 20 |
| Signal-to-noise | 10 |

These are rank-sum weights (4 : 3 : 2 : 1). Each part is first measured out of 25 **base points**, from the checks below, then scaled to its weight:

`part = base points ÷ 25 × weight`

So a Site with half the Discoverability checks gets 20 of its 40 points. The weights are `settings.scoreWeights` in the Convex dashboard; they're scaled to add up to 100, so `4 / 3 / 2 / 1` works too. After changing them, run `npx convex run rescore:all`.

### 1. Discoverability (40 points)

Can an agent find what's on the Surface without guessing?

| Check | Base points |
|---|---|
| `llms.txt` exists and is served as text, not an HTML error page | 4 |
| `llms.txt` is valid: starts with `# Title` and links to at least one page | 3 |
| `llms.txt` is a sensible size: 200 bytes to 500 KB | 1 |
| `llms.txt` links to ≥3 pages (1 point) or ≥10 pages (2 points) | 2 |
| `llms-full.txt` exists: 3 if it looks like markdown, 1 if not | 3 |
| A sitemap with at least one URL (from `robots.txt`, `/sitemap.xml` or `/sitemap_index.xml`) | 6 |
| The page answers `Accept: text/markdown` with markdown (6), or at least links to a markdown version with `<link rel="alternate" type="text/markdown">` (3) | 6 |

For a Docs Surface at a path like `example.com/docs`, we look for `example.com/docs/llms.txt` first and then `example.com/llms.txt`.

### 2. Structure (30 points)

Can an agent understand what the page is? Read from the rendered page (or the plain HTML if rendering failed).

| Check | Base points |
|---|---|
| JSON-LD with at least one schema.org type (2 if JSON-LD exists but none of it parses) | 6 |
| Exactly one `<h1>` (1 point for several) | 3 |
| At least two subheadings (`h2`–`h6`) | 2 |
| Headings never skip a level going down (no `h1` → `h3`) | 2 |
| `<title>` | 2 |
| Meta description | 4 |
| OpenGraph `og:title`, `og:description`, `og:image` (1 each) | 3 |
| `<html lang>` | 3 |

### 3. Renderability (20 points)

How much of the page's visible text is there **without JavaScript**, compared with the rendered page?

`ratio = words without JS ÷ words after rendering` (capped at 1)

`points = 20 × min(1, ratio ÷ 0.9)`

So a page with 90% or more of its text in the plain HTML gets full marks, and a page that is blank without JavaScript gets 0. A bot wall on the plain fetch counts as no text. If the rendered page couldn't be loaded at all (blocked or an error page), Renderability is 0.

A page **needs JavaScript** when less than half its text is there without it.

### 4. Signal-to-noise (10 points)

How much of what an agent downloads is actual content?

- **Density**: the length of the rendered markdown divided by the size of the rendered HTML, on a log scale from 0.2% (0) to 5% (full).
- **Clean text**: the share of the visible text that is navigation, header, footer, sidebars or link lists. 40% or less gets full marks, 85% or more gets nothing, linear in between.

`points = 10 × (0.5 × density + 0.5 × clean)`

Both need a rendered page; if rendering failed, Signal-to-noise is 0.

## From pages to Sites

- **Surface score** = its Entry Page's score.
- **Site score** = `Home + 0.5 × max(0, Docs − Home)`, or just `Home` when there's no Docs Surface.

The rule behind it: **adding a front door for agents can never lower your score.** Good docs raise a Site by half of how much better they are than the homepage; weaker docs don't pull it down.

## When we can't measure a page

Our page reader, Firecrawl, refuses a small number of sites as a matter of its own policy. That says nothing about the site, so those pages get **no score** instead of a zero. A Site whose homepage is refused is recorded (its Openness still counts in the charts) but isn't ranked.

A site that blocks the reader itself, with a bot wall, a challenge page or a 403, *is* scored. To an agent, a blocked page is an unreadable page.

## Openness (reported separately)

Openness is how far a Surface's stated policies let AI crawlers in. It's **per Surface**, because each host has its own `robots.txt`: `docs.example.com` can welcome bots while `example.com` blocks them.

For each AI bot, we read the rules that apply to it (its own `User-agent` group, or `*`), following RFC 9309 (the longest matching rule wins, and `Allow` wins a tie), and judge them at the Surface's Entry Page path:

- **Allowed**: the Entry Page path is allowed.
- **Partial**: the Entry Page path is blocked but some deeper paths are allowed, or it's allowed but the bot is named with its own `Disallow` rules inside the Surface.
- **Blocked**: the Entry Page path is blocked with no exceptions.

A missing `robots.txt` (404) means everything is allowed. If `robots.txt` returns a server error or a bot wall, the rules are **unknown**.

Bots checked: GPTBot, ChatGPT-User, OAI-SearchBot (OpenAI); ClaudeBot, Claude-User, Claude-SearchBot, anthropic-ai (Anthropic); Google-Extended (Google); PerplexityBot, Perplexity-User (Perplexity); CCBot (Common Crawl); Applebot-Extended (Apple); Bytespider (ByteDance); Meta-ExternalAgent, Meta-ExternalFetcher (Meta); Amazonbot (Amazon); MistralAI-User (Mistral); DuckAssistBot (DuckDuckGo); cohere-training-data-crawler (Cohere); AI2Bot (Allen Institute for AI); PanguBot (Huawei). We also record whether `robots.txt` has a `Content-Signal` directive.

When a Site's Surfaces give a bot different answers, the Site gets a **Mixed** badge. We never average Openness.

**Why it's separate:** a site can block every AI crawler and still be perfectly readable, or welcome them all and be an empty JavaScript shell. Mixing the two would make the score mean neither thing. Keeping them apart lets you see both: "can an agent read it?" and "does the site want it to?".

## Where Sites come from

- **Top 1k (the Snapshot):** 1,000 of the most visited sites, picked by hand from a top-10,000 traffic ranking (`lists/companies-curated.csv`, rows marked `input`), each with its industry. One dated run checks them all. Because the list was picked by hand, none of our automatic filters apply: we only fold subdomains into their registrable domain, honour removal requests, skip domains with no readable homepage, and fold a domain that redirects to another one on the list into it (`cursor.sh` into `cursor.com`). Entry Pages only.
- **Notable (the Snapshot):** 200 more sites from the same list (rows marked `added`), mostly AI and developer companies that matter to people building agents but aren't among the most visited. Checked in the same run, the same way. The charts on the Findings page are about the Top 1k; Notable Sites are ranked on the leaderboards and counted on the home page.
- **Featured:** 50 hand-picked Sites that matter to people building agents (agent sandboxes, AI labs and APIs, AI coding tools, developer platforms and frameworks, docs-heavy APIs). Entry Pages plus up to 25 pages.
- **Community:** Sites added through a public Lookup. Entry Pages plus up to 10 pages. A Lookup can also be kept private; then it appears on no leaderboard or public page.

Sites on the list that couldn't be scored are listed under the leaderboard, never in it, with the reason: the homepage refused a simple request, the domain redirects to another Site on the list, there's no website at the address, or our page reader isn't allowed to render it.

Every result shows the date it was checked. A Lookup of a ranked Site reuses its scan if it's under 30 days old.

### Choosing Deep Pages

One Firecrawl map of the Site lists its URLs (Hosted Docs add the links from their own `llms.txt`). We group the URLs by their first path segment under each Surface, ignoring a leading language code, and give each group a category: docs, product, pricing, blog or other. Groups that repeat one template, like thousands of near-identical product or profile pages, are skipped. Then we take one page per group, shallowest URL first: docs groups first (at most half the slots when there's anything else), then one group per category in turn: product, pricing, blog, other, and round again. A single-page app whose routes all look alike gets its Entry Pages only. No AI is used to pick pages.

## Industry labels

Each Site gets one industry label from a fixed list of 21: the 20 categories of the curated list, plus Other. Sites on the list take the industry the list gives them. Any other Site (Featured Sites not on the list, Community Sites) is labelled by a small language model (Gemma 3 12B through OpenRouter) from its homepage title and meta description only, and must pick from the same list. Labels can be corrected by hand.

## Percentiles and positions

"Better than 72% of the top 1,000" is the share of Sites in the current Snapshot with a strictly lower Site score. Positions are by score, and tied Sites share a position.

## Changing the weights

We store the raw measurements for every page (word counts, which checks passed, rendered sizes) plus a gzipped copy of each Entry Page. Scores are always recomputed from those, so changing a weight rescores every Site without fetching anything again or spending Firecrawl credits. Every score carries the `scoringVersion` and the part weights it was computed with.

To change the weights: edit `scoreWeights` on the `settings` document in the Convex dashboard, then run `rescore:all` (`npx convex run rescore:all`, or from the dashboard's Functions page). Scans that finish in between use the new weights straight away.

## Removal and data

Site owners can ask for their Site to be removed from the leaderboards. Hidden Sites still count in the overall charts but are left out of the leaderboards, Site pages and the dataset download. The Snapshot is downloadable as CSV and JSON.
