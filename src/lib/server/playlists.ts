import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

export type UserPlaylist = {
  id: string;
  name: string;
  createdAt: string;
  trackIds: string[];
};

type ItemRow = { track_id: string; position: number; added_at: string };
type PlaylistRow = {
  id: string;
  name: string;
  created_at: string;
  music_user_playlist_items?: ItemRow[] | null;
};

/** Listener-made playlists with their track ids in order. Always scoped to userId. */
export async function listUserPlaylists(userId: string): Promise<UserPlaylist[] | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;
  const { data, error } = await admin
    .from("music_user_playlists")
    .select("id, name, created_at, music_user_playlist_items(track_id, position, added_at)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as PlaylistRow[]).map((p) => ({
    id: p.id,
    name: p.name,
    createdAt: p.created_at,
    trackIds: [...(p.music_user_playlist_items ?? [])]
      .sort((a, b) => a.position - b.position || a.added_at.localeCompare(b.added_at))
      .map((i) => i.track_id),
  }));
}
