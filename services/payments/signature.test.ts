import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  isValidLegacySignature,
  legacySignature,
  parseSignatureHeader,
  signWebhook,
  verifyWebhookSignature,
  REPLAY_TOLERANCE_SECONDS,
} from "./signature.ts";

const secretKey = "sk_test_abc123";
const webhookSecret = "whsec_test_0123456789";
const body = '{"event":"charge.success","data":{"reference":"r1","amount":100}}';
const now = 1_765_700_000;

describe("legacy x-paystack-signature", () => {
  it("matches an independent HMAC-SHA512 of the raw body", () => {
    const expected = createHmac("sha512", secretKey).update(body).digest("hex");
    expect(legacySignature(body, secretKey)).toBe(expected);
    expect(isValidLegacySignature(body, expected, secretKey)).toBe(true);
  });

  it("fails when one byte of the body changes", () => {
    const sig = legacySignature(body, secretKey);
    expect(isValidLegacySignature(body.replace("100", "101"), sig, secretKey)).toBe(false);
  });

  it("fails when the JSON is re-serialised with different spacing", () => {
    const sig = legacySignature(body, secretKey);
    expect(isValidLegacySignature(JSON.stringify(JSON.parse(body), null, 2), sig, secretKey)).toBe(false);
  });

  it("fails on missing, short or non-hex headers", () => {
    for (const h of [null, undefined, "", "abc", "z".repeat(128)]) {
      expect(isValidLegacySignature(body, h, secretKey)).toBe(false);
    }
  });

  it("accepts an upper-case hex header", () => {
    expect(isValidLegacySignature(body, legacySignature(body, secretKey).toUpperCase(), secretKey)).toBe(true);
  });
});

describe("timestamped Paystack-Signature", () => {
  it("parses t and every v1 entry", () => {
    const a = "a".repeat(128);
    const b = "B".repeat(128);
    expect(parseSignatureHeader(`t=1765700000, v1=whk_a:${a},v1=whk_b:${b}`)).toEqual({
      timestamp: 1765700000,
      signatures: [a, b.toLowerCase()],
    });
    // short or non-hex v1 values are dropped, not trusted
    expect(parseSignatureHeader(`t=1765700000,v1=whk_a:abc`)).toBeNull();
    expect(parseSignatureHeader(`v1=whk_a:${a}`)).toBeNull();
    expect(parseSignatureHeader(`t=notanumber,v1=whk_a:${a}`)).toBeNull();
    expect(parseSignatureHeader("t=1765700000")).toBeNull();
  });

  it("matches an independent HMAC-SHA512 of `${t}.${body}`", () => {
    const hex = createHmac("sha512", webhookSecret).update(`${now}.${body}`).digest("hex");
    const header = `t=${now},v1=whk_live:${hex}`;
    expect(signWebhook(body, webhookSecret, now, "whk_live")).toBe(header);
    expect(verifyWebhookSignature(body, { paystackSignature: header, legacySignature: null }, { secretKey, webhookSecret }, now)).toEqual({
      ok: true,
      scheme: "timestamped",
    });
  });

  it("rejects a replay outside the tolerance window, either direction", () => {
    const old = signWebhook(body, webhookSecret, now - REPLAY_TOLERANCE_SECONDS - 1);
    const future = signWebhook(body, webhookSecret, now + REPLAY_TOLERANCE_SECONDS + 1);
    const edge = signWebhook(body, webhookSecret, now - REPLAY_TOLERANCE_SECONDS);
    const check = (h: string) =>
      verifyWebhookSignature(body, { paystackSignature: h, legacySignature: null }, { secretKey, webhookSecret }, now).ok;
    expect(check(old)).toBe(false);
    expect(check(future)).toBe(false);
    expect(check(edge)).toBe(true);
  });

  it("accepts either signature during secret rotation", () => {
    const good = signWebhook(body, webhookSecret, now).split("v1=")[1]!;
    const header = `t=${now},v1=whk_old:${"0".repeat(128)},v1=${good}`;
    expect(verifyWebhookSignature(body, { paystackSignature: header, legacySignature: null }, { secretKey, webhookSecret }, now).ok).toBe(true);
  });

  it("rejects a signature made with the wrong secret", () => {
    const header = signWebhook(body, "whsec_attacker", now);
    expect(verifyWebhookSignature(body, { paystackSignature: header, legacySignature: null }, { secretKey, webhookSecret }, now).ok).toBe(false);
  });

  it("does not fall back to the legacy header once a webhook secret is set", () => {
    const res = verifyWebhookSignature(
      body,
      { paystackSignature: null, legacySignature: legacySignature(body, secretKey) },
      { secretKey, webhookSecret },
      now,
    );
    expect(res.ok).toBe(false);
  });

  it("uses the legacy header when no webhook secret is configured", () => {
    const res = verifyWebhookSignature(body, { paystackSignature: null, legacySignature: legacySignature(body, secretKey) }, { secretKey }, now);
    expect(res).toEqual({ ok: true, scheme: "legacy" });
  });
});
