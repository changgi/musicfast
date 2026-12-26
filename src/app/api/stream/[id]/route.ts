import { promises as fs } from "node:fs";
import { NextResponse, type NextRequest } from "next/server";
import { getTrack } from "@/lib/catalog";
import { isTrackEntitled } from "@/lib/entitlement";
import { parseRangeHeader, previewAudioPath, privateAudioPath } from "@/lib/server/audio";
import { getViewer } from "@/lib/server/viewer";

export const dynamic = "force-dynamic";

/**
 * GET /api/stream/[id] — audio streams for the player.
 *
 *   entitled (free track · active pass · unlocked) → full-length MP3 from
 *     private-audio/ (never under public/)
 *   everyone else                                    → 42-second preview clip
 *
 * Supports a single `Range: bytes=a-b` request (206 Partial Content) so the
 * <audio> element can seek. The decision is per request from the session
 * cookies, so a locked track can never be fetched in full by URL alone.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const track = getTrack(id);
  if (!track) {
    return NextResponse.json({ error: { code: "track_not_found" } }, { status: 404 });
  }

  const viewer = await getViewer();
  const entitled = isTrackEntitled(track, viewer.access);
  const filePath = entitled ? privateAudioPath(track.id) : previewAudioPath(track.id);

  let data: Buffer;
  try {
    data = await fs.readFile(filePath);
  } catch {
    console.error("[stream] audio file missing:", entitled ? "full" : "preview", track.id);
    return NextResponse.json({ error: { code: "audio_unavailable" } }, { status: 404 });
  }

  const headers = new Headers({
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Cache-Control": entitled ? "private, no-store" : "public, max-age=3600",
    "X-MusicFast-Stream": entitled ? "full" : "preview",
    "X-Content-Type-Options": "nosniff",
  });

  const range = parseRangeHeader(request.headers.get("range"), data.length);
  if (range === "unsatisfiable") {
    headers.set("Content-Range", `bytes */${data.length}`);
    return new Response(null, { status: 416, headers });
  }

  if (range) {
    const chunk = data.subarray(range.start, range.end + 1);
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${data.length}`);
    headers.set("Content-Length", String(chunk.length));
    return new Response(new Uint8Array(chunk), { status: 206, headers });
  }

  headers.set("Content-Length", String(data.length));
  return new Response(new Uint8Array(data), { status: 200, headers });
}
