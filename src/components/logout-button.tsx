"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    const supabase = getSupabaseBrowserClient();
    await supabase?.auth.signOut();
    router.push("/");
    router.refresh();
    setBusy(false);
  }

  return (
    <button type="button" onClick={logout} disabled={busy} className="btn-ghost btn-sm">
      {busy ? "로그아웃 중…" : "로그아웃"}
    </button>
  );
}
