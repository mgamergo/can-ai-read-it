import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/format";

export default function robots(): MetadataRoute.Robots {
  // We ask the web to be readable by AI agents, so we are too. Lookup results stay out of indexes.
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/lookup/", "/api/"] }], sitemap: `${SITE_URL}/sitemap.xml` };
}
