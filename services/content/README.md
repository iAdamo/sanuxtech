# services/content

Reads `content/`, validates it against `contracts/`, and hands pages typed data.

- `load.ts`: file readers. Every problem in a load is collected and thrown together as a `ContentError`
  naming file and field. Checks: schema, slug equals file name, unique slugs, known sector.
- `index.ts`: the API pages use (`getShippableProducts`, `getProduct`, `getFixedPackages`, `getLabPosts`,
  `isLabVisible`, ...). Server-only. Replace these bodies to move to a CMS (Q-05).
- `status.ts`, `status-meta.ts`: what each status means and which call to action it gets (AC-04, AC-05).
  `status-meta.ts` has no zod import so client components can use it cheaply.

Drafts render in `next dev`, or when built with `CONTENT_INCLUDE_DRAFTS=1`. Never in a normal production build.

Tests: `load.test.ts` (fixtures in a temp dir, plus the real content), `status.test.ts`.
