# sanuxtech.com

The company site for Sanux Technologies Ltd: a house of brands. It presents the products
(CompaniesCenter, WorkRant, Rada, SpotRyte), sells fixed-scope build work through
"Build with Sanux", and hosts the Lab once it has articles.

Built from `Sanux_Website_PRD_v1` (5 Dec 2026). Next.js App Router, MDX content in the repo,
Paystack for payments, Resend for email, Vercel for hosting.

## Run it

```bash
pnpm install          # also points git hooks at .githooks/
pnpm dev              # http://localhost:3000, drafts visible, emails print to the console
```

No environment variables are needed to run locally. Without them:

- checkout answers "online payment isn't switched on yet" (503) and points to the brief form
- emails print to the terminal in dev; in production a missing mail key makes forms report failure instead of pretending

Copy `.env.example` to `.env.local` to switch things on. Every variable is described there.

## Scripts

| Command | What it does | Speed |
| --- | --- | --- |
| `pnpm test` | Unit tests (vitest): payments, webhook, forms, content, contrast | about 1 s |
| `pnpm content:check` | Validates every file in `content/` | under 1 s |
| `pnpm launch:check` | Fails while any placeholder is left (prices, rate, inbox, brand colours, draft copy) | under 1 s |
| `pnpm lint` / `pnpm typecheck` | ESLint, TypeScript | a few s |
| `pnpm build` | Production build | about 30 s |
| `pnpm test:e2e` | Playwright + axe against `pnpm start` | needs Chrome |
| `pnpm eval` | Lighthouse, mobile throttled, every main page; writes `evals/results/` | needs Chrome and a running server |
| `pnpm verify` | All of the above except `eval` | |

The pre-commit hook (`.githooks/pre-commit`) runs content check, typecheck and unit tests.
CI (`.github/workflows/ci.yml`) runs everything, including a check that no server secret
ends up in the browser bundle, e2e and Lighthouse.

## Restart after changes

```bash
pnpm dev                                   # content and code hot-reload; restart only after editing .env.local
pnpm build && pnpm start                   # production mode, port 3000
pnpm build && pnpm start --port 3100 &     # then, in another shell:
BASE_URL=http://localhost:3100 pnpm eval
```

## Deploy (Vercel)

1. Import the repo in Vercel. Framework preset: Next.js. No build settings to change.
2. Add the variables from `.env.example` (Production and Preview). Use `sk_test_` keys on Preview.
3. In the Paystack dashboard, set the webhook URL to `https://sanuxtech.com/api/paystack/webhook`.
4. Run `pnpm launch:check` before pointing the domain. It lists every placeholder left.

Publishing a product or Lab post is a commit to `content/`; Vercel rebuilds on push.
See `docs/CONTENT.md`.

## Where things are

```
app/            routes (pages, API route handlers, OG images, sitemap, robots)
components/     UI, one file per component, CSS Modules next to it
contracts/      zod schemas: content frontmatter and API request/response shapes
services/       framework-free logic with tests: content, payments, mail, inquiries, http, design, config, analytics
content/        products, packages, Lab posts, site settings (the only place copy and prices live)
docs/           architecture, decisions, acceptance evidence, verification log
tests/e2e/      Playwright specs     evals/   Lighthouse eval
```

Read next: `docs/ARCHITECTURE.md`, then `docs/DECISIONS.md` for what still needs Adam's call.
