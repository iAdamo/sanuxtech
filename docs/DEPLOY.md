# Deploy (Cloudflare Workers)

The site runs on Cloudflare Workers through the OpenNext adapter
(`@opennextjs/cloudflare`). It is a Worker, not a Pages project: Pages can only
host static files, and this site has server routes for checkout, the Paystack
webhook and the forms.

## How it is built

- `pnpm cf:build` runs `pnpm build` (content snapshot, then `next build`) and
  turns the output into a Worker in `.open-next/`.
- `pnpm cf:deploy` builds, copies the prerendered pages into the Worker's static
  assets, and deploys. **Use this, not `wrangler deploy`**: plain `wrangler deploy`
  skips that copy and every page then fails with a 500.
- `pnpm cf:preview` builds and runs the Worker locally on port 8787.
- Config: `wrangler.jsonc` (Worker name `sanuxtech`, `nodejs_compat`) and
  `open-next.config.ts` (prerendered pages served from static assets, so no R2
  bucket or KV is needed).
- Request-time code reads content from `services/content/snapshot.generated.json`,
  because a Worker has no disk. See `services/content/snapshot.ts`.

## One-time setup in the Cloudflare dashboard

1. **Workers & Pages > Create > Workers > Import a repository.** Pick
   `iAdamo/sanuxtech`. Name the Worker `sanuxtech` (it must match `name` in
   `wrangler.jsonc`).
2. **Build settings:**
   - Build command: `pnpm cf:build`
   - Deploy command: `pnpm exec opennextjs-cloudflare deploy`
   - Non-production branch deploy command: `pnpm cf:preview-upload` (see below)
   - Root directory: leave empty
3. **Settings > Variables and Secrets** (runtime). Add as **Secret**:
   `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, `RESEND_API_KEY`.
   Add as **Text**: `MAIL_FROM`, `MAIL_TO`. Use `sk_test_` keys until launch.
4. **Settings > Build > Variables and secrets** (build time). Add
   `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` only if you want analytics. Leave `SITE_URL`
   unset; the site uses the url in `content/site.yaml`.
5. **Deploy** (push to the branch, or "Retry build"). Check the
   `*.workers.dev` address it gives you.
6. **Domain:** if `sanuxtech.com` is attached to the old Pages project, remove it
   there first (Pages project > Custom domains). Then on the Worker:
   **Settings > Domains & Routes > Add > Custom domain** > `sanuxtech.com`.
7. **Old Pages project:** once the Worker serves the site, turn off its
   automatic deployments (Pages project > Settings > Builds) or delete it, so
   it stops failing on every push.
8. **Paystack:** set the webhook URL to `https://sanuxtech.com/api/paystack/webhook`.
9. Run `pnpm launch:check` before pointing the domain. It lists every placeholder left.

Node 22 is pinned in `.node-version` for the build (the content scripts need it).

## If a build fails at the upload step

`✘ [ERROR] The name in your wrangler.jsonc file (sanuxtech) must match the name of your Worker.`
means the name is right but the Git connection points at an older copy of the Worker
(wrangler compares the Worker's internal tag, not just its name). It happens after the
Worker is deleted and made again, or when Previews are turned on after the repo was
connected.

On 30 December 2026 reconnecting Git did not clear it. With Cloudflare Previews turned
on, branch and PR builds belong to a Preview, and `opennextjs-cloudflare upload`
(`wrangler versions upload`) checks the build's tag against the production Worker, so
it can never match. `pnpm cf:preview-upload` fills the static-assets cache and runs
`wrangler preview` instead, which is the command Previews expect and skips that check.
The `previews` block in `wrangler.jsonc` gives Previews the `WORKER_SELF_REFERENCE`
binding that OpenNext's cache uses.

## Limits worth knowing

- Rate limits on the forms are per Worker isolate, so they reset more often
  than on one long-running server. Cloudflare's own rate limiting rules or
  Turnstile are the upgrade (see `DECISIONS.md`).
- Images are served unoptimized (`next.config.ts`). Export screenshots as
  sized WebP or AVIF before adding them.
- Publishing a product or Lab post is a commit to `content/`; Workers Builds
  rebuilds on push.
