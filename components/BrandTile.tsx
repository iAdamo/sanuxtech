import type { Product } from "@/contracts/product";

/**
 * A product's own colour, on a tile, with its initial. This is where the
 * products bring the colour (PRD section 09) without fighting the parent
 * brand: the tile is the only saturated thing in a row.
 */
export function BrandTile({ product, size = 48 }: { product: Pick<Product, "name" | "brand">; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-grid",
        placeItems: "center",
        flex: "none",
        width: size,
        height: size,
        borderRadius: Math.round(size / 5),
        background: product.brand.color,
        color: product.brand.onColor,
        fontWeight: 720,
        fontFamily: "var(--font-display)",
        fontSize: Math.round(size * 0.44),
        lineHeight: 1,
        letterSpacing: "-0.03em",
        boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--ink) 28%, transparent)",
      }}
    >
      {product.name.slice(0, 1)}
    </span>
  );
}
