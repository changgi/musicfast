/**
 * Firewall Map+ 공통 방어 계층 (v5.0.0) — 보안 헤더 · 악성 스캐너 경로 차단 · 프로브 차단 · 상태 보고
 *
 * Firewall Map+(https://changgi.github.io/opnsense-firewall-map-plus/)의 전 조직 보안 관제와
 * 짝을 이루는 애플리케이션 쪽 방어선입니다. Next.js 16 `proxy.ts`(옛 middleware.ts)와
 * `next.config.ts` 가 이 모듈을 함께 사용합니다.
 *
 *  - SECURITY_HEADERS  : HSTS · CSP · X-Frame-Options · X-Content-Type-Options · Referrer-Policy ·
 *                        Permissions-Policy · Cross-Origin-Opener-Policy · X-DNS-Prefetch-Control
 *  - inspectRequest()  : 악성 스캐너 경로(/.env · /.git · /wp-login.php · *.php …) · 경로 순회 ·
 *                        SQLi/XSS 프로브 · 스캐너 User-Agent 를 규칙 ID(FMD-01~FMD-08)로 판정
 *  - checkRateLimit()  : 같은 출처의 공격성 요청이 60초에 30회를 넘으면 429 (인스턴스 단위 최선 노력)
 *  - applySecurityHeaders() : 모든 응답에 보안 헤더와 `x-firewall-map-defense` 표식을 붙임
 *
 * 비밀값은 읽지도 기록하지도 않습니다. 로그에는 규칙 ID · 메서드 · 경로만 남깁니다.
 */
import { NextResponse } from "next/server";

export const DEFENSE_VERSION = "5.0.0";
export const DEFENSE_HEADER = "x-firewall-map-defense";

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; font-src 'self' data:; connect-src 'self' https: wss:; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https:; object-src 'none'; upgrade-insecure-requests",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(self), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-DNS-Prefetch-Control": "off",
};

export type DefenseVerdict =
  | { blocked: false; rule: null }
  | { blocked: true; rule: string; label: string };

export type DefenseRule = {
  id: string;
  label: string;
  /** pathname(디코딩) · rawUrl · search(디코딩) · userAgent 를 받아 해당하면 true */
  match: (v: { pathname: string; rawUrl: string; search: string; userAgent: string }) => boolean;
};

const SECRET_PATH_RE =
  /(^|\/)(\.env(\.[a-z0-9_-]+)?|\.git|\.svn|\.hg|\.aws|\.ssh|\.docker|\.ds_store|\.htaccess|\.htpasswd|wp-config\.php|web\.config|id_rsa)(\/|$)/i;
const SCANNER_PATH_RE =
  /(^|\/)(wp-admin|wp-login\.php|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|adminer|vendor\/phpunit|actuator|cgi-bin|boaform|hnap1|gponform|autodiscover|owa|solr|druid)(\/|$|\.)/i;
const SCRIPT_EXT_RE = /\.(php|asp|aspx|jsp|cgi)(\/|$)/i;
const TRAVERSAL_RE = /(\.\.\/|%2e%2e|\.\.%2f|%2e%2e%2f|\.\.\\|%5c\.\.)/i;
const SQLI_RE =
  /(\bunion\b[\s+]+(\ball\b[\s+]+)?\bselect\b|information_schema|\b(or|and)\b[\s+]+['"]?\d+['"]?\s*=\s*['"]?\d+|\bsleep\s*\(\s*\d|\bbenchmark\s*\(|\bwaitfor\s+delay\b|;\s*drop\s+table)/i;
const XSS_RE =
  /(<\s*script|%3c\s*script|\bon(error|load|click|mouseover)\s*=|javascript\s*:|document\.cookie|<iframe|%3ciframe)/i;
const SENSITIVE_FILE_RE =
  /(^|\/)(config\.json|server-status|backup\.(sql|zip|tar|tar\.gz)|dump\.sql|database\.sql|composer\.lock)(\/|$)/i;
const SCANNER_UA_RE = /(sqlmap|nikto|nmap|masscan|dirbuster|gobuster|wpscan|nuclei|acunetix|nessus|zgrab|fimap|w3af)/i;

export const DEFENSE_RULES: ReadonlyArray<DefenseRule> = [
  { id: "FMD-01", label: "비밀·버전관리 메타 파일 접근", match: ({ pathname }) => SECRET_PATH_RE.test(pathname) },
  { id: "FMD-02", label: "CMS·관리 콘솔 스캐너 경로", match: ({ pathname }) => SCANNER_PATH_RE.test(pathname) },
  { id: "FMD-03", label: "PHP·스크립트 실행 파일 요청", match: ({ pathname }) => SCRIPT_EXT_RE.test(pathname) },
  {
    id: "FMD-04",
    label: "경로 순회(Path Traversal)",
    match: ({ pathname, rawUrl }) => TRAVERSAL_RE.test(pathname) || TRAVERSAL_RE.test(rawUrl),
  },
  { id: "FMD-05", label: "SQL 인젝션 프로브", match: ({ search }) => SQLI_RE.test(search) },
  { id: "FMD-06", label: "XSS 프로브", match: ({ search }) => XSS_RE.test(search) },
  { id: "FMD-07", label: "민감 설정·백업 파일 접근", match: ({ pathname }) => SENSITIVE_FILE_RE.test(pathname) },
  { id: "FMD-08", label: "스캐너 User-Agent", match: ({ userAgent }) => SCANNER_UA_RE.test(userAgent) },
];

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** 요청 URL · User-Agent 를 보고 차단 여부를 판정한다. 어떤 규칙에도 걸리지 않으면 통과. */
export function inspectRequest(rawUrl: string, userAgent?: string | null): DefenseVerdict {
  let pathname = "";
  let search = "";
  try {
    const u = new URL(rawUrl, "http://localhost");
    pathname = safeDecode(u.pathname).toLowerCase();
    search = safeDecode(u.search).toLowerCase();
  } catch {
    pathname = safeDecode(String(rawUrl || "")).toLowerCase();
  }
  const v = {
    pathname,
    rawUrl: String(rawUrl || "").toLowerCase(),
    search: search + " " + String(rawUrl || "").toLowerCase(),
    userAgent: String(userAgent || ""),
  };
  for (const rule of DEFENSE_RULES) {
    if (rule.match(v)) return { blocked: true, rule: rule.id, label: rule.label };
  }
  return { blocked: false, rule: null };
}

export const RATE_LIMIT = { windowMs: 60_000, max: 30 } as const;

const attackLog = new Map<string, number[]>();
const ruleCounters = new Map<string, number>();
let startedAt = Date.now();

/** 공격성 요청의 출처별 빈도 제한 — 60초 창에 30회를 넘으면 limited=true. 인스턴스 메모리 기준. */
export function checkRateLimit(ip: string, now: number = Date.now()): { limited: boolean; retryAfterSec: number } {
  const key = String(ip || "unknown").slice(0, 64) || "unknown";
  const recent = (attackLog.get(key) || []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  if (attackLog.size > 5000) attackLog.clear();
  attackLog.set(key, recent);
  if (recent.length > RATE_LIMIT.max) {
    return { limited: true, retryAfterSec: Math.max(1, Math.ceil((recent[0] + RATE_LIMIT.windowMs - now) / 1000)) };
  }
  return { limited: false, retryAfterSec: 0 };
}

/** Vercel·프록시 뒤에서도 동작하는 출처 IP 추출 (헤더 없으면 "unknown"). */
export function clientIp(headers: Pick<Headers, "get">): string {
  const xff = headers.get("x-forwarded-for") || "";
  const first = xff.split(",")[0].trim();
  return (first || headers.get("x-real-ip") || "unknown").slice(0, 64);
}

export function recordBlock(rule: string): void {
  ruleCounters.set(rule, (ruleCounters.get(rule) || 0) + 1);
}

export function logBlocked(method: string, pathname: string, rule: string, limited: boolean): void {
  recordBlock(rule);
  const safePath = String(pathname || "/").replace(/[\r\n]/g, "").slice(0, 120);
  // 규칙 ID · 메서드 · 경로만 남긴다 (쿼리 문자열·헤더·비밀값 없음).
  console.warn(`[firewall-map+ ${DEFENSE_VERSION}] blocked ${rule}${limited ? " (rate-limited 429)" : ""} ${method} ${safePath}`);
}

export function getDefenseStats(): {
  blockedTotal: number;
  byRule: Record<string, number>;
  trackedSources: number;
  since: string;
} {
  let total = 0;
  const byRule: Record<string, number> = {};
  ruleCounters.forEach((n, k) => {
    byRule[k] = n;
    total += n;
  });
  return { blockedTotal: total, byRule, trackedSources: attackLog.size, since: new Date(startedAt).toISOString() };
}

/** 시험용 — 모듈 상태를 비운다. */
export function resetDefenseState(): void {
  attackLog.clear();
  ruleCounters.clear();
  startedAt = Date.now();
}

/** 모든 응답에 보안 헤더(없는 것만)와 방어 표식을 붙인다. */
export function applySecurityHeaders<T extends NextResponse>(response: T): T {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!response.headers.has(key)) response.headers.set(key, value);
  }
  response.headers.set(DEFENSE_HEADER, `active/v${DEFENSE_VERSION}`);
  return response;
}

/** 차단 응답 — 403(또는 빈도 초과 시 429 + Retry-After). 본문은 규칙 ID 만 담은 JSON. */
export function blockedResponse(verdict: Extract<DefenseVerdict, { blocked: true }>, rl: { limited: boolean; retryAfterSec: number }): NextResponse {
  const status = rl.limited ? 429 : 403;
  const body = JSON.stringify({
    error: { code: rl.limited ? "rate_limited" : "blocked", rule: verdict.rule, layer: `firewall-map-plus/${DEFENSE_VERSION}` },
  });
  const res = new NextResponse(body, {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
  if (rl.limited) res.headers.set("Retry-After", String(rl.retryAfterSec));
  return applySecurityHeaders(res);
}
