/**
 * Structured server log lines: one JSON object per line, greppable in Vercel
 * logs. This is the trace behind success metric M-01 (qualified inquiries):
 *
 *   inquiry.sent {kind: "brief"}      a brief reached the inbox
 *   checkout.started {package}        someone was sent to Paystack
 *   payment.paid {package, reference} the webhook confirmed money arrived
 *
 * Never log names, emails or message bodies here.
 */
export function logEvent(event: string, fields: Record<string, unknown> = {}): void {
  console.info(JSON.stringify({ at: new Date().toISOString(), event, ...fields }));
}
