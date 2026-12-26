import { NextResponse } from "next/server";
import { z } from "zod";
import { getTrack } from "@/lib/catalog";
import { walletPayload, type Wallet } from "@/lib/server/access";
import { getCurrentUser } from "@/lib/server/supabase";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

const bodySchema = z.object({ trackId: z.string().min(1).max(120) });

type RpcResult = {
  ok?: boolean;
  status?: string;
  cost?: number;
  wallet?: { paid?: number; bonus?: number; passExpiresAt?: string | null };
};

function walletFromRpc(w: RpcResult["wallet"]): Wallet {
  return {
    paidCoins: Number(w?.paid ?? 0),
    bonusCoins: Number(w?.bonus ?? 0),
    passExpiresAt: w?.passExpiresAt ?? null,
  };
}

/**
 * POST /api/unlock — spend coins (bonus first) or an active pass to unlock one
 * track. Idempotent: unlocking an already-unlocked track returns status
 * "already" without charging again.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "요청 본문이 JSON이어야 합니다." } },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "invalid_body", message: "trackId를 보내 주세요." } },
      { status: 400 },
    );
  }

  const track = getTrack(parsed.data.trackId);
  if (!track) {
    return NextResponse.json(
      { error: { code: "track_not_found", message: "그런 곡을 찾을 수 없어요." } },
      { status: 404 },
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인 후 잠금 해제할 수 있어요." } },
      { status: 401 },
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: { code: "wallet_not_configured", message: "지갑이 아직 설정되지 않았습니다." } },
      { status: 503 },
    );
  }

  const { data, error } = await admin.rpc("music_unlock_track", {
    p_user_id: user.id,
    p_track_id: track.id,
    p_cost: track.coinPrice,
    p_free: track.free,
  });

  if (error) {
    console.error("[unlock] rpc failed:", error.message);
    return NextResponse.json(
      { error: { code: "unlock_failed", message: "잠금 해제 처리에 실패했어요. 다시 시도해 주세요." } },
      { status: 500 },
    );
  }

  const result = (data ?? {}) as RpcResult;
  const wallet = walletFromRpc(result.wallet);

  if (result.status === "insufficient_coins") {
    return NextResponse.json(
      {
        error: {
          code: "insufficient_coins",
          message: "코인이 부족해요. 요금제에서 코인을 충전하거나 패스를 확인해 주세요.",
          cost: result.cost ?? track.coinPrice,
          wallet: walletPayload(wallet),
        },
      },
      { status: 402 },
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.status ?? "unlock_failed", message: "잠금을 해제할 수 없어요." } },
      { status: 400 },
    );
  }

  return NextResponse.json({
    trackId: track.id,
    status: result.status ?? "unlocked",
    cost: result.cost ?? 0,
    wallet: walletPayload(wallet),
  });
}
