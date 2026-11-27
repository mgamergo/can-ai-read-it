import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // for the Dockerfile (Dokploy)
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.convex.cloud" }],
    // Convex storage files never change (each has its own ID), so keep optimised copies for 30 days
    // instead of 4 hours: fewer re-downloads from Convex, which counts them as data egress.
    minimumCacheTTL: 2_592_000,
  },
};

export default nextConfig;
