# Decisions

## Open questions from the PRD (section 16)

The site is built so each answer is a content edit, not code. Until answered, the value is a
marked placeholder and `pnpm launch:check` fails.

| # | Question | What the site does now | Where to change it |
| --- | --- | --- | --- |
| Q-01 | Which products are shippable, with what status? | PRD statuses: CompaniesCenter live (v2 in build), WorkRant beta, Rada coming soon, SpotRyte building. ResultLens is a concept: no page, one line under "What we're exploring". Page copy is marked draft. | `status`, `draftCopy` in `content/products/*.mdx` |
| Q-02 | Is CompaniesCenter v1 visitable during the v2 rebuild? | Assumed yes: "Use it" links to companiescenter.com. | Add `cta: { label: "Coming back soon", href: "/contact" }` to `companiescenter.mdx` |
| Q-03 | Which packages, at what USD prices? | Three fixed packages with placeholder prices ($1,200 landing page, $6,000 MVP sprint, $2,500 invoice automation) plus a custom brief. Invoice Automation is a package, per the PRD. | `content/packages/*.md` |
| Q-04 | USD to NGN rate policy? | Placeholder rate 1,500 NGN per USD, set by hand. | `pricing` in `content/site.yaml` |
| Q-05 | MDX or headless CMS? | MDX in the repo. A CMS can replace `services/content/index.ts` without touching pages. | see below |
| Q-06 | Realistic Lab cadence? | Lab is hidden until `lab.minPublishedPosts` (now 1) posts are published. One draft post is written. I suggested 3 published posts before launch; set the number you want. | `lab.minPublishedPosts` in `content/site.yaml` |

Other placeholders: the contact inbox (`contactEmail`, assumed `hello@sanuxtech.com`) and all
product brand colours.

## Calls I made while building

- **Next.js 16, not 15.** 16 was the current stable release when built. Same App Router model as the PRD.
- **Plain CSS Modules and custom properties, no Tailwind.** Fewer dependencies, tokens checked by a test.
- **MDX in the repo, not a CMS (Q-05).** Publishing is a commit and an automatic Cloudflare rebuild. That
  meets "no code change" but not "no deploy" in AC-12. If Adam needs non-developers to publish, a CMS
  is the upgrade; the swap point is `services/content/index.ts`.
- **USD/NGN line.** The PRD says clients never see naira on the site (section 07) and also suggests a
  line "that settlement is in NGN at the shown rate" (risks table). The site says payment is processed
  in naira at a fixed rate Sanux sets, without showing the rate or any naira figure. Adam to confirm.
- **Kickoff is off-platform.** A paid order emails Sanux; Sanux emails the client. No automatic
  email to the client from the site in v1.
- **Response times in copy are drafts.** "Within two working days" (forms, custom package) and
  "within one working day" (thanks page after paying) are my wording. Adam to confirm or change.
- **Analytics are optional.** Plausible loads only when `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` is set. No cookies.
- **No product prices in structured data.** The PRD doesn't give any, and an invented one is worse than none.

- **Hosting: Cloudflare Workers, not Vercel (Adam, 14 Dec 2026).** The PRD named Vercel. Adam
  chose Cloudflare: the repo was already connected there, and Vercel's free plan doesn't allow
  commercial sites. The OpenNext adapter runs the same Next.js app as a Worker. Request-time
  code reads a bundled content snapshot because Workers have no disk. Images are unoptimized.

## Review findings left for later

Two cold reviews ran (security and design). Notes stay outside the repo; what was fixed is in the
code and tests. These were left on purpose:

- **Content-Security-Policy.** Only HSTS and the basic headers are set. A CSP needs nonces for the
  Next.js inline scripts; worth doing before launch.
- **Separate mail key.** Resend uses one key. A send-only key scoped to the domain limits damage if it leaks.
- **Rate limits are per server instance.** Good enough for launch traffic. A shared store (KV) or
  Cloudflare Turnstile on the forms is the next step if spam shows up.
- **No alert on rejected webhook signatures.** They are logged only.
- **MDX runs code.** Expressions in `.mdx` files execute at build time. Review content PRs like code.
- **Wide headings and font loading.** The fallback font is narrower than Mona Sans at wide stretch,
  so headings can shift a little on first load. Not measured (no browser here).
- **Mobile nav.** The nav scrolls sideways on small screens with no fade to hint at more links.
- **`:has()` fallback.** Older browsers keep focus rings but lose the filled style on the selected filter chip.
- **Privacy notice.** Forms collect name and email and the site may load Plausible. Adam to decide
  on a privacy page before launch.
