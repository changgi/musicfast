import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { isSupabaseAdminConfigured } from "@/lib/server/supabase-admin";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "musicfast",
    version: "0.1.0",
    time: new Date().toISOString(),
    supabase: isSupabaseConfigured(),
    admin: isSupabaseAdminConfigured(),
    polar: Boolean(process.env.POLAR_ACCESS_TOKEN),
    webhook: Boolean(process.env.POLAR_WEBHOOK_SECRET),
  });
}
