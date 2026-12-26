import { NextResponse } from "next/server";
import { z } from "zod";
import { listUserPlaylists } from "@/lib/server/playlists";
import { getCurrentUser } from "@/lib/server/supabase";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

const createSchema = z.object({
  name: z.string().trim().min(1).max(60),
});

/** GET /api/playlists — the signed-in listener's playlists. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthenticated", message: "로그인이 필요합니다." } }, { status: 401 });
  }
  try {
    const playlists = await listUserPlaylists(user.id);
    if (!playlists) {
      return NextResponse.json({ error: { code: "not_configured" } }, { status: 503 });
    }
    return NextResponse.json({ playlists });
  } catch (error) {
    console.error("[playlists] list failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: { code: "list_failed", message: "플레이리스트를 불러오지 못했어요." } },
      { status: 500 },
    );
  }
}

/** POST /api/playlists — create a new (empty) playlist. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthenticated", message: "로그인이 필요합니다." } }, { status: 401 });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: { code: "not_configured" } }, { status: 503 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "invalid_json", message: "요청 본문이 JSON이어야 합니다." } }, { status: 400 });
  }
  const parsed = createSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "invalid_name", message: "플레이리스트 이름은 1~60자로 입력해 주세요." } },
      { status: 400 },
    );
  }

  const { data, error } = await admin
    .from("music_user_playlists")
    .insert({ user_id: user.id, name: parsed.data.name })
    .select("id, name, created_at")
    .single();

  if (error || !data) {
    console.error("[playlists] create failed:", error?.message ?? "no data");
    return NextResponse.json({ error: { code: "create_failed", message: "플레이리스트를 만들지 못했어요." } }, { status: 500 });
  }

  return NextResponse.json(
    { playlist: { id: data.id, name: data.name, createdAt: data.created_at, trackIds: [] } },
    { status: 201 },
  );
}
