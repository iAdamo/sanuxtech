/**
 * schema.org structured data (PRD section 11, NFR-08): Organization,
 * SoftwareApplication per product, Article per Lab post.
 * Pure functions so they're unit-tested without rendering.
 */
import type { Product, ProductFrontmatter } from "@/contracts/product";
import type { LabPost } from "@/contracts/lab";
import type { SiteSettings } from "@/contracts/site";
import { productUrl } from "@/services/content/status";

export function organizationJsonLd(site: SiteSettings, products: ProductFrontmatter[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.legalName,
    alternateName: site.name,
    url: site.url,
    logo: `${site.url}/icon.svg`,
    sameAs: site.sameAs.length ? site.sameAs : undefined,
    founder: site.founder
      ? { "@type": "Person", name: site.founder.name, sameAs: site.founder.sameAs.length ? site.founder.sameAs : undefined }
      : undefined,
    // The house of brands: each product is its own brand, owned by Sanux.
    owns: products
      .filter((p) => p.domain)
      .map((p) => ({ "@type": "Brand", name: p.name, url: productUrl(p.domain!) })),
  };
}

export function productJsonLd(product: Product, pageUrl: string, site: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: product.name,
    description: product.tagline,
    url: product.domain ? productUrl(product.domain) : pageUrl,
    mainEntityOfPage: pageUrl,
    applicationCategory: "WebApplication",
    // No offers: we don't publish product prices, and an invented one would be worse than none.
    publisher: { "@type": "Organization", name: site.legalName, url: site.url },
  };
}

export function articleJsonLd(post: LabPost, pageUrl: string, site: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    author: { "@type": "Person", name: post.author },
    publisher: { "@type": "Organization", name: site.legalName, url: site.url },
    mainEntityOfPage: pageUrl,
    image: `${pageUrl}/opengraph-image`,
    keywords: post.tags.join(", ") || undefined,
  };
}

/** Serialise for a <script type="application/ld+json">, escaping "<" so content can't close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
