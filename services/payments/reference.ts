/**
 * Signed transaction references.
 *
 * The problem: v1 has no database (PRD section 10), but the webhook must know
 * what a payment was for and how much it should have been. Paystack echoes
 * back the reference we send at initialize time. So the reference itself
 * carries the package and the expected amount, plus an HMAC over both,
 * keyed by a secret only the server holds.
 *
 *   snx.<package-slug>.<amount-kobo>.<issued-base36>.<nonce>.<sig>
 *
 * Why this matters: anyone holding a Paystack public key can start a
 * transaction with any reference and amount, and Paystack will sign the
 * resulting webhook just the same. A valid Paystack signature proves the
 * event came from Paystack; it does not prove we issued that payment. The
 * HMAC does. A reference we didn't sign, or an amount that doesn't match
 * the one we signed, is rejected.
 *
 * Paystack allows only alphanumerics, "-", "." and "=" in references, so the
 * separator is "." and the signature is hex.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const PREFIX = "snx";
const SIG_HEX_CHARS = 32; // 128 bits of HMAC-SHA256: forging needs ~2^128 tries
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type ReferencePayload = {
  packageSlug: string;
  amountKobo: number;
  issuedAt: Date;
};

/** Derive a purpose-bound key so the raw Paystack secret is never reused as-is. */
export function referenceKey(paystackSecret: string): Buffer {
  if (!paystackSecret) throw new Error("referenceKey needs a non-empty secret");
  return createHmac("sha256", paystackSecret).update("sanux-checkout-reference-v1").digest();
}

function sign(body: string, key: Buffer): string {
  return createHmac("sha256", key).update(body).digest("hex").slice(0, SIG_HEX_CHARS);
}

export function createReference(
  { packageSlug, amountKobo, issuedAt }: ReferencePayload,
  key: Buffer,
  nonce: string = randomBytes(5).toString("hex"),
): string {
  if (!SLUG_RE.test(packageSlug) || packageSlug.length > 40) {
    throw new Error(`invalid package slug for a reference: ${packageSlug}`);
  }
  if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
    throw new Error(`invalid amount for a reference: ${amountKobo}`);
  }
  if (!/^[a-f0-9]{6,16}$/.test(nonce)) throw new Error("nonce must be 6-16 lowercase hex chars");
  const body = [PREFIX, packageSlug, String(amountKobo), issuedAt.getTime().toString(36), nonce].join(".");
  return `${body}.${sign(body, key)}`;
}

/** Returns the payload if the reference is well formed and signed by us, else null. Never throws. */
export function verifyReference(reference: unknown, key: Buffer): ReferencePayload | null {
  if (typeof reference !== "string" || reference.length > 200) return null;
  const parts = reference.split(".");
  if (parts.length !== 6) return null;
  const [prefix, packageSlug, amount, issued, nonce, sig] = parts as [string, string, string, string, string, string];
  if (prefix !== PREFIX) return null;
  if (!SLUG_RE.test(packageSlug)) return null;
  if (!/^[1-9][0-9]*$/.test(amount)) return null;
  if (!/^[0-9a-z]+$/.test(issued)) return null;
  if (!/^[a-f0-9]{6,16}$/.test(nonce)) return null;
  if (!/^[a-f0-9]+$/.test(sig) || sig.length !== SIG_HEX_CHARS) return null;

  const expected = sign(parts.slice(0, 5).join("."), key);
  if (!timingSafeEqual(Buffer.from(sig, "utf8"), Buffer.from(expected, "utf8"))) return null;

  const amountKobo = Number(amount);
  const issuedMs = parseInt(issued, 36);
  if (!Number.isSafeInteger(amountKobo) || !Number.isSafeInteger(issuedMs)) return null;
  return { packageSlug, amountKobo, issuedAt: new Date(issuedMs) };
}
