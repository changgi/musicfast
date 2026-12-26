"use client";

import { usePlayer } from "@/components/player-provider";
import { PauseIcon, PlayIcon } from "@/components/icons";
import type { PlayerTrack } from "@/lib/player";

type Props = {
  track: PlayerTrack;
  queue?: PlayerTrack[];
  variant?: "gold" | "ghost" | "icon" | "link";
  label?: string;
  className?: string;
};

export function PlayButton({ track, queue, variant = "gold", label, className = "" }: Props) {
  const p = usePlayer();
  const isCurrent = p.current?.id === track.id;
  const isPlaying = isCurrent && p.playing;

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={() => p.play(track, queue)}
        aria-label={isPlaying ? `${track.title} 일시정지` : `${track.title} 재생`}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-paper transition-colors hover:border-amber hover:bg-amber hover:text-ink-900 ${className}`}
      >
        {isPlaying ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
      </button>
    );
  }

  const text = label ?? (isPlaying ? "일시정지" : track.entitled ? "전체 듣기" : `미리듣기 ${track.previewSeconds}초`);

  if (variant === "link") {
    return (
      <button
        type="button"
        onClick={() => p.play(track, queue)}
        className={`inline-flex items-center gap-1.5 text-sm font-semibold text-amber hover:text-amber-soft ${className}`}
      >
        {isPlaying ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
        {text}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => p.play(track, queue)}
      className={`${variant === "gold" ? "btn-gold" : "btn-ghost"} ${className}`}
    >
      {isPlaying ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
      {text}
    </button>
  );
}

/** Play the whole queue from the top (queue playback starts at index 0). */
export function PlayAllButton({
  queue,
  label = "전체 재생",
  variant = "gold",
}: {
  queue: PlayerTrack[];
  label?: string;
  variant?: "gold" | "ghost";
}) {
  const p = usePlayer();
  const isQueuePlaying = Boolean(p.playing && p.current && queue.some((t) => t.id === p.current?.id));
  return (
    <button
      type="button"
      disabled={queue.length === 0}
      onClick={() => (isQueuePlaying ? p.toggle() : p.playQueue(queue, 0))}
      className={variant === "gold" ? "btn-gold" : "btn-ghost"}
    >
      {isQueuePlaying ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
      {isQueuePlaying ? "일시정지" : label}
    </button>
  );
}
