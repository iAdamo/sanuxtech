# services/design

Design tokens live in `app/globals.css` (CSS custom properties, light and dark).
This service holds the checks that keep them honest.

- `contrast.ts`: WCAG 2.1 contrast ratio, and a reader that pulls hex tokens out of `globals.css`.
- `contrast.test.ts`: every text/background pair the site uses passes AA (4.5:1) in both themes,
  and every product's brand colour pair passes AA too.

Change a colour token, run `pnpm test`, and the test names the pair that broke.
Design rationale is in `docs/DESIGN.md`.
