import { describe, expect, it } from "vitest";
import {
  COIN_PACKS,
  PASS_PLANS,
  PRODUCTS,
  PRODUCT_KINDS,
  DEFAULT_UNLOCK_COST,
  grantForKind,
  isCoinPack,
  isPassPlan,
  isProductKind,
  kindForProductId,
} from "@/lib/plans";

describe("plans", () => {
  it("has 5 product kinds: 3 coin packs + 2 passes", () => {
    expect(PRODUCT_KINDS).toEqual(["coins_100", "coins_300", "coins_700", "pass_30d", "pass_365d"]);
    expect(COIN_PACKS.length).toBe(3);
    expect(PASS_PLANS.length).toBe(2);
  });

  it("coin packs carry paid + bonus coins and unlock capacity", () => {
    expect(COIN_PACKS[0]).toMatchObject({ paidCoins: 100, bonusCoins: 0, priceUsd: 4.99 });
    expect(COIN_PACKS[1]).toMatchObject({ paidCoins: 300, bonusCoins: 30, priceUsd: 12.99 });
    expect(COIN_PACKS[2]).toMatchObject({ paidCoins: 700, bonusCoins: 140, priceUsd: 24.99 });
    for (const p of COIN_PACKS) {
      expect(Math.floor((p.paidCoins + p.bonusCoins) / DEFAULT_UNLOCK_COST)).toBeGreaterThan(0);
      expect(p.perTrackKrw).toBeLessThan(1500);
    }
  });

  it("passes are 30 and 365 days", () => {
    expect(PASS_PLANS.map((p) => p.days)).toEqual([30, 365]);
    expect(PASS_PLANS.map((p) => p.priceUsd)).toEqual([9.99, 49.99]);
  });

  it("grantForKind matches product type", () => {
    expect(grantForKind("coins_100")).toEqual({ paidCoins: 100, bonusCoins: 0, passDays: 0 });
    expect(grantForKind("coins_700")).toEqual({ paidCoins: 700, bonusCoins: 140, passDays: 0 });
    expect(grantForKind("pass_30d")).toEqual({ paidCoins: 0, bonusCoins: 0, passDays: 30 });
    expect(grantForKind("pass_365d")).toEqual({ paidCoins: 0, bonusCoins: 0, passDays: 365 });
  });

  it("kindForProductId reverse maps env product ids", () => {
    const env = {
      POLAR_PRODUCT_ID_COINS_100: "aaa",
      POLAR_PRODUCT_ID_PASS_30D: "bbb",
    };
    expect(kindForProductId("aaa", env)).toBe("coins_100");
    expect(kindForProductId("bbb", env)).toBe("pass_30d");
    expect(kindForProductId("zzz", env)).toBeNull();
    expect(kindForProductId(null, env)).toBeNull();
  });

  it("type guards", () => {
    expect(isCoinPack(PRODUCTS.coins_300)).toBe(true);
    expect(isCoinPack(PRODUCTS.pass_30d)).toBe(false);
    expect(isPassPlan(PRODUCTS.pass_365d)).toBe(true);
    expect(isProductKind("coins_100")).toBe(true);
    expect(isProductKind("coins_999")).toBe(false);
  });
});
