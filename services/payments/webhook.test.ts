import { describe, expect, it, vi } from "vitest";
import { FIXED } from "../../tests/fixtures/packages.ts";
import { createReference, referenceKey } from "./reference.ts";
import { legacySignature, signWebhook } from "./signature.ts";
import { handlePaystackWebhook, type WebhookDeps } from "./webhook.ts";
import { usdToKobo } from "./pricing.ts";

const secretKey = "sk_test_webhook_suite";
const webhookSecret = "whsec_test_webhook_suite";
const now = 1_765_700_000;
const rate = 1500;
const price = usdToKobo(1200, rate);

function ref(amountKobo = price, slug = "landing-page", key = secretKey) {
  return createReference({ packageSlug: slug, amountKobo, issuedAt: new Date(now * 1000) }, referenceKey(key));
}

function charge(overrides: Record<string, unknown> = {}, reference = ref()) {
  return JSON.stringify({
    event: "charge.success",
    data: {
      reference,
      amount: price,
      currency: "NGN",
      status: "success",
      paid_at: "2026-12-14T10:01:00.000Z",
      customer: { email: "buyer@example.com" },
      metadata: JSON.stringify({ customer_name: "Ada", brief: "A landing page for my bakery", price_usd: 1200 }),
      ...overrides,
    },
  });
}

function deps(over: Partial<WebhookDeps> = {}): WebhookDeps & { notifyPaid: ReturnType<typeof vi.fn>; notifyReview: ReturnType<typeof vi.fn> } {
  return {
    secretKey,
    packages: FIXED,
    notifyPaid: vi.fn(async () => {}),
    notifyReview: vi.fn(async () => {}),
    seen: new Set(),
    nowSeconds: now,
    ...over,
  } as never;
}

const legacy = (body: string) => ({ paystackSignature: null, legacySignature: legacySignature(body, secretKey) });

describe("handlePaystackWebhook", () => {
  it("confirms a correctly signed, correctly priced charge and emails Sanux once", async () => {
    const body = charge();
    const d = deps();
    const res = await handlePaystackWebhook(body, legacy(body), d);
    expect(res.status).toBe(200);
    expect(res.outcome.kind).toBe("paid");
    expect(d.notifyPaid).toHaveBeenCalledTimes(1);
    const order = d.notifyPaid.mock.calls[0]![0];
    expect(order).toMatchObject({
      packageSlug: "landing-page",
      packageName: "Landing page",
      priceUsd: 1200,
      amountKobo: price,
      customerEmail: "buyer@example.com",
      customerName: "Ada",
      brief: "A landing page for my bakery",
    });
  });

  it("accepts the timestamped header when a webhook secret is set", async () => {
    const body = charge();
    const d = deps({ webhookSecret });
    const res = await handlePaystackWebhook(body, { paystackSignature: signWebhook(body, webhookSecret, now), legacySignature: null }, d);
    expect(res.outcome.kind).toBe("paid");
  });

  it("returns 401 and does nothing on a bad signature", async () => {
    const body = charge();
    const d = deps();
    const res = await handlePaystackWebhook(body, { paystackSignature: null, legacySignature: "0".repeat(128) }, d);
    expect(res.status).toBe(401);
    expect(d.notifyPaid).not.toHaveBeenCalled();
    expect(d.notifyReview).not.toHaveBeenCalled();
  });

  it("returns 401 for a body signed with someone else's key (public-key attack)", async () => {
    const body = charge();
    const res = await handlePaystackWebhook(body, { paystackSignature: null, legacySignature: legacySignature(body, "sk_test_attacker") }, deps());
    expect(res.status).toBe(401);
  });

  it("returns 400 for a signed body that isn't JSON", async () => {
    const body = "not json";
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res).toEqual({ status: 400, outcome: { kind: "bad-json" } });
  });

  it("acknowledges other events without acting", async () => {
    const body = JSON.stringify({ event: "transfer.success", data: {} });
    const d = deps();
    const res = await handlePaystackWebhook(body, legacy(body), d);
    expect(res).toEqual({ status: 200, outcome: { kind: "ignored", event: "transfer.success" } });
    expect(d.notifyPaid).not.toHaveBeenCalled();
  });

  it("flags an underpayment for review instead of confirming it", async () => {
    const body = charge({ amount: price - 100 });
    const d = deps();
    const res = await handlePaystackWebhook(body, legacy(body), d);
    expect(res.status).toBe(200);
    expect(res.outcome.kind).toBe("needs-review");
    expect(d.notifyPaid).not.toHaveBeenCalled();
    expect(d.notifyReview).toHaveBeenCalledTimes(1);
  });

  it("flags an overpayment too, since the amount must match exactly", async () => {
    const body = charge({ amount: price + 100 });
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res.outcome.kind).toBe("needs-review");
  });

  it("accepts fees passed to the customer when requested_amount equals the signed price", async () => {
    const body = charge({ amount: price + 15_000, requested_amount: price });
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res.outcome.kind).toBe("paid");
  });

  it("rejects a requested_amount that differs from the signed price", async () => {
    const body = charge({ amount: price, requested_amount: price - 1 });
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res.outcome.kind).toBe("needs-review");
  });

  it("rejects a charge below the signed price even if requested_amount matches", async () => {
    const body = charge({ amount: price - 1, requested_amount: price });
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res.outcome.kind).toBe("needs-review");
  });

  it("flags a reference we didn't issue", async () => {
    const body = charge({}, ref(price, "landing-page", "sk_test_other_account"));
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res.outcome).toMatchObject({ kind: "needs-review", reason: expect.stringContaining("not issued") });
  });

  it("flags a non-NGN currency and a non-success status", async () => {
    for (const over of [{ currency: "USD" }, { status: "failed" }]) {
      const body = charge(over);
      const res = await handlePaystackWebhook(body, legacy(body), deps());
      expect(res.outcome.kind).toBe("needs-review");
    }
  });

  it("flags a payload that is missing required fields", async () => {
    const body = JSON.stringify({ event: "charge.success", data: { reference: "x" } });
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res.outcome.kind).toBe("needs-review");
  });

  it("answers 500 when the review email fails, so a paid charge is never dropped silently", async () => {
    const body = charge({ amount: 1 });
    const res = await handlePaystackWebhook(body, legacy(body), deps({ notifyReview: vi.fn(async () => { throw new Error("smtp down"); }) }));
    expect(res.status).toBe(500);
    expect(res.outcome.kind).toBe("notify-failed");
  });

  it("sends a charge from the other Paystack mode to review", async () => {
    const body = charge({ domain: "live" }); // our key is sk_test_
    const res = await handlePaystackWebhook(body, legacy(body), deps());
    expect(res.outcome).toMatchObject({ kind: "needs-review", reason: expect.stringContaining("live mode") });
    const same = charge({ domain: "test" });
    const d = deps();
    expect((await handlePaystackWebhook(same, legacy(same), d)).outcome.kind).toBe("paid");
    expect(d.notifyPaid.mock.calls[0]![0].mode).toBe("test");
  });

  it("sends a reference older than 48 hours to review", async () => {
    const body = charge();
    const res = await handlePaystackWebhook(body, legacy(body), deps({ nowSeconds: now + 49 * 3600 }));
    expect(res.outcome).toMatchObject({ kind: "needs-review", reason: expect.stringContaining("hours") });
  });

  it("sends a charge made at an old price to review", async () => {
    const body = charge();
    expect((await handlePaystackWebhook(body, legacy(body), deps({ usdToNgn: rate }))).outcome.kind).toBe("paid");
    const res = await handlePaystackWebhook(body, legacy(body), deps({ usdToNgn: 1600 }));
    expect(res.outcome).toMatchObject({ kind: "needs-review", reason: expect.stringContaining("price changed") });
  });

  it("uses our own package price in the email, not metadata", async () => {
    const body = charge({ metadata: { price_usd: 1 } });
    const d = deps();
    await handlePaystackWebhook(body, legacy(body), d);
    expect(d.notifyPaid.mock.calls[0]![0].priceUsd).toBe(1200);
  });

  it("sends one email when two deliveries arrive at once", async () => {
    const body = charge();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const d = deps({ notifyPaid: vi.fn(() => gate) });
    const a = handlePaystackWebhook(body, legacy(body), d);
    const b = handlePaystackWebhook(body, legacy(body), d);
    release();
    const kinds = (await Promise.all([a, b])).map((r) => r.outcome.kind).sort();
    expect(kinds).toEqual(["duplicate", "paid"]);
    expect(d.notifyPaid).toHaveBeenCalledTimes(1);
  });

  it("returns 500 when the paid email fails, then succeeds on Paystack's retry", async () => {
    const body = charge();
    const seen = new Set<string>();
    const failing = deps({ seen, notifyPaid: vi.fn(async () => { throw new Error("resend 500"); }) });
    const first = await handlePaystackWebhook(body, legacy(body), failing);
    expect(first.status).toBe(500);
    expect(first.outcome.kind).toBe("notify-failed");
    const ok = deps({ seen });
    const retry = await handlePaystackWebhook(body, legacy(body), ok);
    expect(retry.outcome.kind).toBe("paid");
    expect(ok.notifyPaid).toHaveBeenCalledTimes(1);
  });

  it("does not email twice for a duplicate delivery on the same instance", async () => {
    const body = charge();
    const d = deps();
    await handlePaystackWebhook(body, legacy(body), d);
    const again = await handlePaystackWebhook(body, legacy(body), d);
    expect(again.outcome.kind).toBe("duplicate");
    expect(d.notifyPaid).toHaveBeenCalledTimes(1);
  });

  it("reads metadata sent as an object as well as a JSON string, and ignores junk", async () => {
    const obj = charge({ metadata: { customer_name: "Bola" } });
    const d1 = deps();
    await handlePaystackWebhook(obj, legacy(obj), d1);
    expect(d1.notifyPaid.mock.calls[0]![0].customerName).toBe("Bola");

    const junk = charge({ metadata: "{not json" });
    const d2 = deps();
    await handlePaystackWebhook(junk, legacy(junk), d2);
    expect(d2.notifyPaid.mock.calls[0]![0]).toMatchObject({ customerName: null, priceUsd: 1200 });
  });
});
