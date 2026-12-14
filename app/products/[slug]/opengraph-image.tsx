import { ogImage, OG_SIZE } from "@/lib/og";
import { getProduct, getShippableProducts } from "@/services/content";
import { STATUS_META } from "@/services/content/status";

export const alt = "A Sanux product";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Only prerendered slugs exist; anything else 404s without running at request time. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getShippableProducts().map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProduct(slug);
  if (!p) return ogImage({ title: "Sanux", footer: "Made by Sanux" });
  return ogImage({
    title: p.name,
    subtitle: p.tagline,
    footer: `${STATUS_META[p.status].label}, made by Sanux`,
    brand: { color: p.brand.color, onColor: p.brand.onColor, initial: p.name.slice(0, 1) },
  });
}
