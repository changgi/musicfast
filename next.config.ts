import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./src/lib/security/defense";

// Firewall Map+ v5.0.0 — 모든 경로에 보안 헤더를 정적 규칙으로도 건다(proxy 를 거치지 않는 정적 자산 포함).
const securityHeaderRules = Object.entries(SECURITY_HEADERS).map(([key, value]) => ({ key, value }));

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaderRules }];
  },
};

export default nextConfig;
