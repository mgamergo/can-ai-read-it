import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // for the Dockerfile (Dokploy)
  images: { remotePatterns: [{ protocol: "https", hostname: "*.convex.cloud" }] },
};

export default nextConfig;
