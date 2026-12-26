import path from "node:path";

/** Full-length audio (entitlement required). Never under public/. */
export function privateAudioPath(trackId: string): string {
  return path.join(process.cwd(), "private-audio", `${trackId}.mp3`);
}

/** 42-second public preview clip. */
export function previewAudioPath(trackId: string): string {
  return path.join(process.cwd(), "public", "previews", `${trackId}.mp3`);
}

export type ByteRange = { start: number; end: number };

/**
 * Parse a single `Range: bytes=a-b` header against a file of `size` bytes.
 * Returns null when the header is absent/unparseable, or "unsatisfiable".
 */
export function parseRangeHeader(header: string | null, size: number): ByteRange | null | "unsatisfiable" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, startRaw, endRaw] = match;
  if (!startRaw && !endRaw) return null;

  let start: number;
  let end: number;
  if (!startRaw) {
    // suffix range: last N bytes
    const suffix = Number(endRaw);
    if (!Number.isFinite(suffix) || suffix <= 0) return "unsatisfiable";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(startRaw);
    end = endRaw ? Number(endRaw) : size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  if (start > end || start >= size) return "unsatisfiable";
  return { start, end: Math.min(end, size - 1) };
}

/** RFC 5987 Content-Disposition for a Korean title + ASCII fallback. */
export function attachmentDisposition(asciiFallback: string, utf8Name: string): string {
  const safeAscii = asciiFallback.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return `attachment; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(utf8Name)}`;
}
