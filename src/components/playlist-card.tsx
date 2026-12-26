import Link from "next/link";
import type { Playlist } from "@/lib/catalog";

export function PlaylistCard({ playlist }: { playlist: Playlist }) {
  return (
    <Link
      href={`/playlists/${playlist.slug}`}
      className="group card overflow-hidden transition-colors hover:border-amber/40"
    >
      <div className="relative aspect-square overflow-hidden bg-ink-700">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={playlist.cover}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <span className="absolute bottom-2 right-2 rounded-full bg-ink-900/80 px-2.5 py-1 text-[11px] font-semibold text-paper">
          {playlist.count}곡
        </span>
      </div>
      <div className="p-4">
        <p className="font-display text-lg font-bold leading-snug text-paper">{playlist.title}</p>
        <p className="mt-1 text-xs text-paper-muted">{playlist.subtitle}</p>
      </div>
    </Link>
  );
}
