import { describe, expect, it } from "vitest";
import { activeLrcIndex, parseLrc } from "@/lib/lrc";
import { attachmentDisposition, parseRangeHeader } from "@/lib/server/audio";
import { formatDuration, formatKrw, formatUsd, isPassActive } from "@/lib/format";

describe("lrc", () => {
  it("parses [mm:ss.xx] lines sorted by time", () => {
    const lines = parseLrc("[00:10.50]둘째 줄\n[00:06.14]첫째 줄\n\n[01:02.00]셋째 줄");
    expect(lines.map((l) => l.text)).toEqual(["첫째 줄", "둘째 줄", "셋째 줄"]);
    expect(lines[0].time).toBeCloseTo(6.14, 2);
    expect(lines[2].time).toBeCloseTo(62, 2);
  });

  it("highlights the latest line at or before the current time", () => {
    const lines = parseLrc("[00:05.00]a\n[00:10.00]b\n[00:20.00]c");
    expect(activeLrcIndex(lines, 0)).toBe(-1);
    expect(activeLrcIndex(lines, 5)).toBe(0);
    expect(activeLrcIndex(lines, 9.9)).toBe(0);
    expect(activeLrcIndex(lines, 10)).toBe(1);
    expect(activeLrcIndex(lines, 99)).toBe(2);
  });

  it("returns no lines for junk or empty input", () => {
    expect(parseLrc("")).toEqual([]);
    expect(parseLrc("plain text")).toEqual([]);
  });
});

describe("audio range + disposition", () => {
  it("parses single byte ranges", () => {
    expect(parseRangeHeader("bytes=0-99", 1000)).toEqual({ start: 0, end: 99 });
    expect(parseRangeHeader("bytes=500-", 1000)).toEqual({ start: 500, end: 999 });
    expect(parseRangeHeader("bytes=-100", 1000)).toEqual({ start: 900, end: 999 });
    expect(parseRangeHeader("bytes=0-99999", 1000)).toEqual({ start: 0, end: 999 });
    expect(parseRangeHeader("bytes=1000-", 1000)).toBe("unsatisfiable");
    expect(parseRangeHeader(null, 1000)).toBeNull();
    expect(parseRangeHeader("nonsense", 1000)).toBeNull();
  });

  it("builds an RFC 5987 attachment header with an ascii fallback", () => {
    const h = attachmentDisposition("0001_AiM.mp3", "0001 새벽 두 시의 피아노 (AiM).mp3");
    expect(h).toContain('filename="0001_AiM.mp3"');
    expect(h).toContain("filename*=UTF-8''0001%20");
  });
});

describe("format", () => {
  it("formats durations, prices and pass activity", () => {
    expect(formatDuration(179)).toBe("2:59");
    expect(formatDuration(5)).toBe("0:05");
    expect(formatKrw(4900)).toBe("₩4,900");
    expect(formatUsd(4.99)).toBe("$4.99");
    expect(isPassActive(new Date(Date.now() + 1000).toISOString())).toBe(true);
    expect(isPassActive(null)).toBe(false);
  });
});
