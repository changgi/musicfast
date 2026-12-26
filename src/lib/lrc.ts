export type LrcLine = { time: number; text: string };

/**
 * Parse a simple LRC file into timed lines: `[mm:ss.xx]text`.
 * Multiple timestamps on one line (`[00:10.00][01:20.00]text`) are expanded.
 */
export function parseLrc(lrc: string): LrcLine[] {
  const out: LrcLine[] = [];
  if (!lrc) return out;
  for (const raw of lrc.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const stamps = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (stamps.length === 0) continue;
    const text = line.replace(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g, "").trim();
    if (!text) continue;
    for (const m of stamps) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const fracRaw = m[3] ?? "0";
      const frac = Number(fracRaw) / Math.pow(10, fracRaw.length);
      out.push({ time: min * 60 + sec + frac, text });
    }
  }
  out.sort((a, b) => a.time - b.time);
  return out;
}

/** Index of the line that should be highlighted at `time` (-1 before the first line). */
export function activeLrcIndex(lines: readonly LrcLine[], time: number): number {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= time + 0.05) idx = i;
    else break;
  }
  return idx;
}
