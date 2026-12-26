import { describe, expect, it } from "vitest";
import { extractKind, handlePolarEvent, type MusicPolarStore, type PolarEventEnvelope } from "@/lib/server/polar-grants";

const ENV = {
  POLAR_PRODUCT_ID_COINS_100: "prod-coins-100",
  POLAR_PRODUCT_ID_COINS_300: "prod-coins-300",
  POLAR_PRODUCT_ID_COINS_700: "prod-coins-700",
  POLAR_PRODUCT_ID_PASS_30D: "prod-pass-30d",
  POLAR_PRODUCT_ID_PASS_365D: "prod-pass-365d",
};

function makeStore(overrides: Partial<MusicPolarStore> = {}) {
  const calls: string[] = [];
  const store: MusicPolarStore = {
    async claimEvent(eventId) {
      calls.push(`claim:${eventId}`);
      return !eventId.startsWith("dup");
    },
    async markEventProcessed(eventId) {
      calls.push(`mark:${eventId}`);
    },
    async releaseEvent(eventId) {
      calls.push(`release:${eventId}`);
    },
    async findUserIdByEmail(email) {
      calls.push(`find:${email.toLowerCase()}`);
      return email.toLowerCase() === "known@example.com" ? "user-1" : null;
    },
    async grantCoins(args) {
      calls.push(`coins:${args.userId}:${args.paidCoins}:${args.bonusCoins}:${args.ref}`);
      return "granted";
    },
    async grantPass(args) {
      calls.push(`pass:${args.userId}:${args.days}:${args.ref}`);
      return "granted";
    },
    ...overrides,
  };
  return { store, calls };
}

function event(data: Record<string, unknown>, type = "order.paid"): PolarEventEnvelope {
  return { id: "evt_1", type, data };
}

describe("polar grants", () => {
  it("extracts kind from top-level product_id, product object and items[]", () => {
    expect(extractKind({ product_id: "prod-coins-100" }, ENV)).toBe("coins_100");
    expect(extractKind({ product: { id: "prod-pass-30d" } }, ENV)).toBe("pass_30d");
    expect(extractKind({ items: [{ product_id: "prod-pass-365d" }] }, ENV)).toBe("pass_365d");
    expect(extractKind({ product_id: "unknown", metadata: { kind: "coins_700" } }, ENV)).toBe("coins_700");
    expect(extractKind({ product_id: "unknown" }, ENV)).toBeNull();
  });

  it("order.paid for a coin pack grants paid + bonus coins", async () => {
    const { store, calls } = makeStore();
    const result = await handlePolarEvent({
      eventId: "msg_1",
      event: event({ id: "ord_1", product_id: "prod-coins-300", customer: { external_id: "user-1" } }),
      store,
      env: ENV,
    });
    expect(result).toMatchObject({ status: "processed", kind: "coins_300", granted: true });
    expect(calls).toContain("coins:user-1:300:30:polar:ord_1");
    expect(calls).toContain("mark:msg_1");
  });

  it("order.paid for a pass extends the pass", async () => {
    const { store, calls } = makeStore();
    const result = await handlePolarEvent({
      eventId: "msg_2",
      event: event({ id: "ord_2", product_id: "prod-pass-365d", metadata: { user_id: "user-2" } }),
      store,
      env: ENV,
    });
    expect(result).toMatchObject({ status: "processed", kind: "pass_365d", granted: true });
    expect(calls).toContain("pass:user-2:365:polar:ord_2");
  });

  it("falls back to customer email lookup when metadata user_id is absent", async () => {
    const { store, calls } = makeStore();
    const result = await handlePolarEvent({
      eventId: "msg_3",
      event: event({ id: "ord_3", product_id: "prod-coins-100", customer: { email: "Known@Example.com" } }),
      store,
      env: ENV,
    });
    expect(result.status).toBe("processed");
    expect(calls).toContain("find:known@example.com");
    expect(calls).toContain("coins:user-1:100:0:polar:ord_3");
  });

  it("reports unmapped_user and grants nothing when no listener matches", async () => {
    const { store, calls } = makeStore();
    const result = await handlePolarEvent({
      eventId: "msg_4",
      event: event({ id: "ord_4", product_id: "prod-coins_100".replace("_", "-"), customer: { email: "nobody@example.com" } }),
      store,
      env: ENV,
    });
    expect(result.status).toBe("unmapped_user");
    expect(calls.some((c) => c.startsWith("coins:") || c.startsWith("pass:"))).toBe(false);
  });

  it("is idempotent on the webhook id (duplicate_event)", async () => {
    const { store, calls } = makeStore();
    const result = await handlePolarEvent({
      eventId: "dup_1",
      event: event({ id: "ord_5", product_id: "prod-coins-100", metadata: { user_id: "user-1" } }),
      store,
      env: ENV,
    });
    expect(result.status).toBe("duplicate_event");
    expect(calls.some((c) => c.startsWith("coins:"))).toBe(false);
  });

  it("ignores unknown product ids and non-grant event types", async () => {
    const { store } = makeStore();
    const unknown = await handlePolarEvent({
      eventId: "msg_6",
      event: event({ id: "ord_6", product_id: "prod-unknown", metadata: { user_id: "user-1" } }),
      store,
      env: ENV,
    });
    expect(unknown.status).toBe("ignored");
    const other = await handlePolarEvent({
      eventId: "msg_7",
      event: event({ id: "ord_7", product_id: "prod-coins-100" }, "order.created"),
      store,
      env: ENV,
    });
    expect(other.status).toBe("ignored");
  });

  it("releases the claim when a grant fails so Polar can retry", async () => {
    const { store, calls } = makeStore({
      async grantCoins() {
        throw new Error("db down");
      },
    });
    await expect(
      handlePolarEvent({
        eventId: "msg_8",
        event: event({ id: "ord_8", product_id: "prod-coins-100", metadata: { user_id: "user-1" } }),
        store,
        env: ENV,
      }),
    ).rejects.toThrow("db down");
    expect(calls).toContain("release:msg_8");
  });
});
