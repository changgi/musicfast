import { accessFromWallet, type EntitlementAccess } from "@/lib/entitlement";
import { getCurrentUser } from "@/lib/server/supabase";
import { getUnlockedTrackIds, getWallet } from "@/lib/server/wallet";
import type { Wallet } from "@/lib/server/access";

export type Viewer = {
  signedIn: boolean;
  userId: string | null;
  email: string | null;
  wallet: Wallet | null;
  access: EntitlementAccess;
};

export const ANONYMOUS_VIEWER: Viewer = {
  signedIn: false,
  userId: null,
  email: null,
  wallet: null,
  access: { passActive: false, unlocked: [] },
};

/** Session user + wallet + unlocked track ids, in one place for every page. */
export async function getViewer(): Promise<Viewer> {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return ANONYMOUS_VIEWER;

  const [wallet, unlocked] = await Promise.all([getWallet(user.id), getUnlockedTrackIds(user.id)]);

  return {
    signedIn: true,
    userId: user.id,
    email: user.email ?? null,
    wallet,
    access: accessFromWallet(wallet, unlocked),
  };
}
