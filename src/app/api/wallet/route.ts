import { NextResponse } from "next/server";
import { walletPayload } from "@/lib/server/access";
import { getCurrentUser } from "@/lib/server/supabase";
import { getUnlockedTrackIds, getWallet } from "@/lib/server/wallet";

/** GET /api/wallet — the signed-in listener's coins, pass and unlocked track ids. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }

  const [wallet, unlocked] = await Promise.all([getWallet(user.id), getUnlockedTrackIds(user.id)]);

  return NextResponse.json({
    user: { id: user.id, email: user.email ?? null },
    wallet: walletPayload(wallet ?? { paidCoins: 0, bonusCoins: 0, passExpiresAt: null }),
    unlocked,
  });
}
