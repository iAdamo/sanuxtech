/**
 * Paystack webhook: the only place a payment is ever confirmed (AC-08).
 *
 * Order of checks, and why:
 *  1. Signature over the raw body. Fails -> 401. Nothing below runs.
 *  2. Parse JSON. Not JSON -> 400.
 *  3. Not charge.success -> 200 and ignore (Paystack only needs a 200).
 *  4. Reference signed by us? Test/live mode matches our key? Status success?
 *     Currency NGN? Amount equal to what we signed? Reference under 48 hours
 *     old and still today's price? Any "no" -> email Sanux that a payment
 *     needs a look, then 200. If that email fails -> 500 so Paystack retries:
 *     a paid charge must never vanish silently.
 *  5. Notify Sanux of the paid order. If the email fails -> 500, so Paystack
 *     retries (live: every 3 min x4, then hourly for 72 h).
 *
 * Duplicate deliveries: v1 has no database. A per-instance memory of
 * processed references stops most repeats; a repeat that lands on a fresh
 * instance sends a second "paid" email with the same reference, which is
 * safe to ignore. Documented in docs/PAYMENTS.md.
 */
import { z } from "zod";
import type { FixedPackage } from "../../contracts/service.ts";
import { referenceKey, verifyReference } from "./reference.ts";
import { verifyWebhookSignature, type SignatureHeaders } from "./signature.ts";
import { usdToKobo } from "./pricing.ts";

const ChargeSuccess = z.object({
  event: z.literal("charge.success"),
  data: z.object({
    reference: z.string(),
    amount: z.number().int(),
    /** Present when fees are passed to the customer: then amount = requested_amount + fees. */
    requested_amount: z.number().int().nullish(),
    currency: z.string(),
    status: z.string(),
    /** "test" or "live": which Paystack mode the charge was made in. */
    domain: z.string().nullish(),
    paid_at: z.string().nullish(),
    customer: z.object({ email: z.string() }).partial().nullish(),
    metadata: z.unknown().optional(),
  }),
});

export type PaystackMode = "test" | "live";

/** sk_live_ keys charge real money; anything else is test mode. */
export function modeOf(secretKey: string): PaystackMode {
  return secretKey.startsWith("sk_live_") ? "live" : "test";
}

/** A reference older than this goes to review: the price or rate may have changed since. */
export const REFERENCE_MAX_AGE_SECONDS = 48 * 3600;

export type PaidOrder = {
  mode: PaystackMode;
  reference: string;
  packageSlug: string;
  packageName: string | null;
  priceUsd: number | null;
  amountKobo: number;
  customerEmail: string | null;
  customerName: string | null;
  brief: string | null;
  paidAt: string | null;
};

export type WebhookOutcome =
  | { kind: "rejected-signature"; reason: string }
  | { kind: "bad-json" }
  | { kind: "ignored"; event: string }
  | { kind: "duplicate"; reference: string }
  | { kind: "needs-review"; reason: string; reference: string }
  | { kind: "paid"; order: PaidOrder }
  | { kind: "notify-failed"; reference: string; error: string };

export type WebhookDeps = {
  secretKey: string;
  webhookSecret?: string;
  packages: FixedPackage[];
  /** Today's rate. When set, a charge signed at another price goes to review. */
  usdToNgn?: number;
  notifyPaid: (order: PaidOrder) => Promise<void>;
  notifyReview: (info: { reason: string; reference: string; raw: unknown }) => Promise<void>;
  seen?: Set<string>;
  nowSeconds?: number;
};

const processed = new Set<string>();

function readMetadata(meta: unknown): Record<string, unknown> {
  if (typeof meta === "string") {
    try {
      const v: unknown = JSON.parse(meta);
      return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return meta && typeof meta === "object" ? (meta as Record<string, unknown>) : {};
}

const str = (v: unknown) => (typeof v === "string" && v.length ? v.slice(0, 4000) : null);

export async function handlePaystackWebhook(
  rawBody: string,
  headers: SignatureHeaders,
  deps: WebhookDeps,
): Promise<{ status: number; outcome: WebhookOutcome }> {
  const sig = verifyWebhookSignature(
    rawBody,
    headers,
    { secretKey: deps.secretKey, webhookSecret: deps.webhookSecret },
    deps.nowSeconds,
  );
  if (!sig.ok) return { status: 401, outcome: { kind: "rejected-signature", reason: sig.reason } };

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return { status: 400, outcome: { kind: "bad-json" } };
  }

  const event = (json as { event?: unknown })?.event;
  if (event !== "charge.success") {
    return { status: 200, outcome: { kind: "ignored", event: typeof event === "string" ? event : "unknown" } };
  }

  const parsed = ChargeSuccess.safeParse(json);
  const rawRef = (json as { data?: { reference?: unknown } })?.data?.reference;
  const refForLog = typeof rawRef === "string" ? rawRef.slice(0, 200) : "unknown";
  const review = async (reason: string): Promise<{ status: number; outcome: WebhookOutcome }> => {
    try {
      await deps.notifyReview({ reason, reference: refForLog, raw: json });
    } catch (e) {
      return { status: 500, outcome: { kind: "notify-failed", reference: refForLog, error: (e as Error).message } };
    }
    return { status: 200, outcome: { kind: "needs-review", reason, reference: refForLog } };
  };

  if (!parsed.success) return review("charge.success payload did not match the expected shape");
  const { data } = parsed.data;

  const payload = verifyReference(data.reference, referenceKey(deps.secretKey));
  if (!payload) return review("reference was not issued by sanuxtech.com");
  const mode = modeOf(deps.secretKey);
  if (data.domain && data.domain !== mode) return review(`charge was made in ${data.domain} mode but the site runs in ${mode} mode`);
  if (data.status !== "success") return review(`charge status is "${data.status}", not "success"`);
  if (data.currency !== "NGN") return review(`currency is ${data.currency}, expected NGN`);
  // The money check. If the account passes Paystack fees to the customer,
  // amount includes the fee and requested_amount is the price; either way the
  // price must equal what we signed and the charge can't be less than it.
  const requested = data.requested_amount ?? data.amount;
  if (requested !== payload.amountKobo || data.amount < payload.amountKobo) {
    return review(`amount paid (${data.amount} kobo) does not match the amount we issued (${payload.amountKobo} kobo)`);
  }

  const now = deps.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ageSeconds = now - Math.floor(payload.issuedAt.getTime() / 1000);
  if (ageSeconds > REFERENCE_MAX_AGE_SECONDS) {
    return review(`checkout was started ${Math.round(ageSeconds / 3600)} hours before payment; check the price still holds`);
  }
  const pkg = deps.packages.find((p) => p.slug === payload.packageSlug);
  if (deps.usdToNgn !== undefined && pkg) {
    const today = usdToKobo(pkg.priceUsd, deps.usdToNgn);
    if (today !== payload.amountKobo) {
      return review(`price changed since checkout: paid ${payload.amountKobo} kobo, today's price is ${today} kobo`);
    }
  }

  const seen = deps.seen ?? processed;
  if (seen.has(data.reference)) return { status: 200, outcome: { kind: "duplicate", reference: data.reference } };
  // Claim the reference before the slow email, so two deliveries at once send one email.
  seen.add(data.reference);

  const meta = readMetadata(data.metadata);
  const order: PaidOrder = {
    mode,
    reference: data.reference,
    packageSlug: payload.packageSlug,
    packageName: pkg?.name ?? str(meta.package_name),
    // Our own price first; metadata is only a fallback for a package since removed from content.
    priceUsd: pkg?.priceUsd ?? (typeof meta.price_usd === "number" ? meta.price_usd : null),
    amountKobo: data.amount,
    customerEmail: str(data.customer?.email),
    customerName: str(meta.customer_name),
    brief: str(meta.brief),
    paidAt: str(data.paid_at),
  };

  try {
    await deps.notifyPaid(order);
  } catch (e) {
    seen.delete(data.reference); // let Paystack's retry try again
    return { status: 500, outcome: { kind: "notify-failed", reference: data.reference, error: (e as Error).message } };
  }
  return { status: 200, outcome: { kind: "paid", order } };
}
