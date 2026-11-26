# Decisions log

Choices made while building v1 where the spec left room. Each one names what was decided and why, so the owner can reverse it. Bigger, harder-to-reverse trade-offs are ADRs in [`adr/`](./adr/).

## Setup

1. **Convex project in the personal team.** The Convex account has two teams; `can-ai-read-it` was created in `chaitanyaswaroop36-gmail-com` (the personal team), not in "very private team". Moving it later means creating a new project and setting the env vars again.
2. **Commits on `master`.** It is the only local branch, so it is the default branch. Nothing was pushed.
3. **Node-only code lives in `scanner/`, outside `convex/`.** Convex bundles every file under `convex/` for its V8 runtime, so modules that use `node:zlib` or cheerio sit in `scanner/` and are imported only by `"use node"` actions. Pure logic (scoring, robots, Deep Page selection, domains) stays in `convex/lib/` so queries, mutations, Next.js and the tests can share it.
4. **The old CLI was removed.** Its useful parts were ported: robots parsing → `convex/lib/robots.ts`, HTML measurements and challenge detection → `scanner/html.ts`, plain HTTP with manual redirects → `scanner/http.ts`, sitemap estimation and homepage preflight → `scanner/checks.ts`, Tranco filtering and brand de-duplication → `convex/lib/snapshotList.ts`, the exclusion lists → `convex/lib/exclusions.ts`, and the credit guard and Firecrawl request → `convex/credits.ts` and `scanner/firecrawl.ts`. The file cache, the static site builder, the keyword industry heuristic, the "Access" score folded into a combined score, and `config/manual_sites.txt` (replaced by Featured Sites) were dropped. `data/` stays local and is gitignored.
5. **Exclusion lists are TypeScript, with extra blocks in the dashboard.** Convex can't read files at runtime. The built-in lists are in `convex/lib/exclusions.ts`; rows in the `blockedDomains` table add more without a deploy.

## Firecrawl and credits

6. **The scrape request adds `rawHtml` and a screenshot `quality`.** Formats are markdown + html + rawHtml + a 1280×800 viewport screenshot at JPEG quality 70. rawHtml costs nothing extra; it is the full rendered DOM, which keeps JSON-LD and `<head>` tags for the Structure checks. Quality 70 keeps screenshots small in Convex storage. Other options: `proxy: "basic"` (the API default `auto` can escalate to enhanced), `onlyMainContent: false` (Signal-to-noise needs the navigation), `blockAds: true`, `maxAge: 0`, `storeInCache: false`. The request shape was checked against the API for free (a call that could not return a document).
7. **Every attempt is reserved before it is sent and settled after.** `credits:reserve` checks the budget limit, the owner's own cap (Snapshot, Featured scan or Lookup) and, for the lookup budget, the daily limit, all in one serializable mutation. Settling follows Firecrawl's billing rules: a returned document costs 1, and an answer with no document (4xx/5xx) costs 0. A network error with no answer is settled at 1, to be safe. If an action dies between reserve and settle, `npx convex run credits:settleStale` settles the leftovers at the reserved amount.
8. **Which budget each run uses.** The full Snapshot uses `snapshot`. The pilot, the smoke test and owner-only Lookups use `testing`. Featured scans use `featured`, and visitor Lookups use `lookup`. The ~2,300 unallocated credits belong to no budget, so nothing can spend them without a settings change.
9. **Snapshot and Featured commands print their credit limit and wait 15 seconds before starting.** That gives the owner time to run `snapshot:cancel` / `featured:cancel`. Once a Snapshot or Featured scan is canceled, every new credit reservation for it is refused.
10. **Retries.** Inside a scan, each paid call is tried up to 3 times with exponential backoff on 408/429/5xx. The work pools also retry a whole scan action up to 3 times (backoff from 10 s). Scan actions save their progress after every paid page, so a retry never pays twice for the same page. Parallelism: Snapshot 6, Featured 3, Lookup 4, industry labels 2 (15 in total, under the free plan's 20).
11. **Firecrawl's own refusals are recorded but not scored.** In the smoke test, Firecrawl refused nytimes.com with "we do not support this site". That is the reader's policy, not the Site blocking AI, so the page gets no score (not a zero), and the Site isn't ranked if it's the homepage. Its Openness still counts in the charts. A site that blocks the reader itself (bot wall, challenge page, 403) **is** scored, because to an agent a blocked page is an unreadable page.

## Snapshot

12. **Building the list.** Download the latest Tranco top 10,000 once per Snapshot (stored in Convex file storage), fold subdomains into registrable domains, then apply the exclusion lists, the name patterns and brand de-duplication, in rank order. Each remaining candidate gets a free preflight GET of its homepage. It is dropped if the homepage is unreachable, isn't HTML, returns an error (a bot wall still counts as a homepage), redirects to another candidate (an alias like twitter.com → x.com), or has an adult rating meta tag. The first `limit` survivors are kept.
13. **Pilot sampling.** The pilot splits the first 1,000 filtered candidates into 50 equal strata and takes the first candidate in each stratum that passes the preflight, so the pilot spans the whole ranking.
14. **The newest Snapshot is the current one.** Starting a Snapshot makes it `settings.currentSnapshotId`. Its Sites carry the Top 1k label, and percentiles are computed against it. Sites from an earlier Snapshot lose the Top 1k label (and become unlisted unless they are Featured or Community). This means the smoke-test data in the dev deployment disappears from the leaderboard as soon as the pilot starts.
15. **Snapshot scans are Entry Pages only** (`maxPages: 0`), as the spec says.

## Surfaces and Deep Pages

16. **When a Docs candidate counts.** It must return 2xx HTML and not be a bot wall. It must not just redirect back to the homepage, and must not be a login page or a known app (docs.google.com, docs.qq.com, docs.zoho.com, the Yandex docs hosts). `developers.`/`developer.` subdomains and candidates from llms.txt or navigation must also look like developer docs (title, description or URL mention docs, API, reference, guides…). `docs.<d>` and `<d>/docs` need no such words. Navigation links count only if they point at the Site's own domain or a known third-party docs host.
17. **Docs on any other registrable domain are Hosted Docs.** This includes a company's own second domain (`docs.anthropic.com` → `platform.claude.com`), not only docs platforms. They get the asterisk either way, because the leaderboard is crediting a page on another domain to this Site.
18. **Docs base path.** Docs on the homepage's host take their first path segment as base path (`vercel.com/docs`). Docs elsewhere use `/`, unless the first segment is docs-like (`/docs`, `/api`, `/reference`…) or the host is GitBook/GitHub Pages/GitLab Pages.
19. **One `/map` call per Site,** on the Canonical Homepage with `includeSubdomains: true`, so `docs.<d>` URLs come back in the same call. Hosted Docs aren't covered by that map, so their candidates come from their own llms.txt (or sitemap), which costs nothing.
20. **Deep Page selection details.** Groups are formed from the first path segment below the Surface base path, after dropping a leading locale (`en`, `en-us`, …). A group is a repeated template when it has ≥50 URLs and ≥90% of them share one shape. Docs, pricing and blog groups are never treated as templates. Each group's page is its shallowest URL. Docs groups take at most half of the Deep Page slots when other groups exist. The other slots go round-robin over product → pricing → blog → others, so one busy category (say, four "product" groups) can't take every slot. The literal reading of "one page per group in priority order" would have given anthropic.com four product pages and no blog. A Site counts as a single-page app (Entry Pages only) when its homepage needs JS and the map found no usable groups.
21. **Page limits include the Entry Pages:** Featured 25 and Lookup 10 pages per Site in total.

## Scoring v1

22. **Point split inside each part.** It is listed in `METHODOLOGY.md` and `convex/lib/scoring.ts`. Choices the spec didn't fix: full Renderability at 90% of the text without JS; a page "needs JS" below 50%. Structure is read from the rendered DOM (the plain HTML if rendering failed). Signal-to-noise is half density (markdown ÷ rendered HTML, log scale 0.2%–5%) and half clean text (boilerplate share 40% → full, 85% → zero).
23. **Scores are stored with one decimal and shown rounded.** Tied Sites share a position ("#3, #3, #5").
24. **Raw results plus gzipped copies.** Every page stores its measurements (word counts, check results, sizes), so `rescore:all` recomputes everything for free. Entry Pages also keep gzipped copies of the rendered HTML, the plain HTML and the markdown in Convex file storage, so a *new* measurement can be added later without credits. Deep Pages keep measurements only, and screenshots are stored for Entry Pages only, to save storage.

## Openness

25. **Verdicts are judged at the Surface's Entry Page path** (RFC 9309, longest match wins, Allow wins ties). "Partial" means the entry path is blocked with deeper exceptions, or open but the bot is named with its own Disallow rules inside the Surface. A 404 robots.txt means open. A 5xx, 401, 403 or 429, or a challenge page, means unknown (no verdicts, and the page says so).
26. **Bots.** The 15 the spec names, plus Meta-ExternalFetcher, MistralAI-User, DuckAssistBot, cohere-training-data-crawler, AI2Bot and PanguBot.

## Lookups

27. **The IP comes from the Next.js server** (ADR 0002). It is stored as a salted hash, and the day is the UTC day. Every Lookup counts toward the 3-per-day limit, including those that reuse a saved scan.
28. **Credit headroom is checked before a Lookup starts.** A new scan needs `lookupMaxPages + 1` credits left in today's limit and the lookup budget, otherwise the visitor sees "come back tomorrow". A reuse that only needs Deep Pages added falls back to plain reuse (no Deep Pages) when credits are short, so saved results always load.
29. **Ranked Sites skip the question and keep their label.** A hidden Site counts as ranked for reuse, but it has no public page; the visitor only sees the result at their Lookup link. A Lookup of an unranked Site whose last scan is stale runs a new scan.
30. **The Community Site row is created when the Entry Pages are done,** so a Lookup that fails early doesn't leave an empty row on the leaderboard.
31. **Private Lookups never create a Site row and are never reused** for other visitors. Their scans are reachable only through the token.
32. **Owner-only Lookup:** `lookups:adminLookup` skips Turnstile and the IP limit, uses the testing budget, and was used for the smoke test.

## Leaderboards and pages

33. **Label precedence is Featured > Top 1k > Community.** A Featured Site that is also in the Top 1k shows Featured. A Site's "current" scan is its newest one. The Site page shows Deep Pages from the newest scan that has them (with that scan's date) when the current one doesn't.
34. **Who the charts cover.** The headline numbers and most charts cover the current Snapshot's Sites, hidden ones included, because the story is about the top 1,000. The docs-platform chart covers every scored Site with docs, because most docs worth comparing are Featured or Community Sites. If there is no Snapshot yet, the charts use every listed Site.
35. **The "unreadable without JavaScript" headline** counts homepages with less than half their text available without JS. "Blocks AI crawlers" means at least one bot is fully blocked on the homepage.
36. **The dataset download leaves out hidden Sites,** to respect removal requests, and has no licence yet (see open questions).
37. **The removal link** is `settings.removalRequestUrl`. The default is a placeholder GitHub issue URL with `OWNER` in it, for the owner to replace.
38. **Lookup result pages are `noindex`** and disallowed in robots.txt, so Private Lookup links don't leak into search engines.
39. **Industry model:** `google/gemma-3-12b-it` on OpenRouter ($0.05 in / $0.15 out per million tokens, checked 2026-11-26), cheaper than the 27B and 4B-class alternatives with structured outputs. The answer is forced to the fixed list with a JSON-schema enum. The model is `settings.industryModel`, so it can be changed in the dashboard.

## Design

40. **Visual direction (replaced by 42).** v1 opened with an eye-chart hero in Bricolage Grotesque and Atkinson Hyperlegible. The redesign below kept its score verdicts: "Reads it easily" (80+), "Reads it fine" (60–79), "Squints at it" (40–59), "Can't read it" (<40).
41. **All pages render on request** (`force-dynamic`) so the Docker build never needs to reach Convex. The dataset responses send `Cache-Control: max-age=600`.
42. **Redesign: the table on arrival.** At the owner's request the hero page was dropped. The first screen is a slim band with the title, then the Site Leaderboard directly below it (the first rows sit above the fold at 390px wide too). The UI moved to Tailwind CSS v4 and shadcn/ui (the `base-nova` style, built on Base UI), with Geist for all text and tabular numerals for scores. The palette is neutral, with one brand blue (`--brand`) shared by the logo, the charts and the dither ink, and four score-band colours (`--score-0` to `--score-3`). The Lookup flow moved into a "Check a site" dialog in the header.
43. **Leaderboard table.** It has sortable columns (rank, Site, score, Home, Docs, industry), a search box, three filters, and rows that expand to show each Surface's score, its position and its Openness. Columns drop away by breakpoint; on phones the filters sit in one row that scrolls sideways.
44. **Charts are Recharts, through shadcn `chart`.** Each chart mounts when it scrolls into view, so its entry animation is seen rather than played off-screen, and the headline numbers count up. With `prefers-reduced-motion` they render finished, with no animation. Bars are capped at 22px so a chart with little data doesn't turn into slabs.
45. **The dither: a reading-scan band** (`components/ReadingScan.tsx`, on the dithercn engine in `lib/dither`). It's a custom `DitherShader` field: rows of word-shaped strokes like a page of text, with a thin beam sweeping left to right every 20 s. Words the beam has passed turn dense and take the brand ink, then fade back to sparse grey. Dot density comes from `field`, and colour from a `colorField` that mixes `--muted-foreground` (unread) into `--dither-ink` (read). The title block is measured and kept on clear ground, and the band thins out at the bottom edge. The line pitch is 8 cells, a multiple of the 4×4 Bayer matrix, so every line samples the same thresholds (a pitch of 6 made alternate lines look different). Under reduced motion it shows a still frame with the beam about 60% across.
46. **Dark mode keys off the `.dark` class** (shadcn's convention, which the dither tokens follow), set before paint from the saved choice or the system setting. A small toggle replaces next-themes, so no new dependency was added. `--dither-ink` is mapped to `--brand` instead of the default `--primary` (near-black), so the band carries the brand colour in both modes.
47. **The dithercn agent skill is project-local**, in `.agents/skills/dithercn` and `.claude/skills/dithercn`. It was installed with `npx shadcn add https://dithercn.dev/r/dithercn-skill.json`, which writes only into the project; nothing was installed globally.

## Open questions for the owner

- **Dataset licence** (e.g. CC BY 4.0) and the **removal-request URL** (`settings.removalRequestUrl`).
- **Convex storage on the free plan (1 GB).** Entry Page copies and screenshots are roughly 150–300 KB per Entry Page. The Snapshot (~1,300 Entry Pages) fits comfortably, but thousands of Lookups would not. If storage grows, a cleanup job could drop the gzipped HTML copies older than N days.
- **Featured budget.** 50 Sites × (25 pages + 1 map) is up to 1,300 credits, slightly over the 1,250 limit. The limit stops the scan, so the last Sites in the queue could miss their Deep Pages. Either raise `budgetLimits.featured` to 1,300 or lower `featuredMaxPages` to 24.
- **Firecrawl "unsupported" Sites** are left unranked (entry 11). If the owner would rather show them as "Can't read it", change `isMeasurable` in `convex/lib/scoring.ts` and run `rescore:all`.
- **Production Convex deployment.** Only the dev deployment exists. `npx convex deploy` creates prod, and the env vars must be set there too.
