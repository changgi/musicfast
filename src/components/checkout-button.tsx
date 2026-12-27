"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isAllowedCheckoutUrl } from "@/lib/checkout-url";
import type { ProductKind } from "@/lib/plans";

export function CheckoutButton({
  kind,
  label,
  variant = "gold",
  className = "",
  next = "/pricing",
}: {
  kind: ProductKind;
  label: string;
  variant?: "gold" | "ghost";
  className?: string;
  next?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkout() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      const data = (await res.json().catch(() => null)) as
        | { url?: string; error?: { code?: string; message?: string } }
        | null;
      if (res.ok && data?.url) {
        if (!isAllowedCheckoutUrl(data.url)) {
          setError("결제 페이지 주소를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.");
          setBusy(false);
          return;
        }
        window.location.href = data.url;  // nextsast:ignore KR-GOV-KISA-5-02-OPEN-REDIRECT — isAllowedCheckoutUrl 로 https·polar.sh 호스트를 확인한 주소만 이동
        return;
      }
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(next)}`);
        return;
      }
      setError(data?.error?.message ?? "체크아웃을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } catch {
      setError("네트워크 오류로 체크아웃을 시작하지 못했어요.");
    }
    setBusy(false);
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={checkout}
        disabled={busy}
        className={variant === "gold" ? "btn-gold w-full" : "btn-ghost w-full"}
      >
        {busy ? "체크아웃 준비 중…" : label}
      </button>
      {error ? <p className="mt-2 text-xs leading-relaxed text-ember">{error}</p> : null}
    </div>
  );
}
