/**
 * Paystack webhook signature checks (NFR-05, AC-08).
 *
 * Paystack signs webhooks two ways (https://paystack.com/docs/payments/webhooks/,
 * read 2026-12-14):
 *
 * 1. `Paystack-Signature: t=<unix secs>,v1=<whk_id>:<hex>[,v1=...]`
 *    HMAC-SHA512 over `${t}.${rawBody}`, keyed with the webhook signing
 *    secret (`whsec_...`, the whole string). Reject if t is more than 300 s
 *    from our clock (replay window). During secret rotation there can be two
 *    v1 entries; any one matching is enough.
 *
 * 2. Legacy `x-paystack-signature: <hex>`
 *    HMAC-SHA512 over the raw body, keyed with the account secret key. No
 *    timestamp, so no replay protection. Paystack keeps sending it while the
 *    integration has a secret key.
 *
 * We prefer (1) whenever PAYSTACK_WEBHOOK_SECRET is configured, and then do
 * NOT fall back to (2): an attacker who could make us fall back would skip
 * the replay window. Without a webhook secret we accept (2) only.
 *
 * Callers must pass the exact raw body string. Parsing and re-serialising the
 * JSON changes bytes and breaks the match.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const REPLAY_TOLERANCE_SECONDS = 300;
const HEX128 = /^[a-f0-9]{128}$/;

function hmacHex(key: string, data: string): string {
  return createHmac("sha512", key).update(data, "utf8").digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  // Both sides are validated as 128 lowercase hex chars before we get here.
  return a.length === b.length && timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

/** Legacy scheme: hex HMAC-SHA512 of the raw body with the secret key. */
export function legacySignature(rawBody: string, secretKey: string): string {
  return hmacHex(secretKey, rawBody);
}

export function isValidLegacySignature(rawBody: string, header: string | null | undefined, secretKey: string): boolean {
  if (!secretKey || !header) return false;
  const received = header.trim().toLowerCase();
  if (!HEX128.test(received)) return false;
  return safeEqualHex(received, legacySignature(rawBody, secretKey));
}

export type ParsedSignatureHeader = { timestamp: number; signatures: string[] };

export function parseSignatureHeader(header: string): ParsedSignatureHeader | null {
  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const field of header.split(",")) {
    const eq = field.indexOf("=");
    if (eq === -1) continue;
    const name = field.slice(0, eq).trim();
    const value = field.slice(eq + 1).trim();
    if (name === "t") {
      if (!/^\d{1,12}$/.test(value)) return null;
      timestamp = Number(value);
    } else if (name === "v1") {
      const colon = value.indexOf(":");
      const hex = (colon === -1 ? value : value.slice(colon + 1)).toLowerCase();
      if (HEX128.test(hex)) signatures.push(hex);
    }
  }
  if (timestamp === null || signatures.length === 0) return null;
  return { timestamp, signatures };
}

/** Builds a header the way Paystack does. Used by tests and the local webhook simulator. */
export function signWebhook(rawBody: string, webhookSecret: string, timestamp: number, keyId = "whk_local"): string {
  return `t=${timestamp},v1=${keyId}:${hmacHex(webhookSecret, `${timestamp}.${rawBody}`)}`;
}

export function isValidTimestampedSignature(
  rawBody: string,
  header: string | null | undefined,
  webhookSecret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  if (!webhookSecret || !header) return false;
  const parsed = parseSignatureHeader(header);
  if (!parsed) return false;
  if (Math.abs(nowSeconds - parsed.timestamp) > REPLAY_TOLERANCE_SECONDS) return false;
  const expected = hmacHex(webhookSecret, `${parsed.timestamp}.${rawBody}`);
  return parsed.signatures.some((sig) => safeEqualHex(sig, expected));
}

export type WebhookSecrets = { secretKey: string; webhookSecret?: string };
export type SignatureHeaders = { paystackSignature: string | null; legacySignature: string | null };

export type SignatureCheck = { ok: true; scheme: "timestamped" | "legacy" } | { ok: false; reason: string };

export function verifyWebhookSignature(
  rawBody: string,
  headers: SignatureHeaders,
  secrets: WebhookSecrets,
  nowSeconds?: number,
): SignatureCheck {
  if (secrets.webhookSecret) {
    return isValidTimestampedSignature(rawBody, headers.paystackSignature, secrets.webhookSecret, nowSeconds)
      ? { ok: true, scheme: "timestamped" }
      : { ok: false, reason: "Paystack-Signature missing, stale or wrong" };
  }
  return isValidLegacySignature(rawBody, headers.legacySignature, secrets.secretKey)
    ? { ok: true, scheme: "legacy" }
    : { ok: false, reason: "x-paystack-signature missing or wrong" };
}
