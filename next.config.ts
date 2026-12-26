import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  images: {
    unoptimized: true,
  },
  // Full-length audio lives outside public/ (private-audio/) so it is only
  // reachable through the entitlement-checked stream/download route handlers.
  outputFileTracingIncludes: {
    "/api/stream/[id]": ["./private-audio/**/*.mp3"],
    "/api/download/[id]": ["./private-audio/**/*.mp3"],
  },
};

export default nextConfig;
