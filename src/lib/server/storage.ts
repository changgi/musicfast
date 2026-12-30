import { AwsClient } from "aws4fetch";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

/**
 * Audio storage for the 1,100-track catalog.
 *
 * Two backends serve the same object keys, so the app can move from Supabase
 * Storage to Cloudflare R2 without touching the catalog or the API routes:
 *
 *   audio/<trackId>.mp3       full-length MP3   (private, signed URL only)
 *   previews/<trackId>.mp3    42-second preview (public URL, Supabase)
 *   covers/<trackId>.jpg      640×640 cover     (public URL, Supabase)
 *
 * - R2 (preferred): when R2_ACCOUNT_ID + R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY
 *   + R2_BUCKET are set, `/api/stream` and `/api/download` mint a presigned GET
 *   for the R2 object (SigV4, 900 s stream / 120 s download, optional
 *   response-content-disposition). R2 has zero egress fees.
 * - Supabase Storage (fallback): when the R2 variables are absent the previous
 *   behaviour is kept unchanged — a signed URL for the private
 *   `musicfast-audio` bucket of the shared shipfast-ai project.
 *
 * The fallback is what keeps production safe: deploying this file without the
 * R2 variables in the environment changes nothing that a listener can see.
 */
export const AUDIO_BUCKET = "musicfast-audio";
export const COVER_BUCKET = "musicfast-covers";
export const PREVIEW_BUCKET = "musicfast-previews";

/** Signed URL lifetime for streaming — long enough to seek/loop one track (~3 min). */
export const STREAM_SIGNED_URL_TTL_SECONDS = 900;
/** Signed URL lifetime for a one-shot MP3 download. */
export const DOWNLOAD_SIGNED_URL_TTL_SECONDS = 120;
/** S3/R2 presigned URLs are capped at 7 days. */
const MAX_SIGNED_URL_TTL_SECONDS = 604800;

export type SignedAudioOptions = { ttlSeconds?: number; download?: string };
export type AudioBackend = "r2" | "supabase" | "none";

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint: string;
};

/** R2 settings from the environment, or null when the backend is not configured. */
export function getR2Config(env: Record<string, string | undefined> = process.env): R2Config | null {
  const accountId = env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = env.R2_BUCKET?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;

  const endpoint = env.R2_ENDPOINT?.trim() || `https://${accountId}.r2.cloudflarestorage.com`;
  return { accountId, accessKeyId, secretAccessKey, bucket, endpoint: endpoint.replace(/\/+$/, "") };
}

/** Which backend currently serves full-length audio. */
export function audioBackend(): AudioBackend {
  if (getR2Config()) return "r2";
  return getSupabaseAdminClient() ? "supabase" : "none";
}

let cachedClient: AwsClient | null = null;
let cachedClientKey: string | null = null;

function r2Client(config: R2Config): AwsClient {
  const key = `${config.endpoint}:${config.accessKeyId}:${config.secretAccessKey.slice(-8)}`;
  if (!cachedClient || cachedClientKey !== key) {
    cachedClient = new AwsClient({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      service: "s3",
      region: "auto",
    });
    cachedClientKey = key;
  }
  return cachedClient;
}

/** `audio/0001-x.mp3` → `audio/0001-x.mp3` (per-segment encoding, slashes kept). */
function encodeObjectKey(storagePath: string): string {
  return storagePath
    .replace(/^\/+/, "")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

/** RFC 5987 `filename*` value, as Supabase Storage produced for downloads. */
export function contentDisposition(filename: string): string {
  return `attachment; filename*=UTF-8''${encodeURIComponent(filename).replace(/['()*]/g, (c) =>
    `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  )}`;
}

/** Presigned GET for one R2 object. */
async function createR2SignedUrl(config: R2Config, storagePath: string, opts: SignedAudioOptions): Promise<string> {
  const ttl = Math.min(Math.max(opts.ttlSeconds ?? STREAM_SIGNED_URL_TTL_SECONDS, 1), MAX_SIGNED_URL_TTL_SECONDS);
  const url = new URL(`${config.endpoint}/${encodeObjectKey(`${config.bucket}/${storagePath}`)}`);

  if (opts.download) {
    url.searchParams.set("response-content-disposition", contentDisposition(opts.download));
  }
  // aws4fetch takes the presigned lifetime from the X-Amz-Expires query parameter.
  url.searchParams.set("X-Amz-Expires", String(ttl));

  const signed = await r2Client(config).sign(new Request(url, { method: "GET" }), { aws: { signQuery: true } });

  return signed.url;
}

/**
 * Create a URL for a private audio object.
 * Returns null when no storage backend is configured (callers answer 503).
 */
export async function createSignedAudioUrl(storagePath: string, opts: SignedAudioOptions = {}): Promise<string | null> {
  const config = getR2Config();

  if (config) {
    try {
      return await createR2SignedUrl(config, storagePath, opts);
    } catch (error) {
      console.error("[storage] R2 presign failed:", storagePath, error instanceof Error ? error.message : error);
      return null;
    }
  }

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
