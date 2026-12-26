import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  images: {
    unoptimized: true,
  },
  // Audio, previews and covers live in Supabase Storage (musicfast-audio /
  // musicfast-previews / musicfast-covers buckets) — nothing is bundled into
  // the serverless function anymore, so the 1,100-track catalog fits well
  // under Vercel's 250 MB function bundle limit.
};

export default nextConfig;
