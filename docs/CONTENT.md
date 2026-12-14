# Editing content

All copy, prices and settings live in `content/`. Run `pnpm content:check` after any edit: it names
the file and field of every problem. Commit and push; Cloudflare rebuilds the site.

## Add a product (about 10 minutes)

1. Copy `content/products/spotryte.mdx` to `content/products/<slug>.mdx`. The file name must equal `slug`.
2. Fill the frontmatter:

| Field | Required | Notes |
| --- | --- | --- |
| `name`, `slug`, `tagline` | yes | tagline one line, 90 characters max |
| `status` | yes | `live`, `beta`, `coming-soon`, `building` or `concept` |
| `sector` | yes | a slug from `content/sectors.yaml` |
| `domain` | for live and beta | bare domain, no `https://` |
| `brand.color`, `brand.onColor` | yes | hex; the pair must pass 4.5:1 contrast (a test checks) |
| `order` | no | lower shows first |
| `statusNote` | no | short note beside the badge, e.g. `v2 in build` |
| `cta` | no | overrides the status button, e.g. `{ label: "Coming back soon", href: "/contact" }` |
| `media` | no | images in `public/`, each with `alt`, `width`, `height` |
| `draftCopy`, `brand.placeholder` | no | `true` shows a draft note in dev and fails `launch:check` |

3. Write the page body in Markdown below the frontmatter. `##` headings become sections.

What the status does:

| Status | Badge | Button | Gets a page |
| --- | --- | --- | --- |
| live | Live | Use it (links to domain) | yes |
| beta | Beta | Try the beta | yes |
| coming-soon | Coming soon | Join the waitlist (email to Sanux) | yes |
| building | Building | Follow progress (email to Sanux) | yes |
| concept | Exploring | none | no, only a line in "Also exploring" |

## Add a Lab post

1. Create `content/lab/<slug>.mdx` with `title`, `slug`, `summary`, `author`, `date` (YYYY-MM-DD),
   optional `tags`, `products`, `draft`.
2. Drafts show in `pnpm dev` only. Set `draft: false` to publish.
3. The Lab and its nav link appear once `lab.minPublishedPosts` (in `content/site.yaml`) posts are published.

## Packages and prices

`content/packages/*.md`. `kind: fixed` needs `priceUsd` (whole dollars) and is bought through Paystack.
`kind: custom` has no price and goes through the brief form. The naira rate is `pricing.usdToNgn`
in `content/site.yaml`; update `rateUpdatedOn` when you change it.
