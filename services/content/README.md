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

## Request-time content (Cloudflare Workers)

A Worker has no disk, so code that runs on request (API routes, `/build/thanks`,
the shared layout, `lib/site-url.ts`) imports from `runtime.ts`, which reads
`snapshot.generated.json`. `pnpm build` regenerates it, and `snapshot.test.ts`
fails if the committed copy is out of date: run `pnpm content:snapshot`.
Prerendered pages keep using `index.ts` and the disk.
