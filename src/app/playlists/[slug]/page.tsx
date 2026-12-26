import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayAllButton } from "@/components/play-button";
import { TrackRow } from "@/components/track-row";
import { PLAYLISTS, getPlaylist, toPlayerQueue, tracksInPlaylist } from "@/lib/catalog";
import { getViewer } from "@/lib/server/viewer";

export function generateStaticParams() {
  return PLAYLISTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const playlist = getPlaylist(slug);
  if (!playlist) return { title: "플레이리스트를 찾을 수 없어요" };
  return {
    title: `${playlist.title} — 플레이리스트`,
    description: playlist.description,
    openGraph: {
      title: playlist.title,
      description: playlist.description,
      images: [playlist.cover],
    },
  };
}

export default async function PlaylistPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const playlist = getPlaylist(slug);
  if (!playlist) notFound();

  const viewer = await getViewer();
  const tracks = tracksInPlaylist(slug);
  const queue = toPlayerQueue(tracks, viewer.access);
  const totalSec = tracks.reduce((n, t) => n + t.durationSec, 0);
  const minutes = Math.round(totalSec / 60);

  return (
    <div className="space-y-12 py-2">
      <nav className="text-xs text-paper-muted" aria-label="위치">
        <Link href="/playlists" className="hover:text-paper">
          플레이리스트
        </Link>
        <span className="mx-2">/</span>
        <span className="text-paper-dim">{playlist.title}</span>
      </nav>

      <section className="grid gap-7 sm:grid-cols-[220px_1fr] sm:items-end">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={playlist.cover}
          alt={`${playlist.title} 커버`}
          className="aspect-square w-full max-w-[220px] rounded-2xl object-cover shadow-2xl shadow-black/60"
        />
        <div>
          <p className="label text-amber">플레이리스트</p>
          <h1 className="mt-1 font-display text-4xl font-bold leading-tight tracking-tight">{playlist.title}</h1>
          <p className="mt-2 text-sm text-paper-dim">{playlist.subtitle}</p>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-paper-dim">{playlist.description}</p>
          <p className="mt-3 text-xs text-paper-muted">
            {playlist.count}곡 <span className="mx-1">·</span> 약 {minutes}분
          </p>
          <div className="mt-5">
            <PlayAllButton queue={queue} label="전체 재생" />
          </div>
        </div>
      </section>

      <section aria-label="수록곡">
        <ul className="card divide-y divide-white/[0.05] p-1.5">
          {tracks.map((track, i) => (
            <TrackRow key={track.id} track={track} access={viewer.access} queue={queue} rank={i + 1} index={i} />
          ))}
        </ul>
      </section>
    </div>
  );
}
