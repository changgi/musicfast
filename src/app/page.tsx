import Link from "next/link";
import { PlayButton } from "@/components/play-button";
import { PlaylistCard } from "@/components/playlist-card";
import { TrackBadge, TrackRow } from "@/components/track-row";
import { CoinIcon, DownloadIcon, ListIcon } from "@/components/icons";
import {
  PLAYLISTS,
  TOTAL_TRACKS,
  VOLUMES,
  freeTracks,
  rankedTracks,
  seriesByGroup,
  toPlayerQueue,
  toPlayerTrack,
  tracksByVolume,
  type Track,
} from "@/lib/catalog";
import { formatDuration } from "@/lib/format";
import { getViewer } from "@/lib/server/viewer";

export default async function HomePage() {
  const viewer = await getViewer();
  const ranked = rankedTracks();
  const hero = ranked[0];
  const top8 = ranked.slice(0, 8);
  const queue = toPlayerQueue(ranked, viewer.access);
  const heroTrack = toPlayerTrack(hero, viewer.access);
  const free = freeTracks();
  const heroEntitled = heroTrack.entitled;
  const collections = seriesByGroup("collections");

  return (
    <div className="space-y-16 pb-6">
      {/* Hero */}
      <section className="grid gap-8 pt-2 md:grid-cols-[minmax(0,320px)_1fr] md:items-end">
        <div className="relative mx-auto w-full max-w-[320px] md:mx-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hero.cover}
            alt={`${hero.title} 커버`}
            className="aspect-square w-full rounded-2xl object-cover shadow-2xl shadow-black/60"
          />
          <span className="chip absolute left-3 top-3 border-amber/30 bg-ink-900/85 text-amber backdrop-blur">
            이번 주 에디터 픽
          </span>
        </div>

        <div className="min-w-0">
          <p className="label text-amber">
            Vol.{String(hero.volume).padStart(2, "0")} · {hero.genreLabel}
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl">
            {hero.title}
          </h1>
          <p className="mt-3 text-sm text-paper-dim">
            {hero.artist} <span className="mx-1 text-paper-muted">·</span> {hero.vocal}{" "}
            <span className="mx-1 text-paper-muted">·</span> {formatDuration(hero.durationSec)}
          </p>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-paper-dim">{hero.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PlayButton track={heroTrack} queue={queue} variant="gold" />
            {heroEntitled ? (
              <Link href={`/tracks/${hero.id}`} className="btn-ghost">
                가사 · 다운로드
              </Link>
            ) : (
              <Link href={`/tracks/${hero.id}`} className="btn-ghost">
                {hero.coinPrice}코인으로 잠금 해제 · 가사
              </Link>
            )}
          </div>
          <p className="mt-3 text-xs text-paper-muted">
            {heroEntitled
              ? hero.free
                ? "무료 공개곡이에요. 로그인 없이 전체를 들을 수 있어요."
                : "잠금 해제된 곡이에요. 전체 감상과 MP3 다운로드가 가능합니다."
              : `미리듣기 ${hero.previewSeconds}초는 무료 · 잠금 해제하면 전체 감상과 MP3 다운로드.`}
          </p>
        </div>
      </section>

      {/* Chart top 8 */}
      <section aria-labelledby="chart-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label text-amber">차트</p>
            <h2 id="chart-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              이번 주 추천 TOP 8
            </h2>
          </div>
          <Link href="/charts" className="shrink-0 text-sm font-semibold text-amber hover:text-amber-soft">
            전체 {TOTAL_TRACKS.toLocaleString("en-US")}곡 보기 →
          </Link>
        </div>
        <ul className="card mt-5 divide-y divide-white/[0.05] p-1.5">
          {top8.map((track, i) => (
            <TrackRow key={track.id} track={track} access={viewer.access} queue={queue} rank={i + 1} index={i} />
          ))}
        </ul>
      </section>

      {/* Curated playlists */}
      <section aria-labelledby="playlist-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label text-amber">큐레이션</p>
            <h2 id="playlist-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              플레이리스트
            </h2>
          </div>
          <Link href="/playlists" className="shrink-0 text-sm font-semibold text-amber hover:text-amber-soft">
            전체 보기 →
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
          {PLAYLISTS.slice(0, 4).map((p) => (
            <PlaylistCard key={p.slug} playlist={p} />
          ))}
        </div>
      </section>

      {/* Free tracks */}
      <section aria-labelledby="free-heading">
        <div>
          <p className="label text-moss">무료 공개</p>
          <h2 id="free-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            로그인 없이 전체 감상
          </h2>
          <p className="mt-2 text-sm text-paper-dim">
            시리즈마다 한 곡씩, 아무 제한 없이 끝까지 들을 수 있는 무료 공개곡 {free.length}곡.
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {free.map((track) => (
            <FreeTrackCard key={track.id} track={track} queue={queue} viewerAccess={viewer.access} />
          ))}
        </div>
      </section>

      {/* Volumes rail */}
      <section aria-labelledby="volume-heading">
        <div>
          <p className="label text-amber">1,000곡 아카이브</p>
          <h2 id="volume-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            볼륨별로 듣기
          </h2>
          <p className="mt-2 text-sm text-paper-dim">
            AiM 1,000곡 아카이브를 Vol.01~Vol.10 열 개 볼륨으로 나눠 담았습니다. 볼륨마다 100곡, 누르면 전체 카탈로그가 그 볼륨으로
            필터됩니다.
          </p>
        </div>
        <div className="no-scrollbar mt-5 flex gap-3 overflow-x-auto pb-1">
          {VOLUMES.map((v) => {
            const t = tracksByVolume(v.volume)[0];
            return (
              <Link
                key={v.volume}
                href={`/charts?series=vol${String(v.volume).padStart(2, "0")}`}
                className="card group flex w-56 shrink-0 gap-3 p-3 transition-colors hover:border-amber/40"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.cover} alt="" loading="lazy" className="h-16 w-16 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="font-mono text-[11px] text-amber">{v.code}</p>
                  <p className="truncate text-sm font-semibold text-paper">{v.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-paper-muted">{v.genres}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Extra collections */}
      <section aria-labelledby="collection-heading">
        <div>
          <p className="label text-amber">컬렉션</p>
          <h2 id="collection-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            볼륨 밖의 컬렉션
          </h2>
          <p className="mt-2 text-sm text-paper-dim">
            첫 100곡 컬렉션, 가요, 성탄 이브·성탄 시리즈 찬양, Tunee A/B 테스트까지 — 모두 합쳐 {TOTAL_TRACKS.toLocaleString("en-US")}곡입니다.
          </p>
        </div>
        <div className="no-scrollbar mt-5 flex gap-3 overflow-x-auto pb-1">
          {collections.map((s) => (
            <Link
              key={s.code}
              href={`/charts?series=${s.code}`}
              className="card group flex w-64 shrink-0 gap-3 p-3 transition-colors hover:border-amber/40"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.cover} alt="" loading="lazy" className="h-16 w-16 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-amber">
                  {s.label} · {s.trackCount}곡
                </p>
                <p className="truncate text-sm font-semibold text-paper">{s.title}</p>
                <p className="mt-0.5 truncate text-[11px] text-paper-muted">{s.genres}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="card p-6 sm:p-8">
        <p className="label text-amber">이용 방법</p>
        <h2 id="how-heading" className="mt-1 font-display text-2xl font-bold">
          미리듣기는 무료, 전체 감상과 다운로드는 코인 또는 패스
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <div>
            <ListIcon className="h-5 w-5 text-amber" />
            <p className="mt-3 font-semibold text-paper">1. 미리듣기 {hero.previewSeconds}초 무료</p>
            <p className="mt-1 text-sm leading-relaxed text-paper-dim">
              모든 곡의 첫 {hero.previewSeconds}초를 로그인 없이 바로 들을 수 있어요.
            </p>
          </div>
          <div>
            <CoinIcon className="h-5 w-5 text-amber" />
            <p className="mt-3 font-semibold text-paper">2. 곡당 30코인으로 잠금 해제</p>
            <p className="mt-1 text-sm leading-relaxed text-paper-dim">
              잠금 해제하면 전체 트랙 감상과 MP3 다운로드 라이선스가 계정에 남습니다.
            </p>
          </div>
          <div>
            <DownloadIcon className="h-5 w-5 text-amber" />
            <p className="mt-3 font-semibold text-paper">3. 무제한 패스 30일 · 365일</p>
            <p className="mt-1 text-sm leading-relaxed text-paper-dim">
              패스 기간 동안 모든 곡을 제한 없이 스트리밍하고 다운로드합니다.
            </p>
          </div>
        </div>
        <div className="mt-7">
          <Link href="/pricing" className="btn-gold">
            요금제 보기
          </Link>
        </div>
      </section>
    </div>
  );
}

function FreeTrackCard({
  track,
  queue,
  viewerAccess,
}: {
  track: Track;
  queue: ReturnType<typeof toPlayerQueue>;
  viewerAccess: Awaited<ReturnType<typeof getViewer>>["access"];
}) {
  const pt = toPlayerTrack(track, viewerAccess);
  return (
    <div className="card overflow-hidden">
      <Link href={`/tracks/${track.id}`} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={track.cover} alt="" loading="lazy" className="aspect-square w-full object-cover" />
      </Link>
      <div className="p-3.5">
        <Link href={`/tracks/${track.id}`} className="block truncate font-semibold text-paper hover:underline">
          {track.title}
        </Link>
        <p className="mt-0.5 truncate text-xs text-paper-muted">
          {track.genreLabel} · {formatDuration(track.durationSec)}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <TrackBadge track={track} access={viewerAccess} />
          <PlayButton track={pt} queue={queue} variant="icon" />
        </div>
      </div>
    </div>
  );
}
