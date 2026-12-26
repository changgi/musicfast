/**
 * Pure helpers shared by the audio stream/download route handlers and tests.
 *
 * Audio bytes themselves live in Supabase Storage (see src/lib/server/storage.ts):
 *   musicfast-audio     (private)  audio/<id>.mp3
 *   musicfast-previews  (public)   previews/<id>.mp3
 *   musicfast-covers    (public)   covers/<id>.jpg
 * The route handlers sign (or redirect to) storage URLs after checking entitlement.
 */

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
