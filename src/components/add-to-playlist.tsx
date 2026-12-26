"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon, ListIcon, PlusIcon } from "@/components/icons";

type UserPlaylist = { id: string; name: string; trackIds: string[] };

export function AddToPlaylistButton({
  trackId,
  signedIn,
  variant = "icon",
}: {
  trackId: string;
  signedIn: boolean;
  variant?: "icon" | "button";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/playlists", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { playlists?: UserPlaylist[] };
        setPlaylists(data.playlists ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  function handleOpen() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(`/tracks/${trackId}`)}`);
      return;
    }
    setError(null);
    if (!open) void load();
    setOpen((v) => !v);
  }

  async function toggle(id: string, has: boolean) {
    setBusyId(id);
    setError(null);
    try {
      const res = has
        ? await fetch(`/api/playlists/${id}/items?trackId=${encodeURIComponent(trackId)}`, { method: "DELETE" })
        : await fetch(`/api/playlists/${id}/items`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ trackId }),
          });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(data?.error?.message ?? "플레이리스트를 바꾸지 못했어요.");
        return;
      }
      setPlaylists((list) =>
        list.map((p) =>
          p.id === id
            ? { ...p, trackIds: has ? p.trackIds.filter((t) => t !== trackId) : [...p.trackIds, trackId] }
            : p,
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function createAndAdd(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setBusyId("new");
    setError(null);
    try {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = (await res.json().catch(() => null)) as
        | { playlist?: { id: string; name: string }; error?: { message?: string } }
        | null;
      if (!res.ok || !data?.playlist) {
        setError(data?.error?.message ?? "플레이리스트를 만들지 못했어요.");
        return;
      }
      const id = data.playlist.id;
      await fetch(`/api/playlists/${id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId }),
      });
      setNewName("");
      await load();
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="relative" ref={rootRef}>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={handleOpen}
          aria-label="플레이리스트에 담기"
          aria-expanded={open}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-paper-muted transition-colors hover:border-amber hover:text-amber"
        >
          <ListIcon className="h-4 w-4" />
        </button>
      ) : (
        <button type="button" onClick={handleOpen} aria-expanded={open} className="btn-ghost w-full sm:w-auto">
          <ListIcon className="h-4 w-4" />
          플레이리스트에 담기
        </button>
      )}

      {open ? (
        <div className="absolute right-0 top-11 z-30 w-64 rounded-2xl border border-white/10 bg-ink-800 p-3 shadow-2xl shadow-black/60">
          <p className="label">내 플레이리스트</p>
          {loading ? (
            <p className="mt-2 text-xs text-paper-muted">불러오는 중…</p>
          ) : playlists.length === 0 ? (
            <p className="mt-2 text-xs leading-relaxed text-paper-muted">아직 플레이리스트가 없어요. 아래에서 첫 플레이리스트를 만들어 보세요.</p>
          ) : (
            <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto">
              {playlists.map((p) => {
                const has = p.trackIds.includes(trackId);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => toggle(p.id, has)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                        has ? "bg-amber/10 text-amber" : "text-paper-dim hover:bg-white/5 hover:text-paper"
                      }`}
                    >
                      <span className="truncate">{p.name}</span>
                      {has ? <CheckIcon className="h-4 w-4 shrink-0" /> : <PlusIcon className="h-4 w-4 shrink-0 opacity-60" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form onSubmit={createAndAdd} className="mt-3 flex gap-1.5 border-t border-white/10 pt-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={60}
              placeholder="새 플레이리스트"
              aria-label="새 플레이리스트 이름"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-ink-900 px-2.5 py-1.5 text-xs text-paper placeholder:text-paper-muted focus:border-amber focus:outline-none"
            />
            <button type="submit" disabled={busyId === "new" || !newName.trim()} className="btn-gold btn-sm shrink-0">
              추가
            </button>
          </form>
          {error ? <p className="mt-2 text-[11px] leading-relaxed text-ember">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
