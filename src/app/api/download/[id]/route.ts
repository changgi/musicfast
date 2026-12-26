import { promises as fs } from "node:fs";
import { NextResponse, type NextRequest } from "next/server";
import { getTrack } from "@/lib/catalog";
import { accessFromWallet, isTrackEntitled } from "@/lib/entitlement";
import { attachmentDisposition, privateAudioPath } from "@/lib/server/audio";
import { getCurrentUser } from "@/lib/server/supabase";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import { getUnlockedTrackIds, getWallet } from "@/lib/server/wallet";

export const dynamic = "force-dynamic";

/**
 * GET /api/download/[id] — MP3 download for a licensed track.
 *
 *   not signed in            → 401
 *   signed in but not entitled → 402 locked
 *   free / pass / unlocked   → attachment (MP3) + a row in music_downloads
 */
export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const track = getTrack(id);
  if (!track) {
    return NextResponse.json({ error: { code: "track_not_found", message: "그런 곡을 찾을 수 없어요." } }, { status: 404 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인 후 다운로드할 수 있어요." } },
      { status: 401 },
    );
  }

  const [wallet, unlocked] = await Promise.all([getWallet(user.id), getUnlockedTrackIds(user.id)]);
  const entitled = isTrackEntitled(track, accessFromWallet(wallet, unlocked));
  if (!entitled) {
    return NextResponse.json(
      { error: { code: "locked", message: `잠금 해제(${track.coinPrice}코인) 또는 패스가 있어야 다운로드할 수 있어요.` } },
      { status: 402 },
    );
  }

  let data: Buffer;
  try {
    data = await fs.readFile(privateAudioPath(track.id));
  } catch {
    console.error("[download] audio file missing:", track.id);
    return NextResponse.json({ error: { code: "audio_unavailable" } }, { status: 404 });
  }

  // License use record — best effort, never blocks the download.
  const admin = getSupabaseAdminClient();
  if (admin) {
    admin.rpc("music_log_download", { p_user_id: user.id, p_track_id: track.id }).then(
      ({ error }) => {
        if (error) console.warn("[download] log failed:", error.message);
      },
      () => undefined,
    );
  }

  const utf8Name = `${track.no} ${track.title} (AiM).mp3`;
  const headers = new Headers({
    "Content-Type": "audio/mpeg",
    "Content-Length": String(data.length),
    "Content-Disposition": attachmentDisposition(`${track.no}_AiM.mp3`, utf8Name),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  return new Response(new Uint8Array(data), { status: 200, headers });
}
