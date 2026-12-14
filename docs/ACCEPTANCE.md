# Acceptance criteria (PRD section 13)

Status as of 14 Dec 2026, branch `iAdamo/build-site-v1-63ee9583`.

- **Pass**: checked by a test that ran here, or by a request against a production build.
- **Written, not run**: the test exists but needs a browser, which this build machine doesn't have.
  CI (`.github/workflows/ci.yml`) runs it.
- **Partial** / **Open**: see the note.

| AC | What | Status | Evidence |
| --- | --- | --- | --- |
| AC-01 | Home states the thesis and shows flagship products with live status badges | Pass (HTML), browser test written | `app/page.tsx`; status badge comes from `services/content/status.ts` (`status.test.ts`); e2e "home lists the four products..." |
| AC-02 | Products index, filterable by status and sector | Pass (HTML), browser test written | `app/products/page.tsx`, `components/ProductFilter.tsx` (works without JS through query links); e2e "filters narrow the list and survive a reload" |
| AC-03 | One detail template, links out to the product's domain | Pass | `app/products/[slug]/page.tsx`; 4 product pages built from one template (`next build` output) |
| AC-04 | CTA follows status (Use / Try beta / Waitlist / Follow) | Pass | `services/content/status.ts`, `status.test.ts`; e2e "the CTA follows the status" |
| AC-05 | A concept never gets a full page | Pass | `/products/resultlens` returns 404 on a production build; `getProduct` in `services/content/index.ts` returns nothing for a concept; e2e "a concept never gets a page or a card"; not in the sitemap |
| AC-06 | Fixed packages with USD prices plus a custom brief | Pass, prices are placeholders (Q-03) | `app/build/page.tsx`, `content/packages/*.md` |
| AC-07 | Guest checkout through Paystack, USD shown on the site | Pass up to Paystack's page; a real test-mode payment not run (needs Adam's test key) | `services/payments/checkout.ts` and `checkout.test.ts`; e2e "checkout sends only the package, never a price" |
| AC-08 | Payment confirmed only by a signed server webhook | Pass | `services/payments/webhook.ts`, `signature.test.ts`, `webhook.test.ts` (23 cases); unsigned POST returns 401 on a production build; `/build/thanks` never says paid (e2e) |
| AC-09 | Custom brief opens an email conversation, no payment | Pass in dev (console mail); Resend not tried with a real key | `services/inquiries/handle.ts`, `handle.test.ts`; Reply-To is the client |
| AC-10 | Company page, honestly sized | Pass | `app/company/page.tsx`: what we're for, sectors, how we work, talk to us. Copy is marked draft. No team, careers or press sections |
| AC-11 | Lab index and article render server-side with OG images | Pass with drafts on; Lab is hidden in production until a post is published (Q-06) | Drafts build (`CONTENT_INCLUDE_DRAFTS=1`) served `/lab` and the post with Article JSON-LD and an OG image |
| AC-12 | New product or Lab post without a code deploy | Partial | Adding a product or post is a content file only, no code change. It still needs a commit and a Cloudflare rebuild. See `DECISIONS.md` (Q-05) |
| AC-13 | Core Web Vitals on throttled mobile | Written, not run | `evals/lighthouse.ts` (perf 0.9, a11y 1, LCP 2.5 s, CLS 0.1) runs in CI. No browser here to measure |
| AC-14 | Correct in light and dark | Pass for colour contrast; visual check not run | `services/design/contrast.test.ts` checks every text and control pair in both themes against WCAG AA; e2e runs axe in dark mode |
