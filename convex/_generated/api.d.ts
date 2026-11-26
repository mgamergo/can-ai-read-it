/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as adminData from "../adminData.js";
import type * as credits from "../credits.js";
import type * as featured from "../featured.js";
import type * as industry from "../industry.js";
import type * as leaderboard from "../leaderboard.js";
import type * as lib_constants from "../lib/constants.js";
import type * as lib_curated from "../lib/curated.js";
import type * as lib_curatedList from "../lib/curatedList.js";
import type * as lib_deepPages from "../lib/deepPages.js";
import type * as lib_domains from "../lib/domains.js";
import type * as lib_exclusions from "../lib/exclusions.js";
import type * as lib_rejections from "../lib/rejections.js";
import type * as lib_robots from "../lib/robots.js";
import type * as lib_scoring from "../lib/scoring.js";
import type * as lib_snapshotList from "../lib/snapshotList.js";
import type * as lib_types from "../lib/types.js";
import type * as lookups from "../lookups.js";
import type * as pools from "../pools.js";
import type * as rescore from "../rescore.js";
import type * as results from "../results.js";
import type * as scan from "../scan.js";
import type * as scanStore from "../scanStore.js";
import type * as seed from "../seed.js";
import type * as settings from "../settings.js";
import type * as sites from "../sites.js";
import type * as snapshot from "../snapshot.js";
import type * as snapshotBuild from "../snapshotBuild.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  adminData: typeof adminData;
  credits: typeof credits;
  featured: typeof featured;
  industry: typeof industry;
  leaderboard: typeof leaderboard;
  "lib/constants": typeof lib_constants;
  "lib/curated": typeof lib_curated;
  "lib/curatedList": typeof lib_curatedList;
  "lib/deepPages": typeof lib_deepPages;
  "lib/domains": typeof lib_domains;
  "lib/exclusions": typeof lib_exclusions;
  "lib/rejections": typeof lib_rejections;
  "lib/robots": typeof lib_robots;
  "lib/scoring": typeof lib_scoring;
  "lib/snapshotList": typeof lib_snapshotList;
  "lib/types": typeof lib_types;
  lookups: typeof lookups;
  pools: typeof pools;
  rescore: typeof rescore;
  results: typeof results;
  scan: typeof scan;
  scanStore: typeof scanStore;
  seed: typeof seed;
  settings: typeof settings;
  sites: typeof sites;
  snapshot: typeof snapshot;
  snapshotBuild: typeof snapshotBuild;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  snapshotPool: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"snapshotPool">;
  featuredPool: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"featuredPool">;
  lookupPool: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"lookupPool">;
  labelPool: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"labelPool">;
};
