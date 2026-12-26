import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getTrack } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/server/supabase";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const addSchema = z.object({ trackId: z.string().min(1).max(120) });

async function ownsPlaylist(playlistId: string, userId: string): Promise<boolean | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  const { data, error } = await admin
    .from("music_user_playlists")
    .select("id")
    .eq("id", playlistId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return Boolean(data);
}

/** POST /api/playlists/[id]/items — add a track to one of my playlists (idempotent). */
export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: { code: "invalid_id" } }, { status: 400 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthenticated", message: "로그인이 필요합니다." } }, { status: 401 });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: { code: "not_configured" } }, { status: 503 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "invalid_json" } }, { status: 400 });
  }
  const parsed = addSchema.safeParse(payload);
  if (!parsed.success || !getTrack(parsed.data.trackId)) {
    return NextResponse.json({ error: { code: "invalid_track", message: "그런 곡을 찾을 수 없어요." } }, { status: 400 });
  }
  const trackId = parsed.data.trackId;

  try {
    const owned = await ownsPlaylist(id, user.id);
    if (!owned) {
      return NextResponse.json({ error: { code: "not_found", message: "그런 플레이리스트가 없어요." } }, { status: 404 });
    }

    const { count } = await admin
      .from("music_user_playlist_items")
      .select("track_id", { count: "exact", head: true })
      .eq("playlist_id", id);

    const { error } = await admin
      .from("music_user_playlist_items")
      .upsert({ playlist_id: id, track_id: trackId, position: count ?? 0 }, { onConflict: "playlist_id,track_id", ignoreDuplicates: true });
    if (error) throw new Error(error.message);

    await admin.from("music_user_playlists").update({ updated_at: new Date().toISOString() }).eq("id", id);
    return NextResponse.json({ ok: true, playlistId: id, trackId }, { status: 201 });
  } catch (error) {
    console.error("[playlists] add item failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: { code: "add_failed", message: "플레이리스트에 담지 못했어요." } }, { status: 500 });
  }
}

/** DELETE /api/playlists/[id]/items?trackId=… — remove a track from one of my playlists. */
export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: { code: "invalid_id" } }, { status: 400 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthenticated", message: "로그인이 필요합니다." } }, { status: 401 });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: { code: "not_configured" } }, { status: 503 });

  const trackId = request.nextUrl.searchParams.get("trackId") ?? "";
  if (!trackId) {
    return NextResponse.json({ error: { code: "invalid_track" } }, { status: 400 });
  }

  try {
    const owned = await ownsPlaylist(id, user.id);
    if (!owned) {
      return NextResponse.json({ error: { code: "not_found", message: "그런 플레이리스트가 없어요." } }, { status: 404 });
    }
    const { error } = await admin.from("music_user_playlist_items").delete().eq("playlist_id", id).eq("track_id", trackId);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, playlistId: id, trackId });
  } catch (error) {
    console.error("[playlists] remove item failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: { code: "remove_failed", message: "곡을 빼지 못했어요." } }, { status: 500 });
  }
}
