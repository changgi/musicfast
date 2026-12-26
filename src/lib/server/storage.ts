import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

/**
 * Supabase Storage layout for the 1,100-track catalog (shared project
 * oxmahiukcsptjjrufuaz):
 *
 *   musicfast-audio     (private)  audio/<trackId>.mp3      full-length MP3
 *   musicfast-covers    (public)   covers/<trackId>.jpg     640×640 JPEG cover
 *   musicfast-previews  (public)   previews/<trackId>.mp3   42-second preview clip
 *
 * Full tracks never have a public URL: /api/stream and /api/download check the
 * listener's entitlement on every request and only then mint a short-lived
 * signed URL for the private audio object.
 */
export const AUDIO_BUCKET = "musicfast-audio";
export const COVER_BUCKET = "musicfast-covers";
export const PREVIEW_BUCKET = "musicfast-previews";

/** Signed URL lifetime for streaming — long enough to seek/loop one track (~3 min). */
export const STREAM_SIGNED_URL_TTL_SECONDS = 900;
/** Signed URL lifetime for a one-shot MP3 download. */
export const DOWNLOAD_SIGNED_URL_TTL_SECONDS = 120;

export type SignedAudioOptions = { ttlSeconds?: number; download?: string };

/** Create a signed URL for a private audio object. Returns null when storage is not configured. */
export async function createSignedAudioUrl(storagePath: string, opts: SignedAudioOptions = {}): Promise<string | null> {
  const admin = getSupabaseAdminClient();
  if (!admin) return null;

  const ttl = opts.ttlSeconds ?? STREAM_SIGNED_URL_TTL_SECONDS;
  const { data, error } = await admin.storage
    .from(AUDIO_BUCKET)
    .createSignedUrl(storagePath, ttl, opts.download ? { download: opts.download } : undefined);

  if (error || !data?.signedUrl) {
    console.warn("[storage] createSignedUrl failed:", storagePath, error?.message ?? "no signedUrl");
    return null;
  }
  return data.signedUrl;
}
