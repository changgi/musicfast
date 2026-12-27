"use client";

import Link from "next/link";
import { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const NEXT_COOKIE = "mf_next";

function rememberNext(next: string) {
  try {
    document.cookie = `${NEXT_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=900; samesite=lax${window.location.protocol === "https:" ? "; secure" : ""}`;  // nextsast:ignore ULTRA-SESS-001 — 로그인 후 복귀 전용 보조 쿠키(세션 아님·JS 가 읽어야 해 HttpOnly 불가, Secure 는 https 에서 부여)
  } catch {
    // cookie is optional — callback falls back to /me
  }
}

export function LoginForm({
  configured,
  next,
  initialError,
}: {
  configured: boolean;
  next: string;
  initialError: string | null;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  async function handleGoogle() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("지금은 로그인을 설정하고 있어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    setError(null);
    setBusy("google");
    rememberNext(next);
    // Exact allow-listed redirect URL (no query string).
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (oauthError) {
      setError("Google 로그인을 시작하지 못했어요. 다시 시도해 주세요.");
      setBusy(null);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("이메일 주소를 확인해 주세요.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("지금은 로그인을 설정하고 있어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    setBusy("email");
    try {
      rememberNext(next);
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (otpError) {
        setError(
          otpError.message.toLowerCase().includes("rate")
            ? "로그인 메일을 너무 많이 보냈어요. 잠시 후 다시 시도해 주세요."
            : "로그인 메일을 보내지 못했어요. 이메일을 확인하고 다시 시도해 주세요.",
        );
        setBusy(null);
        return;
      }
      setSent(true);
    } catch {
      setError("네트워크 오류로 로그인 메일을 보내지 못했어요.");
    }
    setBusy(null);
  }

  if (!configured) {
    return (
      <div className="card p-5 text-[13px] leading-relaxed text-paper-dim">
        Supabase 환경 변수가 아직 없어 로그인을 쓸 수 없어요. 미리듣기는 로그인 없이 그대로 들을 수 있어요.
        <Link href="/" className="mt-3 block text-center text-[13px] font-bold text-amber">
          미리듣기 들으러 가기 →
        </Link>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="card p-6 text-center">
        <p className="text-base font-bold">메일함을 확인해 주세요</p>
        <p className="mt-2 text-[13px] leading-relaxed text-paper-dim">
          <span className="font-bold text-paper">{email.trim().toLowerCase()}</span>로 로그인 링크를 보냈어요.
          <br />
          메일의 버튼을 누르면 자동으로 로그인됩니다.
        </p>
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setEmail("");
          }}
          className="mt-4 text-xs text-paper-muted underline underline-offset-4"
        >
          다른 이메일로 다시 보내기
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={handleGoogle} disabled={busy !== null} className="btn-ghost w-full">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.4 2.9-7.3Z" />
          <path fill="currentColor" opacity=".7" d="M12 22c2.7 0 5-.9 6.7-2.5l-3.3-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.2H3v2.6A10 10 0 0 0 12 22Z" />
          <path fill="currentColor" opacity=".45" d="M6.4 13.8a6 6 0 0 1 0-3.6V7.6H3a10 10 0 0 0 0 8.8l3.4-2.6Z" />
          <path fill="currentColor" opacity=".85" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3 7.6l3.4 2.6C7.2 7.7 9.4 5.9 12 5.9Z" />
        </svg>
        {busy === "google" ? "이동 중…" : "Google로 계속하기"}
      </button>

      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] uppercase tracking-[0.2em] text-paper-muted">또는 이메일로</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={submit} className="card p-5">
        <label htmlFor="email" className="label">
          이메일
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-2 w-full rounded-xl border border-white/15 bg-ink-900 px-4 py-3 text-[15px] text-paper placeholder:text-paper-muted focus:border-amber focus:outline-none"
        />
        {error && <p className="mt-2 text-xs text-ember">{error}</p>}
        <button type="submit" disabled={busy !== null} className="btn-gold mt-3 w-full">
          {busy === "email" ? "메일 보내는 중…" : "매직 링크로 로그인"}
        </button>
        <p className="mt-3 text-center text-[11.5px] leading-relaxed text-paper-muted">
          비밀번호 없이 이메일 링크 한 번으로 로그인해요.
          <br />
          로그인하면 코인 지갑·패스·잠금 해제·플레이리스트가 계정에 저장됩니다.
        </p>
      </form>
    </div>
  );
}
