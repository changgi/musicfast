"use client";

import Link from "next/link";
import { formatDuration } from "@/lib/format";
import { CloseIcon, PauseIcon, PlayIcon, SkipNextIcon, SkipPrevIcon } from "@/components/icons";
import { usePlayer } from "@/components/player-provider";

export function PlayerBar() {
  const p = usePlayer();
  const t = p.current;
  if (!t) return null;

  const max = p.duration > 0 ? p.duration : t.entitled ? t.durationSec : t.previewSeconds;
  const pct = max > 0 ? Math.min(100, (p.time / max) * 100) : 0;
  const badge = t.free ? "무료 공개" : t.entitled ? "전체 감상" : `미리듣기 ${t.previewSeconds}초`;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink-900/95 backdrop-blur safe-bottom"
      role="region"
      aria-label="재생 바"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-white/10 sm:hidden">
        <div className="h-full bg-amber" style={{ width: `${pct}%` }} />
      </div>
      <div className="mx-auto flex max-w-shell items-center gap-3 px-4 py-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={t.cover}
          alt=""
          className="h-11 w-11 shrink-0 rounded-lg object-cover"
          style={{ backgroundColor: t.accent }}
        />
        <div className="min-w-0 flex-1">
          <Link href={`/tracks/${t.id}`} className="block truncate text-sm font-semibold text-paper hover:underline">
            {t.title}
          </Link>
          <p className="truncate text-[11px] text-paper-muted">
            {t.artist} <span className="mx-0.5">·</span>{" "}
            <span className={t.entitled ? "text-moss" : "text-amber"}>{badge}</span>
            {p.error ? <span className="ml-2 text-ember">{p.error}</span> : null}
          </p>
        </div>

        <div className="hidden min-w-0 flex-1 items-center gap-2 sm:flex sm:max-w-[300px]">
          <span className="w-9 text-right font-mono text-[10px] text-paper-muted">{formatDuration(p.time)}</span>
          <input
            type="range"
            min={0}
            max={Math.max(1, Math.floor(max))}
            value={Math.floor(p.time)}
            onChange={(e) => p.seek(Number(e.target.value))}
            aria-label="재생 위치"
            className="h-1 w-full cursor-pointer accent-amber"
          />
          <span className="w-9 font-mono text-[10px] text-paper-muted">{formatDuration(max)}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={p.prev}
            aria-label="이전 곡"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-paper-dim hover:bg-white/10 hover:text-paper sm:flex"
          >
            <SkipPrevIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={p.toggle}
            aria-label={p.playing ? "일시정지" : "재생"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-amber text-ink-900 hover:bg-amber-soft"
          >
            {p.playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={p.next}
            aria-label="다음 곡"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-paper-dim hover:bg-white/10 hover:text-paper sm:flex"
          >
            <SkipNextIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={p.closeTrack}
            aria-label="플레이어 닫기"
            className="ml-1 flex h-9 w-9 items-center justify-center rounded-full text-paper-muted hover:bg-white/10 hover:text-paper"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
