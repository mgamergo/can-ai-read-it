import { fetchQuery } from "convex/nextjs";
import type { MetadataRoute } from "next";
import { api } from "@/convex/_generated/api";
import { SITE_URL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sites = await fetchQuery(api.sites.listedDomains, {});
  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily" },
    { url: `${SITE_URL}/leaderboard`, changeFrequency: "daily" },
    { url: `${SITE_URL}/findings`, changeFrequency: "weekly" },
    { url: `${SITE_URL}/methodology` },
    ...sites.map((s) => ({ url: `${SITE_URL}/site/${s.domain}`, lastModified: s.checkedAt ? new Date(s.checkedAt) : undefined })),
  ];
}
