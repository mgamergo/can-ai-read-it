# The Snapshot list is a curated CSV

The Snapshot was built from the Tranco top list: download the top 10,000, fold subdomains, drop CDN, infrastructure, ad-tech, tracking, hosting, shortener and adult domains and regional duplicates, then keep the first ~1,000 with a homepage. The owner replaced that with a hand-curated list, `lists/companies-curated.csv`: 1,000 sites picked from a top-10,000 traffic ranking (`source = input`) and 200 more added by hand, mostly AI and developer companies (`source = added`). Each row comes with its industry.

What changes:

- **The list is the source of truth.** `snapshot:start` uses it by default. `scripts/curated-list.mjs` turns the CSV into `convex/lib/curatedList.ts`, because Convex can't read files from the repo at run time. Tranco stays available with `{"source":"tranco"}`.
- **No automatic filters on it.** The owner wants every row. The Tranco filters were made for a traffic list full of endpoints; on a hand-picked list they would drop about 85 real companies (Sentry, New Relic, Mixpanel, LaunchDarkly …) and treat `x.ai` as a copy of `x.com`. Only these still remove a row: a domain that doesn't parse, an exact repeat, the owner's removal list, no readable homepage (the free preflight), and a domain that redirects to another one on the list (`cursor.sh` → `cursor.com`, which would otherwise be the same page scored twice).
- **A fourth label, Notable,** for the 200 `added` rows. They are scanned in the same Snapshot run, Entry Pages only, under the same budget. They are not Featured: Featured means a deeper scan (up to 25 pages), which for 200 Sites would cost about 5,200 credits. Label precedence: Featured > Top 1k > Notable > Community.
- **The industry list becomes the CSV's 20 categories, plus Other.** Sites on the list take the list's industry with no model call. Other Sites are labelled by the model from the same list. `industry:applyList` moves existing Sites over.

The charts on the Findings page still describe the Top 1k group only (`inSnapshot`); the home page and percentiles cover the whole list.

We rejected two alternatives:

- **Running the CSV through the Tranco filters.** It's what the code did already, but it would silently drop companies the owner chose.
- **Labelling the 200 as Featured** (too expensive to scan as Featured; misleading to label Featured and not scan them that way) **or as Top 1k** (they aren't among the most visited).

The cost: the list only changes when someone edits the CSV and regenerates it, and it inherits whatever choices the curator made, including endpoint-like domains (`amazonaws.com`, `xboxlive.com`) that will mostly fail the homepage preflight and be listed as excluded.
