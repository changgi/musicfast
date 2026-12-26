import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "로그인",
  description: "MusicFast 매직 링크 · Google 로그인",
  robots: { index: false, follow: false },
};

const CALLBACK_ERRORS: Record<string, string> = {
  supabase_not_configured: "지금은 로그인이 설정되지 않았어요. 미리듣기는 로그인 없이 들을 수 있어요.",
  exchange_failed: "로그인 링크를 처리하지 못했어요. 다시 시도해 주세요.",
  otp_failed: "로그인 링크가 만료됐어요. 새 링크를 요청해 주세요.",
  missing_code: "로그인 링크가 올바르지 않아요. 다시 시도해 주세요.",
  callback_failed: "로그인에 실패했어요. 다시 시도해 주세요.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string; error?: string }>;
}) {
  const resolved = (await searchParams) ?? {};
  const next =
    typeof resolved.next === "string" && resolved.next.startsWith("/") && !resolved.next.startsWith("//")
      ? resolved.next
      : "/me";
  const initialError =
    typeof resolved.error === "string"
      ? (CALLBACK_ERRORS[resolved.error] ?? "로그인에 실패했어요. 다시 시도해 주세요.")
      : null;

  return (
    <div className="mx-auto max-w-md py-6">
      <p className="label text-amber">Welcome</p>
      <h1 className="mt-2 font-display text-4xl font-bold leading-tight tracking-tight">
        로그인하고
        <br />
        음원을 이어서 들어 보세요
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-paper-dim">
        매직 링크 또는 Google 계정 한 번이면 코인 지갑, 무제한 패스, 잠금 해제한 곡, 내 플레이리스트가 계정에 저장돼요.
      </p>
      <div className="mt-6">
        <LoginForm configured={isSupabaseConfigured()} next={next} initialError={initialError} />
      </div>
      <Link href="/" className="mt-5 block text-center text-xs text-paper-muted underline underline-offset-4">
        로그인 없이 미리듣기만 들으러 가기
      </Link>
    </div>
  );
}
