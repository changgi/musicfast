import { NextResponse, type NextRequest } from "next/server";
import { getTrack } from "@/lib/catalog";
import { isTrackEntitled } from "@/lib/entitlement";
import { createSignedAudioUrl, STREAM_SIGNED_URL_TTL_SECONDS } from "@/lib/server/storage";
import { getViewer } from "@/lib/server/viewer";

export const dynamic = "force-dynamic";

/**
 * GET /api/stream/[id] — audio stream for the player.
 *
 *   entitled (free track · active pass · unlocked) → 302 to a short-lived
 *     signed URL of the private musicfast-audio object (full-length MP3)
 *   everyone else                                    → 302 to the public
 *     42-second preview clip (musicfast-previews bucket)
 *
 * Entitlement is decided per request from the session cookies. Supabase
 * Storage answers the redirected request with `Accept-Ranges: bytes`, so the
 * <audio> element can still seek (206 Partial Content) without the full file
 * ever living on this host. The signed URL for a full track lives for 15
 * minutes — enough to finish or seek through a ~3 minute song — and can never
 * be guessed or reused after it expires.
 */
export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const track = getTrack(id);
  if (!track) {
    return NextResponse.json({ error: { code: "track_not_found" } }, { status: 404 });
  }

  const viewer = await getViewer();
  const entitled = isTrackEntitled(track, viewer.access);

  if (!entitled) {
    const res = NextResponse.redirect(track.preview, 302);
    // Never cache this redirect at a shared CDN: the decision depends on the
    // request's session cookies, and a publicly cached preview would then be
    // served to a signed-in listener who is entitled to the full track.
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("X-MusicFast-Stream", "preview");
    res.headers.set("X-Content-Type-Options", "nosniff");
    return res;
  }

  const signedUrl = await createSignedAudioUrl(track.audioPath, { ttlSeconds: STREAM_SIGNED_URL_TTL_SECONDS });
  if (!signedUrl) {
    console.error("[stream] storage signing unavailable:", track.id);
    return NextResponse.json(
      { error: { code: "audio_unavailable", message: "음원 저장소에 연결할 수 없어요. 잠시 후 다시 시도해 주세요." } },
      { status: 503 },
    );
  }

  const res = NextResponse.redirect(signedUrl, 302);
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-MusicFast-Stream", "full");
  res.headers.set("X-Content-Type-Options", "nosniff");
  return res;
}
