import type { Metadata } from "next";
import { PlaylistCard } from "@/components/playlist-card";
import { PLAYLISTS } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "플레이리스트",
  description: "새벽 발라드부터 페스티벌 EDM까지 — AiM 음원을 무드별로 고른 MusicFast 큐레이션 플레이리스트.",
};

export default function PlaylistsPage() {
  return (
    <div className="py-2">
      <p className="label text-amber">큐레이션</p>
      <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">플레이리스트</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-dim">
        무드와 장르로 묶은 {PLAYLISTS.length}개의 큐레이션 플레이리스트. 로그인하면 나만의 플레이리스트도 만들 수 있어요.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {PLAYLISTS.map((p) => (
          <PlaylistCard key={p.slug} playlist={p} />
        ))}
      </div>
    </div>
  );
}
