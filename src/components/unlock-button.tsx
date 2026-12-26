"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CoinIcon, LockIcon } from "@/components/icons";

export function UnlockButton({
  trackId,
  coinPrice,
  signedIn,
  className = "",
}: {
  trackId: string;
  coinPrice: number;
  signedIn: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needCoins, setNeedCoins] = useState(false);

  async function unlock() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(`/tracks/${trackId}`)}`);
      return;
    }
    setBusy(true);
    setError(null);
    setNeedCoins(false);
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/tracks/${trackId}`)}`);
        return;
      }
      if (res.status === 402) {
        setNeedCoins(true);
        setError(data?.error?.message ?? "코인이 부족해요.");
        return;
      }
      setError(data?.error?.message ?? "잠금 해제에 실패했어요. 다시 시도해 주세요.");
    } catch {
      setError("네트워크 오류로 잠금 해제를 완료하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <button type="button" onClick={unlock} disabled={busy} className="btn-gold w-full sm:w-auto">
        <LockIcon className="h-4 w-4" />
        <CoinIcon className="h-4 w-4" />
        {busy ? "해제 중…" : signedIn ? `${coinPrice}코인으로 잠금 해제` : `로그인하고 ${coinPrice}코인으로 잠금 해제`}
      </button>
      {error ? (
        <p className="mt-2 text-xs leading-relaxed text-ember">
          {error}
          {needCoins ? (
            <>
              {" "}
              <Link href="/pricing" className="font-semibold text-amber underline underline-offset-2">
                코인 충전 · 패스 보기 →
              </Link>
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
