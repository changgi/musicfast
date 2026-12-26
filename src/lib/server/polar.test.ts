import { describe, expect, it } from "vitest";
import { signPolarWebhook, verifyPolarWebhook } from "@/lib/server/polar";

const SECRET = `polar_whs_${Buffer.from("musicfast-test-webhook-secret-0123456789").toString("base64")}`;

describe("polar webhook signature", () => {
  it("accepts a correctly signed payload", () => {
    const body = JSON.stringify({ type: "order.paid", data: { id: "ord_1" } });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = signPolarWebhook(body, { id: "msg_1", timestamp: ts }, SECRET);
    expect(verifyPolarWebhook(body, { id: "msg_1", timestamp: ts, signature: sig }, SECRET)).toBe(true);
  });

  it("rejects a tampered body, wrong secret, stale timestamp and missing headers", () => {
    const body = JSON.stringify({ type: "order.paid", data: { id: "ord_1" } });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = signPolarWebhook(body, { id: "msg_1", timestamp: ts }, SECRET);

    expect(verifyPolarWebhook(body + " ", { id: "msg_1", timestamp: ts, signature: sig }, SECRET)).toBe(false);
    expect(verifyPolarWebhook(body, { id: "msg_1", timestamp: ts, signature: sig }, "another-secret")).toBe(false);
    expect(verifyPolarWebhook(body, { id: "msg_1", timestamp: ts, signature: sig }, SECRET, { nowSeconds: Number(ts) + 600 })).toBe(false);
    expect(verifyPolarWebhook(body, { id: null, timestamp: ts, signature: sig }, SECRET)).toBe(false);
    expect(verifyPolarWebhook(body, { id: "msg_1", timestamp: ts, signature: null }, SECRET)).toBe(false);
  });

  it("accepts space-separated signature lists", () => {
    const body = "{}";
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = signPolarWebhook(body, { id: "msg_2", timestamp: ts }, SECRET);
    expect(verifyPolarWebhook(body, { id: "msg_2", timestamp: ts, signature: `v1,bad ${sig}` }, SECRET)).toBe(true);
  });
});
