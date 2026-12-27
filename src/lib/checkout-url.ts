/**
 * Polar.sh 결제 페이지 주소인지 확인한다.
 *
 * POST /api/checkout 응답의 url 을 window.location.href 에 넣기 전에
 * https 이고 호스트가 polar.sh(또는 *.polar.sh)인 주소만 허용한다 —
 * 열린 리다이렉트 방지 (KR-GOV-KISA-5-02-OPEN-REDIRECT).
 */
export function isAllowedCheckoutUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return host === "polar.sh" || host.endsWith(".polar.sh");
  } catch {
    return false;
  }
}
