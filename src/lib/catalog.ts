import raw from "@/data/catalog.json";
import { isTrackEntitled, type EntitlementAccess } from "@/lib/entitlement";
import type { PlayerTrack } from "@/lib/player";

export type Track = {
  id: string;
  no: string;
  volume: number;
  title: string;
  artist: string;
  genre: string;
  genreLabel: string;
  categories: string[];
  vocal: string;
  durationSec: number;
  accent: string;
  description: string;
  lyrics: string;
  lrc: string;
  hashtags: string[];
  free: boolean;
  coinPrice: number;
  rank: number;
  cover: string;
  preview: string;
  previewSeconds: number;
};

export type Playlist = {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  tracks: string[];
  count: number;
  cover: string;
};

export type Volume = {
  volume: number;
  code: string;
  title: string;
  genres: string;
  accent: string;
  trackCount: number;
};

type Catalog = {
  site: string;
  artist: string;
  generatedFrom: string;
  coinPrice: number;
  previewSeconds: number;
  tracks: Track[];
  volumes: Volume[];
  playlists: Playlist[];
};

const catalog = raw as unknown as Catalog;

export const TRACKS: readonly Track[] = catalog.tracks;
export const PLAYLISTS: readonly Playlist[] = catalog.playlists;
export const VOLUMES: readonly Volume[] = catalog.volumes;
export const COIN_PRICE: number = catalog.coinPrice;
export const PREVIEW_SECONDS: number = catalog.previewSeconds;

const trackById = new Map<string, Track>(TRACKS.map((t) => [t.id, t]));
const playlistBySlug = new Map<string, Playlist>(PLAYLISTS.map((p) => [p.slug, p]));

export function getTrack(id: string): Track | undefined {
  return trackById.get(id);
}

export function getPlaylist(slug: string): Playlist | undefined {
  return playlistBySlug.get(slug);
}

/** Editorial chart order (rank 1 first). */
export function rankedTracks(): Track[] {
  return [...TRACKS].sort((a, b) => a.rank - b.rank);
}

export function tracksByVolume(volume: number): Track[] {
  return TRACKS.filter((t) => t.volume === volume).sort((a, b) => a.no.localeCompare(b.no));
}

export function tracksInPlaylist(slug: string): Track[] {
  const p = playlistBySlug.get(slug);
  if (!p) return [];
  return p.tracks.map((id) => trackById.get(id)).filter((t): t is Track => Boolean(t));
}

export function playlistsContaining(trackId: string): Playlist[] {
  return PLAYLISTS.filter((p) => p.tracks.includes(trackId));
}

export function freeTracks(): Track[] {
  return rankedTracks().filter((t) => t.free);
}

/** Unique genre labels in chart order, for the filter chips. */
export function genreLabels(): string[] {
  const seen: string[] = [];
  for (const t of rankedTracks()) {
    if (t.genre && !seen.includes(t.genre)) seen.push(t.genre);
  }
  return seen;
}

/** Slim, serializable track for the client player, with this listener's entitlement baked in. */
export function toPlayerTrack(track: Track, access: EntitlementAccess): PlayerTrack {
  return {
    id: track.id,
    title: track.title,
    artist: track.artist,
    cover: track.cover,
    accent: track.accent,
    durationSec: track.durationSec,
    previewSeconds: track.previewSeconds,
    coinPrice: track.coinPrice,
    free: track.free,
    entitled: isTrackEntitled(track, access),
  };
}

export function toPlayerQueue(tracks: readonly Track[], access: EntitlementAccess): PlayerTrack[] {
  return tracks.map((t) => toPlayerTrack(t, access));
}

export function searchTracks(query: string): Track[] {
  const q = query.trim().toLowerCase();
  if (!q) return rankedTracks();
  return rankedTracks().filter((t) =>
    [t.title, t.genre, t.genreLabel, t.vocal, t.description, ...t.categories, ...t.hashtags]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
}
