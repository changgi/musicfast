import { NextResponse } from "next/server";
import { TOTAL_TRACKS, freeTracks, TRACKS } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import { isSupabaseAdminConfigured } from "@/lib/server/supabase-admin";
import { audioBackend } from "@/lib/server/storage";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "musicfast",
    version: "0.2.0",
    time: new Date().toISOString(),
    tracks: TOTAL_TRACKS,
    freeTracks: freeTracks().length,
    series: new Set(TRACKS.map((t) => t.series)).size,
    audio: audioBackend() === "r2" ? "r2-presigned-url" : "supabase-storage-signed-url",
    supabase: isSupabaseConfigured(),
    admin: isSupabaseAdminConfigured(),
    polar: Boolean(process.env.POLAR_ACCESS_TOKEN),
    webhook: Boolean(process.env.POLAR_WEBHOOK_SECRET),
  });
}
