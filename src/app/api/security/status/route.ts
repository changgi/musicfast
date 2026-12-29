import { NextResponse } from "next/server";
import {
  DEFENSE_VERSION,
  DEFENSE_RULES,
  RATE_LIMIT,
  SECURITY_HEADERS,
  applySecurityHeaders,
  getDefenseStats,
} from "@/lib/security/defense";

export const dynamic = "force-dynamic";

/** Firewall Map+ 방어 상태 엔드포인트 — 규칙·헤더·차단 집계(비밀값 없음). GET 전용. */
export function GET() {
  const res = NextResponse.json(
    {
      status: "ok",
      service: "musicfast",
      defense: {
        engine: "firewall-map-plus",
        version: DEFENSE_VERSION,
        headers: Object.keys(SECURITY_HEADERS),
        rules: DEFENSE_RULES.map((r) => ({ id: r.id, label: r.label })),
        rateLimit: { windowSec: RATE_LIMIT.windowMs / 1000, maxPerWindow: RATE_LIMIT.max },
        stats: getDefenseStats(),
      },
      at: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
  return applySecurityHeaders(res);
}
