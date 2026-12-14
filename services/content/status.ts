/**
 * Status rules, in one place (PRD section 06, AC-04, AC-05).
 *
 *   live        -> "Use it"            -> out to the product's domain
 *   beta        -> "Try the beta"      -> out to the product's domain
 *   coming-soon -> "Join the waitlist" -> email capture on the product page
 *   building    -> "Follow progress"   -> email capture on the product page
 *   concept     -> no page, no card, no CTA. Only the "what we're exploring" strip.
 *
 * A product's frontmatter `cta` overrides the label and target (Q-02, for
 * example "Coming back soon" while CompaniesCenter v1 is down). The badge
 * always follows the status; an override never changes it.
 */
import { SHIPPABLE_STATUSES, type Product, type ProductStatus } from "../../contracts/product.ts";

export { STATUS_META, type StatusMeta } from "./status-meta.ts";

export type Cta =
  | { kind: "external"; label: string; href: string }
  | { kind: "internal"; label: string; href: string }
  | { kind: "capture"; label: string; intent: "waitlist" | "updates" };

export function isShippable(status: ProductStatus): boolean {
  return (SHIPPABLE_STATUSES as readonly ProductStatus[]).includes(status);
}

export function productUrl(domain: string): string {
  return `https://${domain}`;
}

export function ctaFor(product: Pick<Product, "status" | "domain" | "cta">): Cta | null {
  if (!isShippable(product.status)) return null;

  if (product.cta) {
    const external = /^https?:\/\//.test(product.cta.href);
    return { kind: external ? "external" : "internal", label: product.cta.label, href: product.cta.href };
  }

  switch (product.status) {
    case "live":
    case "beta": {
      // The contract guarantees a domain here (superRefine in ProductFrontmatter).
      if (!product.domain) return null;
      const label = product.status === "live" ? "Use it" : "Try the beta";
      return { kind: "external", label, href: productUrl(product.domain) };
    }
    case "coming-soon":
      return { kind: "capture", label: "Join the waitlist", intent: "waitlist" };
    case "building":
      return { kind: "capture", label: "Follow progress", intent: "updates" };
    default:
      return null;
  }
}
