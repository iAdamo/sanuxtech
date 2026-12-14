# services/payments

Paystack checkout and webhook for Build with Sanux. Flow and reasoning: `docs/PAYMENTS.md`.

| File | Job |
| --- | --- |
| `pricing.ts` | USD to kobo in integer maths; USD formatting |
| `reference.ts` | signed references that carry package and amount |
| `paystack.ts` | the one Paystack call (`transaction/initialize`), response checked with zod |
| `checkout.ts` | `startCheckout(input, deps)`: validates, prices server-side, initializes |
| `signature.ts` | both Paystack webhook signature schemes, constant-time compare, replay window |
| `webhook.ts` | `handlePaystackWebhook(raw, headers, deps)`: the only place a payment is confirmed |
| `notify.ts` | the emails the webhook sends to Sanux |

Contract: handlers return `{ status, body }` or `{ status, outcome }`; route handlers in
`app/api/` only translate to HTTP. All network and mail are injected (`fetchImpl`, `notifyPaid`, ...).

Limits: duplicate-delivery memory is per instance (see PAYMENTS.md).

Tests: one `*.test.ts` per file; no network.
