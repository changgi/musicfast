import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/server/supabase";

/** Record a failed sign-in (never the code or token itself) and bounce to /login. */
function signInFailure(origin: string, reason: string, code?: string): NextResponse {
  console.warn(
    "[auth/callback] sign-in failure:",
    JSON.stringify({ reason, code: code ?? null, at: new Date().toISOString() }),
  );
  return NextResponse.redirect(new URL(`/login?error=${reason}`, origin));
}

/**
 * Magic-link / OAuth callback.
 *  - PKCE links arrive with `?code=...` → exchangeCodeForSession
 *  - Email templates using token_hash arrive with `?token_hash=...&type=...`
 * On success: redirect to `next` (default /me). `next` comes from the query or,
 * for the exact allow-listed redirect URL (…/auth/callback), from the short-lived
 * mf_next cookie set by /login.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const cookieNext = request.cookies.get("mf_next")?.value;
  const rawNext = url.searchParams.get("next") ?? (cookieNext ? decodeURIComponent(cookieNext) : "/me");
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/me";

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(new URL("/login?error=supabase_not_configured", url.origin));
  }

  try {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return signInFailure(url.origin, "exchange_failed", error.code ?? error.message);
      }
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type as EmailOtpType,
      });
      if (error) {
        return signInFailure(url.origin, "otp_failed", error.code ?? error.message);
      }
    } else {
      return signInFailure(url.origin, "missing_code");
    }
  } catch (error) {
    return signInFailure(url.origin, "callback_failed", error instanceof Error ? error.message : undefined);
  }

  const response = NextResponse.redirect(new URL(next, url.origin));
  if (cookieNext) response.cookies.set("mf_next", "", { maxAge: 0, path: "/" });  // nextsast:ignore ULTRA-SESS-001 — maxAge 0 쿠키 삭제(값 없음·세션 아님)
  return response;
}
