import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import {
  DEFENSE_HEADER,
  DEFENSE_RULES,
  DEFENSE_VERSION,
  RATE_LIMIT,
  SECURITY_HEADERS,
  applySecurityHeaders,
  blockedResponse,
  checkRateLimit,
  inspectRequest,
  resetDefenseState,
} from "@/lib/security/defense";
import { proxy } from "@/proxy";
import { GET as securityStatus } from "@/app/api/security/status/route";
import nextConfig from "../../../next.config";

const BROWSER_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1";

describe("Firewall Map+ 공통 방어 계층 (v5.0.0)", () => {
  beforeEach(() => {
    resetDefenseState();
  });

  it("보안 헤더 8종을 갖추고 HSTS·CSP·프레임 차단 값을 포함한다", () => {
    expect(Object.keys(SECURITY_HEADERS).length).toBe(8);
    expect(SECURITY_HEADERS["Strict-Transport-Security"]).toContain("max-age=63072000");
    expect(SECURITY_HEADERS["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(SECURITY_HEADERS["X-Frame-Options"]).toBe("DENY");
    expect(SECURITY_HEADERS["X-Content-Type-Options"]).toBe("nosniff");
    expect(SECURITY_HEADERS["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(SECURITY_HEADERS["Permissions-Policy"]).toContain("camera=()");
  });

  it("비밀·버전관리 메타 파일 경로(/.env · /.git/config · /wp-config.php)를 FMD-01 로 막는다", () => {
    for (const p of ["/.env", "/.env.production", "/.git/config", "/.aws/credentials", "/wp-config.php"]) {
      const v = inspectRequest(`http://localhost${p}`, BROWSER_UA);
      expect(v.blocked, p).toBe(true);
      if (v.blocked) expect(v.rule).toBe("FMD-01");
    }
  });

  it("워드프레스·관리 콘솔 스캐너 경로(/wp-login.php · /phpmyadmin · /xmlrpc.php)를 FMD-02 로 막는다", () => {
    for (const p of ["/wp-login.php", "/wp-admin/", "/phpmyadmin/", "/xmlrpc.php", "/cgi-bin/luci"]) {
      const v = inspectRequest(`http://localhost${p}`, BROWSER_UA);
      expect(v.blocked, p).toBe(true);
    }
    const v = inspectRequest("http://localhost/wp-login.php", BROWSER_UA);
    if (v.blocked) expect(v.rule).toBe("FMD-02");
  });

  it("PHP·스크립트 실행 파일(/shell.php)을 FMD-03 으로 막는다", () => {
    const v = inspectRequest("http://localhost/shell.php", BROWSER_UA);
    expect(v.blocked).toBe(true);
    if (v.blocked) expect(v.rule).toBe("FMD-03");
  });

  it("경로 순회(../../etc/passwd · %2e%2e/)를 FMD-04 로 막는다", () => {
    for (const p of ["/series/../../etc/passwd", "/%2e%2e/%2e%2e/etc/passwd"]) {
      const v = inspectRequest(`http://localhost${p}`, BROWSER_UA);
      expect(v.blocked, p).toBe(true);
      if (v.blocked) expect(v.rule).toBe("FMD-04");
    }
  });

  it("SQL 인젝션 프로브(?id=1 union select)를 FMD-05 로 막는다", () => {
    const v = inspectRequest("http://localhost/clubs?id=1%20union%20select%20password%20from%20users", BROWSER_UA);
    expect(v.blocked).toBe(true);
    if (v.blocked) expect(v.rule).toBe("FMD-05");
  });

  it("XSS 프로브(?q=<script>alert(1)</script>)를 FMD-06 로 막는다", () => {
    const v = inspectRequest("http://localhost/clubs?q=%3Cscript%3Ealert(1)%3C/script%3E", BROWSER_UA);
    expect(v.blocked).toBe(true);
    if (v.blocked) expect(v.rule).toBe("FMD-06");
  });

  it("스캐너 User-Agent(sqlmap)는 FMD-08 로 막고 일반 브라우저는 통과시킨다", () => {
    const bad = inspectRequest("http://localhost/", "sqlmap/1.8#stable (https://sqlmap.org)");
    expect(bad.blocked).toBe(true);
    if (bad.blocked) expect(bad.rule).toBe("FMD-08");
    expect(inspectRequest("http://localhost/", BROWSER_UA).blocked).toBe(false);
  });

  it("정상 경로(/, /login?next=/me, /api/health, /clubs?page=2)는 막지 않는다", () => {
    for (const p of ["/", "/login?next=/me", "/api/health", "/clubs?page=2", "/.well-known/security.txt"]) {
      expect(inspectRequest(`http://localhost${p}`, BROWSER_UA).blocked, p).toBe(false);
    }
  });

  it("같은 출처가 60초 안에 30회를 넘으면 429 빈도 제한 응답과 Retry-After 를 돌려준다", () => {
    const now = 1_800_000_000_000;
    for (let i = 0; i < RATE_LIMIT.max; i++) {
      expect(checkRateLimit("198.51.100.7", now).limited).toBe(false);
    }
    const over = checkRateLimit("198.51.100.7", now);
    expect(over.limited).toBe(true);
    expect(over.retryAfterSec).toBeGreaterThan(0);
    const verdict = inspectRequest("http://localhost/.env", BROWSER_UA);
    expect(verdict.blocked).toBe(true);
    if (verdict.blocked) {
      const res = blockedResponse(verdict, over);
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe(String(over.retryAfterSec));
      expect(res.headers.get("X-Frame-Options")).toBe("DENY");
      expect(res.headers.get(DEFENSE_HEADER)).toBe(`active/v${DEFENSE_VERSION}`);
    }
  });

  it("applySecurityHeaders 가 보안 헤더와 방어 표식을 붙이고 기존 헤더는 지킨다", () => {
    const res = applySecurityHeaders(
      new NextResponse("ok", { status: 200, headers: { "Content-Type": "text/plain", "X-Frame-Options": "SAMEORIGIN" } }),
    );
    expect(res.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get(DEFENSE_HEADER)).toBe("active/v5.0.0");
  });

  it("next.config.ts 의 headers() 와 poweredByHeader:false 가 방어 헤더와 일치한다", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const rules = await nextConfig.headers!();
    expect(rules[0].source).toBe("/(.*)");
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      expect(rules[0].headers.find((h) => h.key === key)?.value, key).toBe(value);
    }
  });

  it("proxy 가 /.env 를 403 으로 막고 정상 경로는 통과시킨다", async () => {
    const blocked = await proxy(new NextRequest("http://localhost/.env"));
    expect(blocked.status).toBe(403);
    expect(blocked.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const ok = await proxy(new NextRequest("http://localhost/", { headers: { "user-agent": BROWSER_UA } }));
    expect(ok.status).toBe(200);
    expect(ok.headers.get(DEFENSE_HEADER)).toBe(`active/v${DEFENSE_VERSION}`);
  });

  it("상태 엔드포인트 /api/security/status 가 버전·규칙·헤더를 JSON 으로 보고한다", async () => {
    const res = await securityStatus();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.defense.engine).toBe("firewall-map-plus");
    expect(body.defense.version).toBe(DEFENSE_VERSION);
    expect(body.defense.rules.length).toBe(DEFENSE_RULES.length);
    expect(body.defense.headers.length).toBe(8);
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
  });
});
