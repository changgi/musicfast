/**
 * MusicFast monetization catalogue.
 *
 *   · 한 곡 잠금 해제: 30코인 (잠금 해제 시 전체 감상 + MP3 다운로드 라이선스)
 *   · 코인 팩 3종: 100 / 300+30 / 700+140
 *   · 무제한 패스 2종: 30일 / 365일 (모든 곡 전체 감상 + 다운로드)
 *
 * Each product is a Polar.sh one-time product in the Korea Archive 43 org;
 * its id lives in the env var named by `productEnv`.
 */

export type CoinPack = {
  kind: "coins_100" | "coins_300" | "coins_700";
  name: string;
  paidCoins: number;
  bonusCoins: number;
  bonusPercent: number;
  priceKrw: number;
  priceUsd: number;
  perTrackKrw: number;
  badge?: string;
  productEnv: "POLAR_PRODUCT_ID_COINS_100" | "POLAR_PRODUCT_ID_COINS_300" | "POLAR_PRODUCT_ID_COINS_700";
};

export type PassPlan = {
  kind: "pass_30d" | "pass_365d";
  name: string;
  days: number;
  priceKrw: number;
  priceUsd: number;
  badge?: string;
  productEnv: "POLAR_PRODUCT_ID_PASS_30D" | "POLAR_PRODUCT_ID_PASS_365D";
};

export type Product = CoinPack | PassPlan;

export const PRODUCT_KINDS = ["coins_100", "coins_300", "coins_700", "pass_30d", "pass_365d"] as const;

export type ProductKind = (typeof PRODUCT_KINDS)[number];

/** Coins charged for one locked track (catalog tracks carry the same price). */
export const DEFAULT_UNLOCK_COST = 30;

export const COIN_PACKS: readonly CoinPack[] = [
  {
    kind: "coins_100",
    name: "100코인",
    paidCoins: 100,
    bonusCoins: 0,
    bonusPercent: 0,
    priceKrw: 4900,
    priceUsd: 4.99,
    perTrackKrw: 1470,
    productEnv: "POLAR_PRODUCT_ID_COINS_100",
  },
  {
    kind: "coins_300",
    name: "300코인 + 30 보너스",
    paidCoins: 300,
    bonusCoins: 30,
    bonusPercent: 10,
    priceKrw: 12900,
    priceUsd: 12.99,
    perTrackKrw: 1173,
    badge: "인기",
    productEnv: "POLAR_PRODUCT_ID_COINS_300",
  },
  {
    kind: "coins_700",
    name: "700코인 + 140 보너스",
    paidCoins: 700,
    bonusCoins: 140,
    bonusPercent: 20,
    priceKrw: 24900,
    priceUsd: 24.99,
    perTrackKrw: 890,
    badge: "최고 혜택",
    productEnv: "POLAR_PRODUCT_ID_COINS_700",
  },
];

export const PASS_PLANS: readonly PassPlan[] = [
  {
    kind: "pass_30d",
    name: "30일 무제한 패스",
    days: 30,
    priceKrw: 9900,
    priceUsd: 9.99,
    productEnv: "POLAR_PRODUCT_ID_PASS_30D",
  },
  {
    kind: "pass_365d",
    name: "365일 무제한 패스",
    days: 365,
    priceKrw: 49900,
    priceUsd: 49.99,
    badge: "최저가",
    productEnv: "POLAR_PRODUCT_ID_PASS_365D",
  },
];

export const PRODUCTS: Record<ProductKind, Product> = {
  coins_100: COIN_PACKS[0],
  coins_300: COIN_PACKS[1],
  coins_700: COIN_PACKS[2],
  pass_30d: PASS_PLANS[0],
  pass_365d: PASS_PLANS[1],
};

export function isProductKind(value: string): value is ProductKind {
  return (PRODUCT_KINDS as readonly string[]).includes(value);
}

export function isCoinPack(product: Product): product is CoinPack {
  return product.kind.startsWith("coins_");
}

export function isPassPlan(product: Product): product is PassPlan {
  return product.kind.startsWith("pass_");
}

/** Which env var holds the Polar product id for a kind. */
export function productEnvFor(kind: ProductKind): string {
  return PRODUCTS[kind].productEnv;
}

/** Reverse lookup: Polar product id → our kind. */
export function kindForProductId(
  productId: string | null | undefined,
  env: Partial<Record<string, string | undefined>> = process.env,
): ProductKind | null {
  if (!productId) return null;
  for (const kind of PRODUCT_KINDS) {
    const configured = env[PRODUCTS[kind].productEnv];
    if (configured && configured === productId) return kind;
  }
  return null;
}

/** What a paid order grants. */
export function grantForKind(kind: ProductKind): { paidCoins: number; bonusCoins: number; passDays: number } {
  const product = PRODUCTS[kind];
  if (isCoinPack(product)) {
    return { paidCoins: product.paidCoins, bonusCoins: product.bonusCoins, passDays: 0 };
  }
  return { paidCoins: 0, bonusCoins: 0, passDays: product.days };
}
