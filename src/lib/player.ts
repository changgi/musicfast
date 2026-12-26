/** Serializable track shape handed to the client player (no lyrics/LRC). */
export type PlayerTrack = {
  id: string;
  title: string;
  artist: string;
  cover: string;
  accent: string;
  durationSec: number;
  previewSeconds: number;
  coinPrice: number;
  free: boolean;
  /** True when this listener gets the full stream (free / pass / unlocked). */
  entitled: boolean;
};

export type PlayerQueue = PlayerTrack[];
