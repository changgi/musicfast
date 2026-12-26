import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/server/supabase";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** DELETE /api/playlists/[id] — delete one of the signed-in listener's playlists. */
export async function DELETE(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: { code: "invalid_id" } }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthenticated", message: "로그인이 필요합니다." } }, { status: 401 });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: { code: "not_configured" } }, { status: 503 });
  }

  const { data, error } = await admin
    .from("music_user_playlists")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    console.error("[playlists] delete failed:", error.message);
    return NextResponse.json({ error: { code: "delete_failed" } }, { status: 500 });
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ error: { code: "not_found", message: "그런 플레이리스트가 없어요." } }, { status: 404 });
  }
  return NextResponse.json({ ok: true, id });
}
