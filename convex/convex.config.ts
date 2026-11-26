import workpool from "@convex-dev/workpool/convex.config.js";
import { defineApp } from "convex/server";

const app = defineApp();
// Separate pools so a big Snapshot never starves visitor Lookups. Keep the sum of maxParallelism
// under 20 on the Convex free plan (see convex/pools.ts).
app.use(workpool, { name: "snapshotPool" });
app.use(workpool, { name: "featuredPool" });
app.use(workpool, { name: "lookupPool" });
app.use(workpool, { name: "labelPool" });
export default app;
