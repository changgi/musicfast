import type { Metadata } from "next";
import Link from "next/link";
import { TrackRow } from "@/components/track-row";
import { VOLUMES, rankedTracks, toPlayerQueue } from "@/lib/catalog";
import { getViewer } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "차트",
  description: "AiM 대표곡 24곡을 에디터 추천 순위로. 볼륨별로 골라 들을 수 있는 MusicFast 차트.",
};

export default async function ChartsPage({
  searchParams,
}: {
  searchParams?: Promise<{ volume?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const viewer = await getViewer();
  const ranked = rankedTracks();
  const volume = Number(sp.volume);
  const activeVolume = Number.isInteger(volume) && volume >= 1 && volume <= 10 ? volume : null;
  const list = activeVolume ? ranked.filter((t) => t.volume === activeVolume) : ranked;
  const queue = toPlayerQueue(list, viewer.access);
  const vol = activeVolume ? VOLUMES.find((v) => v.volume === activeVolume) : null;

  return (
    <div className="py-2">
      <p className="label text-amber">차트</p>
      <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
        {vol ? `${vol.code} · ${vol.title}` : "이번 주 추천 차트"}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-dim">
        {vol
          ? `${vol.genres} — 이 볼륨에서 고른 대표곡 ${list.length}곡.`
          : "AiM이 AI로 만든 1,000곡 아카이브에서 고른 대표곡 24곡을 추천 순위로 정리했습니다."}
      </p>

      <nav className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="볼륨 필터">
        <Link
          href="/charts"
          className={`chip ${activeVolume === null ? "border-amber/50 bg-amber/10 text-amber" : "hover:border-white/25"}`}
        >
          전체 24곡
        </Link>
        {VOLUMES.map((v) => (
          <Link
            key={v.volume}
            href={`/charts?volume=${v.volume}`}
            className={`chip ${activeVolume === v.volume ? "border-amber/50 bg-amber/10 text-amber" : "hover:border-white/25"}`}
          >
            {v.code}
          </Link>
        ))}
      </nav>

      <ul className="card mt-5 divide-y divide-white/[0.05] p-1.5">
        {list.map((track, i) => (
          <TrackRow key={track.id} track={track} access={viewer.access} queue={queue} rank={activeVolume ? undefined : i + 1} index={i} />
        ))}
      </ul>

      {list.length === 0 ? <p className="mt-6 text-sm text-paper-muted">이 볼륨에는 아직 탑재된 곡이 없어요.</p> : null}
    </div>
  );
}
