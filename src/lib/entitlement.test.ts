import { describe, expect, it } from "vitest";
import { accessFromWallet, isTrackEntitled, trackLockState } from "@/lib/entitlement";

describe("entitlement", () => {
  const locked = { id: "t-1", free: false };
  const free = { id: "t-2", free: true };

  it("free tracks are always entitled", () => {
    expect(isTrackEntitled(free, { passActive: false, unlocked: [] })).toBe(true);
    expect(trackLockState(free, { passActive: false, unlocked: [] })).toBe("free");
  });

  it("pass or a previous unlock grants access", () => {
    expect(isTrackEntitled(locked, { passActive: false, unlocked: [] })).toBe(false);
    expect(trackLockState(locked, { passActive: false, unlocked: [] })).toBe("locked");
    expect(trackLockState(locked, { passActive: true, unlocked: [] })).toBe("pass");
    expect(trackLockState(locked, { passActive: false, unlocked: ["t-1"] })).toBe("unlocked");
    expect(isTrackEntitled(locked, { passActive: false, unlocked: ["t-1"] })).toBe(true);
  });

  it("accessFromWallet turns a future expiry into passActive", () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();
    expect(accessFromWallet({ passExpiresAt: future }, []).passActive).toBe(true);
    expect(accessFromWallet({ passExpiresAt: past }, []).passActive).toBe(false);
    expect(accessFromWallet(null, ["a"]).unlocked).toEqual(["a"]);
    expect(accessFromWallet({ passExpiresAt: null }, []).passActive).toBe(false);
  });
});
