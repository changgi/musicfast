import { describe, expect, it } from "vitest";
import { isAllowedCheckoutUrl } from "@/lib/checkout-url";

describe("isAllowedCheckoutUrl", () => {
  it("accepts https polar.sh checkout URLs", () => {
    expect(isAllowedCheckoutUrl("https://polar.sh/checkout/polar_c_123")).toBe(true);
    expect(isAllowedCheckoutUrl("https://sandbox.polar.sh/checkout/polar_c_123")).toBe(true);
    expect(isAllowedCheckoutUrl("https://buy.polar.sh/polar_cl_abc")).toBe(true);
  });

  it("rejects other hosts, protocols and non-strings", () => {
    expect(isAllowedCheckoutUrl("https://evil.example/checkout")).toBe(false);
    expect(isAllowedCheckoutUrl("https://polar.sh.evil.example/checkout")).toBe(false);
    expect(isAllowedCheckoutUrl("http://polar.sh/checkout/polar_c_123")).toBe(false);
    expect(isAllowedCheckoutUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedCheckoutUrl("//polar.sh/checkout")).toBe(false);
    expect(isAllowedCheckoutUrl("")).toBe(false);
    expect(isAllowedCheckoutUrl(null)).toBe(false);
    expect(isAllowedCheckoutUrl(undefined)).toBe(false);
    expect(isAllowedCheckoutUrl(42)).toBe(false);
  });
});
