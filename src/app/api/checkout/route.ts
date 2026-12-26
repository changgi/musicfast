import { NextResponse } from "next/server";
import { z } from "zod";
import { PRODUCT_KINDS } from "@/lib/plans";
import { createPolarCheckout } from "@/lib/server/polar";
import { getCurrentUser } from "@/lib/server/supabase";

const bodySchema = z.object({
  kind: z.enum(PRODUCT_KINDS),
});

/**
 * POST /api/checkout — create a Polar.sh checkout for one MusicFast product
 * (coin pack or 30/365-day all-access pass). Requires a signed-in user so the
 * webhook can credit the right wallet (user_id is carried in Polar metadata).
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
      {
        error: {
          code: "invalid_body",
          message: "kind(coins_100·coins_300·coins_700·pass_30d·pass_365d)를 보내 주세요.",
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  const { kind } = parsed.data;

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인 후 구매할 수 있어요." } },
      { status: 401 },
    );
  }

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin).replace(/\/$/, "");
  const successUrl = `${appUrl}/me?checkout=success&kind=${kind}`;

  const result = await createPolarCheckout({
    kind,
    successUrl,
    customerEmail: user.email ?? undefined,
    userId: user.id,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status },
    );
  }

  return NextResponse.json({ url: result.url, kind });
}
