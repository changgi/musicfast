"use client";

import { useMemo } from "react";
import { usePlayer } from "@/components/player-provider";
import { activeLrcIndex, parseLrc } from "@/lib/lrc";

export function LyricsView({ trackId, lrc, lyrics }: { trackId: string; lrc: string; lyrics: string }) {
  const p = usePlayer();
  const lines = useMemo(() => parseLrc(lrc), [lrc]);
  const isCurrent = p.current?.id === trackId;
  const active = isCurrent ? activeLrcIndex(lines, p.time) : -1;

  if (lines.length === 0) {
    const blocks = lyrics.split(/\n{2,}/).filter(Boolean);
    return (
      <div className="space-y-5 text-[15px] leading-[1.9] text-paper-dim">
        {blocks.map((block, i) => (
          <p key={i} className="whitespace-pre-line">
            {block.split("\n").map((row, j) =>
              /^\[.*\]$/.test(row.trim()) ? (
                <span key={j} className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-amber/80">
                  {row.replace(/[[\]]/g, "")}
                </span>
              ) : (
                <span key={j} className="block">
                  {row}
                </span>
              ),
            )}
          </p>
        ))}
      </div>
    );
  }

  return (
    <div>
      <ol className="space-y-2.5 text-[15px] leading-relaxed">
        {lines.map((line, i) => (
          <li
            key={`${line.time}-${i}`}
            className={
              i === active
                ? "text-[17px] font-semibold text-amber transition-colors"
                : active >= 0 && i < active
                  ? "text-paper-muted/60 transition-colors"
                  : "text-paper-dim transition-colors"
            }
          >
            {line.text}
          </li>
        ))}
      </ol>
      <p className="mt-6 text-[11px] text-paper-muted">
        {isCurrent ? "재생 중인 가사가 강조됩니다" : "곡을 재생하면 가사가 실시간으로 강조됩니다"}
      </p>
    </div>
  );
}
