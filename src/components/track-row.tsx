import Link from "next/link";
import { PlayButton } from "@/components/play-button";
import { CheckIcon, LockIcon } from "@/components/icons";
import { formatDuration } from "@/lib/format";
import { toPlayerTrack, type Track } from "@/lib/catalog";
import type { EntitlementAccess } from "@/lib/entitlement";
import type { PlayerTrack } from "@/lib/player";

export function TrackBadge({ track, access }: { track: Track; access: EntitlementAccess }) {
  if (track.free) {
    return (
      <span className="chip border-moss/30 bg-moss/10 text-moss">
        <CheckIcon className="h-3 w-3" /> 무료
      </span>
    );
  }
  if (access.passActive || access.unlocked.includes(track.id)) {
    return (
      <span className="chip border-moss/30 bg-moss/10 text-moss">
        <CheckIcon className="h-3 w-3" /> {access.unlocked.includes(track.id) ? "해제됨" : "패스"}
      </span>
    );
  }
  return (
    <span className="chip border-amber/25 bg-amber/[0.08] text-amber">
      <LockIcon className="h-3 w-3" /> {track.coinPrice}코인
    </span>
  );
}

export function TrackRow({
  track,
  access,
  queue,
  rank,
  index,
}: {
  track: Track;
  access: EntitlementAccess;
  queue: PlayerTrack[];
  rank?: number;
  index: number;
}) {
  const playerTrack = toPlayerTrack(track, access);
  return (
    <li className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.035] sm:px-3">
      {typeof rank === "number" ? (
        <span
          className={`w-6 shrink-0 text-right font-display text-lg ${
            rank <= 3 ? "text-amber" : "text-paper-muted"
          }`}
        >
          {rank}
        </span>
      ) : null}
      <Link href={`/tracks/${track.id}`} className="shrink-0" aria-label={`${track.title} 상세`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={track.cover}
          alt=""
          loading={index < 4 ? "eager" : "lazy"}
          className="h-12 w-12 rounded-lg object-cover"
          style={{ backgroundColor: track.accent }}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/tracks/${track.id}`} className="block truncate text-[15px] font-semibold text-paper hover:underline">
          {track.title}
        </Link>
        <p className="truncate text-xs text-paper-muted">
          {track.genreLabel} <span className="mx-0.5">·</span> {track.vocal}{" "}
          <span className="mx-0.5">·</span> {track.seriesLabel}
        </p>
      </div>
      <span className="hidden shrink-0 sm:block">
        <TrackBadge track={track} access={access} />
      </span>
      <span className="w-10 shrink-0 text-right font-mono text-xs text-paper-muted">
        {formatDuration(track.durationSec)}
      </span>
      <PlayButton track={playerTrack} queue={queue} variant="icon" />
    </li>
  );
}
