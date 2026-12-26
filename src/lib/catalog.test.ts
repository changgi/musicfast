import { describe, expect, it } from "vitest";
import {
  COIN_PRICE,
  PAGE_SIZE,
  PLAYLISTS,
  SERIES,
  TOTAL_TRACKS,
  TRACKS,
  VOLUMES,
  freeTracks,
  genreLabels,
  getPlaylist,
  getSeries,
  getTrack,
  playlistsContaining,
  queryTracks,
  rankedTracks,
  searchTracks,
  seriesByGroup,
  toPlayerQueue,
  toPlayerTrack,
  tracksBySeries,
  tracksByVolume,
  tracksInPlaylist,
} from "@/lib/catalog";

describe("catalog — full 1,100+ track archive", () => {
  it("holds 1,117 tracks across 15 series with unique ids", () => {
    expect(TOTAL_TRACKS).toBe(1117);
    expect(TRACKS.length).toBe(1117);
    expect(new Set(TRACKS.map((t) => t.id)).size).toBe(1117);
    expect(SERIES.length).toBe(15);
    expect(seriesByGroup("volumes").length).toBe(10);
    expect(seriesByGroup("collections").length).toBe(5);
    expect(VOLUMES.length).toBe(10);
    expect(VOLUMES.every((v) => v.trackCount === 100)).toBe(true);
    expect(tracksBySeries("vol01").length).toBe(100);
    expect(tracksBySeries("vol10").length).toBe(100);
    expect(tracksBySeries("aim100").length).toBe(100);
    expect(tracksBySeries("kayo").length).toBe(5);
    expect(tracksBySeries("xmas-eve").length).toBe(3);
    expect(tracksBySeries("xmas-series").length).toBe(7);
    expect(tracksBySeries("tunee").length).toBe(2);
  });

  it("keeps the original 24 demo track ids and ranks 1..24", () => {
    const ranked = rankedTracks();
    expect(ranked.length).toBe(24);
    expect(ranked.map((t) => t.rank)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
    expect(getTrack("0001-saebyeok-du-siui-piano")?.title).toBe("새벽 두 시의 피아노");
    expect(getTrack("0002-nunmulboda-meonjeo")?.title).toBe("눈물보다 먼저");
    expect(getTrack("0703-neoreul-gidarineun-dongan")).toBeTruthy();
    expect(TRACKS.filter((t) => t.rank === null).length).toBe(1117 - 24);
  });

  it("has one free track per series (15) and COIN_PRICE for every locked track", () => {
    const free = freeTracks();
    expect(free.length).toBe(15);
    expect(free.every((t) => t.free && t.coinPrice === 0)).toBe(true);
    expect(TRACKS.filter((t) => !t.free).every((t) => t.coinPrice === COIN_PRICE)).toBe(true);
    expect(free.every((t) => t.free && t.coinPrice === 0)).toBe(true);
    // every series has exactly one free representative track
    for (const s of SERIES) {
      expect(tracksBySeries(s.code).filter((t) => t.free).length).toBe(1);
    }
  });

  it("every track has lyrics, storage paths and Supabase public cover/preview URLs", () => {
    let withLrc = 0;
    for (const t of TRACKS) {
      expect(t.title.length).toBeGreaterThan(0);
      expect(t.lyrics.length).toBeGreaterThan(20);
      expect(t.durationSec).toBeGreaterThan(30);
      expect(t.cover).toMatch(/\/storage\/v1\/object\/public\/musicfast-covers\/covers\/.+\.jpg$/);
      expect(t.preview).toMatch(/\/storage\/v1\/object\/public\/musicfast-previews\/previews\/.+\.mp3$/);
      expect(t.audioPath).toBe(`audio/${t.id}.mp3`);
      expect(t.coverPath).toBe(`covers/${t.id}.jpg`);
      expect(t.previewPath).toBe(`previews/${t.id}.mp3`);
      if (t.lrc) {
        expect(t.lrc).toMatch(/\[\d{2}:\d{2}\.\d{2}\]/);
        withLrc++;
      }
    }
    // 1,000 + 100 + 5 kayo have synced LRC; the 12 newer songs (xeve·xser·tunee) are lyrics-only
    expect(withLrc).toBe(1105);
  });

  it("playlists reference only existing tracks and every playlist has >= 2 tracks", () => {
    expect(PLAYLISTS.length).toBe(8);
    for (const p of PLAYLISTS) {
      expect(p.count).toBe(p.tracks.length);
      expect(p.count).toBeGreaterThanOrEqual(2);
      for (const id of p.tracks) expect(getTrack(id)).toBeTruthy();
      expect(tracksInPlaylist(p.slug).length).toBe(p.count);
      expect(p.cover).toMatch(/musicfast-covers\/covers\//);
    }
  });

  it("lookup helpers work", () => {
    expect(getPlaylist("dawn-ballads")?.title).toBe("새벽 두 시의 발라드");
    expect(getPlaylist("nope")).toBeUndefined();
    expect(getSeries("vol01")?.title).toBe("새벽 감성 & 밤의 기록");
    expect(getSeries("nope")).toBeUndefined();
    expect(tracksByVolume(1).length).toBe(100);
    expect(playlistsContaining("0001-saebyeok-du-siui-piano").length).toBeGreaterThan(0);
    expect(genreLabels().length).toBeGreaterThan(30);
    expect(genreLabels()[0]).toBe("오케스트라 발라드");
    expect(searchTracks("시티팝").length).toBeGreaterThan(0);
    expect(searchTracks("").length).toBe(1117);
  });

  it("queryTracks paginates the whole catalog (24 per page, 47 pages)", () => {
    const first = queryTracks({});
    expect(first.total).toBe(1117);
    expect(first.tracks.length).toBe(PAGE_SIZE);
    expect(first.page).toBe(1);
    expect(first.pageCount).toBe(47);
    expect(first.tracks[0].id).toBe("0001-saebyeok-du-siui-piano");

    const last = queryTracks({ page: 47 });
    expect(last.page).toBe(47);
    expect(last.tracks.length).toBe(1117 - 46 * PAGE_SIZE);

    const clamped = queryTracks({ page: 999 });
    expect(clamped.page).toBe(47);
    const low = queryTracks({ page: 0 });
    expect(low.page).toBe(1);
  });

  it("queryTracks filters by series, genre, access and search text", () => {
    const vol = queryTracks({ series: "vol03" });
    expect(vol.total).toBe(100);
    expect(vol.pageCount).toBe(5);
    expect(vol.tracks.every((t) => t.series === "vol03")).toBe(true);

    const free = queryTracks({ access: "free" });
    expect(free.total).toBe(15);
    expect(free.tracks.every((t) => t.free)).toBe(true);

    const coin = queryTracks({ access: "coin" });
    expect(coin.total).toBe(1102);

    const genre = queryTracks({ genre: "발라드" });
    expect(genre.total).toBeGreaterThan(20);
    expect(genre.tracks.every((t) => t.genre === "발라드")).toBe(true);

    // lyrics search — "새벽" appears in many lyrics
    const lyric = queryTracks({ q: "새벽" });
    expect(lyric.total).toBeGreaterThan(50);
    expect(queryTracks({ q: "존재하지않는검색어xyz" }).total).toBe(0);
    expect(queryTracks({ q: "존재하지않는검색어xyz" }).pageCount).toBe(1);

    // unknown filter values are ignored
    expect(queryTracks({ series: "nope" }).total).toBe(1117);
    expect(queryTracks({ genre: "nope" }).total).toBe(1117);
  });

  it("queryTracks sorts by archive order, newest first, or title", () => {
    const order = queryTracks({ sort: "order" }, 2000);
    expect(order.tracks[0].order).toBe(1);
    expect(order.tracks[order.tracks.length - 1].order).toBe(1117);

    const newest = queryTracks({ sort: "new" });
    expect(newest.tracks[0].id).toBe("tunee-mureka-v9");

    const byTitle = queryTracks({ sort: "title", series: "vol01" });
    const titles = byTitle.tracks.map((t) => t.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, "ko")));
  });

  it("toPlayerTrack bakes entitlement in", () => {
    const locked = getTrack("0002-nunmulboda-meonjeo")!;
    const free = getTrack("0001-saebyeok-du-siui-piano")!;
    const passLocked = getTrack("0599-any") ?? TRACKS.find((t) => !t.free && !t.lrc)!;
    expect(toPlayerTrack(locked, { passActive: false, unlocked: [] }).entitled).toBe(false);
    expect(toPlayerTrack(locked, { passActive: true, unlocked: [] }).entitled).toBe(true);
    expect(toPlayerTrack(locked, { passActive: false, unlocked: [locked.id] }).entitled).toBe(true);
    expect(toPlayerTrack(free, { passActive: false, unlocked: [] }).entitled).toBe(true);
    expect(toPlayerTrack(passLocked, { passActive: false, unlocked: [] }).entitled).toBe(false);
    expect(toPlayerQueue(TRACKS, { passActive: false, unlocked: [] }).length).toBe(1117);
  });
});
