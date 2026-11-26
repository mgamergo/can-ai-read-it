# Can AI Read It?

A public index that scores how readable websites are for AI agents. It reports a site's stated willingness to be read by AI separately from that score.

## Language

### What gets scored

**Site**:
One registrable domain (e.g. `stripe.com`) and every Surface that belongs to it, treated as one company-level unit.
_Avoid_: Domain, website, host, company

**Canonical Homepage**:
The page a Site's bare domain finally resolves to after all redirects.
_Avoid_: Landing page, root, index

**Surface**:
One separate entry point into a Site that an AI agent might use, with its own Openness. A Site has one or more Surfaces.
_Avoid_: Section, subsite, property

**Home Surface**:
The Surface that starts at the Canonical Homepage. Every Site has exactly one.

**Docs Surface**:
The Surface that holds a Site's developer documentation: on a subdomain (`docs.stripe.com`), a path (`stripe.com/docs`), or a third-party docs host the Site links to as its own (`acme.mintlify.app`). Most Sites have none.
_Avoid_: Docs site, developer portal

**Hosted Docs**:
A Docs Surface that lives on a third-party docs host's domain but is credited to the Site. It is marked with an asterisk wherever it is ranked.

**Entry Page**:
The one page of a Surface that its AI-Ready Score is calculated from: the Canonical Homepage for a Home Surface, the docs landing page for a Docs Surface.
_Avoid_: Main page, root page

**Deep Page**:
Any scanned page of a Surface other than its Entry Page. Deep Pages are shown for detail and never affect a score.
_Avoid_: Subpage, inner page

### What gets reported

**AI-Ready Score**:
How readable something is for an AI agent that actually tries to read it, ignoring whether policies permit it. A Surface's score comes from its Entry Page. A Site's score is its Home Surface score, raised by half of however much its Docs Surface scores higher. Adding a Surface can never lower a Site's score.
_Avoid_: Agent score, AI score, readiness

**Readable**:
Content an AI agent can actually retrieve and understand, whether or not the Site's stated policies allow it.
_Avoid_: Accessible, allowed

**Openness**:
How far a Surface's stated policies (such as `robots.txt` rules) permit AI crawlers. It is reported alongside the AI-Ready Score and never folded into it.
_Avoid_: Access, permissiveness, AI-friendliness

**Site Leaderboard**:
The main ranking of Sites by their AI-Ready Score. Each row expands to show the Site's Surfaces and their positions on the Surface Leaderboards.
_Avoid_: Ranking, index

**Surface Leaderboard**:
A ranking of one kind of Surface only (Homepages, or Docs) by AI-Ready Score.

### Where Sites come from

**Snapshot**:
One dated batch run that scores the whole list of Sites at once.
_Avoid_: Crawl, run, batch

**Notable Site**:
A Site on the Snapshot's list that was added by hand because it matters to the audience, though it isn't among the most visited. It is scanned in the Snapshot like the rest, with no deeper scan.
_Avoid_: Added site, extra site

**Featured Site**:
A Site hand-picked for a deeper scan than the Snapshot gives, because it matters to the audience (e.g. developer tools).
_Avoid_: Spotlight, curated site

**Lookup**:
A scan of one Site requested by a visitor through the public lookup box.
_Avoid_: Self-check, audit, search

**Community Site**:
A Site that joined the leaderboards because a visitor chose to make their Lookup public.
_Avoid_: User site, submitted site

**Private Lookup**:
A Lookup whose result is visible only through its own unguessable link, and appears on no leaderboard or public page.
