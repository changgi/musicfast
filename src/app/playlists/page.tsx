import type { Metadata } from "next";
import Link from "next/link";
import { PlaylistCard } from "@/components/playlist-card";
import { PLAYLISTS, TOTAL_TRACKS, seriesByGroup } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "플레이리스트",
  description: `새벽 발라드부터 페스티벌 EDM까지 — AiM 음원 ${TOTAL_TRACKS.toLocaleString("en-US")}곡을 무드별 큐레이션과 시리즈별 자동 플레이리스트로 만나 보세요.`,
};

export default function PlaylistsPage() {
  const volumes = seriesByGroup("volumes");
  const collections = seriesByGroup("collections");
  const playlists = [...volumes, ...collections];

  return (
    <div className="space-y-12 py-2">
      <div>
        <p className="label text-amber">큐레이션</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">플레이리스트</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-dim">
          무드와 장르로 묶은 큐레이션 {PLAYLISTS.length}종과 Vol.01~Vol.10·컬렉션을 그대로 묶은 시리즈 플레이리스트 {playlists.length}종.
          로그인하면 나만의 플레이리스트도 만들 수 있어요.
        </p>
      </div>

      <section aria-labelledby="curated-heading">
        <h2 id="curated-heading" className="font-display text-2xl font-bold">
          큐레이션 플레이리스트
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {PLAYLISTS.map((p) => (
            <PlaylistCard key={p.slug} playlist={p} />
          ))}
        </div>
      </section>

      <section aria-labelledby="series-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label text-amber">자동 플레이리스트</p>
            <h2 id="series-heading" className="mt-1 font-display text-2xl font-bold">
              시리즈별 전체 곡
            </h2>
            <p className="mt-2 text-sm text-paper-dim">
              시리즈를 누르면 그 시리즈의 전체 곡이 카탈로그에서 필터됩니다 (24곡씩 페이지).
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {playlists.map((s) => (
            <Link
              key={s.code}
              href={`/charts?series=${encodeURIComponent(s.code)}`}
              className="group card overflow-hidden transition-colors hover:border-amber/40"
            >
              <div className="relative aspect-square overflow-hidden bg-ink-700">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.cover}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute bottom-2 right-2 rounded-full bg-ink-900/80 px-2.5 py-1 text-[11px] font-semibold text-paper">
                  {s.trackCount}곡
                </span>
              </div>
              <div className="p-4">
                <p className="font-mono text-[11px] text-amber">{s.label}</p>
                <p className="mt-0.5 font-display text-lg font-bold leading-snug text-paper">{s.title}</p>
                <p className="mt-1 truncate text-xs text-paper-muted">{s.genres}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
