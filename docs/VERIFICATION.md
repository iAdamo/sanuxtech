# Verification log

Build machine: Linux, Node 22, pnpm 10. No browser could be installed here, so nothing visual was
checked by eye and the Playwright and Lighthouse runs happen in CI only.

## Pass 1: after the first full build

- `pnpm typecheck`, `pnpm lint`, `pnpm test`: pass.
- `pnpm build`: 24 static pages.
- Requests against `next start`: every route 200; `/products/resultlens`, `/lab`, unknown pages 404;
  contact with no mail transport errors in production; wrong content type 415; waitlist on a live
  product 400; checkout with an unknown package 404, with a fake key 502; webhook unsigned 401,
  signed with a forged reference "needs a look" 200, other events ignored 200.
- Drafts build: `/lab` and the draft post 200, Article JSON-LD and OG image present, post is noindex.

## Pass 2: after the security and design reviews

Fixes from both reviews (see `DECISIONS.md` for what was left). New tests for: live/test mode
mismatch, reference older than 48 hours, price changed since checkout, concurrent duplicate
deliveries, review email failure returning 500, live key with placeholder prices returning 503,
non-Paystack redirect refused, request body streaming cap, IPv6 rate-limit grouping, header
injection in form fields, JS front matter refused, contrast of every token pair in both themes.

## Pass 3: final

- `npx tsc --noEmit`: pass.
- `npx eslint .`: pass.
- `npx vitest run`: 13 files, 176 tests pass, about 1 second.
- `npx next build`: pass, 24 pages.
- `next start` spot check: same route codes as pass 1, unsigned webhook 401, HSTS header present.

## Not verified

- Anything in a real browser: layout, the theme toggle, focus order, the e2e suite, axe, Lighthouse.
- A real Paystack test payment. The shape of `charge.success` (`requested_amount`, `domain`) is
  taken from Paystack's docs, not from a live payload.
- Sending through Resend with a real key, including Reply-To.
- Font loading shift on the wide headings.
