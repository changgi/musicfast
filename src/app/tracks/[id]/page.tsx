import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToPlaylistButton } from "@/components/add-to-playlist";
import { CheckIcon, DownloadIcon, LockIcon } from "@/components/icons";
import { LyricsView } from "@/components/lyrics-view";
import { PlayButton } from "@/components/play-button";
import { TrackBadge, TrackRow } from "@/components/track-row";
import { UnlockButton } from "@/components/unlock-button";
import {
  getSeries,
  getTrack,
  playlistsContaining,
  toPlayerQueue,
  toPlayerTrack,
  tracksBySeries,
} from "@/lib/catalog";
import { formatDuration } from "@/lib/format";
import { getViewer } from "@/lib/server/viewer";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const track = getTrack(id);
  if (!track) return { title: "곡을 찾을 수 없어요" };
  return {
    title: `${track.title} — ${track.artist}`,
    description: track.description.slice(0, 150),
    openGraph: {
      title: `${track.title} — ${track.artist}`,
      description: track.description.slice(0, 150),
      images: [track.cover],
    },
  };
}

export default async function TrackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const track = getTrack(id);
  if (!track) notFound();

  const viewer = await getViewer();
  const playerTrack = toPlayerTrack(track, viewer.access);
  const entitled = playerTrack.entitled;
  const series = getSeries(track.series);
  const siblings = tracksBySeries(track.series).filter((t) => t.id !== track.id);
  const shownSiblings = siblings.slice(0, 12);
  // Queue: this track first, then up to 49 more from the same series.
  const queue = toPlayerQueue([track, ...siblings.slice(0, 49)], viewer.access);
  const relatedPlaylists = playlistsContaining(track.id);
  const seriesHref = `/charts?series=${encodeURIComponent(track.series)}`;

  return (
    <div className="space-y-14 py-2">
      <nav className="text-xs text-paper-muted" aria-label="위치">
        <Link href="/charts" className="hover:text-paper">
          차트
        </Link>
        <span className="mx-2">/</span>
        <Link href={seriesHref} className="hover:text-paper">
          {series?.label ?? track.seriesLabel}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-paper-dim">{track.title}</span>
      </nav>

      <section className="grid gap-8 md:grid-cols-[minmax(0,340px)_1fr] md:items-start">
        <div className="relative mx-auto w-full max-w-[340px] md:mx-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={track.cover}
            alt={`${track.title} 커버`}
            className="aspect-square w-full rounded-2xl object-cover shadow-2xl shadow-black/60"
          />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TrackBadge track={track} access={viewer.access} />
            <span className="chip">{track.genreLabel}</span>
            <span className="chip">{track.vocal}</span>
            <span className="chip">{formatDuration(track.durationSec)}</span>
          </div>
          <h1 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{track.title}</h1>
          <p className="mt-2 text-sm text-paper-dim">
            {track.artist} <span className="mx-1 text-paper-muted">·</span> {track.seriesLabel} #{track.no}
            {series ? (
              <>
                {" "}
                <span className="mx-1 text-paper-muted">·</span>{" "}
                <Link href={seriesHref} className="text-amber hover:text-amber-soft">
                  {series.title}
                </Link>
              </>
            ) : null}
          </p>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-paper-dim">{track.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PlayButton track={playerTrack} queue={queue} variant="gold" />
            {!entitled ? (
              <UnlockButton trackId={track.id} coinPrice={track.coinPrice} signedIn={viewer.signedIn} />
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {entitled && viewer.signedIn ? (
              <a href={`/api/download/${track.id}`} className="btn-ghost btn-sm" download>
                <DownloadIcon className="h-4 w-4" />
                MP3 다운로드
              </a>
            ) : entitled && !viewer.signedIn ? (
              <Link href={`/login?next=${encodeURIComponent(`/tracks/${track.id}`)}`} className="btn-ghost btn-sm">
                <DownloadIcon className="h-4 w-4" />
                로그인하고 MP3 다운로드
              </Link>
            ) : null}
            <AddToPlaylistButton trackId={track.id} signedIn={viewer.signedIn} variant="button" />
          </div>

          <div className="mt-4 text-xs leading-relaxed text-paper-muted">
            {entitled ? (
              viewer.signedIn ? (
                <p className="flex items-start gap-1.5">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
                  {track.free
                    ? "무료 공개곡입니다. 전체 감상과 MP3 다운로드가 가능해요."
                    : "잠금 해제되어 전체 감상과 MP3 다운로드(개인 라이선스)가 가능합니다."}
                </p>
              ) : (
                <p>무료 공개곡입니다. 로그인하면 MP3 다운로드 기록이 계정에 남습니다.</p>
              )
            ) : (
              <p className="flex items-start gap-1.5">
                <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                미리듣기 {track.previewSeconds}초는 무료입니다. {track.coinPrice}코인으로 잠금 해제하거나{" "}
                <Link href="/pricing" className="font-semibold text-amber underline underline-offset-2">
                  무제한 패스
                </Link>
                로 전체 감상·다운로드할 수 있어요.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Lyrics */}
      <section aria-labelledby="lyrics-heading" className="card p-6 sm:p-8">
        <p className="label text-amber">가사</p>
        <h2 id="lyrics-heading" className="mt-1 mb-5 font-display text-2xl font-bold">
          {track.title} — 가사
        </h2>
        <LyricsView trackId={track.id} lrc={track.lrc} lyrics={track.lyrics} />
      </section>

      {relatedPlaylists.length > 0 ? (
        <section aria-labelledby="in-playlists">
          <p className="label text-amber">큐레이션</p>
          <h2 id="in-playlists" className="mt-1 mb-4 font-display text-2xl font-bold">
            이 곡이 담긴 플레이리스트
          </h2>
          <div className="flex flex-wrap gap-2">
            {relatedPlaylists.map((p) => (
              <Link key={p.slug} href={`/playlists/${p.slug}`} className="btn-ghost btn-sm">
                {p.title}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {siblings.length > 0 ? (
        <section aria-labelledby="same-volume">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="label text-amber">같은 시리즈</p>
              <h2 id="same-volume" className="mt-1 font-display text-2xl font-bold">
                {track.seriesLabel}의 다른 곡{" "}
                <span className="text-base font-normal text-paper-muted">({siblings.length}곡)</span>
              </h2>
            </div>
            <Link href={seriesHref} className="shrink-0 text-sm font-semibold text-amber hover:text-amber-soft">
              전체 보기 →
            </Link>
          </div>
          <ul className="card mt-4 divide-y divide-white/[0.05] p-1.5">
            {shownSiblings.map((t, i) => (
              <TrackRow key={t.id} track={t} access={viewer.access} queue={queue} index={i} />
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-xs text-paper-muted">
        <Link href={seriesHref} className="text-amber hover:text-amber-soft">
          ← {track.seriesLabel} 전체 곡 보기
        </Link>
      </p>
    </div>
  );
}
