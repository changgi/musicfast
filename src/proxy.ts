import { NextResponse, type NextRequest } from "next/server";
import {
  applySecurityHeaders,
  blockedResponse,
  checkRateLimit,
  clientIp,
  inspectRequest,
  logBlocked,
} from "@/lib/security/defense";

/**
 * Next.js 16 proxy — Firewall Map+ v5.0.0 공통 방어 계층.
 * 악성 스캐너 경로(/.env · /.git · /wp-login.php · *.php) · SQLi/XSS 프로브 · 스캐너 UA 를 차단하고
 * 모든 응답에 보안 헤더를 붙인다. 그 외 요청은 그대로 통과시킨다.
 */
export function proxy(request: NextRequest) {
  const verdict = inspectRequest(request.nextUrl.href, request.headers.get("user-agent"));
  if (verdict.blocked) {
    const rl = checkRateLimit(clientIp(request.headers));
    logBlocked(request.method, request.nextUrl.pathname, verdict.rule, rl.limited);
    return blockedResponse(verdict, rl);
  }
  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  // 정적 빌드 자산만 빼고 모든 경로를 방어 계층으로 통과시킨다(스캐너 경로 포함).
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
