/**
 * The emails the webhook sends to Sanux's inbox. Plain text, one per event.
 * In v1 the kickoff is off-platform (PRD section 07): this email is the
 * signal to write to the client.
 */
import type { Email } from "../mail/mailer.ts";
import { formatKoboAsNgn, formatUsd } from "./pricing.ts";
import type { PaidOrder } from "./webhook.ts";

export function paidOrderEmail(order: PaidOrder, inbox: string): Email {
  const who = order.customerName ?? order.customerEmail ?? "a client";
  const test = order.mode === "test";
  return {
    to: inbox,
    subject: `[sanuxtech]${test ? " [TEST MODE, NO MONEY]" : ""} Paid: ${order.packageName ?? order.packageSlug} by ${who}`,
    text: [
      ...(test ? ["TEST MODE: this was a Paystack test payment. No money moved.", ""] : []),
      "Paystack confirmed this payment (signed webhook, amount matched the reference we issued).",
      "",
      `Package: ${order.packageName ?? order.packageSlug}`,
      `Price shown: ${order.priceUsd !== null ? formatUsd(order.priceUsd) : "unknown"}`,
      `Charged: ${formatKoboAsNgn(order.amountKobo)}`,
      `Reference: ${order.reference}`,
      `Paid at: ${order.paidAt ?? "not given"}`,
      `Client: ${order.customerName ?? "(no name)"} <${order.customerEmail ?? "no email"}>`,
      "",
      "Brief:",
      order.brief || "(none)",
      "",
      "Next: reply to the client to book the kickoff.",
    ].join("\n"),
    ...(order.customerEmail ? { replyTo: order.customerEmail } : {}),
  };
}

export function reviewEmail(info: { reason: string; reference: string }, inbox: string): Email {
  return {
    to: inbox,
    subject: `[sanuxtech] Payment needs a look: ${info.reference.slice(0, 80)}`,
    text: [
      "A signed Paystack webhook arrived but we did not treat it as a paid order.",
      "",
      `Reason: ${info.reason}`,
      `Reference: ${info.reference}`,
      "",
      "Check this transaction in the Paystack dashboard before doing anything else.",
    ].join("\n"),
  };
}
