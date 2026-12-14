# Architecture

One Next.js app (App Router, React Server Components), deployed to Cloudflare Workers through OpenNext (see `DEPLOY.md`). No database,
no separate backend (PRD section 10). Pages are static; three route handlers do the dynamic work.

```
            content/*.mdx, *.yaml
                    |
          services/content (load, validate with contracts/)
                    |
   app/ pages (static, built at deploy) ----> HTML + OG images + sitemap
                    |
   browser forms ---+---> /api/contact ---------> services/inquiries ---> services/mail ---> Sanux inbox
                    |
                    +---> /api/checkout --------> services/payments/checkout ---> Paystack initialize
                                                         (price looked up server-side, reference signed)
   Paystack -------------> /api/paystack/webhook -> services/payments/webhook ---> services/mail ---> Sanux inbox
                                                         (signature, reference, amount, currency, status)
```

## Rules the code follows

- **Contracts first.** `contracts/` holds zod schemas for every content file and every API body.
  Forms and handlers import the same schema, so they can't drift.
- **Services are framework-free.** Everything in `services/` takes plain inputs and injected
  dependencies (fetch, mailer, clock), so it is unit-tested without Next.js. Route handlers in
  `app/api/` are thin: read the body, call a service, return JSON.
- **Server secrets stay on the server.** `services/config/env.ts` imports `server-only`; importing it
  from a client component fails the build (NFR-09). CI also builds with a fake key and greps the
  client bundle for it.
- **Pages read content through `services/content/index.ts`.** That file is the swap point if content
  moves to a CMS (Q-05): change its function bodies, keep their return types.
- **The browser never confirms a payment.** Only the signed webhook does (AC-08). See `PAYMENTS.md`.

## Routes

| Route | Rendering | Notes |
| --- | --- | --- |
| `/` | static | thesis, product family, Build band, Lab teaser when visible |
| `/products` | static | filter by status and sector, URL holds the filter |
| `/products/[slug]` | static per product | concepts get no page (404) |
| `/build` | static | packages, Paystack checkout, custom brief |
| `/build/thanks` | dynamic | Paystack returns here; never claims payment succeeded |
| `/company`, `/contact` | static | |
| `/lab`, `/lab/[slug]` | static | 404 until `lab.minPublishedPosts` posts are published |
| `/api/contact` | dynamic | contact, brief, waitlist, follow-progress |
| `/api/checkout` | dynamic | starts a guest Paystack checkout |
| `/api/paystack/webhook` | dynamic | confirms payments |

## Known limits (v1, by design)

- In-memory rate limit and webhook de-duplication are per server instance. Fine at this volume;
  a shared store (Cloudflare KV, Durable Objects or rate limiting rules) is the upgrade. Details in each service README.
- Publishing content needs a commit (Cloudflare rebuilds). AC-12 says "without a code deploy"; a content
  commit is not a code change, but it is a deploy. A CMS would remove that. See `DECISIONS.md` (Q-05).
