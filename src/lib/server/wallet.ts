import { getSupabaseAdminClient, isSupabaseAdminConfigured } from "@/lib/server/supabase-admin";
import { EMPTY_WALLET, type Wallet } from "@/lib/server/access";

export type WalletRow = {
  user_id: string;
  paid_coins: number;
  bonus_coins: number;
  pass_expires_at: string | null;
};

export function walletFromRow(row: Partial<WalletRow> | null | undefined): Wallet {
  if (!row) return { ...EMPTY_WALLET };
  return {
    paidCoins: Number(row.paid_coins ?? 0),
    bonusCoins: Number(row.bonus_coins ?? 0),
    passExpiresAt: row.pass_expires_at ?? null,
  };
}

/** Wallet for a signed-in user. Returns null when the service-role client is not configured. */
export async function getWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = getSupabaseAdminClient();
  if (!admin) return null;

  const { data, error } = await admin
    .from("music_wallets")
    .select("user_id, paid_coins, bonus_coins, pass_expires_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.warn("[wallet] read failed:", error.message);
    return { ...EMPTY_WALLET };
  }
  return walletFromRow(data as Partial<WalletRow> | null);
}

/** Track ids already unlocked by this user (coins or pass). */
export async function getUnlockedTrackIds(userId: string): Promise<string[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = getSupabaseAdminClient();
  if (!admin) return [];

  const { data, error } = await admin
    .from("music_unlocks")
    .select("track_id")
    .eq("user_id", userId);

  if (error) {
    console.warn("[wallet] unlock read failed:", error.message);
    return [];
  }
  return (data ?? []).map((row: { track_id: string }) => row.track_id);
}

export type DownloadRow = {
  id: number;
  track_id: string;
  created_at: string;
};

/** Recent downloads for the /me page (latest 12). */
export async function getRecentDownloads(userId: string): Promise<DownloadRow[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = getSupabaseAdminClient();
  if (!admin) return [];

  const { data, error } = await admin
    .from("music_downloads")
    .select("id, track_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) {
    console.warn("[wallet] downloads read failed:", error.message);
    return [];
  }
  return (data ?? []) as DownloadRow[];
}
