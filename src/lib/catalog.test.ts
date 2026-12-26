import { describe, expect, it } from "vitest";
import {
  COIN_PRICE,
  PLAYLISTS,
  TRACKS,
  VOLUMES,
  freeTracks,
  genreLabels,
  getPlaylist,
  getTrack,
  playlistsContaining,
  rankedTracks,
  searchTracks,
  toPlayerQueue,
  toPlayerTrack,
  tracksByVolume,
  tracksInPlaylist,
} from "@/lib/catalog";

describe("catalog", () => {
  it("has 24 tracks across 10 volumes with unique ids", () => {
    expect(TRACKS.length).toBe(24);
    expect(new Set(TRACKS.map((t) => t.id)).size).toBe(24);
    expect(VOLUMES.length).toBe(10);
    expect(VOLUMES.every((v) => v.trackCount > 0)).toBe(true);
  });

  it("ranks are 1..24 and cover every track once", () => {
    const ranked = rankedTracks();
    expect(ranked.map((t) => t.rank)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  });

  it("free tracks are free and cost 0 coins, locked tracks cost COIN_PRICE", () => {
    const free = freeTracks();
    expect(free.length).toBe(4);
    expect(free.every((t) => t.free && t.coinPrice === 0)).toBe(true);
    expect(TRACKS.filter((t) => !t.free).every((t) => t.coinPrice === COIN_PRICE)).toBe(true);
  });

  it("every track has lyrics, lrc lines and an existing cover/preview path", () => {
    for (const t of TRACKS) {
      expect(t.title.length).toBeGreaterThan(0);
      expect(t.lyrics.length).toBeGreaterThan(20);
      expect(t.lrc).toMatch(/\[\d{2}:\d{2}\.\d{2}\]/);
      expect(t.cover).toBe(`/covers/${t.id}.jpg`);
      expect(t.preview).toBe(`/previews/${t.id}.mp3`);
    }
  });

  it("playlists reference only existing tracks and every playlist has >= 2 tracks", () => {
    for (const p of PLAYLISTS) {
      expect(p.count).toBe(p.tracks.length);
      expect(p.count).toBeGreaterThanOrEqual(2);
      for (const id of p.tracks) expect(getTrack(id)).toBeTruthy();
      expect(tracksInPlaylist(p.slug).length).toBe(p.count);
    }
  });

  it("lookup helpers work", () => {
    expect(getPlaylist("dawn-ballads")?.title).toBe("새벽 두 시의 발라드");
    expect(getPlaylist("nope")).toBeUndefined();
    expect(getTrack("0001-saebyeok-du-siui-piano")?.title).toBe("새벽 두 시의 피아노");
    expect(tracksByVolume(1).length).toBe(4);
    expect(playlistsContaining("0001-saebyeok-du-siui-piano").length).toBeGreaterThan(0);
    expect(genreLabels().length).toBeGreaterThan(10);
    expect(searchTracks("시티팝").length).toBeGreaterThan(0);
    expect(searchTracks("").length).toBe(24);
  });

  it("toPlayerTrack bakes entitlement in", () => {
    const locked = getTrack("0002-nunmulboda-meonjeo")!;
    const free = getTrack("0001-saebyeok-du-siui-piano")!;
    expect(toPlayerTrack(locked, { passActive: false, unlocked: [] }).entitled).toBe(false);
    expect(toPlayerTrack(locked, { passActive: true, unlocked: [] }).entitled).toBe(true);
    expect(toPlayerTrack(locked, { passActive: false, unlocked: [locked.id] }).entitled).toBe(true);
    expect(toPlayerTrack(free, { passActive: false, unlocked: [] }).entitled).toBe(true);
    expect(toPlayerQueue(TRACKS, { passActive: false, unlocked: [] }).length).toBe(24);
  });
});
