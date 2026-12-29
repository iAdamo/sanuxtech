import type { ProductMedia } from "@/contracts/product";

/** The first portrait image in a product's media is its phone screenshot. */
export function phoneShot(media: readonly ProductMedia[]): ProductMedia | undefined {
  return media.find((m) => m.height > m.width);
}
