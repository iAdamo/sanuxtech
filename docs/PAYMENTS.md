# Payments (Build with Sanux)

Clients see US dollars. Paystack charges naira at a rate Sanux sets by hand (PRD section 07).
No accounts, no database: Paystack holds the transaction record, the webhook emails Sanux.

## Flow

1. Visitor picks a fixed package on `/build`, enters name, email and an optional note.
2. Browser POSTs `{ packageSlug, name, email, brief }` to `/api/checkout`. **No price is sent.**
3. Server looks up the package price in `content/packages/`, converts with `pricing.usdToNgn`,
   and calls Paystack `transaction/initialize` with:
   - `amount` in kobo, `currency: NGN`
   - a **signed reference**: `snx.<package>.<kobo>.<issued>.<nonce>.<sig>`, HMAC-SHA256 with a key
     derived from the Paystack secret
   - `callback_url` `/build/thanks`, metadata (package, USD price, rate, name, brief)
4. Browser goes to Paystack's page (which shows the naira amount; the site says so beforehand).
5. Paystack sends the visitor back to `/build/thanks`. That page **never** says the payment worked;
   it says Sanux will email once Paystack confirms.
6. Paystack POSTs `charge.success` to `/api/paystack/webhook`. The handler checks, in order:
   1. signature over the raw body (else 401, nothing else runs)
   2. valid JSON (else 400)
   3. event is `charge.success` (else 200, ignored)
   4. reference was signed by us
   5. mode: `data.domain` matches the key (a `sk_live_` key only accepts live events, any other key only test)
   6. status `success`, currency `NGN`
   7. amount: `requested_amount` (or `amount` when absent) equals the signed amount, and `amount` is at least that
   8. the reference is at most 48 hours old
   9. the signed amount still matches today's package price at today's rate
   Any failure in 4 to 9: email Sanux "needs a look" and answer 200. If that email fails: 500, so Paystack retries.
   10. claim the reference as seen, then email Sanux the paid order with Reply-To set to the client.
       If the email fails, the claim is dropped and the handler answers 500 so Paystack retries.
   In test mode the email subject and first line say `[TEST MODE, NO MONEY]`.
7. Sanux replies to book the kickoff (off-platform in v1).

The signed reference is why there's no database: the webhook can check the amount paid against
an amount only our server could have issued.

## Signature schemes

- `Paystack-Signature: t=<unix>,v1=<keyid>:<hex>`: HMAC-SHA512 of `<t>.<raw body>` with the
  webhook secret (`whsec_...`). Rejected if more than 5 minutes off. Several `v1` entries are
  accepted during secret rotation. Used when `PAYSTACK_WEBHOOK_SECRET` is set; then the legacy
  header is **not** accepted.
- `x-paystack-signature: <hex>`: HMAC-SHA512 of the raw body with the secret key. Used when no
  webhook secret is set.

## Fees passed to the customer

If the Paystack account passes fees to customers, `amount` includes the fee and `requested_amount`
is the price. The webhook requires `requested_amount` (or `amount` when absent) to equal the signed
amount and `amount` to be at least that. **Not verified against a live Paystack payload yet**; see
`VERIFICATION.md`.

## Duplicates

Paystack can deliver the same event more than once. Each server instance claims a reference before
it emails, so two deliveries racing on one instance send one email. A repeat that reaches a fresh
instance sends a second "Paid" email with the same reference; treat it as a duplicate. A shared
store (Cloudflare KV or a Durable Object) fixes this if it becomes a nuisance.

## Safety stops in checkout

- With a `sk_live_` key, checkout answers 503 while any package price or the rate is still a
  placeholder, so nobody pays a made-up price.
- Paystack's `authorization_url` must start with `https://checkout.paystack.com/`; anything else is
  refused on the server (502) and again in the browser.

## Test it locally

```bash
PAYSTACK_SECRET_KEY=sk_test_xxx pnpm dev
# start a checkout from /build, pay with a Paystack test card, then point Paystack's
# test webhook at a tunnel (e.g. `cloudflared tunnel --url http://localhost:3000`)
```

Unit tests cover every branch without Paystack: `services/payments/*.test.ts`.

## Going live checklist

- [ ] Real package prices (`content/packages/`, Q-03) and rate (`content/site.yaml`, Q-04)
- [ ] `PAYSTACK_SECRET_KEY` (`sk_live_`) and `PAYSTACK_WEBHOOK_SECRET` as Worker secrets in Cloudflare (see `DEPLOY.md`)
- [ ] Webhook URL set in the Paystack dashboard
- [ ] One real low-value payment end to end, then refund it
