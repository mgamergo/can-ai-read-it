# All scans run inside Convex

The mass Snapshot, Featured Site scans and visitor Lookups all run as Convex actions, using one shared set of checking and scoring code. Results are stored in the Convex database.

A local script that ran the Snapshot and uploaded the results would have been easier to debug. We rejected it because it would mean two copies of the scoring code, which could drift apart until a Lookup scored a Site differently from the leaderboard.

Convex also holds the Firecrawl key, the credit limits and the switch that turns Lookups off. The Next.js frontend only reads data and sends Lookup requests.
