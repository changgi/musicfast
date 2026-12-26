"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PlaylistCreateForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(data?.error?.message ?? "플레이리스트를 만들지 못했어요.");
        return;
      }
      setName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={60}
        placeholder="새 플레이리스트 이름"
        aria-label="새 플레이리스트 이름"
        className="min-w-0 flex-1 rounded-xl border border-white/15 bg-ink-900 px-3.5 py-2 text-sm text-paper placeholder:text-paper-muted focus:border-amber focus:outline-none"
      />
      <button type="submit" disabled={busy || !name.trim()} className="btn-gold btn-sm shrink-0">
        {busy ? "만드는 중…" : "플레이리스트 만들기"}
      </button>
      {error ? <span className="sr-only">{error}</span> : null}
    </form>
  );
}

export function RemovePlaylistItemButton({ playlistId, trackId }: { playlistId: string; trackId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    await fetch(`/api/playlists/${playlistId}/items?trackId=${encodeURIComponent(trackId)}`, { method: "DELETE" });
    router.refresh();
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={busy}
      className="rounded-lg px-2 py-1 text-[11px] text-paper-muted hover:bg-white/5 hover:text-paper"
    >
      빼기
    </button>
  );
}

export function DeletePlaylistButton({ playlistId }: { playlistId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function remove() {
    setBusy(true);
    await fetch(`/api/playlists/${playlistId}`, { method: "DELETE" });
    router.refresh();
    setBusy(false);
    setConfirming(false);
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded-lg px-2 py-1 text-[11px] text-paper-muted hover:bg-white/5 hover:text-paper"
      >
        삭제
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button type="button" onClick={remove} disabled={busy} className="rounded-lg bg-ember/20 px-2 py-1 text-[11px] text-ember">
        {busy ? "삭제 중…" : "정말 삭제"}
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="rounded-lg px-2 py-1 text-[11px] text-paper-muted">
        취소
      </button>
    </span>
  );
}
