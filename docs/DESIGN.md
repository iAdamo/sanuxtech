# Design

PRD section 09: a calm parent brand, the products bring the colour.

- **Type:** Mona Sans (variable, self-hosted). The width axis carries the identity: headings are set
  wide (`font-stretch` 106% to 118%, widest on the home headline), body text at normal width.
  One family, no separate display face.
- **Colour:** near-neutral ink and paper, one blue accent for links and the primary button. Each
  product's own brand colour appears only on its row, tile and page edge.
- **Status:** each status has a colour and a distinct shape on its badge, so it never relies on colour alone.
- **Layout:** the home page is a list of products set like a family tree, not a card grid. The "Build
  with Sanux" band is the one inverted surface, so the client path reads as a separate door.
- **Motion:** one staggered arrival of the product rows on the home page. Off under `prefers-reduced-motion`.
- **Themes:** light and dark are both first-class (NFR-07). The choice follows the system until the
  visitor picks one; it is stored in `localStorage` and applied before paint (no flash).

## Tokens

`app/globals.css`. `services/design/contrast.test.ts` checks every text/background pair, control
borders (3:1, WCAG 1.4.11) and every product brand pair in both themes. Change a token and the test
names the pair that broke.

## Not yet seen in a browser

No browser was available while building this, so layouts were reviewed in code and by markup, not
by eye. The e2e suite and Lighthouse eval run in CI. See `VERIFICATION.md`.
