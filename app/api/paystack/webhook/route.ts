import { handlePaystackWebhook } from "@/services/payments/webhook";
import { paidOrderEmail, reviewEmail } from "@/services/payments/notify";
import { createMailer } from "@/services/mail/mailer";
import { serverEnv } from "@/services/config/env";
import { getRuntimeFixedPackages as getFixedPackages, getRuntimeSite as getSite } from "@/services/content/runtime";
import { logEvent } from "@/services/analytics/log";
import { BodyError, json, readText } from "@/services/http/request";

/**
 * Paystack webhook (AC-08, NFR-05). The only place a payment is confirmed.
 *
 * The signature is checked over the raw body, byte for byte, so the body is
 * read as text and never re-serialised before verification.
 *
 * Status codes matter here: Paystack retries anything that isn't 200.
 * 401 bad signature, 400 unreadable, 500 if we couldn't email Sanux about
 * the charge (so Paystack tries again), 200 for everything else.
 */
export async function POST(req: Request): Promise<Response> {
  const env = serverEnv();
  if (!env.PAYSTACK_SECRET_KEY) {
    logEvent("webhook.unconfigured");
    return json({ ok: false }, 503);
  }

  let raw: string;
  try {
    raw = await readText(req, 256 * 1024);
  } catch (e) {
    if (e instanceof BodyError) return json({ ok: false }, e.status);
    throw e;
  }

  const inbox = env.MAIL_TO ?? getSite().contactEmail;
  const mailer = createMailer({ RESEND_API_KEY: env.RESEND_API_KEY, MAIL_FROM: env.MAIL_FROM, NODE_ENV: env.NODE_ENV });

  const { status, outcome } = await handlePaystackWebhook(
    raw,
    {
      paystackSignature: req.headers.get("paystack-signature"),
      legacySignature: req.headers.get("x-paystack-signature"),
    },
    {
      secretKey: env.PAYSTACK_SECRET_KEY,
      webhookSecret: env.PAYSTACK_WEBHOOK_SECRET,
      packages: getFixedPackages(),
      usdToNgn: getSite().pricing.usdToNgn,
      notifyPaid: (order) => mailer.send(paidOrderEmail(order, inbox)),
      notifyReview: (info) => mailer.send(reviewEmail(info, inbox)),
    },
  );

  switch (outcome.kind) {
    case "paid":
      logEvent("payment.paid", { package: outcome.order.packageSlug, reference: outcome.order.reference });
      break;
    case "notify-failed":
      // 500 goes back to Paystack, which retries. The reason helps fix the mail setup meanwhile.
      logEvent("webhook.notify-failed", { reference: outcome.reference, error: outcome.error });
      break;
    case "rejected-signature":
      logEvent("webhook.rejected", { reason: outcome.reason });
      break;
    default:
      logEvent(`webhook.${outcome.kind}`, "reference" in outcome ? { reference: outcome.reference } : {});
  }
  return json({ ok: status === 200 }, status);
}
