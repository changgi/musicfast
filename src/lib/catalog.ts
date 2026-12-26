import raw from "@/data/catalog.json";
import { isTrackEntitled, type EntitlementAccess } from "@/lib/entitlement";
import type { PlayerTrack } from "@/lib/player";

export type Track = {
  id: string;
  no: string;
  series: string;
  seriesLabel: string;
  /** 1..10 for the main 1,000-track archive (Vol.01~10); null for other collections. */
  volume: number | null;
  /** Global archive order (1..totalTracks). */
  order: number;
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
  /** Editorial TOP-24 rank (null for the rest of the catalog). */
  rank: number | null;
  /** Supabase Storage object keys. */
  audioPath: string;
  previewPath: string;
  coverPath: string;
  /** Public URLs (cover/preview) — full audio is only served through signed URLs. */
  cover: string;
  preview: string;
  previewSeconds: number;
};

export type Series = {
  code: string;
  label: string;
  group: "volumes" | "collections";
  title: string;
  genres: string;
  accent: string;
  description: string;
  trackCount: number;
  cover: string;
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
  totalTracks: number;
  tracks: Track[];
  series: Series[];
  volumes: Volume[];
  playlists: Playlist[];
};

const catalog = raw as unknown as Catalog;

export const TRACKS: readonly Track[] = catalog.tracks;
export const SERIES: readonly Series[] = catalog.series;
export const VOLUMES: readonly Volume[] = catalog.volumes;
export const PLAYLISTS: readonly Playlist[] = catalog.playlists;
export const COIN_PRICE: number = catalog.coinPrice;
export const PREVIEW_SECONDS: number = catalog.previewSeconds;
export const TOTAL_TRACKS: number = catalog.totalTracks;

const trackById = new Map<string, Track>(TRACKS.map((t) => [t.id, t]));
const playlistBySlug = new Map<string, Playlist>(PLAYLISTS.map((p) => [p.slug, p]));
const seriesByCode = new Map<string, Series>(SERIES.map((s) => [s.code, s]));

export function getTrack(id: string): Track | undefined {
  return trackById.get(id);
}

export function getPlaylist(slug: string): Playlist | undefined {
  return playlistBySlug.get(slug);
}

export function getSeries(code: string): Series | undefined {
  return seriesByCode.get(code);
}

/** Editorial TOP-24 (rank 1 first). */
export function rankedTracks(): Track[] {
  return TRACKS.filter((t) => typeof t.rank === "number").sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
}

export function tracksByVolume(volume: number): Track[] {
  return TRACKS.filter((t) => t.volume === volume).sort((a, b) => a.order - b.order);
}

export function tracksBySeries(code: string): Track[] {
  return TRACKS.filter((t) => t.series === code).sort((a, b) => a.order - b.order);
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
  // archive order: one free track per series
  return TRACKS.filter((t) => t.free).sort((a, b) => a.order - b.order);
}

/** Unique genre values ordered by track count (most common first), for filter selects. */
export function genreLabels(): string[] {
  const counts = new Map<string, number>();
  for (const t of TRACKS) {
    if (!t.genre) continue;
    counts.set(t.genre, (counts.get(t.genre) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko")).map(([g]) => g);
}

/** Series split for the UI rails: the 10 archive volumes and the extra collections. */
export function seriesByGroup(group: Series["group"]): Series[] {
  return SERIES.filter((s) => s.group === group);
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

// ---------------------------------------------------------------------------
// Search & catalog browser (1,100+ tracks, server-side filtering)
// ---------------------------------------------------------------------------

let searchIndex: string[] | null = null;

function getSearchIndex(): string[] {
  if (!searchIndex) {
    searchIndex = TRACKS.map((t) =>
      [t.title, t.no, t.seriesLabel, t.genre, t.genreLabel, t.vocal, ...t.categories, ...t.hashtags, t.description, t.lyrics]
        .join(" ")
        .toLowerCase(),
    );
  }
  return searchIndex;
}

export const PAGE_SIZE = 24;

export type TrackSort = "order" | "new" | "title";
export type TrackAccessFilter = "" | "free" | "coin";

export type TrackQuery = {
  q?: string;
  series?: string;
  genre?: string;
  access?: string;
  sort?: string;
  page?: number;
};

export type TrackQueryResult = {
  tracks: Track[];
  /** Tracks matching the filters across all pages. */
  total: number;
  /** Total tracks in the whole catalog. */
  catalogTotal: number;
  page: number;
  pageSize: number;
  pageCount: number;
  q: string;
  series: string;
  genre: string;
  access: TrackAccessFilter;
  sort: TrackSort;
};

/** Server-side search + filter + sort + pagination over the whole catalog. */
export function queryTracks(input: TrackQuery, pageSize: number = PAGE_SIZE): TrackQueryResult {
  const q = (input.q ?? "").trim().slice(0, 80);
  const qLower = q.toLowerCase();
  const series = input.series && seriesByCode.has(input.series) ? input.series : "";
  const genre = input.genre && genreLabels().includes(input.genre) ? input.genre : "";
  const access: TrackAccessFilter = input.access === "free" || input.access === "coin" ? input.access : "";
  const sort: TrackSort = input.sort === "new" || input.sort === "title" ? input.sort : "order";

  const index = getSearchIndex();
  let list: Track[] = [];
  for (let i = 0; i < TRACKS.length; i++) {
    const t = TRACKS[i];
    if (series && t.series !== series) continue;
    if (genre && t.genre !== genre) continue;
    if (access === "free" && !t.free) continue;
    if (access === "coin" && t.free) continue;
    if (qLower && !index[i].includes(qLower)) continue;
    list.push(t);
  }

  if (sort === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title, "ko"));
  else if (sort === "new") list = [...list].sort((a, b) => b.order - a.order);
  else list = [...list].sort((a, b) => a.order - b.order);

  const total = list.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const requested = Math.floor(Number(input.page ?? 1));
  const page = Number.isFinite(requested) ? Math.min(Math.max(1, requested), pageCount) : 1;
  const start = (page - 1) * pageSize;

  return {
    tracks: list.slice(start, start + pageSize),
    total,
    catalogTotal: TRACKS.length,
    page,
    pageSize,
    pageCount,
    q,
    series,
    genre,
    access,
    sort,
  };
}

/** Backwards-compatible full-text search returning every match (no paging). */
export function searchTracks(query: string): Track[] {
  const r = queryTracks({ q: query, sort: "order" }, TRACKS.length);
  return r.tracks;
}
