import { isPassActive } from "@/lib/format";

export type Wallet = {
  paidCoins: number;
  bonusCoins: number;
  passExpiresAt: string | null;
};

export const EMPTY_WALLET: Wallet = {
  paidCoins: 0,
  bonusCoins: 0,
  passExpiresAt: null,
};

export function totalCoins(wallet: Wallet): number {
  return wallet.paidCoins + wallet.bonusCoins;
}

export type AccessState = "free" | "pass" | "unlocked" | "locked";

/**
 * Whether a listener may stream/download the full track.
 *   free     — any listener, no login needed
 *   pass     — active 30/365-day all-access pass
 *   unlocked — user already spent coins on this track
 *   locked   — preview only (42 s)
 */
export function resolveAccess(args: {
  free: boolean;
  wallet: Wallet | null;
  unlockedTrackIds: readonly string[];
  trackId: string;
  now?: number;
}): AccessState {
  if (args.free) return "free";
  if (args.wallet && isPassActive(args.wallet.passExpiresAt, args.now)) return "pass";
  if (args.unlockedTrackIds.includes(args.trackId)) return "unlocked";
  return "locked";
}

export function isEntitled(state: AccessState): boolean {
  return state !== "locked";
}

export type WalletPayload = Wallet & { total: number; passActive: boolean };

/** JSON shape returned by /api/wallet, /api/unlock and /api/checkout callers. */
export function walletPayload(wallet: Wallet, now: number = Date.now()): WalletPayload {
  return {
    paidCoins: wallet.paidCoins,
    bonusCoins: wallet.bonusCoins,
    passExpiresAt: wallet.passExpiresAt,
    total: totalCoins(wallet),
    passActive: isPassActive(wallet.passExpiresAt, now),
  };
}
