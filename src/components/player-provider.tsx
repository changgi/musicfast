"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { PlayerTrack } from "@/lib/player";

type PlayerContextValue = {
  current: PlayerTrack | null;
  queue: PlayerTrack[];
  index: number;
  playing: boolean;
  time: number;
  duration: number;
  error: string | null;
  play: (track: PlayerTrack, queue?: PlayerTrack[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  closeTrack: () => void;
  playQueue: (queue: PlayerTrack[], startIndex?: number) => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return ctx;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<PlayerTrack[]>([]);
  const indexRef = useRef(-1);

  const [queue, setQueue] = useState<PlayerTrack[]>([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const current = index >= 0 && index < queue.length ? queue[index] : null;

  const loadAndPlay = useCallback((track: PlayerTrack) => {
    const audio = audioRef.current;
    if (!audio) return;
    setError(null);
    setTime(0);
    setDuration(track.entitled ? track.durationSec : Math.min(track.previewSeconds, track.durationSec));
    audio.src = `/api/stream/${encodeURIComponent(track.id)}`;
    audio.load();
    audio.play().catch(() => {
      setPlaying(false);
    });
  }, []);

  const startAt = useCallback(
    (q: PlayerTrack[], startIndex: number) => {
      if (q.length === 0) return;
      const start = Math.min(Math.max(startIndex, 0), q.length - 1);
      queueRef.current = q;
      indexRef.current = start;
      setQueue(q);
      setIndex(start);
      loadAndPlay(q[start]);
    },
    [loadAndPlay],
  );

  const step = useCallback(
    (delta: number) => {
      const i = indexRef.current;
      const q = queueRef.current;
      const target = i + delta;
      if (target < 0 || target >= q.length) return;
      indexRef.current = target;
      setIndex(target);
      loadAndPlay(q[target]);
    },
    [loadAndPlay],
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => setTime(audio.currentTime);
    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      setPlaying(false);
      if (indexRef.current < queueRef.current.length - 1) {
        step(1);
      }
    };
    const onError = () => {
      if (!audio.getAttribute("src")) return;
      setPlaying(false);
      setError("이 곡을 재생할 수 없어요. 잠시 후 다시 시도해 주세요.");
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [step]);

  const play = useCallback(
    (track: PlayerTrack, nextQueue?: PlayerTrack[]) => {
      if (indexRef.current >= 0 && queueRef.current[indexRef.current]?.id === track.id) {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) {
          audio.play().catch(() => setPlaying(false));
        } else {
          audio.pause();
        }
        return;
      }
      const q = nextQueue && nextQueue.length > 0 ? nextQueue : [track];
      const start = Math.max(
        0,
        q.findIndex((t) => t.id === track.id),
      );
      startAt(q, start === -1 ? 0 : start);
    },
    [startAt],
  );

  const playQueue = useCallback((q: PlayerTrack[], startIndex = 0) => startAt(q, startIndex), [startAt]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || indexRef.current < 0) return;
    if (audio.paused) {
      audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }, []);

  const next = useCallback(() => step(1), [step]);

  const prev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    step(-1);
  }, [step]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, seconds);
    setTime(Math.max(0, seconds));
  }, []);

  const closeTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    queueRef.current = [];
    indexRef.current = -1;
    setQueue([]);
    setIndex(-1);
    setPlaying(false);
    setTime(0);
    setError(null);
  }, []);

  const value = useMemo<PlayerContextValue>(
    () => ({ current, queue, index, playing, time, duration, error, play, toggle, next, prev, seek, closeTrack, playQueue }),
    [current, queue, index, playing, time, duration, error, play, toggle, next, prev, seek, closeTrack, playQueue],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="metadata" className="hidden" />
    </PlayerContext.Provider>
  );
}
